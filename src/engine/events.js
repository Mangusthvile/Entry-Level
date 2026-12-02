/*
  The event engine (Version 1.3, filled in Version 1.7 from the design
  document's "Events and Hidden Conditions"). Pure logic, no browser code.
  One engine for every event: college (end of year, inside an activity) and
  the city (halfway through a round). Data: src/data/events.js.

  EVENT TYPES (an event can have more than one: `type: ['consequence', 'emergency']`)
    activity      inside an activity, after you pick it and before its roll
    random        drawn from the pool by weight (the default)
    opportunity   drawn like a random one, but only once you have earned
                  something (a skill, friends, a job): its `when` says what
    consequence   comes ahead of the pool whenever its rule is true
    emergency     comes ahead of everything whenever its rule is true
    recurring     guaranteed: rent, payday, debt repayment, family help
                  (RECURRING_EVENTS; the screens show them, not this draw)

  WHEN an event can happen: every part of its `when` that is there must be true.
    needs        minimum values (engine/values.js): { projects: 2, gpa: 3.5 }
    below        values that must be UNDER a number: { gpa: 2, energy: 12 }
    years        college years it can happen in: [3, 4]
    rounds       city rounds it can happen in: [2, 3]
    employed     true = only once you have a job, false = only before
    finance      finance tiers it can happen to: ['poor', 'workingClass']
    hasSkill / lacksSkill     a skill id (or a list: all / none of them)
    hasHidden / lacksHidden   a hidden condition id (or a list: all / none)
    hasItem      an item id you own (or a list: any of them)
    lacksItem    an item id you don't own
    lostSkill    a skill you have lost
    didThisYear  an activity id or 'cat:<category>' done this college year (any of a list)
    didThisRound the same for this city round
    category / activities     activity events: the activity's category / ids

  HOW LIKELY (eventWeight): its own weight, times
    weight       its base weight (default 1)
    weightPer    { charisma: 0.15 }: +15% for each point of Charisma
    places       city places where it is 3 times as likely, right after you did something there
    the personality's eventOdds (data/creator.js, by event id)
    the finance tier's eventOdds (by tag), the skills' eventOdds (by tag), and
    the hidden conditions' odds (by tag; data/hidden.js). A weight of 0 never happens.

  REPLIES (choices) can be limited too:
    needsSkill   only shown if you have this skill (an unlocked reply)
    needsItem    only shown if you own this item (a utility: the Backup Drive)
    needs        minimum values to pick it; shown greyed with "Needs Charisma 4" if not
    blockedBy    a hidden condition (or a list) that makes it unavailable. Shown greyed
                 with the condition's blockedText (or the reply's own), never its name.
*/

import { data } from '../data/index.js';
import { valueOf, missing } from './values.js';
import { hasSkill } from './skills.js';
import { hasHidden, hiddenDef, syncHidden } from './hidden.js';

const list = (x) => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
export const typesOf = (ev) => list(ev.type ?? 'random');
export const isType = (ev, type) => typesOf(ev).includes(type);

// How soon a type comes: emergencies, then consequences, then the pool.
const urgency = (ev) => (isType(ev, 'emergency') ? 0 : isType(ev, 'consequence') ? 1 : 2);

// You have a job once The Job Hunt is beaten (data/career.js PREP.employedAfter).
function employed(s) {
  const at = s.career.ladder.indexOf(data.prep.employedAfter);
  return s.phase !== 'college' && at >= 0 && s.career.bossIndex > at;
}

// What was done this college year, or this city round, as ids and 'cat:<category>'.
function doneIn(entries) {
  const done = new Set();
  for (const e of entries) {
    done.add(e.id);
    if (e.act?.cat) done.add(`cat:${e.act.cat}`);
    if (e.act?.place) done.add(`place:${e.act.place}`);
  }
  return done;
}
const doneThisYear = (s) => doneIn(s.college.log.filter((e) => e.year === s.college.year && e.kind === 'activity'));
const doneThisRound = (s) => doneIn((s.career.log ?? []).filter((e) => e.round === s.career.round?.number));

