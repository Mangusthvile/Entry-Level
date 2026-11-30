/*
  Data check. Run with:  npm run check

  Loads every data file in Node (no browser), then checks the content for
  typos and missing pieces. Prints one line per check:
    ✓  passed      ✗  failed (with what's wrong)      !  worth a look
  Ends with a list of every fact and where it is shown.

  If this runs at all, the Stage 4 simulator will be able to import the data.
*/

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { data } from '../src/data/index.js';
import { createState, personalityCode, personalityType, lettersFromCode } from '../src/state.js';

let failures = 0;
let warnings = 0;

function check(label, problems) {
  if (problems.length === 0) {
    console.log(`  ✓ ${label}`);
  } else {
    failures += 1;
    console.log(`  ✗ ${label}`);
    for (const p of problems) console.log(`      - ${p}`);
  }
}

function warn(label, notes) {
  if (notes.length === 0) return;
  warnings += 1;
  console.log(`  ! ${label}`);
  for (const n of notes) console.log(`      - ${n}`);
}

const ids = (list) => new Set(list.map((x) => x.id));

const statKeys = new Set([...data.stats.map((s) => s.key), data.maxEnergy.key]);
const counterKeys = new Set(data.counters.map((c) => c.key));
const effectKeys = new Set([...statKeys, ...counterKeys]);
const requireKeys = new Set([...statKeys, ...counterKeys]);

const activityIds = ids(data.activities);
const abilityIds = ids(data.abilities);
const bossIds = ids(data.bosses);
const factIds = ids(data.facts);
const sourceIds = ids(data.sources);
const interestIds = ids(data.interests);

function duplicates(list, name) {
  const seen = new Set();
  const out = [];
  for (const x of list) {
    if (seen.has(x.id)) out.push(`${name}: id "${x.id}" is used twice`);
    seen.add(x.id);
  }
  return out;
}

function badKeys(obj, allowed, where) {
  if (!obj) return [];
  return Object.keys(obj)
    .filter((k) => !allowed.has(k))
    .map((k) => `${where}: unknown key "${k}"`);
}

// Where each fact is shown, filled in as we go.
const factUses = Object.fromEntries(data.facts.map((f) => [f.id, []]));
function useFacts(list, where, problems) {
  for (const id of list ?? []) {
    if (!factIds.has(id)) problems.push(`${where}: fact "${id}" doesn't exist in facts.js`);
    else factUses[id].push(where);
  }
}

console.log('\nEntry Level: data check\n');

// ---------------------------------------------------------------- browser code
{
  const dir = fileURLToPath(new URL('../src/data/', import.meta.url));
  const problems = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const code = readFileSync(dir + file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '') // ignore comments
      .replace(/\/\/.*$/gm, '');
    for (const word of ['document', 'window', 'localStorage', 'navigator', 'HTMLElement']) {
      if (new RegExp(`\\b${word}\\b`).test(code)) problems.push(`${file} uses "${word}"`);
    }
    if (/import .*\.(css|svg|png|jpg|mp3)/.test(code)) problems.push(`${file} imports an asset file`);
  }
  check('No browser code in src/data/ (loaded in Node just now)', problems);
}

// ---------------------------------------------------------------- ids
check('Every id is unique within its list', [
  ...duplicates(data.interests, 'interests'),
  ...duplicates(data.financeTiers, 'financeTiers'),
  ...duplicates(data.activities, 'activities'),
  ...duplicates(data.abilities, 'abilities'),
  ...duplicates(data.prepActions, 'prepActions'),
  ...duplicates(data.items, 'items'),
  ...duplicates(data.bosses, 'bosses'),
  ...duplicates([...data.collegeEvents, ...data.careerEvents], 'events'),
  ...duplicates(data.facts, 'facts'),
  ...duplicates(data.sources, 'sources'),
]);

