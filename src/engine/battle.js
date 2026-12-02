/*
  Fight rules (PLAN.md section 8). Pure logic: no browser code, so the
  simulator (`npm run sim`) and `npm run check` can run thousands of fights
  in Node, and the fight screen only has to draw what this returns.

  Version 1.6 (design document "Battle System"): the fight is built from
  BATTLE ACTIONS (data/actions.js). Each comes from a skill you hold or is a
  basic action everyone has, and its power comes from your attributes. The
  engine picks the action; you never choose.

  How a fight works:
    Three charge bars fill over time: you (every 2.0 s), the boss (4.0 s) and,
    if you have one, your Teammate (3.2 s). When a bar fills, that side acts
    and its bar starts again from empty. The fight ends when your Energy or
    the boss's meter runs out.

  Your turn, in order:
    1. Support actions whose moment has come happen first and cost no turn:
       Stay on Track when the boss is charging an attack, Regroup when your
       Energy is under half. Each waits `every` turns before it can happen again.
    2. Then ONE attack: of the attacks that are ready, the one that adds the
       most right now. That includes how much THIS boss counts its type
       (`fits` in bosses.js: The Job Hunt counts presentation x1.5), so Show
       Portfolio is picked at the Job Hunt and passed over at the Outage.
       Write Code is ready every turn, so an action that adds less than it is
       never used: an action can't make you weaker.

  Use:
    const f = createFight(state, 'jobHunt', { rng });
    advance(f, 0.016)      move the clock forward (the screen calls this every frame;
                           2x speed just passes twice the time). Returns new log lines.
    useItem(f, 'coffee')   use a carried item (the only thing the player can do)
    runToEnd(f)            play the rest at once ("skip to end", and the simulator)
    summary(f)             result, and what each action and attack did
    rewardFor(s, f)        what a win gives you (career.finishFight applies it)

  Log lines: { t, side, source, kind, amount, text, plain?, parts? }.
    side    'player' | 'teammate' | 'boss' | 'item' | 'note' | 'system'
    kind    'hit' | 'guard' | 'recover' | 'heal' | 'block' | 'disable' | 'item'
            | 'hidden' (a hidden condition costing you) | 'skill' | 'end'
    source  the action id ('writeCode'), attack id, item id or hidden condition id
    parts   the reasons behind a number, for the small chips under a line

  Rules (written in PLAN.md section 8):
    - The boss picks each attack at random (50/50), as soon as its bar starts
      filling, so the screen can show what it is charging. The only luck.
    - Teammate hits are not "your turns": they don't count for User Feedback
      or Real Experience's double first attack.
    - Damage: the action's power, plus flat bonuses (AI Literacy, User
      Feedback), times the multipliers (how this boss counts its type, Real
      Experience, equipment, skills, double first attack), rounded.
    - User Feedback: your first attack +0, then +1, +2 ... up to +8.
    - Meter changes add up: Probation +30% and Referral -25% = +5%.
    - Mentor Call blocks the next attack that would cost Energy (not a heal).
      Stay on Track is used up by the next attack that lands.
    - If two bars fill at the same moment: you, then your Teammate, then the boss.
    - An attack that disables AI Literacy hits first, then turns it off, and
      only if you carry the hidden condition AI Dependency.
    - A hidden condition writes a log line the first time it costs you.
    - A fight that passes FIGHT.stallSeconds ends as "stalled" (counts as a loss).
*/

import { data, byId } from '../data/index.js';
import { hiddenStacks } from './skills.js';
import { fightStars } from './score.js';

const EPS = 1e-9;

export const actionById = (id) => byId(data.actions, id);
const skillOf = (id) => byId(data.skills, id);
const effectOf = (id) => skillOf(id).battle.effect;
const hiddenOf = (id) => byId(data.hiddenConditions, id);

// ---------------------------------------------------------------- setup

// The battle actions this character has: every basic action, plus those of the
// skills they hold. In data order (the tray's order, and the tie order).
export function actionsFor(s) {
  return data.actions.filter((a) => !a.skill || s.skills.includes(a.skill));
}

// The ones that are part of THIS challenge: a boss that counts a type x0 leaves
// those actions out (bosses.js fits; no Teammate at the interviews).
export function actionsIn(s, boss) {
  return actionsFor(s).filter((a) => fitOf(boss, a) > 0);
}

