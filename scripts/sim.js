/*
  Fight simulator. Plays thousands of runs in Node and prints win rates, stars
  and the Score (Version 1.8).

    npm run sim                              the "balanced" build, 2000 runs
    npm run sim -- --build classesOnly       another build (see scripts/sim-builds.js)
    npm run sim -- --all                     every build, one line each
    npm run sim -- --stats knowledge=6,projects=4,clubs=2,gpa=3.2
                                             one exact character instead of a build
    npm run sim -- --boss techInterview      only that fight, at full Energy
    npm run sim -- --log                     also print run 1, fight by fight
    npm run sim -- --help                    every option

  Nobody clicks in a simulation, so it plays by simple fixed rules:
    college  The build's four-year plan, played by the shared autoplayer
             (src/engine/collegeAuto.js): it also takes jobs for the bills, rests
             when it is out of Energy and takes the one class a year that is
             required. A run that fails college (GPA under 2.0 after Senior year,
             or a bill nobody could pay) never reaches the career: it is counted
             and shown as "failed college".
    prep    The city (Version 1.5), until the round's Time runs out: rest at the
             Apartment if Energy is under 75% (change with --rest-below; with
             --items it eats food first); work at the Employment Agency if the
             rent isn't covered yet; make a friend at the Café if it has none;
             Polish Portfolio if the boss is weak to Show Portfolio, Lunch with a
             Friend if it is weak to Teammate; else study at the Library (Write
             Code), with Cardio for Max Energy every other round. Rent is paid
             as it leaves for the fight; a rent nobody can pay ends the run.
    items    Off unless --items. Then it books a mentor once a round (a Mentor Call),
             buys a Backup Drive and the Headphones when money is spare, and
             before each fight buys what it can afford above the rent (Rubber
             Duck, Energy Drink, Coffee). In the fight it uses Coffee and Rubber
             Duck at the start, an Energy Drink when 10 or more below max Energy,
             and Mentor Call when the next hit would drop you under 30%.
    events   Career events are off unless --events (then a random reply). With
             them on, they come halfway through each round (Version 1.7: an
             emergency or consequence in any round, one from the pool).
             College events always happen. They get a random reply, unless the
             build says otherwise (`reply` in scripts/sim-builds.js).
    --real   Plays like a real player: items and career events both on. The
             Stage 7 balance targets are judged this way.
*/

import { data, byId } from '../src/data/index.js';
import { createState } from '../src/state.js';
import * as college from '../src/engine/college.js';
import * as eventsEngine from '../src/engine/events.js';
import * as battle from '../src/engine/battle.js';
import { autoYear } from '../src/engine/collegeAuto.js';
import { syncSkills, hasHidden } from '../src/engine/skills.js';
import * as career from '../src/engine/career.js';
import { makeRng } from '../src/engine/rng.js';
import * as score from '../src/engine/score.js';
import { moneyText } from '../src/ui/format.js';
import { BUILDS, DEFAULT_CHARACTER, randomPlan } from './sim-builds.js';

// ---------------------------------------------------------------- options

const HELP = `
npm run sim -- [options]

  --build NAME       a named build: ${Object.keys(BUILDS).join(', ')}
  --all              run every build and print one line each
  --stats LIST       an exact character instead of a build (no college is played), e.g.
                     knowledge=6,charisma=3,experience=2,discipline=1,
                     creativity=2,adaptability=1,maxEnergy=72,
                     projects=4,clubs=2,internships=1,friends=1,users=1,aiShortcuts=0,
                     gpa=3.2,classesPassed=6
                     (anything left out keeps its starting value. projects is the
                     Portfolio strength. gpa is 0 to 4: 3.5 or more graduates with
                     Academic Honors, under 2.5 with a Poor Academic Record; left
                     out, there is no record either way. classesPassed 5 or more
                     gives Fundamentals.)
  --interest ID      games or software
  --finance ID       ${data.financeTiers.map((t) => t.id).join(', ')}
  --type CODE        a personality type, e.g. ENFP, or "mix": every run uses
                     the next of the 16 types in turn (the Stage 7 targets use this)
  --types            one line per personality type, for the build (default
                     balanced): no type should read as a better developer
  --boss ID          only this fight, at full Energy: ${data.bosses.map((b) => b.id).join(', ')}
  --runs N           how many runs (default 2000)
  --rest-below N     prep Rests while Energy is under N% of max (default 75)
  --seed N           the same seed gives the same numbers every time
  --items            buy and use shop items (off by default)
  --events           career events between bosses (off by default; college
                     events always happen, with a random reply unless the build
                     has its own way of replying)
  --real             play like a real player: --items and --events together
                     (the Stage 7 targets are judged this way)
  --log              print run 1 in full, fight by fight
  --skills           (Version 1.9) every build, both interests, types mixed, with
                     items and events: how often each skill is earned by the
                     end of a run, and how many skills a run ends with
`;

const VALUE_OPTIONS = ['build', 'stats', 'interest', 'finance', 'type', 'boss', 'runs', 'seed', 'rest-below'];