// ---------------------------------------------------------------- creator
{
  const p = [];
  for (const i of data.interests) {
    p.push(...badKeys(i.startBonus, effectKeys, `interest ${i.id} startBonus`));
    if (!bossIds.has(i.finalBoss)) p.push(`interest ${i.id}: final boss "${i.finalBoss}" doesn't exist`);
  }
  for (const axis of data.personalityAxes) {
    if (axis.letters.length !== 2) p.push(`personality ${axis.id}: needs exactly 2 letters`);
    for (const l of axis.letters) {
      for (const a of l.bonus.rollTwice ?? []) {
        if (!activityIds.has(a)) p.push(`letter ${l.letter}: activity "${a}" doesn't exist`);
      }
      for (const b of l.bonus.bosses ?? []) {
        if (!bossIds.has(b)) p.push(`letter ${l.letter}: boss "${b}" doesn't exist`);
      }
    }
  }
  if (data.personalityAxes.length !== 4) p.push('personality needs 4 toggles');

  // Finance tiers: every year has the same 6 time in total (free time + job time),
  // and nothing the player reads says "easy" or "hard".
  for (const t of data.financeTiers) {
    const total = t.freeTime + (t.lockedJob?.time ?? 0);
    if (total !== 6) p.push(`finance ${t.id}: free time + job time is ${total}, expected 6`);
    if (!t.description) p.push(`finance ${t.id}: needs a description`);
    if (/(easy|hard|difficult)/i.test(`${t.name} ${t.description}`)) p.push(`finance ${t.id}: says easy or hard on screen`);
  }

  // The 16 types: every combination of letters exactly once, with real bonuses.
  const groupIds = new Set(data.personalityGroups.map((g) => g.id));
  const codes = new Set(data.personalityTypes.map((t) => t.code));
  for (const a of data.personalityAxes[0].letters)
    for (const b of data.personalityAxes[1].letters)
      for (const c of data.personalityAxes[2].letters)
        for (const d of data.personalityAxes[3].letters) {
          const code = a.letter + b.letter + c.letter + d.letter;
          if (!codes.has(code)) p.push(`personality type ${code} is missing`);
        }
  if (data.personalityTypes.length !== 16) p.push(`expected 16 personality types, found ${data.personalityTypes.length}`);
  for (const t of data.personalityTypes) {
    if (!t.title || !t.description) p.push(`type ${t.code}: needs a title and description`);
    if (!groupIds.has(t.group)) p.push(`type ${t.code}: group "${t.group}" doesn't exist`);
    if (!t.bonuses?.length) p.push(`type ${t.code}: has no bonuses`);
    for (const { text, bonus } of t.bonuses ?? []) {
      if (!text) p.push(`type ${t.code}: a bonus has no text`);
      for (const a of bonus?.rollTwice ?? []) {
        if (!activityIds.has(a)) p.push(`type ${t.code}: activity "${a}" doesn't exist`);
      }
      for (const b of bonus?.bosses ?? []) {
        if (!bossIds.has(b)) p.push(`type ${t.code}: boss "${b}" doesn't exist`);
      }
    }
  }
  check(`Creator: interests, ${data.financeTiers.length} finance tiers, personality letters and 16 types`, p);
}

// ---------------------------------------------------------------- college
{
  const p = [];
  for (const a of data.activities) {
    p.push(...badKeys(a.gain, effectKeys, `activity ${a.id} gain`));
    p.push(...badKeys(a.needs, requireKeys, `activity ${a.id} needs`));
    if (a.rolled && !(a.main in a.gain)) p.push(`activity ${a.id}: rolled, but main "${a.main}" isn't in gain`);
    useFacts(a.facts, `activity: ${a.name}`, p);
  }
  if (data.activities.length !== 10) p.push(`expected 10 activities, found ${data.activities.length}`);
  check('College: 10 activities, effects and requirements use real stat names', p);
}

