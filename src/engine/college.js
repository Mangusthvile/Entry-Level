/*
  College rules (Version 1.3; PLAN.md section 7). Pure logic: no browser code,
  so the simulator and `npm run check` can play college from Node.

  Every function takes the game state `s` (src/state.js) and reads or changes it.
  Functions that roll dice take `rng`, a function that returns a number from 0
  up to (not including) 1, like Math.random. Tests pass "loaded dice" instead.

  A year goes like this:
    startYear(s)                    8 Time, summer Energy, money from family, an old loan repaid
    activityEvent(s, act)           maybe an event inside the activity you picked...
    chooseActivityEvent(s, ev, i)   ...whose reply changes the roll (returns "mods")
    doActivity(s, id, rng, mods)    as many as Time allows; at least one class
    payBills(s)                     the year's bills (engine/resources.js payRequired)
    yearEndEvents(s)                about two events, each answered with chooseEvent
    finishYear(s)                   next year; after year 4, graduation or "failed college"
*/

import { data, byId } from '../data/index.js';
import { record, recordAttributeGains } from './score.js';
import { moneyText } from '../ui/format.js';
import { syncSkills, gainSkill, loseSkill, hasSkill, skillById, periodStart, requiredLess, useRequiredLess, skillEffects } from './skills.js';
import { valueOf, missing, gpa, gpaOrNull, COMPUTED } from './values.js';
import { payRequired, familyHelpLeft, mustRest } from './resources.js';
import * as events from './events.js';
import { pickFact } from './facts.js';
import { hiddenRolls, hiddenCloses, hasHidden, addHidden, clearHidden, bump, endPeriod, afterPayment } from './hidden.js';

export { valueOf, missing, gpa, gpaOrNull };

// ---------------------------------------------------------------- small helpers

export function finance(s) {
  return byId(data.financeTiers, s.character.finance);
}

export const activityById = (id) => byId(data.activities, id);
export const categoryOf = (act) => byId(data.categories, act.cat);

// ---------------------------------------------------------------- what skills and conditions change here

// What the skills you hold change about activities, in college AND in the city
// (data/skills.js effect.activities; it was effect.college until Version 1.9).
function activityEffects(s) {
  return s.skills.map((id) => skillById(id).effect?.activities).filter(Boolean);
}
// The same, with the skill each came from: [{ skill, e }].
function activityEffectsBy(s) {
  return s.skills.map(skillById).filter((k) => k.effect?.activities).map((k) => ({ skill: k, e: k.effect.activities }));
}

// Does a target from a skill's list name this activity?
//   an activity id, 'cat:clubs', 'tag:outreach', 'classes:hard' (a class of that
//   difficulty), 'diff:hard' (any roll of that difficulty), 'place:library' (a city place)
export function targets(act, target) {
  if (target === act.id) return true;
  if (target.startsWith('cat:')) return act.cat === target.slice(4);
  if (target.startsWith('tag:')) return Boolean(act.tags?.includes(target.slice(4)));
  if (target.startsWith('classes:')) return act.cat === 'classes' && act.difficulty === target.slice(8);
  if (target.startsWith('diff:')) return act.difficulty === target.slice(5);
  if (target.startsWith('place:')) return act.place === target.slice(6);
  return false;
}
const hits = (act, list) => (list ?? []).some((x) => targets(act, x));

// The skill that lets you roll two dice and keep the better here (Analytical
// Mind, Curiosity...), or null.
export function twiceSkill(s, act) {
  return s.skills.map(skillById).find((k) => hits(act, k.effect?.activities?.twice)) ?? null;
}

// The skill that makes you ignore the bad side of event replies (Resilience), or null.
export function downsideSkill(s) {
  return s.skills.map(skillById).find((k) => k.effect?.ignoreEventDownsides) ?? null;
}

