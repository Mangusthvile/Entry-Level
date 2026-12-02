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
import { createState, personalityType } from '../src/state.js';
import { byId } from '../src/data/index.js';
import * as college from '../src/engine/college.js';
import { autoYear, CAREFUL_PLAN } from '../src/engine/collegeAuto.js';
import * as battle from '../src/engine/battle.js';
import * as career from '../src/engine/career.js';
import * as eventsEngine from '../src/engine/events.js';
import { makeRng } from '../src/engine/rng.js';
import { whyFor } from '../src/engine/why.js';
import * as factsEngine from '../src/engine/facts.js';
import * as score from '../src/engine/score.js';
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
// A requirement can also ask for the two worked-out values: the GPA and classes passed (engine/values.js).
const requireKeys = new Set([...statKeys, ...counterKeys, 'gpa', 'classesPassed']);

const activityIds = ids(data.activities);
const categoryIds = ids(data.categories);
const departmentIds = ids(data.departments);
const projectIds = ids(data.projects);
const outcomeIds = ids(data.outcomes);
const hiddenIds = ids(data.hiddenConditions);
const classIds = ids(data.activities.filter((a) => a.cat === 'classes'));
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

/*
  Helpers for the rule checks further down.

  loaded(sides, ...faces)  "loaded dice": an rng that makes a die with that many
                           sides show these faces in order, then start over.
                           loaded(8, 6) always rolls a 6 on a d8.
  classRecords(gpa, n)     class records that give this GPA with n classes, for a
                           character built by hand instead of played. The GPA is
                           the average of the grades, so every record gets the
                           GPA as its grade.
  shuffled(list, rng)      the list in a random order (a random college plan).
*/
const loaded = (sides, ...faces) => {
  let i = 0;
  return () => (faces[i++ % faces.length] - 0.5) / sides;
};
function classRecords(gpaWanted = 3, count = 1) {
  const classes = data.activities.filter((a) => a.cat === 'classes');
  const out = [];
  for (let i = 0; i < Math.max(1, count); i++) {
    out.push({ id: classes[i % classes.length].id, grade: gpaWanted, year: 1 + (i % data.college.years), passed: gpaWanted >= data.grades.pass });
  }
  return out;
}
function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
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
  ...duplicates(data.categories, 'categories'),
  ...duplicates(data.departments, 'departments'),
  ...duplicates(data.activities, 'activities'),
  ...duplicates(data.projects, 'projects'),
  ...duplicates(data.outcomes, 'outcomes'),
  ...duplicates(data.skills, 'skills'),
  ...duplicates(data.hiddenConditions, 'hidden conditions'),
  ...duplicates(data.places, 'places'),
  ...duplicates(data.prepActivities, 'prepActivities'),
  ...duplicates(data.items, 'items'),
  ...duplicates(data.bosses, 'bosses'),
  ...duplicates([...data.collegeEvents, ...data.activityEvents, ...data.careerEvents], 'events'),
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
  // Finance tiers: each says what you start with, what family sends, what a year
  // costs and how family helps. Nothing the player reads says "easy" or "hard".
  for (const t of data.financeTiers) {
    for (const key of ['startMoney', 'moneyPerYear', 'bill']) {
      if (!(Number.isInteger(t[key]) && t[key] >= 0)) p.push(`finance ${t.id}: ${key} must be a whole number, 0 or more`);
    }
    if (!(t.bill > 0)) p.push(`finance ${t.id}: college should cost something (bill)`);
    const help = t.familyHelp;
    if (!help) p.push(`finance ${t.id}: no familyHelp`);
    else if (!(help.unlimited || Number.isInteger(help.times)) || !(help.amount >= 0)) p.push(`finance ${t.id}: familyHelp needs times (or unlimited) and amount`);
    if (!t.description) p.push(`finance ${t.id}: needs a description`);
    if (/(easy|hard|difficult)/i.test(`${t.name} ${t.description}`)) p.push(`finance ${t.id}: says easy or hard on screen`);
  }

  // The 16 types (Version 1.4): each designed on its own. Every type has its own
  // starting attributes (3 points, at most 2 in one), 1 to 3 starting skills
  // that are personality skills, one hidden condition that can clear, and event
  // odds that name real events.
  const groupIds = new Set(data.personalityGroups.map((g) => g.id));
  const codes = new Set(data.personalityTypes.map((t) => t.code));
  for (const a of 'EI') for (const b of 'SN') for (const c of 'TF') for (const d of 'JP') {
    if (!codes.has(a + b + c + d)) p.push(`personality type ${a + b + c + d} is missing`);
  }
  if (data.personalityTypes.length !== 16) p.push(`expected 16 personality types, found ${data.personalityTypes.length}`);
  const eventIds = new Set([...data.collegeEvents, ...data.activityEvents, ...data.careerEvents].map((e) => e.id));
  const spreads = new Set();
  for (const t of data.personalityTypes) {
    const at = `type ${t.code}`;
    if (!t.title || !t.description) p.push(`${at}: needs a title and description`);
    if (!t.about) p.push(`${at}: needs an "about" text for the pop-up`);
    if (!existsSync(new URL(`../public/assets/types/${t.code}.webp`, import.meta.url))) p.push(`${at}: no picture in public/assets/types/`);
    if (!groupIds.has(t.group)) p.push(`${at}: group "${t.group}" doesn't exist`);
    p.push(...badKeys(t.attributes, new Set(data.attributes.map((x) => x.key)), `${at} attributes`));
    const points = Object.values(t.attributes ?? {}).reduce((sum, n) => sum + n, 0);
    if (points !== 3) p.push(`${at}: starting attributes should add up to 3 (they add up to ${points})`);
    if (Object.values(t.attributes ?? {}).some((n) => n > 2 || n < 1)) p.push(`${at}: each starting attribute should be 1 or 2`);
    if ((t.attributes?.knowledge ?? 0) > 1) p.push(`${at}: at most 1 Knowledge (it decides most fights until 1.6)`);
    spreads.add(JSON.stringify(Object.entries(t.attributes ?? {}).sort()));
    if (!(t.skills?.length >= 1 && t.skills.length <= 3)) p.push(`${at}: needs 1 to 3 starting skills`);
    for (const id of t.skills ?? []) {
      if (!skillIds.has(id)) p.push(`${at}: skill "${id}" doesn't exist`);
      else if (!byId(data.skills, id).acquisition.personality) p.push(`${at}: "${id}" isn't a personality skill (acquisition.personality)`);
    }
    if (!t.hidden || !hiddenIds.has(t.hidden)) p.push(`${at}: needs a hidden condition that exists ("${t.hidden}")`);
    else if (!byId(data.hiddenConditions, t.hidden).clear) p.push(`${at}: its hidden condition "${t.hidden}" can never clear`);
    if (!Object.keys(t.eventOdds ?? {}).length) p.push(`${at}: needs event odds`);
    for (const [id, x] of Object.entries(t.eventOdds ?? {})) {
      if (!eventIds.has(id)) p.push(`${at}: event odds name "${id}", which isn't an event`);
      if (!(x > 0)) p.push(`${at}: event odds for "${id}" must be above 0`);
    }
  }
  // Every personality skill is somebody's.
  for (const k of data.skills.filter((x) => x.acquisition.personality)) {
    if (!data.personalityTypes.some((t) => t.skills.includes(k.id))) p.push(`skill ${k.id}: a personality skill no type starts with`);
  }
  check(`Creator: interests, ${data.financeTiers.length} finance tiers and 16 personality types`, p);
}

// ---------------------------------------------------------------- college
{
  const p = [];
  const C = data.college;
  const attributeKeys = new Set(data.attributes.map((a) => a.key));
  const TAGS = new Set(['work', 'outreach', 'friends']);
  const QUALITIES = ['poor', 'satisfactory', 'good', 'excellent']; // every result but a Failure

  // The numbers everything else leans on.
  if (C.years !== 4 || C.yearNames.length !== C.years) p.push('college should have 4 named years');
  // 8 Time a year, one for each month from September to April.
  if (C.timePerYear !== 8) p.push(`expected 8 Time a year, found ${C.timePerYear}`);
  if (C.months?.length !== C.timePerYear) p.push(`expected one month name for each Time (${C.timePerYear}), found ${C.months?.length}`);
  // A class takes Time by how hard it is: a number for every difficulty, never less for a harder one.
  const difficulties = Object.keys(data.difficulty);
  for (const d of difficulties) {
    if (!(Number.isInteger(C.classTime?.[d]) && C.classTime[d] > 0 && C.classTime[d] <= C.timePerYear)) p.push(`classTime: needs a whole number of Time for "${d}"`);
  }
  p.push(...badKeys(C.classTime, new Set(difficulties), 'classTime'));
  if (difficulties.some((d, i) => i > 0 && C.classTime?.[d] < C.classTime?.[difficulties[i - 1]])) p.push('classTime: a harder class should not take less Time than an easier one');
  if (!(C.attrsPerBonus > 0)) p.push('attrsPerBonus must be above 0');
  if (C.maxEventsPerYear < C.eventsPerYear) p.push('maxEventsPerYear is below eventsPerYear');
  if (!(C.activityEventChance >= 0 && C.activityEventChance <= 1)) p.push('activityEventChance must be from 0 to 1');
  if (!(C.tiredRoll < 0)) p.push('tiredRoll should be below 0');

  // Dice, results and grades.
  for (const [id, d] of Object.entries(data.difficulty)) if (!d.name || !(d.sides > 1)) p.push(`difficulty ${id}: needs a name and a die`);
  if (data.outcomes.map((o) => o.id).join(',') !== 'failure,poor,satisfactory,good,excellent') p.push('expected the five results: failure, poor, satisfactory, good, excellent');
  if (data.outcomes.some((o, i) => i > 0 && !(o.from > data.outcomes[i - 1].from)) || data.outcomes[0].from !== 0) p.push('results must start at 0 and go up');
  const fromTheTop = (list, what) => {
    if (list.some((x, i) => i > 0 && !(x.from < list[i - 1].from)) || list.at(-1).from !== 0) p.push(`${what} must go from the highest down to 0`);
  };
  fromTheTop(data.grades.outcomes, 'grades.outcomes');
  fromTheTop(data.grades.letters, 'grades.letters');
  fromTheTop(data.grades.standings, 'grades.standings');
  for (const o of data.grades.outcomes) if (!outcomeIds.has(o.outcome)) p.push(`grades.outcomes: result "${o.outcome}" doesn't exist`);
  for (const id of ['excellence', 'good', 'satisfactory', 'poor', 'probation']) {
    if (!data.grades.standings.some((st) => st.id === id)) p.push(`grades.standings: no "${id}" standing (the rules look for it)`);
  }
  if (data.grades.standings.find((st) => st.id === 'poor')?.from !== data.grades.probationBelow) p.push('Poor Standing should start where Academic Probation ends (probationBelow)');

  // What a project is worth: every difficulty, every result that leaves a project.
  for (const d of Object.keys(data.difficulty)) {
    for (const q of QUALITIES) if (!(data.projectPoints[d]?.[q] > 0)) p.push(`projectPoints: nothing for ${d} / ${q}`);
  }
  for (const q of QUALITIES) if (!data.qualityNames[q]) p.push(`qualityNames: no name for ${q}`);
  if (!outcomeIds.has(data.projectUsersFrom)) p.push('projectUsersFrom is not a result');

  for (const cat of data.categories) for (const field of ['name', 'icon', 'color', 'about']) if (!cat[field]) p.push(`category ${cat.id}: no ${field}`);

  // Every activity.
  for (const a of data.activities) {
    const at = `activity ${a.id}`;
    for (const field of ['name', 'icon', 'about']) if (!a[field]) p.push(`${at}: no ${field}`);
    if (!categoryIds.has(a.cat)) p.push(`${at}: category "${a.cat}" doesn't exist`);
    if (!(Number.isInteger(a.time) && a.time > 0 && a.time <= C.timePerYear)) p.push(`${at}: time must be 1 to ${C.timePerYear}`);
    for (const key of ['money', 'energy']) if (a[key] !== undefined && !Number.isInteger(a[key])) p.push(`${at}: ${key} must be a whole number`);
    if (a.difficulty && !data.difficulty[a.difficulty]) p.push(`${at}: difficulty "${a.difficulty}" doesn't exist`);
    if (a.difficulty && !a.attrs?.length) p.push(`${at}: rolled, but no attributes help the roll (attrs)`);
    if (!a.difficulty && (a.attrs || a.skills)) p.push(`${at}: has attrs or skills but isn't rolled`);
    for (const key of a.attrs ?? []) if (!attributeKeys.has(key)) p.push(`${at}: "${key}" isn't an attribute`);
    // A listed skill adds +1 to the roll. (The `college: true` flag on skills
    // was never read by the game and went in Version 1.9.)
    for (const id of a.skills ?? []) if (!skillIds.has(id)) p.push(`${at}: skill "${id}" doesn't exist`);
    if (!a.gain) p.push(`${at}: no gain (use {} for none)`);
    p.push(...badKeys(a.gain, effectKeys, `${at} gain`));
    p.push(...badKeys(a.needs, requireKeys, `${at} needs`));
    for (const id of a.after ?? []) if (!classIds.has(id)) p.push(`${at}: after "${id}" isn't a class`);
    if (a.after && a.cat !== 'classes') p.push(`${at}: only classes can have "after"`);
    for (const id of a.needsProject ?? []) if (!projectIds.has(id)) p.push(`${at}: needsProject "${id}" isn't a project (PROJECTS)`);
    if (a.makes && !projectIds.has(a.makes)) p.push(`${at}: makes "${a.makes}", which isn't a project (PROJECTS)`);
    if (a.makes && !a.difficulty) p.push(`${at}: makes a project but isn't rolled (a project needs a result)`);
    for (const y of a.years ?? []) if (!(Number.isInteger(y) && y >= 1 && y <= C.years)) p.push(`${at}: year ${y} is not 1 to ${C.years}`);
    if (a.years && !a.years.length) p.push(`${at}: years is empty, so it can never be taken`);
    for (const tag of a.tags ?? []) if (!TAGS.has(tag)) p.push(`${at}: unknown tag "${tag}"`);
    if (a.award) {
      if (!skillIds.has(a.award.skill)) p.push(`${at}: award skill "${a.award.skill}" doesn't exist`);
      else if (!byId(data.skills, a.award.skill).acquisition.manual) p.push(`${at}: award skill "${a.award.skill}" should be manual (data/skills.js)`);
      if (!outcomeIds.has(a.award.atLeast)) p.push(`${at}: award atLeast "${a.award.atLeast}" isn't a result`);
      if (!a.difficulty) p.push(`${at}: has an award but isn't rolled`);
    }
    if (a.pay) {
      if (!a.difficulty) p.push(`${at}: paid by result but isn't rolled`);
      for (const o of data.outcomes) if (!(a.pay[o.id] >= 0)) p.push(`${at}: pay has nothing for "${o.id}"`);
      p.push(...badKeys(a.pay, outcomeIds, `${at} pay`));
    }
    useFacts(a.facts, `activity: ${a.name}`, p);

    // Rules for one category.
    if (a.cat === 'classes') {
      if (!a.difficulty) p.push(`${at}: a class must be rolled (it needs a grade)`);
      else if (a.time !== C.classTime[a.difficulty]) p.push(`${at}: a ${a.difficulty} class takes ${C.classTime[a.difficulty]} Time, this one takes ${a.time}`);
      if (!departmentIds.has(a.dept)) p.push(`${at}: department "${a.dept}" doesn't exist (DEPARTMENTS)`);
      if (!/^[A-Z]{2,4} \d{3}$/.test(a.code ?? '')) p.push(`${at}: needs a course code like "CSE 101" (it has "${a.code}")`);
      if (a.after?.includes(a.id)) p.push(`${at}: comes after itself`);
    } else if (a.dept || a.code) p.push(`${at}: only classes have a dept and a code`);
    if (a.cat === 'projects') {
      if (!projectIds.has(a.id)) p.push(`${at}: no project with this id in PROJECTS`);
      if (!a.difficulty) p.push(`${at}: a project must be rolled`);
    }
    if (a.cat === 'internships') {
      if (!a.years || a.years.some((y) => y !== 3 && y !== 4)) p.push(`${at}: internships are for years 3 and 4 only`);
      if (!(a.gain?.internships > 0)) p.push(`${at}: an internship should count (gain internships)`);
    }
    if (a.cat === 'clubs' && !(a.gain?.clubs > 0)) p.push(`${at}: a club should count (gain clubs)`);
    if (a.cat === 'employment' && !a.tags?.includes('work')) p.push(`${at}: a job needs the 'work' tag`);
    if (a.cat === 'employment' && !a.pay && !(a.money > 0)) p.push(`${at}: a job should pay`);
    if (a.cat === 'rest' && (a.difficulty || !(a.energy > 0))) p.push(`${at}: rest isn't rolled and gives Energy back`);
    if (a.tags?.includes('friends') && !(a.gain?.friends > 0)) p.push(`${at}: tagged 'friends' but gives no friend`);
  }

  // How many of each.
  const EXPECTED = { classes: 24, clubs: 9, projects: 9, internships: 8, socialize: 8, employment: 8, rest: 6 };
  if (data.categories.length !== 7) p.push(`expected 7 categories, found ${data.categories.length}`);
  for (const [cat, n] of Object.entries(EXPECTED)) {
    const found = data.activities.filter((a) => a.cat === cat).length;
    if (found !== n) p.push(`expected ${n} activities in "${cat}", found ${found}`);
  }

  // The classes: four departments of six, no two with the same course code,
  // and no circle of prerequisites (A after B after A could never be taken).
  const classes = data.activities.filter((a) => a.cat === 'classes');
  if (data.departments.length !== 4) p.push(`expected 4 departments, found ${data.departments.length}`);
  for (const d of data.departments) {
    if (!d.name) p.push(`department ${d.id}: no name`);
    const found = classes.filter((a) => a.dept === d.id).length;
    if (found !== 6) p.push(`expected 6 classes in the "${d.id}" department, found ${found}`);
  }
  const codes = classes.map((a) => a.code);
  for (const code of new Set(codes)) if (codes.filter((x) => x === code).length > 1) p.push(`course code "${code}" is used twice`);
  // reach(id): every class that has to be passed before this one, however far back.
  const reach = (id, seen = new Set()) => {
    for (const before of classes.find((a) => a.id === id)?.after ?? []) {
      if (!seen.has(before)) {
        seen.add(before);
        reach(before, seen);
      }
    }
    return seen;
  };
  for (const a of classes) {
    const before = reach(a.id);
    if (before.has(a.id)) p.push(`activity ${a.id}: its prerequisites go in a circle`);
    // A class can't need one that only opens after it has closed.
    for (const id of before) {
      const first = Math.min(...(classes.find((x) => x.id === id)?.years ?? [1]));
      if (a.years && Math.max(...a.years) < first) p.push(`activity ${a.id}: needs ${id}, which only opens in year ${first}`);
    }
  }
  // The required class: in year 1 there must be one anyone can take, and the
  // shortest of them is what the rules hold Time for (engine/college.js heldTime).
  const openToAll = classes.filter((a) => !a.after && !a.needs && !a.years);
  if (!openToAll.some((a) => a.time === Math.min(...Object.values(C.classTime)))) p.push('no class of the shortest length that anyone can take in year 1');

  // Projects made somewhere else than a project activity say how hard they were.
  for (const pr of data.projects) {
    for (const field of ['name', 'icon', 'art']) if (!pr[field]) p.push(`project ${pr.id}: no ${field}`);
    if (pr.difficulty && !data.difficulty[pr.difficulty]) p.push(`project ${pr.id}: difficulty "${pr.difficulty}" doesn't exist`);
    const hasActivity = data.activities.some((a) => a.cat === 'projects' && a.id === pr.id);
    if (!hasActivity && !pr.difficulty) p.push(`project ${pr.id}: not made by a project activity, so it needs a difficulty`);
  }


  // Things the rules can't do without: a class and a rest anyone can take in year 1,
  // and a job with no requirements (a Poor student has to be able to pay the bills).
  const free = (a) => !a.needs && !a.after && !a.needsProject && !a.years && !(a.money < 0);
  if (!data.activities.some((a) => a.cat === 'classes' && free(a))) p.push('no class that anyone can take in year 1');
  if (!data.activities.some((a) => a.cat === 'rest' && free(a))) p.push('no rest that is free');
  if (!data.activities.some((a) => a.cat === 'employment' && free(a) && !a.pay)) p.push('no job that anyone can take');
  for (const tag of TAGS) if (!data.activities.some((a) => a.tags?.includes(tag))) p.push(`no activity has the '${tag}' tag (skills are earned from it)`);

  check(`College: 7 categories and ${data.activities.length} activities; costs, dice, requirements, projects and skills all point at real things`, p);
}

