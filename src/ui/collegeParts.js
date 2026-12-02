/*
  Pieces of the college screen (Version 1.3): the categories, an activity's
  facts and figures, dice of every size, stat chips, the year at a glance and
  the latest result. The rules are in src/engine/college.js; this file only
  turns them into things to show. Graduation uses some of these too.
*/

import { data, byId } from '../data/index.js';
import { factView } from '../engine/facts.js';
import * as college from '../engine/college.js';
import { heldSkills } from '../engine/skills.js';
import { signedFor, signedMoney, moneyText, signed, escapeHtml, skillNewsText } from './format.js';
import { icon } from './icons.js';

// ---------------------------------------------------------------- categories and activities

export const catColor = (catId) => byId(data.categories, catId).color;

// The seven categories with a little about each, for the tabs.
export function categoryList(s) {
  const year = s.college.year;
  return data.categories.map((cat) => {
    const acts = data.activities.filter((a) => a.cat === cat.id);
    const done = s.college.log.filter((e) => e.year === year && e.kind === 'activity' && e.act.cat === cat.id).length;
    const closed = acts.every((a) => a.years && !a.years.includes(year)); // internships before Junior year
    return { ...cat, done, closed, open: closed ? 0 : acts.filter((a) => college.activityStatus(s, a).ok).length };
  });
}

// What it costs and what the roll is, as short pieces of text.
function figures(act, st) {
  const die = st.sides ? `d${st.sides}` : '';
  return {
    time: `${act.time}`,
    money: act.pay ? `≤ ${signedMoney(Math.max(...Object.values(act.pay)))}` : st.money ? signedMoney(st.money) : '',
    energy: st.energy ? signed(st.energy) : '',
    difficulty: act.difficulty ? data.difficulty[act.difficulty].name : 'No roll',
    die,
    bonus: st.sides ? signed(st.bonus.total + (st.tired ? data.college.tiredRoll : 0)) : '',
  };
}

// Why the roll gets its bonus, for a tooltip: "Knowledge +2 · Programming +1".
export function bonusTip(act, st) {
  if (!st.sides) return `${act.about} Nothing is rolled: it just happens.`;
  const parts = [...st.bonus.parts];
  if (st.tired) parts.push({ label: 'Too tired', amount: data.college.tiredRoll });
  const uses = act.attrs?.length ? `Uses ${act.attrs.map((k) => statName(k)).join(' and ')}.` : '';
  const sum = parts.length ? parts.map((p) => `${p.label} ${signed(p.amount)}`).join(' · ') : 'no bonus yet';
  return `${act.about} ${data.difficulty[act.difficulty].name}: a d${st.sides}${st.twice ? `, rolled twice (your ${st.twiceSkill.name}), keep the better` : ''}. Your bonus: ${sum}. ${uses}`;
}

const NAMES = Object.fromEntries([...data.stats, data.maxEnergy, ...data.counters].map((x) => [x.key, x.label]));
const statName = (key) => NAMES[key] ?? key;

// What an activity needs, whether or not you have it: "Knowledge 5 · a finished Small Video Game".
// `year`: leave out "Junior or Senior year" once you are there.
export function needsText(act, year = 0) {
  const parts = [];
  if (act.years && !act.years.includes(year)) parts.push(`${act.years.map((y) => data.college.yearNames[y - 1]).join(' or ')} year`);
  for (const id of act.after ?? []) parts.push(`after ${college.activityById(id).name}`);
  for (const [key, n] of Object.entries(act.needs ?? {})) parts.push(key === 'gpa' ? `GPA ${n.toFixed(1)}` : `${key === 'projects' ? 'Portfolio' : statName(key)} ${n}`);
  if (act.needsProject) parts.push(act.needsProjectText ?? `a finished ${act.needsProject.map((t) => byId(data.projects, t).name).join(' or ')}`);
  return parts.join(' · ');
}

// Everything a layout needs to draw one activity.
export function activityInfo(s, act) {
  const st = college.activityStatus(s, act);
  return {
    ...st,
    color: catColor(act.cat),
    fig: figures(act, st),
    needs: needsText(act, s.college.year),
    gains: gainList(visibleGain(act)),
    tip: bonusTip(act, st),
  };
}

export function activitiesIn(s, catId) {
  return data.activities.filter((a) => a.cat === catId).map((a) => activityInfo(s, a));
}

// The gains shown on an activity: attributes and Max Energy. The hidden
// counters (Clubs, Friends...) and any skill stay out of sight.
function visibleGain(act) {
  const shown = new Set([...data.attributes.map((a) => a.key), 'maxEnergy']);
  return Object.fromEntries(Object.entries(act.gain ?? {}).filter(([k]) => shown.has(k)));
}