function parseArgs(argv) {
  const o = { runs: 2000, 'rest-below': 75 };
  const flags = new Set(['all', 'types', 'items', 'events', 'real', 'log', 'help', 'skills']);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) fail(`Not an option: ${a}`);
    const key = a.slice(2);
    if (flags.has(key)) { o[key] = true; continue; }
    if (!VALUE_OPTIONS.includes(key)) fail(`Unknown option: ${a}`);
    const value = argv[++i];
    if (value === undefined) fail(`${a} needs a value`);
    o[key] = value;
  }
  if (o.real) { o.items = true; o.events = true; }
  o.runs = Number(o.runs);
  o.restBelow = Number(o['rest-below']) / 100;
  if (!(o.restBelow >= 0 && o.restBelow <= 1)) fail('--rest-below must be a number from 0 to 100');
  if (!(o.runs > 0)) fail('--runs must be a number above 0');
  o.seed = o.seed === undefined ? Date.now() % 1e9 : Number(o.seed);
  if (o.build && !BUILDS[o.build]) fail(`No build "${o.build}". Builds: ${Object.keys(BUILDS).join(', ')}`);
  if (o.boss) byIdOrFail(data.bosses, o.boss, 'boss');
  if (o.finance) byIdOrFail(data.financeTiers, o.finance, 'finance tier');
  if (o.interest) byIdOrFail(data.interests, o.interest, 'interest');
  if (o.type && o.type.toUpperCase() !== 'MIX' && !data.personalityTypes.some((t) => t.code === o.type.toUpperCase())) fail(`No personality type "${o.type}"`);
  if (o.stats) o.statsList = parseStats(o.stats);
  return o;
}

// Names --stats understood before Version 1.3, and what to type now.
const OLD_STATS = {
  grades: 'Coursework became real class grades in Version 1.3. Use gpa=3.2 (0 to 4) and classesPassed=6 instead.',
  skill: 'Use knowledge instead.',
  portfolio: 'Use projects instead (the Portfolio strength).',
  network: 'Use charisma instead.',
};

function parseStats(text) {
  // gpa and classesPassed are not kept anywhere: they are worked out from the
  // class records (engine/values.js), so statsCharacter writes records to match.
  const known = new Set([...Object.keys(data.startingStats), 'money', 'energy', ...data.counters.map((c) => c.key), 'gpa', 'classesPassed']);
  const out = {};
  for (const pair of text.split(',')) {
    const [k, v] = pair.split('=').map((x) => x.trim());
    if (OLD_STATS[k]) fail(`"${k}" is gone. ${OLD_STATS[k]}`);
    if (!known.has(k)) fail(`Unknown stat "${k}". Known: ${[...known].join(', ')}`);
    if (!(Number(v) >= 0)) fail(`${k} needs a number, got "${v}"`);
    out[k] = Number(v);
  }
  if (out.gpa > 4) fail('gpa goes from 0 to 4');
  if (out.classesPassed !== undefined && !Number.isInteger(out.classesPassed)) fail('classesPassed needs a whole number');
  return out;
}

function byIdOrFail(list, id, what) {
  if (!list.some((x) => x.id === id)) fail(`No ${what} "${id}". Try: ${list.map((x) => x.id).join(', ')}`);
}

function fail(msg) {
  console.error(`\n  ${msg}\n${HELP}`);
  process.exit(1);
}

// ---------------------------------------------------------------- making a character

// n = run number: with --type mix, run n uses type n of the 16 (in turn).
function characterFor(o, build, n = 0) {
  const c = { ...DEFAULT_CHARACTER, ...(build?.character ?? {}) };
  if (o.interest) c.interest = o.interest;
  if (o.finance) c.finance = o.finance;
  if (o.type) c.type = o.type.toUpperCase();
  if (c.type === 'MIX') c.type = data.personalityTypes[n % data.personalityTypes.length].code;
  return c;
}

function newState(c) {
  return createState({ name: 'Sim', interest: c.interest, finance: c.finance, type: c.type });
}

// How a build answers college events (`reply` in scripts/sim-builds.js).
// The autoplayer hands over the event and the replies that can be chosen.
function replyFor(build, rng) {
  const random = (open) => open[Math.floor(rng() * open.length)];
  const how = build.reply ?? 'random';
  if (how === 'first') return (ev, open) => open[0];
  if (how === 'ai') {
    return (ev, open) => {
      const ai = open.find((i) => (ev.choices[i].effect?.aiShortcuts ?? 0) > 0);
      return ai ?? random(open);
    };
  }
  if (how !== 'random') throw new Error(`A build's reply must be 'random', 'first' or 'ai', not "${how}".`);
  return (ev, open) => random(open);
}

/*
  Play college with the build's plan, a year at a time, through the shared
  autoplayer (src/engine/collegeAuto.js). It stops at graduation, or when
  college fails (s.college.failed is then 'gpa' or 'money').
  Returns the plan entries that couldn't be taken, as "smallGame (year 2)".
*/
function playCollege(s, build, rng) {
  const skipped = [];
  const opts = { reply: replyFor(build, rng) };
  const everything = data.activities.map((a) => a.id);
  s.phase = 'college';
  for (let guard = 0; s.phase === 'college' && guard < 10; guard++) {
    const year = s.college.year;
    if (build.plans === 'random') {
      // Skipped entries mean nothing here: most of a random list never fits.
      autoYear(s, randomPlan(everything, rng), rng, opts);
    } else {
      const out = autoYear(s, build.plans[year - 1] ?? [], rng, opts);
      for (const entry of out.skipped) skipped.push(`${entry} (year ${year})`);
    }
  }
  return skipped;
}