// ---------------------------------------------------------------- skills and hidden conditions
{
  const p = [];
  const TYPES = ['passive', 'conditional'];
  const SCALING = ['static', 'attribute', 'accomplishment'];
  // What a skill's "did" rule can count: an activity (college or city), or one
  // of three words (engine/skills.js timesDid).
  const didKeys = new Set([...data.activities.map((a) => a.id), ...data.prepActivities.map((a) => a.id), 'work', 'rest', 'outreach']);
  // A skill's `requires` can also name a tally (Version 1.9: data/hidden.js TALLIES).
  const skillRequireKeys = new Set([...requireKeys, ...Object.keys(data.tallies)]);
  const allEvents = [...data.collegeEvents, ...data.activityEvents, ...data.careerEvents];
  // Every reply in every event, conversation steps included.
  const allReplies = [];
  const walk = (choices) => { for (const c of choices ?? []) { allReplies.push(c); walk(c.next?.choices); } };
  for (const e of allEvents) walk(e.choices);
  const allActivities = [...data.activities, ...data.prepActivities];
  const ACTIVITY_KEYS = new Set(['twice', 'firstTime', 'plus', 'on', 'energySaved', 'restBonus', 'restMore', 'jobPay', 'payOn', 'projectSafety', 'usersFrom', 'costLess']);
  const EFFECT_KEYS = new Set(['activities', 'moneyPerRound', 'paycheckBonus', 'discount', 'onCostAtLeast', 'base', 'perCharisma', 'max', 'pay', 'afterWinRestorePct', 'ignoreEventDownsides', 'scrapeBy', 'yearMoney', 'savings', 'friendEnergy', 'roundItem', 'foodBonus', 'afterWinRaise', 'passOnce', 'gradeReplace']);
  const BATTLE_KEYS = new Set(['kind', 'bossHealthPct', 'bosses', 'firstActionMultiplier', 'damageBonusPct', 'damagePerAction', 'cap', 'technicalDamageTakenPct', 'damagePerUse', 'actionBonusPct', 'action', 'actions', 'damageTakenPct', 'attacks', 'teammateDamagePct', 'lowEnergyBonusPct', 'belowPct', 'attack', 'extraPerUse', 'actionAdd', 'healTakenPct', 'lowEnergyTakenPct', 'speedPct', 'teammateSpeedPct', 'actionEvery', 'fitFloor']);
  const attackIds = new Set(data.bosses.flatMap((b) => b.attacks.map((x) => x.id)));
  // Does a target ('cat:clubs', 'place:library', an id...) name any real activity?
  const anyTarget = (x) => allActivities.some((act) => college.targets(act, x));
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
    if (!data.skillGroups.some((g) => g.id === k.group)) p.push(`${at}: group "${k.group}" isn't in SKILL_GROUPS`);
    const a = k.acquisition ?? {};
    if (!a.text || !a.hint) p.push(`${at}: acquisition needs text and hint`);
    const ways = [a, ...(a.or ?? [])];
    if (!(a.start || a.finance || a.personality || a.manual || ways.some((r) => r.requires || r.did || r.passed))) p.push(`${at}: acquisition has no rule`);
    for (const r of ways) {
      p.push(...badKeys(r.requires, skillRequireKeys, `${at} requires`));
      for (const id of Object.keys(r.did ?? {})) if (!didKeys.has(id)) p.push(`${at}: did "${id}" isn't an activity, 'work', 'rest' or 'outreach'`);
      for (const id of r.passed ?? []) if (!data.activities.some((x) => x.id === id && x.cat === 'classes')) p.push(`${at}: passed "${id}" isn't a class`);
    }
    if (a.at && a.at !== 'graduation' && a.at !== 'college') p.push(`${at}: acquisition.at can only be 'graduation' or 'college'`);
    // A manual skill needs something that hands it out: an activity's award, an
    // event reply, or a rule in the engine (a fight result: battle.rewardFor).
    const BY_FIGHT = ['employerRecognition', 'perseverance', 'professionalReputation'];
    const awarded = allActivities.some((x) => [x.award ?? []].flat().some((w) => w.skill === k.id));
    const fromEvent = allReplies.some((c) => c.skill === k.id);
    if (a.manual && !BY_FIGHT.includes(k.id) && !awarded && !fromEvent) p.push(`${at}: manual, but no activity award or event reply hands it out`);
    for (const f of [a.finance ?? []].flat()) if (!data.financeTiers.some((t) => t.id === f)) p.push(`${at}: finance "${f}" doesn't exist`);
    if (k.loss !== null && !(k.loss?.text && k.loss?.note)) p.push(`${at}: loss must be null or have text and note`);
    p.push(...badKeys(k.loss?.keepIf, skillRequireKeys, `${at} loss.keepIf`));
    // Version 1.9: a skill has to DO something (the user: no skills that do nothing).
    // Any of: a battle action or effect, an effect outside fights, event odds, a
    // reply it opens, a city activity it opens, a +1 on an activity that lists
    // it, or an attack it halves.
    const does = [
      Boolean(k.battle), Boolean(k.effect), Boolean(k.eventOdds),
      allReplies.some((c) => c.needsSkill === k.id),
      data.prepActivities.some((x) => x.needsSkill === k.id),
      allActivities.some((x) => x.skills?.includes(k.id)),
      data.bosses.some((b) => b.attacks.some((x) => x.halvedIf?.skill === k.id)),
    ];
    if (!does.some(Boolean)) p.push(`${at}: does nothing`);
    // A conditional skill gives you a choice: a reply or a city activity of its own, or an offer.
    const OFFERS = ['borrowMoney', 'studyGroup', 'closeFriendship', 'professionalMentor', 'resourcefulness'];
    if (k.type === 'conditional' && !OFFERS.includes(k.id) && !does[3] && !does[4]) p.push(`${at}: conditional, but it opens no reply and no activity`);
    for (const key of Object.keys(k.effect ?? {})) if (!EFFECT_KEYS.has(key)) p.push(`${at}: effect key "${key}" isn't read by the engine`);
    for (const key of Object.keys(k.effect?.activities ?? {})) if (!ACTIVITY_KEYS.has(key)) p.push(`${at}: effect.activities key "${key}" isn't read by the engine`);
    if (k.effect?.college) p.push(`${at}: effect.college was renamed effect.activities (Version 1.9)`);
    for (const key of Object.keys(k.battle?.effect ?? {})) if (!BATTLE_KEYS.has(key)) p.push(`${at}: battle.effect key "${key}" isn't read by the engine`);
    for (const id of k.battle?.actions ?? []) {
      const act = data.actions.find((x) => x.id === id);
      if (!act) p.push(`${at}: battle action "${id}" doesn't exist (data/actions.js)`);
      else if (act.skill !== k.id) p.push(`${at}: battle action "${id}" says it comes from "${act.skill}"`);
    }
    const be = k.battle?.effect ?? {};
    for (const id of [be.action, ...(be.actions ?? []), be.actionAdd?.action, ...Object.keys(be.actionEvery ?? {})].filter(Boolean)) {
      if (!data.actions.some((x) => x.id === id)) p.push(`${at}: battle action "${id}" in its effect doesn't exist`);
    }
    for (const id of [...(be.attacks ?? []), be.attack].filter(Boolean)) if (!attackIds.has(id)) p.push(`${at}: attack "${id}" doesn't exist`);
    for (const b of be.bosses ?? []) if (!bossIds.has(b)) p.push(`${at}: boss "${b}" doesn't exist`);
    const ae = k.effect?.activities ?? {};
    for (const x of [...(ae.twice ?? []), ...(ae.on ?? []), ...(ae.energySaved?.on ?? []), ...(ae.restMore?.on ?? []), ...(ae.payOn?.on ?? [])]) {
      if (!anyTarget(x)) p.push(`${at}: target "${x}" matches no activity`);
    }
    if (k.effect?.roundItem && !data.items.some((i) => i.id === k.effect.roundItem)) p.push(`${at}: roundItem "${k.effect.roundItem}" isn't an item`);
    for (const tag of Object.keys(k.eventOdds ?? {})) if (!(tag in data.eventTags)) p.push(`${at}: eventOdds tag "${tag}" doesn't exist`);
    useFacts(k.facts, `skill: ${k.name}`, p);
  }
  // Every skill an activity or a reply names exists.
  for (const x of allActivities) for (const id of [...(x.skills ?? []), x.needsSkill, ...[x.award ?? []].flat().map((w) => w.skill)].filter(Boolean)) if (!skillIds.has(id)) p.push(`${x.id}: unknown skill "${id}"`);
  for (const c of allReplies) for (const id of [c.skill, c.needsSkill, c.loseSkill].filter(Boolean)) if (!skillIds.has(id)) p.push(`reply "${c.label}": unknown skill "${id}"`);
  // The Skills app and the Dictionary need room for about 100 (design: "approximately 100").
  if (data.skills.length < 70) p.push(`only ${data.skills.length} skills (the user: 70 to 100)`);
  for (const h of data.hiddenConditions) {
    for (const field of ['name', 'description', 'cause', 'consequence', 'clears']) if (!h[field]) p.push(`hidden ${h.id}: no ${field}`);
    for (const b of h.battle?.bosses ?? []) if (!bossIds.has(b)) p.push(`hidden ${h.id}: boss "${b}" doesn't exist`);
    if (h.personality && !h.clear) p.push(`hidden ${h.id}: a personality condition needs a clear rule`);
    p.push(...badKeys(h.clear?.requires, requireKeys, `hidden ${h.id} clear`));
    for (const id of Object.keys(h.clear?.did ?? {})) if (!didKeys.has(id)) p.push(`hidden ${h.id}: clear did "${id}" isn't known`);
    if (h.blocksSkill && !skillIds.has(h.blocksSkill)) p.push(`hidden ${h.id}: blocksSkill "${h.blocksSkill}" doesn't exist`);
    if (h.battle?.kind === 'attackGrows' && !data.bosses.some((b) => b.attacks.some((x) => x.id === h.battle.attack))) p.push(`hidden ${h.id}: attack "${h.battle.attack}" doesn't exist`);
    // Version 1.6: a condition that does something in a fight says so in the log the first time.
    if (h.battle && !h.fightNote) p.push(`hidden ${h.id}: has a battle effect but no fightNote for the log`);
    if (h.fightNote && !h.fightNote.startsWith(`${h.name}: `)) p.push(`hidden ${h.id}: fightNote should start with "${h.name}: "`);
  }
  // Battle actions (Version 1.6).
  const actionIds = new Set(data.actions.map((x) => x.id));
  for (const x of data.actions) {
    const at = `action ${x.id}`;
    for (const field of ['name', 'icon', 'kind', 'type', 'power', 'text']) if (x[field] === undefined) p.push(`${at}: no ${field}`);
    if (x.skill !== null && !skillIds.has(x.skill)) p.push(`${at}: skill "${x.skill}" doesn't exist`);
    if (x.skill && !byId(data.skills, x.skill).battle?.actions?.includes(x.id)) p.push(`${at}: its skill ${x.skill} doesn't list it in battle.actions`);
    if (!['attack', 'ally', 'guard', 'recover'].includes(x.kind)) p.push(`${at}: kind "${x.kind}" unknown`);
    if (!(x.type in data.actionTypes)) p.push(`${at}: type "${x.type}" isn't in ACTION_TYPES`);
    p.push(...badKeys(x.power.per, requireKeys, `${at} power`));
    if (x.kind !== 'ally' && !(x.every >= 1)) p.push(`${at}: every must be 1 or more`);
    if ((x.kind === 'guard' || x.kind === 'recover') && !x.when) p.push(`${at}: a support action needs a "when"`);
  }
  if (!data.actions.some((x) => x.kind === 'attack' && x.every === 1)) p.push('actions: something must be ready every turn (Write Code)');
  // The tray has room for 8 actions. A character holding every skill must still
  // fit in every fight (actions a fight counts x0 are left out of it).
  {
    const all = createState({});
    all.skills = data.skills.map((k) => k.id);
    for (const b of data.bosses) {
      const n = battle.actionsIn(all, b).length;
      if (n > 8) p.push(`actions: ${n} in ${b.name}; the tray has room for 8`);
    }
  }
  for (const it of data.items.filter((i) => i.fight)) {
    if (it.kind !== 'equipment') p.push(`item ${it.id}: only equipment has a fight effect`);
    for (const id of it.fight.actions) if (!actionIds.has(id)) p.push(`item ${it.id}: fight action "${id}" doesn't exist`);
  }
  for (const ev of [...data.collegeEvents, ...data.activityEvents, ...data.careerEvents]) {
    for (const c of ev.choices) {
      for (const id of [c.skill, c.loseSkill, c.needsSkill].filter(Boolean)) if (!skillIds.has(id)) p.push(`event ${ev.id}: skill "${id}" doesn't exist`);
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
  college.chooseEvent(s, laptop, laptop.choices.findIndex((c) => c.loseSkill === 'portfolio'));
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
  // The GPA decides two things on graduation day, and nothing before it.
  // seniorWith(gpa): a student at the end of Senior year with that GPA.
  const seniorWith = (gpaWanted) => {
    const x = fresh();
    x.college.year = data.college.years;
    x.college.classes = classRecords(gpaWanted, 4);
    college.applyEffect(x, {}); // lets the rules look at the new record
    return x;
  };
  s = seniorWith(2.2);
  expect('No Poor Academic Record during college', skills.hasHidden(s, 'poorAcademicRecord'), false);
  college.finishYear(s);
  expect('GPA 2.2: Poor Academic Record on graduation day', skills.hasHidden(s, 'poorAcademicRecord'), true);
  expect('GPA 2.2: no Academic Honors', skills.hasSkill(s, 'academicHonors'), false);
  s = seniorWith(3.6);
  expect('No Academic Honors before graduation', skills.hasSkill(s, 'academicHonors'), false);
  college.finishYear(s);
  expect('GPA 3.6: Academic Honors on graduation day', skills.hasSkill(s, 'academicHonors'), true);
  expect('GPA 3.6: no Poor Academic Record', skills.hasHidden(s, 'poorAcademicRecord'), false);
  s = seniorWith(2.7);
  college.finishYear(s);
  expect('GPA 2.7: neither', `${skills.hasSkill(s, 'academicHonors')},${skills.hasHidden(s, 'poorAcademicRecord')}`, 'false,false');

  // Fundamentals: pass five classes (failed ones don't count).
  s = fresh();
  s.college.classes = [...classRecords(3, 4), { id: 'discreteMath', grade: 0.5, year: 1, passed: false }];
  college.applyEffect(s, {});
  expect('Four classes passed and one failed: no Fundamentals', skills.hasSkill(s, 'fundamentals'), false);
  s.college.classes = classRecords(3, 5);
  college.applyEffect(s, {});
  expect('Five classes passed: Fundamentals', skills.hasSkill(s, 'fundamentals'), true);

  // Borrow Money: a friend AND Charisma 3.
  s = fresh();
  college.applyEffect(s, { friends: 1 });
  expect('A friend but Charisma under 3: no Borrow Money', skills.hasSkill(s, 'borrowMoney'), false);
  college.applyEffect(s, { charisma: 3 });
  expect('A friend and Charisma 3: Borrow Money', skills.hasSkill(s, 'borrowMoney'), true);

  // Skills from what you did (engine/skills.js timesDid). nextYear skips the
  // bills and events: these checks are only about what was done in which year.
  const nextYear = (x) => college.finishYear(x);
  // Side Hustle: a job in two different years.
  s = fresh();
  college.doActivity(s, 'libraryAssistant');
  college.doActivity(s, 'diningHall');
  expect('Two jobs in one year count as one year of work', skills.timesDid(s, 'work'), 1);
  expect('One year of work: no Side Hustle yet', skills.hasSkill(s, 'sideHustle'), false);
  nextYear(s);
  college.doActivity(s, 'libraryAssistant');
  expect('Two years of work', skills.timesDid(s, 'work'), 2);
  expect('Two: Side Hustle', skills.hasSkill(s, 'sideHustle'), true);
  // Healthy Routine: rest in three different years.
  s = fresh();
  for (let year = 1; year <= 3; year++) {
    expect(`Healthy Routine before the rest of year ${year}`, skills.hasSkill(s, 'healthyRoutine'), false);
    college.doActivity(s, 'sleep');
    college.doActivity(s, 'hobby');
    expect(`Years rested after year ${year}`, skills.timesDid(s, 'rest'), year);
    if (year < 3) nextYear(s);
  }
  expect('Three years of rest: Healthy Routine', skills.hasSkill(s, 'healthyRoutine'), true);
  // Networking: two career fairs or networking events that didn't go badly.
  // (Charisma 0 and no skills: the roll is the die alone. A 1 on a d8 is a Failure.)
  s = fresh();
  college.doActivity(s, 'careerFair', loaded(8, 1));
  expect('A career fair that failed is not outreach', skills.timesDid(s, 'outreach'), 0);
  nextYear(s);
  college.doActivity(s, 'careerFair', loaded(8, 4));
  expect('One good career fair: no Networking yet', `${skills.timesDid(s, 'outreach')},${skills.hasSkill(s, 'networking')}`, '1,false');
  college.doActivity(s, 'networkingEvent', loaded(12, 6));
  expect('Two: Networking', `${skills.timesDid(s, 'outreach')},${skills.hasSkill(s, 'networking')}`, '2,true');
  expect('Any other activity is counted every time', skills.timesDid(s, 'careerFair'), 2);

  // Skills that help in college add +1 to the roll of the activities that list them.
  s = fresh();
  const bonusOf = (id) => college.rollBonus(s, byId(data.activities, id)).total;
  let before = bonusOf('itSupportIntern');
  s.skills.push('networking');
  expect('Networking: +1 to an internship roll', bonusOf('itSupportIntern'), before + 1);
  before = bonusOf('debateClub');
  s.skills.push('publicSpeaking');
  expect('Public Speaking: +1 to the Debate Club roll', bonusOf('debateClub'), before + 1);
  before = bonusOf('smallGame');
  s.skills.push('gameDesign');
  expect('Game Design: +1 to the Small Video Game roll', bonusOf('smallGame'), before + 1);
  expect('...and nothing where it is not listed', bonusOf('introProgramming'), 1); // Programming only

  // Conditional skills in prep: Borrow Money and Side Hustle, once per Round.
  const grad = (stats) => {
    const g = createState();
    for (const [k, v] of Object.entries(stats)) (k in g.counters ? g.counters : g.stats)[k] = v;
    career.startCareer(g);
    return g;
  };
  s = grad({ friends: 1, charisma: 6, money: 0, knowledge: 40, maxEnergy: 200 });
  s.stats.energy = 200;
  expect('Borrow Money: $200 + $100 per 3 Charisma', career.borrowStatus(s).amount, 4);
  career.borrow(s);
  expect('Borrowed money arrives', s.stats.money, 4);
  expect('Outstanding Debt (hidden)', skills.hasHidden(s, 'outstandingDebt'), true);
  expect('No second loan this Round', career.borrowStatus(s).ok, false);
  let fight = battle.createFight(s, 'jobHunt');
  battle.runToEnd(fight);
  let out = career.finishFight(s, fight);
  const repaid = (o) => o.news.find((n) => n.kind === 'repaid');
  // Money now: the Job Hunt's signing bonus (the win's reward) + the paycheck - the loan.
  expect('The loan comes out at the start of the next round, after the paycheck', `${repaid(out).paid},${s.debt},${s.stats.money}`, `4,0,${career.paycheckAmount(s) + out.reward.gained.money}`);
  expect('Debt cleared', skills.hasHidden(s, 'outstandingDebt'), false);
  expect('Still friends', skills.hasSkill(s, 'borrowMoney'), true);
  expect('A new Round: can borrow again', career.borrowStatus(s).ok, true);
  career.borrow(s);
  s.stats.money = 0; // spent it all...
  s.debt = 9; // ...and owes more than the next paycheck covers
  fight = battle.createFight(s, 'techInterview');
  battle.runToEnd(fight);
  out = career.finishFight(s, fight);
  expect('Could not repay in full: Borrow Money is lost', `${repaid(out).lost},${skills.hasSkill(s, 'borrowMoney')}`, 'true,false');
  expect('Money never goes below 0', s.stats.money, 0);

  s = grad({ discipline: 4 });
  s.skills.push('sideHustle');
  const left = s.career.round.timeLeft;
  expect('Side Hustle: the gig shows at the Employment Agency', career.placeActivities(s, 'agency').some((a) => a.id === 'sideHustle'), true);
  expect('Side Hustle: $200 + $100 per 2 Discipline', career.doPrepActivity(s, 'sideHustle').effect.money, 4);
  expect('It uses its Time', s.career.round.timeLeft, left - 2);
  expect('Once per Round', career.prepActivityStatus(s, career.prepActivityById('sideHustle')).why, 'Once per Round');
  expect('Without the skill there is no gig', career.placeActivities(grad({}), 'agency').some((a) => a.id === 'sideHustle'), false);

  // Skill effects outside fights.
  s = grad({ charisma: 5 });
  expect('A Mechanical Keyboard costs $600', career.itemShopStatus(s, 'mechanicalKeyboard').cost, 6);
  s.skills.push('bargaining');
  expect('Bargaining: $500', career.itemShopStatus(s, 'mechanicalKeyboard').cost, 5);
  expect('Bargaining leaves cheap items alone', career.itemShopStatus(s, 'coffee').cost, 1);
  // A bought item is new until it has been looked at in the watch's Inventory.
  s.stats.money = 9;
  career.buyItem(s, 'coffee');
  career.buyItem(s, 'coffee');
  expect('Two Coffees: one new kind of item', JSON.stringify(s.unreadItems), '["coffee"]');
  s = grad({});
  s.skills.push('academicHonors');
  expect('Job Hunt with Academic Honors', battle.createFight(s, 'jobHunt').foe.health, 1040); // 1155 x 0.9 (Version 1.11 meter)

  // A weak portfolio never replaces a stronger Write Code.
  s = grad({ knowledge: 10, projects: 1 });
  fight = battle.createFight(s, 'legacyCodebase');
  fight.player.actions = 2;
  expect('Third turn with a weak Portfolio is still Write Code', battle.nextAttack(fight).action.id, 'writeCode');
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
    for (const [type, x] of Object.entries(b.fits ?? {})) {
      if (!(type in data.actionTypes)) p.push(`${b.id}: fits "${type}", which isn't an action type`);
      if (!(x >= 0)) p.push(`${b.id}: fits ${type} must be 0 or more`);
      if (x === 0 && (type === 'technical' || type === 'steady')) p.push(`${b.id}: fits ${type} can't be 0 (Write Code and the support actions are always part of a fight)`);
    }
    if (!Object.values(b.fits ?? {}).some((x) => x > 1)) p.push(`${b.id}: counts nothing extra (fits)`);
    if (b.reward) p.push(...badKeys(b.reward.effect, new Set([...statKeys, ...requireKeys]), `${b.id} reward`));
    if (b.reward && !b.reward.text) p.push(`${b.id}: reward has no text`);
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
  check('Bosses: 4 shared + 2 finals, attacks, fits and rewards point at real things, each has a scene', p);

  console.log('      Starting numbers (balance in Stage 7):');
  for (const b of data.bosses) {
    const atk = b.attacks.map((a) => `${a.name.replace(/"/g, '')} ${a.heal ? `heals ${a.heal}` : a.damage}`).join(', ');
    console.log(`        ${String(b.number).padEnd(2)} ${b.name.padEnd(24)} ${String(b.health).padStart(3)} HP   ${atk}`);
  }
}

// ---------------------------------------------------------------- career
{
  const p = [];
  const placeIds = ids(data.places);
  const itemIds = ids(data.items);
  if (data.places.length > 12) p.push(`${data.places.length} places: the city holds 12 at most`);
  for (const pl of data.places) {
    for (const k of ['name', 'icon', 'color', 'builds', 'about', 'keeper', 'room']) if (!pl[k]) p.push(`place ${pl.id}: no ${k}`);
    for (const id of pl.sells ?? []) if (!itemIds.has(id)) p.push(`place ${pl.id}: sells unknown item "${id}"`);
    if (!pl.sells?.length && !data.prepActivities.some((a) => a.place === pl.id)) p.push(`place ${pl.id}: sells nothing and has no activities`);
  }
  for (const a of data.prepActivities) {
    const at = `activity ${a.id}`;
    useFacts(a.facts, `city activity: ${a.name}`, p);
    if (!placeIds.has(a.place)) p.push(`${at}: unknown place "${a.place}"`);
    if (!(a.time >= 1)) p.push(`${at}: needs at least 1 Time`);
    if (!a.lead) p.push(`${at}: no lead message for the watch`);
    p.push(...badKeys(a.gain, effectKeys, at), ...badKeys(a.needs, requireKeys, `${at} needs`));
    if (a.gives && !itemIds.has(a.gives)) p.push(`${at}: gives unknown item "${a.gives}"`);
    if (a.makes && !byId(data.projects, a.makes)) p.push(`${at}: makes unknown project "${a.makes}"`);
    for (const c of a.choices ?? []) p.push(...badKeys(c.effect, effectKeys, `${at} "${c.label}"`), ...badKeys(c.needs, requireKeys, `${at} "${c.label}" needs`));
  }
  if (data.prepActivities.filter((a) => a.choices?.length).length < 8) p.push('fewer than 8 activities with real choices');
  for (const a of data.prepActivities) {
    if (a.needsSkill && !skillIds.has(a.needsSkill)) p.push(`${a.id}: needsSkill unknown skill "${a.needsSkill}"`);
    if (a.skillPay && !byId(data.skills, a.skillPay)?.effect?.pay) p.push(`${a.id}: skillPay "${a.skillPay}" has no effect.pay`);
    for (const w of [a.award ?? []].flat()) if (!skillIds.has(w.skill)) p.push(`${a.id}: award unknown skill "${w.skill}"`);
  }
  for (const i of data.items) {
    if (!['consumable', 'equipment', 'utility'].includes(i.kind)) p.push(`item ${i.id}: kind must be consumable, equipment or utility`);
    const given = data.prepActivities.some((a) => a.gives === i.id);
    if (!(i.cost > 0) && !given) p.push(`item ${i.id}: needs a cost above 0 (or an activity that gives it)`);
    if (i.cost && !data.places.some((pl) => pl.sells.includes(i.id))) p.push(`item ${i.id}: no place sells it`);
    if (i.rollPlus && !placeIds.has(i.rollPlus.place)) p.push(`item ${i.id}: helps at unknown place "${i.rollPlus.place}"`);
  }
  if (data.prep.timePerRound.length < data.sharedLadder.length + 1) p.push('timePerRound needs a number for every round');
  if (!bossIds.has(data.prep.employedAfter)) p.push(`prep.employedAfter: unknown boss "${data.prep.employedAfter}"`);
  check(`Career: ${data.places.length} places, ${data.prepActivities.length} activities, ${data.items.length} items, fight timers`, p);
}

// ---------------------------------------------------------------- the city: rounds, Time, rent, pay
{
  const p = [];
  const expect = (what, got, want) => {
    if (got !== want) p.push(`${what}: got ${got}, expected ${want}`);
  };
  const grad = (stats) => {
    const g = createState();
    for (const [k, v] of Object.entries(stats)) (k in g.counters ? g.counters : g.stats)[k] = v;
    career.startCareer(g);
    return g;
  };
  const roll = () => 0.6;
  let s = grad({ money: 10, knowledge: 40, maxEnergy: 200 });
  s.stats.energy = 200;
  expect('Round 1', `${s.career.round.number},${s.career.round.timeLeft}`, `1,${data.prep.timePerRound[0]}`);
  expect('No paycheck before a job', career.employed(s), false);
  const t = s.career.round.timeLeft;
  career.doPrepActivity(s, 'readDocs', null, roll);
  expect('An activity spends its Time', s.career.round.timeLeft, t - career.prepActivityById('readDocs').time);
  s.career.round.timeLeft = 0;
  expect('No Time left: nothing more', career.prepActivityStatus(s, career.prepActivityById('readDocs')).ok, false);
  s.career.round.timeLeft = 6;
  s.stats.energy = 1;
  expect('No Energy: rest first', career.prepActivityStatus(s, career.prepActivityById('strength')).ok, false);
  expect('...but sleeping is always open', career.prepActivityStatus(s, career.prepActivityById('sleep')).ok, true);
  career.doPrepActivity(s, 'sleep', null, roll);
  expect('Sleep: 35% of Max Energy', s.stats.energy, 1 + 70);
  s.stats.energy = 200;
  // Equipment: +1 to the rolls at its place.
  const before = career.prepActivityStatus(s, career.prepActivityById('debugTogether')).bonus.total;
  s.stats.money = 10;
  career.buyItem(s, 'mechanicalKeyboard');
  expect('Mechanical Keyboard: +1 at the Coworking Space', career.prepActivityStatus(s, career.prepActivityById('debugTogether')).bonus.total, before + 1);
  expect('Equipment is one of a kind', career.itemShopStatus(s, 'mechanicalKeyboard').ok, false);
  s.stats.money = 20;
  for (let i = 0; i < data.prep.maxConsumables; i++) career.buyItem(s, 'coffee');
  expect(`Carry ${data.prep.maxConsumables} consumables`, career.itemShopStatus(s, 'coffee').ok, false);
  expect('Equipment does not count', career.consumablesCarried(s), data.prep.maxConsumables);
  // Rent when you leave.
  s.stats.money = 4;
  career.payRent(s);
  expect('Rent paid as you leave', `${s.stats.money},${s.career.round.rentPaid}`, `${4 - data.prep.rent},true`);
  const fight = battle.createFight(s, 'jobHunt');
  expect('Only fight items go to the fight', fight.items.every((id) => career.itemById(id).effect), true);
  battle.runToEnd(fight);
  const money = s.stats.money;
  const out = career.finishFight(s, fight);
  expect('The Job Hunt is beaten: hired', career.employed(s), true);
  expect('Round 2 starts with a paycheck (after the signing bonus)', `${s.career.round.number},${s.stats.money - money}`, `2,${career.paycheckAmount(s) + out.reward.gained.money}`);
  expect('The bank says so', out.news.some((n) => n.kind === 'paycheck'), true);
  expect('The keyboard is still yours', career.owns(s, 'mechanicalKeyboard'), true);
  expect('Resume help only before the job', career.placeActivities(s, 'careerCenter').some((a) => a.id === 'resume'), false);
  // The halfway event from round 2.
  expect('No event before half the Time is spent', career.prepEventDue(s), false);
  s.career.round.timeLeft = Math.floor(s.career.round.total / 2);
  expect('An event at halfway', career.prepEventDue(s), true);
  // A dead drive: the Backup Drive reply only shows if you own one; lost projects can be recovered.
  const drive = data.careerEvents.find((e) => e.id === 'driveFails');
  expect('No Backup Drive: that reply is hidden', eventsEngine.choiceOpen(s, drive.choices[0]).shown, false);
  s.career.items.push('backupDrive');
  expect('With one: it shows', eventsEngine.choiceOpen(s, drive.choices[0]).shown, true);
  expect('Nothing to recover yet', career.placeActivities(s, 'electronics').some((a) => a.id === 'recoverFiles'), false);
  s.skillsLost.portfolio = { had: true };
  expect('A lost portfolio can be recovered', career.placeActivities(s, 'electronics').some((a) => a.id === 'recoverFiles'), true);
  // Rent nobody can pay ends the run.
  s = grad({ money: 0 });
  while (resources.familyHelpLeft(s) > 0) resources.payRequired(s, 99, 'test');
  s.stats.money = 0;
  expect('Nobody can help with the rent', career.rentStatus(s).endsRun, true);
  career.payRent(s);
  expect('The run ends at the rent', `${s.career.failed},${s.phase}`, 'rent,ending');
  expect('A rent ending exists', !!data.careerEndings.rent, true);
  check('The city: Time per round, rest, equipment, carrying, rent, the paycheck, the halfway event, the backup drive, the rent ending', p);
}

// ---------------------------------------------------------------- events
{
  const p = [];
  const all = [
    ...data.collegeEvents.map((e) => ['college', e]),
    ...data.activityEvents.map((e) => ['activity', e]),
    ...data.careerEvents.map((e) => ['career', e]),
  ];
  // Every part a `when` rule can have (src/engine/events.js), and the rest of an event.
  const WHEN_KEYS = new Set(['needs', 'below', 'years', 'rounds', 'employed', 'finance', 'hasSkill', 'lacksSkill', 'hasHidden', 'lacksHidden', 'hasItem', 'lacksItem', 'lostSkill', 'didThisYear', 'didThisRound', 'category', 'activities', 'weight', 'weightPer', 'places']);
  const EVENT_KEYS = new Set(['id', 'name', 'sender', 'lead', 'type', 'tags', 'when', 'choices', 'facts']);
  const CHOICE_KEYS = new Set(['label', 'effect', 'roll', 'skill', 'loseSkill', 'project', 'item', 'gradeBoost', 'needsSkill', 'needsItem', 'needs', 'blockedBy', 'blockedText', 'addsHidden', 'clearsHidden', 'tally', 'failTally', 'time', 'rollBonus', 'next']);
  const list = (x) => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
  const QUALITIES = ['poor', 'satisfactory', 'good', 'excellent'];
  const placeIds = ids(data.places);
  const itemIds = ids(data.items);
  const prepIds = ids(data.prepActivities);
  const tierIds = ids(data.financeTiers);
  const tagIds = new Set(Object.keys(data.eventTags));
  const tallyIds = new Set(Object.keys(data.tallies));
  const types = eventsEngine.typesOf;

  for (const [kind, e] of all) {
    for (const field of ['name', 'sender', 'lead']) if (!e[field]) p.push(`${e.id}: no ${field}`);
    p.push(...badKeys(e, EVENT_KEYS, e.id));
    if (prepIds.has(e.id)) p.push(`${e.id}: an event can't share its id with a city activity (the career log mixes them)`);
    // Every step of the event: its first message, and in a conversation (Version 1.7)
    // each `next` that a reply leads to. Each step is checked like an event of its own.
    const steps = [];
    const walk = (choices, depth) => {
      steps.push({ choices, depth });
      for (const c of choices) if (c.next) walk(c.next.choices ?? [], depth + 1);
    };
    walk(e.choices, 1);
    for (const st of steps) {
      // 2 to 4 replies, and at least 2 that anyone can see (not unlocked by a skill or an item).
      const plain = st.choices.filter((c) => !c.needsItem && !c.needsSkill).length;
      if (plain < 2 || st.choices.length > 4) p.push(`${e.id}${st.depth > 1 ? ` (step ${st.depth})` : ''}: needs 2 to 4 replies, 2 of them shown to everyone`);
    }
    if (steps.length > 1 && kind === 'activity') p.push(`${e.id}: a conversation can't happen inside an activity`);
    if (steps.some((st) => st.depth > 3)) p.push(`${e.id}: a conversation is at most 3 steps`);

    // Its types and tags.
    for (const x of types(e)) if (!data.eventTypes.includes(x)) p.push(`${e.id}: type "${x}" isn't one of ${data.eventTypes.join(', ')}`);
    if (kind === 'activity' && types(e).join() !== 'activity') p.push(`${e.id}: an event inside an activity has type 'activity' (only)`);
    if (kind !== 'activity' && types(e).includes('activity')) p.push(`${e.id}: only events inside activities have type 'activity'`);
    if (types(e).includes('recurring')) p.push(`${e.id}: recurring events go in RECURRING_EVENTS`);
    for (const tag of e.tags ?? []) if (!tagIds.has(tag)) p.push(`${e.id}: tag "${tag}" isn't in EVENT_TAGS`);

    // The `when` rule.
    const w = e.when ?? {};
    p.push(...badKeys(w, WHEN_KEYS, `${e.id} when`));
    p.push(...badKeys(w.needs, requireKeys, `${e.id} when.needs`));
    p.push(...badKeys(w.below, requireKeys, `${e.id} when.below`));
    p.push(...badKeys(w.weightPer, requireKeys, `${e.id} when.weightPer`));
    for (const y of w.years ?? []) if (!(y >= 1 && y <= data.college.years)) p.push(`${e.id} when: year ${y} is not 1 to ${data.college.years}`);
    for (const r of w.rounds ?? []) if (!(r >= 1 && r <= data.sharedLadder.length + 1)) p.push(`${e.id} when: round ${r} doesn't exist`);
    if (kind === 'career' && (w.years || w.didThisYear)) p.push(`${e.id}: a city event can't use college years`);
    if (kind !== 'career' && (w.rounds || w.didThisRound || w.places || w.employed !== undefined)) p.push(`${e.id}: a college event can't use rounds, places or employed`);
    for (const id of [...list(w.hasSkill), ...list(w.lacksSkill), ...list(w.lostSkill)]) if (!skillIds.has(id)) p.push(`${e.id} when: skill "${id}" doesn't exist`);
    for (const id of [...list(w.hasHidden), ...list(w.lacksHidden)]) if (!hiddenIds.has(id)) p.push(`${e.id} when: hidden condition "${id}" doesn't exist`);
    for (const id of [...list(w.hasItem), ...list(w.lacksItem)]) if (!itemIds.has(id)) p.push(`${e.id} when: item "${id}" doesn't exist`);
    for (const id of w.finance ?? []) if (!tierIds.has(id)) p.push(`${e.id} when: finance tier "${id}" doesn't exist`);
    for (const id of w.places ?? []) if (!placeIds.has(id)) p.push(`${e.id} when: place "${id}" doesn't exist`);
    for (const x of list(w.didThisYear)) {
      const real = x.startsWith('cat:') ? categoryIds.has(x.slice(4)) : activityIds.has(x);
      if (!real) p.push(`${e.id} when: didThisYear "${x}" isn't an activity or 'cat:<category>'`);
    }
    for (const x of list(w.didThisRound)) {
      const real = x.startsWith('cat:') ? categoryIds.has(x.slice(4)) : x.startsWith('place:') ? placeIds.has(x.slice(6)) : prepIds.has(x);
      if (!real) p.push(`${e.id} when: didThisRound "${x}" isn't a city activity, 'cat:<category>' or 'place:<place>'`);
    }
    if (w.category && !categoryIds.has(w.category)) p.push(`${e.id} when: category "${w.category}" doesn't exist`);
    for (const id of w.activities ?? []) if (!activityIds.has(id)) p.push(`${e.id} when: activity "${id}" doesn't exist`);
    if (w.weight !== undefined && !(w.weight > 0)) p.push(`${e.id} when: weight must be above 0`);
    // A rule that actually limits it (weights and places only change the odds).
    const gated = Object.keys(w).some((k) => !['weight', 'weightPer', 'places'].includes(k));
    if ((types(e).includes('consequence') || types(e).includes('emergency')) && !gated) p.push(`${e.id}: a consequence or emergency with no rule would always happen`);
    if (types(e).includes('opportunity') && !gated) p.push(`${e.id}: an opportunity needs a rule saying what earns it`);
    if (kind === 'activity' && !w.category && !w.activities) p.push(`${e.id}: an activity event should say which category or activities it belongs to`);
    if (kind !== 'activity' && (w.category || w.activities)) p.push(`${e.id}: only activity events can use category or activities`);

    // The replies, of every step.
    for (const c of steps.flatMap((st) => st.choices)) {
      const at = `${e.id} "${c.label}"`;
      if (c.next && (!c.next.lead || !Array.isArray(c.next.choices))) p.push(`${at}: next needs a lead and choices`);
      if (c.next && c.roll) p.push(`${at}: a reply that leads on can't have a roll (the roll comes at the end)`);
      p.push(...badKeys(c.next, new Set(['lead', 'choices']), `${at} next`));
      if (!c.label) p.push(`${e.id}: a reply has no label`);
      if (!c.effect) p.push(`${at}: no effect (use {} for none)`);
      p.push(...badKeys(c, CHOICE_KEYS, at));
      p.push(...badKeys(c.effect, effectKeys, at));
      p.push(...badKeys(c.needs, requireKeys, `${at} needs`));
      if (c.roll && !(c.roll.atLeast >= 2 && c.roll.atLeast <= 6 && c.roll.win && c.roll.lose)) p.push(`${at}: roll needs atLeast (2 to 6), win and lose`);
      for (const a of c.roll?.attrs ?? []) if (!data.attributes.some((x) => x.key === a)) p.push(`${at}: roll attribute "${a}" isn't an attribute`);
      if (c.project) {
        if (!projectIds.has(c.project.type)) p.push(`${at}: project type "${c.project.type}" isn't in PROJECTS`);
        if (!QUALITIES.includes(c.project.quality)) p.push(`${at}: project quality "${c.project.quality}" must be one of ${QUALITIES.join(', ')}`);
      }
      if (c.item && !itemIds.has(c.item)) p.push(`${at}: item "${c.item}" doesn't exist`);
      if (c.item && kind !== 'career') p.push(`${at}: only city events hand out items`);
      if (c.gradeBoost !== undefined && !(c.gradeBoost > 0)) p.push(`${at}: gradeBoost must be above 0`);
      for (const id of [...list(c.blockedBy), ...list(c.addsHidden), ...list(c.clearsHidden)]) if (!hiddenIds.has(id)) p.push(`${at}: "${id}" isn't a hidden condition`);
      for (const id of list(c.blockedBy)) if (hiddenIds.has(id) && !c.blockedText && !byId(data.hiddenConditions, id).blockedText) p.push(`${at}: blocked by ${id}, which has no blockedText (give the reply one)`);
      for (const k of [...Object.keys(c.tally ?? {}), ...Object.keys(c.failTally ?? {})]) if (!tallyIds.has(k)) p.push(`${at}: tally "${k}" isn't in TALLIES`);
      if (c.failTally && !c.roll) p.push(`${at}: failTally only means something with a roll`);
      if (kind !== 'activity' && (c.time !== undefined || c.rollBonus !== undefined)) p.push(`${at}: only a reply inside an activity can cost Time or change the roll`);
      if (c.time !== undefined && !(Number.isInteger(c.time) && c.time > 0)) p.push(`${at}: time must be a whole number above 0`);
      // Extra Time is only safe inside a class. Inside anything else it could eat the Time
      // held for this year's class (college.js eventChoiceStatus doesn't look at heldTime).
      if (c.time && !(w.category === 'classes' || w.activities?.every((id) => classIds.has(id)))) p.push(`${at}: a reply that costs Time is only allowed inside a class`);
      if (c.rollBonus !== undefined && !Number.isInteger(c.rollBonus)) p.push(`${at}: rollBonus must be a whole number`);
    }
    // A player with no money, no Time left and no special skill must still be able to answer.
    const alwaysOpen = (c) => !(c.effect?.money < 0) && !c.time && !c.needsSkill && !c.needsItem && !c.blockedBy && !c.needs;
    for (const st of steps) if (!st.choices.some(alwaysOpen)) p.push(`${e.id}${st.depth > 1 ? ` (step ${st.depth})` : ''}: every reply costs money or Time, or can be locked. One reply must always be open.`);
    if (!Array.isArray(e.facts)) p.push(`${e.id}: needs a facts list (Version 1.10; [] when no fact fits)`);
    useFacts(e.facts, `${kind} event: ${e.name}`, p);
  }

  // Every hidden condition shows somewhere in events: an event that only comes
  // because of it, a reply it blocks, or odds it changes on tagged events.
  const allEvents = all.map(([, e]) => e);
  for (const h of data.hiddenConditions) {
    const named = allEvents.some((e) => list(e.when?.hasHidden).includes(h.id) || e.choices.some((c) => list(c.blockedBy).includes(h.id)));
    const odds = Object.keys(h.odds ?? {}).some((tag) => allEvents.some((e) => e.tags?.includes(tag)));
    if (!named && !odds) p.push(`hidden ${h.id}: no event shows it (no event needs it, no reply is blocked by it, no tagged event it changes)`);
    for (const tag of Object.keys(h.odds ?? {})) if (!tagIds.has(tag)) p.push(`hidden ${h.id}: odds tag "${tag}" isn't in EVENT_TAGS`);
    for (const k of Object.keys(h.build ?? {})) if (!tallyIds.has(k)) p.push(`hidden ${h.id}: build "${k}" must be a tally (TALLIES)`);
    for (const k of Object.keys(h.clear ?? {})) if (!tallyIds.has(k) && !requireKeys.has(k)) p.push(`hidden ${h.id}: clear "${k}" isn't a tally or a value`);
    if (!h.computed && !h.build && !h.personality && !h.startsWith) p.push(`hidden ${h.id}: nothing ever gives it`);
    if (!h.computed && !h.clear) p.push(`hidden ${h.id}: it never clears`);
    for (const id of h.startsWith ?? []) if (!tierIds.has(id)) p.push(`hidden ${h.id}: startsWith "${id}" isn't a finance tier`);
  }
  for (const t of [...data.financeTiers, ...data.skills]) for (const tag of Object.keys(t.eventOdds ?? {})) if (!tagIds.has(tag)) p.push(`${t.id}: eventOdds tag "${tag}" isn't in EVENT_TAGS`);
  for (const r of data.recurringEvents) if (!r.sender || !r.lines || !eventsEngine.typesOf(r).includes('recurring')) p.push(`recurring ${r.id}: needs a sender, lines and type 'recurring'`);

  // Enough end-of-year events for a whole run. Each happens once, and the random
  // ones that can turn up in any year have to fill the usual number every year.
  const anyYear = data.collegeEvents.filter((e) => types(e).join() === 'random' && !Object.keys(e.when ?? {}).some((k) => !['weight', 'weightPer'].includes(k)));
  const wanted = data.college.eventsPerYear * data.college.years;
  if (anyYear.length < wanted) p.push(`only ${anyYear.length} college events can happen in any year; ${wanted} are needed (${data.college.eventsPerYear} a year for ${data.college.years} years)`);
  const cityRounds = data.sharedLadder.length + 1 - data.prep.eventsFromRound + 1;
  if (data.careerEvents.length < cityRounds) p.push(`fewer career events (${data.careerEvents.length}) than rounds that have one (${cityRounds})`);
  check(`Events: ${data.collegeEvents.length} college + ${data.activityEvents.length} inside activities + ${data.careerEvents.length} career + ${data.recurringEvents.length} recurring; types, tags, rules and replies point at real things`, p);
  warn(
    'Categories with no event inside their activities yet',
    data.categories.filter((cat) => !data.activityEvents.some((e) => e.when?.category === cat.id || e.when?.activities?.some((id) => byId(data.activities, id).cat === cat.id))).map((cat) => cat.name),
  );
  warn(
    'Events with no fact (none of the 47 fits them; the design: no fact rather than an unrelated one)',
    all.filter(([, e]) => !e.facts?.length).map(([, e]) => e.name),
  );
}

// ---------------------------------------------------------------- endings
{
  const p = [];
  for (const id of bossIds) {
    if (!data.defeatEndings.some((d) => d.boss === id)) p.push(`no defeat ending for ${id}`);
  }
  // Version 1.8: by the final Score. One starts at 0, and no two start at the same Score.
  const mins = data.finalEndings.map((e) => e.minScore);
  if (!mins.includes(0)) p.push('one final ending must start at a Score of 0');
  if (new Set(mins).size !== mins.length) p.push('two final endings start at the same Score');
  if (mins.some((m) => !(m >= 0 && m <= data.score.max))) p.push('a final ending starts outside 0 to 999,999');
  for (const e of data.finalEndings) {
    for (const i of interestIds) if (!e.text[i]) p.push(`final ending ${e.id}: no text for ${i}`);
  }
  useFacts(data.endingFacts, 'ending screen', p);
  for (const e of Object.values(data.collegeEndings)) useFacts(e.facts, `college ending: ${e.title}`, p);
  for (const e of Object.values(data.careerEndings)) useFacts(e.facts, `career ending: ${e.title}`, p);
  for (const i of interestIds) {
    if (!data.winFacts[i]?.length) p.push(`no win facts for ${i}`);
    useFacts(data.winFacts[i], `win ending (${i})`, p);
  }
  check('Endings: a defeat per boss, final endings cover every Score', p);
}

// ---------------------------------------------------------------- facts
{
  const p = [];
  const topicIds = new Set(data.factTopics.map((x) => x.id));
  for (const f of data.facts) {
    if (!sourceIds.has(f.source)) p.push(`${f.id}: source "${f.source}" doesn't exist`);
    if (!f.text) p.push(`${f.id}: no text`);
    if (!(f.type in data.factTypes)) p.push(`${f.id}: type "${f.type}" isn't in FACT_TYPES`);
    if (!topicIds.has(f.topic)) p.push(`${f.id}: topic "${f.topic}" isn't in TOPICS`);
    if (!f.title || !f.where) p.push(`${f.id}: needs a title and a where`);
    // Version 1.10: the design's accuracy rules, the ones a program can check.
    const quoted = /"[^"]+"/.test(f.text);
    if (f.type === 'quote' && !quoted) p.push(`${f.id}: a direct quote needs its words in quotation marks`);
    if (f.type !== 'quote' && quoted) p.push(`${f.id}: quotation marks, but not typed as a direct quote (a summary must not read as a quote)`);
    if (f.source === 'ryan' && quoted) p.push(`${f.id}: the report has summaries of Ryan's answers, not his words: no quotes`);
    if (f.source === 'gray' && !/surveyed students who experienced barriers to internships/.test(f.text)) p.push(`${f.id}: an internship statistic must say it is about surveyed students who experienced barriers`);
    if (f.source === 'bls' && /\$\d/.test(f.text) && !/May 2025/.test(f.text)) p.push(`${f.id}: a salary must keep its date (May 2025)`);
    if (f.source === 'bls' && /growth/.test(f.text) && !/2025 to 2035/.test(f.text)) p.push(`${f.id}: a projection must keep its period (2025 to 2035)`);
    if (/full dive/i.test(f.text) && !/hypothetical/.test(f.text)) p.push(`${f.id}: full dive VR must be called hypothetical`);
    if (f.text.length > 260) p.push(`${f.id}: ${f.text.length} characters; 260 at most, so it fits the watch`);
  }
  for (const src of data.sources) {
    if (!src.cite || !src.paper) p.push(`source ${src.id}: needs a cite and a paper`);
    if (!data.facts.some((f) => f.source === src.id)) p.push(`source ${src.id}: no fact uses it`);
  }
  check(`Facts: ${data.facts.length} facts, each with a source, a type and a topic, and the design's accuracy rules`, p);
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
      if (s.college.timeLeft !== data.college.timePerYear) p.push(`${interest.id}/${tier.id}: time ${s.college.timeLeft}`);
      if (s.college.year !== 1 || s.college.classes.length || s.college.failed !== null || s.projects.length) p.push(`${interest.id}/${tier.id}: college should start in year 1 with no classes, no projects and nothing failed`);
      if (college.gpaOrNull(s) !== null || college.gpa(s) !== 0) p.push(`${interest.id}/${tier.id}: no GPA before the first class`);
      // Version 1.9: Poor and Working Class start with Financial Aid.
      const expectSkills = { onePercent: 'programming,financialFreedom', poor: 'programming,financialAid', workingClass: 'programming,financialAid' }[tier.id] ?? 'programming';
      if (s.skills.join(',') !== expectSkills) p.push(`${interest.id}/${tier.id}: starts with skills ${s.skills.join(',')}`);
      if (s.career.ladder.length !== 5) p.push(`${interest.id}: ladder should have 5 bosses`);
      if (s.career.ladder.at(-1) !== interest.finalBoss) p.push(`${interest.id}: wrong final boss`);
    }
  }
  const games = createState({ interest: 'games' });
  const software = createState({ interest: 'software' });
  // Without a personality: Knowledge 1, the rest 0; the interest adds 1.
  if (games.stats.creativity !== 1 || games.stats.knowledge !== 1) p.push('Games (no personality) should start Knowledge 1, Creativity 1');
  if (software.stats.creativity !== 0 || software.stats.knowledge !== 2) p.push('Software (no personality) should start Knowledge 2, Creativity 0');
  for (const r of [games, software]) {
    for (const a of data.attributes) if (!(a.key in r.stats)) p.push(`a new run has no ${a.label}`);
    for (const c of data.counters) if (r.counters[c.key] !== (data.startingCounters[c.key] ?? 0)) p.push(`a new run should start with ${c.label} ${data.startingCounters[c.key] ?? 0}`);
    if ('grades' in r.counters) p.push('the old Coursework counter (grades) is back: the GPA replaced it');
    if (!Array.isArray(r.score) || r.score.length) p.push('a new run should start with an empty score ledger');
  }
  // A personality (Version 1.4): its attributes on top of the interest, its
  // skills from the start, its hidden condition, and nothing else.
  for (const t of data.personalityTypes) {
    const run = createState({ type: t.code, interest: 'software' });
    if (personalityType(run) !== t) p.push(`picking ${t.code} didn't give the ${t.title}`);
    for (const a of data.attributes) {
      const want = (t.attributes[a.key] ?? 0) + (a.key === 'knowledge' ? 2 : 0); // base 1 + Software 1
      if (run.stats[a.key] !== want) p.push(`${t.code}: ${a.label} starts at ${run.stats[a.key]}, expected ${want}`);
    }
    for (const id of t.skills) if (!run.skills.includes(id)) p.push(`${t.code}: doesn't start with ${id}`);
    const extra = run.skills.filter((id) => id !== 'programming' && !t.skills.includes(id));
    if (extra.length) p.push(`${t.code}: starts with skills it shouldn't: ${extra.join(', ')}`);
    if (JSON.stringify(run.hidden.map((h) => [h.id, h.stacks])) !== JSON.stringify([[t.hidden, 1]])) p.push(`${t.code}: hidden conditions at the start are ${JSON.stringify(run.hidden)}`);
    if (run.score.length) p.push(`${t.code}: starting skills shouldn't score`);
  }
  if (createState().character.type !== null) p.push('a run without a chosen type should have no personality');
  // A personality condition clears for good when its rule is met (Social Isolation: two friends),
  // and while it lasts it blocks the skill it names (Borrow Money).
  {
    const s = createState({ type: 'INTJ' });
    s.phase = 'college';
    s.stats.charisma = 3;
    s.counters.friends = 1;
    skills.syncSkills(s);
    if (s.skills.includes('borrowMoney')) p.push('Social Isolation should block Borrow Money');
    s.counters.friends = 2;
    skills.syncSkills(s);
    if (s.hidden.some((h) => h.id === 'socialIsolation')) p.push('Social Isolation should clear at two friends');
    if (!s.hiddenCleared.includes('socialIsolation')) p.push('a cleared condition should be remembered');
    if (!s.skills.includes('borrowMoney')) p.push('Borrow Money should be earned once Social Isolation clears');
    s.counters.friends = 0;
    skills.syncSkills(s);
    if (s.hidden.some((h) => h.id === 'socialIsolation')) p.push('a cleared condition should not come back');
  }
  check('State: a new run is right for every interest and finance tier', p);
}

