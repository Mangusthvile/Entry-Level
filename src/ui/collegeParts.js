/*
  Pieces of the college screen: activity info, the time blocks, dice, stat
  chips, and the "Your Build" list. The rules themselves are in
  src/engine/college.js; this file only turns them into things to show.
  The graduation screen uses some of these too.
*/

import { data } from '../data/index.js';
import * as college from '../engine/college.js';
import { formatEffect, signed, signedFor, signedMoney, statLabel } from './format.js';
import { icon } from './icons.js';

// One colour per activity, used for its time blocks and highlights.
export const ACT_COLOR = {
  classes: '#58a6ff',
  personalProject: '#a371f7',
  shipIt: '#f778ba',
  club: '#3fb950',
  reachOut: '#2dd4bf',
  hackathon: '#e3b341',
  partTimeJob: '#8b96a3',
  rest: '#7ee787',
  letAiDoIt: '#ff8f6b',
  internship: '#79c0ff',
};
export const JOB_COLOR = '#6e7681';

// Everything a layout needs to draw one activity.
export function activityInfo(s, act) {
  const st = college.activityStatus(s, act);
  return {
    ...st,
    color: ACT_COLOR[act.id] ?? 'var(--accent)',
    gainText: gainText(act, st),
    moneyText: st.money ? signedMoney(st.money) : '',
    rollText: act.rolled ? (st.twice ? 'Roll 2 dice, keep the better' : 'Roll 1 die') : 'No roll',
  };
}

export function activityList(s) {
  return data.activities.map((a) => activityInfo(s, a));
}

// "Coursework +2, Knowledge +1". Money is shown on its own (moneyText), so a job's gain
// reads "Money +$300" and an internship adds its offer: "Unpaid offer: Money -$300".
function gainText(act, st) {
  const parts = [formatEffect(act.gain)].filter(Boolean);
  if (st.money) parts.push(`Money ${signedMoney(st.money)}`);
  const text = parts.join(', ');
  return st.offer?.offer ? `${st.offer.label}. ${text}` : text;
}

// Gray's three barrier numbers, as one tooltip for the internship card.
export function internshipFactTip() {
  const facts = byIds(['grayCourseLoad', 'grayCurrentJobs', 'grayUnpaid']);
  return `Did you know? ${facts.map((f) => f.text).join(' ')} (Kevin Gray, NACE)`;
}

export function byIds(ids) {
  return ids.map((id) => data.facts.find((f) => f.id === id)).filter(Boolean);
}

export function factWithSource(id) {
  const f = data.facts.find((x) => x.id === id);
  if (!f) return null;
  return { text: f.text, source: data.sources.find((x) => x.id === f.source)?.name ?? '' };
}

/*
  The year's time as blocks, in order: the locked job first, then each activity
  taken this year, then the free time left.
  Returns [{ kind: 'job' | 'act' | 'free', time, act?, color, label }]
*/
export function timeBlocks(s) {
  const c = s.college;
  const out = [];
  const job = college.finance(s).lockedJob;
  if (job) out.push({ kind: 'job', time: job.time, color: JOB_COLOR, label: `Job (locked): ${signedMoney(job.money)}` });
  for (const entry of c.log) {
    if (entry.year === c.year && entry.kind === 'activity') {
      out.push({ kind: 'act', time: entry.act.time, act: entry.act, color: ACT_COLOR[entry.id], label: entry.act.name, entry });
    }
  }
  for (let i = 0; i < c.timeLeft; i++) out.push({ kind: 'free', time: 1, color: 'transparent', label: 'Free' });
  return out;
}

// This year's activities, newest first.
export function thisYear(s) {
  return s.college.log.filter((e) => e.year === s.college.year && e.kind === 'activity').reverse();
}

// ---------------------------------------------------------------- dice

/*
  A die drawn in CSS: a 3 x 3 grid of dots, and data-face picks which show.
  data-final is the face it lands on; rollDice() spins through faces first.
  state: '' | 'kept' | 'dropped'  (with two dice, the better one is kept)
*/
export function dieHtml(face, { state = '', size = '' } = {}) {
  return `<span class="die ${size ? `die--${size}` : ''} ${state ? `is-${state}` : ''}" data-face="${face}" data-final="${face}">
    ${'<i class="pip"></i>'.repeat(9)}</span>`;
}

// The dice for an activity result, with the kept one marked when there are two.
export function diceHtml(result, size = '') {
  if (!result?.dice?.length) return '';
  if (result.dice.length === 1) return dieHtml(result.dice[0], { size });
  const keptAt = result.dice.indexOf(result.kept);
  return result.dice
    .map((d, i) => dieHtml(d, { size, state: i === keptAt ? 'kept' : 'dropped' }))
    .join('');
}