/*
  Class records that give this GPA and this many passed classes (for --stats).
  The GPA is the average of the grades, so every record simply gets the GPA as
  its grade. A GPA needs at least one class, so there is always one record.
*/
function classRecords(gpaWanted = 3, passed = 1) {
  const classes = data.activities.filter((a) => a.cat === 'classes');
  const out = [];
  for (let i = 0; i < Math.max(1, passed); i++) {
    out.push({ id: classes[i % classes.length].id, grade: gpaWanted, year: 1 + (i % data.college.years), passed: gpaWanted >= data.grades.pass });
  }
  return out;
}

// An exact character from --stats (no college played).
function statsCharacter(c, stats) {
  const s = newState(c);
  const { gpa, classesPassed, ...rest } = stats;
  for (const [k, v] of Object.entries(rest)) {
    if (k in s.counters) s.counters[k] = v;
    else s.stats[k] = v;
  }
  if (gpa !== undefined || classesPassed !== undefined) s.college.classes = classRecords(gpa, classesPassed);
  s.stats.energy = s.stats.maxEnergy;
  s.phase = 'graduation';
  return s;
}

// ---------------------------------------------------------------- autopilot

const pickReply = (s, ev, rng) => {
  const ok = ev.choices.map((_, i) => i).filter((i) => college.eventChoiceStatus(s, ev, i).ok);
  return ok[Math.floor(rng() * ok.length)];
};

function prep(s, o, rng) {
  const boss = byId(data.bosses, career.currentBoss(s));
  const r = s.career.round;
  // Open, and leaves the rent (a real player sees the rent chip go red).
  const open = (id) => {
    const act = career.prepActivityById(id);
    const st = career.prepActivityStatus(s, act);
    const keep = r.rentPaid ? 0 : data.prep.rent;
    return career.placeActivities(s, act.place).includes(act) && st.ok && (st.money >= 0 || s.stats.money + st.money >= keep);
  };
  const timesThisRound = (id) => s.career.log.filter((l) => l.round === r.number && l.id === id).length;
  const go = (id) => career.doPrepActivity(s, id, null, rng);
  const has = new Set(s.skills);
  if (o.items) {
    for (const id of ['backupDrive', 'headphones']) {
      if (career.itemShopStatus(s, id).ok && s.stats.money - career.itemCost(s, career.itemById(id)) >= data.prep.rent + 2) career.buyItem(s, id);
    }
  }
  for (let guard = 0; r.timeLeft > 0 && s.phase === 'career' && guard < 40; guard++) {
    if (o.events && career.prepEventDue(s)) {
      for (const first of career.drawCareerEvents(s, rng)) {
        // A conversation goes on while a reply leads to another step.
        for (let ev = first; ev; ) {
          const i = pickReply(s, ev, rng);
          if (i === undefined) break;
          const done = career.chooseCareerEvent(s, ev, i, rng);
          ev = done.success ? eventsEngine.nextStep(ev, ev.choices[i]) : null;
        }
      }
      continue;
    }
    if (s.stats.energy < o.restBelow * s.stats.maxEnergy) {
      const food = o.items && s.career.items.find((id) => career.itemById(id).prep && career.usePrepItemStatus(s, id).ok);
      if (food) { career.usePrepItem(s, food); continue; }
      if (r.timeLeft >= 2 && open('sleep')) { go('sleep'); continue; }
      if (open('relax')) { go('relax'); continue; }
    }
    if (!r.rentPaid && s.stats.money < data.prep.rent) {
      const job = ['sideHustle', 'tutoring', 'tempJob', 'delivery'].find(open);
      if (job) { go(job); continue; }
    }
    const plan = [];
    if (s.counters.friends === 0) plan.push('newFriend');
    if (o.items && !career.owns(s, 'mentorCall')) plan.push('mentorship');
    // Train for what the next boss counts extra (bosses.js fits, Version 1.6).
    const fit = (type) => (boss.fits?.[type] ?? 1) > 1;
    if (fit('presentation') && has.has('portfolio')) plan.push('polishPortfolio');
    if (fit('team') && has.has('teamwork') && timesThisRound('lunchFriend') < 2) plan.push('lunchFriend');
    if (fit('practical') && timesThisRound('debugTogether') < 1) plan.push('debugTogether');
    if (r.number % 2 === 0) plan.push('cardio');
    plan.push('studyFundamentals', 'readDocs', 'chatRegulars', 'relax');
    const pick = plan.find(open);
    if (!pick) break;
    go(pick);
  }
}

const SHOPPING = ['rubberDuck', 'energyDrink', 'coffee'];

// Buy fight items with what is left above the rent.
function shop(s) {
  const keep = s.career.round.rentPaid ? 0 : data.prep.rent;
  for (let bought = true; bought; ) {
    bought = false;
    for (const id of SHOPPING) {
      const st = career.itemShopStatus(s, id);
      if (st.ok && s.stats.money - st.cost >= keep) { career.buyItem(s, id); bought = true; }
    }
  }
}

function fightWithItems(f) {
  for (const id of ['coffee', 'rubberDuck']) {
    if (battle.itemStatus(f, id).ok) battle.useItem(f, id);
  }
  while (!f.over) {
    battle.advance(f, 0.1);
    if (f.over) break;
    const p = f.player;
    if (p.energy <= p.maxEnergy - 10 && battle.itemStatus(f, 'energyDrink').ok) battle.useItem(f, 'energyDrink');
    if (battle.itemStatus(f, 'mentorCall').ok) {
      const hit = battle.previewBossHit(f);
      if (hit.damage > 0 && p.energy - hit.damage < 0.3 * p.maxEnergy) battle.useItem(f, 'mentorCall');
    }
  }
}

