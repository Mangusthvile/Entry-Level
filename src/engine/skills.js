/*
  Skill rules (Version 1.2). Pure logic, no browser code, so the simulator and
  `npm run check` can use them.

  Where things live in the state (src/state.js):
    s.skills      ids of the skills you have, in the order you got them
    s.skillsLost  { id: { ...values of what it needs, at the moment it was lost } }
    s.hidden      hidden conditions: [{ id, stacks }]  (never listed on screen)
    s.notes       news for the watch: [{ kind: 'gained' | 'regained' | 'lost', id }]
    s.unread      skills earned (or earned back) but not opened in the Skills app yet
    s.roundUses   conditional skills already used this Round: { borrowMoney: true }
    s.debt        money owed to a friend (Borrow Money)

  Use:
    syncSkills(s)            hand out every skill whose rule is now met, and update
                             the hidden conditions. Called after anything changes
                             (college.applyEffect, career.applyCareerEffect).
    gainSkill(s, id)         for skills handed out by hand (an event reply, 3 stars)
    loseSkill(s, id)         take one away; it can come back (see canRegain)
    hasSkill(s, id), hasHidden(s, id), hiddenStacks(s, id)
    useThisRound(s, id) / usedThisRound(s, id) / newRound(s)
    takeNotes(s)             the screen calls this to show and clear the news
*/

import { data, byId } from '../data/index.js';
import { record } from './score.js';

import { valueOf, gpa } from './values.js';

export const skillById = (id) => byId(data.skills, id);
export const hasSkill = (s, id) => s.skills.includes(id);

// The skills you have, as data entries, in the order you got them.
export function heldSkills(s) {
  return s.skills.map(skillById);
}

/*
  What you did in college, as a number. `key` is:
    'work'      years in which you worked a job
    'rest'      years in which you rested
    'outreach'  times you met professional contacts (career fairs, networking events)
    anything else: an activity id, counted every time
*/
export function timesDid(s, key) {
  const acts = (s.college?.log ?? []).filter((e) => e.kind === 'activity');
  const years = (test) => new Set(acts.filter(test).map((e) => e.year)).size;
  if (key === 'work') return years((e) => e.act.tags?.includes('work'));
  if (key === 'rest') return years((e) => e.act.cat === 'rest');
  if (key === 'outreach') return acts.filter((e) => e.act.tags?.includes('outreach') && e.outcome?.id !== 'failure').length;
  return acts.filter((e) => e.id === key).length;
}

// Everything a rule looks at, as numbers: { projects: 2, 'did:rest': 1 }.
// `a` is a skill's acquisition, or a hidden condition's `clear` rule.
function ruleValues(s, skill) {
  const a = skill.acquisition ?? skill;
  const out = {};
  for (const key of Object.keys(a.requires ?? {})) out[key] = valueOf(s, key);
  for (const key of Object.keys(a.did ?? {})) out[`did:${key}`] = timesDid(s, key);
  return out;
}

// Is the skill's own rule met right now? (Not for 'manual' skills.)
export function ruleMet(s, skill) {
  const a = skill.acquisition;
  if (a.start) return true;
  if (a.finance) return s.character.finance === a.finance;
  if (a.personality) return Boolean(data.personalityTypes.find((t) => t.code === s.character.type)?.skills.includes(skill.id));
  if (a.manual) return false;
  // A hidden condition can stop a skill from being earned (Social Isolation: Borrow Money).
  if (s.hidden.some((h) => byId(data.hiddenConditions, h.id).blocksSkill === skill.id)) return false;
  if (a.at === 'graduation' && (s.phase === 'creator' || s.phase === 'college')) return false;
  if (!a.requires && !a.did) return false;
  const v = ruleValues(s, skill);
  return (
    Object.entries(a.requires ?? {}).every(([k, need]) => v[k] >= need) &&
    Object.entries(a.did ?? {}).every(([k, need]) => v[`did:${k}`] >= need)
  );
}

// A lost skill comes back only after you do the thing again: something its rule
// looks at has to be higher than it was when you lost it.
function canRegain(s, skill) {
  const then = s.skillsLost[skill.id];
  if (!then) return true;
  const now = ruleValues(s, skill);
  return Object.keys(now).some((k) => now[k] > (then[k] ?? 0));
}

