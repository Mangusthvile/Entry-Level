/*
  College rules (PLAN.md section 7). Pure logic: no browser code, so the
  Stage 4 simulator and `npm run check` can play college from Node.

  Every function takes the game state `s` (src/state.js) and reads or changes it.
  Functions that roll dice take `rng`, a function that returns a number from 0
  up to (not including) 1, like Math.random. Tests pass "loaded dice" instead.

  A year goes like this:
    startYear(s)            pays the job and the yearly money, resets time
    doActivity(s, id)       as many times as time allows (each once a year)
    drawEvent(s)            the year's random event
    chooseEvent(s, ev, i)   the player's reply
    finishYear(s)           next year, or graduation after year 4
*/

import { data, byId } from '../data/index.js';
import { record, recordAttributeGains } from './score.js';
import { moneyText } from '../ui/format.js';
import { personalityType } from '../state.js';
import { syncSkills, gainSkill, loseSkill, hasSkill, skillById } from './skills.js';

// ---------------------------------------------------------------- small helpers

export function finance(s) {
  return byId(data.financeTiers, s.character.finance);
}

// Time locked into a job each year (0 for tiers without one).
export function lockedTime(s) {
  return finance(s).lockedJob?.time ?? 0;
}

// Total time in a year: free time plus job time (always 6).
export function yearTime(s) {
  return finance(s).freeTime + lockedTime(s);
}

// The value of a stat or a hidden counter, by name.
export function valueOf(s, key) {
  return key in s.counters ? s.counters[key] : s.stats[key];
}

// Every bonus the player's personality type gives, merged into one list.
function bonuses(s) {
  return (personalityType(s)?.bonuses ?? []).map((b) => b.bonus);
}

// True if the personality rolls two dice on this activity.
export function rollsTwice(s, activityId) {
  return bonuses(s).some((b) => b.rollTwice?.includes(activityId));
}

// True if the personality ignores the bad side of random events (P).
export function ignoresDownsides(s) {
  return bonuses(s).some((b) => b.ignoreEventDownsides);
}

// Which requirements are not met yet: [{ key, have, need }].
export function missing(s, needs) {
  return Object.entries(needs ?? {})
    .filter(([key, need]) => valueOf(s, key) < need)
    .map(([key, need]) => ({ key, have: valueOf(s, key), need }));
}

// One d6 (or whatever DICE.sides says).
export function rollDie(rng = Math.random) {
  return 1 + Math.floor(rng() * data.dice.sides);
}

export function diceResult(die) {
  return data.dice.results.find((r) => die >= r.min && die <= r.max);
}

// Add an effect ({ knowledge: 1, maxEnergy: -3 }) to the state.
// Nothing goes below 0. During college Energy is always full, so a change to
// Max Energy moves Energy with it. Returns what was actually added.
export function applyEffect(s, effect) {
  const applied = {};
  for (const [key, amount] of Object.entries(effect)) {
    const box = key in s.counters ? s.counters : s.stats;
    const before = box[key];
    box[key] = Math.max(0, before + amount);
    applied[key] = box[key] - before;
  }
  if (s.phase === 'college') s.stats.energy = s.stats.maxEnergy;
  syncSkills(s); // a change may earn a skill or set a hidden condition
  return applied;
}

// ---------------------------------------------------------------- internships

// Projects + Charisma decides the offer. Returns the INTERNSHIP.offers entry plus the score.
export function internshipOffer(s) {
  // The Networking skill counts as +1.
  const bonus = hasSkill(s, 'networking') ? skillById('networking').effect.internshipScore : 0;
  const score = data.internship.scoreStats.reduce((sum, key) => sum + valueOf(s, key), 0) + bonus;
  const offer = data.internship.offers.find((o) => score >= o.minScore);
  const next = [...data.internship.offers].reverse().find((o) => o.minScore > score);
  return { ...offer, score, next };
}

// ---------------------------------------------------------------- years

