/*
  Skill rules (Version 1.2). Pure logic, no browser code, so the simulator and
  `npm run check` can use them.

  Where things live in the state (src/state.js):
    s.skills      ids of the skills you have, in the order you got them
    s.skillsLost  { id: { ...values of what it needs, at the moment it was lost } }
    s.hidden      hidden conditions (engine/hidden.js; never listed on screen)
    s.notes       news for the watch: [{ kind: 'gained' | 'regained' | 'lost', id }]
    s.unread      skills earned (or earned back) but not opened in the Skills app yet
    s.roundUses   conditional skills already used this Round: { borrowMoney: true }
    s.debt        money owed to a friend (Borrow Money)

  Use:
    syncSkills(s)            update the hidden conditions (engine/hidden.js), then
                             hand out every skill whose rule is now met. Called after anything changes
                             (college.applyEffect, career.applyCareerEffect).
    gainSkill(s, id)         for skills handed out by hand (an event reply, 3 stars)
    loseSkill(s, id)         take one away; it can come back (see canRegain)
    hasSkill(s, id)  (hasHidden and hiddenStacks are in engine/hidden.js)
    useThisRound(s, id) / usedThisRound(s, id) / newRound(s)
    takeNotes(s)             the screen calls this to show and clear the news
*/

import { data, byId } from '../data/index.js';
import { record, recordSkill } from './score.js';

import { syncHidden, measure } from './hidden.js';

export const skillById = (id) => byId(data.skills, id);
export const hasSkill = (s, id) => s.skills.includes(id);

// The skills you have, as data entries, in the order you got them.
export function heldSkills(s) {
  return s.skills.map(skillById);
}

/*
  What you did, as a number. `key` is:
    'work'      college years in which you worked a job
    'rest'      college years in which you rested
    'outreach'  times you met professional contacts (career fairs, networking
                events, coffee chats, meetups), when it didn't go badly
    anything else: an activity id, counted every time, in college and (Version
                1.9) in the city
*/
export function timesDid(s, key) {
  const acts = (s.college?.log ?? []).filter((e) => e.kind === 'activity');
  const city = (s.career?.log ?? []).filter((e) => e.kind === 'prep' && e.act);
  const years = (test) => new Set(acts.filter(test).map((e) => e.year)).size;
  if (key === 'work') return years((e) => e.act.tags?.includes('work'));
  if (key === 'rest') return years((e) => e.act.cat === 'rest');
  if (key === 'outreach') return [...acts, ...city].filter((e) => e.act.tags?.includes('outreach') && e.outcome?.id !== 'failure').length;
  return [...acts, ...city].filter((e) => e.id === key).length;
}

// A skill's ways to earn it: its own rule, plus any in `or` (Version 1.9).
// Each way is { requires, did, passed }; all of a way's parts must be met.
const routes = (a) => [a, ...(a.or ?? [])].filter((r) => r.requires || r.did || r.passed);

// Everything a rule looks at, as numbers: { projects: 2, 'did:rest': 1 }.
// `skill` is a skill (all its ways), or a hidden condition's `clear` rule.
// A key can be a stat, a counter, the GPA or a tally (data/hidden.js TALLIES).
function ruleValues(s, skill) {
  const out = {};
  for (const r of skill.acquisition ? routes(skill.acquisition) : [skill]) {
    for (const key of Object.keys(r.requires ?? {})) out[key] = measure(s, key);
    for (const key of Object.keys(r.did ?? {})) out[`did:${key}`] = timesDid(s, key);
    for (const id of r.passed ?? []) out[`passed:${id}`] = (s.college?.classes ?? []).some((c) => c.id === id && c.passed) ? 1 : 0;
  }
  return out;
}

function routeMet(s, r, v) {
  return (
    Object.entries(r.requires ?? {}).every(([k, need]) => v[k] >= need) &&
    Object.entries(r.did ?? {}).every(([k, need]) => v[`did:${k}`] >= need) &&
    (r.passed ?? []).every((id) => v[`passed:${id}`] >= 1)
  );
}

// Does the personality you picked start with this skill?
export const startsWithIt = (s, id) => Boolean(data.personalityTypes.find((t) => t.code === s.character.type)?.skills.includes(id));