export function gainSkill(s, id) {
  if (hasSkill(s, id)) return false;
  const again = Boolean(s.skillsLost[id]);
  delete s.skillsLost[id];
  s.skills.push(id);
  s.notes.push({ kind: again ? 'regained' : 'gained', id });
  if (!s.unread.includes(id)) s.unread.push(id);
  // Score: a skill counts once, however often it is lost and found again.
  const a = skillById(id).acquisition;
  if (!again && !a.start && !a.personality) record(s, 'skillGained', skillById(id).name);
  return true;
}

export function loseSkill(s, id) {
  if (!hasSkill(s, id)) return false;
  const skill = skillById(id);
  if (!skill.loss) throw new Error(`${skill.name} can't be lost (data/skills.js: loss is null).`);
  s.skills = s.skills.filter((x) => x !== id);
  s.unread = s.unread.filter((x) => x !== id);
  s.skillsLost[id] = ruleValues(s, skill);
  s.notes.push({ kind: 'lost', id });
  return true;
}

// ---------------------------------------------------------------- hidden conditions

export const hasHidden = (s, id) => s.hidden.some((h) => h.id === id);
export const hiddenStacks = (s, id) => s.hidden.find((h) => h.id === id)?.stacks ?? 0;

export function setHidden(s, id, stacks = 1) {
  byId(data.hiddenConditions, id); // throws on a typo
  s.hidden = s.hidden.filter((h) => h.id !== id);
  if (stacks > 0) s.hidden.push({ id, stacks });
}

function syncHidden(s) {
  // AI Dependency: one stack per AI shortcut, from the second shortcut on.
  const ai = byId(data.hiddenConditions, 'aiDependency');
  const n = s.counters.aiShortcuts;
  setHidden(s, 'aiDependency', n >= ai.minShortcuts ? n : 0);
  // Poor Academic Record: decided on graduation day (Poor Standing: a GPA under 2.5).
  // A run built without any classes (the simulator's exact stats) has no record at all.
  const graduated = s.phase !== 'creator' && s.phase !== 'college';
  const poor = graduated && s.college.classes.length > 0 && gpa(s) < data.grades.standings.find((st) => st.id === 'satisfactory').from;
  setHidden(s, 'poorAcademicRecord', poor ? 1 : 0);
  // Outstanding Debt: while you owe a friend.
  setHidden(s, 'outstandingDebt', s.debt > 0 ? 1 : 0);
  // Personality conditions (Version 1.4): gone for good once their clear rule is met.
  for (const h of [...s.hidden]) {
    const def = byId(data.hiddenConditions, h.id);
    if (def.clear && clearMet(s, def.clear)) {
      setHidden(s, h.id, 0);
      if (!s.hiddenCleared.includes(h.id)) s.hiddenCleared.push(h.id);
    }
  }
}

// Is a hidden condition's clear rule met? { requires: { friends: 2 } } or { did: { rest: 2 } }
function clearMet(s, rule) {
  const v = ruleValues(s, rule);
  return (
    Object.entries(rule.requires ?? {}).every(([k, need]) => v[k] >= need) &&
    Object.entries(rule.did ?? {}).every(([k, need]) => v[`did:${k}`] >= need)
  );
}

// ---------------------------------------------------------------- keeping it all up to date

export function syncSkills(s) {
  syncHidden(s); // first, so a condition that just cleared no longer blocks a skill
  for (const skill of data.skills) {
    if (hasSkill(s, skill.id)) continue;
    if (ruleMet(s, skill) && canRegain(s, skill)) gainSkill(s, skill.id);
  }
}

// ---------------------------------------------------------------- once per Round

export const usedThisRound = (s, id) => Boolean(s.roundUses[id]);
export function useThisRound(s, id) {
  s.roundUses[id] = true;
}
// A Round is prep plus the fight. Called when the next prep begins.
export function newRound(s) {
  s.roundUses = {};
}

// ---------------------------------------------------------------- news for the watch

// The player opened this skill in the watch's Skills app.
export function markRead(s, id) {
  s.unread = s.unread.filter((x) => x !== id);
}

export function takeNotes(s) {
  const notes = s.notes;
  s.notes = [];
  return notes;
}