// What an activity really does to your Energy and Money for you: Focus makes
// classes cheaper, Stress Management makes Rest give more, Negotiation makes jobs pay more.
//   energySaved { on, amount }   these cost less Energy (never below 0)
//   restBonus                    Rest gives this much more Energy
//   restMore { on, amount }      these give this much more Energy (Meal Preparation)
export function energyFor(s, act) {
  let energy = act.energy ?? 0;
  for (const e of activityEffects(s)) {
    if (energy < 0 && e.energySaved && hits(act, e.energySaved.on)) energy = Math.min(0, energy + e.energySaved.amount);
    if (energy > 0 && act.cat === 'rest' && e.restBonus) energy += e.restBonus;
    if (energy > 0 && e.restMore && hits(act, e.restMore.on)) energy += e.restMore.amount;
  }
  return energy;
}
//   jobPay                 jobs (Employment) pay this much more
//   payOn { on, flat, per, max }   these pay more: flat, plus 1 for every `per`
//                          points of an attribute ({ knowledge: 4 }), at most max
//   costLess               a college activity that costs money costs this much less (Financial Aid)
export function jobPayFor(s, act, money) {
  if (money < 0 && !act.place) {
    const less = activityEffects(s).reduce((n, e) => n + (e.costLess ?? 0), 0);
    return Math.min(0, money + less);
  }
  if (!(money > 0)) return money;
  let more = 0;
  for (const e of activityEffects(s)) {
    if (act.cat === 'employment' && e.jobPay) more += e.jobPay;
    if (e.payOn && hits(act, e.payOn.on)) {
      let n = e.payOn.flat ?? 0;
      for (const [key, per] of Object.entries(e.payOn.per ?? {})) n += Math.floor(s.stats[key] / per);
      more += Math.min(e.payOn.max ?? Infinity, n);
    }
  }
  return money + more;
}

// Skill effects on finishing a project (Version 1.9):
//   projectSafety   a roll one step too low still finishes it (Prototyping)
//   usersFrom       a project this good finds users (UX Design: 'satisfactory')
export const projectSafety = (s) => activityEffects(s).some((e) => e.projectSafety);
function usersFrom(s) {
  const from = activityEffects(s).map((e) => e.usersFrom).filter(Boolean);
  return from.length ? from.reduce((a, b) => (rank(a) < rank(b) ? a : b)) : data.projectUsersFrom;
}

export function rollDie(rng = Math.random, sides = 6) {
  return 1 + Math.floor(rng() * sides);
}

const LABELS = Object.fromEntries([
  ...[...data.stats, data.maxEnergy, ...data.counters].map((x) => [x.key, x.label]),
  ...Object.entries(COMPUTED).map(([key, c]) => [key, c.label]),
]);
const label = (key) => (key === 'projects' ? 'Portfolio' : LABELS[key] ?? key);

/*
  Add an effect ({ knowledge: 1, energy: -6 }) to the state. Nothing goes below
  0, and Energy never goes above Max Energy. Raising Max Energy raises Energy
  with it. Returns what was actually added.
*/
export function applyEffect(s, effect) {
  const applied = {};
  for (const [key, amount] of Object.entries(effect)) {
    if (!amount) continue;
    const box = key in s.counters ? s.counters : s.stats;
    const before = box[key];
    box[key] = Math.max(0, before + amount);
    if (key === 'energy') box[key] = Math.min(s.stats.maxEnergy, box[key]);
    applied[key] = box[key] - before;
    if (key === 'energy' && before > 0 && box[key] === 0) record(s, 'energyEmpty'); // Score: -1,000, once a year
    if (key === 'maxEnergy' && amount > 0) s.stats.energy += applied[key];
  }
  s.stats.energy = Math.min(s.stats.energy, s.stats.maxEnergy);
  syncSkills(s); // a change may earn a skill or set a hidden condition
  return applied;
}

// ---------------------------------------------------------------- grades

const half = (n) => Math.round(n * 2) / 2;

// A class grade from a final roll: (roll + bonus) / die size x 4, to the nearest 0.5.
export function gradeFor(final, sides) {
  return Math.min(4, Math.max(0, half((final / sides) * 4)));
}

export function gradeLetter(grade) {
  return data.grades.letters.find((l) => grade >= l.from).letter;
}

// The standing a GPA gives (data/college.js GRADES.standings).
export function standingFor(value) {
  return data.grades.standings.find((st) => value >= st.from);
}
export function standing(s) {
  return standingFor(gpa(s));
}

const outcomeById = (id) => byId(data.outcomes, id);
const rank = (id) => data.outcomes.findIndex((o) => o.id === id);

// The result of a roll that isn't a class: by its share of the die.
export function outcomeFor(final, sides) {
  const share = final / sides;
  return [...data.outcomes].reverse().find((o) => share >= o.from) ?? data.outcomes[0];
}

// ---------------------------------------------------------------- the roll