// Is this event possible right now? ctx.act is the activity, for activity events.
export function eventPossible(s, ev, ctx = {}) {
  const w = ev.when ?? {};
  const act = ctx.act ?? null;
  if (missing(s, w.needs).length) return false;
  for (const [key, limit] of Object.entries(w.below ?? {})) if (!(valueOf(s, key) < limit)) return false;
  if (w.years && !(s.phase === 'college' && w.years.includes(s.college.year))) return false;
  if (w.rounds && !(s.phase === 'career' && w.rounds.includes(s.career.bossIndex + 1))) return false;
  if (w.employed !== undefined && employed(s) !== w.employed) return false;
  if (w.finance && !w.finance.includes(s.character.finance)) return false;
  if (!list(w.hasSkill).every((id) => hasSkill(s, id))) return false;
  if (list(w.lacksSkill).some((id) => hasSkill(s, id))) return false;
  if (!list(w.hasHidden).every((id) => hasHidden(s, id))) return false;
  if (list(w.lacksHidden).some((id) => hasHidden(s, id))) return false;
  if (w.hasItem && !list(w.hasItem).some((id) => s.career.items.includes(id))) return false;
  if (w.lacksItem && s.career.items.includes(w.lacksItem)) return false;
  if (w.lostSkill && !s.skillsLost[w.lostSkill]) return false;
  if (w.didThisYear && !list(w.didThisYear).some((x) => doneThisYear(s).has(x))) return false;
  if (w.didThisRound && !list(w.didThisRound).some((x) => doneThisRound(s).has(x))) return false;
  if (w.category && act?.cat !== w.category) return false;
  if (w.activities && !w.activities.includes(act?.id)) return false;
  return true;
}

/*
  How likely an event is next to the others (see the top of this file).
  ctx.place: the city place you were just at.
*/
export function eventWeight(s, ev, ctx = {}) {
  const w = ev.when ?? {};
  let x = w.weight ?? 1;
  for (const [key, per] of Object.entries(w.weightPer ?? {})) x *= 1 + per * valueOf(s, key);
  if (ctx.place && w.places?.includes(ctx.place)) x *= data.prep.placeEventOdds;
  const type = data.personalityTypes.find((t) => t.code === s.character.type);
  x *= type?.eventOdds?.[ev.id] ?? 1;
  const tier = data.financeTiers.find((f) => f.id === s.character.finance);
  const skills = s.skills.map((id) => data.skills.find((k) => k.id === id));
  for (const tag of ev.tags ?? []) {
    x *= tier?.eventOdds?.[tag] ?? 1;
    for (const k of skills) x *= k.eventOdds?.[tag] ?? 1;
    for (const h of s.hidden) x *= hiddenDef(h.id).odds?.[tag] ?? 1;
  }
  return x;
}

// Pick one from a pool by weight.
export function pickEvent(s, pool, rng, ctx = {}) {
  const total = pool.reduce((sum, e) => sum + eventWeight(s, e, ctx), 0);
  let at = rng() * total;
  for (const e of pool) {
    at -= eventWeight(s, e, ctx);
    if (at < 0) return e;
  }
  return pool.at(-1);
}

// The events of a list that could happen now: not seen yet (each once a run),
// rule true, and a weight above 0.
export function openEvents(s, events, ctx = {}) {
  syncHidden(s); // conditions are up to date before any rule reads them
  return events.filter((e) => !s.eventsSeen.includes(e.id) && eventPossible(s, e, ctx) && eventWeight(s, e, ctx) > 0);
}

/*
  Draw events from a list:
    urgent   emergencies, then consequences, whose rule is true (up to urgentMax)
    then     drawn from the rest by weight: up to `want` in all (college), or
             `want` more on top of the urgent ones (city: stack = true)
  Never more than `max`. Each drawn event is marked as seen.
*/
export function drawEvents(s, events, { want, max, urgentMax = max, stack = false, ctx = {}, rng = Math.random }) {
  const open = openEvents(s, events, ctx);
  const out = open
    .filter((e) => urgency(e) < 2)
    .sort((a, b) => urgency(a) - urgency(b))
    .slice(0, Math.min(urgentMax, max));
  const pool = open.filter((e) => urgency(e) === 2);
  const target = Math.min(max, stack ? out.length + want : Math.max(out.length, want));
  while (out.length < target && pool.length) {
    const ev = pickEvent(s, pool, rng, ctx);
    pool.splice(pool.indexOf(ev), 1);
    out.push(ev);
  }
  for (const e of out) s.eventsSeen.push(e.id);
  return out;
}

