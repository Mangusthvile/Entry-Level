/*
  Data check. Run with:  npm run check

  Loads every data file in Node (no browser), then checks the content for
  typos and missing pieces. Prints one line per check:
    ✓  passed      ✗  failed (with what's wrong)      !  worth a look
  Ends with a list of every fact and where it is shown.

  If this runs at all, the Stage 4 simulator will be able to import the data.
*/

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { data } from '../src/data/index.js';
import { createState, personalityCode, personalityType, lettersFromCode } from '../src/state.js';
import { byId } from '../src/data/index.js';
import * as college from '../src/engine/college.js';
import * as battle from '../src/engine/battle.js';
import * as career from '../src/engine/career.js';
import { makeRng } from '../src/engine/rng.js';
import { whyFor } from '../src/engine/why.js';
import * as resources from '../src/engine/resources.js';
import * as skills from '../src/engine/skills.js';
import { moneyText, signedMoney } from '../src/ui/format.js';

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
const skillIds = ids(data.skills);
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
  // Everything the simulator will import: the data, the state and the engine.
  const files = [];
  for (const folder of ['../src/data/', '../src/engine/']) {
    const dir = fileURLToPath(new URL(folder, import.meta.url));
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.js'))) files.push([folder.slice(7) + f, dir + f]);
  }
  files.push(['state.js', fileURLToPath(new URL('../src/state.js', import.meta.url))]);
  const problems = [];
  for (const [file, path] of files) {
    const code = readFileSync(path, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '') // ignore comments
      .replace(/\/\/.*$/gm, '');
    for (const word of ['document', 'window', 'localStorage', 'navigator', 'HTMLElement']) {
      if (new RegExp(`\\b${word}\\b`).test(code)) problems.push(`${file} uses "${word}"`);
    }
    if (/import .*\.(css|svg|png|jpg|mp3)/.test(code)) problems.push(`${file} imports an asset file`);
  }
  check('No browser code in src/data/, src/engine/ or src/state.js (loaded in Node just now)', problems);
}

