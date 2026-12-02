/*
  Fight rules (PLAN.md section 8). Pure logic: no browser code, so the
  simulator (`npm run sim`) and `npm run check` can run thousands of fights
  in Node, and the Stage 5 fight screen only has to draw what this returns.

  How a fight works:
    Three charge bars fill over time: you (every 2.0 s), the boss (4.0 s) and,
    if you have one, your Teammate (3.2 s). When a bar fills, that side acts
    and its bar starts again from empty. The fight ends when your Energy or
    the boss's health hits 0.

  Use:
    const f = createFight(state, 'jobHunt', { rng });
    advance(f, 0.016)      move the clock forward (the screen calls this every frame;
                           2x speed just passes twice the time). Returns new log lines.
    useItem(f, 'coffee')   use a carried item (the only thing the player can do)
    runToEnd(f)            play the rest at once ("skip to end", and the simulator)
    summary(f)             result, stars, and damage per ability and per attack
                           (for the "why" card)

  Log lines: { t, side, source, kind, amount, text, plain?, parts? }. `parts` lists the
  reasons behind a hit's number (as in previewPlayerHit), so the fight screen
  can show them as small chips under the sentence (added in Stage 5).

  Rules the plan left open, decided in Stage 4 (written in PLAN.md section 8):
    - The boss picks each attack at random (50/50), as soon as its bar starts
      filling, so the screen can show what it is charging. This is the only luck
      in a fight.
    - Show Portfolio replaces Write Code on your 3rd, 6th, 9th... action, when
      it would add more (a skill never makes things worse; Version 1.2).
    - Teammate hits are not "your actions": they don't count for Show Portfolio,
      User Feedback or Real Experience's double first hit.
    - Damage: the action's damage, plus flat bonuses (AI Literacy, User Feedback),
      times the multipliers (weak spot, Real Experience, Thinking, double first
      hit), rounded to a whole number. Percentage bonuses apply to the Teammate too.
    - User Feedback: first action +0, then +1, +2 ... up to +8.
    - Boss health changes add up: Probation +30% and Referral -25% = +5%.
    - Mentor Call blocks the next attack that would do damage (not a heal).
    - If two bars fill at the same moment: you, then your Teammate, then the boss.
    - An attack that disables AI Literacy hits first, then turns it off, and
      only if you carry the hidden condition AI Dependency.

  Since Version 1.2 the fight reads SKILLS (data/skills.js): `f.has` is the set
  of skill ids you hold, and a hit's `source` is the id of the skill whose
  action it was ('programming' for Write Code). Version 1.6 rebuilds the fight
  around skills properly.
    - A fight that passes FIGHT.stallSeconds ends as "stalled" (counts as a loss).
*/

import { data, byId } from '../data/index.js';
import { hiddenStacks } from './skills.js';

const EPS = 1e-9;

// ---------------------------------------------------------------- setup

// The simple percentage effects of your skills and hidden conditions, as one
// list: { ...effect, label }. Skills with their own rule below (Real Experience,
// User Feedback, Fundamentals, AI Literacy, meter changes) are not in it.
//   damageBonusPct + bosses    your side adds more in those fights (Strategic Thinking)
//   damageTakenPct + bosses    attacks cost you less there (Time Management)
//   teammateDamagePct          the Teammate adds more or less (Active Listening, Social Isolation)
//   actionBonusPct + skill     that skill's action adds more (Creative Problem Solving)
//   lowEnergyBonusPct + belowPct   your side adds more while Energy is low (Composure)
//   attackGrows                an attack grows faster (Procrastination)
const OWN_RULE = new Set(['realExperience', 'userFeedback', 'fundamentals', 'aiLiteracy']);
function bonuses(s) {
  const fromSkills = s.skills
    .filter((id) => !OWN_RULE.has(id))
    .map((id) => ({ e: skillOf(id).battle?.effect, label: skillOf(id).name, skill: id }));
  const fromHidden = s.hidden.map((h) => {
    const def = byId(data.hiddenConditions, h.id);
    return { e: def.battle, label: def.name, hidden: h.id };
  });
  return [...fromSkills, ...fromHidden]
    .filter((x) => x.e && x.e.kind !== 'bossHealth' && !x.e.disablesSkill)
    .map((x) => ({ ...x.e, label: x.label, skill: x.skill, hidden: x.hidden }));
}