function playFight(s, bossId, o, rng) {
  const f = battle.createFight(s, bossId, { rng });
  if (o.items) fightWithItems(f);
  else battle.runToEnd(f);
  career.finishFight(s, f);
  return f;
}

// One full run (or one fight with --boss). Returns { s, fights, skipped }.
function oneRun(o, build, rng, n) {
  const c = characterFor(o, build, n);
  let s;
  let skipped = [];
  if (o.statsList) s = statsCharacter(c, o.statsList);
  else {
    s = newState(c);
    skipped = playCollege(s, build, rng);
  }
  syncSkills(s);
  const graduate = {
    stats: { ...s.stats },
    counters: { ...s.counters },
    skills: [...s.skills],
    poorRecord: hasHidden(s, 'poorAcademicRecord'),
    gpa: college.gpaOrNull(s), // null = no classes at all (exact stats without a gpa)
    classesTaken: s.college.classes.length,
    classesPassed: college.valueOf(s, 'classesPassed'),
    projects: s.projects.length,
    familyHelp: s.familyHelpUsed,
    year: s.college.year,
  };
  const fights = [];
  // Failed college: the run is over before the first boss.
  if (s.college.failed) return { s, fights, skipped, graduate, failed: s.college.failed };
  career.startCareer(s);

  if (o.boss) {
    if (o.items) shop(s);
    fights.push(playFight(s, o.boss, o, rng));
    return { s, fights, skipped, graduate };
  }
  while (s.phase === 'career') {
    prep(s, o, rng);
    if (s.phase !== 'career') break;
    if (o.items) shop(s);
    career.payRent(s);
    if (s.phase !== 'career') break;
    fights.push(playFight(s, career.currentBoss(s), o, rng));
  }
  return { s, fights, skipped, graduate };
}

// ---------------------------------------------------------------- adding up

function simulate(o, build) {
  const rng = makeRng(o.seed);
  const t = {
    runs: 0,
    bosses: {}, // boss id -> totals
    order: [],
    cleared: 0,
    endings: {},
    starsOfClears: 0,
    scores: [], // final Score of every run that beat all five
    allScores: [], // final Score of every run, lost ones and failed college too
    roundPoints: {}, // round -> [the round's Score before its rating bonus], won rounds
    endedAt: {},
    rent: 0, // runs that ended at a rent nobody could pay
    graduated: 0, // runs that finished college (the "At graduation" averages are over these)
    failed: { gpa: 0, money: 0 }, // runs that didn't, by why
    failedYear: 0, // the years those runs lasted, added up
    grad: { stats: {}, counters: {}, skills: {}, probation: 0, gpa: 0, withGpa: 0, classesTaken: 0, classesPassed: 0, projects: 0, familyHelp: 0 },
    skipped: {},
    first: null,
    ever: {}, // skill id -> runs that held it at some point (--skills)
    skillCounts: [], // how many skills each run held at some point
  };
  for (let n = 0; n < o.runs; n++) {
    const run = oneRun(o, build, rng, n);
    if (n === 0) t.first = run;
    t.runs++;
    for (const sk of new Set(run.skipped)) t.skipped[sk] = (t.skipped[sk] ?? 0) + 1;

    run.s.score ??= [];
    t.allScores.push(score.finalScore(run.s));
    // Every skill this run ever held (lost ones too), for --skills.
    const ever = new Set([...run.s.skills, ...Object.keys(run.s.skillsLost ?? {})]);
    for (const id of ever) t.ever[id] = (t.ever[id] ?? 0) + 1;
    t.skillCounts.push(ever.size);
    // Failed college: counted, and nothing else to add up for this run.
    if (run.failed) {
      t.failed[run.failed]++;
      t.failedYear += run.graduate.year;
      continue;
    }
    t.graduated++;
    const g = run.graduate;
    for (const [k, v] of Object.entries(g.stats)) t.grad.stats[k] = (t.grad.stats[k] ?? 0) + v;
    for (const [k, v] of Object.entries(g.counters)) t.grad.counters[k] = (t.grad.counters[k] ?? 0) + v;
    for (const id of g.skills) t.grad.skills[id] = (t.grad.skills[id] ?? 0) + 1;
    if (g.poorRecord) t.grad.probation++;
    if (g.gpa !== null) { t.grad.gpa += g.gpa; t.grad.withGpa++; }
    t.grad.classesTaken += g.classesTaken;
    t.grad.classesPassed += g.classesPassed;
    t.grad.projects += g.projects;
    t.grad.familyHelp += g.familyHelp;

    for (const [i, f] of run.fights.entries()) {
      const sum = battle.summary(f);
      sum.stars = run.s.career.stars[i] ?? 0;
      if (sum.result === 'won') {
        const pts = run.s.score.filter((l) => l.round === i + 1 && !l.id.startsWith('rating')).reduce((a, l) => a + l.points, 0);
        (t.roundPoints[i + 1] ??= []).push(pts);
      }
      const b = (t.bosses[sum.boss] ??= { reached: 0, won: 0, lost: 0, stalled: 0, stars: 0, secs: 0, energyPct: 0, top: {}, worst: {} });
      if (!t.order.includes(sum.boss)) t.order.push(sum.boss);
      b.reached++;
      b.secs += sum.seconds;
      if (sum.result === 'won') { b.won++; b.stars += sum.stars; b.energyPct += sum.energyPct; }
      else if (sum.result === 'stalled') b.stalled++;
      else b.lost++;
      if (sum.dealt[0]) b.top[sum.dealt[0].id] = (b.top[sum.dealt[0].id] ?? 0) + 1;
      if (sum.taken[0]) b.worst[sum.taken[0].id] = (b.worst[sum.taken[0].id] ?? 0) + 1;
    }

    const s = run.s;
    if (!o.boss) {
      const ending = career.finalEnding(s);
      if (ending) {
        t.cleared++;
        t.starsOfClears += s.career.stars.reduce((a, b) => a + b, 0);
        t.scores.push(score.finalScore(s));
        t.endings[ending.id] = (t.endings[ending.id] ?? 0) + 1;
      } else if (s.career.failed === 'rent') {
        t.rent++;
      } else {
        t.endedAt[s.career.lostTo] = (t.endedAt[s.career.lostTo] ?? 0) + 1;
      }
    }
  }
  t.order.sort((a, b) => byId(data.bosses, a).number - byId(data.bosses, b).number);
  return t;
}