/*
  The bonus an activity's roll gets, with where it comes from:
    a third of the average of its attributes (rounded down), +1 for each of
    its skills you have, Quick Learner the first time, and hidden conditions
    (Academic Neglect on classes, Damaged Reputation on internships and
    networking). { total, parts: [{ label, amount }] }
*/
export function rollBonus(s, act) {
  const parts = [];
  if (act.attrs?.length) {
    const avg = act.attrs.reduce((sum, key) => sum + s.stats[key], 0) / act.attrs.length;
    const amount = Math.floor(avg / data.college.attrsPerBonus);
    if (amount) parts.push({ label: act.attrs.map(label).join(' and '), amount });
  }
  for (const id of act.skills ?? []) {
    if (hasSkill(s, id)) parts.push({ label: skillById(id).name, amount: 1, skill: id });
  }
  // Quick Learner: the first time you do something (outside Classes).
  // (Prep activities, Version 1.5, count from the career's own log.)
  const doneBefore = s.college.log.some((e) => e.kind === 'activity' && e.id === act.id) || (s.career?.log ?? []).some((e) => e.id === act.id);
  if (act.cat !== 'classes' && !doneBefore) {
    for (const { skill, e } of activityEffectsBy(s)) {
      if (e.firstTime) parts.push({ label: `${skill.name} (first time)`, amount: e.firstTime, skill: skill.id });
    }
  }
  // A skill that adds to the roll of a whole group (Effective Studying: classes
  // and the Library). An activity that lists the skill already got its +1 above.
  for (const { skill, e } of activityEffectsBy(s)) {
    if (e.plus && hits(act, e.on) && !(act.skills ?? []).includes(skill.id)) parts.push({ label: skill.name, amount: e.plus, skill: skill.id });
  }
  // A hidden condition can lower a roll. It is named only vaguely here ("Your
  // study habits"): hidden conditions are never listed on screen.
  parts.push(...hiddenRolls(s, act, targets));
  return { total: parts.reduce((sum, p) => sum + p.amount, 0), parts };
}

// What a result gives: a Failure nothing, a Poor result half (the first gain at
// least 1), an Excellent one +1 on the first gain. Counters (Clubs, Friends,
// Internships) are kept whole unless it failed.
export function gainFor(act, outcomeId) {
  const gain = { ...act.gain };
  const [main] = Object.keys(gain).filter((k) => !(k in COUNTER_KEYS));
  if (!outcomeId) return gain;
  if (outcomeId === 'failure') return {};
  if (outcomeId === 'poor') {
    for (const k of Object.keys(gain)) {
      if (k in COUNTER_KEYS) continue;
      gain[k] = k === main ? Math.max(1, Math.floor(gain[k] / 2)) : Math.floor(gain[k] / 2);
    }
  }
  if (outcomeId === 'excellent' && main) gain[main] += 1;
  // A gain halved down to nothing is left out (so the screen doesn't show "+0").
  return Object.fromEntries(Object.entries(gain).filter(([, n]) => n !== 0));
}
const COUNTER_KEYS = Object.fromEntries(data.counters.map((c) => [c.key, true]));

// ---------------------------------------------------------------- classes this year

const classRecord = (s, id) => s.college.classes.filter((c) => c.id === id).at(-1);
export const passedClass = (s, id) => s.college.classes.some((c) => c.id === id && c.passed);
const doneThisYear = (s) => s.college.log.filter((e) => e.year === s.college.year && e.kind === 'activity');
export const classTakenThisYear = (s) => doneThisYear(s).some((e) => e.act.cat === 'classes');
export const hasProject = (s, type) => s.projects.some((p) => p.type === type);

// A class you could still sign up for this year (ignoring Time).
function classOpen(s, act) {
  return (
    !passedClass(s, act.id) &&
    !s.college.usedThisYear.includes(act.id) &&
    (!act.years || act.years.includes(s.college.year)) &&
    (act.after ?? []).every((id) => passedClass(s, id))
  );
}

// Time held back for this year's class: the Time of the shortest class you could
// still take (0 once you have taken one, or when none is open).
export function heldTime(s) {
  if (classTakenThisYear(s)) return 0;
  const open = data.activities.filter((a) => a.cat === 'classes' && classOpen(s, a));
  return open.length ? Math.min(...open.map((a) => a.time)) : 0;
}

// ---------------------------------------------------------------- years

