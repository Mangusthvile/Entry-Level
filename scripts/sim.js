/*
  Fight simulator. Plays thousands of runs in Node and prints win rates and stars.

    npm run sim                              the "balanced" build, 2000 runs
    npm run sim -- --build classesOnly       another build (see scripts/sim-builds.js)
    npm run sim -- --all                     every build, one line each
    npm run sim -- --stats knowledge=6,projects=4,clubs=2
                                             one exact character instead of a build
    npm run sim -- --boss techInterview      only that fight, at full Energy
    npm run sim -- --log                     also print run 1, fight by fight
    npm run sim -- --help                    every option

  Nobody clicks in a simulation, so it plays by simple fixed rules:
    prep     Rest if Energy is under 75% (change with --rest-below). Otherwise raise the stat behind your best
             hit on this boss: Polish Portfolio if it's weak to Show Portfolio and
             you have it, Coffee Chat if it's weak to Teammate and you have one,
             else Practice.
    items    Off unless --items. Then it buys what it can afford before each fight
             (Rubber Duck, Day Off, Coffee, Mentor Call) and uses Coffee and Rubber
             Duck at the start, Day Off when 25 or more below max Energy, and
             Mentor Call when the next hit would drop you under 30%.
    events   Career events are off unless --events (then a random reply).
             College events always get a random reply.
    --real   Plays like a real player: items and career events both on. The
             Stage 7 balance targets are judged this way.
*/

import { data, byId } from '../src/data/index.js';
import { createState, lettersFromCode } from '../src/state.js';
import * as college from '../src/engine/college.js';
import * as battle from '../src/engine/battle.js';
import { syncSkills, hasHidden } from '../src/engine/skills.js';
import * as career from '../src/engine/career.js';
import { makeRng } from '../src/engine/rng.js';
import { BUILDS, DEFAULT_CHARACTER } from './sim-builds.js';

// ---------------------------------------------------------------- options

const HELP = `
npm run sim -- [options]

  --build NAME       a named build: ${Object.keys(BUILDS).join(', ')}
  --all              run every build and print one line each
  --stats LIST       an exact character instead of a build, e.g.
                     knowledge=6,charisma=3,experience=2,discipline=1,
                     creativity=2,adaptability=1,maxEnergy=72,
                     projects=4,grades=5,clubs=2,internships=1,users=1,aiShortcuts=0
                     (anything left out keeps its starting value)
  --interest ID      games or software
  --finance ID       ${data.financeTiers.map((t) => t.id).join(', ')}
  --type CODE        a personality type, e.g. ENFP, or "mix": every run uses
                     the next of the 16 types in turn (the Stage 7 targets use this)
  --boss ID          only this fight, at full Energy: ${data.bosses.map((b) => b.id).join(', ')}
  --runs N           how many runs (default 2000)
  --rest-below N     prep Rests while Energy is under N% of max (default 75)
  --seed N           the same seed gives the same numbers every time
  --items            buy and use shop items (off by default)
  --events           career events between bosses (off by default)
  --real             play like a real player: --items and --events together
                     (the Stage 7 targets are judged this way)
  --log              print run 1 in full, fight by fight
`;

const VALUE_OPTIONS = ['build', 'stats', 'interest', 'finance', 'type', 'boss', 'runs', 'seed', 'rest-below'];