// ---------------------------------------------------------------- college rules
// Plays college in Node with "loaded dice" (src/engine/college.js), one group of
// rules at a time. Numbers in the comments are worked out by hand from
// data/college.js: if you change the data, a check here may need its number changed.
{
  // A student at the start of year 1. Middle Class and INTJ unless told otherwise.
  const start = (choices) => {
    const s = createState(choices);
    s.phase = 'college';
    college.startYear(s);
    return s;
  };
  const act = (id) => byId(data.activities, id);
  const status = (s, id) => college.activityStatus(s, act(id));
  const type = (code) => ({ type: code });
  // The end of a year without bills or events, for checks that are about something else.
  const nextYear = (s) => college.finishYear(s);
  // A class record written by hand.
  const took = (id, grade, year = 1) => ({ id, grade, year, passed: grade >= data.grades.pass });
  // A student at the end of Senior year with this GPA.
  const seniorWith = (gpaWanted, choices) => {
    const s = start(choices);
    s.college.year = data.college.years;
    s.college.classes = classRecords(gpaWanted, 4);
    return s;
  };

  // One group of checks. `expect` compares two values; `p` is the list of problems.
  // If the rules throw an error halfway, that is a problem too (and the other groups still run).
  const group = (label, body) => {
    const p = [];
    const expect = (what, got, want) => {
      if (got !== want) p.push(`${what}: got ${got}, expected ${want}`);
    };
    try {
      body(expect, p);
    } catch (e) {
      p.push(`stopped with an error: ${e.message}`);
    }
    check(label, p);
  };
  const throws = (fn) => {
    try { fn(); } catch { return true; }
    return false;
  };

  // ------------------------------------------------ dice, results and grades
  group('College rules: dice, the five results, roll bonuses, grades and the GPA', (expect) => {
    expect('Loaded dice: a 6 on a d8', college.rollDie(loaded(8, 6), 8), 6);
    expect('Loaded dice: a 20 on a d20', college.rollDie(loaded(20, 20), 20), 20);
    expect('Loaded dice: a 1 on a d6', college.rollDie(loaded(6, 1), 6), 1);
    expect('The dice: d6, d8, d12, d20', ['easy', 'moderate', 'hard', 'veryHard'].map((d) => data.difficulty[d].sides).join(','), '6,8,12,20');

    // The design document's example: a d12, a roll of 7, a bonus of 2. 9 / 12 x 4 = 3.0.
    expect('Grade for 7 + 2 on a d12', college.gradeFor(9, 12), 3);
    expect('A grade never goes above 4', college.gradeFor(15, 12), 4);
    expect('...or below 0', college.gradeFor(0, 6), 0);
    expect('Grades round to the nearest half', college.gradeFor(4, 6), 2.5); // 2.67
    expect('Letters', [4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5].map(college.gradeLetter).join(' '), 'A A- B C+ C D+ D F');

    // The five results on a d8, with a Career Fair (Charisma 0 and no skills, so
    // the roll is the die alone). Its gain is Charisma +1.
    for (const [roll, want, charisma] of [[1, 'failure', 0], [2, 'poor', 1], [3, 'poor', 1], [4, 'satisfactory', 1], [5, 'satisfactory', 1], [6, 'good', 1], [7, 'good', 1], [8, 'excellent', 2]]) {
      const s = start();
      const done = college.doActivity(s, 'careerFair', loaded(8, roll));
      expect(`A ${roll} on a d8`, done.outcome.id, want);
      expect(`Charisma from a ${want} Career Fair`, s.stats.charisma, charisma);
    }

    // What each result gives. Failure: nothing. Poor: half, the first gain at least 1.
    // Excellent: +1 on the first gain. Counters (Clubs) stay whole unless it failed.
    const gain = (id, outcome) => JSON.stringify(college.gainFor(act(id), outcome));
    expect('Discrete Mathematics (Knowledge 2), Failure', gain('discreteMath', 'failure'), '{}');
    expect('...Poor', gain('discreteMath', 'poor'), '{"knowledge":1}');
    expect('...Satisfactory', gain('discreteMath', 'satisfactory'), '{"knowledge":2}');
    expect('...Good', gain('discreteMath', 'good'), '{"knowledge":2}');
    expect('...Excellent', gain('discreteMath', 'excellent'), '{"knowledge":3}');
    expect('Algorithms (Knowledge 1, Discipline 1), Poor', gain('algorithms', 'poor'), '{"knowledge":1}');
    expect('...Excellent', gain('algorithms', 'excellent'), '{"knowledge":2,"discipline":1}');
    expect('A club, Poor: the club still counts', gain('softwareClub', 'poor'), '{"experience":1,"clubs":1}');
    expect('A club, Failure', gain('softwareClub', 'failure'), '{}');
    expect('Something that is not rolled gives everything', gain('sleep', null), '{"maxEnergy":3}');

    // The roll bonus: half the average attribute (rounded down), +1 per listed skill you have.
    // Algorithms uses Knowledge and Discipline, and lists Programming and Fundamentals.
    let s = start();
    s.stats.knowledge = 5;
    s.stats.discipline = 2; // average 3.5, half is 1.75 -> 1
    expect('Bonus: attributes 1 + Programming 1', college.rollBonus(s, act('algorithms')).total, 2);
    s.skills.push('fundamentals');
    expect('Bonus: + Fundamentals', college.rollBonus(s, act('algorithms')).total, 3);
    s.stats.knowledge = 3;
    s.stats.discipline = 0; // average 1.5, half is 0.75 -> 0
    expect('Bonus: a low average adds nothing', college.rollBonus(s, act('algorithms')).total, 2);
    expect('Bonus: nothing for something not rolled', status(s, 'sleep').bonus.total, 0);

    // Roll twice, keep the better (personality skills, data/skills.js effect.college.twice).
    let done = college.doActivity(start(type('ISTJ')), 'introProgramming', loaded(6, 2, 5));
    expect('Attention to Detail (ISTJ) rolls two dice in an easy class', done.dice.join(','), '2,5');
    expect('...and keeps the better', done.kept, 5);
    done = college.doActivity(start(type('INTJ')), 'introProgramming', loaded(6, 2, 5));
    expect('Analytical Mind (INTJ) rolls one die in an easy class', done.dice.join(','), '2');
    expect('...two in a hard class', college.doActivity(start(type('INTJ')), 'discreteMath', loaded(12, 3, 9)).kept, 9);
    expect('Leadership (ENTJ) rolls two dice in a club', college.doActivity(start(type('ENTJ')), 'softwareClub', loaded(6, 1, 4)).dice.length, 2);
    expect('INTJ rolls one die in a club', college.doActivity(start(type('INTJ')), 'softwareClub', loaded(6, 1, 4)).dice.length, 1);
    expect('Curiosity (INTP) rolls two dice on a project', college.doActivity(start(type('INTP')), 'personalWebsite', loaded(6, 1, 4)).dice.length, 2);
    expect('Emotional Intelligence (ENFP) rolls two dice at a party', college.doActivity(start(type('ENFP')), 'party', loaded(6, 1, 4)).dice.length, 2);
    expect('The skill that rolls twice is named', college.activityStatus(start(type('ENFP')), act('party')).twiceSkill.name, 'Emotional Intelligence');
    // Quick Learner (ENTP): +1 the first time, not the second. Hang Out isn't rolled; a Party is.
    s = start(type('ENTP'));
    expect('Quick Learner: +1 the first time', college.rollBonus(s, act('campusEvent')).parts.some((x) => x.skill === 'quickLearner'), true);
    college.doActivity(s, 'campusEvent', loaded(6, 3));
    s.college.year = 2; s.college.usedThisYear = [];
    expect('...not the second time', college.rollBonus(s, act('campusEvent')).parts.some((x) => x.skill === 'quickLearner'), false);
    // Focus (INFJ): a class costs 2 less Energy. Stress Management (ESFP): Rest gives 4 more.
    expect('Focus: Introduction to Programming costs 2 Energy, not 4', college.activityStatus(start(type('INFJ')), act('introProgramming')).energy, -2);
    expect('Stress Management (ESFP): Sleep gives 22, not 18', college.activityStatus(start(type('ESFP')), act('sleep')).energy, 22);
    expect('Without it: Sleep gives 18', college.activityStatus(start(type('INTJ')), act('sleep')).energy, 18);
    // Negotiation (ESTJ): a job pays $100 more.
    expect('Negotiation: the Library Assistant pays 3, not 2', college.activityStatus(start(type('ESTJ')), act('libraryAssistant')).money, 3);
    s = start(type('ESTJ'));
    college.doActivity(s, 'libraryAssistant');
    expect('...and you get it', s.stats.money, 3 + 3);
    expect('Nobody rolls for sleep', college.doActivity(start(type('ENFP')), 'sleep').dice.length, 0);

    // A class: the grade is recorded, and the GPA is the average, failed classes included.
    // Introduction to Programming: d6, Knowledge 1 adds 0, Programming adds 1.
    // A roll of 3 is 4 / 6 x 4 = 2.67 -> 2.5 (a C+).
    s = start();
    done = college.doActivity(s, 'introProgramming', loaded(6, 3));
    expect('The bonus used in the roll', `${done.bonus},${done.final}`, '1,4');
    expect('The grade', done.grade, 2.5);
    expect('A 2.5 counts as Satisfactory', done.outcome.id, 'satisfactory');
    expect('The class record', JSON.stringify(s.college.classes), '[{"id":"introProgramming","grade":2.5,"year":1,"passed":true}]');
    expect('Knowledge +1', s.stats.knowledge, 2);
    expect('GPA after one class', college.gpa(s), 2.5);
    expect('The Score has the passed class and the attribute', `${s.score.some((l) => l.id === 'classPassed')},${s.score.some((l) => l.id === 'attributeUp')}`, 'true,true');
    // Tools, Teamwork and Time: d6, no bonus. A roll of 1 is 0.67 -> 0.5: failed.
    done = college.doActivity(s, 'toolsTeamwork', loaded(6, 1));
    expect('A failed class: the grade', done.grade, 0.5);
    expect('...is recorded as not passed', s.college.classes[1].passed, false);
    expect('...gives nothing', s.stats.discipline, 0);
    expect('...and counts in the GPA', college.gpa(s), 1.5);
    expect('Classes passed', college.valueOf(s, 'classesPassed'), 1);
    expect('The score ledger has the failed class', s.score.some((l) => l.id === 'classFailed'), true);
    expect('A failed class is closed for the rest of the year', status(s, 'toolsTeamwork').kind, 'done');
    expect('A passed class is closed for good', status(s, 'introProgramming').kind, 'passed');
    nextYear(s);
    expect('Under 2.0 when the year ends: Academic Probation', s.college.probation, true);
    expect('...and college goes on', `${s.phase},${s.college.year}`, 'college,2');
    expect('Next year the failed class can be retaken', status(s, 'toolsTeamwork').ok, true);
    expect('...and the passed one cannot', status(s, 'introProgramming').kind, 'passed');
    done = college.doActivity(s, 'toolsTeamwork', loaded(6, 6));
    expect('Retaken with a 6: an A (one failed class is not yet Academic Neglect)', done.grade, 4);
    expect('An Excellent class gives +1 extra', s.stats.discipline, 2);
    expect('Both tries stay on the record', s.college.classes.length, 3);
    expect('GPA: (2.5 + 0.5 + 4) / 3', college.gpa(s).toFixed(2), '2.33');
    expect('The score ledger has the excellent class', s.score.some((l) => l.id === 'classExcellent'), true);
    nextYear(s);
    expect('Back over 2.0: probation is lifted', s.college.probation, false);
    // A higher attribute shows up in the grade: Knowledge 6 adds 2 (a third of it).
    // With Programming's +1: 2 + 3 = 5 on a d6 -> 3.33 -> 3.5.
    s = start();
    s.stats.knowledge = 6;
    expect('Knowledge 6, a roll of 2', college.doActivity(s, 'introProgramming', loaded(6, 2)).grade, 3.5);
  });

  // ------------------------------------------------ Time, the required class, requirements, Energy
  group('College rules: 8 Time a year, one class required (Time is held for the shortest one), internship years, prerequisites, Energy and rest', (expect) => {
    for (const tier of data.financeTiers) expect(`${tier.name}: Time in year 1`, start({ finance: tier.id }).college.timeLeft, 8);
    expect('A class takes Time by how hard it is: easy, moderate, hard, very hard', ['introProgramming', 'publicSpeaking', 'discreteMath', 'seniorCapstone'].map((id) => act(id).time).join(','), '2,2,3,4');

    // At least one class a year. Until you take one, the Time the shortest class
    // you could still take needs is held back. A new student can take easy and
    // moderate classes (2 Time), so 2 are held.
    let s = start();
    expect('Time held for a class in year 1', college.heldTime(s), 2);
    s.college.timeLeft = 3;
    expect('A 2-Time project that would leave 1 Time is refused', status(s, 'personalWebsite').kind, 'class');
    expect('...and it says how much to keep', status(s, 'personalWebsite').why, "Keep 2 Time for this year's class");
    expect('A 1-Time activity that leaves 2 is fine', status(s, 'hangOut').ok, true);
    expect('A class may use the held Time', status(s, 'introProgramming').ok, true);
    expect('The year cannot end without a class', college.endYearStatus(s).ok, false);
    expect('Doing a refused activity is an error', throws(() => college.doActivity(s, 'personalWebsite')), true);
    college.doActivity(s, 'introProgramming', loaded(6, 3));
    expect('After a class nothing is held', college.heldTime(s), 0);
    expect('...and the year can end', college.endYearStatus(s).ok, true);
    expect('1 Time left: a 2-Time project needs more Time', status(s, 'personalWebsite').kind, 'time');
    college.doActivity(s, 'hangOut');
    expect('Time never goes below 0', s.college.timeLeft, 0);
    expect('Each activity once a year', status(s, 'hangOut').kind, 'done');
    nextYear(s);
    expect('A new year: 8 Time again', s.college.timeLeft, 8);
    expect('...and the activity is open again', status(s, 'hangOut').ok, true);
    // A failed class still counts as this year's class.
    s = start();
    college.doActivity(s, 'toolsTeamwork', loaded(6, 1)); // 1 on a d6, no bonus: an F
    expect('A failed class is still this year\'s class', `${s.college.classes[0].passed},${college.heldTime(s)},${college.endYearStatus(s).ok}`, 'false,0,true');

    // Only hard classes left to take (3 Time each): the hold is 3.
    // passedAll(test): a student who has passed every class the test picks.
    const allClasses = data.activities.filter((a) => a.cat === 'classes');
    const passedAll = (test) => {
      const x = start();
      x.college.classes = allClasses.filter(test).map((a) => took(a.id, 3));
      return x;
    };
    s = passedAll((a) => a.time === 2); // every easy and moderate class
    expect('Every 2-Time class passed: 3 Time are held', college.heldTime(s), 3);
    s.college.timeLeft = 4;
    expect('A 2-Time project that would leave 2 is refused', status(s, 'personalWebsite').kind, 'class');
    expect('...and it says to keep 3', status(s, 'personalWebsite').why, "Keep 3 Time for this year's class");
    expect('A 1-Time activity that leaves 3 is fine', status(s, 'hangOut').ok, true);
    expect('A hard class may use the held Time', status(s, 'discreteMath').ok, true);
    college.doActivity(s, 'hangOut');
    expect('With exactly 3 left, only the class fits', `${status(s, 'sleep').kind},${status(s, 'discreteMath').ok}`, 'class,true');
    college.doActivity(s, 'discreteMath', loaded(12, 6));
    expect('The hard class took 3 Time, and nothing is held any more', `${s.college.timeLeft},${college.heldTime(s)}`, '0,0');
    // Only very hard classes left (4 Time): Machine Learning in year 3, and the Capstone too in year 4.
    s = passedAll((a) => a.difficulty !== 'veryHard');
    s.college.year = 3;
    expect('Only Machine Learning left: 4 Time are held', college.heldTime(s), 4);
    s.college.timeLeft = 5;
    expect('...so a 2-Time project is refused with 5 left', status(s, 'personalWebsite').kind, 'class');
    // Nothing left to take: nothing is held, and the year can end without a class.
    s = passedAll(() => true);
    expect('Every class passed: nothing held', `${college.heldTime(s)},${college.endYearStatus(s).ok}`, '0,true');
    // The Capstone is the only class left, but it is not open before year 4: no class can be asked for.
    s = passedAll((a) => a.id !== 'seniorCapstone');
    expect('Only the Capstone left, in year 1: nothing held', college.heldTime(s), 0);
    s.college.year = 4;
    expect('...and in year 4: its 4 Time are held', college.heldTime(s), 4);
    // Whatever is held, the hold never asks for more Time than a fresh year has.
    expect('The longest class fits in a year', Math.max(...allClasses.map((a) => a.time)) <= data.college.timePerYear, true);

    // Internships: Junior and Senior year only.
    s = start();
    expect('Internship in year 1', status(s, 'itSupportIntern').kind, 'year');
    s.college.year = 2;
    expect('Internship in year 2', status(s, 'itSupportIntern').kind, 'year');
    s.college.year = 3;
    expect('Internship in year 3', status(s, 'itSupportIntern').ok, true);
    expect('QA Intern needs Knowledge 3', status(s, 'qaIntern').kind, 'needs');
    s.stats.knowledge = 3;
    expect('...and opens with it', status(s, 'qaIntern').ok, true);
    // A requirement on the GPA: Software Engineering Intern needs Knowledge 6, GPA 3.0, Projects 4.
    s.stats.knowledge = 6;
    s.counters.projects = 4;
    s.college.classes = classRecords(2.9, 2);
    expect('Software Intern with GPA 2.9', status(s, 'softwareIntern').kind, 'needs');
    s.college.classes = classRecords(3, 2);
    expect('Software Intern with GPA 3.0', status(s, 'softwareIntern').ok, true);
    s.college.year = 4;
    expect('Internship in year 4', status(s, 'softwareIntern').ok, true);
    const intern = college.doActivity(s, 'softwareIntern', loaded(12, 6));
    expect('An internship counts', s.counters.internships, 1);
    expect('...earns Real Experience', skills.hasSkill(s, 'realExperience'), true);
    expect('...and a paid one pays', intern.effect.money, act('softwareIntern').money);

    // Prerequisites: classes that come after another class.
    s = start();
    expect('Intermediate Programming before the introduction', status(s, 'intermediateProgramming').kind, 'needs');
    s.college.classes = [took('introProgramming', 0.5)];
    expect('...a failed introduction does not count', status(s, 'intermediateProgramming').kind, 'needs');
    s.college.classes = [took('introProgramming', 0.5), took('introProgramming', 2, 2)];
    expect('...a passed one does', status(s, 'intermediateProgramming').ok, true);
    expect('Senior Capstone is for year 4', status(s, 'seniorCapstone').kind, 'year');

    // A project that needs another project first.
    s = start();
    s.stats.knowledge = 5;
    expect('Multiplayer Game without a Small Video Game', status(s, 'multiplayerGame').kind, 'needs');
    s.projects.push({ type: 'smallGame', quality: 'poor', year: 1, points: 1, users: 0 });
    expect('...and with one', status(s, 'multiplayerGame').ok, true);
    s.stats.money = 0;
    expect('It costs money you do not have', status(s, 'multiplayerGame').kind, 'money');

    // Energy: activities cost it.
    s = start();
    college.doActivity(s, 'introProgramming', loaded(6, 3));
    expect('A class costs Energy', s.stats.energy, 60 + act('introProgramming').energy);
    expect('Enough Energy: not tired', status(s, 'toolsTeamwork').tired, false);
    // Low on Energy (but not out): you can still do it, tired.
    s.stats.energy = 1;
    expect('1 Energy: a project is allowed', status(s, 'personalWebsite').ok, true);
    expect('...but you are tired', status(s, 'personalWebsite').tired, true);
    // Out of Energy: rest before anything demanding. A class can always be attended.
    s.stats.energy = 0;
    expect('0 Energy: a project is refused', status(s, 'personalWebsite').kind, 'rest');
    expect('0 Energy: a job is refused', status(s, 'libraryAssistant').kind, 'rest');
    expect('0 Energy: a class is allowed', status(s, 'toolsTeamwork').ok, true);
    expect('0 Energy: Sleep is allowed', status(s, 'sleep').ok, true);
    expect('0 Energy: seeing friends is allowed (it gives Energy)', status(s, 'hangOut').ok, true);
    // A tired roll gets -2. Tools, Teamwork and Time has no bonus: 3 - 2 = 1 -> a 0.5.
    const tired = college.doActivity(s, 'toolsTeamwork', loaded(6, 3));
    expect('A tired class: marked tired', tired.tired, true);
    expect('...the roll gets -2', tired.bonus, -2);
    expect('...and the grade suffers', tired.grade, 0.5);
    expect('...the log says why', tired.bonusParts.some((part) => part.amount === data.college.tiredRoll), true);
    expect('Energy never goes below 0', s.stats.energy, 0);

    // Rest gives Energy back, never above Max Energy. Sleep: Energy +18, Max Energy +4.
    s = start();
    s.stats.energy = 10;
    college.doActivity(s, 'sleep');
    expect('Sleep from 10 Energy: Max Energy', s.stats.maxEnergy, 63);
    expect('Sleep from 10 Energy: Energy', s.stats.energy, 31); // 10 + 3 (the new room) + 18
    for (const rest of data.activities.filter((a) => a.cat === 'rest')) {
      s = start();
      s.stats.energy = 55;
      s.stats.money = 5;
      college.doActivity(s, rest.id);
      expect(`${rest.name} from 55 Energy: more Energy`, s.stats.energy > 55, true);
      expect(`${rest.name}: never above Max Energy`, s.stats.energy <= s.stats.maxEnergy, true);
      expect(`${rest.name}: Max Energy grows`, s.stats.maxEnergy, 60 + rest.gain.maxEnergy);
    }
    // The summer gives some back too, at the start of years 2 to 4.
    s = start();
    s.stats.energy = 10;
    const news = nextYear(s).news;
    expect('Summer: Energy back', s.stats.energy, 10 + data.college.summerEnergy);
    expect('...and the news says so', news.some((n) => n.kind === 'summer'), true);
    s.stats.energy = 55;
    nextYear(s);
    expect('Summer never fills past Max Energy', s.stats.energy, 60);

    // Money from family arrives at the start of years 2 to 4 (not in year 1, and only once).
    for (const tier of data.financeTiers) {
      s = start({ finance: tier.id });
      expect(`${tier.name}: money in year 1`, s.stats.money, tier.startMoney);
      nextYear(s);
      expect(`${tier.name}: money in year 2`, s.stats.money, tier.startMoney + tier.moneyPerYear);
      college.startYear(s);
      expect(`${tier.name}: starting the same year twice changes nothing`, s.stats.money, tier.startMoney + tier.moneyPerYear);
    }
  });

  // ------------------------------------------------ bills, graduation, failing college
  group('College rules: bills and family help, graduating, and the two ways college can fail', (expect) => {
    // Every tier pays its own bill at the end of the year, once.
    for (const tier of data.financeTiers) {
      const s = start({ finance: tier.id });
      s.stats.money = 20;
      const bill = tier.bill;
      expect(`${tier.name}: the bill`, college.billStatus(s).bill, bill);
      const out = college.payBills(s);
      expect(`${tier.name}: paid`, `${out.paid},${s.stats.money}`, `true,${20 - bill}`);
      college.payBills(s);
      expect(`${tier.name}: not charged twice`, s.stats.money, 20 - bill);
      expect(`${tier.name}: the log has the bill`, s.college.log.filter((e) => e.kind === 'bill').length, 1);
    }

    // Middle Class, short on money: family covers it (the $300 missing plus $200 more), twice. (Version 1.11: the bill is $300.)
    let s = start();
    s.stats.money = 0;
    expect('Middle Class and broke: family can still help', `${college.billStatus(s).short},${college.billStatus(s).endsRun}`, '3,false');
    let out = college.payBills(s);
    expect('Family help, first time', `${out.paid},${out.helped},${s.stats.money}`, 'true,5,2');
    expect('...college goes on', `${s.phase},${s.college.failed}`, 'college,null');
    nextYear(s);
    s.stats.money = 0;
    out = college.payBills(s);
    expect('Family help, second time', `${out.paid},${s.familyHelpUsed}`, 'true,2');
    nextYear(s);
    s.stats.money = 0;
    expect('The third time nobody can help', college.billStatus(s).endsRun, true);
    out = college.payBills(s);
    expect('...the bill is not paid', out.paid, false);
    expect('...and college is over', `${s.college.failed},${s.phase}`, 'money,ending');
    expect('...with a line in the score ledger', s.score.some((l) => l.id === 'failedCollege'), true);

    // Poor: no family help at all.
    s = start({ finance: 'poor' });
    s.stats.money = 6; // the bill is 7 (Version 1.11)
    expect('Poor and $100 short: this would end the run', college.billStatus(s).endsRun, true);
    college.payBills(s);
    expect('Poor, short on money: failed college', `${s.college.failed},${s.phase}`, 'money,ending');
    s = start({ finance: 'poor' });
    s.stats.money = 7;
    college.payBills(s);
    expect('Poor with exactly enough: paid', `${s.college.failed},${s.phase},${s.stats.money}`, 'null,college,0');
    // Resourcefulness (Version 1.9): once a year, a bill you can't pay in full costs $100 less.
    s = start({ finance: 'poor' });
    s.skills.push('resourcefulness');
    s.stats.money = 6;
    expect('Resourcefulness: the bill is $100 less when short', college.billStatus(s).bill, 6);
    college.payBills(s);
    expect('...so $600 pays it', `${s.college.failed},${s.stats.money}`, 'null,0');
    // The 1% never run out.
    s = start({ finance: 'onePercent' });
    for (let year = 1; year <= 4; year++) {
      s.stats.money = 0;
      college.payBills(s);
      if (year < 4) nextYear(s);
    }
    expect('The 1% can always pay', `${s.college.failed},${s.phase}`, 'null,college');

    // After Senior year: the GPA decides.
    const finish = (gpaWanted) => {
      const x = seniorWith(gpaWanted);
      const result = college.finishYear(x);
      return { x, result, lines: x.score.map((l) => l.id) };
    };
    let f = finish(1.9);
    expect('GPA 1.9: failed college', `${f.x.college.failed},${f.x.phase},${f.result.graduated},${f.result.failed}`, 'gpa,ending,false,gpa');
    expect('GPA 1.9: score ledger', `${f.lines.includes('failedCollege')},${f.lines.includes('graduated')}`, 'true,false');
    f = finish(2);
    expect('GPA 2.0: graduates', `${f.x.college.failed},${f.x.phase},${f.result.graduated}`, 'null,graduation,true');
    expect('GPA 2.0: Poor Academic Record (hidden)', skills.hasHidden(f.x, 'poorAcademicRecord'), true);
    expect('GPA 2.0: score ledger', `${f.lines.includes('graduated')},${f.lines.includes('graduatedPoorStanding')}`, 'true,true');
    f = finish(2.49);
    expect('GPA 2.49: graduates with a Poor Academic Record', `${f.x.phase},${skills.hasHidden(f.x, 'poorAcademicRecord')}`, 'graduation,true');
    f = finish(2.5);
    expect('GPA 2.5: graduates, nothing special', `${f.x.phase},${skills.hasHidden(f.x, 'poorAcademicRecord')},${skills.hasSkill(f.x, 'academicHonors')}`, 'graduation,false,false');
    f = finish(3);
    expect('GPA 3.0: good standing in the score ledger', f.lines.includes('graduatedGoodStanding'), true);
    f = finish(3.49);
    expect('GPA 3.49: no honors', skills.hasSkill(f.x, 'academicHonors'), false);
    f = finish(3.5);
    expect('GPA 3.5: Academic Honors', `${f.x.phase},${skills.hasSkill(f.x, 'academicHonors')},${f.lines.includes('graduatedHonors')}`, 'graduation,true,true');
    expect('Standings', [4, 3.5, 3.49, 3, 2.5, 2, 1.99, 0].map((v) => college.standingFor(v).id).join(','), 'excellence,excellence,good,good,satisfactory,poor,probation,probation');

    // Academic Probation: set when a year ends under 2.0, lifted when one ends above it.
    s = start();
    s.college.classes = classRecords(1.5, 1);
    nextYear(s);
    expect('Year 1 ends at 1.5: probation, and on to year 2', `${s.college.probation},${s.phase},${s.college.year}`, 'true,college,2');
    s.college.classes = classRecords(2, 2);
    nextYear(s);
    expect('Year 2 ends at 2.0: probation lifted', s.college.probation, false);
  });

  // ------------------------------------------------ projects, and skills handed out by a result
  group('College rules: finished projects (Inventory, Portfolio, users), awards for a good result, jobs paid by result', (expect) => {
    // Mobile Application: a moderate project (d8). Knowledge 1 and Experience 0 add 0,
    // Programming adds 1. A roll of 5 is 6 / 8 = Good.
    let s = start();
    let done = college.doActivity(s, 'mobileApp', loaded(8, 5));
    const good = data.projectPoints.moderate.good;
    expect('A Good project', done.outcome.id, 'good');
    expect('...lands in the Inventory', JSON.stringify(s.projects), `[{"type":"mobileApp","quality":"good","year":1,"points":${good},"users":1}]`);
    expect('...adds to the Portfolio strength', s.counters.projects, good);
    expect('...is new on the watch', s.unreadItems.includes('project:mobileApp:good'), true);
    expect('...and the key matches', college.projectKey(s.projects[0]), 'project:mobileApp:good');
    expect('...finds a user', s.counters.users, 1);
    expect('...which earns User Feedback', skills.hasSkill(s, 'userFeedback'), true);
    expect('The first project earns Portfolio', skills.hasSkill(s, 'portfolio'), true);
    expect('The result says what it added', `${done.effect.projects},${done.effect.users},${done.project.type}`, `${good},1,mobileApp`);
    expect('The score ledger', `${s.score.some((l) => l.id === 'projectDone')},${s.score.some((l) => l.id === 'projectShipped')}`, 'true,true');
    expect('hasProject', `${college.hasProject(s, 'mobileApp')},${college.hasProject(s, 'smallGame')}`, 'true,false');

    // Personal Website: easy (d6), bonus 1. A roll of 2 is 3 / 6 = Satisfactory: no users.
    s = start();
    done = college.doActivity(s, 'personalWebsite', loaded(6, 2));
    expect('A Satisfactory project', `${done.outcome.id},${s.projects.length},${s.counters.projects}`, `satisfactory,1,${data.projectPoints.easy.satisfactory}`);
    expect('...finds no users', `${s.counters.users},${skills.hasSkill(s, 'userFeedback')}`, '0,false');
    expect('...but still earns Portfolio', skills.hasSkill(s, 'portfolio'), true);
    expect('...and no "shipped" line in the score ledger', s.score.some((l) => l.id === 'projectShipped'), false);
    // The same project again next year stacks up.
    nextYear(s);
    college.doActivity(s, 'personalWebsite', loaded(6, 5));
    expect('A second project adds to the first', `${s.projects.length},${s.counters.projects}`, `2,${data.projectPoints.easy.satisfactory + data.projectPoints.easy.excellent}`);

    // A failed project is abandoned. Tired (1 Energy): 1 + 1 - 2 = 0 on a d6.
    s = start();
    s.stats.energy = 1;
    done = college.doActivity(s, 'personalWebsite', loaded(6, 1));
    expect('A failed project', done.outcome.id, 'failure');
    expect('...leaves nothing', `${s.projects.length},${s.counters.projects},${s.unreadItems.length},${done.project}`, '0,0,0,null');
    expect('...earns nothing', skills.hasSkill(s, 'portfolio'), false);
    expect('...but the Time is gone', s.college.timeLeft, 8 - act('personalWebsite').time);

    // Hackathon Club makes a project when it goes at least Satisfactory (d8, bonus 1).
    s = start();
    done = college.doActivity(s, 'hackathonClub', loaded(8, 4));
    expect('A Satisfactory hackathon makes a project', `${done.outcome.id},${s.projects[0]?.type},${s.projects[0]?.points}`, `satisfactory,hackathonProject,${data.projectPoints.easy.satisfactory}`);
    s = start();
    done = college.doActivity(s, 'hackathonClub', loaded(8, 1));
    expect('A Poor hackathon makes none', `${done.outcome.id},${s.projects.length}`, 'poor,0');
    expect('...but the club still counts', s.counters.clubs, 1);

    // Senior Capstone (d20, no bonus here): any passing grade leaves a Capstone Project.
    const senior = () => {
      const x = start();
      x.college.year = 4;
      x.college.classes = [took('softwareEngineering', 3, 3)];
      return x;
    };
    s = senior();
    done = college.doActivity(s, 'seniorCapstone', loaded(20, 10));
    expect('Capstone with a 10: a C', done.grade, 2);
    expect('...leaves a Capstone Project', `${s.projects[0]?.type},${s.projects[0]?.quality},${s.projects[0]?.points}`, `capstoneProject,satisfactory,${data.projectPoints.hard.satisfactory}`);
    s = senior();
    done = college.doActivity(s, 'seniorCapstone', loaded(20, 2));
    expect('A failed Capstone leaves nothing', `${done.grade},${s.projects.length}`, '0.5,0');

    // `award`: a skill for doing a class well. Public Speaking: d8, Charisma 0, no bonus.
    s = start();
    done = college.doActivity(s, 'publicSpeaking', loaded(8, 6)); // 6 / 8 x 4 = 3.0, Good
    expect('A B in Public Speaking earns the skill', `${done.grade},${done.awarded},${skills.hasSkill(s, 'publicSpeaking')}`, '3,publicSpeaking,true');
    s = start();
    done = college.doActivity(s, 'publicSpeaking', loaded(8, 3)); // 1.5, Poor
    expect('A D+ does not', `${done.grade},${done.awarded},${skills.hasSkill(s, 'publicSpeaking')}`, '1.5,null,false');
    s = start();
    done = college.doActivity(s, 'publicSpeaking', loaded(8, 5)); // 2.5, Satisfactory
    expect('A C+ does not either', `${done.grade},${skills.hasSkill(s, 'publicSpeaking')}`, '2.5,false');
    s = start();
    college.doActivity(s, 'gameDesign', loaded(8, 7));
    expect('A good Game Design class earns Game Design', skills.hasSkill(s, 'gameDesign'), true);

    // A job paid by how it goes: Freelance Developer (d12, needs Projects 3).
    // Programming and Portfolio add 1 each; Experience 0 and Knowledge 1 add 0.
    const pay = act('freelanceDeveloper').pay;
    expect('Freelance Developer is locked without projects', status(start(), 'freelanceDeveloper').kind, 'needs');
    for (const [roll, energy, want] of [[1, 1, 'failure'], [1, 60, 'poor'], [4, 60, 'satisfactory'], [7, 60, 'good'], [10, 60, 'excellent']]) {
      s = start();
      college.applyEffect(s, { projects: 3 }); // also earns Portfolio
      s.stats.energy = energy; // 1 Energy = tired, -2
      const money = s.stats.money;
      done = college.doActivity(s, 'freelanceDeveloper', loaded(12, roll));
      expect(`Freelance, a ${roll}${energy === 1 ? ' and tired' : ''}`, done.outcome.id, want);
      expect(`...pays for a ${want} result`, s.stats.money - money, pay[want]);
    }
    // An ordinary job pays its money and counts as work.
    s = start();
    done = college.doActivity(s, 'diningHall');
    expect('Dining Hall pays', `${done.effect.money},${done.effect.discipline}`, `${act('diningHall').money},1`);
  });

  // ------------------------------------------------ events
  group('College rules: events at the end of the year and inside activities, replies, grade boosts, projects from a reply', (expect, p) => {
    const event = (id) => byId([...data.collegeEvents, ...data.activityEvents], id);
    const laptop = event('laptopDies');

    // Resilience (ENTP) ignores the bad side of events, and is named for it.
    let s = start(type('ENTP'));
    let st = college.eventChoiceStatus(s, laptop, 0);
    expect('Resilience ignores the -2 money of Laptop Dies', `${st.effect.money},${st.ignored.money}`, 'undefined,-2');
    expect('...and the note names it', st.ignoredBy?.name, 'Resilience');
    s = start(type('ENFJ'));
    st = college.eventChoiceStatus(s, laptop, 0);
    expect('ENFJ pays it', `${st.effect.money},${st.ignored.money}`, '-2,undefined');
    // A reply that costs money you don't have is shown but can't be chosen.
    s.stats.money = 1;
    st = college.eventChoiceStatus(s, laptop, 0);
    expect('Not enough money for a reply', `${st.shown},${st.ok}`, 'true,false');
    expect('...the other reply is open', college.eventChoiceStatus(s, laptop, laptop.choices.findIndex((c) => c.loseSkill)).ok, true);
    expect('...and choosing the closed one is an error', throws(() => college.chooseEvent(s, laptop, 0)), true);
    // Replies can be unlocked by a skill, or blocked by a hidden condition.
    // (No event uses these yet, so this one is made up for the check.)
    const made = { id: 'madeUp', name: 'Made Up', choices: [{ label: 'Give a speech', effect: {}, needsSkill: 'publicSpeaking' }, { label: 'Ask a friend', effect: {}, blockedBy: 'outstandingDebt' }] };
    s = start();
    expect('A reply that needs a skill is not shown without it', college.eventChoiceStatus(s, made, 0).shown, false);
    s.skills.push('publicSpeaking');
    expect('...and is shown and open with it', `${college.eventChoiceStatus(s, made, 0).shown},${college.eventChoiceStatus(s, made, 0).ok}`, 'true,true');
    expect('A reply is open without the hidden condition', college.eventChoiceStatus(s, made, 1).ok, true);
    skills.setHidden(s, 'outstandingDebt', 1);
    expect('...and shown but blocked with it', `${college.eventChoiceStatus(s, made, 1).shown},${college.eventChoiceStatus(s, made, 1).ok}`, 'true,false');

    // A reply: the effect is added, it is logged and scored.
    s = start();
    let out = college.chooseEvent(s, event('groupProject'), 1);
    expect('A reply adds its effect', `${s.stats.charisma},${out.effect.charisma}`, '1,1');
    expect('...is in the log as an event', `${s.college.log.at(-1).kind},${s.college.log.at(-1).event.id}`, 'event,groupProject');
    expect('...and in the score ledger', s.score.some((l) => l.id === 'eventAnswered'), true);
    // A reply with a roll (a d6 plus a third of the average of its attributes): Cold Email needs 3.
    s = start();
    out = college.chooseEvent(s, event('coldEmail'), 0, loaded(6, 3));
    expect('Cold Email with a 3: they wrote back', `${out.die},${out.success},${s.stats.charisma}`, '3,true,2');
    s = start();
    out = college.chooseEvent(s, event('coldEmail'), 0, loaded(6, 2));
    expect('Cold Email with a 2: no reply', `${out.success},${s.stats.charisma}`, 'false,0');
    s = start();
    s.stats.charisma = 3; // a third of 3: +1
    out = college.chooseEvent(s, event('coldEmail'), 0, loaded(6, 2));
    expect('Cold Email with a 2 and Charisma 3: 2 + 1 = 3, they wrote back', `${out.bonus},${out.success}`, '1,true');

    // gradeBoost raises your lowest grade.
    s = start();
    s.college.classes = [took('introProgramming', 1.5), took('toolsTeamwork', 0.5), took('publicSpeaking', 3)];
    out = college.chooseEvent(s, event('midtermMeltdown'), 0);
    expect('All-nighters: the lowest grade goes up by 0.5', `${out.boosted.id},${s.college.classes[1].grade}`, 'toolsTeamwork,1');
    expect('...which can turn a failed class into a passed one', s.college.classes[1].passed, true);
    expect('...the others stay', `${s.college.classes[0].grade},${s.college.classes[2].grade}`, '1.5,3');
    expect('...and the GPA follows', college.gpa(s).toFixed(2), '1.83');
    out = college.chooseEvent(s, event('probationMeeting'), 0);
    expect('Tutoring: the lowest grade goes up by 1', s.college.classes[1].grade, 2);
    s = start();
    s.college.classes = [took('introProgramming', 4)];
    out = college.chooseEvent(s, event('midtermMeltdown'), 0);
    expect('A 4.0 cannot go higher', `${out.boosted},${s.college.classes[0].grade}`, 'null,4');
    s = start();
    expect('No classes yet: nothing to boost, and no error', college.chooseEvent(s, event('midtermMeltdown'), 0).boosted, null);

    // A reply can hand you a finished project.
    s = start();
    out = college.chooseEvent(s, event('exposureGig'), 0);
    expect("A Friend's App from a reply", JSON.stringify(s.projects), `[{"type":"friendsApp","quality":"satisfactory","year":1,"points":${data.projectPoints.easy.satisfactory},"users":0}]`);
    expect('...adds to the Portfolio strength and earns Portfolio', `${s.counters.projects},${skills.hasSkill(s, 'portfolio')}`, `${data.projectPoints.easy.satisfactory},true`);
    expect('...is new on the watch', s.unreadItems.includes('project:friendsApp:satisfactory'), true);
    expect('...and costs what it says', s.stats.money, 2);

    // Events at the end of the year: two normally, none of them a consequence.
    s = start();
    let got = college.yearEndEvents(s, makeRng(3));
    expect('Two events at the end of a normal year', got.length, data.college.eventsPerYear);
    expect('...neither is a consequence', got.some((e) => eventsEngine.isType(e, 'consequence')), false);
    expect('...and both are remembered', got.every((e) => s.eventsSeen.includes(e.id)), true);
    // Never the same event twice in a run, on many different dice.
    let repeats = 0;
    let wrongCount = 0;
    let tooEarly = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const rng = makeRng(seed);
      const x = start();
      const seen = [];
      for (let year = 1; year <= 4; year++) {
        x.college.year = year;
        const list = college.yearEndEvents(x, rng);
        if (list.length !== data.college.eventsPerYear) wrongCount++;
        if (list.some((e) => e.when?.years && !e.when.years.includes(year))) tooEarly++;
        seen.push(...list.map((e) => e.id));
      }
      if (new Set(seen).size !== seen.length) repeats++;
    }
    expect('200 runs of four years: an event repeated', repeats, 0);
    expect('200 runs of four years: a year without exactly two events', wrongCount, 0);
    expect('200 runs of four years: an event in a year it is not for', tooEarly, 0);
    // Rules: Your App Has a User needs Projects 2.
    s = start();
    expect('An event whose rule is not met never comes', Array.from({ length: 4 }, () => college.yearEndEvents(s, makeRng(8))).flat().some((e) => e.id === 'appHasUser'), false);

    // Consequences arrive because of what you did.
    s = start();
    s.college.classes = classRecords(1.5, 1); // a GPA under 2.0 right now is probation
    got = college.yearEndEvents(s, makeRng(3));
    expect('On probation: the advisor writes first', got[0].id, 'probationMeeting');
    expect('...never more than the most a year allows', got.length <= data.college.maxEventsPerYear, true);
    got = college.yearEndEvents(s, makeRng(4));
    expect('...and only once in a run', got.some((e) => e.id === 'probationMeeting'), false);
    s = start();
    s.stats.energy = 5;
    expect('Nearly out of Energy at the end of the year: Running on Empty', college.yearEndEvents(s, makeRng(3)).some((e) => e.id === 'burnout'), true);
    // Two at once: no Energy and a 3.6 GPA (two consequences, and nothing random on top).
    for (let seed = 1; seed <= 50; seed++) {
      s = start();
      s.stats.energy = 0;
      s.college.classes = classRecords(3.6, 3);
      got = college.yearEndEvents(s, makeRng(seed));
      if (got.length > data.college.maxEventsPerYear) p.push(`${got.length} events in one year: the most is ${data.college.maxEventsPerYear}`);
      if (got.length !== 2 || !['burnout', 'scholarship'].every((id) => got.some((e) => e.id === id))) p.push(`two consequences were due, but the events were ${got.map((e) => e.id).join(', ')}`);
    }

    // An event inside an activity: after you pick it, before its roll.
    const intro = act('introProgramming');
    const exam = event('upcomingExam');
    s = start();
    expect('High dice: no event', college.activityEvent(s, intro, () => 0.99), null);
    expect('Nothing happens inside Sleep', college.activityEvent(s, act('sleep'), () => 0), null);
    let ev = college.activityEvent(s, intro, () => 0);
    expect('Low dice in a class: the first class event', ev?.id, 'upcomingExam');
    expect('...is remembered', `${s.eventsSeen.includes('upcomingExam')},${s.college.activityEvents}`, 'true,1');
    expect('...and there is only one a year', college.activityEvent(s, intro, () => 0), null);
    // Reply 0, "Study for the examination": 1 more Time, +1 on the roll.
    st = college.eventChoiceStatus(s, exam, 0, intro);
    expect('Studying is open with Time to spare', st.ok, true);
    out = college.chooseActivityEvent(s, exam, 0, intro);
    expect('The reply changes the roll and the Time', `${out.mods.rollBonus},${out.mods.time}`, '1,1');
    expect('...and is logged inside the activity', `${s.college.log.at(-1).kind},${s.college.log.at(-1).inside}`, 'event,introProgramming');
    let done = college.doActivity(s, 'introProgramming', loaded(6, 3), out.mods);
    expect('The class took 3 Time (2 + 1 for studying) of the 8', `${done.time},${s.college.timeLeft}`, '3,5');
    expect('The roll got +1 more', `${done.bonus},${done.final},${done.grade}`, '2,5,3.5'); // 5 / 6 x 4 = 3.33 -> 3.5
    expect('...and the log names the event', done.bonusParts.some((part) => part.label === exam.name && part.amount === 1), true);
    // Without the extra Time for it, that reply is closed.
    s = start();
    s.college.timeLeft = 2;
    expect('Studying is closed with only 2 Time left', college.eventChoiceStatus(s, exam, 0, intro).ok, false);
    expect('...the other reply is open', college.eventChoiceStatus(s, exam, 1, intro).ok, true);
    expect('...and choosing the closed one is an error', throws(() => college.chooseActivityEvent(s, exam, 0, intro)), true);
    s.college.timeLeft = 3;
    expect('With 3 Time left it is open', college.eventChoiceStatus(s, exam, 0, intro).ok, true);
    out = college.chooseActivityEvent(s, exam, 1, intro);
    done = college.doActivity(s, 'introProgramming', loaded(6, 3), out.mods);
    expect('Not studying: 2 Time and the usual roll', `${done.time},${done.bonus}`, '2,1');
    // The next year can have another one, a different one.
    nextYear(s);
    s.eventsSeen.push('upcomingExam'); // (this student got it by hand above, so mark it as seen)
    ev = college.activityEvent(s, act('toolsTeamwork'), () => 0);
    expect('Next year: a different class event', ev?.id, 'aiAssignment');
    out = college.chooseActivityEvent(s, ev, 0, act('toolsTeamwork'));
    expect('Letting AI do it: +2 on the roll, one AI shortcut', `${out.mods.rollBonus},${s.counters.aiShortcuts}`, '2,1');
    // An event only comes inside its own kind of activity.
    s = start();
    expect('A club event inside a club', college.activityEvent(s, act('softwareClub'), () => 0)?.id, 'clubNeedsYou');
    // A reply that costs Energy can leave you at 0: you are already there, so the activity still happens.
    s = start();
    s.stats.energy = 3;
    out = college.chooseActivityEvent(s, event('clubNeedsYou'), 0, act('softwareClub'));
    expect('Raising your hand at 3 Energy leaves 0', s.stats.energy, 0);
    expect('...the club would now be refused', status(s, 'softwareClub').kind, 'rest');
    done = college.doActivity(s, 'softwareClub', loaded(6, 3), out.mods);
    expect('...but you were already committed', done.id, 'softwareClub');
  });

  // ------------------------------------------------ borrowing from a friend
  // ------------------------------------------------ hidden conditions and event odds (Version 1.7)
  group('Hidden conditions (Version 1.7): how each builds up, clears and comes back, what it changes, and the event odds', (expect) => {
    const has = (s, id) => skills.hasHidden(s, id);
    const hidden = (id) => byId(data.hiddenConditions, id);
    const bump = (s, key, n = 1) => { s.tally[key] = (s.tally[key] ?? 0) + n; skills.syncSkills(s); };

    // Financial Instability: Poor and Working Class start with it.
    expect('Poor starts with Financial Instability', has(start({ finance: 'poor' }), 'financialInstability'), true);
    expect('...Working Class too', has(start({ finance: 'workingClass' }), 'financialInstability'), true);
    expect('...Middle Class does not', has(start(), 'financialInstability'), false);
    // It clears with money to spare after the bills ($500), and comes back when family covers a payment.
    let s = start({ finance: 'workingClass' });
    s.stats.money = 10;
    college.payBills(s); // $300 of bills, $700 left
    expect('$500 or more after the bills: Financial Instability clears', has(s, 'financialInstability'), false);
    s.stats.money = 0;
    college.payBills(s); // already paid this year: nothing happens
    s.college.billPaid = false;
    const paid = college.payBills(s);
    expect('Family covers the next bills', paid.helped > 0, true);
    expect('...and Financial Instability is back', has(s, 'financialInstability'), true);

    // Overworking: two years of work with no rest builds it; resting in two clears it.
    s = start(); // INTJ: Social Isolation only
    const workYear = (x, rest) => {
      x.college.log.push({ year: x.college.year, kind: 'activity', id: 'itHelpDesk', act: act('itHelpDesk'), time: 3 });
      if (rest) x.college.log.push({ year: x.college.year, kind: 'activity', id: 'sleep', act: act('sleep'), time: 1 });
      nextYear(x);
    };
    workYear(s, false);
    expect('One year of work without rest: not yet', has(s, 'overworking'), false);
    workYear(s, false);
    expect('Two: Overworking', has(s, 'overworking'), true);
    workYear(s, true);
    expect('One year with rest: it clears (Version 1.11; it took two)', `${has(s, 'overworking')},${s.hiddenCleared.includes('overworking')}`, 'false,true');
    expect('...and the score ledger notes it', s.score.some((l) => l.id === 'conditionCleared'), true);
    // A personality condition can come back from behaviour (Version 1.7: it used to clear for good).
    s = start(type('ENTJ'));
    bump(s, 'rested', 2);
    expect('ENTJ grows out of Overworking', has(s, 'overworking'), false);
    bump(s, 'overworked', 2);
    expect('...and can build it up again', has(s, 'overworking'), true);

    // Social Isolation from two periods with nothing social.
    s = start(type('ENFJ'));
    bump(s, 'lonely', 2);
    expect('Two lonely periods: Social Isolation', has(s, 'socialIsolation'), true);
    college.applyEffect(s, { friends: 2 });
    expect('...two friends clear it', has(s, 'socialIsolation'), false);

    // Damaged Reputation: two broken commitments; two kept clear it.
    s = start();
    bump(s, 'broke');
    expect('One broken commitment: not yet', has(s, 'damagedReputation'), false);
    bump(s, 'broke');
    expect('Two: Damaged Reputation', has(s, 'damagedReputation'), true);
    expect('...-1 on an internship roll ("Your reputation")', college.rollBonus(s, act('itSupportIntern')).parts.find((x) => x.hidden === 'damagedReputation')?.amount, -1);
    bump(s, 'kept', 2);
    expect('Two kept: it clears', has(s, 'damagedReputation'), false);
    // A job or an internship counts: a Failure breaks a commitment, a Good result keeps one.
    s = start();
    college.commitment(s, act('itSupportIntern'), byId(data.outcomes, 'failure'));
    college.commitment(s, act('itHelpDesk'), byId(data.outcomes, 'good'));
    college.commitment(s, act('sleep'), byId(data.outcomes, 'failure'));
    expect('A Failure at an internship breaks one, a Good job keeps one, rest is neither', `${s.tally.broke},${s.tally.kept}`, '1,1');

    // Procrastination from "later" replies; it blocks the study reply, with its own words.
    s = start();
    const carRepair = byId(data.collegeEvents, 'carRepair');
    college.chooseEvent(s, carRepair, carRepair.choices.findIndex((c) => c.tally?.delays)); // "Put it off"
    college.chooseEvent(s, byId(data.collegeEvents, 'needGrant'), 1); // "Later"
    expect('Putting things off twice: Procrastination', has(s, 'procrastination'), true);
    const exam = byId(data.activityEvents, 'upcomingExam');
    const st = college.eventChoiceStatus(s, exam, 0, act('introProgramming'));
    expect('..."Study for the examination" is shown but closed', `${st.shown},${st.ok},${st.blocked}`, 'true,false,true');
    expect('...with words that never name the condition', st.why, hidden('procrastination').blockedText);

    // Academic Neglect from two failed classes (one is not enough).
    s = start();
    s.college.classes = [{ id: 'introProgramming', grade: 0.5, passed: false, year: 1 }];
    bump(s, 'classesFailed');
    expect('One failed class: no Academic Neglect', has(s, 'academicNeglect'), false);
    bump(s, 'classesFailed');
    expect('Two: Academic Neglect (-1 on classes)', college.rollBonus(s, act('introProgramming')).parts.some((x) => x.hidden === 'academicNeglect' && x.amount === -1), true);

    // Academic Probation closes paid internships, not unpaid ones.
    s = start();
    s.college.year = 3;
    s.college.classes = classRecords(1.5, 2);
    s.stats.knowledge = 9; s.counters.projects = 5;
    skills.syncSkills(s);
    expect('GPA under 2.0: Academic Probation', has(s, 'academicProbation'), true);
    expect('...a paid internship is closed', status(s, 'webDevIntern').why, hidden('academicProbation').closedText);
    expect('...an unpaid one is open', status(s, 'itSupportIntern').ok, true);
    s.college.classes = classRecords(2.5, 2);
    skills.syncSkills(s);
    expect('GPA back up: it clears', has(s, 'academicProbation'), false);

    // AI Dependency: a shortcut redone yourself takes one off.
    s = start();
    college.applyEffect(s, { aiShortcuts: 3 });
    expect('Three AI shortcuts: AI Dependency x3', skills.hiddenStacks(s, 'aiDependency'), 3);
    college.chooseEvent(s, byId(data.collegeEvents, 'explainThisLine'), 1); // redo it yourself
    expect('...redoing one: x2', skills.hiddenStacks(s, 'aiDependency'), 2);
    expect('"Walk them through it" is closed while you carry it', college.eventChoiceStatus(s, byId(data.collegeEvents, 'explainThisLine'), 0).ok, false);

    // Poor Academic Record clears once you have the job.
    s = start();
    s.college.classes = classRecords(2.2, 4);
    s.phase = 'graduation';
    skills.syncSkills(s);
    career.startCareer(s);
    expect('Poor Academic Record at the first round', has(s, 'poorAcademicRecord'), true);
    s.career.bossIndex = 1;
    skills.syncSkills(s);
    expect('...gone after The Job Hunt', has(s, 'poorAcademicRecord'), false);

    // In a challenge: Neglected Maintenance freezes your first turn; Damaged Reputation weakens Show Portfolio.
    s = start();
    s.phase = 'graduation';
    college.applyEffect(s, { projects: 6 });
    career.startCareer(s);
    skills.setHidden(s, 'neglectedMaintenance', 1);
    let f = battle.createFight(s, 'jobHunt', { rng: () => 0 });
    while (f.player.actions < 1 && !f.over) battle.advance(f, 0.1);
    expect('Neglected Maintenance: a purple line names it', f.log.some((l) => l.kind === 'hidden' && l.source === 'neglectedMaintenance'), true);
    expect('...and the first turn does nothing', `${f.log.some((l) => l.kind === 'frozen')},${Object.values(f.dealt).reduce((a, b) => a + b, 0)}`, 'true,0');
    skills.setHidden(s, 'neglectedMaintenance', 0);
    skills.setHidden(s, 'damagedReputation', 1);
    f = battle.createFight(s, 'jobHunt', { rng: () => 0 });
    const show = battle.previewAction(f, 'showPortfolio');
    expect('Damaged Reputation: Show Portfolio x0.9', show.parts.some((x) => x.label === 'Damaged Reputation' && Math.abs(x.x - 0.9) < 1e-9), true);
    battle.runToEnd(f);
    expect('...and the log names it the first time', f.log.filter((l) => l.kind === 'hidden' && l.source === 'damagedReputation').length, 1);

    // A conversation (after review): a reply with `next` leads to another step, with its own replies.
    s = start();
    const chat = byId(data.collegeEvents, 'groupChat');
    expect('The Group Chat is a conversation', eventsEngine.isConversation(chat), true);
    college.chooseEvent(s, chat, 0); // hop on a call: Energy -4
    const step2 = eventsEngine.nextStep(chat, chat.choices[0]);
    expect('...its next step has the same id and new replies', `${step2.id},${step2.step},${step2.choices.length}`, 'groupChat,2,3');
    college.chooseEvent(s, step2, 0); // message Sam: Charisma +1, a friend, a commitment kept
    expect('...and both replies count', `${s.stats.charisma},${s.counters.friends},${s.tally.kept},${s.college.log.filter((l) => l.id === 'groupChat').length}`, '1,1,1,2');
    expect('A reply that ends it has no next step', eventsEngine.nextStep(step2, step2.choices[0]), null);

    // Event odds: conditions, finance tiers, skills and places.
    s = start();
    const burnout = byId(data.careerEvents, 'burnoutWarning');
    const w0 = eventsEngine.eventWeight(s, burnout);
    skills.setHidden(s, 'overworking', 1);
    expect('Overworking makes a burnout event twice as likely (3 times before 1.11)', eventsEngine.eventWeight(s, burnout) / w0, 2);
    const fund = byId(data.careerEvents, 'communityFund');
    expect('The 1% never get need-based aid (weight 0)', eventsEngine.eventWeight(start({ finance: 'onePercent' }), fund), 0);
    const critique = byId(data.careerEvents, 'openCritique');
    expect('Right after the Creative Studio, its event is 3 times as likely', eventsEngine.eventWeight(s, critique, { place: 'studio' }) / eventsEngine.eventWeight(s, critique), data.prep.placeEventOdds);
    const recruiter = byId(data.careerEvents, 'recruiterSpam');
    s = start();
    const r0 = eventsEngine.eventWeight(s, recruiter);
    s.skills.push('networking');
    expect('Networking makes recruiter events 1.5 times as likely', eventsEngine.eventWeight(s, recruiter) / r0, 1.5);

    // The city's events: round 1 has only emergencies and consequences.
    s = start();
    s.college.classes = classRecords(2.2, 4);
    s.phase = 'graduation';
    career.startCareer(s);
    s.career.round.timeLeft = 1;
    expect('Round 1 halfway: an event is due', career.prepEventDue(s), true);
    const got = career.drawCareerEvents(s, makeRng(5));
    expect('...a Poor Academic Record brings "Your Transcript, Please", and nothing from the pool', got.map((e) => e.id).join(), 'transcriptPlease');
    expect('...only once a round', career.prepEventDue(s), false);
    s = start();
    s.phase = 'graduation';
    career.startCareer(s);
    s.career.bossIndex = 2;
    career.beginRound(s);
    s.career.round.timeLeft = 0;
    const round3 = career.drawCareerEvents(s, makeRng(9));
    expect('Round 3 with nothing urgent: one event from the pool', `${round3.length},${eventsEngine.isType(round3[0], 'consequence')}`, '1,false');
  });

  group('College rules: Borrow Money once a year, repaid at the start of the next, lost if it cannot be repaid', (expect) => {
    let s = start();
    expect('No skill, no loan', `${college.borrowStatus(s).has},${college.borrowStatus(s).ok}`, 'false,false');
    expect('...and trying is an error', throws(() => college.borrow(s)), true);
    college.applyEffect(s, { friends: 1, charisma: 3 }); // earns Borrow Money
    expect('Borrow Money: $200 + $100 per 3 Charisma', `${college.borrowStatus(s).ok},${college.borrowStatus(s).amount}`, 'true,3');
    college.borrow(s);
    expect('The money arrives', `${s.stats.money},${s.debt}`, '6,3'); // Middle Class starts with 3
    expect('Outstanding Debt (hidden)', skills.hasHidden(s, 'outstandingDebt'), true);
    expect('No second loan while you owe', college.borrowStatus(s).ok, false);
    expect('The log has the loan', s.college.log.at(-1).kind, 'borrowed');
    // The next year starts: the loan is repaid before anything else.
    let news = nextYear(s).news;
    const repaid = news.find((n) => n.kind === 'repaid');
    expect('Repaid at the start of year 2', `${repaid?.amount},${repaid?.paid},${repaid?.lost}`, '3,3,false');
    expect('Money: 6 - 3, then +1 from family', `${s.stats.money},${s.debt}`, '4,0');
    expect('Debt cleared', skills.hasHidden(s, 'outstandingDebt'), false);
    expect('Still friends', skills.hasSkill(s, 'borrowMoney'), true);
    expect('A new year: can borrow again', college.borrowStatus(s).ok, true);
    college.borrow(s);
    s.debt = 0; // as if it had been paid back early
    expect('Once a year, even with nothing owed', `${college.borrowStatus(s).ok},${college.borrowStatus(s).why}`, 'false,Once a year');

    // Not able to repay in full: the friendship (and the skill) is gone.
    s = start();
    college.applyEffect(s, { friends: 1, charisma: 3 });
    college.borrow(s);
    s.stats.money = 1; // spent nearly all of it
    news = nextYear(s).news;
    const short = news.find((n) => n.kind === 'repaid');
    expect('Could not repay in full', `${short?.paid},${short?.lost}`, '1,true');
    expect('Borrow Money is lost', skills.hasSkill(s, 'borrowMoney'), false);
    expect('The debt is over either way', `${s.debt},${skills.hasHidden(s, 'outstandingDebt')}`, '0,false');
    expect('Money never goes below 0 (then family sends 1)', s.stats.money, 1);
    college.applyEffect(s, { knowledge: 1 });
    expect('It does not come back by itself', skills.hasSkill(s, 'borrowMoney'), false);
    college.applyEffect(s, { friends: 1 });
    expect('A new friend brings it back', skills.hasSkill(s, 'borrowMoney'), true);
  });

  // ------------------------------------------------ whole colleges, played by the autoplayer
  // Random four-year runs on every finance tier, through the shared autoplayer
  // (src/engine/collegeAuto.js) with random plans and random replies. Nothing may
  // break, whatever a player does. A run may fail college: that is counted and
  // printed below, it is not a problem.
  {
    const p = [];
    const RUNS_PER_TIER = 400;
    const everything = data.activities.map((a) => a.id);
    const words = ['class', 'project', 'internship', 'club', 'job', 'rest', 'friend', 'outreach'];
    const failedNotes = [];
    let runs = 0;
    let fights = 0;

    data.financeTiers.forEach((tier, tierIndex) => {
      const failed = { gpa: 0, money: 0 };
      for (let n = 0; n < RUNS_PER_TIER; n++) {
        const who = `${tier.id} run ${n}`;
        const rng = makeRng(1300 + tierIndex * 1000 + n);
        const code = data.personalityTypes[n % 16].code;
        const s = createState({ finance: tier.id, interest: n % 2 ? 'games' : 'software', type: code });
        s.phase = 'college';

        // Looked at every time the dice are rolled, and after every year.
        const look = () => {
          const c = s.college;
          if (!(c.timeLeft >= 0 && c.timeLeft <= data.college.timePerYear)) p.push(`${tier.id}: Time went to ${c.timeLeft}`);
          if (!(s.stats.energy >= 0 && s.stats.energy <= s.stats.maxEnergy)) p.push(`${tier.id}: Energy went to ${s.stats.energy} of ${s.stats.maxEnergy}`);
          if (!(s.stats.money >= 0)) p.push(`${tier.id}: money went to ${s.stats.money}`);
          for (const [key, v] of [...Object.entries(s.stats), ...Object.entries(s.counters)]) {
            if (!(v >= 0)) p.push(`${tier.id}: ${key} went to ${v}`);
          }
        };
        const dice = () => {
          look();
          return rng();
        };
        // Three kinds of player: one who tries everything in a random order, one with a
        // short random plan (so the autoplayer has to add the class), and the careful plan.
        const planFor = (year) => {
          if (n % 8 === 5) return CAREFUL_PLAN[year - 1];
          if (n % 2) return shuffled([...everything, ...words], rng).slice(0, 1 + Math.floor(rng() * 8));
          return shuffled(everything, rng);
        };
        // Every fourth player never works for the bills, to see what happens then.
        const opts = { reply: (ev, open) => open[Math.floor(rng() * open.length)], payBills: n % 4 !== 3 };

        try {
          for (let guard = 0; s.phase === 'college'; guard++) {
            if (guard >= data.college.years) { p.push(`${who}: college never ended`); break; }
            autoYear(s, planFor(s.college.year), dice, opts);
            look();
          }
        } catch (e) {
          p.push(`${who} (${code}): stopped with an error: ${e.message}`);
          continue;
        }
        runs++;

        // How it ended.
        const c = s.college;
        const acts = c.log.filter((e) => e.kind === 'activity');
        if (s.phase === 'graduation') {
          if (c.failed !== null) p.push(`${who}: graduated but college.failed is ${c.failed}`);
          if (c.year !== data.college.years) p.push(`${who}: graduated in year ${c.year}`);
          if (college.gpa(s) < data.grades.probationBelow) p.push(`${who}: graduated with a GPA of ${college.gpa(s).toFixed(2)}`);
          for (let year = 1; year <= data.college.years; year++) {
            // One class a year is required (unless every class was already passed).
            const passedBefore = c.classes.filter((k) => k.passed && k.year < year).length;
            if (passedBefore < classIds.size && !acts.some((e) => e.year === year && e.act.cat === 'classes')) p.push(`${who}: no class in year ${year}`);
            if (!c.log.some((e) => e.year === year && e.kind === 'bill' && e.paid)) p.push(`${who}: year ${year}'s bills were never paid`);
          }
        } else if (s.phase === 'ending') {
          if (c.failed === 'gpa') {
            failed.gpa++;
            if (c.year !== data.college.years || !(college.gpa(s) < data.grades.probationBelow)) p.push(`${who}: failed on GPA in year ${c.year} with ${college.gpa(s).toFixed(2)}`);
          } else if (c.failed === 'money') {
            failed.money++;
            if (!s.brokeOut) p.push(`${who}: failed on money but brokeOut is not set`);
            if (tier.familyHelp.unlimited) p.push(`${who}: the 1% ran out of money`);
          } else p.push(`${who}: ended without graduating, and college.failed is ${c.failed}`);
        } else p.push(`${who}: college ended in phase "${s.phase}"`);

        // Year by year: Time, once-a-year, and how many events.
        if (new Set(s.eventsSeen).size !== s.eventsSeen.length) p.push(`${tier.id}: an event repeated`);
        for (let year = 1; year <= c.year; year++) {
          const mine = acts.filter((e) => e.year === year);
          const time = mine.reduce((sum, e) => sum + e.time, 0);
          if (time > data.college.timePerYear) p.push(`${tier.id}: ${time} Time spent in one year`);
          if (new Set(mine.map((e) => e.id)).size !== mine.length) p.push(`${tier.id}: an activity was done twice in one year`);
          const events = c.log.filter((e) => e.year === year && e.kind === 'event');
          if (events.filter((e) => !e.inside).length > data.college.maxEventsPerYear) p.push(`${tier.id}: too many events at the end of a year`);
          if (events.filter((e) => e.inside).length > data.college.activityEventsPerYear) p.push(`${tier.id}: too many events inside activities in a year`);
        }
        for (const e of acts) {
          if (e.sides && !(e.kept >= 1 && e.kept <= e.sides)) p.push(`${tier.id}: a d${e.sides} showed ${e.kept}`);
          if (e.grade !== null && !(e.grade >= 0 && e.grade <= 4)) p.push(`${tier.id}: a grade of ${e.grade}`);
          if (e.act.cat === 'internships' && e.year < 3) p.push(`${tier.id}: an internship in year ${e.year}`);
        }
        if (s.projects.some((pr) => !(pr.points > 0))) p.push(`${tier.id}: a project worth nothing`);

        // A graduate's first fight and its "why" card, which reads the college log
        // (activities with `act` and `effect`, events with `event`).
        if (s.phase === 'graduation' && n % 2 === 0) {
          try {
            career.startCareer(s);
            const fight = battle.createFight(s, career.currentBoss(s), { rng });
            battle.runToEnd(fight);
            const why = JSON.stringify(whyFor(s, fight, { rng }));
            if (why.includes('undefined') || why.includes('NaN')) p.push(`${tier.id}: a graduate's "why" card has a broken sentence`);
            fights++;
          } catch (e) {
            p.push(`${who}: the first fight or its "why" card stopped with an error: ${e.message}`);
          }
        }
      }
      const pct = (count) => `${Math.round((100 * count) / RUNS_PER_TIER)}%`;
      failedNotes.push(`${tier.name.padEnd(13)} failed college ${pct(failed.gpa + failed.money).padStart(4)}   (GPA under ${data.grades.probationBelow.toFixed(1)}: ${failed.gpa}, could not pay the bills: ${failed.money}, of ${RUNS_PER_TIER})`);
    });
    check(`College runs: ${runs} random four-year colleges through the autoplayer on all ${data.financeTiers.length} finance tiers, and ${fights} graduates' first fights with their "why" cards`, [...new Set(p)]);
    warn('How many of those random players failed college (they play badly on purpose; every fourth one never takes a job for the bills)', failedNotes);
  }
}