// Call when a year begins (the college screen calls it on the first visit too).
// Safe to call twice: it only pays once per year.
export function startYear(s) {
  const c = s.college;
  if (c.startedYear === c.year) return [];
  c.startedYear = c.year;
  c.timeLeft = finance(s).freeTime;
  c.usedThisYear = [];
  c.eventDone = false;

  const paid = [];
  const job = finance(s).lockedJob;
  if (job) {
    // The job pays at the start of the year, so the money can be spent this year.
    applyEffect(s, { money: job.money });
    paid.push({ year: c.year, kind: 'job', time: job.time, money: job.money });
  }
  // Starting money covers year 1. "Money per year" arrives in years 2 to 4.
  const allowance = finance(s).moneyPerYear;
  if (c.year > 1 && allowance > 0) {
    applyEffect(s, { money: allowance });
    paid.push({ year: c.year, kind: 'allowance', money: allowance });
  }
  c.log.push(...paid);
  syncSkills(s); // a year of work can earn a skill (Side Hustle)
  return paid;
}

// Next year, or graduation after the last one.
export function finishYear(s) {
  const c = s.college;
  if (c.year >= data.college.years) {
    s.phase = 'graduation';
    syncSkills(s); // graduation-day skills (Academic Honors) and Poor Academic Record
    record(s, 'graduated');
    if (s.counters.grades < data.college.probationBelowGrades) record(s, 'graduatedPoorStanding');
    return { graduated: true };
  }
  c.year += 1;
  const paid = startYear(s);
  return { graduated: false, paid };
}

// ---------------------------------------------------------------- activities

/*
  Can the player take this activity right now? Returns:
    ok        true or false
    why       short reason when not ok ('Done this year', 'Not enough time', ...)
    kind      'done' | 'year' | 'needs' | 'offer' | 'time' | 'money' (for styling)
    money     how much money it will change (internships depend on the offer)
    offer     the internship offer (internship only)
*/
export function activityStatus(s, act) {
  const c = s.college;
  const offer = act.id === 'internship' ? internshipOffer(s) : null;
  const money = offer ? offer.money : act.money;
  const base = { act, money, offer, twice: act.rolled && rollsTwice(s, act.id) };
  const no = (kind, why) => ({ ...base, ok: false, kind, why });

  if (data.college.oncePerYear && c.usedThisYear.includes(act.id)) return no('done', 'Done this year');
  if (act.years && !act.years.includes(c.year)) {
    return no('year', `Years ${act.years[0]} to ${act.years.at(-1)}`);
  }
  const miss = missing(s, act.needs);
  if (miss.length) {
    return no('needs', miss.map((m) => `Needs ${label(m.key)} ${m.need} (you have ${m.have})`).join('. '));
  }
  if (offer && !offer.offer) {
    return no('offer', `No offers yet: Projects + Charisma is ${offer.score}, offers start at ${offer.next.minScore}`);
  }
  if (act.time > c.timeLeft) return no('time', `Needs ${act.time} time (${c.timeLeft} left)`);
  if (money < 0 && s.stats.money + money < 0) {
    return no('money', `Needs ${-money} money (you have ${s.stats.money})`);
  }
  return { ...base, ok: true, why: '' };
}

const LABELS = Object.fromEntries(
  [...data.stats, data.maxEnergy, ...data.counters].map((x) => [x.key, x.label]),
);
function label(key) {
  return LABELS[key] ?? key;
}