function parseArgs(argv) {
  const o = { runs: 2000, 'rest-below': 75 };
  const flags = new Set(['all', 'items', 'events', 'real', 'log', 'help']);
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

function parseStats(text) {
  const known = new Set([...Object.keys(data.startingStats), 'money', 'energy', ...data.counters.map((c) => c.key)]);
  const out = {};
  for (const pair of text.split(',')) {
    const [k, v] = pair.split('=').map((x) => x.trim());
    if (!known.has(k)) fail(`Unknown stat "${k}". Known: ${[...known].join(', ')}`);
    if (!(Number(v) >= 0)) fail(`${k} needs a number, got "${v}"`);
    out[k] = Number(v);
  }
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
  return createState({ name: 'Sim', interest: c.interest, finance: c.finance, personality: lettersFromCode(c.type) });
}

// Play four years of college with the build's plan. Returns plan items skipped.
function playCollege(s, build, rng) {
  const skipped = [];
  s.phase = 'college';
  college.startYear(s);
  for (let guard = 0; s.phase === 'college' && guard < 10; guard++) {
    const year = s.college.year;
    if (build.years) {
      for (const id of build.years[year - 1]) {
        if (college.activityStatus(s, byId(data.activities, id)).ok) college.doActivity(s, id, rng);
        else skipped.push(`${id} (year ${year})`);
      }
    } else {
      for (;;) {
        const open = data.activities.filter((a) => college.activityStatus(s, a).ok);
        if (open.length === 0 || rng() < 0.1) break;
        college.doActivity(s, open[Math.floor(rng() * open.length)].id, rng);
      }
    }
    const ev = college.drawEvent(s, rng);
    if (ev) {
      const ok = [0, 1].filter((i) => college.eventChoiceStatus(s, ev, i).ok);
      college.chooseEvent(s, ev, ok[Math.floor(rng() * ok.length)], rng);
    }
    college.finishYear(s);
  }
  return skipped;
}

// An exact character from --stats (no college played).
function statsCharacter(c, stats) {
  const s = newState(c);
  for (const [k, v] of Object.entries(stats)) {
    if (k in s.counters) s.counters[k] = v;
    else s.stats[k] = v;
  }
  s.stats.energy = s.stats.maxEnergy;
  s.phase = 'graduation';
  return s;
}

// ---------------------------------------------------------------- autopilot

function prep(s, o) {
  const boss = byId(data.bosses, career.currentBoss(s));
  const has = new Set(s.skills);
  while (s.career.prepActionsLeft > 0) {
    let pick = 'practice';
    if (s.stats.energy < o.restBelow * s.stats.maxEnergy) pick = 'rest';
    else if (boss.weakTo?.skill === 'portfolio' && has.has('portfolio')) pick = 'polishPortfolio';
    else if (boss.weakTo?.skill === 'teamwork' && has.has('teamwork')) pick = 'coffeeChat';
    career.doPrepAction(s, pick);
  }
}

const SHOPPING = ['rubberDuck', 'dayOff', 'coffee', 'mentorCall'];

function shop(s) {
  for (let bought = true; bought; ) {
    bought = false;
    for (const id of SHOPPING) {
      if (career.itemShopStatus(s, id).ok) { career.buyItem(s, id); bought = true; }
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
    if (p.energy <= p.maxEnergy - 25 && battle.itemStatus(f, 'dayOff').ok) battle.useItem(f, 'dayOff');
    if (battle.itemStatus(f, 'mentorCall').ok) {
      const hit = battle.previewBossHit(f);
      if (hit.damage > 0 && p.energy - hit.damage < 0.3 * p.maxEnergy) battle.useItem(f, 'mentorCall');
    }
  }
}

function playFight(s, bossId, o, rng) {
  if (o.items) shop(s);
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
  const graduate = { stats: { ...s.stats }, counters: { ...s.counters }, skills: [...s.skills], poorRecord: hasHidden(s, 'poorAcademicRecord') };
  career.startCareer(s);
  const fights = [];

  if (o.boss) {
    fights.push(playFight(s, o.boss, o, rng));
    return { s, fights, skipped, graduate };
  }
  while (s.phase === 'career') {
    if (o.events && s.career.bossIndex > 0 && career.eventDue(s)) {
      const ev = career.drawCareerEvent(s, rng);
      if (ev) {
        const ok = [0, 1].filter((i) => college.eventChoiceStatus(s, ev, i).ok);
        career.chooseCareerEvent(s, ev, ok[Math.floor(rng() * ok.length)], rng);
      }
    }
    prep(s, o);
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
    endedAt: {},
    grad: { stats: {}, counters: {}, skills: {}, probation: 0 },
    skipped: {},
    first: null,
  };
  for (let n = 0; n < o.runs; n++) {
    const run = oneRun(o, build, rng, n);
    if (n === 0) t.first = run;
    t.runs++;

    for (const [k, v] of Object.entries(run.graduate.stats)) t.grad.stats[k] = (t.grad.stats[k] ?? 0) + v;
    for (const [k, v] of Object.entries(run.graduate.counters)) t.grad.counters[k] = (t.grad.counters[k] ?? 0) + v;
    for (const id of run.graduate.skills) t.grad.skills[id] = (t.grad.skills[id] ?? 0) + 1;
    if (run.graduate.poorRecord) t.grad.probation++;
    for (const sk of new Set(run.skipped)) t.skipped[sk] = (t.skipped[sk] ?? 0) + 1;

    for (const f of run.fights) {
      const sum = battle.summary(f);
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
        t.starsOfClears += career.totalStars(s);
        t.endings[ending.id] = (t.endings[ending.id] ?? 0) + 1;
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

function nameOf(id) {
  const skill = data.skills.find((k) => k.id === id);
  if (skill) return skill.battle?.action?.name ?? skill.name; // a hit is named after the action
  for (const list of [data.items, data.bosses]) {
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

  // What the characters looked like at graduation.
  const g = t.grad;
  const stat = (k) => `${data.stats.find((x) => x.key === k)?.label ?? 'Max Energy'} ${avg(g.stats[k], t.runs)}`;
  const ctr = (k) => `${data.counters.find((x) => x.key === k).short} ${avg(g.counters[k], t.runs)}`;
  console.log(`\nAt graduation (average):`);
  console.log(`  ${[...data.attributes.map((a) => a.key), 'maxEnergy', 'money'].map(stat).join(' · ')}`);
  console.log(`  ${data.counters.map((c) => ctr(c.key)).join(' · ')}`);
  const abil = data.skills.filter((k) => !k.acquisition.start && g.skills[k.id]).map((k) => `${k.name} ${pctOf(g.skills[k.id], t.runs)}`);
  console.log(`  Skills at graduation: ${abil.join(' · ')}`);
  console.log(`  Poor Academic Record (hidden): ${pctOf(g.probation, t.runs)}`);
  const sk = Object.entries(t.skipped).sort((a, b) => b[1] - a[1]);
  if (sk.length) {
    console.log(`  Planned but couldn't be taken: ${sk.slice(0, 6).map(([k, v]) => `${k} ${pctOf(v, t.runs)}`).join(' · ')}`);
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
    console.log(`\nWhole runs:`);
    console.log(`  Beat all five: ${pctOf(t.cleared, t.runs)}  (average stars ${avg(t.starsOfClears, t.cleared)} out of 15)`);
    console.log(`  Endings: best ${pctOf(e.best ?? 0, t.runs)} · neutral ${pctOf(e.neutral ?? 0, t.runs)} · bad ${pctOf(e.bad ?? 0, t.runs)}`);
    const ended = Object.entries(t.endedAt).sort((a, b) => byId(data.bosses, a[0]).number - byId(data.bosses, b[0]).number);
    if (ended.length) console.log(`  Where the other runs ended: ${ended.map(([id, n]) => `${nameOf(id)} ${pctOf(n, t.runs)}`).join(' · ')}`);
  }
  console.log(`\n  With ${t.runs} runs, percentages can wobble by about ±${wobble(t.runs)} points between seeds.`);
  if (!o.log) console.log(`  Add --log to read run 1 fight by fight.\n`);
}

function printLog(t) {
  const run = t.first;
  console.log(`\nRun 1 in full:`);
  const g = run.graduate;
  const has = g.skills.map((id) => byId(data.skills, id).name);
  console.log(`  Graduated with ${data.attributes.map((a) => `${a.label} ${g.stats[a.key]}`).join(', ')}, Projects ${g.counters.projects}, Coursework ${g.counters.grades}, Max Energy ${g.stats.maxEnergy}, Money ${g.stats.money}.`);
  console.log(`  Skills: ${has.join(', ')}.${g.poorRecord ? ' Hidden: Poor Academic Record.' : ''}`);
  for (const f of run.fights) {
    const sum = battle.summary(f);
    const changes = f.healthChanges.map((c) => `${c.name} ${c.pct > 0 ? '+' : ''}${c.pct}%`).join(', ');
    console.log(`\n  -- ${f.boss.name}: ${f.foe.maxHealth} health${changes ? ` (${changes})` : ''}. You start with ${f.player.startEnergy}/${f.player.maxEnergy} Energy.`);
    for (const line of f.log) console.log(`    ${line.t.toFixed(1).padStart(5)}s  ${line.text}`);
    console.log(`     => ${sum.result}${sum.stars ? `, ${sum.stars} star${sum.stars > 1 ? 's' : ''}` : ''}, ${sum.energy}/${sum.maxEnergy} Energy left, ${sum.seconds}s.`);
  }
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
  const rows = [['build', 'beat all five', ...ladderNums.map((n) => `ended at ${n}`), 'avg stars', 'best', 'neutral', 'bad', 'fight length', 'stalled']];
  for (const [name, build] of Object.entries(BUILDS)) {
    const t = simulate(o, build);
    const at = (n) => {
      const sum = Object.entries(t.endedAt).filter(([id]) => byId(data.bosses, id).number === n).reduce((a, [, v]) => a + v, 0);
      return sum ? pctOf(sum, t.runs) : '-';
    };
    rows.push([
      name,
      pctOf(t.cleared, t.runs),
      ...ladderNums.map(at),
      avg(t.starsOfClears, t.cleared),
      pctOf(t.endings.best ?? 0, t.runs),
      pctOf(t.endings.neutral ?? 0, t.runs),
      pctOf(t.endings.bad ?? 0, t.runs),
      fightLength(t),
      stalledOf(t),
    ]);
  }
  console.log(table(rows));
  console.log(`\n  "ended at 2" means the run lost to boss 2. "avg stars" is out of 15, for runs that beat all five.`);
  console.log(`  "fight length" is the average at 1x for bosses 1 to 5 (target ${data.fight.targetLengthSeconds.min} to ${data.fight.targetLengthSeconds.max}s). "stalled" is out of all fights.`);
  console.log(`  Each build uses its own finance tier (see scripts/sim-builds.js). Percentages wobble by about ±${wobble(o.runs)} points.\n`);
}

// ---------------------------------------------------------------- go

const o = parseArgs(process.argv.slice(2));
if (o.help) {
  console.log(HELP);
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
