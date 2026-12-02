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
import { eventChoiceStatus, missing, rollDie, applyChoiceSkills } from './college.js';
import { syncSkills, hasSkill, skillById, gainSkill, loseSkill, usedThisRound, useThisRound, newRound } from './skills.js';
import { summary } from './battle.js';
import { pickEvent } from './events.js';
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
  syncSkills(s); // a change may earn a skill or set a hidden condition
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
  syncSkills(s);
  beginRound(s);
}

// A new Round begins (prep, then the fight): once-per-Round skills are fresh
// again, and Financial Freedom pays out. Returns the money it added.
function beginRound(s) {
  newRound(s);
  if (!hasSkill(s, 'financialFreedom')) return 0;
  return applyCareerEffect(s, { money: skillById('financialFreedom').effect.moneyPerRound }).money ?? 0;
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

// What an item costs you. The Bargaining skill takes a little off the dear ones.
export function itemCost(s, item) {
  if (!hasSkill(s, 'bargaining')) return item.cost;
  const e = skillById('bargaining').effect;
  return item.cost >= e.onCostAtLeast ? item.cost - e.discount : item.cost;
}

export function itemShopStatus(s, itemId) {
  const item = byId(data.items, itemId);
  const cost = itemCost(s, item);
  if (s.career.items.length >= data.shop.maxCarried) {
    return { item, cost, ok: false, why: `You can carry ${data.shop.maxCarried}` };
  }
  if (s.stats.money < cost) {
    return { item, cost, ok: false, why: `Needs ${moneyText(cost)} (you have ${moneyText(s.stats.money)})` };
  }
  return { item, cost, ok: true, why: '' };
}

export function buyItem(s, itemId) {
  const st = itemShopStatus(s, itemId);
  if (!st.ok) throw new Error(`Can't buy ${st.item.name}: ${st.why}`);
  s.stats.money -= st.cost;
  s.career.items.push(itemId);
  // New in your bag: the watch counts it until you look at it in the Inventory.
  if (!s.unreadItems.includes(itemId)) s.unreadItems.push(itemId);
  record(s, 'itemBought', st.item.name);
  return st.item;
}

// ---------------------------------------------------------------- conditional skills

/*
  Borrow Money: once per Round, a friend lends you money (more with Charisma).
  It doesn't use a prep action. You carry the hidden condition Outstanding Debt
  until it comes back out of your next paycheck (repayDebt, below).
*/
export function borrowStatus(s) {
  if (!hasSkill(s, 'borrowMoney')) return { has: false, ok: false, why: '', amount: 0 };
  const e = skillById('borrowMoney').effect;
  const amount = Math.min(e.max, e.base + Math.floor(s.stats.charisma / e.perCharisma));
  const why = s.debt > 0 ? `You still owe ${moneyText(s.debt)}` : usedThisRound(s, 'borrowMoney') ? 'Once per Round' : '';
  return { has: true, ok: !why, why, amount };
}

export function borrow(s) {
  const st = borrowStatus(s);
  if (!st.ok) throw new Error(`Can't borrow: ${st.why || 'no Borrow Money skill'}`);
  useThisRound(s, 'borrowMoney');
  s.debt = st.amount;
  applyCareerEffect(s, { money: st.amount }); // also sets Outstanding Debt (syncSkills)
  return st.amount;
}

// Pay the friend back with what you have. Not enough: the friendship (and the
// skill) is gone. Either way the debt is over. Returns { amount, paid, lost }.
function repayDebt(s) {
  const amount = s.debt;
  const paid = Math.min(amount, s.stats.money);
  s.debt = 0;
  applyCareerEffect(s, { money: -paid });
  const lost = paid < amount && loseSkill(s, 'borrowMoney');
  return { amount, paid, lost };
}

/*
  Side Hustle: once per Round, spend a prep action on paid work (more with
  Discipline).
*/
export function sideHustleStatus(s) {
  if (!hasSkill(s, 'sideHustle')) return { has: false, ok: false, why: '', amount: 0 };
  const e = skillById('sideHustle').effect;
  const amount = Math.min(e.max, e.base + Math.floor(s.stats.discipline / e.perDiscipline));
  const why = usedThisRound(s, 'sideHustle') ? 'Once per Round' : s.career.prepActionsLeft <= 0 ? 'No actions left' : '';
  return { has: true, ok: !why, why, amount };
}

export function doSideHustle(s) {
  const st = sideHustleStatus(s);
  if (!st.ok) throw new Error(`Can't do a Side Hustle: ${st.why || 'no Side Hustle skill'}`);
  useThisRound(s, 'sideHustle');
  s.career.prepActionsLeft -= 1;
  applyCareerEffect(s, { money: st.amount });
  record(s, 'prepAction', 'Side Hustle');
  return st.amount;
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
  const ev = pickEvent(s, pool, rng); // the personality's odds count here too
  s.eventsSeen.push(ev.id);
  return ev;
}

// Same reply rules as college events (Resilience ignores the bad side).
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
  if (success) applyChoiceSkills(s, st.choice);
  record(s, 'eventAnswered', ev.name);
  recordAttributeGains(s, effect, ev.name);
  return { event: ev, choice: st.choice, index, die, success, effect, ignored: st.ignored, fact: ev.fact };
}

// ---------------------------------------------------------------- after a fight

/*
  Copy the fight's result into the state. After a win: stars, the paycheck
  (FIGHT.afterWin), and on to the next boss's prep. After a loss: the run ends.
  Returns the fight summary plus { paid, repaid, gift } after a win.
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
  // Skills change what a win gives: Healthy Routine (more Energy back),
  // Employer Recognition (a bigger paycheck, from the win after you earn it).
  const rest = after.energyRestorePct
    + s.skills.reduce((sum, id) => sum + (skillById(id).effect?.afterWinRestorePct ?? 0), 0) // Healthy Routine, Stress Management
    + s.hidden.reduce((sum, h) => sum + (byId(data.hiddenConditions, h.id).effect?.afterWinRestorePct ?? 0), 0); // Overworking
  const pay = after.money + (hasSkill(s, 'employerRecognition') ? skillById('employerRecognition').effect.paycheckBonus : 0);
  const paid = { ...restorePct(s, rest), ...applyCareerEffect(s, { money: pay }) };
  if (sum.stars === 3) gainSkill(s, 'employerRecognition');
  // A loan from a friend comes straight back out of the paycheck.
  // `paid` stays what actually changed (the watch marks it); `repaid` and `gift` say why.
  let repaid = null;
  let gift = 0;
  if (s.debt > 0) {
    repaid = repayDebt(s);
    paid.money = (paid.money ?? 0) - repaid.paid;
  }
  s.career.bossIndex += 1;
  s.career.prepActionsLeft = data.prep.actionsPerBoss;
  if (s.career.bossIndex >= s.career.ladder.length) {
    s.phase = 'ending';
    record(s, 'gameCompleted');
  } else {
    gift = beginRound(s);
    paid.money = (paid.money ?? 0) + gift;
  }
  return { ...sum, paid, repaid, gift };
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