// ---------------------------------------------------------------- dice

/*
  A die of any size, with its number on it: a square d6, a diamond d8, a
  pentagon d12, a hexagon d20 (shapes in college.css). data-final is the face it
  lands on; rollDice() flicks through numbers first.
*/
export function polyDie(sides, face, { state = '', size = '' } = {}) {
  return `<span class="pdie pdie--d${sides} ${size ? `pdie--${size}` : ''} ${state ? `is-${state}` : ''}" data-sides="${sides}" data-final="${face}"><b>${face}</b><i>d${sides}</i></span>`;
}

// The dice of an activity result, with the kept one marked when there are two.
export function diceHtml(r, size = '') {
  if (!r?.dice?.length) return '';
  if (r.dice.length === 1) return polyDie(r.sides, r.dice[0], { size });
  const keptAt = r.dice.indexOf(r.kept);
  return r.dice.map((d, i) => polyDie(r.sides, d, { size, state: i === keptAt ? 'kept' : 'dropped' })).join('');
}

// Flick every die inside `el` for a moment, then land on its real face.
// Calls done() when they have landed. Returns a function that stops it early.
export function rollDice(el, done = () => {}, ms = 550) {
  const dice = [...el.querySelectorAll('.pdie[data-final]')];
  if (dice.length === 0) {
    done();
    return () => {};
  }
  el.classList.add('is-rolling');
  const timer = setInterval(() => {
    for (const d of dice) d.firstElementChild.textContent = 1 + Math.floor(Math.random() * Number(d.dataset.sides));
  }, 60);
  const end = setTimeout(stop, ms);
  function stop() {
    clearInterval(timer);
    clearTimeout(end);
    for (const d of dice) d.firstElementChild.textContent = d.dataset.final;
    el.classList.remove('is-rolling');
    done();
  }
  return stop;
}

// ---------------------------------------------------------------- stat chips

const SHORT = {
  charisma: 'Charisma', knowledge: 'Knowledge', experience: 'Experience', discipline: 'Discipline',
  creativity: 'Creativity', adaptability: 'Adaptability', money: 'Money', energy: 'Energy', maxEnergy: 'Max Energy',
};
const GAIN_ICON = {
  charisma: 'charisma', knowledge: 'knowledge', experience: 'experience', discipline: 'discipline',
  creativity: 'creativity', adaptability: 'adaptability', money: 'money', energy: 'energy', maxEnergy: 'energy',
};

// An effect as a list: [{ key, amount, label, text: '+2' }]. Only things the
// player can see on the watch: the hidden counters are left out.
export function gainList(effect) {
  return Object.entries(effect ?? {})
    .filter(([key, amount]) => amount !== 0 && key in SHORT)
    .map(([key, amount]) => ({ key, amount, label: key === 'money' ? '' : SHORT[key], text: signedFor(key, amount) }));
}

// Small chips: [icon +2 Knowledge]
export function gainChips(list) {
  return list
    .map((g) => `<span class="gchip ${g.amount < 0 ? 'is-neg' : ''}" data-tip="${escapeHtml(`${g.text} ${g.label}`)}">${icon(GAIN_ICON[g.key])}<b>${g.text}</b> <span class="gchip__label">${g.label}</span></span>`)
    .join('');
}

// ---------------------------------------------------------------- the year at a glance

export const gpaText = (s) => (college.gpaOrNull(s) === null ? '-' : college.gpa(s).toFixed(2));

export function yearInfo(s) {
  const c = s.college;
  const end = college.endYearStatus(s);
  return {
    year: c.year,
    years: data.college.years,
    name: data.college.yearNames[c.year - 1],
    left: c.timeLeft,
    total: data.college.timePerYear,
    held: college.heldTime(s),
    gpa: gpaText(s),
    standing: college.gpaOrNull(s) === null ? null : college.standing(s),
    probation: college.gpaOrNull(s) !== null && college.gpa(s) < data.grades.probationBelow,
    energy: s.stats.energy,
    maxEnergy: s.stats.maxEnergy,
    money: s.stats.money,
    end,
  };
}

// This year's 10 Time, one entry per slot: the activity that filled it, or null.
export function timeSlots(s, year = s.college.year) {
  const slots = [];
  for (const e of s.college.log) {
    if (e.year !== year || e.kind !== 'activity') continue;
    for (let i = 0; i < e.time; i++) slots.push({ e, first: i === 0, span: e.time });
  }
  while (slots.length < data.college.timePerYear) slots.push(null);
  return slots.slice(0, data.college.timePerYear);
}