/*
  Do an activity: spend the time, roll the dice, add the gains.
  Returns what happened, for the screen to show:
    { act, dice: [4] or [2, 6], kept: 6, result: { label, mainDelta }, effect, offer }
  Throws if the activity can't be taken (the screen greys those out first).
*/
export function doActivity(s, activityId, rng = Math.random) {
  const act = byId(data.activities, activityId);
  const status = activityStatus(s, act);
  if (!status.ok) throw new Error(`Can't do ${act.name}: ${status.why}`);

  const c = s.college;
  c.timeLeft -= act.time;
  c.usedThisYear.push(act.id);

  const gain = { ...act.gain };
  let dice = [];
  let kept = null;
  let result = null;
  if (act.rolled) {
    dice = status.twice ? [rollDie(rng), rollDie(rng)] : [rollDie(rng)];
    kept = Math.max(...dice);
    result = diceResult(kept);
    // A flop can't make a gain negative: Users +1 with a flop is +0.
    gain[act.main] = Math.max(0, gain[act.main] + result.mainDelta);
    c.rolls.push({ year: c.year, activity: act.id, die: kept });
  }

  const effect = { ...gain };
  if (status.money) effect.money = status.money;
  const applied = applyEffect(s, effect);

  // The score ledger (engine/score.js): what this activity will be worth in 1.8.
  record(s, 'activityDone', act.name);
  recordAttributeGains(s, applied, act.name);
  if (act.id === 'classes' && kept === data.dice.sides) record(s, 'classExcellent', act.name);
  if (act.id === 'classes' && kept === 1) record(s, 'classFailed', act.name);
  if (act.id === 'personalProject') record(s, 'projectDone');
  if (act.id === 'shipIt') record(s, 'projectShipped');
  if (act.id === 'internship') record(s, 'internshipDone', status.offer?.label ?? '');

  const done = {
    year: c.year,
    kind: 'activity',
    id: act.id,
    act,
    dice,
    kept,
    result,
    effect: applied,
    offer: status.offer,
    facts: act.facts ?? [],
  };
  c.log.push(done);
  syncSkills(s); // skills earned by doing an activity a number of times
  return done;
}

// ---------------------------------------------------------------- events

// Pick the year's event: one not seen yet whose requirements are met.
export function drawEvent(s, rng = Math.random) {
  const pool = data.collegeEvents.filter(
    (e) => !s.eventsSeen.includes(e.id) && missing(s, e.needs).length === 0,
  );
  if (pool.length === 0) return null;
  const ev = pool[Math.floor(rng() * pool.length)];
  s.eventsSeen.push(ev.id);
  return ev;
}

/*
  What a reply would do, before choosing it:
    effect    what actually happens (the bad side removed for P types)
    ignored   the bad side that P ignores ({} if none)
    ok        false if it costs money the player doesn't have
*/
export function eventChoiceStatus(s, ev, index) {
  const choice = ev.choices[index];
  const effect = {};
  const ignored = {};
  const skip = ignoresDownsides(s);
  for (const [key, amount] of Object.entries(choice.effect)) {
    if (skip && amount < 0) ignored[key] = amount;
    else effect[key] = amount;
  }
  const money = effect.money ?? 0;
  const ok = !(money < 0 && s.stats.money + money < 0);
  return {
    choice,
    effect,
    ignored,
    roll: choice.roll ?? null,
    ok,
    why: ok ? '' : `Needs ${moneyText(-money)} (you have ${moneyText(s.stats.money)})`,
  };
}

// The player replies. Returns { choice, die, success, effect, ignored, fact }.
export function chooseEvent(s, ev, index, rng = Math.random) {
  const st = eventChoiceStatus(s, ev, index);
  if (!st.ok) throw new Error(`Can't choose "${st.choice.label}": ${st.why}`);

  let die = null;
  let success = true;
  if (st.roll) {
    die = rollDie(rng);
    success = die >= st.roll.atLeast;
  }
  const applied = success ? applyEffect(s, st.effect) : {};
  if (success) applyChoiceSkills(s, st.choice);
  s.college.eventDone = true;
  record(s, 'eventAnswered', ev.name);
  recordAttributeGains(s, applied, ev.name);

  const out = {
    year: s.college.year,
    kind: 'event',
    id: ev.id,
    event: ev,
    choice: st.choice,
    index,
    die,
    success,
    effect: applied,
    ignored: st.ignored,
    fact: ev.fact,
  };
  s.college.log.push(out);
  return out;
}

// A reply can hand out a skill or take one away (events.js: skill, loseSkill).
// The reply's button never says so: skills are discovered, not advertised.
export function applyChoiceSkills(s, choice) {
  if (choice.skill) gainSkill(s, choice.skill);
  if (choice.loseSkill) loseSkill(s, choice.loseSkill);
}

// True when the player would graduate with a Poor Academic Record right now.
export function academicRisk(s) {
  return s.counters.grades < data.college.probationBelowGrades;
}