// Boss health after Referral, Probation and anything else with a bossHealth effect.
export function bossStartHealth(s, boss) {
  const changes = [];
  // Skills (Professional Referral, Academic Honors) and hidden conditions
  // (Poor Academic Record) that change where the meter starts.
  const sources = [
    ...s.skills.map((id) => ({ entry: skillOf(id), e: skillOf(id).battle?.effect })),
    ...s.hidden.map((h) => ({ entry: byId(data.hiddenConditions, h.id), e: byId(data.hiddenConditions, h.id).battle })),
  ];
  for (const { entry, e } of sources) {
    if (e?.kind === 'bossHealth' && e.bosses.includes(boss.id)) {
      changes.push({ id: entry.id, name: entry.name, pct: e.bossHealthPct });
    }
  }
  const pct = changes.reduce((sum, c) => sum + c.pct, 0);
  return { health: Math.round(boss.health * (1 + pct / 100)), changes };
}

/*
  Start a fight against bossId with the player in state `s`.
  Nothing in `s` changes during the fight; career.finishFight() copies the
  Energy and items left back into the state afterwards.
*/
export function createFight(s, bossId, { rng = Math.random } = {}) {
  const boss = byId(data.bosses, bossId);
  const has = new Set(s.skills);
  const hp = bossStartHealth(s, boss);
  const fight = {
    boss,
    rng,
    time: 0,
    over: false,
    result: null, // 'won' | 'lost' | 'stalled'
    has, // ids of the skills you hold
    aiDependency: hiddenStacks(s, 'aiDependency'), // hidden condition: AI shortcuts, once there are 2+
    stats: { ...s.stats },
    counters: { ...s.counters },
    bonuses: bonuses(s),
    items: s.career.items.filter((id) => byId(data.items, id).effect), // the ones a fight can use
    healthChanges: hp.changes,

    player: {
      energy: Math.min(s.stats.energy, s.stats.maxEnergy),
      startEnergy: Math.min(s.stats.energy, s.stats.maxEnergy),
      maxEnergy: s.stats.maxEnergy,
      charge: 0, // seconds of charge so far
      interval: data.fight.playerInterval,
      actions: 0, // how many actions you have taken
      coffeeLeft: 0, // actions left that charge twice as fast
    },
    foe: {
      health: hp.health,
      maxHealth: hp.health,
      charge: 0,
      // Adaptability makes the other side's bar fill more slowly (TEMPORARY until 1.6).
      interval: data.fight.bossInterval * pct(attributePct(s.stats, 'adaptability')),
      next: null, // the attack it is charging
      uses: {}, // attack id -> times used (for Crunch)
    },
    teammate: has.has('teamwork')
      ? { charge: 0, interval: data.fight.teammateInterval }
      : null,

    aiActive: has.has('aiLiteracy'), // AI Literacy can be switched off mid-fight
    blockNext: false,

    log: [], // every line, in order
    dealt: {}, // source id -> damage dealt
    taken: {}, // attack id -> damage taken
    hits: { dealt: {}, taken: {} }, // how many times each happened
  };
  pickNextAttack(fight);
  return fight;
}

function pickNextAttack(f) {
  const list = f.boss.attacks;
  f.foe.next = list[Math.floor(f.rng() * list.length)];
}

// ---------------------------------------------------------------- damage math

const pct = (n) => 1 + n / 100;
const round = (n) => Math.round(n);

// TEMPORARY (until Version 1.6): the percentage an attribute gives in a fight,
// per point and capped (data/stats.js ATTRIBUTE_BATTLE). 0 if it has none.
function attributePct(stats, key) {
  const rule = data.attributeBattle[key];
  if (!rule) return 0;
  return Math.min(rule.cap, rule.pct * (stats[key] ?? 0));
}

// The base of an action's hit: base + per x stat, plus any extra attributes
// (Show Portfolio adds 0.5 x Creativity).
function baseDamage(f, d) {
  let damage = d.base + d.per * statValue(f, d.stat);
  for (const [key, per] of Object.entries(d.plus ?? {})) damage += per * statValue(f, key);
  return damage;
}

function skillOf(id) {
  return byId(data.skills, id);
}
const actionOf = (id) => skillOf(id).battle.action;
const effectOf = (id) => skillOf(id).battle.effect;

function statValue(f, key) {
  return key in f.counters ? f.counters[key] : f.stats[key];
}

