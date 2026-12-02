/*
  Hidden condition rules (Version 1.7; data in src/data/hidden.js).
  Pure logic, no browser code. Moved here from engine/skills.js.

  Where things live in the state (src/state.js):
    s.hidden        [{ id, stacks, since }]  what you carry now. `since` holds
                    the numbers its clear rule watches, as they were when you got it.
    s.hiddenBase    { id: { tally: n } }  where each build rule counts from
                    (the start, or the moment the condition last cleared)
    s.hiddenCleared ids of conditions you have cleared at least once (the ending)
    s.tally         { key: n }  things counted for the rules (data/hidden.js TALLIES)

  Use:
    hasHidden(s, id), hiddenStacks(s, id), hiddenDef(id)
    addHidden(s, id) / clearHidden(s, id)   an event reply, a personality, a finance tier
    bump(s, key, n)                         count something (engine/college.js, career.js)
    endPeriod(s, { rested, worked, social })   end of a college year or city round
    syncHidden(s)                           check every rule; engine/skills.js syncSkills calls it
    hiddenRolls(s, act, targets)            what conditions add to an activity's roll
    hiddenCloses(s, act, targets)           a condition that closes an activity, or null
*/

import { data, byId } from '../data/index.js';
import { valueOf, gpa } from './values.js';
import { record } from './score.js';

export const hiddenDef = (id) => byId(data.hiddenConditions, id);
export const hasHidden = (s, id) => s.hidden.some((h) => h.id === id);
export const hiddenStacks = (s, id) => s.hidden.find((h) => h.id === id)?.stacks ?? 0;

// A tally, or any number about the player (an attribute, a counter, the GPA).
export function measure(s, key) {
  if (key in data.tallies) return s.tally?.[key] ?? 0;
  return valueOf(s, key);
}

export function bump(s, key, n = 1) {
  if (!(key in data.tallies)) throw new Error(`No tally "${key}" (data/hidden.js TALLIES).`);
  s.tally[key] = (s.tally[key] ?? 0) + n;
}

const snapshot = (s, rule) => Object.fromEntries(Object.keys(rule ?? {}).map((k) => [k, measure(s, k)]));
// Has every number in the rule gone up by at least its amount since `from`?
const grown = (s, from, rule) => Object.entries(rule).every(([k, n]) => measure(s, k) - (from?.[k] ?? 0) >= n);

/*
  Set a condition to `stacks` (0 = take it away). Getting one records the
  numbers its clear rule watches; losing one records where its build rule
  counts from next time, and that it was cleared.
*/
export function setHidden(s, id, stacks = 1) {
  const def = hiddenDef(id); // throws on a typo
  const had = s.hidden.find((h) => h.id === id);
  if (stacks > 0) {
    if (had) had.stacks = stacks;
    else s.hidden.push({ id, stacks, since: snapshot(s, def.clear) });
    return;
  }
  if (!had) return;
  s.hidden = s.hidden.filter((h) => h.id !== id);
  s.hiddenBase[id] = snapshot(s, def.build);
  if (!s.hiddenCleared.includes(id)) s.hiddenCleared.push(id);
  record(s, 'conditionCleared', def.name, { key: id }); // once per condition
}

export const addHidden = (s, id) => !hasHidden(s, id) && setHidden(s, id, 1);
export const clearHidden = (s, id) => setHidden(s, id, 0);

// You have a job once The Job Hunt is beaten (data/career.js PREP.employedAfter).
function employed(s) {
  const at = s.career.ladder.indexOf(data.prep.employedAfter);
  return at >= 0 && s.career.bossIndex > at;
}

// The four conditions with a rule of their own.
function computed(s) {
  // AI Dependency: one stack per AI shortcut not yet redone, from the second on.
  const ai = hiddenDef('aiDependency');
  const n = Math.max(0, s.counters.aiShortcuts - measure(s, 'aiRedone'));
  setHidden(s, 'aiDependency', n >= ai.minShortcuts ? n : 0);
  // Academic Probation: in college, a GPA under 2.0.
  const inCollege = s.phase === 'college' || s.phase === 'creator';
  setHidden(s, 'academicProbation', inCollege && s.college.classes.length > 0 && gpa(s) < data.grades.probationBelow ? 1 : 0);
  // Poor Academic Record: decided on graduation day (Poor Standing), gone once you have the job.
  // A run built without any classes (the simulator's exact stats) has no record at all.
  const satisfactory = data.grades.standings.find((st) => st.id === 'satisfactory').from;
  const poor = !inCollege && s.college.classes.length > 0 && gpa(s) < satisfactory && !employed(s);
  setHidden(s, 'poorAcademicRecord', poor ? 1 : 0);
  // Outstanding Debt: while you owe a friend.
  setHidden(s, 'outstandingDebt', s.debt > 0 ? 1 : 0);
}

export function syncHidden(s) {
  computed(s);
  for (const def of data.hiddenConditions) {
    if (def.computed) continue;
    const held = s.hidden.find((h) => h.id === def.id);
    if (held && def.clear && grown(s, held.since, def.clear)) setHidden(s, def.id, 0);
    else if (!held && def.build && grown(s, s.hiddenBase[def.id], def.build)) setHidden(s, def.id, 1);
  }
}

/*
  The end of a period (a college year, or a city round when you leave for the
  fight). What you did in it counts toward the habits:
    rested    you rested at least once           -> rested
    worked    you worked (and didn't rest)       -> overworked
    social    you did something social           (nothing social -> lonely)
*/
export function endPeriod(s, { rested, worked, social }) {
  if (rested) bump(s, 'rested');
  else if (worked) bump(s, 'overworked');
  if (!social) bump(s, 'lonely');
  syncHidden(s);
}

// After the bills or the rent are paid: money to spare counts as a cushion.
export function afterPayment(s) {
  if (s.stats.money >= data.hiddenRules.cushion) bump(s, 'cushion');
  syncHidden(s);
}

// What the conditions you carry add to an activity's roll (Academic Neglect on
// classes, Damaged Reputation on internships and networking). `targets(act, x)`
// is engine/college.js's matcher ('cat:classes', 'tag:outreach', an id).
export function hiddenRolls(s, act, targets) {
  const parts = [];
  for (const h of s.hidden) {
    for (const r of hiddenDef(h.id).rolls ?? []) {
      if (r.on.some((x) => targets(act, x))) parts.push({ label: r.label, amount: r.amount, hidden: h.id });
    }
  }
  return parts;
}

// A condition that closes this activity (Academic Probation: internships), or null.
export function hiddenCloses(s, act, targets) {
  return s.hidden.map((h) => hiddenDef(h.id)).find((d) => d.closes?.some((x) => targets(act, x))) ?? null;
}
