/*
  What the city's screens show (Version 1.5). This file works out the facts;
  src/ui/placeParts.js and src/screens/prep.js turn them into HTML.

  The idea kept from Stage 6: an activity doesn't just say "Knowledge +1". Its
  tooltip says what that does in the fight you are about to have, with real
  numbers ("Write Code: +17 -> +18 Impression"). It gets them by building the
  next fight twice (as you are now, and as you would be after) and comparing.
  Nothing is written per boss.

    cityPlaces(s, open)     the 12 places and the boss's tower, for the 3D city
    placeView(s, id)        everything the inside of a place needs
    hqInfo(s)               the boss preview (meter, attacks, what counts extra)
    roundView(s)            the top bar: round, Time, money, rent
*/

import { data, byId } from '../data/index.js';
import * as career from '../engine/career.js';
import { createFight, previewBossHit, previewAction } from '../engine/battle.js';
import { attackTip, fitsText } from './fightParts.js';
import { formatEffect, moneyText } from './format.js';

// ---------------------------------------------------------------- the top bar

export function roundView(s) {
  const r = s.career.round;
  const boss = byId(data.bosses, career.currentBoss(s));
  return {
    number: r.number,
    count: career.roundCount(s),
    day: data.prepDays[boss.id] ?? '',
    boss,
    timeLeft: r.timeLeft,
    total: r.total,
    money: s.stats.money,
    rent: career.rentStatus(s),
    employed: career.employed(s),
    paycheck: career.paycheckAmount(s),
  };
}

// ---------------------------------------------------------------- the city

export function cityPlaces(s, open = null) {
  const boss = byId(data.bosses, career.currentBoss(s));
  return [
    ...data.places.map((p) => ({ id: p.id, name: p.name, sub: p.builds, colour: p.color, icon: p.icon, on: open === p.id, kind: 'place' })),
    { id: 'hq', name: boss.name, sub: `Round ${career.roundNumber(s)} · the fight`, colour: '#ff6b5b', icon: 'swords', on: open === 'hq', kind: 'hq' },
  ];
}

// ---------------------------------------------------------------- the fight, before and after

// What each of your battle actions would do in the next fight (Version 1.6:
// every action you have, from skills and the basic ones).
function snapshot(s) {
  const f = createFight(s, career.currentBoss(s));
  return {
    f,
    has: f.has,
    hits: Object.fromEntries(f.actions.map((a) => {
      const p = previewAction(f, a);
      return [a.id, p.damage ?? p.amount];
    })),
    meterMax: f.foe.maxHealth,
    costs: Object.fromEntries(f.boss.attacks.map((a) => {
      const hit = previewBossHit(f, a);
      return [a.id, hit.heal ? null : hit.damage];
    })),
  };
}

// "+18", "35% off", "+8 Energy" for one action's number.
function actionNumber(action, n, meter) {
  if (action.kind === 'guard') return `${n}% off`;
  if (action.kind === 'recover') return `+${n} Energy`;
  return `+${n} ${meter}`;
}

// What a gain would change in the next fight, as short lines (none = no change yet).
export function versusLines(s, effect) {
  const after = structuredClone(s);
  career.applyCareerEffect(after, effect);
  const a = snapshot(s);
  const b = snapshot(after);
  const boss = a.f.boss;
  const meter = data.scenes[boss.id].meter;
  const lines = [];
  for (const act of a.f.actions) {
    if (act.id in b.hits && a.hits[act.id] !== b.hits[act.id]) {
      lines.push(`${act.name}: ${actionNumber(act, a.hits[act.id], meter)} → ${actionNumber(act, b.hits[act.id], meter)}`);
    }
  }
  // A skill this would earn is not named: skills are discovered (the watch tells you).
  if ([...b.has].some((id) => !a.has.has(id))) lines.push('You are close to something new.');
  if (a.meterMax !== b.meterMax) lines.push(`The ${meter} meter gets shorter: ${a.meterMax} → ${b.meterMax}`);
  for (const atk of boss.attacks) {
    if (a.costs[atk.id] !== b.costs[atk.id]) lines.push(`${atk.name}: costs you ${a.costs[atk.id]} → ${b.costs[atk.id]} Energy`);
  }
  return lines.slice(0, 3);
}

// ---------------------------------------------------------------- inside a place

// "d8 + 2" and where the 2 comes from, for a tooltip.
function rollText(st) {
  if (!st.sides) return '';
  const parts = st.bonus.parts.map((p) => `${p.label} ${p.amount > 0 ? '+' : ''}${p.amount}`).join(', ');
  const two = st.twice ? ` (${st.twiceSkill.name}: roll two, keep the better)` : '';
  return `Roll: d${st.sides}${st.bonus.total ? ` ${st.bonus.total > 0 ? '+' : '−'} ${Math.abs(st.bonus.total)}` : ''}${two}${parts ? `. From ${parts}` : ''}.`;
}

// What the activity gives on a Satisfactory result, in words ("Charisma +1, Friends +1").
function gainText(act, st) {
  const bits = [];
  if (act.pay) bits.push(`${moneyText(act.pay.failure)} to ${moneyText(act.pay.excellent)} by result`);
  const gain = formatEffect(Object.fromEntries(Object.entries(act.gain ?? {}).filter(([k]) => k !== 'projects' || !act.makes)));
  if (gain) bits.push(gain);
  if (act.makes) bits.push('a finished project');
  if (act.gives) bits.push(`a ${byId(data.items, act.gives).name}`);
  if (act.onlyIfLost) bits.push('your projects back');
  if (st.energy > 0) bits.push(`Energy +${st.energy}`);
  return bits.join(', ');
}

