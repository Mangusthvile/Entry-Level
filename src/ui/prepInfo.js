/*
  What a place on the prep map shows in its pop-up (Stage 6). This file works
  out the facts; src/ui/prepParts.js turns them into HTML.

  The idea: a pop-up doesn't just say "Skill +1". It says what that does in
  the fight you are about to have, with the real numbers:
    "Write Code: +17 -> +18 Impression"
  It gets them by building the next fight twice (as you are now, and as you
  would be after the action) and comparing. Nothing is written per boss.

    places(s)            the five places and the HQ, with where each pin sits
    placeInfo(s, id)     everything one pop-up needs
*/

import { data, byId } from '../data/index.js';
import * as career from '../engine/career.js';
import { createFight, previewBossHit } from '../engine/battle.js';
import { valueOf } from '../engine/college.js';
import { previewAbility, attackTip } from './fightParts.js';
import { formatEffect, statLabel, moneyText } from './format.js';

// Where each pin sits on the map, in % of its width and height, and its colour.
const SPOTS = {
  practice: { x: 13, y: 30, color: '#58a6ff' },
  polishPortfolio: { x: 41, y: 23, color: '#a78bfa' },
  coffeeChat: { x: 30, y: 68, color: '#e3b341' },
  rest: { x: 62, y: 57, color: '#3fb950' },
  shop: { x: 14, y: 90, color: '#39c5bb' },
  hq: { x: 82, y: 30, color: '#ff8f6b' },
};

export function places(s) {
  const boss = byId(data.bosses, career.currentBoss(s));
  return [
    ...data.prepActions.map((a) => ({
      id: a.id, kind: 'action', place: a.place, icon: a.placeIcon, does: a.name, short: shortEffect(a), ...SPOTS[a.id],
    })),
    { id: 'shop', kind: 'shop', place: data.shop.place, icon: data.shop.placeIcon, does: 'Shop', short: 'Free to visit', ...SPOTS.shop },
    { id: 'hq', kind: 'hq', place: `${data.prepMap.hq}: ${boss.name}`, icon: 'boss', does: 'The fight', short: `Boss ${boss.number}`, ...SPOTS.hq },
  ];
}

// "Skill +1" or "Energy +40%"
function shortEffect(act) {
  const { energyRestorePct, ...rest } = act.effect;
  return [energyRestorePct ? `Energy +${energyRestorePct}%` : '', formatEffect(rest)].filter(Boolean).join(', ');
}

// ---------------------------------------------------------------- the fight, before and after

// The skills whose actions add to the meter.
const ATTACKS = ['programming', 'portfolio', 'teamwork'];

// The numbers of the next fight for this character.
function snapshot(s) {
  const f = createFight(s, career.currentBoss(s));
  return {
    f,
    has: f.has,
    hits: Object.fromEntries(ATTACKS.filter((id) => f.has.has(id)).map((id) => [id, previewAbility(f, id).damage])),
    meterMax: f.foe.maxHealth,
    costs: Object.fromEntries(f.boss.attacks.map((a) => {
      const hit = previewBossHit(f, a);
      return [a.id, hit.heal ? null : hit.damage];
    })),
  };
}

// The lines under "Against <boss>": [{ text, tone: 'good' | 'plain' | 'hint' }]
function versusLines(s, effect) {
  const after = structuredClone(s);
  career.applyCareerEffect(after, effect);
  const a = snapshot(s);
  const b = snapshot(after);
  const boss = a.f.boss;
  const meter = data.scenes[boss.id].meter;
  const lines = [];

  for (const id of ATTACKS) {
    const name = byId(data.skills, id).battle.action.name;
    const weak = boss.weakTo?.skill === id ? ` (counts extra here, x${boss.weakTo.multiplier})` : '';
    if (a.has.has(id) && b.has.has(id) && a.hits[id] !== b.hits[id]) {
      lines.push({ tone: 'good', text: `${name}: +${a.hits[id]} → +${b.hits[id]} ${meter}${weak}` });
    }
  }
  // A skill this would earn is not named: skills are discovered (the watch tells you).
  if ([...b.has].some((id) => !a.has.has(id))) lines.push({ tone: 'good', text: 'You are close to something new.' });
  if (a.meterMax !== b.meterMax) lines.push({ tone: 'good', text: `The ${meter} meter gets shorter: ${a.meterMax} → ${b.meterMax}` });
  for (const atk of boss.attacks) {
    if (a.costs[atk.id] !== b.costs[atk.id]) {
      lines.push({ tone: 'good', text: `${atk.name}: costs you ${a.costs[atk.id]} → ${b.costs[atk.id]} Energy` });
    }
  }

  if (!lines.length) lines.push({ tone: 'plain', text: `No change against ${boss.name} yet.` });

  return lines.slice(0, 4);
}