// Is the skill's own rule met right now? ('manual' skills are only handed out,
// but may still have other ways in `or`.)
export function ruleMet(s, skill) {
  const a = skill.acquisition;
  if (a.start) return true;
  if (a.finance) return [a.finance].flat().includes(s.character.finance);
  if (a.personality && startsWithIt(s, skill.id)) return true;
  // A hidden condition can stop a skill from being earned (Social Isolation: Borrow Money).
  if (s.hidden.some((h) => byId(data.hiddenConditions, h.id).blocksSkill === skill.id)) return false;
  if (a.at === 'graduation' && (s.phase === 'creator' || s.phase === 'college')) return false;
  if (a.at === 'college' && s.phase !== 'college') return false;
  const ways = a.manual ? a.or ?? [] : routes(a);
  if (!ways.length) return false;
  const v = ruleValues(s, skill);
  return ways.some((r) => routeMet(s, r, v));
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
  // Score: a skill counts once, however often it is lost and found again. Skills
  // you start with (everyone's, your finances', your personality's) don't count.
  const a = skillById(id).acquisition;
  const born = a.start || (a.finance && ruleMet(s, skillById(id))) || (a.personality && startsWithIt(s, id));
  if (!again && !born) recordSkill(s, skillById(id));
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
  record(s, 'skillLost', skill.name, { key: id }); // counts once per skill
  return true;
}

// ---------------------------------------------------------------- hidden conditions

// The rules moved to engine/hidden.js in Version 1.7. Re-exported here so the
// files that already import them from this one keep working.
export { hasHidden, hiddenStacks, setHidden } from './hidden.js';

// ---------------------------------------------------------------- keeping it all up to date

export function syncSkills(s) {
  syncHidden(s); // first, so a condition that just cleared no longer blocks a skill
  for (const skill of data.skills) {
    if (hasSkill(s, skill.id)) {
      // A skill that lasts only while you keep something up (Scholarship
      // Recipient: a GPA of 3.0 in college). `keepIf` is checked in college only.
      const keep = skill.loss?.keepIf;
      if (keep && s.phase === 'college' && Object.entries(keep).some(([k, n]) => measure(s, k) < n)) loseSkill(s, skill.id);
      continue;
    }
    if (ruleMet(s, skill) && canRegain(s, skill)) gainSkill(s, skill.id);
  }
}

// ---------------------------------------------------------------- effects outside fights (Version 1.9)

// The `effect` of every skill you hold that has this key: [{ skill, e }].
export function skillEffects(s, key) {
  return heldSkills(s).filter((k) => k.effect?.[key] !== undefined).map((k) => ({ skill: k, e: k.effect[key] }));
}


/*
  Resourcefulness: once a period (a college year or a city round), a required
  payment you can't make in full costs a little less. Returns the amount off
  (0 when it doesn't apply); useRequiredLess marks it used.
*/
const periodKey = (s) => (s.phase === 'college' ? `year ${s.college.year}` : `round ${s.career?.round?.number ?? 0}`);
export function requiredLess(s, amount) {
  const [x] = skillEffects(s, 'scrapeBy');
  if (!x || s.stats.money >= amount || s.scrapedBy === periodKey(s)) return 0;
  return Math.min(amount, x.e);
}
export function useRequiredLess(s) {
  s.scrapedBy = periodKey(s);
}

/*
  Skills that pay or help as a period begins (a college year from the second
  on, or a city round). `apply` is the phase's own effect function
  (college.applyEffect or career.applyCareerEffect). Returns news for the
  screen: [{ kind: 'skill', skill, money?, energy? }].
    yearMoney   money each college year (Scholarship Recipient), college only
    savings     { per, max }: $100 for every `per` you hold, at most max (Financial Literacy)
    friendEnergy { belowPct, pct }: Energy back when you start a period low (Close Friendship)
*/
export function periodStart(s, apply) {
  const news = [];
  const college = s.phase === 'college';
  for (const { skill, e } of skillEffects(s, 'yearMoney')) {
    if (!college) continue;
    const got = apply(s, { money: e }).money ?? 0;
    if (got) news.push({ kind: 'skill', skill: skill.id, money: got });
  }
  for (const { skill, e } of skillEffects(s, 'savings')) {
    const n = Math.min(e.max, Math.floor(s.stats.money / e.per));
    const got = n ? apply(s, { money: n }).money ?? 0 : 0;
    if (got) news.push({ kind: 'skill', skill: skill.id, money: got });
  }
  for (const { skill, e } of skillEffects(s, 'friendEnergy')) {
    if (s.stats.energy >= (e.belowPct / 100) * s.stats.maxEnergy) continue;
    const got = apply(s, { energy: Math.round((e.pct / 100) * s.stats.maxEnergy) }).energy ?? 0;
    if (got) news.push({ kind: 'skill', skill: skill.id, energy: got });
  }
  return news;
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