// Call when a year begins (the college screen calls it on the first visit too).
// Safe to call twice. Returns the news: [{ kind, ... }].
export function startYear(s) {
  const c = s.college;
  if (c.startedYear === c.year) return [];
  c.startedYear = c.year;
  c.timeLeft = data.college.timePerYear;
  c.usedThisYear = [];
  c.activityEvents = 0;
  c.billPaid = false;

  const news = [];
  if (c.year > 1) {
    // A loan from a friend comes due first (the Borrow Money skill).
    if (s.debt > 0) {
      const amount = s.debt;
      const paid = Math.min(amount, s.stats.money);
      s.debt = 0;
      applyEffect(s, { money: -paid });
      // Version 1.7 (the design's Debt Repayment): not paying in full costs the friend
      // too (first, so a new friend later can bring Borrow Money back).
      if (paid < amount) applyEffect(s, { friends: -1 });
      const lost = paid < amount && loseSkill(s, 'borrowMoney');
      news.push({ year: c.year, kind: 'repaid', amount, paid, lost });
    }
    const got = applyEffect(s, { energy: data.college.summerEnergy }).energy ?? 0;
    if (got) news.push({ year: c.year, kind: 'summer', energy: got });
    // Starting money covers year 1. Money from family arrives in years 2 to 4.
    const allowance = finance(s).moneyPerYear;
    if (allowance > 0) {
      applyEffect(s, { money: allowance });
      news.push({ year: c.year, kind: 'allowance', money: allowance });
    }
    // Skills that pay or help as a period starts (Scholarship Recipient,
    // Financial Literacy, Close Friendship; engine/skills.js periodStart).
    for (const n of periodStart(s, applyEffect)) news.push({ year: c.year, ...n });
  }
  c.log.push(...news);
  syncSkills(s);
  return news;
}

// This year's bills. Resourcefulness takes some off when you are short
// (engine/skills.js requiredLess).
export function billFor(s) {
  const bill = finance(s).bill;
  return Math.max(0, bill - requiredLess(s, bill));
}

// This year's bills, and what would happen if you paid them now.
export function billStatus(s) {
  const bill = billFor(s);
  const short = Math.max(0, bill - s.stats.money);
  const help = familyHelpLeft(s);
  return { bill, short, canPay: short === 0, help, endsRun: short > 0 && help <= 0, paid: s.college.billPaid };
}

// Can the year end? Not before a class (if one is open).
export function endYearStatus(s) {
  const needsClass = heldTime(s) > 0;
  return { ok: !needsClass, why: needsClass ? 'Take at least one class this year.' : '', ...billStatus(s) };
}

/*
  Pay the year's bills (tuition, books, rent). Returns payRequired's answer:
    { paid: true }  { paid: true, helped: n }  { paid: false, brokeOut: true }
  When nobody can cover it, college ends here (s.college.failed = 'money').
*/
export function payBills(s) {
  const c = s.college;
  if (c.billPaid) return { paid: true, already: true };
  const bill = billFor(s);
  if (bill < finance(s).bill) useRequiredLess(s);
  const out = payRequired(s, bill, `Year ${c.year} bills`);
  c.billPaid = out.paid;
  c.log.push({ year: c.year, kind: 'bill', amount: bill, ...out });
  if (out.paid) afterPayment(s); // money to spare counts toward clearing Financial Instability
  if (!out.paid) {
    c.failed = 'money';
    s.phase = 'ending';
    record(s, 'failedCollege', 'Could not pay for college');
  }
  syncSkills(s);
  return { ...out, bill };
}

// The year's habits (engine/hidden.js endPeriod): did you rest, work without
// resting, do anything social?
function endYearHabits(s) {
  const c = s.college;
  const acts = doneThisYear(s);
  const workTime = acts.filter((e) => e.act.cat === 'employment' || e.act.cat === 'internships').reduce((sum, e) => sum + e.time, 0);
  endPeriod(s, {
    rested: acts.some((e) => e.act.cat === 'rest'),
    worked: workTime >= data.hiddenRules.workTime,
    social: acts.some((e) => e.act.cat === 'socialize' || e.act.cat === 'clubs'),
  });
}

// Next year, or after the last one: graduation, or failing out.
// Returns { graduated, failed, news }.
export function finishYear(s) {
  const c = s.college;
  endYearHabits(s);
  // Under 2.0: Academic Probation. It lifts as soon as the GPA is back up.
  c.probation = gpa(s) < data.grades.probationBelow;
  if (c.year >= data.college.years) {
    if (c.probation) {
      c.failed = 'gpa';
      s.phase = 'ending';
      record(s, 'failedCollege', `GPA ${gpa(s).toFixed(2)}`);
      return { graduated: false, failed: 'gpa', news: [] };
    }
    s.phase = 'graduation';
    syncSkills(s); // graduation-day skills (Academic Honors) and Poor Academic Record
    record(s, 'graduated', `GPA ${gpa(s).toFixed(2)}`);
    const st = standing(s).id;
    if (st === 'excellence') record(s, 'graduatedHonors');
    if (st === 'good') record(s, 'graduatedGoodStanding');
    if (st === 'poor') record(s, 'graduatedPoorStanding');
    return { graduated: true, failed: null, news: [] };
  }
  c.year += 1;
  return { graduated: false, failed: null, news: startYear(s) };
}