// ---------------------------------------------------------------- ids
check('Every id is unique within its list', [
  ...duplicates(data.interests, 'interests'),
  ...duplicates(data.financeTiers, 'financeTiers'),
  ...duplicates(data.activities, 'activities'),
  ...duplicates(data.skills, 'skills'),
  ...duplicates(data.hiddenConditions, 'hidden conditions'),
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
    if (!t.about) p.push(`type ${t.code}: needs an "about" text for the pop-up`);
    if (!existsSync(new URL(`../public/assets/types/${t.code}.webp`, import.meta.url))) p.push(`type ${t.code}: no picture in public/assets/types/`);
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

// ---------------------------------------------------------------- skills and hidden conditions
{
  const p = [];
  const TYPES = ['passive', 'conditional'];
  const SCALING = ['static', 'attribute', 'accomplishment'];
  const activityIds = new Set([...data.activities.map((a) => a.id), 'work']);
  for (const k of data.skills) {
    const at = `skill ${k.id}`;
    for (const field of ['name', 'icon', 'description', 'scaling', 'limits']) if (!k[field]) p.push(`${at}: no ${field}`);
    if (!TYPES.includes(k.type)) p.push(`${at}: type must be passive or conditional`);
    if (!SCALING.includes(k.tags?.scaling)) p.push(`${at}: tags.scaling must be static, attribute or accomplishment`);
    for (const cat of ['classification', 'function', 'association']) {
      if (!k.tags?.[cat]?.length) p.push(`${at}: no ${cat} tag`);
      for (const t of k.tags?.[cat] ?? []) if (cat !== 'association' && !data.dictionary.tags.some((d) => d.name === t)) p.push(`${at}: tag "${t}" isn't in the Dictionary (dictionary.js TAGS)`);
    }
    if (!k.general?.length || !k.exact?.length) p.push(`${at}: needs general and exact effects`);
    // The Skills app must not give numbers away.
    for (const line of k.general ?? []) if (/[0-9]/.test(line)) p.push(`${at}: a general effect has a number in it ("${line}")`);
    const a = k.acquisition ?? {};
    if (!a.text || !a.hint) p.push(`${at}: acquisition needs text and hint`);
    if (!(a.start || a.finance || a.requires || a.did || a.manual)) p.push(`${at}: acquisition has no rule`);
    p.push(...badKeys(a.requires, requireKeys, `${at} requires`));
    for (const id of Object.keys(a.did ?? {})) if (!activityIds.has(id)) p.push(`${at}: did "${id}" isn't an activity`);
    if (a.finance && !data.financeTiers.some((t) => t.id === a.finance)) p.push(`${at}: finance "${a.finance}" doesn't exist`);
    if (k.loss !== null && !(k.loss?.text && k.loss?.note)) p.push(`${at}: loss must be null or have text and note`);
    if (!k.battle && !k.effect) p.push(`${at}: does nothing (no battle and no effect)`);
    const d = k.battle?.action?.damage;
    if (d && !requireKeys.has(d.stat)) p.push(`${at}: damage stat "${d.stat}" isn't a stat or counter`);
    for (const key of Object.keys(d?.plus ?? {})) if (!statKeys.has(key)) p.push(`${at}: damage plus "${key}" isn't a stat`);
    for (const b of k.battle?.effect?.bosses ?? []) if (!bossIds.has(b)) p.push(`${at}: boss "${b}" doesn't exist`);
    useFacts(k.facts, `skill: ${k.name}`, p);
  }
  for (const h of data.hiddenConditions) {
    for (const field of ['name', 'description', 'cause', 'consequence', 'clears']) if (!h[field]) p.push(`hidden ${h.id}: no ${field}`);
    for (const b of h.battle?.bosses ?? []) if (!bossIds.has(b)) p.push(`hidden ${h.id}: boss "${b}" doesn't exist`);
  }
  for (const ev of [...data.collegeEvents, ...data.careerEvents]) {
    for (const c of ev.choices) {
      for (const id of [c.skill, c.loseSkill].filter(Boolean)) if (!skillIds.has(id)) p.push(`event ${ev.id}: skill "${id}" doesn't exist`);
      if (c.loseSkill && !byId(data.skills, c.loseSkill).loss) p.push(`event ${ev.id}: ${c.loseSkill} can't be lost`);
    }
  }
  if (data.skills.length < 15) p.push(`expected at least 15 skills, found ${data.skills.length}`);
  check(`Skills: ${data.skills.length} skills and ${data.hiddenConditions.length} hidden conditions are complete`, p);
}

// ---------------------------------------------------------------- skill rules
{
  const p = [];
  const expect = (what, got, want) => {
    if (got !== want) p.push(`${what}: got ${got}, expected ${want}`);
  };
  const fresh = (choices = {}) => {
    const s = createState(choices);
    s.phase = 'college';
    college.startYear(s);
    skills.takeNotes(s);
    return s;
  };
  let s = fresh();
  expect('Everyone starts with Programming only', s.skills.join(','), 'programming');
  expect('The 1% start with Financial Freedom', fresh({ finance: 'onePercent' }).skills.includes('financialFreedom'), true);

  // Gaining: the first project earns Portfolio, with a note for the watch and a score line.
  college.applyEffect(s, { projects: 1 });
  expect('First project earns Portfolio', skills.hasSkill(s, 'portfolio'), true);
  expect('A note for the watch', JSON.stringify(s.notes), '[{"kind":"gained","id":"portfolio"}]');
  expect('A score line', s.score.filter((l) => l.id === 'skillGained').length, 1);
  college.applyEffect(s, { projects: 1 });
  expect('A skill is only gained once', s.skills.filter((id) => id === 'portfolio').length, 1);

  // Losing and regaining: Laptop Dies, "Use the lab computers".
  const laptop = byId(data.collegeEvents, 'laptopDies');
  college.chooseEvent(s, laptop, 1);
  expect('Laptop Dies loses Portfolio', skills.hasSkill(s, 'portfolio'), false);
  college.applyEffect(s, { knowledge: 1 });
  expect('It does not come back by itself', skills.hasSkill(s, 'portfolio'), false);
  college.applyEffect(s, { projects: 1 });
  expect('Another project brings it back', skills.hasSkill(s, 'portfolio'), true);
  expect('The note says regained', s.notes.at(-1).kind, 'regained');
  expect('Regaining is not scored twice', s.score.filter((l) => l.id === 'skillGained').length, 1);
  let threw = false;
  try { skills.loseSkill(s, 'programming'); } catch { threw = true; }
  expect('A learned skill cannot be lost', threw, true);

  // An event reply can hand out a skill.
  s = fresh();
  college.chooseEvent(s, byId(data.collegeEvents, 'aiHomework'), 1);
  expect('Learning with AI earns AI Literacy', skills.hasSkill(s, 'aiLiteracy'), true);
  expect('...and no hidden condition', s.hidden.length, 0);

  // Hidden conditions.
  s = fresh();
  college.applyEffect(s, { aiShortcuts: 1 });
  expect('One AI shortcut: AI Literacy, no dependency', `${skills.hasSkill(s, 'aiLiteracy')},${skills.hasHidden(s, 'aiDependency')}`, 'true,false');
  college.applyEffect(s, { aiShortcuts: 2 });
  expect('Three AI shortcuts: AI Dependency x3', skills.hiddenStacks(s, 'aiDependency'), 3);
  expect('No Poor Academic Record during college', skills.hasHidden(s, 'poorAcademicRecord'), false);
  s.college.year = data.college.years;
  s.counters.grades = 3;
  college.finishYear(s);
  expect('Poor Academic Record on graduation day', skills.hasHidden(s, 'poorAcademicRecord'), true);
  s = fresh();
  s.college.year = data.college.years;
  s.counters.grades = 9;
  college.finishYear(s);
  expect('Academic Honors on graduation day', skills.hasSkill(s, 'academicHonors'), true);

  // Skills from what you did: two years of work earn Side Hustle.
  s = fresh({ finance: 'poor' }); // year 1's locked job is one
  expect('One year of work: no Side Hustle yet', skills.hasSkill(s, 'sideHustle'), false);
  college.doActivity(s, 'partTimeJob');
  expect('Two: Side Hustle', skills.hasSkill(s, 'sideHustle'), true);

  // Conditional skills in prep: Borrow Money and Side Hustle, once per Round.
  const grad = (stats) => {
    const g = createState();
    for (const [k, v] of Object.entries(stats)) (k in g.counters ? g.counters : g.stats)[k] = v;
    g.counters.grades = 5;
    career.startCareer(g);
    return g;
  };
  s = grad({ clubs: 1, charisma: 6, money: 0, knowledge: 40, maxEnergy: 200 });
  s.stats.energy = 200;
  expect('Borrow Money: $200 + $100 per 3 Charisma', career.borrowStatus(s).amount, 4);
  career.borrow(s);
  expect('Borrowed money arrives', s.stats.money, 4);
  expect('Outstanding Debt (hidden)', skills.hasHidden(s, 'outstandingDebt'), true);
  expect('No second loan this Round', career.borrowStatus(s).ok, false);
  let fight = battle.createFight(s, 'jobHunt');
  battle.runToEnd(fight);
  let out = career.finishFight(s, fight);
  expect('The loan comes out of the paycheck', `${out.repaid.paid},${s.debt},${s.stats.money}`, '4,0,3');
  expect('Debt cleared', skills.hasHidden(s, 'outstandingDebt'), false);
  expect('Still friends', skills.hasSkill(s, 'borrowMoney'), true);
  expect('A new Round: can borrow again', career.borrowStatus(s).ok, true);
  career.borrow(s);
  s.stats.money = 0; // spent it all...
  s.debt = 9; // ...and owes more than the next paycheck covers
  fight = battle.createFight(s, 'techInterview');
  battle.runToEnd(fight);
  out = career.finishFight(s, fight);
  expect('Could not repay in full: Borrow Money is lost', `${out.repaid.lost},${skills.hasSkill(s, 'borrowMoney')}`, 'true,false');
  expect('Money never goes below 0', s.stats.money, 0);

  s = grad({ discipline: 4 });
  s.skills.push('sideHustle');
  const left = s.career.prepActionsLeft;
  expect('Side Hustle: $200 + $100 per 2 Discipline', career.doSideHustle(s), 4);
  expect('It uses a prep action', s.career.prepActionsLeft, left - 1);
  expect('Once per Round', career.sideHustleStatus(s).ok, false);

  // Skill effects outside fights.
  s = grad({ charisma: 5 });
  expect('Mentor Call costs $400', career.itemShopStatus(s, 'mentorCall').cost, 4);
  s.skills.push('bargaining');
  expect('Bargaining: $300', career.itemShopStatus(s, 'mentorCall').cost, 3);
  expect('Bargaining leaves cheap items alone', career.itemShopStatus(s, 'coffee').cost, 1);
  // A bought item is new until it has been looked at in the watch's Inventory.
  s.stats.money = 9;
  career.buyItem(s, 'coffee');
  career.buyItem(s, 'coffee');
  expect('Two Coffees: one new kind of item', JSON.stringify(s.unreadItems), '["coffee"]');
  s = fresh();
  const before = college.internshipOffer(s).score;
  s.skills.push('networking');
  expect('Networking: +1 toward internship offers', college.internshipOffer(s).score, before + 1);
  s = grad({});
  s.skills.push('academicHonors');
  expect('Job Hunt with Academic Honors', battle.createFight(s, 'jobHunt').foe.health, 765);

  // A weak portfolio never replaces a stronger Write Code.
  s = grad({ knowledge: 10, projects: 1 });
  fight = battle.createFight(s, 'legacyCodebase');
  fight.player.actions = 2;
  expect('Third action with a weak Portfolio is still Write Code', battle.previewPlayerHit(fight).skill.id, 'programming');
  check('Skill rules: gaining, losing, regaining, hidden conditions, once per Round, and each skill effect', p);
}

// ---------------------------------------------------------------- bosses
{
  const p = [];
  const ladderIds = [...data.sharedLadder, ...data.interests.map((i) => i.finalBoss)];
  for (const id of ladderIds) if (!bossIds.has(id)) p.push(`ladder: boss "${id}" doesn't exist`);
  for (const b of data.bosses) {
    if (!(b.health > 0)) p.push(`${b.id}: health must be above 0`);
    if (b.attacks.length !== 2) p.push(`${b.id}: expected 2 attacks`);
    if (!skillIds.has(b.weakTo.skill) || !byId(data.skills, b.weakTo.skill).battle?.action) p.push(`${b.id}: weak to "${b.weakTo.skill}", which isn't a skill with a battle action`);
    for (const a of b.attacks) {
      if (a.halvedIf?.skill && !skillIds.has(a.halvedIf.skill)) p.push(`${b.id}/${a.id}: halvedIf skill unknown`);
      p.push(...badKeys(a.halvedIf?.min, requireKeys, `${b.id}/${a.id} halvedIf`));
      if (a.disables && !skillIds.has(a.disables)) p.push(`${b.id}/${a.id}: disables unknown skill`);
    }
    if (!b.facts?.length) p.push(`${b.id}: has no facts for its "why" card`);
    const sc = data.scenes[b.id];
    if (!sc) p.push(`${b.id}: has no scene in scenes.js`);
    else {
      for (const k of ['picture', 'opponent', 'meter', 'win']) if (!sc[k]) p.push(`${b.id}: scene has no ${k}`);
      if (sc.stages?.length !== 2) p.push(`${b.id}: scene needs 2 stages`);
      if (!existsSync(new URL(`../public/assets/scenes/${sc.picture}.webp`, import.meta.url))) p.push(`${b.id}: picture public/assets/scenes/${sc.picture}.webp is missing`);
    }
    useFacts(b.facts, `boss ${b.number}: ${b.name}`, p);
  }
  check('Bosses: 4 shared + 2 finals, attacks and weaknesses point at real skills, each has a scene', p);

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
  if (games.stats.creativity !== 1 || games.stats.knowledge !== 1) p.push('Games should start Knowledge 1, Creativity 1');
  if (software.stats.creativity !== 0 || software.stats.knowledge !== 2) p.push('Software should start Knowledge 2, Creativity 0');
  for (const r of [games, software]) {
    for (const a of data.attributes) if (!(a.key in r.stats)) p.push(`a new run has no ${a.label}`);
    if (r.counters.grades !== 1 || r.counters.projects !== 0) p.push('a new run should start with Coursework 1 and Projects 0');
    if (!Array.isArray(r.score) || r.score.length) p.push('a new run should start with an empty score ledger');
  }
  const code = personalityCode(createState({ personality: { EI: 'E', SN: 'S', TF: 'F', JP: 'P' } }));
  if (code !== 'ESFP') p.push(`personality code came out "${code}"`);
  for (const t of data.personalityTypes) {
    const run = createState({ personality: lettersFromCode(t.code) });
    if (personalityType(run) !== t) p.push(`picking ${t.code} didn't give the ${t.title}`);
  }
  check('State: a new run is right for every interest and finance tier', p);
}

// ---------------------------------------------------------------- college rules
// Plays college in Node with "loaded dice" (src/engine/college.js).
{
  const p = [];
  // An rng that makes rollDie give these faces in order, then repeats them.
  const loaded = (...faces) => {
    let i = 0;
    return () => (faces[i++ % faces.length] - 1) / 6 + 0.01;
  };
  const start = (choices) => {
    const s = createState(choices);
    s.phase = 'college';
    college.startYear(s);
    return s;
  };

  // Poor: starts with 2 money; the job takes 2 time and pays 4 at the start of year 1.
  const poor = start({ finance: 'poor', personality: lettersFromCode('ISTJ') });
  if (poor.stats.money !== 6) p.push(`Poor should have 6 money in year 1, has ${poor.stats.money}`);
  if (poor.college.timeLeft !== 4) p.push(`Poor should have 4 free time, has ${poor.college.timeLeft}`);
  college.startYear(poor);
  if (poor.stats.money !== 6) p.push('startYear paid the job twice in one year');

  // A flop takes 1 off the main gain. ISTJ rolls twice on Classes and keeps the better.
  const r1 = college.doActivity(poor, 'classes', loaded(1, 1));
  if (r1.dice.length !== 2) p.push('ISTJ should roll two dice on Classes');
  if (poor.counters.grades !== 2) p.push(`Classes with a flop should give Coursework +1 (it is ${poor.counters.grades})`);
  if (poor.stats.knowledge !== 2) p.push(`Classes should give Knowledge +1 (it is ${poor.stats.knowledge})`);
  if (!poor.score.some((l) => l.id === 'activityDone') || !poor.score.some((l) => l.id === 'attributeUp')) p.push('Classes should write activity and attribute lines to the score ledger');
  if (college.activityStatus(poor, byId(data.activities, 'classes')).ok) p.push('Classes could be taken twice in one year');
  if (college.activityStatus(poor, byId(data.activities, 'internship')).ok) p.push('Internship was open in year 1');

  // Ship It opens in the same year once a Personal Project that went great brings Projects to 3.
  const games = start({ interest: 'games', personality: lettersFromCode('ENFP') });
  const ship = byId(data.activities, 'shipIt');
  if (college.activityStatus(games, ship).ok) p.push('Ship It was open with Projects 0');
  college.doActivity(games, 'personalProject', loaded(6));
  if (!college.activityStatus(games, ship).ok) p.push('Ship It stayed locked at Projects 3');
  const shipped = college.doActivity(games, 'shipIt', loaded(1, 1));
  if (shipped.effect.projects !== 0) p.push('a flop on Ship It should give Projects +0, not below');
  if (shipped.effect.users !== 1) p.push('Ship It always gives Users +1 (the dice change Projects)');
  if (!games.score.some((l) => l.id === 'projectShipped')) p.push('Ship It should write projectShipped to the score ledger');

  // P types ignore the bad side of events.
  const laptop = byId(data.collegeEvents, 'laptopDies');
  const pay = college.eventChoiceStatus(games, laptop, 0);
  if (pay.effect.money !== undefined || pay.ignored.money !== -2) p.push('ENFP should ignore the -2 money of Laptop Dies');

  // Every college event has a reply that costs no money, so a broke player can always answer.
  for (const e of data.collegeEvents) {
    if (!e.choices.some((c) => !(c.effect.money < 0))) p.push(`${e.id}: every reply costs money`);
  }

  // 2000 random runs on every tier: nothing goes below 0, every run graduates.
  let runs = 0;
  for (const tier of data.financeTiers) {
    for (let n = 0; n < 400; n++) {
      const code = data.personalityTypes[n % 16].code;
      const s = start({ finance: tier.id, interest: n % 2 ? 'games' : 'software', personality: lettersFromCode(code) });
      for (let guard = 0; s.phase === 'college' && guard < 10; guard++) {
        for (;;) {
          const open = data.activities.filter((a) => college.activityStatus(s, a).ok);
          if (open.length === 0 || Math.random() < 0.1) break;
          college.doActivity(s, open[Math.floor(Math.random() * open.length)].id);
        }
        if (s.college.timeLeft < 0) p.push(`${tier.id}: time went below 0`);
        if (s.stats.money < 0) p.push(`${tier.id}: money went below 0`);
        const ev = college.drawEvent(s);
        if (!ev) { p.push(`${tier.id}: ran out of events in year ${s.college.year}`); break; }
        const choices = [0, 1].filter((i) => college.eventChoiceStatus(s, ev, i).ok);
        college.chooseEvent(s, ev, choices[Math.floor(Math.random() * choices.length)]);
        college.finishYear(s);
      }
      if (s.phase !== 'graduation') p.push(`${tier.id}: a run never graduated`);
      if (new Set(s.eventsSeen).size !== 4) p.push(`${tier.id}: events repeated`);
      if (s.stats.energy !== s.stats.maxEnergy) p.push(`${tier.id}: energy wasn't full at graduation`);
      runs++;
    }
  }
  check(`College rules: scripted dice checks, plus ${runs} random four-year runs`, [...new Set(p)]);
}

// ---------------------------------------------------------------- fights
// Exact numbers worked out by hand from PLAN.md sections 7 and 8.
{
  const p = [];
  const expect = (what, got, want) => {
    if (got !== want) p.push(`${what}: got ${got}, expected ${want}`);
  };
  // A character with exactly these stats, ready to fight. Coursework 5 so there is
  // no Academic Probation unless a check asks for it. ISFP: no Thinking bonus,
  // no Judging bonus, so the plain numbers show.
  const hero = (stats = {}, type = 'ISFP', items = []) => {
    const s = createState({ personality: lettersFromCode(type) });
    s.counters.grades = 5;
    for (const [k, v] of Object.entries(stats)) (k in s.counters ? s.counters : s.stats)[k] = v;
    s.stats.energy = s.stats.maxEnergy;
    s.career.items = items;
    career.startCareer(s);
    return s;
  };
  const always = (n) => () => n; // loaded "dice" for the boss's attack pick
  const playerLines = (f) => f.log.filter((l) => l.side === 'player');

  // Write Code: 3 + 1.2 x Knowledge. Knowledge 5 = 9.
  let f = battle.createFight(hero({ knowledge: 5 }), 'jobHunt');
  expect('Write Code at Knowledge 5', battle.previewPlayerHit(f).damage, 9);

  // Show Portfolio on the 3rd action: (4 + 1.6 x 4) x 1.5 weak spot = 15.6 -> 16.
  f = battle.createFight(hero({ knowledge: 5, projects: 4 }), 'jobHunt');
  battle.advance(f, 6);
  const pl = playerLines(f);
  expect('Actions 1 and 2 are Write Code', `${pl[0]?.source},${pl[1]?.source}`, 'programming,programming');
  expect('Action 3 is Show Portfolio', pl[2]?.source, 'portfolio');
  expect('Show Portfolio at Projects 4 on The Job Hunt', pl[2]?.amount, 16);

  // Real Experience: 9 x 1.15 x 2 = 20.7 -> 21 first, then 9 x 1.15 = 10.35 -> 10.
  f = battle.createFight(hero({ knowledge: 5, internships: 1 }), 'jobHunt');
  battle.advance(f, 4);
  expect('Real Experience first hit', playerLines(f)[0]?.amount, 21);
  expect('Real Experience second hit', playerLines(f)[1]?.amount, 10);

  // User Feedback: +0, +1, +2 ... capped at +8. Knowledge 0: Write Code 3.
  f = battle.createFight(hero({ knowledge: 0, users: 1, maxEnergy: 999 }), 'jobHunt');
  battle.advance(f, 22);
  expect('User Feedback hits 1, 2, 10, 11', playerLines(f).filter((_, i) => [0, 1, 9, 10].includes(i)).map((l) => l.amount).join(','), '3,4,11,11');

  // Boss health: Referral -25%, Probation +30%, both add up to +5%.
  expect('Job Hunt base health', battle.createFight(hero(), 'jobHunt').foe.health, 850);
  expect('Job Hunt with Referral', battle.createFight(hero({ charisma: 6 }), 'jobHunt').foe.health, 638);
  expect('Job Hunt on Probation', battle.createFight(hero({ grades: 3 }), 'jobHunt').foe.health, 1105);
  expect('Job Hunt with both', battle.createFight(hero({ charisma: 6, grades: 3 }), 'jobHunt').foe.health, 893);
  expect('Referral does not touch boss 3', battle.createFight(hero({ charisma: 6 }), 'legacyCodebase').foe.health, 1060);

  // The new attributes in a fight (TEMPORARY until 1.6). Show Portfolio adds 0.5 x Creativity:
  // (4 + 1.6 x 4 + 0.5 x 4) x 1.5 = 18.6 -> 19.
  f = battle.createFight(hero({ knowledge: 5, projects: 4, creativity: 4 }), 'jobHunt');
  battle.advance(f, 6.01);
  expect('Show Portfolio with Creativity 4', playerLines(f)[2]?.amount, 19);
  // Experience +1.5% a point: Write Code at Knowledge 10 (15) x 1.15 = 17.25 -> 17.
  expect('Write Code with Experience 10', battle.previewPlayerHit(battle.createFight(hero({ knowledge: 10, experience: 10 }), 'jobHunt')).damage, 17);
  // Discipline -1.5% a point: Entry Level 8 x 0.85 = 6.8 -> 7; capped at 30%: 8 x 0.7 = 5.6 -> 6.
  const entry = byId(data.bosses, 'jobHunt').attacks[1];
  expect('Entry Level with Discipline 10', battle.previewBossHit(battle.createFight(hero({ discipline: 10 }), 'jobHunt'), entry).damage, 7);
  expect('Discipline caps at 30%', battle.previewBossHit(battle.createFight(hero({ discipline: 40 }), 'jobHunt'), entry).damage, 6);
  // Adaptability +1.5% a point on the other side's interval: 4.0 s x 1.15 = 4.6 s.
  expect('Boss interval with Adaptability 10', battle.createFight(hero({ adaptability: 10 }), 'jobHunt').foe.interval, data.fight.bossInterval * 1.15);

  // AI Literacy: +2 on every action per AI use. One shortcut earns it and nothing bad happens.
  f = battle.createFight(hero({ knowledge: 5, aiShortcuts: 1 }), 'techInterview', { rng: always(0.99) });
  expect('Write Code with AI Literacy, weak spot', battle.previewPlayerHit(f).damage, 14); // (9 + 2) x 1.25 = 13.75
  battle.advance(f, 4);
  expect('Explain Your Code with 1 AI shortcut (no dependency)', f.log.find((l) => l.source === 'explainYourCode' && l.kind === 'hit')?.amount, 6);
  expect('AI Literacy stays on without AI Dependency', f.aiActive, true);
  // AI Dependency (hidden, from 2 shortcuts): Explain Your Code is 6 + 4 per shortcut, then AI Literacy is off. The boss acts at 4 s.
  f = battle.createFight(hero({ knowledge: 5, aiShortcuts: 2 }), 'techInterview', { rng: always(0.99) });
  expect('Write Code with AI Literacy (2 shortcuts), weak spot', battle.previewPlayerHit(f).damage, 16); // (9 + 4) x 1.25 = 16.25
  battle.advance(f, 4);
  const explain = f.log.find((l) => l.source === 'explainYourCode' && l.kind === 'hit');
  expect('Explain Your Code with 2 AI shortcuts', explain?.amount, 14);
  if (!explain?.text.includes('your 2 AI shortcuts made it worse')) p.push('Explain Your Code log line should name the AI shortcuts');
  expect('AI Literacy is off after Explain Your Code', f.aiActive, false);
  expect('Write Code after AI Literacy is off', battle.previewPlayerHit(f).damage, 11); // 9 x 1.25 = 11.25

  // Fundamentals: Whiteboard 9 x 0.75 = 6.75 -> 7. Halving: Entry Level 8 / 2 = 4.
  f = battle.createFight(hero({ grades: 6 }), 'techInterview');
  expect('Whiteboard with Fundamentals', battle.previewBossHit(f, f.boss.attacks[0]).damage, 7);
  f = battle.createFight(hero({ internships: 1 }), 'jobHunt');
  expect('Entry Level halved by Real Experience', battle.previewBossHit(f, f.boss.attacks[1]).damage, 4);

  // Crunch grows +1 each use: 7, 8, 9. Judging takes 25% less: 5, 6, 7 (5.25 rounds down, 6.75 up).
  for (const [type, want] of [['ISFP', '7,8,9'], ['ISFJ', '5,6,7']]) {
    f = battle.createFight(hero({ maxEnergy: 999 }, type), 'deadline', { rng: always(0) });
    battle.advance(f, 12);
    expect(`Crunch x3 as ${type}`, f.log.filter((l) => l.source === 'crunch').map((l) => l.amount).join(','), want);
  }

  // Teammate: first hit at 3.2 s. Clubs 2, Charisma 0: 2 damage. Feeling +25%, Charisma 5: (2 + 4) x 1.25 = 7.5 -> 8.
  f = battle.createFight(hero({ clubs: 2 }, 'ISTP'), 'jobHunt');
  battle.advance(f, 3.2);
  const mate = f.log.find((l) => l.side === 'teammate');
  expect('Teammate first hit time', mate?.t, 3.2);
  expect('Teammate damage at Charisma 0', mate?.amount, 2);
  f = battle.createFight(hero({ clubs: 2, charisma: 5 }, 'ISFP'), 'jobHunt');
  expect('Teammate with Feeling at Charisma 5', battle.previewTeammateHit(f).damage, 8);

  // Items.
  f = battle.createFight(hero({ maxEnergy: 999 }, 'ISFP', ['coffee']), 'jobHunt');
  battle.useItem(f, 'coffee');
  battle.advance(f, 5);
  expect('Coffee: action times', playerLines(f).map((l) => l.t).join(','), '1,2,3,5');
  f = battle.createFight(hero({}, 'ISFP', ['mentorCall']), 'jobHunt');
  battle.useItem(f, 'mentorCall');
  battle.advance(f, 4);
  expect('Mentor Call blocks the first attack', f.player.energy, f.player.maxEnergy);
  f = battle.createFight(hero({}, 'ISFP', ['rubberDuck']), 'jobHunt');
  battle.useItem(f, 'rubberDuck');
  expect('Rubber Duck: 40 damage', f.foe.health, 810);
  expect('Used items are gone', f.items.length, 0);
  f = battle.createFight(hero({}, 'ISFP', ['dayOff']), 'jobHunt');
  f.player.energy = 50;
  battle.useItem(f, 'dayOff');
  expect('Day Off never goes over max Energy', f.player.energy, 60);

  // Ties: at 16 s you, your Teammate and the boss all act. You go first, the boss last.
  f = battle.createFight(hero({ knowledge: 0, clubs: 2, maxEnergy: 999 }), 'deadline', { rng: always(0.99) });
  battle.advance(f, 16);
  expect('Tie at 16 s', f.log.filter((l) => l.t === 16).map((l) => l.side).join(','), 'player,teammate,boss');

  // The step size doesn't change the result.
  const big = battle.createFight(hero({ knowledge: 6, projects: 5, clubs: 2, charisma: 4 }), 'deadline', { rng: makeRng(9) });
  battle.runToEnd(big);
  const small = battle.createFight(hero({ knowledge: 6, projects: 5, clubs: 2, charisma: 4 }), 'deadline', { rng: makeRng(9) });
  while (!small.over) battle.advance(small, 1 / 60);
  expect('Same fight in one step and in 1/60 s steps', JSON.stringify(small.log), JSON.stringify(big.log));

  // Stars: 45% or more is 3, 20% or more is 2, else 1.
  expect('Stars', [45, 44, 20, 19, 1].map((e) => battle.starsFor(e, 100)).join(','), '3,2,2,1,1');

  // After a win: 40% Energy back (of max), +3 money, next boss.
  const s = hero({ knowledge: 30 });
  f = battle.createFight(s, 'jobHunt', { rng: always(0) });
  battle.runToEnd(f);
  const energyLeft = f.player.energy;
  const money = s.stats.money;
  career.finishFight(s, f);
  expect('After a win: Energy', s.stats.energy, Math.min(60, energyLeft + 24));
  expect('After a win: money', s.stats.money, money + 3);
  expect('After a win: next boss', career.currentBoss(s), 'techInterview');

  // Endings by total stars.
  for (const [stars, want] of [[15, 'best'], [12, 'best'], [11, 'neutral'], [8, 'neutral'], [7, 'bad'], [5, 'bad']]) {
    const e = hero();
    e.career.bossIndex = 5;
    e.career.stars = [stars];
    expect(`Ending at ${stars} stars`, career.finalEnding(e)?.id, want);
  }

  // 2000 random fights: every fight ends, nothing goes below 0, the log explains every hit.
  const rng = makeRng(1);
  const bossIds = data.bosses.map((b) => b.id);
  for (let n = 0; n < 2000; n++) {
    const r = (max) => Math.floor(rng() * (max + 1));
    const h = hero(
      { knowledge: r(12), projects: r(10), charisma: r(10), grades: r(10), experience: r(8), discipline: r(8), creativity: r(8), adaptability: r(8), maxEnergy: 50 + r(40), clubs: r(3), internships: r(1), users: r(2), aiShortcuts: r(4) },
      data.personalityTypes[n % 16].code,
      ['coffee', 'rubberDuck', 'mentorCall'].slice(0, r(3)),
    );
    const fight = battle.createFight(h, bossIds[n % bossIds.length], { rng });
    if (fight.items.length && rng() < 0.5) battle.useItem(fight, fight.items[0]);
    battle.runToEnd(fight);
    if (!fight.over) p.push(`random fight ${n} never ended`);
    if (!['won', 'lost', 'stalled'].includes(fight.result)) p.push(`random fight ${n}: result ${fight.result}`);
    if (fight.player.energy < 0 || fight.foe.health < 0) p.push(`random fight ${n}: went below 0`);
    if (fight.foe.health > fight.foe.maxHealth) p.push(`random fight ${n}: boss healed past max`);
    if (fight.log.some((l) => !l.text || l.text.includes('undefined') || l.text.includes('NaN'))) p.push(`random fight ${n}: a log line is broken`);
    // The "why" card (Stage 5) must have a sentence for every fight.
    const why = JSON.stringify(whyFor(h, fight, { rng }));
    if (why.includes('undefined') || why.includes('NaN')) p.push(`random fight ${n}: the "why" card has a broken sentence`);
  }

  check('Fight rules: exact-number checks, plus 2000 random fights and their "why" cards', [...new Set(p)]);
}

// ---------------------------------------------------------------- resources (Version 1.1)
// Money trouble only comes from a REQUIRED payment that can't be made; family
// helps a limited number of times by finances; the 1% never run out.
{
  const p = [];
  const run = (finance, money) => {
    const s = createState({ finance });
    s.stats.money = money;
    return s;
  };
  // Enough money: pays, no help used.
  let s = run('middleClass', 5);
  let r = resources.payRequired(s, 3, 'test');
  if (!r.paid || r.helped || s.stats.money !== 2) p.push('paying 3 from 5 should leave 2 with no help');
  // Short: Middle Class family covers the gap plus 2 more, twice; the third time the run ends.
  s = run('middleClass', 1);
  r = resources.payRequired(s, 3, 'test');
  if (!r.paid || r.helped !== 4 || s.stats.money !== 2) p.push(`Middle Class help should cover 2 short + 2 more (money ${s.stats.money})`);
  s.stats.money = 0;
  resources.payRequired(s, 3, 'test');
  s.stats.money = 0;
  r = resources.payRequired(s, 3, 'test');
  if (r.paid || !s.brokeOut) p.push('Middle Class should run out of help after 2 times');
  if (!s.score.some((l) => l.id === 'financialMiss')) p.push('running out should write financialMiss to the score ledger');
  // Poor: no help at all.
  s = run('poor', 0);
  r = resources.payRequired(s, 1, 'test');
  if (r.paid || !s.brokeOut) p.push('Poor has no family help: a missed payment ends the run');
  // 1%: never runs out.
  s = run('onePercent', 0);
  for (let i = 0; i < 20; i++) { s.stats.money = 0; resources.payRequired(s, 5, 'test'); }
  if (s.brokeOut) p.push('the 1% should never run out of money');
  for (const tier of data.financeTiers) {
    if (!tier.familyHelp) p.push(`${tier.id}: no familyHelp`);
  }
  // Energy at 0 outside a fight means rest first.
  s = createState();
  s.stats.energy = 0;
  if (!resources.mustRest(s)) p.push('0 Energy should mean you must rest');
  // Money on screen is in dollars.
  if (moneyText(3) !== '$300' || moneyText(12) !== '$1.2K' || moneyText(40) !== '$4K' || signedMoney(-2) !== '-$200') {
    p.push(`money text: ${moneyText(3)} ${moneyText(12)} ${moneyText(40)} ${signedMoney(-2)}`);
  }
  check('Resources: family help, running out of money, Energy and dollars', p);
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