function activityRow(s, act) {
  const st = career.prepActivityStatus(s, act);
  const gain = { ...(act.gain ?? {}) };
  const vs = Object.keys(gain).length ? versusLines(s, gain) : [];
  const tip = [act.lead, rollText(st), vs.length ? `Against ${byId(data.bosses, career.currentBoss(s)).name}: ${vs.join('; ')}.` : ''].filter(Boolean).join(' ');
  return {
    id: act.id,
    name: act.name,
    icon: act.icon,
    time: st.time,
    money: st.money,
    energy: st.energy,
    die: st.sides ? `d${st.sides}${st.bonus.total ? `${st.bonus.total > 0 ? '+' : '−'}${Math.abs(st.bonus.total)}` : ''}` : '',
    gives: gainText(act, st),
    ok: st.ok,
    why: st.why,
    tip,
  };
}

// The rows for the two skills that add a choice at one place.
function skillRows(s, placeId) {
  const rows = [];
  if (data.skillPlaces.borrowMoney === placeId) {
    const st = career.borrowStatus(s);
    if (st.has) rows.push({ id: 'skill:borrowMoney', name: `Borrow ${moneyText(st.amount)} from a friend`, icon: 'hand-coins', time: 0, money: st.amount, energy: 0, die: '', gives: 'Borrow Money · due at the start of next round', ok: st.ok, why: st.why, skill: true, tip: 'Your Borrow Money skill. No Time. It comes back out of your money when the next round starts.' });
  }
  if (data.skillPlaces.sideHustle === placeId) {
    const st = career.sideHustleStatus(s);
    if (st.has) rows.push({ id: 'skill:sideHustle', name: `Pick up a gig for ${moneyText(st.amount)}`, icon: 'badge-dollar-sign', time: st.time, money: st.amount, energy: 0, die: '', gives: 'Side Hustle · once per round', ok: st.ok, why: st.why, skill: true, tip: 'Your Side Hustle skill: paid gig work, once a round.' });
  }
  return rows;
}

export function placeView(s, id) {
  const place = career.placeById(id);
  return {
    place,
    items: place.sells.map((itemId) => {
      const st = career.itemShopStatus(s, itemId);
      return { item: st.item, cost: st.cost, ok: st.ok, why: st.why, owned: s.career.items.filter((x) => x === itemId).length };
    }),
    activities: [...skillRows(s, id), ...career.placeActivities(s, id).map((a) => activityRow(s, a))],
    carried: career.consumablesCarried(s),
    maxCarried: data.prep.maxConsumables,
  };
}

// The replies an activity offers on the watch, plus "Not now".
export function activityReplies(s, act) {
  const list = act.choices?.length ? act.choices.map((c, i) => ({ c, i })) : [{ c: { label: act.go ?? "Let's do it" }, i: null }];
  return list
    .map(({ c, i }) => {
      const st = career.prepActivityStatus(s, act, i);
      const bits = [`Time -${st.time}`];
      if (st.money) bits.push(`${st.money > 0 ? '+' : '−'}${moneyText(Math.abs(st.money))}`);
      if (st.energy) bits.push(`Energy ${st.energy > 0 ? '+' : ''}${st.energy}`);
      if (st.sides) bits.push(`roll d${st.sides}${st.bonus.total ? `${st.bonus.total > 0 ? '+' : '−'}${Math.abs(st.bonus.total)}` : ''}`);
      const fx = formatEffect(c.effect ?? {});
      if (fx) bits.push(fx);
      return { index: i, label: c.label, ok: st.ok, why: st.why, effectText: bits.join(' · ') };
    });
}

// ---------------------------------------------------------------- the boss's tower

export function hqInfo(s) {
  const boss = byId(data.bosses, career.currentBoss(s));
  const snap = snapshot(s);
  const sc = data.scenes[boss.id];
  const changes = snap.f.healthChanges.map((c) => `${c.name} ${c.pct > 0 ? '+' : ''}${c.pct}%`).join(', ');
  return {
    boss,
    scene: sc,
    meterNote: `Full at ${snap.meterMax}${changes ? ` (normally ${boss.health}; ${changes})` : ''}`,
    attacks: boss.attacks.map((atk) => ({
      name: atk.name,
      cost: snap.costs[atk.id] === null ? `-${atk.heal} ${sc.meter}` : `-${snap.costs[atk.id]} Energy`,
      tip: attackTip(snap.f, atk),
    })),
    weak: fitsText(snap.f),
    weakHave: snap.f.actions.some((a) => (boss.fits[a.type] ?? 1) > 1),
    energy: `${s.stats.energy}/${s.stats.maxEnergy}`,
    fightItems: career.fightItems(s).map((id) => byId(data.items, id)),
    rent: career.rentStatus(s),
    timeLeft: s.career.round.timeLeft,
  };
}

// "45% or more Energy left is 3 stars, 20% or more is 2 stars"
export function starsRule() {
  return data.fight.stars.filter((r) => r.minEnergyPct > 0).map((r) => `${r.minEnergyPct}% or more Energy left is ${r.stars} stars`).join(', ');
}