// What a year's activities were, for the plan and the graduation summary.
export function yearActs(s, year) {
  return s.college.log.filter((e) => e.year === year && e.kind === 'activity');
}

// The small mark an activity leaves: its grade for a class, else its result.
export function markOf(e) {
  if (e.grade !== null && e.grade !== undefined) return college.gradeLetter(e.grade);
  return e.outcome ? e.outcome.name : '';
}

// What the End year button has to warn about, as sentences ([] = nothing).
export function endWarnings(s) {
  const y = yearInfo(s);
  const out = [];
  if (y.left > 0) out.push(`${y.left} Time unused.`);
  const e = y.end;
  if (!e.canPay) {
    if (e.endsRun) out.push(`Bills are ${moneyText(e.bill)} and you have ${moneyText(y.money)}. Nobody can cover it: your run ends here.`);
    else out.push(`Bills are ${moneyText(e.bill)} and you have ${moneyText(y.money)}. Family will cover it${Number.isFinite(e.help) ? ` (${e.help} more time${e.help === 1 ? '' : 's'})` : ''}.`);
  }
  if (y.year === y.years && y.probation) out.push(`Your GPA is ${y.gpa}. Under 2.0 you do not graduate.`);
  return out;
}

// What happened when the year began, as one line: "Summer: +20 Energy. Family sent +$100."
export function newsText(news) {
  return (news ?? []).map((n) => {
    if (n.kind === 'summer') return `Summer: ${signed(n.energy)} Energy`;
    if (n.kind === 'allowance') return `Family sent ${signedMoney(n.money)}`;
    if (n.kind === 'repaid') return n.lost ? `You could only repay ${moneyText(n.paid)} of ${moneyText(n.amount)}` : `You repaid your friend ${moneyText(n.amount)}`;
    if (n.kind === 'bill') return n.helped ? `Bills ${moneyText(n.amount)}: family covered what you couldn't` : `Bills paid: ${moneyText(-n.amount)}`;
    if (n.kind === 'skill') return skillNewsText(n);
    return '';
  }).filter(Boolean).join('. ');
}

// ---------------------------------------------------------------- the latest result

// The latest activity result, ready to show. null before the first one of the year.
export function resultInfo(r) {
  if (!r) return null;
  const rolled = r.dice.length > 0;
  const lines = [];
  const short = []; // the same, short enough for one line of the result box
  if (r.grade !== null) {
    const failed = r.grade < data.grades.pass;
    lines.push(`Grade: ${college.gradeLetter(r.grade)} (${r.grade.toFixed(1)})${failed ? '. Failed: you can retake it another year.' : ''}`);
    short.push(`Grade ${college.gradeLetter(r.grade)} (${r.grade.toFixed(1)})${failed ? ', failed' : ''}`);
  }
  if (r.project) {
    lines.push(`${byId(data.projects, r.project.type).name} (${data.qualityNames[r.project.quality]}) is in your Inventory${r.project.users ? ', and people are using it' : ''}.`);
    short.push(`New project in your Inventory${r.project.users ? ', with users' : ''}`);
  } else if (r.act.cat === 'projects') {
    lines.push('It never came together. Nothing to show for it.');
    short.push('Nothing to show for it');
  }
  return {
    r,
    rolled,
    title: rolled ? r.outcome.name : 'Done',
    tone: rolled ? r.outcome.id : 'done',
    math: rolled ? `${r.kept}${r.bonus ? ` ${r.bonus < 0 ? '-' : '+'} ${Math.abs(r.bonus)}` : ''} = ${r.final} on a d${r.sides}` : '',
    mathTip: rolled ? (r.bonusParts.length ? r.bonusParts.map((p) => `${p.label} ${signed(p.amount)}`).join(' · ') : 'No bonus') : '',
    gains: gainList(r.effect),
    lines,
    short,
    fact: factView(r.fact), // Version 1.10: a fact this run hasn't shown, if one fits
  };
}

// ---------------------------------------------------------------- your skills and projects

// The skills earned so far, newest first (data entries from data/skills.js).
export function skillList(s) {
  return heldSkills(s).reverse();
}

// Finished projects, the same kind and quality stacked: [{ def, quality, count, key }].
export function projectStacks(s) {
  const out = [];
  for (const p of s.projects) {
    const key = college.projectKey(p);
    const found = out.find((x) => x.key === key);
    if (found) found.count += 1;
    else out.push({ key, def: byId(data.projects, p.type), quality: p.quality, qualityName: data.qualityNames[p.quality], count: 1 });
  }
  return out;
}

export { escapeHtml };