// ---------------------------------------------------------------- activities

/*
  Can the player take this activity right now? Returns:
    ok        true or false
    why       short reason when not ok
    kind      'done' | 'passed' | 'year' | 'needs' | 'class' | 'time' | 'money' | 'rest'
    money     what it does to your money (0 for a job paid by result: see act.pay)
    energy    what it does to your Energy (after Focus or Stress Management)
    sides     the die (0 = not rolled), bonus (rollBonus), twice (two dice),
              twiceSkill (the skill that rolls them)
    tired     true if you don't have the Energy for it (the roll suffers)
    grade     the grade you got, for a class you have taken
*/
export function activityStatus(s, act) {
  const c = s.college;
  const sides = act.difficulty ? data.difficulty[act.difficulty].sides : 0;
  const last = act.cat === 'classes' ? classRecord(s, act.id) : null;
  const energy = energyFor(s, act);
  const twiceBy = sides ? twiceSkill(s, act) : null;
  const base = {
    act,
    money: jobPayFor(s, act, act.money ?? 0),
    energy,
    sides,
    bonus: sides ? rollBonus(s, act) : { total: 0, parts: [] },
    twice: Boolean(twiceBy),
    twiceSkill: twiceBy,
    tired: energy < 0 && s.stats.energy < -energy,
    grade: last?.grade ?? null,
  };
  const no = (kind, why) => ({ ...base, ok: false, kind, why });

  if (last?.passed) return no('passed', `Passed: ${gradeLetter(last.grade)} (${last.grade.toFixed(1)})`);
  if (c.usedThisYear.includes(act.id)) return no('done', last ? `Failed this year. Retake it next year.` : 'Done this year');
  if (act.years && !act.years.includes(c.year)) {
    return no('year', `${act.years.map((y) => data.college.yearNames[y - 1]).join(' and ')} year only`);
  }
  const before = (act.after ?? []).filter((id) => !passedClass(s, id));
  if (before.length) return no('needs', `Pass ${before.map((id) => activityById(id).name).join(' and ')} first`);
  const miss = missing(s, act.needs);
  if (miss.length) {
    return no('needs', `Needs ${miss.map((m) => `${label(m.key)} ${m.key === 'gpa' ? m.need.toFixed(1) : m.need}`).join(', ')}`);
  }
  if (act.needsProject && !act.needsProject.some((type) => hasProject(s, type))) {
    return no('needs', `Needs ${act.needsProjectText ?? `a finished ${act.needsProject.map((type) => byId(data.projects, type).name).join(' or ')}`}`);
  }
  const closedBy = hiddenCloses(s, act, targets);
  if (closedBy) return no('needs', closedBy.closedText);
  if (act.time > c.timeLeft) return no('time', `Needs ${act.time} Time (${c.timeLeft} left)`);
  if (act.cat !== 'classes' && c.timeLeft - act.time < heldTime(s)) {
    return no('class', `Keep ${heldTime(s)} Time for this year's class`);
  }
  if (base.money < 0 && s.stats.money + base.money < 0) {
    return no('money', `Needs ${moneyText(-base.money)} (you have ${moneyText(s.stats.money)})`);
  }
  // Out of Energy: rest before anything demanding. A class can always be attended.
  if (mustRest(s) && energy < 0 && act.cat !== 'classes') return no('rest', 'Out of Energy. Rest first.');
  return { ...base, ok: true, why: '' };
}

// Add a finished project to the Inventory. Returns the project and what it is worth.
export function addProject(s, type, quality, difficulty) {
  const def = byId(data.projects, type);
  const points = data.projectPoints[difficulty ?? def.difficulty ?? 'easy'][quality];
  const users = rank(quality) >= rank(usersFrom(s)) ? 1 : 0;
  const project = { type, quality, year: s.college?.year ?? 0, points, users };
  s.projects.push(project);
  const key = projectKey(project);
  if (!s.unreadItems.includes(key)) s.unreadItems.push(key); // "new" in the watch's Inventory
  record(s, 'projectDone', `${def.name}, ${data.qualityNames[quality]}`);
  if (quality === 'excellent') record(s, 'projectExcellent', def.name);
  if (users) record(s, 'projectShipped', def.name);
  return project;
}
// How projects stack in the Inventory: by type and quality.
export const projectKey = (p) => `project:${p.type}:${p.quality}`;