// ---------------------------------------------------------------- printing

const pctOf = (n, of) => {
  if (!of) return '-';
  const p = (100 * n) / of;
  return n > 0 && p < 0.5 ? '<1%' : `${Math.round(p)}%`;
};
const avg = (n, of, digits = 1) => (of ? (n / of).toFixed(digits) : '-');
const most = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
// How much a percentage can wobble between two simulations of this size (95% of the time).
const wobble = (n) => Math.max(1, Math.round(100 * 1.96 * Math.sqrt(0.25 / n)));

// The value below which a share of the list falls (0.5: the middle).
function pctile(list, p) {
  if (!list.length) return null;
  const sorted = [...list].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}
const k = (n) => (n === null || n === undefined ? '-' : `${Math.round(n / 1000)}k`);
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
// "512k (10%: 430k, middle 505k, 90%: 590k)"
const spread = (list) => (list.length ? `${k(mean(list))} (10%: ${k(pctile(list, 0.1))}, middle ${k(pctile(list, 0.5))}, 90%: ${k(pctile(list, 0.9))})` : '-');

function nameOf(id) {
  for (const list of [data.actions, data.skills, data.items, data.bosses]) {
    const x = list.find((y) => y.id === id);
    if (x) return x.name;
  }
  for (const b of data.bosses) {
    const a = b.attacks.find((y) => y.id === id);
    if (a) return a.name.replace(/"/g, '');
  }
  return id;
}

function table(rows) {
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)));
  return rows
    .map((r, ri) => {
      const line = '  ' + r.map((cell, i) => String(cell).padEnd(widths[i])).join('  ');
      return ri === 0 ? `${line}\n  ${widths.map((w) => '-'.repeat(w)).join('  ')}` : line;
    })
    .join('\n');
}

function describe(o, name, build) {
  const c = characterFor(o, build);
  const fin = byId(data.financeTiers, c.finance).name;
  const who = o.statsList ? `exact stats (${o.stats})` : `build "${name}"`;
  const extras = [o.boss ? `only ${nameOf(o.boss)}, full Energy` : 'all five bosses', o.items ? 'items on' : 'no items', o.events ? 'career events on' : 'no career events'];
  return `${who} · ${byId(data.interests, c.interest).name} · ${fin} · ${c.type}\n  ${extras.join(' · ')} · ${o.runs} runs · seed ${o.seed}`;
}