// ---------------------------------------------------------------- abilities
{
  const p = [];
  for (const a of [...data.abilities, ...data.penalties]) {
    p.push(...badKeys(a.requires, requireKeys, `ability ${a.id} requires`));
    if (a.damage && !statKeys.has(a.damage.stat)) p.push(`ability ${a.id}: damage stat "${a.damage.stat}" isn't a stat`);
    for (const b of a.effect.bosses ?? []) {
      if (!bossIds.has(b)) p.push(`${a.id}: boss "${b}" doesn't exist`);
    }
    useFacts(a.facts, `ability: ${a.name}`, p);
  }
  if (data.abilities.length !== 8) p.push(`expected 8 abilities, found ${data.abilities.length}`);
  check('Abilities: 8 abilities plus Academic Probation', p);
}

// ---------------------------------------------------------------- bosses
{
  const p = [];
  const ladderIds = [...data.sharedLadder, ...data.interests.map((i) => i.finalBoss)];
  for (const id of ladderIds) if (!bossIds.has(id)) p.push(`ladder: boss "${id}" doesn't exist`);
  for (const b of data.bosses) {
    if (!(b.health > 0)) p.push(`${b.id}: health must be above 0`);
    if (b.attacks.length !== 2) p.push(`${b.id}: expected 2 attacks`);
    if (!abilityIds.has(b.weakTo.ability)) p.push(`${b.id}: weak to unknown ability "${b.weakTo.ability}"`);
    for (const a of b.attacks) {
      if (a.halvedIf?.ability && !abilityIds.has(a.halvedIf.ability)) p.push(`${b.id}/${a.id}: halvedIf ability unknown`);
      p.push(...badKeys(a.halvedIf?.min, requireKeys, `${b.id}/${a.id} halvedIf`));
      if (a.disables && !abilityIds.has(a.disables)) p.push(`${b.id}/${a.id}: disables unknown ability`);
    }
    if (!b.facts?.length) p.push(`${b.id}: has no facts for its "why" card`);
    useFacts(b.facts, `boss ${b.number}: ${b.name}`, p);
  }
  check('Bosses: 4 shared + 2 finals, attacks and weaknesses point at real abilities', p);

  console.log('      Starting numbers (balance in Stage 7):');
  for (const b of data.bosses) {
    const atk = b.attacks.map((a) => `${a.name.replace(/"/g, '')} ${a.heal ? `heals ${a.heal}` : a.damage}`).join(', ');
    console.log(`        ${String(b.number).padEnd(2)} ${b.name.padEnd(24)} ${String(b.health).padStart(3)} HP   ${atk}`);
  }
}

// ---------------------------------------------------------------- career
{
  const p = [];
  for (const a of data.prepActions) p.push(...badKeys(a.effect, new Set([...effectKeys, 'energyRestorePct']), `prep ${a.id}`));
  if (data.items.length !== 4) p.push('expected 4 shop items');
  for (const i of data.items) if (!(i.cost > 0)) p.push(`item ${i.id}: cost must be above 0`);
  const starMins = data.fight.stars.map((s) => s.minEnergyPct);
  if (starMins.at(-1) !== 0) p.push('the last star rule must start at 0% so every win gets a star');
  check('Career: prep actions, shop items, fight timers, star rules', p);
}

// ---------------------------------------------------------------- events
{
  const p = [];
  const all = [
    ...data.collegeEvents.map((e) => ['college', e]),
    ...data.careerEvents.map((e) => ['career', e]),
  ];
  for (const [kind, e] of all) {
    if (e.choices.length !== 2) p.push(`${e.id}: needs exactly 2 choices`);
    for (const c of e.choices) p.push(...badKeys(c.effect, effectKeys, `${e.id} "${c.label}"`));
    p.push(...badKeys(e.needs, requireKeys, `${e.id} needs`));
    useFacts(e.fact ? [e.fact] : [], `${kind} event: ${e.name}`, p);
  }
  if (data.collegeEvents.length < data.college.years) p.push('fewer college events than years');
  if (data.careerEvents.length < data.prep.eventBeforeBosses.length) p.push('fewer career events than needed');
  check(`Events: ${data.collegeEvents.length} college + ${data.careerEvents.length} career, 2 choices each`, p);
  warn(
    'Events with no fact yet',
    all.filter(([, e]) => !e.fact).map(([, e]) => e.name),
  );
}