/*
  Do an activity: spend the Time, roll, add the gains.
    mods   from an activity event's reply: { rollBonus, time, label, committed }
  Returns what happened, for the screen to show (also pushed to s.college.log).
  Throws if the activity can't be taken (the screen greys those out first).
*/
export function doActivity(s, activityId, rng = Math.random, mods = {}) {
  const act = activityById(activityId);
  const status = activityStatus(s, act);
  // You were already committed when an event inside the activity cost you Energy or money.
  const committed = mods.committed && (status.kind === 'rest' || status.kind === 'money');
  if (!status.ok && !committed) throw new Error(`Can't do ${act.name}: ${status.why}`);

  const c = s.college;
  const time = act.time + (mods.time ?? 0);
  c.timeLeft -= Math.min(time, c.timeLeft);
  c.usedThisYear.push(act.id);

  // The roll.
  let dice = [];
  let kept = null;
  let final = null;
  let outcome = null;
  let grade = null;
  const parts = [...status.bonus.parts];
  if (mods.rollBonus) parts.push({ label: mods.label ?? 'Your choice', amount: mods.rollBonus });
  if (status.sides && status.tired) parts.push({ label: 'Too tired', amount: data.college.tiredRoll });
  const bonus = parts.reduce((sum, p) => sum + p.amount, 0);
  if (status.sides) {
    dice = status.twice ? [rollDie(rng, status.sides), rollDie(rng, status.sides)] : [rollDie(rng, status.sides)];
    kept = Math.max(...dice);
    final = Math.max(0, kept + bonus);
    if (act.cat === 'classes') {
      grade = gradeFor(final, status.sides);
      // Study Group (Version 1.9): once a year, your group pulls a failing grade up to a D.
      const [saved] = skillEffects(s, 'passOnce');
      if (grade < data.grades.pass && saved && c.passOnceYear !== c.year) {
        c.passOnceYear = c.year;
        grade = data.grades.pass;
        parts.push({ label: `${saved.skill.name}: a D, not an F`, amount: 0, skill: saved.skill.id });
      }
      outcome = outcomeById(data.grades.outcomes.find((o) => grade >= o.from).outcome);
      c.classes.push({ id: act.id, grade, year: c.year, passed: grade >= data.grades.pass });
    } else {
      outcome = outcomeFor(final, status.sides);
    }
  }

  // What it gives.
  const effect = { ...gainFor(act, outcome?.id) };
  const money = act.pay ? jobPayFor(s, act, act.pay[outcome.id]) : status.money;
  if (money) effect.money = money;
  if (status.energy) effect.energy = status.energy;

  // A project to show for it (a project activity, or one that `makes` something).
  let project = null;
  const makes = act.cat === 'projects' ? act.id : act.makes;
  const least = rank(act.cat === 'projects' || act.cat === 'classes' ? 'poor' : 'satisfactory') - (act.cat === 'projects' && projectSafety(s) ? 1 : 0);
  const madeIt = outcome ? rank(outcome.id) >= least : true;
  if (makes && outcome && madeIt) {
    // Prototyping: a failed project still leaves something rough to show.
    const quality = outcome.id === 'failure' ? 'poor' : outcome.id;
    project = addProject(s, makes, quality, act.cat === 'projects' ? act.difficulty : undefined);
    effect.projects = (effect.projects ?? 0) + project.points;
    if (project.users) effect.users = (effect.users ?? 0) + project.users;
  }

  const applied = applyEffect(s, effect);

  // A skill for doing it well. Never announced ahead of time.
  let awarded = null;
  for (const a of [act.award ?? []].flat()) {
    if (outcome && rank(outcome.id) >= rank(a.atLeast) && gainSkill(s, a.skill)) awarded = a.skill;
  }

  // The Score (engine/score.js, data/score.js).
  recordAttributeGains(s, applied, act.name);
  if (act.cat === 'classes' && grade >= data.grades.pass) record(s, 'classPassed', act.name, { key: act.id });
  if (act.cat === 'classes' && outcome.id === 'excellent') record(s, 'classExcellent', act.name, { key: act.id });
  if (act.cat === 'classes' && outcome.id === 'failure') record(s, 'classFailed', act.name);
  // What the hidden conditions count (engine/hidden.js): a failed class, a
  // commitment kept or broken at a job or internship.
  if (act.cat === 'classes' && grade < data.grades.pass) bump(s, 'classesFailed');
  commitment(s, act, outcome);
  if (act.cat === 'internships' && outcome?.id !== 'failure') record(s, 'internshipDone', act.name);

  const done = {
    year: c.year,
    kind: 'activity',
    id: act.id,
    act,
    time,
    dice,
    kept,
    sides: status.sides,
    bonus,
    bonusParts: parts,
    final,
    outcome,
    grade,
    tired: status.tired,
    effect: applied,
    project,
    awarded,
    fact: pickFact(s, act), // Version 1.10: one fact, the first this run has not shown
  };
  c.log.push(done);
  syncSkills(s); // skills earned by doing an activity a number of times
  return done;
}

