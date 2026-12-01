/*
  Career rules around the fights (PLAN.md section 8): prep actions, the shop,
  career events, and what happens after a fight. Pure logic, no browser code.
  Stage 4 needs these so the simulator can play the whole ladder; the Stage 6
  screens will call the same functions.

    startCareer(s)                 after graduation: Energy full, boss 1 next
    currentBoss(s)                 the boss id you face next
    doPrepAction(s, id)            one of the two prep actions before a boss
    buyItem(s, id)                 the shop (does not use an action)
    drawCareerEvent / chooseCareerEvent   the event before bosses 2 to 5
    finishFight(s, fight)          copy Energy and items back, stars, paycheck
    finalEnding(s)                 which ending your total stars give
*/

import { data, byId } from '../data/index.js';
import { eventChoiceStatus, missing, rollDie } from './college.js';
import { summary } from './battle.js';
import { record, recordAttributeGains } from './score.js';
import { moneyText } from '../ui/format.js';

// Add an effect during the career. Energy stays between 1 and max Energy
// (an event can't knock you out before a fight starts); nothing else goes below 0.
export function applyCareerEffect(s, effect) {
  const applied = {};
  for (const [key, amount] of Object.entries(effect)) {
    const box = key in s.counters ? s.counters : s.stats;
    const before = box[key];
    let after = Math.max(0, before + amount);
    if (key === 'energy') after = Math.min(s.stats.maxEnergy, Math.max(1, after));
    box[key] = after;
    applied[key] = after - before;
  }
  return applied;
}

function restorePct(s, pct) {
  return applyCareerEffect(s, { energy: Math.round((s.stats.maxEnergy * pct) / 100) });
}

export function startCareer(s) {
  s.phase = 'career';
  s.stats.energy = s.stats.maxEnergy;
  s.career.bossIndex = 0;
  s.career.prepActionsLeft = data.prep.actionsPerBoss;
  s.career.stars = [];
  s.career.results = [];
  s.career.lostTo = null;
}

export function currentBoss(s) {
  return s.career.ladder[s.career.bossIndex];
}

// ---------------------------------------------------------------- prep

export function doPrepAction(s, actionId) {
  if (s.career.prepActionsLeft <= 0) throw new Error('No prep actions left');
  const act = byId(data.prepActions, actionId);
  s.career.prepActionsLeft -= 1;
  const { energyRestorePct, ...rest } = act.effect;
  const applied = energyRestorePct ? restorePct(s, energyRestorePct) : {};
  Object.assign(applied, applyCareerEffect(s, rest));
  record(s, 'prepAction', act.name);
  recordAttributeGains(s, applied, act.name);
  return { act, effect: applied };
}

// ---------------------------------------------------------------- shop

export function itemShopStatus(s, itemId) {
  const item = byId(data.items, itemId);
  if (s.career.items.length >= data.shop.maxCarried) {
    return { item, ok: false, why: `You can carry ${data.shop.maxCarried}` };
  }
  if (s.stats.money < item.cost) {
    return { item, ok: false, why: `Needs ${moneyText(item.cost)} (you have ${moneyText(s.stats.money)})` };
  }
  return { item, ok: true, why: '' };
}

export function buyItem(s, itemId) {
  const st = itemShopStatus(s, itemId);
  if (!st.ok) throw new Error(`Can't buy ${st.item.name}: ${st.why}`);
  s.stats.money -= st.item.cost;
  s.career.items.push(itemId);
  record(s, 'itemBought', st.item.name);
  return st.item;
}

// ---------------------------------------------------------------- events

// Is there an event before the boss you face next? (PREP.eventBeforeBosses)
export function eventDue(s) {
  return data.prep.eventBeforeBosses.includes(s.career.bossIndex + 1);
}

export function drawCareerEvent(s, rng = Math.random) {
  const pool = data.careerEvents.filter(
    (e) => !s.eventsSeen.includes(e.id) && missing(s, e.needs).length === 0,
  );
  if (pool.length === 0) return null;
  const ev = pool[Math.floor(rng() * pool.length)];
  s.eventsSeen.push(ev.id);
  return ev;
}

// Same reply rules as college events (Perceiving ignores the bad side).
export function chooseCareerEvent(s, ev, index, rng = Math.random) {
  const st = eventChoiceStatus(s, ev, index);
  if (!st.ok) throw new Error(`Can't choose "${st.choice.label}": ${st.why}`);
  let die = null;
  let success = true;
  if (st.roll) {
    die = rollDie(rng);
    success = die >= st.roll.atLeast;
  }
  const effect = success ? applyCareerEffect(s, st.effect) : {};
  record(s, 'eventAnswered', ev.name);
  recordAttributeGains(s, effect, ev.name);
  return { event: ev, choice: st.choice, index, die, success, effect, ignored: st.ignored, fact: ev.fact };
}

// ---------------------------------------------------------------- after a fight

/*
  Copy the fight's result into the state. After a win: stars, the paycheck
  (FIGHT.afterWin), and on to the next boss's prep. After a loss: the run ends.
  Returns the fight summary plus { paid } after a win.
*/
export function finishFight(s, fight) {
  const sum = summary(fight);
  s.stats.energy = fight.player.energy;
  s.career.items = [...fight.items];
  s.career.results.push(sum);

  if (sum.result !== 'won') {
    s.career.lostTo = fight.boss.id;
    s.phase = 'ending';
    record(s, 'bossLost', fight.boss.name);
    return sum;
  }
  s.career.stars.push(sum.stars);
  record(s, 'bossBeaten', `${fight.boss.name}, ${sum.stars} stars`);
  const after = data.fight.afterWin;
  const paid = { ...restorePct(s, after.energyRestorePct), ...applyCareerEffect(s, { money: after.money }) };
  s.career.bossIndex += 1;
  s.career.prepActionsLeft = data.prep.actionsPerBoss;
  if (s.career.bossIndex >= s.career.ladder.length) {
    s.phase = 'ending';
    record(s, 'gameCompleted');
  }
  return { ...sum, paid };
}

export function totalStars(s) {
  return s.career.stars.reduce((a, b) => a + b, 0);
}

// The final ending for a run that beat all five bosses (null otherwise).
export function finalEnding(s) {
  if (s.career.lostTo || s.career.bossIndex < s.career.ladder.length) return null;
  const n = totalStars(s);
  return data.finalEndings.find((e) => n >= e.minStars && n <= e.maxStars) ?? null;
}
