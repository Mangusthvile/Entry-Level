/*
  The event engine (Version 1.3; design document "College Events" and "Event
  System"). Small on purpose: Version 1.7 fills it with many more events and
  rule kinds. Pure logic, no browser code.

  An event (src/data/events.js) can carry a `when` rule. Every part of the rule
  that is present must be true for the event to be possible:

    needs        minimum values (engine/values.js): { projects: 2, gpa: 3.5 }
    below        values that must be UNDER a number: { gpa: 2, energy: 12 }
    years        college years it can happen in: [3, 4]
    probation    true = only while on Academic Probation
    hasSkill     a skill id (or a list: all of them)
    lacksSkill   a skill id (or a list: none of them)
    hasHidden    a hidden condition id
    didThisYear  an activity id or 'cat:<category>' done this year (or a list: any of them)
    category     activity events: the activity's category
    activities   activity events: only these activity ids

  And how it is chosen:
    type         'consequence'  happens whenever its rule is true (once per run)
                 'random'       drawn from the pool (the default)
    weight       random events: how likely next to the others (default 1). The
                 personality's eventOdds multiply it (eventWeight).

  Replies (choices) can be limited too:
    needsSkill   only shown if you have this skill (an unlocked reply)
    blockedBy    not available while you carry this hidden condition
    needsItem    only shown if you own this item (a utility, Version 1.5)
*/

import { data } from '../data/index.js';
import { valueOf, missing, gpa } from './values.js';
import { hasSkill, hasHidden } from './skills.js';

const list = (x) => (x === undefined ? [] : Array.isArray(x) ? x : [x]);

// What happened this year, as the things `didThisYear` can name.
function doneThisYear(s) {
  const year = s.college.year;
  const done = new Set();
  for (const e of s.college.log) {
    if (e.year !== year || e.kind !== 'activity') continue;
    done.add(e.id);
    done.add(`cat:${e.act.cat}`);
  }
  return done;
}

// On Academic Probation right now: at least one class taken, and a GPA under 2.0.
const onProbation = (s) => s.college.classes.length > 0 && gpa(s) < data.grades.probationBelow;

// Is this event possible right now? `act` is the activity for activity events.
export function eventPossible(s, ev, act = null) {
  const w = ev.when ?? {};
  if (missing(s, w.needs).length) return false;
  for (const [key, limit] of Object.entries(w.below ?? {})) if (!(valueOf(s, key) < limit)) return false;
  if (w.years && !w.years.includes(s.college.year)) return false;
  if (w.probation && !onProbation(s)) return false;
  if (!list(w.hasSkill).every((id) => hasSkill(s, id))) return false;
  if (list(w.lacksSkill).some((id) => hasSkill(s, id))) return false;
  if (w.hasHidden && !hasHidden(s, w.hasHidden)) return false;
  if (w.didThisYear) {
    const done = doneThisYear(s);
    if (!list(w.didThisYear).some((x) => done.has(x))) return false;
  }
  if (w.category && act?.cat !== w.category) return false;
  if (w.activities && !w.activities.includes(act?.id)) return false;
  return true;
}

// How likely an event is next to the others: its own weight times the
// personality's odds for it (data/creator.js eventOdds, Version 1.4).
export function eventWeight(s, ev) {
  const type = data.personalityTypes.find((t) => t.code === s.character.type);
  return (ev.when?.weight ?? 1) * (type?.eventOdds?.[ev.id] ?? 1);
}

// Pick one from a pool by weight.
export function pickEvent(s, pool, rng) {
  const total = pool.reduce((sum, e) => sum + eventWeight(s, e), 0);
  let at = rng() * total;
  for (const e of pool) {
    at -= eventWeight(s, e);
    if (at < 0) return e;
  }
  return pool.at(-1);
}

/*
  The events for the end of this college year, in the order they arrive:
  every consequence whose rule is true, then random ones to fill up to the
  usual number (COLLEGE.eventsPerYear). Never more than COLLEGE.maxEventsPerYear.
  Each event happens once per run (s.eventsSeen).
*/
export function yearEndEvents(s, rng = Math.random) {
  const C = data.college;
  const open = data.collegeEvents.filter((e) => !s.eventsSeen.includes(e.id) && eventPossible(s, e));
  const out = open.filter((e) => e.when?.type === 'consequence').slice(0, C.maxEventsPerYear);
  const pool = open.filter((e) => e.when?.type !== 'consequence');
  const want = Math.min(C.maxEventsPerYear, Math.max(out.length, C.eventsPerYear));
  while (out.length < want && pool.length) {
    const ev = pickEvent(s, pool, rng);
    pool.splice(pool.indexOf(ev), 1);
    out.push(ev);
  }
  for (const e of out) s.eventsSeen.push(e.id);
  return out;
}

/*
  An event inside an activity: after you pick it, before its roll. Returns the
  event or null. At most COLLEGE.activityEventsPerYear a year, each once per run.
*/
export function activityEvent(s, act, rng = Math.random) {
  const C = data.college;
  if ((s.college.activityEvents ?? 0) >= C.activityEventsPerYear) return null;
  const pool = data.activityEvents.filter((e) => !s.eventsSeen.includes(e.id) && eventPossible(s, e, act));
  if (!pool.length || rng() >= C.activityEventChance) return null;
  const ev = pickEvent(s, pool, rng);
  s.eventsSeen.push(ev.id);
  s.college.activityEvents = (s.college.activityEvents ?? 0) + 1;
  return ev;
}

// Can this reply be seen, and can it be chosen? (Money is checked by the caller.)
export function choiceOpen(s, choice) {
  if (choice.needsSkill && !hasSkill(s, choice.needsSkill)) return { shown: false, ok: false, why: '' };
  // A utility you own (Version 1.5) unlocks a reply: the Backup Drive.
  if (choice.needsItem && !(s.career?.items ?? []).includes(choice.needsItem)) return { shown: false, ok: false, why: '' };
  if (choice.blockedBy && hasHidden(s, choice.blockedBy)) return { shown: true, ok: false, why: "You can't bring yourself to." };
  return { shown: true, ok: true, why: '' };
}