// Equipment you own that works in a fight (Version 1.6).
function equipment(s) {
  return [...new Set(s.career.items)]
    .map((id) => byId(data.items, id))
    .filter((it) => it.kind === 'equipment' && it.fight);
}

// The simple percentage effects of your skills, hidden conditions and
// equipment, as one list: { ...effect, label }. Skills with their own rule
// below (Real Experience, User Feedback, Fundamentals, AI Literacy, meter
// changes) are not in it.
//   damageBonusPct + bosses    your side adds more in those fights (Strategic Thinking)
//   damageTakenPct + bosses    attacks cost you less there (Time Management)
//   teammateDamagePct          the Teammate adds more or less (Active Listening, Social Isolation)
//   actionBonusPct + actions   those actions are stronger (Creative Problem Solving, equipment)
//   lowEnergyBonusPct + belowPct   your side adds more while Energy is low (Composure)
//   attackGrows                an attack grows faster (Procrastination), or slower
//                              with a negative extraPerUse (Project Management)
// Version 1.9 adds:
//   damageTakenPct + attacks   only those attacks cost you less (Code Review: Explain Your Code)
//   actionBonusPct + bosses    that action is stronger only in those fights
//   actionAdd { action, per, amount, cap }   +amount on that action for each point
//                              of a counter (Product Launch: users), up to cap
//   healTakenPct               the boss's heals do less (Scope Management)
//   lowEnergyTakenPct + belowPct   attacks cost less while your Energy is low (Crisis Management)
//   speedPct                   your bar fills this much faster (Productivity)
//   teammateSpeedPct           your Teammate's bar fills faster (Delegation)
//   actionEvery { action: n }  that action is ready every n turns (Brainstorming)
//   fitFloor                   an action a fight counts less counts at least this (Open Mindedness)
const OWN_RULE = new Set(['realExperience', 'userFeedback', 'fundamentals', 'aiLiteracy']);
function bonuses(s) {
  const fromSkills = s.skills
    .filter((id) => !OWN_RULE.has(id))
    .map((id) => ({ e: skillOf(id).battle?.effect, label: skillOf(id).name, skill: id }));
  const fromHidden = s.hidden.map((h) => ({ e: hiddenOf(h.id).battle, label: hiddenOf(h.id).name, hidden: h.id }));
  const list = [...fromSkills, ...fromHidden]
    .filter((x) => x.e && x.e.kind !== 'bossHealth' && x.e.kind !== 'lostTurns' && !x.e.disablesSkill)
    .map((x) => {
      const { action, ...rest } = x.e;
      return { ...rest, actions: action ? [action] : rest.actions, label: x.label, skill: x.skill, hidden: x.hidden };
    });
  for (const it of equipment(s)) {
    list.push({ kind: 'equipment', actionBonusPct: it.fight.pct, actions: it.fight.actions, label: it.name, item: it.id });
  }
  return list;
}