// Multipliers that apply to everything your side deals (you and the Teammate).
function sideMultipliers(f) {
  const out = [];
  if (f.has.has('realExperience')) {
    out.push({ label: 'Real Experience', x: pct(effectOf('realExperience').damageBonusPct) });
  }
  const exp = attributePct(f.stats, 'experience');
  if (exp) out.push({ label: 'Experience', x: pct(exp) });
  for (const b of f.bonuses) {
    if (b.damageBonusPct && (!b.bosses || b.bosses.includes(f.boss.id))) {
      out.push({ label: b.label, x: pct(b.damageBonusPct) });
    }
    if (b.lowEnergyBonusPct && f.player.energy < (b.belowPct / 100) * f.player.maxEnergy) {
      out.push({ label: b.label, x: pct(b.lowEnergyBonusPct) });
    }
  }
  return out;
}

function weakSpot(f, skillId) {
  const w = f.boss.weakTo;
  return w && w.skill === skillId ? [{ label: 'weak spot', x: w.multiplier }] : [];
}

/*
  What your next action would be and how hard it would hit, without doing it.
  Returns { skill, action, damage, parts } where `action` is the skill's battle
  action ({ name: 'Write Code', ... }) and parts explain the number, e.g.
  [{ label: 'AI Literacy', add: 3 }, { label: 'weak spot', x: 1.25 }].
  only: 'programming' | 'portfolio' asks for that action whatever the turn is.
*/
export function previewPlayerHit(f, only = null) {
  const n = f.player.actions + 1;
  if (only) return hitWith(f, only, n);
  const code = hitWith(f, 'programming', n);
  // Every third action shows the portfolio instead, when that adds more.
  if (f.has.has('portfolio') && n % actionOf('portfolio').everyNthAction === 0) {
    const show = hitWith(f, 'portfolio', n);
    if (show.damage > code.damage) return show;
  }
  return code;
}

// Your n-th action, done with this skill's action.
function hitWith(f, skillId, n) {
  const skill = skillOf(skillId);
  const action = skill.battle.action;
  let damage = baseDamage(f, action.damage);
  const parts = [];

  if (f.aiActive) {
    const e = effectOf('aiLiteracy');
    const add = Math.min(e.cap, e.damagePerUse * (f.counters.aiShortcuts + f.counters.aiLessons));
    if (add) parts.push({ label: 'AI Literacy', add });
  }
  if (f.has.has('userFeedback')) {
    const e = effectOf('userFeedback');
    const add = Math.min(e.cap, (n - 1) * e.damagePerAction);
    if (add) parts.push({ label: 'User Feedback', add });
  }
  for (const b of f.bonuses) {
    if (b.actionBonusPct && b.skill === skillId) parts.push({ label: b.label, x: pct(b.actionBonusPct) });
  }
  parts.push(...weakSpot(f, skillId), ...sideMultipliers(f));
  if (n === 1 && f.has.has('realExperience')) {
    parts.push({ label: 'first hit', x: effectOf('realExperience').firstActionMultiplier });
  }

  for (const p of parts) if (p.add) damage += p.add;
  for (const p of parts) if (p.x) damage *= p.x;
  return { skill, action, damage: round(damage), parts };
}

export function previewTeammateHit(f) {
  const skill = skillOf('teamwork');
  const action = skill.battle.action;
  let damage = baseDamage(f, action.damage);
  const parts = [];
  for (const b of f.bonuses) {
    if (b.teammateDamagePct) parts.push({ label: b.label, x: pct(b.teammateDamagePct) });
  }
  parts.push(...weakSpot(f, 'teamwork'), ...sideMultipliers(f));
  for (const p of parts) damage *= p.x;
  return { skill, action, damage: round(damage), parts };
}