// ---------------------------------------------------------------- endings
{
  const p = [];
  for (const id of bossIds) {
    if (!data.defeatEndings.some((d) => d.boss === id)) p.push(`no defeat ending for ${id}`);
  }
  for (const s of [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) {
    const n = data.finalEndings.filter((e) => s >= e.minStars && s <= e.maxStars).length;
    if (n !== 1) p.push(`${s} stars matches ${n} final endings (should be exactly 1)`);
  }
  for (const e of data.finalEndings) {
    for (const i of interestIds) if (!e.text[i]) p.push(`final ending ${e.id}: no text for ${i}`);
  }
  useFacts(data.endingFacts, 'ending screen', p);
  check('Endings: a defeat per boss, final endings cover 5 to 15 stars', p);
}

// ---------------------------------------------------------------- facts
{
  const p = [];
  for (const f of data.facts) {
    if (!sourceIds.has(f.source)) p.push(`${f.id}: source "${f.source}" doesn't exist`);
    if (!f.text) p.push(`${f.id}: no text`);
  }
  check(`Facts: ${data.facts.length} facts, each with a source`, p);
  warn(
    'Facts not shown anywhere yet (fine, but they could be used)',
    data.facts.filter((f) => factUses[f.id].length === 0).map((f) => f.id),
  );
}

// ---------------------------------------------------------------- state
{
  const p = [];
  for (const interest of data.interests) {
    for (const tier of data.financeTiers) {
      const s = createState({ interest: interest.id, finance: tier.id });
      if (s.stats.money !== tier.startMoney) p.push(`${interest.id}/${tier.id}: money ${s.stats.money}`);
      if (s.stats.energy !== s.stats.maxEnergy) p.push(`${interest.id}/${tier.id}: energy not full`);
      if (s.college.timeLeft !== tier.freeTime) p.push(`${interest.id}/${tier.id}: time ${s.college.timeLeft}`);
      if (s.career.ladder.length !== 5) p.push(`${interest.id}: ladder should have 5 bosses`);
      if (s.career.ladder.at(-1) !== interest.finalBoss) p.push(`${interest.id}: wrong final boss`);
    }
  }
  const games = createState({ interest: 'games' });
  const software = createState({ interest: 'software' });
  if (games.stats.portfolio !== 1 || games.stats.skill !== 1) p.push('Games should start Skill 1, Portfolio 1');
  if (software.stats.portfolio !== 0 || software.stats.skill !== 2) p.push('Software should start Skill 2, Portfolio 0');
  const code = personalityCode(createState({ personality: { EI: 'E', SN: 'S', TF: 'F', JP: 'P' } }));
  if (code !== 'ESFP') p.push(`personality code came out "${code}"`);
  for (const t of data.personalityTypes) {
    const run = createState({ personality: lettersFromCode(t.code) });
    if (personalityType(run) !== t) p.push(`picking ${t.code} didn't give the ${t.title}`);
  }
  check('State: a new run is right for every interest and finance tier', p);
}

// ---------------------------------------------------------------- where facts go
console.log('\nWhere each fact is shown:\n');
for (const f of data.facts) {
  const where = factUses[f.id].length ? factUses[f.id].join('; ') : '(not used yet)';
  console.log(`  ${f.id.padEnd(20)} ${where}`);
}

console.log(
  `\n${failures === 0 ? '✓ All checks passed' : `✗ ${failures} check(s) failed`}` +
    (warnings ? `, ${warnings} note(s) worth a look.` : '.') +
    '\n',
);
process.exit(failures === 0 ? 0 : 1);