// Spin every die inside `el` for a moment, then land on its real face.
// Calls done() when they have landed. Returns a function that stops it early.
export function rollDice(el, done = () => {}, ms = 600) {
  const dice = [...el.querySelectorAll('.die[data-final]')];
  if (dice.length === 0) {
    done();
    return () => {};
  }
  el.classList.add('is-rolling');
  const timer = setInterval(() => {
    for (const d of dice) d.dataset.face = 1 + Math.floor(Math.random() * 6);
  }, 70);
  const end = setTimeout(stop, ms);
  function stop() {
    clearInterval(timer);
    clearTimeout(end);
    for (const d of dice) d.dataset.face = d.dataset.final;
    el.classList.remove('is-rolling');
    done();
  }
  return stop;
}

// "Went great! Portfolio +3, Skill +1"
export function resultTitle(r) {
  if (!r) return '';
  if (r.result) return `${r.result.label}${r.result.mainDelta > 0 ? '!' : '.'}`;
  return 'Done.';
}

export function resultEffect(r) {
  const text = formatEffect(Object.fromEntries(Object.entries(r.effect).filter(([, v]) => v !== 0)));
  return text || 'Nothing gained';
}

// A short sentence explaining the dice: "Rolled 2 and 6, kept the 6 (Introvert bonus)."
export function diceSentence(r) {
  if (!r?.dice?.length) return '';
  if (r.dice.length === 1) return `Rolled a ${r.kept}.`;
  return `Rolled ${r.dice[0]} and ${r.dice[1]}, kept the ${r.kept} (personality bonus).`;
}

// ---------------------------------------------------------------- stat chips

// Short names for small spaces ("Users 0/1", "+1 Clubs").
const SHORT = {
  charisma: 'Charisma', knowledge: 'Knowledge', experience: 'Experience', discipline: 'Discipline',
  creativity: 'Creativity', adaptability: 'Adaptability', projects: 'Projects', grades: 'Coursework', money: 'Money',
  maxEnergy: 'Max Energy', clubs: 'Clubs', users: 'Users', internships: 'Internships', aiShortcuts: 'AI shortcuts',
};
// Icon for each thing a gain can change. The hidden counters use the icon of
// the ability they unlock (Clubs -> Teammate, and so on).
const GAIN_ICON = {
  charisma: 'charisma', knowledge: 'knowledge', experience: 'experience', discipline: 'discipline',
  creativity: 'creativity', adaptability: 'adaptability', projects: 'projects', grades: 'grades', money: 'money',
  maxEnergy: 'energy', clubs: 'users', users: 'messages-square', internships: 'briefcase', aiShortcuts: 'bot',
};

// An effect as a list: [{ key, amount, label, text: '+2', main }]
export function gainList(effect, main = null) {
  return Object.entries(effect)
    .filter(([, amount]) => amount !== 0)
    .map(([key, amount]) => ({ key, amount, label: key === 'money' ? '' : SHORT[key] ?? key, text: signedFor(key, amount), main: key === main }));
}

// What an activity gives (with its money), from activityInfo().
export function gainsOf(a) {
  const list = gainList(a.act.gain, a.act.rolled ? a.act.main : null);
  if (a.money) list.push({ key: 'money', amount: a.money, label: '', text: signedMoney(a.money), main: false });
  return list;
}

// Small chips: [icon +2 Coursework]
export function gainChips(list) {
  return list
    .map((g) => `<span class="gchip ${g.amount < 0 ? 'is-neg' : ''}">${icon(GAIN_ICON[g.key])}<b>${g.text}</b> ${g.label}</span>`)
    .join('');
}

// The latest activity result, ready to show. null before the first one of the year.
export function resultInfo(last) {
  if (!last) return null;
  return {
    r: last,
    title: resultTitle(last),
    gains: gainList(last.effect),
    sentence: diceSentence(last),
    fact: last.facts?.length ? factWithSource(last.facts[0]) : null,
  };
}

// The current year at a glance.
export function yearInfo(s) {
  const fin = college.finance(s);
  return {
    year: s.college.year,
    years: data.college.years,
    name: data.college.yearNames[s.college.year - 1],
    left: s.college.timeLeft,
    free: fin.freeTime,
    total: fin.freeTime + (fin.lockedJob?.time ?? 0),
    job: fin.lockedJob,
  };
}

// ---------------------------------------------------------------- your build

export function buildList(s) {
  return college.buildStatus(s).map((b) => ({
    ...b,
    needText: b.progress.length
      ? b.progress.map((p) => `${SHORT[p.key] ?? p.label} ${Math.min(p.have, p.need)}/${p.need}`).join(', ')
      : 'Always',
    pct: b.progress.length ? Math.min(1, Math.min(...b.progress.map((p) => p.have / p.need))) : 1,
  }));
}

export function probation(s) {
  return college.penaltyStatus(s).find((p) => p.penalty.id === 'academicProbation');
}