/*
  How hard the attack the boss is charging would hit you right now.
  Returns { attack, damage, heal, parts } where parts explain the number:
  { label, add } for extra damage, { label, x } for halving and softening.
*/
export function previewBossHit(f, attack = f.foe.next) {
  if (attack.heal) return { attack, damage: 0, heal: attack.heal, parts: [] };
  let damage = attack.damage;
  const parts = [];
  // The hidden condition AI Dependency: worse for every AI shortcut you took.
  if (attack.perAiShortcut && f.aiDependency) {
    const n = f.aiDependency;
    parts.push({ label: 'AI Dependency', add: attack.perAiShortcut * n, worse: `You can't explain code the AI wrote: your ${n} AI shortcuts made it worse.` });
  }
  if (attack.growsPerUse && f.foe.uses[attack.id]) {
    const add = attack.growsPerUse * f.foe.uses[attack.id];
    parts.push({ label: 'grown', add, worse: `It grows every time it is used (+${add} so far).` });
    // A hidden condition that makes it grow faster (Procrastination: the Crunch).
    for (const b of f.bonuses) {
      if (b.kind === 'attackGrows' && b.attack === attack.id) {
        const more = b.extraPerUse * f.foe.uses[attack.id];
        parts.push({ label: b.label, add: more, worse: `You left everything to the last minute: ${b.label} made it grow faster (+${more}).`, hidden: b.hidden });
      }
    }
  }
  const halved = halvedBy(f, attack.halvedIf);
  if (halved) parts.push({ label: halved, x: 0.5, halves: true });
  if (attack.technical && f.has.has('fundamentals')) {
    parts.push({ label: 'Fundamentals', x: pct(effectOf('fundamentals').technicalDamageTakenPct) });
  }
  for (const b of f.bonuses) {
    if (b.damageTakenPct && (!b.bosses || b.bosses.includes(f.boss.id))) {
      parts.push({ label: b.label, x: pct(b.damageTakenPct) });
    }
  }
  const disc = attributePct(f.stats, 'discipline');
  if (disc) parts.push({ label: 'Discipline', x: pct(-disc) });
  for (const p of parts) if (p.add) damage += p.add;
  for (const p of parts) if (p.x) damage *= p.x;
  return { attack, damage: round(damage), heal: 0, parts };
}

// The name of what halves an attack, or null.
function halvedBy(f, rule) {
  if (!rule) return null;
  if (rule.skill) return f.has.has(rule.skill) ? `your ${skillOf(rule.skill).name}` : null;
  if (rule.min) {
    const ok = Object.entries(rule.min).every(([k, need]) => statValue(f, k) >= need);
    if (!ok) return null;
    return Object.entries(rule.min)
      .map(([k, need]) => `your ${labelOf(k)} ${need}+`)
      .join(' and ');
  }
  return null;
}

const LABELS = Object.fromEntries(
  [...data.stats, data.maxEnergy, ...data.counters].map((x) => [x.key, x.short ?? x.label]),
);
const labelOf = (k) => LABELS[k] ?? k;

// "weak spot x1.25, Boilerplate Bot +4"
function explain(parts) {
  return parts.map((p) => (p.add ? `${p.label} +${p.add}` : `${p.label} x${p.x}`)).join(', ');
}

// ---------------------------------------------------------------- actions

function say(f, line) {
  const entry = { t: Math.round(f.time * 100) / 100, ...line };
  f.log.push(entry);
  return entry;
}

function addDealt(f, id, amount) {
  f.dealt[id] = (f.dealt[id] ?? 0) + amount;
  f.hits.dealt[id] = (f.hits.dealt[id] ?? 0) + 1;
}

function hitBoss(f, amount) {
  f.foe.health = Math.max(0, f.foe.health - amount);
  if (f.foe.health === 0) end(f, 'won');
}

function playerActs(f) {
  const hit = previewPlayerHit(f);
  f.player.actions += 1;
  if (f.player.coffeeLeft > 0) f.player.coffeeLeft -= 1;
  addDealt(f, hit.skill.id, hit.damage);
  const why = hit.parts.length ? ` (${explain(hit.parts)})` : '';
  const out = say(f, {
    side: 'player',
    source: hit.skill.id,
    kind: 'hit',
    amount: hit.damage,
    text: `${hit.action.name} hits for ${hit.damage}${why}.`,
    plain: `${hit.action.name} hits for ${hit.damage}.`, // the same without the reasons
    parts: hit.parts, // the reasons behind the number, for the screen
  });
  hitBoss(f, hit.damage);
  return out;
}

function teammateActs(f) {
  const hit = previewTeammateHit(f);
  addDealt(f, 'teamwork', hit.damage);
  const why = hit.parts.length ? ` (${explain(hit.parts)})` : '';
  const out = say(f, {
    side: 'teammate',
    source: 'teamwork',
    kind: 'hit',
    amount: hit.damage,
    text: `Your Teammate hits for ${hit.damage}${why}.`,
    plain: `Your Teammate hits for ${hit.damage}.`,
    parts: hit.parts,
  });
  hitBoss(f, hit.damage);
  return out;
}