// A job or an internship is a commitment: a Good result keeps it, a Failure breaks it.
// (Used by the city's paid work too.)
export function commitment(s, act, outcome) {
  if (!outcome || !(act.cat === 'employment' || act.cat === 'internships')) return;
  if (rank(outcome.id) >= rank('good')) bump(s, 'kept');
  if (outcome.id === 'failure') bump(s, 'broke');
}

// ---------------------------------------------------------------- borrowing in college

// Borrow Money in college: once a year, a friend lends you money. It comes due
// when the next year starts (or out of your first paycheck after graduation).
export function borrowStatus(s) {
  if (!hasSkill(s, 'borrowMoney')) return { has: false, ok: false, why: '', amount: 0 };
  const e = skillById('borrowMoney').effect;
  const amount = Math.min(e.max, e.base + Math.floor(s.stats.charisma / e.perCharisma));
  const why = s.debt > 0 ? `You still owe ${moneyText(s.debt)}` : s.college.borrowedYear === s.college.year ? 'Once a year' : hasHidden(s, 'socialIsolation') ? 'Nobody to ask' : '';
  return { has: true, ok: !why, why, amount };
}

export function borrow(s) {
  const st = borrowStatus(s);
  if (!st.ok) throw new Error(`Can't borrow: ${st.why || 'no Borrow Money skill'}`);
  s.college.borrowedYear = s.college.year;
  s.debt = st.amount;
  applyEffect(s, { money: st.amount }); // also sets Outstanding Debt (syncSkills)
  s.college.log.push({ year: s.college.year, kind: 'borrowed', amount: st.amount });
  return st.amount;
}

// ---------------------------------------------------------------- events

export const yearEndEvents = events.yearEndEvents;
export const activityEvent = events.activityEvent;

/*
  What a reply would do, before choosing it (college and city events):
    effect    what actually happens (the bad side removed by Resilience)
    ignored   the bad side that Resilience ignores ({} if none)
    ignoredBy the skill that ignores it (Resilience), or null
    roll      the roll it asks for: { atLeast, sides, bonus, win, lose }, or null
    shown     false for a reply you haven't unlocked (it isn't drawn at all)
    ok        false if it costs money or Time you don't have, needs more of an
              attribute, or a hidden condition blocks it (why: the reason)
    unlockedBy  the skill or item that unlocked it (for the screen), or null
  `act` is the activity, for an event inside one.
*/
export function eventChoiceStatus(s, ev, index, act = null) {
  const choice = ev.choices[index];
  const effect = {};
  const ignored = {};
  const skip = Boolean(downsideSkill(s));
  for (const [key, amount] of Object.entries(choice.effect ?? {})) {
    if (skip && amount < 0) ignored[key] = amount;
    else effect[key] = amount;
  }
  const open = events.choiceOpen(s, choice);
  const money = effect.money ?? 0;
  let why = open.why;
  if (!why && money < 0 && s.stats.money + money < 0) why = `Needs ${moneyText(-money)} (you have ${moneyText(s.stats.money)})`;
  // Extra Time a reply costs must fit, and outside a class it can't use the Time kept for this year's class.
  if (!why && choice.time && act && s.college.timeLeft - act.time - choice.time < (act.cat === 'classes' ? 0 : heldTime(s))) why = 'No Time left for it';
  const unlockedBy = choice.needsSkill ? { kind: 'skill', id: choice.needsSkill, name: skillById(choice.needsSkill).name, icon: skillById(choice.needsSkill).icon }
    : choice.needsItem ? { kind: 'item', id: choice.needsItem, name: byId(data.items, choice.needsItem).name, icon: byId(data.items, choice.needsItem).icon }
    : null;
  return {
    choice, effect, ignored, ignoredBy: Object.keys(ignored).length ? downsideSkill(s) : null,
    roll: events.replyRoll(s, choice), shown: open.shown, ok: open.shown && !why, why,
    blocked: Boolean(open.blockedBy), unlockedBy,
  };
}