function printFull(o, name, build, t) {
  console.log(`\nSimulating ${describe(o, name, build)}`);
  if (build?.about && !o.statsList) console.log(`  ${build.about}`);

  // College: how many runs got through it.
  const failed = t.failed.gpa + t.failed.money;
  if (!o.statsList) {
    console.log(`\nCollege:`);
    console.log(`  Graduated: ${pctOf(t.graduated, t.runs)}`);
    console.log(
      `  Failed college: ${pctOf(failed, t.runs)}  (GPA under ${data.grades.probationBelow.toFixed(1)} after Senior year ${pctOf(t.failed.gpa, t.runs)} · could not pay the bills ${pctOf(t.failed.money, t.runs)})` +
        (failed ? `. Those runs ended in year ${avg(t.failedYear, failed)} on average and never reached a boss.` : ''),
    );
  }

  // What the characters looked like at graduation (only the runs that graduated).
  const g = t.grad;
  const n = t.graduated;
  const stat = (k) => `${data.stats.find((x) => x.key === k)?.label ?? 'Max Energy'} ${avg(g.stats[k], n)}`;
  const ctr = (k) => `${data.counters.find((x) => x.key === k).short} ${avg(g.counters[k], n)}`;
  console.log(`\nAt graduation (average${failed ? ' of the runs that graduated' : ''}):`);
  console.log(`  ${[...data.attributes.map((a) => a.key), 'maxEnergy', 'money'].map(stat).join(' · ')}`);
  console.log(`  GPA ${avg(g.gpa, g.withGpa, 2)} · Classes taken ${avg(g.classesTaken, n)}, passed ${avg(g.classesPassed, n)} · Projects finished ${avg(g.projects, n)} (Portfolio strength ${avg(g.counters.projects, n)}) · Family help used ${avg(g.familyHelp, n)} times`);
  console.log(`  ${data.counters.filter((c) => c.key !== 'projects').map((c) => ctr(c.key)).join(' · ')}`);
  const abil = data.skills.filter((k) => !k.acquisition.start && g.skills[k.id]).map((k) => `${k.name} ${pctOf(g.skills[k.id], n)}`);
  console.log(`  Skills at graduation (share of graduates): ${abil.join(' · ')}`);
  console.log(`  Poor Academic Record (hidden): ${pctOf(g.probation, n)}`);
  const sk = Object.entries(t.skipped).sort((a, b) => b[1] - a[1]);
  if (sk.length) {
    console.log(`  Planned but couldn't be taken (share of all runs): ${sk.slice(0, 6).map(([k, v]) => `${k} ${pctOf(v, t.runs)}`).join(' · ')}`);
  }

  // One row per boss.
  const rows = [['Boss', 'reached', 'won', 'stalled', 'avg stars', 'avg length', 'Energy left', 'top damage', 'worst attack']];
  for (const id of t.order) {
    const b = t.bosses[id];
    const boss = byId(data.bosses, id);
    rows.push([
      `${boss.number} ${boss.name}`,
      b.reached,
      pctOf(b.won, b.reached),
      b.stalled ? pctOf(b.stalled, b.reached) : '-',
      avg(b.stars, b.won),
      `${avg(b.secs, b.reached, 0)}s`,
      b.won ? `${Math.round(b.energyPct / b.won)}%` : '-',
      nameOf(most(b.top)) ?? '-',
      nameOf(most(b.worst)) ?? '-',
    ]);
  }
  console.log(`\nFights ("won" is out of the runs that reached that boss; length is at 1x, target ${data.fight.targetLengthSeconds.min} to ${data.fight.targetLengthSeconds.max}s):\n`);
  console.log(table(rows));

  if (!o.boss) {
    const e = t.endings;
    console.log(`\nWhole runs (out of all ${t.runs}${failed ? ', failed college included' : ''}):`);
    console.log(`  Beat all five: ${pctOf(t.cleared, t.runs)}  (average stars ${avg(t.starsOfClears, t.cleared)} out of 15)`);
    console.log(`  Endings (by final Score): best ${pctOf(e.best ?? 0, t.runs)} · neutral ${pctOf(e.neutral ?? 0, t.runs)} · bad ${pctOf(e.bad ?? 0, t.runs)}`);
    console.log(`  Final Score of the runs that beat all five: ${spread(t.scores)}, highest ${k(Math.max(0, ...t.scores))}`);
    console.log(`  Final Score of every run (lost and failed ones too): ${spread(t.allScores)}`);
    const rounds = Object.keys(t.roundPoints).map((n) => `${n}: ${[0.2, 0.5, 0.8].map((q) => k(pctile(t.roundPoints[n], q))).join('/')} (2★ ${pctOf(t.roundPoints[n].filter((p) => score.starsForRound(+n, p) >= 2).length, t.roundPoints[n].length)}, 3★ ${pctOf(t.roundPoints[n].filter((p) => score.starsForRound(+n, p) === 3).length, t.roundPoints[n].length)})`);
    console.log(`  Round Score of won rounds, 20% / middle / 80% (and how many got 2+ and 3 stars): ${rounds.join(' · ')}`);
    const ended = Object.entries(t.endedAt).sort((a, b) => byId(data.bosses, a[0]).number - byId(data.bosses, b[0]).number);
    const where = ended.map(([id, count]) => `${nameOf(id)} ${pctOf(count, t.runs)}`);
    if (t.rent) where.push(`the rent ${pctOf(t.rent, t.runs)}`);
    if (failed) where.unshift(`college ${pctOf(failed, t.runs)}`);
    if (where.length) console.log(`  Where the other runs ended: ${where.join(' · ')}`);
  }
  console.log(`\n  With ${t.runs} runs, percentages can wobble by about ±${wobble(t.runs)} points between seeds.`);
  if (!o.log) console.log(`  Add --log to read run 1 fight by fight.\n`);
}