// "45% or more Energy left: 3 stars. 20% or more: 2 stars."
export function starsRule() {
  return data.fight.stars
    .filter((r) => r.minEnergyPct > 0)
    .map((r) => `${r.minEnergyPct}% or more Energy left is ${r.stars} stars`)
    .join(', ');
}

// A conditional skill adds a choice at one place (Version 1.2): Borrow Money at
// the Cafe, Side Hustle at your Apartment. null if you don't have the skill.
const SKILL_AT = { coffeeChat: 'borrowMoney', rest: 'sideHustle' };
function skillChoice(s, placeId) {
  const skillId = SKILL_AT[placeId];
  if (skillId === 'borrowMoney') {
    const st = career.borrowStatus(s);
    if (!st.has) return null;
    return { skillId, icon: 'hand-coins', label: `Borrow ${moneyText(st.amount)} from a friend`, note: st.ok ? 'Borrow Money · no action · comes out of your next paycheck' : st.why, ok: st.ok };
  }
  if (skillId === 'sideHustle') {
    const st = career.sideHustleStatus(s);
    if (!st.has) return null;
    return { skillId, icon: 'badge-dollar-sign', label: `Pick up a gig for ${moneyText(st.amount)}`, note: st.ok ? 'Side Hustle · uses 1 action · once per Round' : st.why, ok: st.ok };
  }
  return null;
}

// ---------------------------------------------------------------- one pop-up

export function placeInfo(s, id) {
  const spot = places(s).find((p) => p.id === id);
  const boss = byId(data.bosses, career.currentBoss(s));
  const left = s.career.prepActionsLeft;
  const total = data.prep.actionsPerBoss;

  if (spot.kind === 'action') {
    const act = byId(data.prepActions, id);
    const { energyRestorePct, ...rest } = act.effect;
    const change = [];
    let lines;
    let full = false;
    if (energyRestorePct) {
      const max = s.stats.maxEnergy;
      const to = Math.min(max, s.stats.energy + Math.round((max * energyRestorePct) / 100));
      full = s.stats.energy >= max;
      change.push({ key: 'energy', label: 'Energy', from: `${s.stats.energy}/${max}`, to: `${to}/${max}` });
      lines = [
        { tone: 'plain', text: 'Energy is what you lose in a fight. At 0 the run is over.' },
        { tone: 'hint', text: `Stars come from what is left: ${starsRule()}.` },
      ];
    } else {
      for (const [key, n] of Object.entries(rest)) {
        change.push({ key, label: statLabel(key), from: `${valueOf(s, key)}`, to: `${valueOf(s, key) + n}` });
      }
      lines = versusLines(s, rest);
    }
    const why = left <= 0 ? 'No actions left' : full ? 'Your Energy is already full' : '';
    return {
      ...spot, about: act.about, change, lines, versus: energyRestorePct ? '' : boss.name,
      extra: skillChoice(s, id),
      button: { label: `${act.name} (${total - left + 1} of ${total})`, ok: !why, why },
    };
  }

  if (spot.kind === 'shop') {
    return {
      ...spot,
      about: data.shop.about,
      money: s.stats.money,
      carried: s.career.items.map((itemId) => byId(data.items, itemId)),
      max: data.shop.maxCarried,
      items: data.items.map((item) => ({ item, ...career.itemShopStatus(s, item.id) })),
    };
  }

  // The HQ: what you are walking into.
  const snap = snapshot(s);
  const sc = data.scenes[boss.id];
  const changes = snap.f.healthChanges.map((c) => `${c.name} ${c.pct > 0 ? '+' : ''}${c.pct}%`).join(', ');
  return {
    ...spot,
    boss,
    scene: sc,
    meterNote: `Full at ${snap.meterMax}${changes ? ` (normally ${boss.health}; ${changes})` : ''}`,
    attacks: boss.attacks.map((atk) => ({
      name: atk.name,
      cost: snap.costs[atk.id] === null ? `-${atk.heal} ${sc.meter}` : `-${snap.costs[atk.id]} Energy`,
      tip: attackTip(snap.f, atk),
    })),
    weak: boss.weakTo ? `${byId(data.skills, boss.weakTo.skill).battle.action.name} counts extra here (x${boss.weakTo.multiplier})` : '',
    weakHave: boss.weakTo ? snap.has.has(boss.weakTo.skill) : true,
    energy: `${s.stats.energy}/${s.stats.maxEnergy}`,
    carried: s.career.items.map((itemId) => byId(data.items, itemId)),
    left,
  };
}