function bossActs(f) {
  const attack = f.foe.next;
  const hit = previewBossHit(f, attack);
  f.foe.uses[attack.id] = (f.foe.uses[attack.id] ?? 0) + 1;
  const lines = [];

  if (hit.heal) {
    const before = f.foe.health;
    f.foe.health = Math.min(f.foe.maxHealth, f.foe.health + hit.heal);
    const healed = f.foe.health - before;
    lines.push(say(f, {
      side: 'boss', source: attack.id, kind: 'heal', amount: healed,
      text: `${attack.name}: ${f.boss.name} heals ${healed}.`,
    }));
  } else if (f.blockNext && hit.damage > 0) {
    f.blockNext = false;
    lines.push(say(f, {
      side: 'boss', source: attack.id, kind: 'block', amount: 0,
      text: `${attack.name} would have hit for ${hit.damage}. Your mentor talked you through it: blocked.`,
    }));
  } else {
    const halves = hit.parts.filter((p) => p.halves);
    const softer = hit.parts.filter((p) => p.x && !p.halves);
    let text = `${attack.name} hits for ${hit.damage}.`;
    for (const p of hit.parts) if (p.worse) text += ` ${p.worse}`;
    if (halves.length) text += ` ${cap(halves.map((p) => p.label).join(' and '))} halved it.`;
    if (softer.length) text += ` ${cap(softer.map((p) => p.label).join(' and '))} softened it.`;
    f.player.energy = Math.max(0, f.player.energy - hit.damage);
    f.taken[attack.id] = (f.taken[attack.id] ?? 0) + hit.damage;
    f.hits.taken[attack.id] = (f.hits.taken[attack.id] ?? 0) + 1;
    lines.push(say(f, { side: 'boss', source: attack.id, kind: 'hit', amount: hit.damage, text, parts: hit.parts }));
    if (f.player.energy === 0) end(f, 'lost');
  }

  // Only someone who leans on AI (the hidden condition) gets caught out.
  if (attack.disables === 'aiLiteracy' && f.aiActive && f.aiDependency) {
    f.aiActive = false;
    lines.push(say(f, {
      side: 'boss', source: attack.id, kind: 'disable', amount: 0,
      text: `${attack.name}: you can't explain what the AI wrote. Your AI Literacy is no help for the rest of this fight.`,
    }));
  }
  pickNextAttack(f);
  return lines;
}

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

function end(f, result) {
  if (f.over) return;
  f.over = true;
  f.result = result;
  const text = {
    won: `You beat ${f.boss.name}.`,
    lost: `Out of Energy. ${f.boss.name} wins.`,
    stalled: `Nobody could finish this one after ${data.fight.stallSeconds} seconds. It counts as a loss.`,
  }[result];
  say(f, { side: 'system', source: result, kind: 'end', amount: 0, text });
}

// ---------------------------------------------------------------- the clock

// How fast your bar fills right now (Coffee doubles it).
function playerRate(f) {
  return f.player.coffeeLeft > 0 ? byId(data.items, 'coffee').effect.chargeSpeedMultiplier : 1;
}

// Seconds until each side acts. Order here is the tie order: you first.
function timeToAct(f) {
  const list = [
    { side: 'player', t: (f.player.interval - f.player.charge) / playerRate(f) },
  ];
  if (f.teammate) list.push({ side: 'teammate', t: f.teammate.interval - f.teammate.charge });
  list.push({ side: 'boss', t: f.foe.interval - f.foe.charge });
  return list;
}

function chargeAll(f, dt) {
  f.player.charge += dt * playerRate(f);
  if (f.teammate) f.teammate.charge += dt;
  f.foe.charge += dt;
  f.time += dt;
}

/*
  Move the fight forward by `seconds`. Returns the log lines that happened.
  Safe to call with any step size: the result is the same whether you call
  advance(f, 30) once or advance(f, 0.016) two thousand times.
*/
export function advance(f, seconds) {
  const from = f.log.length;
  let left = seconds;
  while (!f.over && left > EPS) {
    const stallIn = data.fight.stallSeconds - f.time;
    const soonest = Math.min(...timeToAct(f).map((x) => x.t));
    if (stallIn <= soonest && stallIn <= left) {
      chargeAll(f, Math.max(0, stallIn));
      end(f, 'stalled');
      break;
    }
    if (soonest > left) {
      chargeAll(f, left);
      break;
    }
    const step = Math.max(0, soonest);
    chargeAll(f, step);
    left -= step;
    // Everyone whose bar is full now acts, in tie order.
    for (const who of timeToAct(f)) {
      if (f.over) break;
      if (who.t > EPS) continue;
      if (who.side === 'player') { f.player.charge = 0; playerActs(f); }
      if (who.side === 'teammate') { f.teammate.charge = 0; teammateActs(f); }
      if (who.side === 'boss') { f.foe.charge = 0; bossActs(f); }
    }
  }
  return f.log.slice(from);
}