function printLog(t) {
  const run = t.first;
  console.log(`\nRun 1 in full:`);
  const g = run.graduate;
  const has = g.skills.map((id) => byId(data.skills, id).name);
  // College, line by line: what was done and how it went.
  for (const e of run.s.college.log) {
    if (e.kind === 'activity') {
      const bonus = e.bonus ? (e.bonus > 0 ? `+${e.bonus}` : e.bonus) : '';
      const result = e.grade !== null ? `${college.gradeLetter(e.grade)} (${e.grade.toFixed(1)})` : e.outcome?.name;
      const roll = e.sides ? `: d${e.sides} rolled ${e.dice.join(' and ')}${bonus}, ${result}` : '';
      console.log(`    year ${e.year}  ${e.act.name}${roll}${e.project ? `, project finished (${data.qualityNames[e.project.quality]})` : ''}${e.awarded ? `, earned ${byId(data.skills, e.awarded).name}` : ''}`);
    } else if (e.kind === 'event') {
      console.log(`    year ${e.year}  event "${e.event.name}": ${e.choice.label}${e.success ? '' : ' (the roll failed)'}`);
    } else if (e.kind === 'bill') {
      console.log(`    year ${e.year}  bills of ${moneyText(e.amount)}: ${e.paid ? (e.helped ? `paid, family added ${moneyText(e.helped)}` : 'paid') : 'could not be paid'}`);
    }
  }
  const gpaText = g.gpa === null ? 'no class record' : `GPA ${g.gpa.toFixed(2)}`;
  const had = `${data.attributes.map((a) => `${a.label} ${g.stats[a.key]}`).join(', ')}, ${g.projects} projects (Portfolio strength ${g.counters.projects}), ${gpaText}, Max Energy ${g.stats.maxEnergy}, Money ${g.stats.money}`;
  if (run.failed) {
    const why = run.failed === 'gpa' ? `GPA under ${data.grades.probationBelow.toFixed(1)} after Senior year` : 'could not pay the bills';
    console.log(`  Failed college in year ${g.year} (${why}) with ${had}.`);
    console.log(`  Skills: ${has.join(', ')}. No fights.\n`);
    return;
  }
  console.log(`  Graduated with ${had}.`);
  console.log(`  Skills: ${has.join(', ')}.${g.poorRecord ? ' Hidden: Poor Academic Record.' : ''}`);
  for (const f of run.fights) {
    const sum = battle.summary(f);
    const changes = f.healthChanges.map((c) => `${c.name} ${c.pct > 0 ? '+' : ''}${c.pct}%`).join(', ');
    console.log(`\n  -- ${f.boss.name}: ${f.foe.maxHealth} health${changes ? ` (${changes})` : ''}. You start with ${f.player.startEnergy}/${f.player.maxEnergy} Energy.`);
    for (const line of f.log) console.log(`    ${line.t.toFixed(1).padStart(5)}s  ${line.text}`);
    const st = run.s.career.stars[run.fights.indexOf(f)] ?? 0;
    console.log(`     => ${sum.result}${st ? `, ${st} star${st > 1 ? 's' : ''}` : ''}, ${sum.energy}/${sum.maxEnergy} Energy left, ${sum.seconds}s.`);
  }
  const rep = score.scoreReport(run.s);
  console.log(`
  Score: ${rep.final.toLocaleString('en-US')} (${rep.raw.toLocaleString('en-US')} x ${rep.multiplier}). College ${rep.college.toLocaleString('en-US')}; rounds ${rep.rounds.map((r) => r.points.toLocaleString('en-US')).join(', ')}.`);
  console.log(`  Biggest: ${rep.bonuses.slice(0, 6).map((g) => `${g.label} ${g.points.toLocaleString('en-US')}`).join(' · ')}`);
  if (rep.deductions.length) console.log(`  Minus: ${rep.deductions.map((g) => `${g.label} ${g.points.toLocaleString('en-US')}`).join(' · ')}`);
  console.log('');
}

// Average fight length per boss (1x seconds), e.g. "33/38/41/44/40s".
function fightLength(t) {
  return t.order.map((id) => avg(t.bosses[id].secs, t.bosses[id].reached, 0)).join('/') + 's';
}

function stalledOf(t) {
  let n = 0, of = 0;
  for (const b of Object.values(t.bosses)) { n += b.stalled; of += b.reached; }
  return n ? pctOf(n, of) : '-';
}

function printAll(o) {
  console.log(`\nEvery build · ${o.runs} runs each · seed ${o.seed} · ${o.items ? 'items on' : 'no items'} · ${o.events ? 'career events on' : 'no career events'}\n`);
  const ladderNums = [1, 2, 3, 4, 5];
  const rows = [['build', 'failed college', 'beat all five',...ladderNums.map((n) => `ended at ${n}`), 'rent', 'avg stars', 'best', 'neutral', 'bad', 'Score of wins (10% / middle / 90%)', 'fight length', 'stalled']];
  for (const [name, build] of Object.entries(BUILDS)) {
    const t = simulate(o, build);
    const at = (n) => {
      const sum = Object.entries(t.endedAt).filter(([id]) => byId(data.bosses, id).number === n).reduce((a, [, v]) => a + v, 0);
      return sum ? pctOf(sum, t.runs) : '-';
    };
    const failed = t.failed.gpa + t.failed.money;
    rows.push([
      name,
      failed ? `${pctOf(failed, t.runs)} (gpa ${pctOf(t.failed.gpa, t.runs)}, money ${pctOf(t.failed.money, t.runs)})` : '-',
      pctOf(t.cleared, t.runs),
      ...ladderNums.map(at),
      t.rent ? pctOf(t.rent, t.runs) : '-',
      avg(t.starsOfClears, t.cleared),
      pctOf(t.endings.best ?? 0, t.runs),
      pctOf(t.endings.neutral ?? 0, t.runs),
      pctOf(t.endings.bad ?? 0, t.runs),
      t.scores.length ? `${k(pctile(t.scores, 0.1))} / ${k(pctile(t.scores, 0.5))} / ${k(pctile(t.scores, 0.9))}` : '-',
      fightLength(t),
      stalledOf(t),
    ]);
  }
  console.log(table(rows));
  console.log(`\n  "failed college" runs never reached a boss: GPA under ${data.grades.probationBelow.toFixed(1)} after Senior year (gpa), or a bill nobody could pay (money).`);
  console.log(`  Every percentage is out of all runs. "ended at 2" means the run lost to boss 2. "avg stars" is out of 15, for runs that beat all five.`);
  console.log(`  Endings come from the final Score (${data.finalEndings.filter((e) => e.minScore > 0).map((e) => `${e.name.toLowerCase()} ${e.minScore / 1000}k+`).join(', ')}). "Score of wins": the final Score of runs that beat all five.`);
  console.log(`  "fight length" is the average at 1x for bosses 1 to 5 (target ${data.fight.targetLengthSeconds.min} to ${data.fight.targetLengthSeconds.max}s). "stalled" is out of all fights.`);
  console.log(`  Each build uses its own finance tier (see scripts/sim-builds.js). Percentages wobble by about ±${wobble(o.runs)} points.\n`);
}