/*
  The events for the end of this college year, in the order they arrive:
  emergencies and consequences whose rule is true, then the pool, to the usual
  number (COLLEGE.eventsPerYear). Never more than COLLEGE.maxEventsPerYear.
*/
export function yearEndEvents(s, rng = Math.random) {
  const C = data.college;
  return drawEvents(s, data.collegeEvents, { want: C.eventsPerYear, max: C.maxEventsPerYear, rng });
}

/*
  An event inside an activity: after you pick it, before its roll. Returns the
  event or null. At most COLLEGE.activityEventsPerYear a year, each once per run.
*/
export function activityEvent(s, act, rng = Math.random) {
  const C = data.college;
  if ((s.college.activityEvents ?? 0) >= C.activityEventsPerYear) return null;
  const pool = openEvents(s, data.activityEvents, { act });
  if (!pool.length || rng() >= C.activityEventChance) return null;
  const ev = pickEvent(s, pool, rng, { act });
  s.eventsSeen.push(ev.id);
  s.college.activityEvents = (s.college.activityEvents ?? 0) + 1;
  return ev;
}

/*
  The city's events, halfway through a round (engine/career.js prepEventDue):
  at most one emergency or consequence (from round 1), and one from the pool
  (from PREP.eventsFromRound). ctx.place makes that place's events likelier.
*/
export function cityEvents(s, rng = Math.random, ctx = {}) {
  const round = s.career.bossIndex + 1;
  const want = round >= data.prep.eventsFromRound ? 1 : 0;
  return drawEvents(s, data.careerEvents, { want, max: 2, urgentMax: 1, stack: true, ctx, rng });
}

/*
  A conversation (Version 1.7, after review): a rare event where a reply leads
  to more messages and another choice. A reply's `next` is the next step:
  { lead, choices }. nextStep returns it as an event of its own (same id, name
  and sender), so the same reply rules and the same choose functions work on
  it; null when the reply ends the conversation.
*/
export const isConversation = (ev) => ev.choices.some((c) => c.next);
export function nextStep(ev, choice) {
  if (!choice.next) return null;
  return { ...ev, lead: choice.next.lead, choices: choice.next.choices, step: (ev.step ?? 1) + 1 };
}

// Can this reply be seen, and can it be chosen? (Money and Time are checked by the caller.)
export function choiceOpen(s, choice) {
  if (choice.needsSkill && !hasSkill(s, choice.needsSkill)) return { shown: false, ok: false, why: '' };
  // A utility you own (Version 1.5) unlocks a reply: the Backup Drive.
  if (choice.needsItem && !(s.career?.items ?? []).includes(choice.needsItem)) return { shown: false, ok: false, why: '' };
  const blocker = list(choice.blockedBy).find((id) => hasHidden(s, id));
  if (blocker) return { shown: true, ok: false, why: choice.blockedText ?? hiddenDef(blocker).blockedText ?? "You can't bring yourself to.", blockedBy: blocker };
  const miss = missing(s, choice.needs);
  if (miss.length) {
    const label = (k) => data.stats.find((x) => x.key === k)?.label ?? data.counters.find((x) => x.key === k)?.short ?? k;
    return { shown: true, ok: false, why: `Needs ${miss.map((m) => `${label(m.key)} ${m.need}`).join(', ')}` };
  }
  return { shown: true, ok: true, why: '' };
}

// The roll a reply asks for: a d6, plus a third of the average of its attributes.
export function replyRoll(s, choice) {
  if (!choice.roll) return null;
  const attrs = choice.roll.attrs ?? [];
  const bonus = attrs.length ? Math.floor(attrs.reduce((sum, k) => sum + valueOf(s, k), 0) / attrs.length / data.college.attrsPerBonus) : 0;
  return { ...choice.roll, sides: 6, bonus };
}