// ---------------------------------------------------------------- fights
// Exact numbers worked out by hand from PLAN.md sections 7 and 8.
{
  const p = [];
  const expect = (what, got, want) => {
    if (got !== want) p.push(`${what}: got ${got}, expected ${want}`);
  };
  // A character with exactly these stats, ready to fight. No class record at all,
  // so there is no Poor Academic Record, Academic Honors or Fundamentals unless a
  // check asks for them with `gpa` or `classesPassed` (they are not stats: the
  // hero gets class records that give those numbers). No personality unless a
  // check names one, so the plain numbers show.
  const hero = (stats = {}, type = null, items = []) => {
    const s = createState({ type });
    const { gpa, classesPassed, ...rest } = stats;
    if (gpa !== undefined || classesPassed !== undefined) s.college.classes = classRecords(gpa, classesPassed);
    for (const [k, v] of Object.entries(rest)) (k in s.counters ? s.counters : s.stats)[k] = v;
    s.stats.energy = s.stats.maxEnergy;
    s.career.items = items;
    career.startCareer(s);
    return s;
  };
  const always = (n) => () => n; // loaded "dice" for the boss's attack pick
  const playerLines = (f) => f.log.filter((l) => l.side === 'player' && l.kind === 'hit');

  // Write Code: 3 + 1.2 x Knowledge. Knowledge 5 = 9.
  let f = battle.createFight(hero({ knowledge: 5 }), 'jobHunt');
  expect('Write Code at Knowledge 5', battle.nextAttack(f).damage, 9);

  // Show Portfolio on the 3rd action: (4 + 1.6 x 4) x 1.5 weak spot = 15.6 -> 16.
  f = battle.createFight(hero({ knowledge: 5, projects: 4 }), 'jobHunt');
  battle.advance(f, 6);
  const pl = playerLines(f);
  expect('Turns 1 and 2 are Write Code', `${pl[0]?.source},${pl[1]?.source}`, 'writeCode,writeCode');
  expect('Turn 3 is Show Portfolio', pl[2]?.source, 'showPortfolio');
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

  // Boss health: Referral -25%, a Poor Academic Record (graduated with a GPA under 2.5) +30%,
  // both add up to +5%. Academic Honors (3.5 or more) -10%.
  expect('Job Hunt base health', battle.createFight(hero(), 'jobHunt').foe.health, 1155); // Version 1.11 (1100 in 1.9, 880 before)
  expect('Job Hunt with Referral', battle.createFight(hero({ charisma: 6 }), 'jobHunt').foe.health, 866); // 1155 x 0.75
  expect('Job Hunt with a Poor Academic Record (GPA 2.2)', battle.createFight(hero({ gpa: 2.2 }), 'jobHunt').foe.health, 1502); // x1.3
  expect('Job Hunt with both', battle.createFight(hero({ charisma: 6, gpa: 2.2 }), 'jobHunt').foe.health, 1213); // x1.05
  expect('Job Hunt with an ordinary record (GPA 3.0)', battle.createFight(hero({ gpa: 3 }), 'jobHunt').foe.health, 1155);
  expect('Job Hunt with Academic Honors (GPA 3.6)', battle.createFight(hero({ gpa: 3.6 }), 'jobHunt').foe.health, 1040);
  expect('A Poor Academic Record does not touch boss 2', battle.createFight(hero({ gpa: 2.2 }), 'techInterview').foe.health, battle.createFight(hero(), 'techInterview').foe.health);
  expect('Referral does not touch boss 3', battle.createFight(hero({ charisma: 6 }), 'legacyCodebase').foe.health, 1310);

  // Version 1.6: every attribute powers a battle action (data/actions.js).
  // Show Portfolio adds 0.5 x Creativity: (4 + 1.6 x 4 + 0.5 x 4) x 1.5 = 18.6 -> 19.
  f = battle.createFight(hero({ knowledge: 5, projects: 4, creativity: 4 }), 'jobHunt');
  battle.advance(f, 6.01);
  expect('Show Portfolio with Creativity 4', playerLines(f)[2]?.amount, 19);
  // Experience no longer adds to everything: Write Code at Knowledge 10 = 15.
  expect('Write Code with Experience 10 (no bonus any more)', battle.nextAttack(battle.createFight(hero({ knowledge: 10, experience: 10 }), 'jobHunt')).damage, 15);
  // Debug: 2 + 1.4 x Experience 5 = 9, x1.5 at The Legacy Codebase = 13.5 -> 14.
  // First ready on turn 2, then every 2nd turn; Write Code (3 x 1.25 = 4) in between.
  f = battle.createFight(hero({ knowledge: 0, experience: 5, maxEnergy: 999 }), 'legacyCodebase');
  battle.advance(f, 8);
  expect('Debug on turns 2 and 4', playerLines(f).map((l) => `${l.source} ${l.amount}`).join(', '), 'writeCode 4, debug 14, writeCode 4, debug 14');
  // How a boss counts a type: Show Portfolio x1.25 at The Technical Interview:
  // 4 + 1.6 x 4 + 0.5 x Creativity 1 (the Games interest) = 10.9, x1.25 = 13.6 -> 14.
  expect('Show Portfolio at the Technical Interview', battle.previewAction(battle.createFight(hero({ projects: 4 }), 'techInterview'), 'showPortfolio').damage, 14);
  // A type counted x0 is not part of the challenge: no Show Portfolio at the Outage, no Teammate at the interviews.
  expect('No Show Portfolio at the Outage', battle.createFight(hero({ projects: 4 }), 'productionOutage').actions.some((a) => a.id === 'showPortfolio'), false);
  expect('No Teammate at the Job Hunt (you are alone)', battle.createFight(hero({ clubs: 2 }), 'jobHunt').teammate, null);
  expect('...and it says so under the meter', battle.createFight(hero({ clubs: 2 }), 'jobHunt').leftOut.map((a) => a.id).includes('teammate'), true);
  // Pitch an Idea: 2 + 1.4 x Creativity 5 + 0.4 x Charisma 5 = 11, x1.5 at The Pitch Meeting = 16.5 -> 17.
  expect('Pitch an Idea at The Pitch Meeting', battle.previewAction(battle.createFight(hero({ creativity: 5, charisma: 5 }), 'pitchMeeting'), 'pitchIdea').damage, 17);
  // The engine picks what fits: with Creativity 8, Pitch an Idea (2 + 11.2 = 13.2, x1.5 = 19.8 -> 20)
  // beats Write Code at Knowledge 5 (9 x 0.75 = 6.75 -> 7) on turn 3 of The Pitch Meeting.
  f = battle.createFight(hero({ knowledge: 5, creativity: 8, maxEnergy: 999 }), 'pitchMeeting');
  battle.advance(f, 6);
  expect('Turn 3 at The Pitch Meeting is Pitch an Idea', `${playerLines(f)[2]?.source} ${playerLines(f)[2]?.amount}`, 'pitchIdea 20');
  // ...and passes it over where it counts less and Write Code adds more (Legacy Codebase: x1, Write Code 9 x 1.25 = 11).
  f = battle.createFight(hero({ knowledge: 5, creativity: 3, maxEnergy: 999 }), 'legacyCodebase');
  battle.advance(f, 6);
  expect('Turn 3 at The Legacy Codebase stays Write Code', playerLines(f)[2]?.source, 'writeCode');
  // Stay on Track: 3% x Discipline 5 = 15%. Entry Level (8) x 0.85 = 6.8 -> 7, so it kept 1.
  // Used on turn 1 (the boss is charging), free: Write Code still happens.
  f = battle.createFight(hero({ discipline: 5 }), 'jobHunt', { rng: always(0.99) });
  battle.advance(f, 4);
  expect('Stay on Track on turn 1, then Write Code', f.log.filter((l) => l.side === 'player').map((l) => l.kind).join(','), 'guard,hit,hit');
  expect('Entry Level after Stay on Track', f.log.find((l) => l.source === 'entryLevel')?.amount, 7);
  expect('What Stay on Track kept', f.saved.stayOnTrack, 1);
  const capped = hero({ discipline: 40 });
  capped.skills = capped.skills.filter((id) => id !== 'prioritization'); // Prioritization goes past the cap on purpose
  expect('Stay on Track caps at 40%', battle.previewAction(battle.createFight(capped, 'jobHunt'), 'stayOnTrack').amount, 40);
  expect('...Prioritization blocks 50% more: 60%', battle.previewAction(battle.createFight(hero({ discipline: 40 }), 'jobHunt'), 'stayOnTrack').amount, 60);
  // Noise-Cancelling Headphones (equipment): Stay on Track x1.25: 15 x 1.25 = 18.75 -> 19.
  expect('Stay on Track with the Headphones', battle.previewAction(battle.createFight(hero({ discipline: 5 }, null, ['headphones']), 'jobHunt'), 'stayOnTrack').amount, 19);
  // At Discipline 0 it would take 0% off, so it is never used.
  f = battle.createFight(hero({ discipline: 0, maxEnergy: 999 }), 'jobHunt');
  battle.advance(f, 20);
  expect('No Stay on Track at Discipline 0', f.log.some((l) => l.kind === 'guard'), false);
  // Mechanical Keyboard: Write Code x1.1: 9 x 1.1 = 9.9 -> 10.
  expect('Write Code with the Mechanical Keyboard', battle.nextAttack(battle.createFight(hero({ knowledge: 5 }, null, ['mechanicalKeyboard']), 'jobHunt')).damage, 10);
  // Regroup: 1.2 x Adaptability 4 = 4.8 -> 5 Energy, only under 40% Energy (20 of 60 is 33%).
  f = battle.createFight(hero({ adaptability: 4 }), 'deadline', { rng: always(0.99) });
  f.player.energy = 20;
  battle.advance(f, 2);
  expect('Regroup under 40% Energy', `${f.log.find((l) => l.kind === 'recover')?.amount},${f.player.energy}`, '5,25');
  f = battle.createFight(hero({ adaptability: 4 }), 'deadline', { rng: always(0.99) });
  battle.advance(f, 2);
  expect('No Regroup at full Energy', f.log.some((l) => l.kind === 'recover'), false);
  // Present (Public Speaking): 3 + 1.2 x Charisma 5 = 9, x1.5 at The Job Hunt = 13.5 -> 14.
  let ps = hero({ charisma: 5 });
  ps.skills.push('publicSpeaking');
  expect('Present at The Job Hunt', battle.previewAction(battle.createFight(ps, 'jobHunt'), 'present').damage, 14);
  // Game Design: Pitch an Idea +30%: 2 + 1.4 x 5 = 9, x1.3 = 11.7 -> 12 (The Job Hunt counts creative x1).
  ps = hero({ creativity: 5 });
  ps.skills.push('gameDesign');
  expect('Pitch an Idea with Game Design', battle.previewAction(battle.createFight(ps, 'jobHunt'), 'pitchIdea').damage, 12);
  // Only the actions you have: no Portfolio skill, no Show Portfolio; at most 8.
  expect('Actions without skills, Legacy Codebase', battle.createFight(hero(), 'legacyCodebase').actions.map((a) => a.id).join(','), 'writeCode,debug,pitchIdea,stayOnTrack,regroup');
  expect('...at The Job Hunt (no hands-on or creative work there)', battle.createFight(hero(), 'jobHunt').actions.map((a) => a.id).join(','), 'writeCode,stayOnTrack,regroup');

  // AI Literacy: +2 on every action per AI use. One shortcut earns it and nothing bad happens.
  f = battle.createFight(hero({ knowledge: 5, aiShortcuts: 1 }), 'techInterview', { rng: always(0.99) });
  expect('Write Code with AI Literacy, technical x1.25', battle.nextAttack(f).damage, 14); // (9 + 2) x 1.25 = 13.75
  battle.advance(f, 4);
  expect('Explain Your Code with 1 AI shortcut (no dependency)', f.log.find((l) => l.source === 'explainYourCode' && l.kind === 'hit')?.amount, 6);
  expect('AI Literacy stays on without AI Dependency', f.aiActive, true);
  // AI Dependency (hidden, from 2 shortcuts): Explain Your Code is 6 + 4 per shortcut, then AI Literacy is off. The boss acts at 4 s.
  f = battle.createFight(hero({ knowledge: 5, aiShortcuts: 2 }), 'techInterview', { rng: always(0.99) });
  expect('Write Code with AI Literacy (2 shortcuts), technical x1.25', battle.nextAttack(f).damage, 16); // (9 + 4) x 1.25 = 16.25
  battle.advance(f, 4);
  const explain = f.log.find((l) => l.source === 'explainYourCode' && l.kind === 'hit');
  expect('Explain Your Code with 2 AI shortcuts', explain?.amount, 14); // 6 + 4 x 2
  expect('The log names AI Dependency (hidden) the first time it costs you', f.log.some((l) => l.kind === 'hidden' && l.source === 'aiDependency'), true);
  if (!explain?.text.includes('your 2 AI shortcuts made it worse')) p.push('Explain Your Code log line should name the AI shortcuts');
  expect('AI Literacy is off after Explain Your Code', f.aiActive, false);
  expect('Write Code after AI Literacy is off', battle.nextAttack(f).damage, 11); // 9 x 1.25 = 11.25

  // Fundamentals: Whiteboard 9 x 0.75 = 6.75 -> 7. Halving: Entry Level 8 / 2 = 4.
  // (Fundamentals comes from five passed classes.)
  f = battle.createFight(hero({ classesPassed: 4 }), 'techInterview');
  expect('Whiteboard with four classes passed (no Fundamentals)', battle.previewBossHit(f, f.boss.attacks[0]).damage, 9);
  f = battle.createFight(hero({ classesPassed: 5 }), 'techInterview');
  expect('Whiteboard with Fundamentals', battle.previewBossHit(f, f.boss.attacks[0]).damage, 7);
  f = battle.createFight(hero({ internships: 1 }), 'jobHunt');
  expect('Entry Level halved by Real Experience', battle.previewBossHit(f, f.boss.attacks[1]).damage, 4);

  // Crunch grows +1 each use: 7, 8, 9 (hits at 4, 8 and 12 s). No Discipline, no Stay on Track.
  // Time Management (ISTJ: 25% less; Discipline 2, so Stay on Track 6% on turns 1 and 5,
  // softening the 1st and 3rd): 7 x 0.75 x 0.94 = 4.9 -> 5, 8 x 0.75 = 6, 9 x 0.75 x 0.94 = 6.3 -> 6.
  // Procrastination (INTP) makes it grow +2: 7, 9, 11.
  for (const [type, want] of [[null, '7,8,9'], ['ISTJ', '5,6,6'], ['INTP', '7,9,11']]) {
    f = battle.createFight(hero({ maxEnergy: 999, adaptability: 0 }, type), 'deadline', { rng: always(0) });
    battle.advance(f, 12);
    expect(`Crunch x3 as ${type ?? 'no personality'}`, f.log.filter((l) => l.source === 'crunch' && l.kind === 'hit').map((l) => l.amount).join(','), want);
    if (type === 'INTP') expect('The log names Procrastination (hidden) once', f.log.filter((l) => l.source === 'procrastination').length, 1);
  }

  // Teammate: first hit at 3.2 s. Clubs 2, Charisma 0: 2 damage. Active Listening
  // (INFJ) +25%, Charisma 5: (2 + 4) x 1.25 = 7.5 -> 8. Social Isolation (INTJ,
  // no friends) -10%: 6 x 0.9 = 5.4 -> 5.
  f = battle.createFight(hero({ clubs: 2 }), 'legacyCodebase');
  battle.advance(f, 3.2);
  const mate = f.log.find((l) => l.side === 'teammate');
  expect('Teammate first hit time', mate?.t, 3.2);
  expect('Teammate damage at Charisma 0', mate?.amount, 2);
  f = battle.createFight(hero({ clubs: 2, charisma: 5 }, 'INFJ'), 'legacyCodebase');
  expect('Teammate with Active Listening at Charisma 5', battle.previewAction(f, 'teammate').damage, 9); // (2 + 1.1 x 5) x 1.25, Version 1.11
  f = battle.createFight(hero({ clubs: 2, charisma: 5 }, 'INTJ'), 'pitchMeeting'); // not Legacy: INTJ's Strategic Thinking adds 8% there
  expect('Teammate with Social Isolation at Charisma 5', battle.previewAction(f, 'teammate').damage, 7);
  battle.advance(f, 3.2);
  expect('The log names Social Isolation (hidden)', f.log.some((l) => l.kind === 'hidden' && l.source === 'socialIsolation'), true);
  f = battle.createFight(hero({ clubs: 2, charisma: 5, friends: 2 }, 'INTJ'), 'pitchMeeting');
  expect('...gone after two friends', battle.previewAction(f, 'teammate').damage, 8);

  // Strategic Thinking (INTJ): +8% in the Technical Interview, not at the Job Hunt.
  // Write Code at Knowledge 5: 3 + 6 = 9, x1.25 weak spot x1.08 = 12.15 -> 12.
  expect('Strategic Thinking in the Technical Interview', battle.nextAttack(battle.createFight(hero({ knowledge: 5 }, 'INTJ'), 'techInterview')).damage, 12);
  expect('...without it', battle.nextAttack(battle.createFight(hero({ knowledge: 5 }), 'techInterview')).damage, 11);
  // Composure (ESTP): +20% only under 30% Energy. Write Code at Knowledge 5 = 9.
  f = battle.createFight(hero({ knowledge: 5, experience: 0, maxEnergy: 100 }, 'ESTP'), 'deadline');
  expect('Composure at full Energy', battle.nextAttack(f).damage, 9);
  f.player.energy = 20;
  expect('Composure under 30% Energy', battle.nextAttack(f).damage, 11); // 10.8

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
  expect('Rubber Duck: 40 damage', f.foe.health, byId(data.bosses, 'jobHunt').health - 40);
  expect('Used items are gone', f.items.length, 0);
  f = battle.createFight(hero({}, 'ISFP', ['energyDrink']), 'jobHunt');
  f.player.energy = f.player.maxEnergy - 4;
  battle.useItem(f, 'energyDrink');
  expect('An Energy Drink never goes over max Energy', f.player.energy, f.player.maxEnergy);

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

  // After a win: 40% Energy back (of max), +3 money, next boss.
  const s = hero({ knowledge: 40 });
  f = battle.createFight(s, 'jobHunt', { rng: always(0) });
  battle.runToEnd(f);
  const energyLeft = f.player.energy;
  const money = s.stats.money;
  career.finishFight(s, f);
  expect('After a win: Energy', s.stats.energy, Math.min(60, energyLeft + 24));
  expect('After a win: the signing bonus, then the next round starts with a paycheck', s.stats.money, money + byId(data.bosses, 'jobHunt').reward.effect.money + career.paycheckAmount(s));
  // The Technical Interview's reward: Knowledge +1 (the reward is what bosses.js says).
  const rs = hero({ knowledge: 30, maxEnergy: 999 });
  rs.career.bossIndex = 1;
  f = battle.createFight(rs, 'techInterview', { rng: always(0) });
  battle.runToEnd(f);
  const out = career.finishFight(rs, f);
  expect('Reward: Knowledge +1', `${rs.stats.knowledge - 30},${out.reward?.gained.knowledge}`, '1,1');
  expect('After a win: next boss', career.currentBoss(s), 'techInterview');

  // Endings by the final Score (Version 1.8): 700,000+ best, 400,000+ neutral.
  for (const [points, finance, want] of [[600000, 'middleClass', 'best'], [599999, 'middleClass', 'neutral'], [400000, 'middleClass', 'neutral'], [399999, 'middleClass', 'bad'], [0, 'middleClass', 'bad'], [500000, 'poor', 'best'], [700000, 'onePercent', 'neutral'], [710000, 'onePercent', 'best']]) {
    const e = hero();
    e.character.finance = finance;
    e.career.bossIndex = 5;
    e.score = [{ id: 'gameCompleted', points, round: null }];
    expect(`Ending at ${points} (${finance})`, career.finalEnding(e)?.id, want);
  }

  // 2000 random fights: every fight ends, nothing goes below 0, the log explains every hit.
  const rng = makeRng(1);
  const bossIds = data.bosses.map((b) => b.id);
  for (let n = 0; n < 2000; n++) {
    const r = (max) => Math.floor(rng() * (max + 1));
    const h = hero(
      { knowledge: r(12), projects: r(10), charisma: r(10), gpa: [2, 2.2, 2.5, 3, 3.5, 4][r(5)], classesPassed: r(10), friends: r(2), experience: r(8), discipline: r(8), creativity: r(8), adaptability: r(8), maxEnergy: 50 + r(40), clubs: r(3), internships: r(1), users: r(2), aiShortcuts: r(4) },
      data.personalityTypes[n % 16].code,
      [...['coffee', 'rubberDuck', 'mentorCall'].slice(0, r(3)), ...['mechanicalKeyboard', 'headphones', 'drawingTablet'].slice(0, r(3))],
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
    const w = whyFor(h, fight, { rng });
    const why = JSON.stringify(w);
    if (why.includes('undefined') || why.includes('NaN')) p.push(`random fight ${n}: the "why" card has a broken sentence`);
    if (w.dealt.some((d) => !d.from)) p.push(`random fight ${n}: a "why" card row doesn't name the skill behind it`);
    if (fight.result === 'won' && !w.reward?.lines.length) p.push(`random fight ${n}: a win with no reward lines`);
    // A hidden condition that costs something is named in the log, and only once.
    const notes = fight.log.filter((l) => l.kind === 'hidden').map((l) => l.source);
    if (new Set(notes).size !== notes.length) p.push(`random fight ${n}: a hidden condition was named twice`);
    if (fight.attacks.length + fight.supports.length + (fight.teammate ? 1 : 0) !== fight.actions.length) p.push(`random fight ${n}: an action is neither attack, support nor ally`);
  }

  check('Fight rules: exact-number checks, plus 2000 random fights and their "why" cards', [...new Set(p)]);
}

// ---------------------------------------------------------------- the High Score System (Version 1.8)
{
  const p = [];
  const expect = (what, got, want) => {
    if (got !== want) p.push(`${what}: got ${got}, expected ${want}`);
  };
  const pts = (s, id) => s.score.filter((l) => l.id === id).reduce((a, l) => a + l.points, 0);
  const def = (id) => byId(data.score.lines, id);

  // The data: every line is written somewhere in the game, every tier has a multiplier,
  // the rare skills exist, every round has its two star bars.
  const engineDir = new URL('../src/engine/', import.meta.url);
  const src = readdirSync(engineDir).map((f) => readFileSync(new URL(f, engineDir), 'utf8')).join('\n');
  for (const l of data.score.lines) {
    if (!src.includes(`'${l.id}'`)) p.push(`score line ${l.id}: nothing in src/engine writes it`);
    if (!Number.isFinite(l.points)) p.push(`score line ${l.id}: no points`);
  }
  for (const t of data.financeTiers) if (!(data.score.multiplier[t.id] > 0)) p.push(`${t.id}: no Score multiplier`);
  for (const id of data.score.rareSkills) if (!data.skills.some((k) => k.id === id)) p.push(`rare skill ${id}: no such skill`);
  for (let n = 1; n <= data.sharedLadder.length + 1; n++) {
    const r = data.score.roundStars.find((x) => x.round === n);
    if (!r) p.push(`round ${n}: no star bars`);
    else if (!(r.great < r.exceptional)) p.push(`round ${n}: the 2-star bar must be under the 3-star bar`);
  }

  const run = (finance = 'middleClass') => {
    const s = createState({ finance });
    s.phase = 'college';
    college.startYear(s);
    return s;
  };

  // Caps: an attribute counts 12 times, then nothing (studying the same thing again stops paying).
  let s = run();
  for (let i = 0; i < 30; i++) score.recordAttributeGains(s, { knowledge: 1 }, 'test');
  const cap = def('attributeUp').cap;
  expect('Knowledge raised 30 times', pts(s, 'attributeUp'), cap * def('attributeUp').points);
  score.recordAttributeGains(s, { charisma: 1 });
  expect('...another attribute still counts', pts(s, 'attributeUp'), (cap + 1) * def('attributeUp').points);
  expect('...the extra lines are still written down', s.score.filter((l) => l.id === 'attributeUp').length, 31);
  // Events: at most 4 a year count.
  for (let i = 0; i < 6; i++) score.record(s, 'eventAnswered', 'test');
  expect('Six events in a year', pts(s, 'eventAnswered'), 4 * def('eventAnswered').points);
  s.college.year = 2;
  score.record(s, 'eventAnswered', 'test');
  expect('...and the next year counts again', pts(s, 'eventAnswered'), 5 * def('eventAnswered').points);
  // A hidden condition cleared counts once, however often it comes back and clears.
  for (let i = 0; i < 3; i++) score.record(s, 'conditionCleared', 'Procrastination', { key: 'procrastination' });
  expect('Procrastination cleared three times', pts(s, 'conditionCleared'), def('conditionCleared').points);

  // Skills: an exceptional one is worth more; a lost one costs once.
  s = run();
  skills.gainSkill(s, 'realExperience');
  skills.gainSkill(s, 'networking');
  expect('Real Experience is exceptional', pts(s, 'skillGainedRare'), def('skillGainedRare').points);
  expect('Networking is ordinary', pts(s, 'skillGained'), def('skillGained').points);
  college.applyEffect(s, { projects: 1 });
  for (let i = 0; i < 3; i++) {
    skills.loseSkill(s, 'portfolio');
    college.applyEffect(s, { projects: 1 });
  }
  expect('Portfolio lost three times costs once', pts(s, 'skillLost'), def('skillLost').points);
  expect('...and is earned once', s.score.filter((l) => l.id === 'skillGained' && l.points).length, 2);
  // A class: passed once, even if it shows up twice.
  score.record(s, 'classPassed', 'Intro', { key: 'introProgramming' });
  score.record(s, 'classPassed', 'Intro', { key: 'introProgramming' });
  expect('A class passed counts once', pts(s, 'classPassed'), def('classPassed').points);
  // Running out of Energy in college: -1,000, once a year.
  s = run();
  college.applyEffect(s, { energy: -999 });
  college.applyEffect(s, { energy: 5 });
  college.applyEffect(s, { energy: -999 });
  expect('Out of Energy twice in a year', pts(s, 'energyEmpty'), def('energyEmpty').points);

  // The final Score: the multiplier at the end, then 0 to 999,999.
  for (const [finance, raw, want] of [['poor', 100000, 150000], ['workingClass', 100000, 125000], ['middleClass', 100000, 100000], ['upperClass', 100000, 90000], ['onePercent', 100000, 85000], ['poor', 800000, 999999], ['middleClass', -5000, 0]]) {
    s = run(finance);
    s.score = [{ id: 'gameCompleted', points: raw }];
    expect(`Final Score ${finance} ${raw}`, score.finalScore(s), want);
  }

  // Stars from the round's Score: a won fight adds its own lines first.
  const bars = data.score.roundStars[0];
  expect('Stars at the bars', [bars.exceptional, bars.exceptional - 1, bars.great, bars.great - 1, 0].map((n) => score.starsForRound(1, n)).join(','), '3,2,2,1,1');
  const fake = (energy, time) => ({ result: 'won', boss: byId(data.bosses, 'jobHunt'), player: { energy, maxEnergy: 100 }, time });
  const lines = score.fightLines(fake(60, 35));
  expect('A win: its lines', lines.map((l) => `${l.id}:${l.amount}`).join(','), `bossBeaten:1,fightEnergy:60,fightSpeed:${data.score.parSeconds - 35}`);
  const winPoints = def('bossBeaten').points + 60 * def('fightEnergy').points + (data.score.parSeconds - 35) * def('fightSpeed').points;
  s = run();
  career.startCareer(s);
  expect("A round's Score with only the win", score.fightRating(s, fake(60, 35)).points, winPoints);
  expect('A lost fight has no stars', score.fightStars(s, { ...fake(0, 50), result: 'lost' }), 0);
  // Enough this round for 3 stars: the rating's bonus, and Employer Recognition the first time.
  s.score.push({ id: 'gameCompleted', points: bars.exceptional, round: 1 });
  expect('3 stars', score.fightStars(s, fake(60, 35)), 3);
  s.stats.knowledge = 40;
  s.stats.energy = s.stats.maxEnergy;
  const strong = battle.createFight(s, 'jobHunt', { rng: () => 0 });
  battle.runToEnd(strong);
  const out = career.finishFight(s, strong);
  expect('...finishFight gives 3 stars', `${out.stars},${s.career.stars[0]}`, '3,3');
  expect('...with the Exceptional bonus', pts(s, 'ratingExceptional'), def('ratingExceptional').points);
  expect('...and Employer Recognition', skills.hasSkill(s, 'employerRecognition'), true);
  expect('...and the "why" card agrees', whyFor(s, strong).stars === undefined, false);

  // The report adds up: college, then the rounds.
  s = run();
  score.record(s, 'graduated');
  career.startCareer(s);
  score.record(s, 'eventAnswered', 'x');
  const rep = score.scoreReport(s);
  expect('Report: college and round 1', `${rep.college},${rep.rounds[0].points}`, `${def('graduated').points},${def('eventAnswered').points}`);
  expect('Report: the raw Score', rep.raw, def('graduated').points + def('eventAnswered').points);

  check('High Score System (Version 1.8): points, caps, multiplier, stars from the round, endings', p);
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

// ---------------------------------------------------------------- Version 1.9: the new skills
// Each new kind of effect with exact numbers, worked out by hand from
// data/skills.js. Skills are pushed straight into s.skills, so only the effect is tested.
{
  const p = [];
  const expect = (what, got, want) => {
    if (got !== want) p.push(`${what}: got ${got}, expected ${want}`);
  };
  const run = (label, fn) => {
    try { fn(); } catch (e) { p.push(`${label}: stopped with an error: ${e.message}`); }
  };
  const student = (choices = {}) => {
    const s = createState(choices);
    s.phase = 'college';
    college.startYear(s);
    return s;
  };
  const worker = (stats = {}, skillsHeld = []) => {
    const s = createState({});
    for (const [k, v] of Object.entries(stats)) (k in s.counters ? s.counters : s.stats)[k] = v;
    s.skills.push(...skillsHeld);
    career.startCareer(s);
    return s;
  };
  const fightWith = (stats, skillsHeld, bossId) => {
    const s = worker(stats, skillsHeld);
    return battle.createFight(s, bossId, { rng: () => 0 });
  };
  const act = (id) => byId(data.activities, id);

  run('college skills', () => {
    // Effective Studying: +1 on every class roll, and at the Library.
    let s = student();
    const before = college.rollBonus(s, act('discreteMath')).total;
    s.skills.push('effectiveStudying');
    expect('Effective Studying: +1 on a class', college.rollBonus(s, act('discreteMath')).total, before + 1);
    expect('...and at the Library', college.rollBonus(s, byId(data.prepActivities, 'readDocs')).total, 1);
    // Study Group: a failing grade becomes a D once a year. Calculus, a 1 on a d8:
    // 1/8 x 4 = 0.5, an F. Then Discrete Mathematics, a 1 on a d12: 0.33 -> 0.5.
    s = student();
    s.skills.push('studyGroup');
    college.doActivity(s, 'calculus', loaded(8, 1));
    expect('Study Group: a D, not an F', s.college.classes.at(-1).grade, 1);
    college.doActivity(s, 'discreteMath', loaded(12, 1));
    expect('...only once a year', s.college.classes.at(-1).grade, 0.5);
    // Academic Planning: a failed class passed later no longer counts.
    s = student();
    s.college.classes = [{ id: 'calculus', grade: 0.5, year: 1, passed: false }, { id: 'calculus', grade: 3, year: 2, passed: true }];
    expect('Without Academic Planning both grades count', college.gpa(s), 1.75);
    s.skills.push('academicPlanning');
    expect('With it, only the pass', college.gpa(s), 3);
    // Prototyping: a failed project still leaves a Rough one (d6, a 1 is a Failure).
    s = student();
    s.skills = ['prototyping']; // no Programming, so the roll is the die alone
    let done = college.doActivity(s, 'personalWebsite', loaded(6, 1));
    expect('Prototyping: a failed project is Rough', `${done.outcome.id},${done.project?.quality}`, 'failure,poor');
    // User Experience Design: a Satisfactory project finds users.
    s = student();
    s.stats.knowledge = 0;
    s.skills.push('uxDesign');
    done = college.doActivity(s, 'personalWebsite', loaded(6, 3));
    expect('UX Design: a Satisfactory project finds users', `${done.outcome.id},${done.project.users}`, 'satisfactory,1');
    // Tutoring: Private Tutor pays $300, +$100 per 4 Knowledge (Knowledge 9: +2).
    s = student();
    s.stats.knowledge = 9;
    s.skills.push('tutoring');
    expect('Tutoring: Private Tutor pays $500 at Knowledge 9', college.activityStatus(s, act('privateTutor')).money, 5);
    // Automation: jobs cost 2 less Energy (Dining Hall: -6).
    s.skills.push('automation');
    expect('Automation: the Dining Hall costs 4 Energy', college.activityStatus(s, act('diningHall')).energy, -4);
    // Financial Aid: Poor and Working Class start with it; a paid activity costs $100 less.
    expect('Financial Aid: Robotics Club costs nothing for Poor', college.activityStatus(student({ finance: 'poor' }), act('roboticsClub')).money, 0);
    expect('...Day Off still $100 for Middle Class', college.activityStatus(student(), act('dayOff')).money, -1);
    // Scholarship Recipient: GPA 3.5 with two classes; +$200 a year; lost under 3.0.
    s = student();
    s.college.classes = classRecords(3.5, 2);
    college.applyEffect(s, {});
    expect('Scholarship Recipient: earned at 3.5', skills.hasSkill(s, 'scholarshipRecipient'), true);
    const money = s.stats.money;
    college.finishYear(s);
    expect('...+$200 when the next year starts (and Middle Class family $100)', s.stats.money, money + 2 + 1);
    s.college.classes.push({ id: 'calculus', grade: 0, year: 2, passed: false }, { id: 'calculus', grade: 0, year: 2, passed: false });
    college.applyEffect(s, {});
    expect('...lost when the GPA drops under 3.0', skills.hasSkill(s, 'scholarshipRecipient'), false);
    // Another way in (`or`): Leadership from Student Government twice, and it scores.
    s = student({ type: 'INTJ' });
    college.doActivity(s, 'studentGovernment', loaded(6, 6));
    college.finishYear(s);
    college.doActivity(s, 'studentGovernment', loaded(6, 6));
    expect('Leadership: Student Government twice', skills.hasSkill(s, 'leadership'), true);
    expect('...and it scores (not a starting skill for an INTJ)', s.score.some((l) => l.id === 'skillGained' && l.key === 'leadership'), true);
    // A starting personality skill doesn't score.
    s = student({ type: 'ENTJ' });
    expect('A starting skill does not score', s.score.some((l) => l.key === 'leadership'), false);
    // City activities count toward "done": Meal Preparation from cooking twice.
    s = worker();
    career.doPrepActivity(s, 'cook', null, () => 0.99);
    career.doPrepActivity(s, 'cook', null, () => 0.99);
    expect('Meal Preparation: Cook a real meal twice in the city', skills.hasSkill(s, 'mealPreparation'), true);
  });

  run('city skills', () => {
    // Financial Literacy: +$100 per $500 held, at most $200, as a round starts.
    let s = worker({ money: 12 }, ['financialLiteracy']);
    const got = s.career.round.news.find((n) => n.skill === 'financialLiteracy');
    expect('Financial Literacy: $1,200 earns $200', got?.money, 2);
    // Close Friendship: start a round under half Energy: +15% of max.
    s = worker({}, ['closeFriendship']);
    s.stats.energy = 10;
    const news = career.beginRound(s);
    expect('Close Friendship: +15% of max Energy', news.find((n) => n.skill === 'closeFriendship')?.energy, Math.round(0.15 * s.stats.maxEnergy));
    // Professional Mentor: a Mentor Call each round, not two.
    s = worker({}, ['professionalMentor']);
    expect('Professional Mentor: a Mentor Call', s.career.items.filter((i) => i === 'mentorCall').length, 1);
    career.beginRound(s);
    expect('...never two', s.career.items.filter((i) => i === 'mentorCall').length, 1);
    // Entrepreneurship: its activity only with the skill, once a round.
    s = worker({ projects: 2 });
    expect('Pitch for funding: hidden without the skill', career.placeActivities(s, 'careerCenter').some((a) => a.id === 'pitchFunding'), false);
    s.skills.push('entrepreneurship');
    career.doPrepActivity(s, 'pitchFunding', null, () => 0.99);
    expect('...once per Round', career.prepActivityStatus(s, career.prepActivityById('pitchFunding')).why, 'Once per Round');
    // Resourcefulness: the rent is $100 less when you are short, once a round.
    s = worker({ money: 2 }, ['resourcefulness']);
    expect('Resourcefulness: rent $200 when short', career.rentStatus(s).amount, 2);
    s.stats.money = 5;
    expect('...$300 when you can pay', career.rentStatus(s).amount, 3);
    // Meal Preparation: food gives 3 more Energy.
    s = worker({}, ['mealPreparation']);
    expect('Meal Preparation: a Sandwich gives 15', career.prepItemEffect(s, 'sandwich').energy, 15);
    expect('...an Energy Drink is not food', career.prepItemEffect(s, 'energyDrink').energy, 10);
  });

  run('fight skills', () => {
    const boss = (f, id) => f.boss.attacks.find((a) => a.id === id);
    // Algorithms: Whiteboard Problem 9 x 0.65 = 5.85 -> 6.
    let f = fightWith({}, ['algorithms'], 'techInterview');
    expect('Algorithms: Whiteboard Problem costs 6', battle.previewBossHit(f, boss(f, 'whiteboard')).damage, 6);
    expect('...Explain Your Code is untouched', battle.previewBossHit(f, boss(f, 'explainYourCode')).damage, 6);
    // Scope Management: Scope Creep heals 25 x 0.5 = 12.5 -> 13.
    f = fightWith({}, ['scopeManagement'], 'deadline');
    expect('Scope Management: Scope Creep heals 13', battle.previewBossHit(f, boss(f, 'scopeCreep')).heal, 13);
    // Productivity: your bar fills 6% faster.
    f = fightWith({}, ['productivity'], 'jobHunt');
    expect('Productivity: 2.0 s becomes 1.89 s', f.player.interval.toFixed(2), '1.89');
    // Brainstorming: Pitch an Idea every 2nd turn.
    f = fightWith({ creativity: 5 }, ['brainstorming'], 'deadline');
    expect('Brainstorming: Pitch an Idea every 2 turns', f.every.pitchIdea, 2);
    // Open Mindedness: The Deadline counts creative x0.75; with it x0.9.
    f = fightWith({ creativity: 5 }, ['openMindedness'], 'deadline');
    expect('Open Mindedness: creative counts x0.9', battle.previewAction(f, 'pitchIdea').parts.find((x) => x.fit)?.x, 0.9);
    // Product Launch: Show Portfolio +2 per project with users (3 users: +6).
    const without = worker({ projects: 2, users: 3 }, ['portfolio']);
    without.skills = without.skills.filter((id) => id !== 'productLaunch'); // three users earn it by themselves
    const a = battle.previewAction(battle.createFight(without, 'jobHunt'), 'showPortfolio').damage;
    const b = battle.previewAction(fightWith({ projects: 2, users: 3 }, ['portfolio', 'productLaunch'], 'jobHunt'), 'showPortfolio').damage;
    expect('Product Launch: +6 before x1.5 (= +9)', b - a, 9);
    // Research: Look It Up joins the fight.
    f = fightWith({ knowledge: 5, discipline: 5 }, ['research'], 'legacyCodebase');
    expect('Research: Look It Up is in the fight', f.actions.some((x) => x.id === 'lookItUp'), true);
    expect('...2 + 0.8 x 5 + 1.2 x 5 = 12, x1.25 technical = 15', battle.previewAction(f, 'lookItUp').damage, 15);
    // Project Management: Crunch grows half as fast (7 + 4 - 2 after 4 uses = 9).
    f = fightWith({}, ['projectManagement'], 'deadline');
    f.foe.uses.crunch = 4;
    expect('Project Management: Crunch after 4 uses costs 9', battle.previewBossHit(f, boss(f, 'crunch')).damage, 9);
    // Perseverance: after a win, +1 to the lowest attribute.
    const s = worker({ knowledge: 30, charisma: 3, experience: 3, discipline: 3, creativity: 3, adaptability: 0, maxEnergy: 300 }, ['perseverance']);
    f = battle.createFight(s, 'jobHunt');
    battle.runToEnd(f);
    expect('Perseverance: Adaptability +1 after the win', battle.rewardFor(s, f)?.effect.adaptability, 1);
  });
  check('Skills (Version 1.9): the new effects, with exact numbers', p);
}

// ---------------------------------------------------------------- tutorial notes (Version 1.11)
{
  const p = [];
  const pages = new Set(data.dictionary.rulebook.map((r) => r.id));
  if (data.tutorial.length !== 16) p.push(`${data.tutorial.length} notes; the design has 16 moments`);
  p.push(...duplicates(data.tutorial, 'tutorial'));
  for (const n of data.tutorial) {
    if (!n.title || !n.text) p.push(`${n.id}: needs a title and a text`);
    if (n.text.length > 200) p.push(`${n.id}: ${n.text.length} characters; keep a note under 200`);
    if (n.page && !pages.has(n.page)) p.push(`${n.id}: Rulebook page "${n.page}" doesn't exist`);
  }
  // Every note is called somewhere, and every call names a real note.
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.js') ? [`${dir}/${e.name}`] : []));
  const src = fileURLToPath(new URL('../src', import.meta.url));
  const called = new Set(walk(src).flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/\btip\('(\w+)'/g)].map((m) => m[1])));
  for (const n of data.tutorial) if (!called.has(n.id)) p.push(`${n.id}: no screen calls tip('${n.id}')`);
  for (const id of called) if (!data.tutorial.some((n) => n.id === id)) p.push(`tip('${id}') is called but there is no such note`);
  check(`Tutorial notes: ${data.tutorial.length}, each short, each with a Rulebook page, each shown somewhere`, p);
}