// One line per personality type (Version 1.4): the same build, each type in turn.
function printTypes(o) {
  const name = o.build ?? 'balanced';
  const build = BUILDS[name];
  const c = characterFor(o, build);
  console.log(`
Every personality type · build "${name}" · ${byId(data.interests, c.interest).name} · ${byId(data.financeTiers, c.finance).name} · ${o.runs} runs each · seed ${o.seed} · ${o.items ? 'items on' : 'no items'} · ${o.events ? 'career events on' : 'no career events'}
`);
  const rows = [['type', 'failed college', 'beat all five', 'ended at 1', 'ended at 2', 'ended at 3+', 'rent', 'avg stars', 'Score of wins', 'GPA']];
  const wins = [];
  for (const type of data.personalityTypes) {
    const t = simulate({ ...o, type: type.code }, build);
    const at = (test) => {
      const sum = Object.entries(t.endedAt).filter(([id]) => test(byId(data.bosses, id).number)).reduce((a, [, v]) => a + v, 0);
      return sum ? pctOf(sum, t.runs) : '-';
    };
    const failed = t.failed.gpa + t.failed.money;
    wins.push({ code: type.code, p: (100 * t.cleared) / t.runs });
    rows.push([
      `${type.code} ${type.title}`,
      failed ? pctOf(failed, t.runs) : '-',
      pctOf(t.cleared, t.runs),
      at((n) => n === 1),
      at((n) => n === 2),
      at((n) => n >= 3),
      t.rent ? pctOf(t.rent, t.runs) : '-',
      avg(t.starsOfClears, t.cleared),
      k(pctile(t.scores, 0.5)),
      avg(t.grad.gpa, t.grad.withGpa, 2),
    ]);
  }
  console.log(table(rows));
  const mean = wins.reduce((a, w) => a + w.p, 0) / wins.length;
  const lo = wins.reduce((a, w) => (w.p < a.p ? w : a));
  const hi = wins.reduce((a, w) => (w.p > a.p ? w : a));
  console.log(`
  Average ${Math.round(mean)}%. Lowest ${lo.code} ${Math.round(lo.p)}%, highest ${hi.code} ${Math.round(hi.p)}% (a spread of ${Math.round(hi.p - lo.p)} points).`);
  console.log(`  Percentages wobble by about ±${wobble(o.runs)} points between seeds.
`);
}

// --skills (Version 1.9): is every skill earned by ordinary play, and how often?
function printSkills(o) {
  const ever = {};
  const counts = [];
  let runs = 0;
  for (const interest of ['games', 'software']) {
    for (const [name, build] of Object.entries(BUILDS)) {
      const t = simulate({ ...o, interest, type: 'mix', items: true, events: true }, build);
      for (const [id, n] of Object.entries(t.ever)) ever[id] = (ever[id] ?? 0) + n;
      counts.push(...t.skillCounts);
      runs += t.runs;
    }
  }
  console.log(`\nSkills: how often each is held at some point in a run (${runs} runs: every build, both interests, types mixed, items and events on)\n`);
  const rows = [['Skill', 'group', 'runs', 'how you earn it']];
  for (const sk of [...data.skills].sort((a, b) => (ever[b.id] ?? 0) - (ever[a.id] ?? 0))) {
    rows.push([sk.name, sk.group, pctOf(ever[sk.id] ?? 0, runs), sk.acquisition.hint]);
  }
  console.log(table(rows));
  const never = data.skills.filter((sk) => !ever[sk.id]).map((sk) => sk.name);
  console.log(`\n  Skills a run holds: ${pctile(counts, 0.1)} (lowest 10%) / ${pctile(counts, 0.5)} (middle) / ${pctile(counts, 0.9)} (highest 10%), out of ${data.skills.length}.`);
  console.log(never.length ? `  Never seen in these runs: ${never.join(', ')}. (The fixed plans don't do everything a player can.)` : '  Every skill was earned in some run.');
  console.log('');
}

// ---------------------------------------------------------------- go

const o = parseArgs(process.argv.slice(2));
if (o.help) {
  console.log(HELP);
} else if (o.skills) {
  printSkills(o);
} else if (o.types) {
  if (o.all || o.type || o.statsList) fail('--types runs every type with one build; leave out --all, --type and --stats');
  printTypes(o);
} else if (o.all) {
  if (o.boss || o.statsList) fail('--all runs whole careers for every build; leave out --boss and --stats');
  printAll(o);
} else {
  const name = o.build ?? 'balanced';
  const build = BUILDS[name];
  const t = simulate(o, build);
  printFull(o, name, build, t);
  if (o.log) printLog(t);
}