// Play until someone wins (or the fight stalls).
export function runToEnd(f) {
  return advance(f, data.fight.stallSeconds + 1);
}

// How full each bar is, from 0 to 1 (for the screen).
export function charges(f) {
  return {
    player: Math.min(1, f.player.charge / f.player.interval),
    boss: Math.min(1, f.foe.charge / f.foe.interval),
    teammate: f.teammate ? Math.min(1, f.teammate.charge / f.teammate.interval) : null,
  };
}

// ---------------------------------------------------------------- items

// Can this item be used right now? { ok, why }
export function itemStatus(f, itemId) {
  if (f.over) return { ok: false, why: 'The fight is over' };
  if (!f.items.includes(itemId)) return { ok: false, why: "You aren't carrying one" };
  if (itemId === 'mentorCall' && f.blockNext) return { ok: false, why: 'Your mentor is already on the line' };
  return { ok: true, why: '' };
}

// Use one carried item. Returns the log line. Throws if it can't be used.
export function useItem(f, itemId) {
  const st = itemStatus(f, itemId);
  const item = byId(data.items, itemId);
  if (!st.ok) throw new Error(`Can't use ${item.name}: ${st.why}`);
  f.items.splice(f.items.indexOf(itemId), 1);
  const e = item.effect;
  const base = { side: 'item', source: itemId, kind: 'item' };

  if (e.chargeSpeedMultiplier) {
    f.player.coffeeLeft = e.actions;
    return say(f, { ...base, amount: 0, text: `Coffee: your next ${e.actions} actions charge twice as fast.` });
  }
  if (e.energy) {
    const before = f.player.energy;
    f.player.energy = Math.min(f.player.maxEnergy, f.player.energy + e.energy);
    const got = f.player.energy - before;
    return say(f, { ...base, amount: got, text: `${item.name}: you get ${got} Energy back.` });
  }
  if (e.instantDamage) {
    addDealt(f, itemId, e.instantDamage);
    const line = say(f, { ...base, kind: 'hit', amount: e.instantDamage, text: `You explain the bug to a Rubber Duck and spot it: ${e.instantDamage} damage.` });
    hitBoss(f, e.instantDamage);
    return line;
  }
  if (e.blockNextAttack) {
    f.blockNext = true;
    return say(f, { ...base, amount: 0, text: "Mentor Call: the boss's next attack will be blocked." });
  }
  throw new Error(`Item ${itemId} has no effect the engine knows.`);
}

// ---------------------------------------------------------------- results

// Stars for a won fight, from the share of Energy left (FIGHT.stars).
export function starsFor(energy, maxEnergy) {
  const left = maxEnergy > 0 ? (100 * energy) / maxEnergy : 0;
  return data.fight.stars.find((r) => left >= r.minEnergyPct).stars;
}

const sorted = (obj) =>
  Object.entries(obj)
    .map(([id, amount]) => ({ id, amount }))
    .sort((a, b) => b.amount - a.amount);

/*
  Everything the "why" card and the simulator need:
    result      'won' | 'lost' | 'stalled'
    seconds     how long it took at 1x
    energy, maxEnergy, energyPct
    stars       1 to 3 if won, else 0
    dealt       [{ id, amount }] most damage first (skill ids, 'rubberDuck')
    taken       [{ id, amount }] worst attack first
*/
export function summary(f) {
  return {
    boss: f.boss.id,
    result: f.result,
    seconds: Math.round(f.time * 10) / 10,
    energy: f.player.energy,
    maxEnergy: f.player.maxEnergy,
    energyPct: Math.round((100 * f.player.energy) / f.player.maxEnergy),
    stars: f.result === 'won' ? starsFor(f.player.energy, f.player.maxEnergy) : 0,
    bossHealthLeft: f.foe.health,
    dealt: sorted(f.dealt),
    taken: sorted(f.taken),
    hits: f.hits,
    actions: f.player.actions,
  };
}
