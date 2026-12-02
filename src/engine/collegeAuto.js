/*
  Plays a college year by itself, from a short plan (Version 1.3). Nobody
  clicks: dev mode uses it to jump ahead, and the simulator and `npm run check`
  use it to play thousands of colleges. Pure logic, no browser code.

  A plan is a list of things to try, in order. Each entry is an activity id
  ('smallGame') or one of these words, which pick for you:
    'class'       the next class you can take, in catalogue order
    'project'     the hardest project you can start
    'internship'  the best internship you qualify for
    'club'        a club (a different one each time, when it can)
    'job'         the job that pays most for its Time
    'rest'        the rest that gives most Energy
    'friend'      something that makes a friend
    'outreach'    a career fair or networking event
  Anything that can't be taken when its turn comes is skipped (and counted).

  What it does without being asked, like a sensible player:
    - works until this year's bills are covered (opts.payBills, on by default)
    - rests first when it hasn't the Energy for the next thing
    - takes a class before the year ends, since one is required
*/

import { data } from '../data/index.js';
import * as college from './college.js';
import * as events from './events.js';

const byCat = (cat) => data.activities.filter((a) => a.cat === cat);
// Can be taken, and doesn't spend money the bills need (when nobody would cover them).
const ok = (s, act) => {
  if (!college.activityStatus(s, act).ok) return false;
  const tight = (act.money ?? 0) < 0 && s.stats.money + act.money < college.finance(s).bill && college.billStatus(s).help <= 0;
  return !tight;
};

const PICK = {
  class: (s) => byCat('classes').find((a) => ok(s, a)),
  project: (s) => byCat('projects').filter((a) => ok(s, a)).at(-1),
  internship: (s) => byCat('internships').filter((a) => ok(s, a)).at(-1),
  club: (s) => {
    const open = byCat('clubs').filter((a) => ok(s, a));
    const done = new Set(s.college.log.filter((e) => e.kind === 'activity').map((e) => e.id));
    return open.find((a) => !done.has(a.id)) ?? open[0];
  },
  // The shortest job that covers what the bills still need; else the best paid for its Time.
  job: (s) => {
    const open = byCat('employment').filter((a) => ok(s, a) && !a.pay);
    const gap = college.finance(s).bill - s.stats.money;
    const enough = open.filter((a) => a.money >= gap).sort((a, b) => a.time - b.time || b.money - a.money)[0];
    return enough ?? open.sort((a, b) => b.money / b.time - a.money / a.time)[0];
  },
  rest: (s) => byCat('rest').filter((a) => ok(s, a)).sort((a, b) => college.energyFor(s, b) - college.energyFor(s, a))[0],
  friend: (s) => byCat('socialize').find((a) => a.tags?.includes('friends') && ok(s, a)),
  outreach: (s) => byCat('socialize').find((a) => a.tags?.includes('outreach') && ok(s, a)),
};

function find(s, entry) {
  if (PICK[entry]) return PICK[entry](s) ?? null;
  const act = data.activities.find((a) => a.id === entry);
  if (!act) throw new Error(`Plan entry "${entry}" is not an activity or a plan word (engine/collegeAuto.js).`);
  return ok(s, act) ? act : null;
}

/*
  Reply to an event. opts.reply(ev, open) may choose (open = the indexes that
  can be chosen); by default the first one that can be.
*/
function reply(s, ev, opts, act = null) {
  const open = ev.choices.map((_, i) => i).filter((i) => college.eventChoiceStatus(s, ev, i, act).ok);
  if (!open.length) return null;
  const want = opts.reply ? opts.reply(ev, open) : open[0];
  return open.includes(want) ? want : open[0];
}

// Do one activity, with whatever event comes up inside it.
function take(s, act, rng, opts) {
  let mods = {};
  const ev = college.activityEvent(s, act, rng);
  if (ev) {
    const i = reply(s, ev, opts, act);
    if (i !== null) mods = college.chooseActivityEvent(s, ev, i, act).mods;
  }
  return college.doActivity(s, act.id, rng, mods);
}

/*
  Play the current year from its start to the start of the next one (or to
  graduation, or to failing out). Returns { done: [...], skipped: [...] }.
    opts.payBills  false = don't take jobs for the bills
    opts.reply     how to answer events (see reply)
*/
export function autoYear(s, plan, rng = Math.random, opts = {}) {
  college.startYear(s);
  const out = { done: [], skipped: [] };
  const act = (a) => out.done.push(take(s, a, rng, opts));

  // Work until the bills are covered.
  if (opts.payBills !== false) {
    for (let guard = 0; guard < 5 && s.stats.money < college.finance(s).bill; guard++) {
      const job = PICK.job(s);
      if (!job) break;
      act(job);
    }
  }
  for (const entry of plan) {
    let a = find(s, entry);
    if (!a) {
      out.skipped.push(entry);
      continue;
    }
    // Not enough Energy for it: rest first if there is Time for both.
    if (college.activityStatus(s, a).tired) {
      const nap = PICK.rest(s);
      if (nap && s.college.timeLeft - nap.time - a.time >= (a.cat === 'classes' ? 0 : college.heldTime(s))) act(nap);
      a = find(s, entry);
      if (!a) {
        out.skipped.push(entry);
        continue;
      }
    }
    act(a);
  }
  // Still short for the bills: one more shift, if there is Time.
  if (opts.payBills !== false && s.stats.money < college.finance(s).bill) {
    const job = PICK.job(s);
    if (job) act(job);
  }
  // A class is required.
  if (college.heldTime(s) > 0) {
    const cls = PICK.class(s);
    if (cls) act(cls);
  }

  const bills = college.payBills(s);
  if (!bills.paid) return { ...out, failed: 'money' };
  for (const first of college.yearEndEvents(s, rng)) {
    // A conversation goes on while a reply leads to another step.
    for (let ev = first; ev; ) {
      const i = reply(s, ev, opts);
      if (i === null) break;
      const done = college.chooseEvent(s, ev, i, rng);
      ev = done.success ? events.nextStep(ev, ev.choices[i]) : null;
    }
  }
  return { ...out, ...college.finishYear(s) };
}

// Play all of college from where it stands. `plans` is one plan per year (a
// short list repeats its last year). Returns the last year's result.
export function autoCollege(s, plans, rng = Math.random, opts = {}) {
  let last = {};
  while (s.phase === 'college') {
    const plan = plans[Math.min(s.college.year, plans.length) - 1] ?? [];
    last = autoYear(s, plan, rng, opts);
  }
  return last;
}

// A plan a careful student might follow (dev mode's jumps, and a baseline for checks).
export const CAREFUL_PLAN = [
  ['class', 'class', 'personalWebsite', 'club', 'friend', 'rest'],
  ['class', 'class', 'project', 'club', 'outreach', 'rest'],
  ['class', 'internship', 'project', 'club', 'rest'],
  ['class', 'internship', 'class', 'outreach', 'rest'],
];