// Raise your lowest grade (a reply's gradeBoost). Returns the class record, or null.
function boostLowestGrade(s, by) {
  const lowest = [...s.college.classes].sort((a, b) => a.grade - b.grade)[0];
  if (!lowest || lowest.grade >= 4) return null;
  lowest.grade = Math.min(4, lowest.grade + by);
  lowest.passed = lowest.grade >= data.grades.pass;
  return lowest;
}

/*
  Everything a reply does besides its effect: skills, a project, a better
  grade, an item, and the hidden conditions (Version 1.7):
    addsHidden / clearsHidden   a condition it gives you or takes away
    tally                       things it counts toward one ({ broke: 1 })
    item                        an item it hands you (the city)
  The reply's button never mentions skills or hidden conditions: they are discovered.
  `apply` adds an effect (applyEffect in college, applyCareerEffect in the city).
*/
export function applyChoiceExtras(s, choice, apply = applyEffect) {
  const out = {};
  if (choice.skill) gainSkill(s, choice.skill);
  if (choice.loseSkill) loseSkill(s, choice.loseSkill);
  if (choice.project) {
    out.project = addProject(s, choice.project.type, choice.project.quality);
    apply(s, { projects: out.project.points, users: out.project.users });
  }
  if (choice.gradeBoost) out.boosted = boostLowestGrade(s, choice.gradeBoost);
  if (choice.item) {
    s.career.items.push(choice.item);
    if (!s.unreadItems.includes(choice.item)) s.unreadItems.push(choice.item);
    out.item = byId(data.items, choice.item);
  }
  for (const [key, n] of Object.entries(choice.tally ?? {})) bump(s, key, n);
  if (choice.addsHidden) addHidden(s, choice.addsHidden);
  if (choice.clearsHidden) clearHidden(s, choice.clearsHidden);
  syncSkills(s);
  return out;
}

/*
  Reply to an event (college or city): the roll if it has one, then the effect
  and the extras. Returns { event, choice, index, die, bonus, success, effect,
  ignored, fact, project, boosted, item }.
*/
export function resolveEvent(s, ev, index, rng = Math.random, apply = applyEffect, act = null) {
  const st = eventChoiceStatus(s, ev, index, act);
  if (!st.ok) throw new Error(`Can't choose "${st.choice.label}": ${st.why}`);
  let die = null;
  let success = true;
  if (st.roll) {
    die = rollDie(rng, st.roll.sides);
    success = die + st.roll.bonus >= st.roll.atLeast;
  }
  const applied = success ? apply(s, st.effect) : {};
  const extras = success ? applyChoiceExtras(s, st.choice, apply) : {};
  // A reply that only counts when it works out (a roll) can still mark a habit when it fails.
  if (!success) for (const [key, n] of Object.entries(st.choice.failTally ?? {})) bump(s, key, n);
  record(s, 'eventAnswered', ev.name);
  recordAttributeGains(s, applied, ev.name);
  // A fact after the last reply (not a step that leads on), the first this run hasn't shown (Version 1.10).
  const fact = success && st.choice.next ? null : pickFact(s, ev);
  return { id: ev.id, event: ev, choice: st.choice, index, die, bonus: st.roll?.bonus ?? 0, success, effect: applied, ignored: st.ignored, fact, ...extras };
}

// The player replies to an end-of-year event.
export function chooseEvent(s, ev, index, rng = Math.random) {
  const out = { year: s.college.year, kind: 'event', ...resolveEvent(s, ev, index, rng) };
  s.college.log.push(out);
  return out;
}

// The player replies to an event inside an activity. Returns the same as
// chooseEvent plus `mods`, to hand to doActivity: { rollBonus, time, label }.
export function chooseActivityEvent(s, ev, index, act, rng = Math.random) {
  const res = resolveEvent(s, ev, index, rng, applyEffect, act);
  const out = {
    year: s.college.year,
    kind: 'event',
    inside: act.id,
    ...res,
    mods: { rollBonus: res.success ? res.choice.rollBonus ?? 0 : 0, time: res.choice.time ?? 0, label: ev.name, committed: true },
  };
  s.college.log.push(out);
  return out;
}