// The meter's size after Referral, Probation and anything else with a bossHealth effect.
export function bossStartHealth(s, boss) {
  const changes = [];
  const sources = [
    ...s.skills.map((id) => ({ entry: skillOf(id), e: skillOf(id).battle?.effect })),
    ...s.hidden.map((h) => ({ entry: hiddenOf(h.id), e: hiddenOf(h.id).battle, hidden: true })),
  ];
  for (const { entry, e, hidden } of sources) {
    if (e?.kind === 'bossHealth' && e.bosses.includes(boss.id)) {
      changes.push({ id: entry.id, name: entry.name, pct: e.bossHealthPct, hidden: !!hidden });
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
  const actions = actionsIn(s, boss);
  const fx = bonuses(s);
  const sum = (key) => fx.reduce((n, b) => n + (b[key] ?? 0), 0);
  // How many of your turns between uses (Brainstorming makes Pitch an Idea come sooner).
  const every = Object.fromEntries(actions.map((a) => [a.id, Math.min(a.every ?? 1, ...fx.map((b) => b.actionEvery?.[a.id] ?? Infinity))]));
  const fight = {
    boss,
    rng,
    time: 0,
    over: false,
    result: null, // 'won' | 'lost' | 'stalled'
    has, // ids of the skills you hold
    actions, // the battle actions you have that are part of this challenge (data/actions.js)
    leftOut: actionsFor(s).filter((a) => !actions.includes(a)), // yours, but not used here
    attacks: actions.filter((a) => a.kind === 'attack'),
    supports: actions.filter((a) => a.kind === 'guard' || a.kind === 'recover'),
    // Your turn number from which each action can be used again. An attack is
    // first ready on turn `every`, a support action from turn 1.
    every,
    readyAt: Object.fromEntries(actions.map((a) => [a.id, a.kind === 'attack' ? every[a.id] : 1])),
    fitFloor: Math.max(0, ...fx.map((b) => b.fitFloor ?? 0)),
    aiDependency: hiddenStacks(s, 'aiDependency'), // hidden condition: AI shortcuts, once there are 2+
    // Turns lost at the start (Neglected Maintenance: the laptop freezes), with the condition behind it.
    frozen: s.hidden.map((h) => ({ id: h.id, e: hiddenOf(h.id).battle })).filter((x) => x.e?.kind === 'lostTurns').map((x) => ({ id: x.id, turns: x.e.turns }))[0] ?? null,
    stats: { ...s.stats },
    counters: { ...s.counters },
    bonuses: fx,
    items: s.career.items.filter((id) => byId(data.items, id).effect), // the ones a fight can use
    healthChanges: hp.changes,

    player: {
      energy: Math.min(s.stats.energy, s.stats.maxEnergy),
      startEnergy: Math.min(s.stats.energy, s.stats.maxEnergy),
      maxEnergy: s.stats.maxEnergy,
      charge: 0, // seconds of charge so far
      interval: data.fight.playerInterval / (1 + sum('speedPct') / 100),
      actions: 0, // how many turns you have taken
      coffeeLeft: 0, // turns left that charge twice as fast
    },
    foe: {
      health: hp.health,
      maxHealth: hp.health,
      charge: 0,
      interval: data.fight.bossInterval,
      next: null, // the attack it is charging
      uses: {}, // attack id -> times used (for Crunch)
    },
    teammate: actions.some((a) => a.kind === 'ally')
      ? { charge: 0, interval: data.fight.teammateInterval / (1 + sum('teammateSpeedPct') / 100) }
      : null,

    aiActive: has.has('aiLiteracy'), // AI Literacy can be switched off mid-fight
    blockNext: false, // a Mentor Call is waiting
    guard: null, // Stay on Track waiting: { pct, action }

    noted: new Set(), // hidden conditions the log has already named
    log: [], // every line, in order
    dealt: {}, // action or item id -> meter filled
    taken: {}, // attack id -> Energy lost
    saved: {}, // support action id -> Energy kept or won back
    hits: { dealt: {}, taken: {} }, // how many times each happened
  };
  // Before the first turn: what changed the meter's size. A hidden condition
  // gets its own line (data/hidden.js fightNote); a skill gets a plain one.
  for (const c of hp.changes) {
    if (c.hidden) note(fight, c.id);
    else say(fight, { side: 'note', source: c.id, kind: 'skill', amount: c.pct, text: `${c.name}: the meter starts ${Math.abs(c.pct)}% ${c.pct < 0 ? 'shorter' : 'longer'}.` });
  }
  pickNextAttack(fight);
  return fight;
}

function pickNextAttack(f) {
  const list = f.boss.attacks;
  f.foe.next = list[Math.floor(f.rng() * list.length)];
}

// ---------------------------------------------------------------- power

const pct = (n) => 1 + n / 100;
const round = (n) => Math.round(n);

function statValue(f, key) {
  return key in f.counters ? f.counters[key] : f.stats[key];
}

// An action's power from your attributes: base + amount x attribute for each.
export function powerOf(f, action) {
  let p = action.power.base;
  for (const [key, per] of Object.entries(action.power.per ?? {})) p += per * (statValue(f, key) ?? 0);
  return action.power.max ? Math.min(action.power.max, p) : p;
}

// How much this boss counts an action's type (bosses.js fits). 1 = normal.
export function fitOf(boss, action) {
  return boss.fits?.[action.type] ?? 1;
}

function fitPart(f, action) {
  let x = fitOf(f.boss, action);
  if (x > 0 && x < 1 && f.fitFloor) x = Math.max(x, f.fitFloor); // Open Mindedness
  if (x === 1) return [];
  return [{ label: x > 1 ? 'counts extra here' : 'counts less here', x, fit: true }];
}

// Bonuses that make one action stronger (Creative Problem Solving, equipment),
// and flat ones that grow with a counter (Product Launch).
function actionParts(f, action) {
  const here = (b) => !b.bosses || b.bosses.includes(f.boss.id);
  const flat = f.bonuses
    .filter((b) => b.actionAdd?.action === action.id)
    .map((b) => ({ label: b.label, add: Math.min(b.actionAdd.cap, b.actionAdd.amount * (f.counters[b.actionAdd.per] ?? 0)) }))
    .filter((p) => p.add > 0);
  const mult = f.bonuses
    .filter((b) => b.actionBonusPct && b.actions?.includes(action.id) && here(b))
    .map((b) => ({ label: b.label, x: pct(b.actionBonusPct), item: b.item, hidden: b.hidden }));
  return [...flat, ...mult];
}

// Multipliers on everything your side adds (you and the Teammate).
function sideMultipliers(f) {
  const out = [];
  if (f.has.has('realExperience')) {
    out.push({ label: 'Real Experience', x: pct(effectOf('realExperience').damageBonusPct) });
  }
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

const total = (base, parts) => {
  let n = base;
  for (const p of parts) if (p.add) n += p.add;
  for (const p of parts) if (p.x) n *= p.x;
  return n;
};

/*
  How much an attack (or the Teammate) would add right now, on your n-th turn.
  Returns { action, damage, parts } where parts explain the number, e.g.
  [{ label: 'AI Literacy', add: 2 }, { label: 'counts extra here', x: 1.5 }].
*/
function attackPreview(f, action, n) {
  if (action.kind === 'ally') {
    const parts = [];
    for (const b of f.bonuses) {
      if (b.teammateDamagePct) parts.push({ label: b.label, x: pct(b.teammateDamagePct), hidden: b.hidden });
    }
    parts.push(...fitPart(f, action), ...sideMultipliers(f));
    return { action, damage: round(total(powerOf(f, action), parts)), parts };
  }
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
  parts.push(...actionParts(f, action), ...fitPart(f, action), ...sideMultipliers(f));
  if (n === 1 && f.has.has('realExperience')) {
    parts.push({ label: 'first attack', x: effectOf('realExperience').firstActionMultiplier });
  }
  return { action, damage: round(total(powerOf(f, action), parts)), parts };
}

// The % Stay on Track takes off, or the Energy Regroup gives, right now.
export function supportAmount(f, action) {
  const parts = actionParts(f, action);
  let amount = total(powerOf(f, action), parts);
  if (action.kind === 'guard') amount = Math.min(90, amount);
  return { action, amount: round(amount), parts };
}

/*
  What an action would do if it were used now, ready or not (tooltips, the
  city's "what this changes" lines):
    attack / ally   { action, damage, parts }
    guard           { action, amount (% off), parts }
    recover         { action, amount (Energy), parts }
*/
export function previewAction(f, actionId) {
  const action = typeof actionId === 'string' ? actionById(actionId) : actionId;
  if (action.kind === 'guard' || action.kind === 'recover') return supportAmount(f, action);
  return attackPreview(f, action, f.player.actions + 1);
}

/*
  The attack you will use on your next turn: of the attacks that are ready,
  the one that adds most (ties: data order, so Write Code wins a tie).
  Returns { action, damage, parts }.
*/
export function nextAttack(f) {
  const n = f.player.actions + 1;
  let best = null;
  for (const a of f.attacks) {
    if (f.readyAt[a.id] > n) continue;
    const hit = attackPreview(f, a, n);
    if (!best || hit.damage > best.damage) best = hit;
  }
  return best;
}

// Turns until an action is ready again (0 = ready now).
export function turnsUntilReady(f, actionId) {
  return Math.max(0, f.readyAt[actionId] - (f.player.actions + 1));
}

// Is a support action's moment here? (Its turn has come AND its condition is
// true.) One that would do nothing (0% off, +0 Energy at 0 in its attribute) waits.
function supportWanted(f, a) {
  if (supportAmount(f, a).amount <= 0) return false;
  if (a.kind === 'guard') {
    if (f.guard) return false; // one at a time
    return !f.foe.next.heal && previewBossHit(f, f.foe.next).damage > 0;
  }
  const below = a.when?.energyBelowPct ?? 100;
  return f.player.energy < (below / 100) * f.player.maxEnergy && f.player.energy < f.player.maxEnergy;
}

// ---------------------------------------------------------------- the boss's side

/*
  How hard the attack the boss is charging would hit you right now.
  Returns { attack, damage, heal, parts } where parts explain the number:
  { label, add } for extra damage, { label, x } for halving and softening.
*/
export function previewBossHit(f, attack = f.foe.next) {
  if (attack.heal) {
    // Scope Management: the boss's heals do less.
    const parts = f.bonuses.filter((b) => b.healTakenPct).map((b) => ({ label: b.label, x: pct(b.healTakenPct) }));
    return { attack, damage: 0, heal: round(total(attack.heal, parts)), parts };
  }
  const parts = [];
  // The hidden condition AI Dependency: worse for every AI shortcut you took.
  if (attack.perAiShortcut && f.aiDependency) {
    const n = f.aiDependency;
    parts.push({ label: 'AI Dependency', add: attack.perAiShortcut * n, hidden: 'aiDependency', worse: `You can't explain code the AI wrote: your ${n} AI shortcuts made it worse.` });
  }
  if (attack.growsPerUse && f.foe.uses[attack.id]) {
    const add = attack.growsPerUse * f.foe.uses[attack.id];
    parts.push({ label: 'grown', add, worse: `It grows every time it is used (+${add} so far).` });
    // A hidden condition that makes it grow faster (Procrastination: the Crunch),
    // or a skill that makes it grow slower (Project Management).
    for (const b of f.bonuses) {
      if (b.kind === 'attackGrows' && b.attack === attack.id) {
        const more = b.extraPerUse * f.foe.uses[attack.id];
        if (more >= 0) parts.push({ label: b.label, add: more, worse: `It grew faster for you (+${more}).`, hidden: b.hidden });
        else parts.push({ label: b.label, add: Math.max(more, -add) });
      }
    }
  }
  const halved = halvedBy(f, attack.halvedIf);
  if (halved) parts.push({ label: halved, x: 0.5, halves: true });
  if (attack.technical && f.has.has('fundamentals')) {
    parts.push({ label: 'Fundamentals', x: pct(effectOf('fundamentals').technicalDamageTakenPct) });
  }
  for (const b of f.bonuses) {
    if (b.damageTakenPct && (!b.bosses || b.bosses.includes(f.boss.id)) && (!b.attacks || b.attacks.includes(attack.id))) {
      parts.push({ label: b.label, x: pct(b.damageTakenPct) });
    }
    if (b.lowEnergyTakenPct && f.player.energy < (b.belowPct / 100) * f.player.maxEnergy) {
      parts.push({ label: b.label, x: pct(b.lowEnergyTakenPct) });
    }
  }
  if (f.guard) parts.push({ label: f.guard.action.name, x: 1 - f.guard.pct / 100, guard: true });
  return { attack, damage: round(total(attack.damage, parts)), heal: 0, parts };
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

// "counts extra here x1.5, AI Literacy +4"
export function explain(parts) {
  return parts.map((p) => (p.add ? `${p.label} +${p.add}` : `${p.label} x${p.x}`)).join(', ');
}

// ---------------------------------------------------------------- actions

function say(f, line) {
  const entry = { t: Math.round(f.time * 100) / 100, ...line };
  f.log.push(entry);
  return entry;
}

// The first time a hidden condition costs you, the log names it.
function note(f, hiddenId) {
  if (f.noted.has(hiddenId)) return null;
  f.noted.add(hiddenId);
  const def = hiddenOf(hiddenId);
  return say(f, { side: 'note', source: hiddenId, kind: 'hidden', amount: 0, text: def.fightNote ?? `${def.name} made this harder.` });
}

function add(obj, id, amount) {
  obj[id] = (obj[id] ?? 0) + amount;
}

function addDealt(f, id, amount) {
  add(f.dealt, id, amount);
  add(f.hits.dealt, id, 1);
}

function hitBoss(f, amount) {
  f.foe.health = Math.max(0, f.foe.health - amount);
  if (f.foe.health === 0) end(f, 'won');
}

function supportActs(f, a, n) {
  f.readyAt[a.id] = n + f.every[a.id];
  const { amount, parts } = supportAmount(f, a);
  if (a.kind === 'guard') {
    f.guard = { pct: amount, action: a };
    return say(f, {
      side: 'player', source: a.id, kind: 'guard', amount, parts,
      text: `${a.name}: the next attack will cost ${amount}% less.`,
    });
  }
  const before = f.player.energy;
  f.player.energy = Math.min(f.player.maxEnergy, f.player.energy + amount);
  const got = f.player.energy - before;
  add(f.saved, a.id, got);
  add(f.hits.dealt, a.id, 1);
  return say(f, {
    side: 'player', source: a.id, kind: 'recover', amount: got, parts,
    text: `${a.name}: you get ${got} Energy back.`,
  });
}

function playerActs(f) {
  const n = f.player.actions + 1;
  const lines = [];
  for (const a of f.supports) {
    if (f.readyAt[a.id] <= n && supportWanted(f, a)) lines.push(supportActs(f, a, n));
  }
  // A frozen laptop (Neglected Maintenance): the turn passes and nothing gets done.
  if (f.frozen?.turns > 0) {
    f.frozen.turns -= 1;
    f.player.actions = n;
    if (f.player.coffeeLeft > 0) f.player.coffeeLeft -= 1;
    const l = note(f, f.frozen.id);
    if (l) lines.push(l);
    lines.push(say(f, { side: 'player', source: f.frozen.id, kind: 'frozen', amount: 0, text: 'Your laptop freezes. Nothing gets done this turn.' }));
    return lines;
  }
  const hit = nextAttack(f);
  f.player.actions = n;
  // A hidden condition that weakens this action (Damaged Reputation) names itself the first time.
  for (const p of hit.parts) if (p.hidden && p.x < 1) { const l = note(f, p.hidden); if (l) lines.push(l); }
  f.readyAt[hit.action.id] = n + f.every[hit.action.id];
  if (f.player.coffeeLeft > 0) f.player.coffeeLeft -= 1;
  addDealt(f, hit.action.id, hit.damage);
  const why = hit.parts.length ? ` (${explain(hit.parts)})` : '';
  lines.push(say(f, {
    side: 'player',
    source: hit.action.id,
    kind: 'hit',
    amount: hit.damage,
    text: `${hit.action.name} hits for ${hit.damage}${why}.`,
    plain: `${hit.action.name} hits for ${hit.damage}.`, // the same without the reasons
    parts: hit.parts, // the reasons behind the number, for the screen
  }));
  hitBoss(f, hit.damage);
  return lines;
}

function teammateActs(f) {
  const mate = f.actions.find((a) => a.kind === 'ally');
  const hit = attackPreview(f, mate, f.player.actions + 1);
  addDealt(f, mate.id, hit.damage);
  const lines = [];
  for (const p of hit.parts) if (p.hidden && p.x < 1) { const l = note(f, p.hidden); if (l) lines.push(l); }
  const why = hit.parts.length ? ` (${explain(hit.parts)})` : '';
  lines.push(say(f, {
    side: 'teammate',
    source: mate.id,
    kind: 'hit',
    amount: hit.damage,
    text: `Your Teammate hits for ${hit.damage}${why}.`,
    plain: `Your Teammate hits for ${hit.damage}.`,
    parts: hit.parts,
  }));
  hitBoss(f, hit.damage);
  return lines;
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
    for (const p of hit.parts) if (p.hidden) { const l = note(f, p.hidden); if (l) lines.push(l); }
    const halves = hit.parts.filter((p) => p.halves);
    const softer = hit.parts.filter((p) => p.x && !p.halves);
    let text = `${attack.name} hits for ${hit.damage}.`;
    for (const p of hit.parts) if (p.worse) text += ` ${p.worse}`;
    if (halves.length) text += ` ${cap(halves.map((p) => p.label).join(' and '))} halved it.`;
    if (softer.length) text += ` ${cap(softer.map((p) => p.label).join(' and '))} softened it.`;
    // What Stay on Track kept: the hit with and without it.
    if (f.guard) {
      const without = round(total(attack.damage, hit.parts.filter((p) => !p.guard)));
      add(f.saved, f.guard.action.id, without - hit.damage);
      f.guard = null;
    }
    f.player.energy = Math.max(0, f.player.energy - hit.damage);
    add(f.taken, attack.id, hit.damage);
    add(f.hits.taken, attack.id, 1);
    lines.push(say(f, { side: 'boss', source: attack.id, kind: 'hit', amount: hit.damage, text, parts: hit.parts }));
    if (f.player.energy === 0) end(f, 'lost');
  }

  // Only someone who leans on AI (the hidden condition) gets caught out.
  if (attack.disables === 'aiLiteracy' && f.aiActive && f.aiDependency) {
    f.aiActive = false;
    const l = note(f, 'aiDependency');
    if (l) lines.push(l);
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
    return say(f, { ...base, amount: 0, text: `Coffee: your next ${e.actions} turns charge twice as fast.` });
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

// The share of max Energy you get back after a win: 40%, more with Healthy
// Routine and Stress Management, less with Overworking. { pct, changes }
export function energyBackAfterWin(s) {
  const changes = [
    ...s.skills.map((id) => ({ name: skillOf(id).name, pct: skillOf(id).effect?.afterWinRestorePct ?? 0 })),
    ...s.hidden.map((h) => ({ name: hiddenOf(h.id).name, pct: hiddenOf(h.id).effect?.afterWinRestorePct ?? 0, hidden: h.id })),
  ].filter((c) => c.pct);
  return { pct: data.fight.afterWin.energyRestorePct + changes.reduce((n, c) => n + c.pct, 0), changes };
}

/*
  What a win gives you (Version 1.6). null after a loss.
    { text, effect, skills: [ids], energyPct, energyChanges }
  text and effect come from the boss (bosses.js reward); a 3-star win (stars
  from the round's Score, engine/score.js) earns Employer Recognition the first
  time. career.finishFight() applies it all.
*/
export function rewardFor(s, f) {
  if (f.result !== 'won') return null;
  const stars = fightStars(s, f);
  const skills = [];
  if (stars === 3 && !s.skills.includes('employerRecognition')) skills.push('employerRecognition');
  // Version 1.9: Perseverance for pulling through on almost nothing; Professional
  // Reputation for a second win of 2 stars or more.
  if (f.player.energy < 0.25 * f.player.maxEnergy && !s.skills.includes('perseverance')) skills.push('perseverance');
  if (stars >= 2 && (s.career?.stars ?? []).some((n) => n >= 2) && !s.skills.includes('professionalReputation')) skills.push('professionalReputation');
  const effect = { ...(f.boss.reward?.effect ?? {}) };
  // Perseverance (held before this win): +1 to your lowest attribute.
  if (s.skills.includes('perseverance')) {
    const low = data.attributes.map((a) => a.key).sort((a, b) => s.stats[a] - s.stats[b])[0];
    effect[low] = (effect[low] ?? 0) + skillOf('perseverance').effect.afterWinRaise;
  }
  const back = energyBackAfterWin(s);
  return {
    text: f.boss.reward?.text ?? '',
    effect,
    skills,
    energyPct: back.pct,
    energyChanges: back.changes,
  };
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
    dealt       [{ id, amount }] most first (action ids, 'rubberDuck')
    taken       [{ id, amount }] worst attack first
    saved       [{ id, amount }] Energy your support actions kept or won back
    noted       hidden condition ids the log named
*/
export function summary(f) {
  return {
    boss: f.boss.id,
    result: f.result,
    seconds: Math.round(f.time * 10) / 10,
    energy: f.player.energy,
    maxEnergy: f.player.maxEnergy,
    energyPct: Math.round((100 * f.player.energy) / f.player.maxEnergy),
    bossHealthLeft: f.foe.health,
    dealt: sorted(f.dealt),
    taken: sorted(f.taken),
    saved: sorted(f.saved).filter((x) => x.amount > 0),
    noted: [...f.noted],
    hits: f.hits,
    actions: f.player.actions,
  };
}