// ---------------------------------------------------------------- facts in a run (Version 1.10)
{
  const p = [];
  const expect = (what, got, want) => {
    if (got !== want) p.push(`${what}: got ${got}, expected ${want}`);
  };
  const s = createState({ type: 'INTJ' });
  expect('The first fact not seen yet', factsEngine.pickFact(s, ['EDU01', 'EDU02']), 'EDU01');
  expect('...then the next one', factsEngine.pickFact(s, ['EDU01', 'EDU02']), 'EDU02');
  expect('...then none (no repeats)', factsEngine.pickFact(s, ['EDU01', 'EDU02']), null);
  expect('...unless a repeat is allowed', factsEngine.pickFact(s, ['EDU01', 'EDU02'], { repeat: true }), 'EDU01');
  expect('An event with no facts shows none', factsEngine.pickFact(s, { facts: [] }), null);
  expect('A direct quote is labelled as one', factsEngine.factView('GAME03').label, 'Direct quote');
  // A whole careful college: no fact shown twice by events and activities (their log keeps each one's fact).
  let run = null;
  for (let seed = 7; seed < 20; seed++) {
    run = createState({ type: 'ENFP', interest: 'games' });
    run.phase = 'college';
    const rng = makeRng(seed);
    while (run.phase === 'college' && !run.college.failed) autoYear(run, CAREFUL_PLAN[run.college.year - 1], rng);
    if (!run.college.failed) break;
  }
  const shown = run.college.log.map((x) => x.fact).filter(Boolean);
  expect('A college shows some facts', shown.length > 3, true);
  expect('...never the same one twice', new Set(shown).size, shown.length);
  expect('...and remembers them', shown.every((id) => run.factsSeen.includes(id)), true);
  // The "why" card: the same fact on both calls for one fight.
  const g = createState({ type: 'INTJ' });
  career.startCareer(g);
  const fight = battle.createFight(g, career.currentBoss(g));
  battle.runToEnd(fight);
  expect('The "why" card keeps its fact', whyFor(g, fight).fact.id, whyFor(g, fight).fact.id);
  expect('...one of the boss facts', byId(data.bosses, career.currentBoss(g)).facts.includes(whyFor(g, fight).fact.id), true);
  check('Facts in a run (Version 1.10): each shown once where it can be, the "why" card stable', p);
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
