/*
  Career rules around the fights (PLAN.md section 8; Version 1.5 "Career
  Preparation and Shops"). Pure logic, no browser code, so the simulator and
  `npm run check` play the career from Node.

  A ROUND is a preparation phase in the city, then a fight. Each round has some
  Time (data/career.js PREP.timePerRound). Activities at the 12 places use the
  college dice; buying things uses no Time.

    startCareer(s)                     after graduation: round 1 begins
    currentBoss(s), roundNumber(s)     who you face next, and which round it is
    placeActivities(s, placeId)        what a place offers you right now
    prepActivityStatus(s, act, i)      can you do it (with reply i)? the roll, the costs
    doPrepActivity(s, id, i, rng)      do it: Time, the roll, the gains
    itemShopStatus / buyItem           the shops (no Time)
    usePrepItem(s, id)                 eat or drink something in the city
    borrow                             Borrow Money (Side Hustle is an activity since Version 1.9)
    prepEventDue / drawCareerEvents / chooseCareerEvent   the events halfway through a round
    rentStatus / payRent               rent, when you leave for the fight
    finishFight(s, fight)              the Score, stars, the reward, Energy back, the next round
    finalEnding(s)                     which ending your final Score gives
*/

import { data, byId } from '../data/index.js';
import {
  missing, rollDie, rollBonus, twiceSkill, energyFor,
  jobPayFor, gainFor, outcomeFor, addProject, resolveEvent, commitment, projectSafety,
} from './college.js';
import {
  syncSkills, hasSkill, skillById, gainSkill, loseSkill, usedThisRound, useThisRound, newRound,
  periodStart, skillEffects, requiredLess, useRequiredLess,
} from './skills.js';
import { summary, rewardFor } from './battle.js';
import { pickFact } from './facts.js';
import { cityEvents } from './events.js';
import { hasHidden, endPeriod, afterPayment } from './hidden.js';
import { payRequired, familyHelpLeft } from './resources.js';
import { record, recordAttributeGains, recordFight, finalScore, endingForScore } from './score.js';
import { moneyText } from '../ui/format.js';

const P = () => data.prep;
export const itemById = (id) => byId(data.items, id);
export const placeById = (id) => byId(data.places, id);
export const prepActivityById = (id) => byId(data.prepActivities, id);

// Add an effect during the career. Energy stays between 1 and max Energy
// (nothing in the city can knock you out before a fight); nothing else goes below 0.
// Raising Max Energy raises Energy with it.
export function applyCareerEffect(s, effect) {
  const applied = {};
  for (const [key, amount] of Object.entries(effect)) {
    if (!amount) continue;
    const box = key in s.counters ? s.counters : s.stats;
    const before = box[key];
    let after = Math.max(0, before + amount);
    if (key === 'energy') after = Math.min(s.stats.maxEnergy, Math.max(1, after));
    box[key] = after;
    applied[key] = after - before;
    if (key === 'maxEnergy' && amount > 0) s.stats.energy = Math.min(s.stats.maxEnergy, s.stats.energy + applied[key]);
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
  s.career.stars = [];
  s.career.results = [];
  s.career.lostTo = null;
  s.career.failed = null;
  s.career.log = [];
  syncSkills(s);
  return beginRound(s);
}

export function currentBoss(s) {
  return s.career.ladder[s.career.bossIndex];
}
export const roundNumber = (s) => s.career.bossIndex + 1;
export const roundCount = (s) => s.career.ladder.length;

// You have a job once you have beaten The Job Hunt (PREP.employedAfter).
export function employed(s) {
  return s.career.ladder.indexOf(P().employedAfter) < s.career.bossIndex;
}

export function paycheckAmount(s) {
  return P().paycheck + (hasSkill(s, 'employerRecognition') ? skillById('employerRecognition').effect.paycheckBonus : 0);
}

/*
  A new round begins: its Time, fresh once-per-round skills, and the recurring
  events (design document): a paycheck once you have a job, Financial Freedom,
  and a loan from a friend coming due. Returns the news for the screen:
    [{ kind: 'paycheck' | 'gift' | 'repaid', money, ... }]
*/
export function beginRound(s) {
  newRound(s);
  const total = P().timePerRound[s.career.bossIndex] ?? P().timePerRound.at(-1);
  s.career.round = { number: roundNumber(s), total, timeLeft: total, eventDone: false, rentPaid: false };
  const news = [];
  if (employed(s)) {
    const pay = paycheckAmount(s);
    applyCareerEffect(s, { money: pay });
    news.push({ kind: 'paycheck', money: pay });
  }
  if (hasSkill(s, 'financialFreedom')) {
    const gift = applyCareerEffect(s, { money: skillById('financialFreedom').effect.moneyPerRound }).money ?? 0;
    if (gift) news.push({ kind: 'gift', money: gift });
  }
  if (s.debt > 0) news.push({ kind: 'repaid', ...repayDebt(s) });
  // Version 1.9: skills that help as a round begins (Financial Literacy, Close
  // Friendship), and a mentor who offers a call (Professional Mentor).
  news.push(...periodStart(s, applyCareerEffect));
  for (const { skill, e } of skillEffects(s, 'roundItem')) {
    if (owns(s, e) || consumablesCarried(s) >= P().maxConsumables) continue;
    giveItem(s, e);
    news.push({ kind: 'skill', skill: skill.id, item: e });
  }
  s.career.round.news = news;
  return news;
}

// ---------------------------------------------------------------- places and activities

// The activities a place offers right now: some only before you have a job
// (a résumé), some only after (a team dinner).
// Version 1.9: some only for a skill you hold (needsSkill: Side Hustle's gig).
export function placeActivities(s, placeId) {
  const job = employed(s);
  return data.prepActivities.filter((a) => a.place === placeId && (a.employed === undefined || a.employed === job) && (!a.onlyIfLost || s.skillsLost[a.onlyIfLost]) && (!a.needsSkill || hasSkill(s, a.needsSkill)));
}

// Money from a skill's own formula (skillPay: Side Hustle): base + attribute / per, at most max.
export function skillPayFor(s, skillId) {
  const e = skillById(skillId).effect.pay;
  let n = e.base;
  for (const [key, per] of Object.entries(e.per ?? {})) n += Math.floor(s.stats[key] / per);
  return Math.min(e.max, n);
}

// +1 from equipment you own for this place (a Mechanical Keyboard at the Coworking Space).
function equipmentBonus(s, act) {
  return s.career.items
    .filter((id, i, all) => all.indexOf(id) === i)
    .map(itemById)
    .filter((it) => it.rollPlus?.place === act.place)
    .map((it) => ({ label: it.name, amount: it.rollPlus.amount, item: it.id }));
}

// The Energy an activity gives or costs you: a rest gives a share of Max
// Energy; Stress Management makes rest give more, Focus makes some things cheaper.
function energyOf(s, act, choice) {
  let energy = act.energy ?? 0;
  if (act.energyPct) energy += Math.round((s.stats.maxEnergy * act.energyPct) / 100);
  energy = energyFor(s, { ...act, energy });
  return energy + (choice?.energy ?? 0);
}

/*
  Can the player do this activity (with reply `choiceIndex`) right now?
    ok, why, kind   kind: 'needs' | 'time' | 'money' | 'energy' | 'lost'
    time, money, energy   what it will cost or give (money: the pay for a fixed job)
    sides, bonus, twice   the roll (sides 0 = not rolled), as in college
*/
export function prepActivityStatus(s, act, choiceIndex = null) {
  const choice = choiceIndex === null ? null : act.choices?.[choiceIndex] ?? null;
  const sides = act.difficulty ? data.difficulty[act.difficulty].sides : 0;
  const base = rollBonus(s, act);
  const equip = sides ? equipmentBonus(s, act) : [];
  const parts = sides ? [...base.parts, ...equip] : [];
  if (sides && choice?.rollBonus) parts.push({ label: 'Your choice', amount: choice.rollBonus });
  const twiceBy = sides ? twiceSkill(s, act) : null;
  const money = (act.pay ? 0 : act.skillPay ? skillPayFor(s, act.skillPay) : jobPayFor(s, act, act.money ?? 0)) + (choice?.money ?? 0);
  const out = {
    act,
    choice,
    time: act.time + (choice?.time ?? 0),
    money,
    energy: energyOf(s, act, choice),
    sides,
    bonus: { total: parts.reduce((sum, p) => sum + p.amount, 0), parts },
    twice: Boolean(twiceBy),
    twiceSkill: twiceBy,
  };
  const no = (kind, why) => ({ ...out, ok: false, kind, why });
  const miss = [...missing(s, act.needs), ...missing(s, choice?.needs)];
  if (miss.length) return no('needs', `Needs ${miss.map((m) => `${m.key === 'projects' ? 'Portfolio' : data.stats.find((x) => x.key === m.key)?.label ?? data.counters.find((x) => x.key === m.key)?.label ?? m.key} ${m.need}`).join(', ')}`);
  if (act.onlyIfLost && !s.skillsLost[act.onlyIfLost]) return no('lost', 'Nothing to recover');
  if (act.needsSkill && !hasSkill(s, act.needsSkill)) return no('needs', `Needs ${skillById(act.needsSkill).name}`);
  if (act.oncePerRound && usedThisRound(s, act.id)) return no('done', 'Once per Round');
  if (out.time > s.career.round.timeLeft) return no('time', `Needs ${out.time} Time (${s.career.round.timeLeft} left)`);
  if (money < 0 && s.stats.money + money < 0) return no('money', `Needs ${moneyText(-money)} (you have ${moneyText(s.stats.money)})`);
  if (out.energy < 0 && s.stats.energy + out.energy < 1) return no('energy', 'Not enough Energy. Rest first.');
  return { ...out, ok: true, why: '' };
}

/*
  Do an activity with reply `choiceIndex` (null = its only reply). Spends the
  Time, rolls, adds the gains. Returns what happened, for the screen and the
  watch. Throws if it can't be done (the screen greys those out first).
*/
export function doPrepActivity(s, id, choiceIndex = null, rng = Math.random) {
  const act = prepActivityById(id);
  const st = prepActivityStatus(s, act, choiceIndex);
  if (!st.ok) throw new Error(`Can't do ${act.name}: ${st.why}`);
  s.career.round.timeLeft -= st.time;
  if (act.oncePerRound) useThisRound(s, act.id);

  let dice = [];
  let final = null;
  let outcome = null;
  if (st.sides) {
    dice = st.twice ? [rollDie(rng, st.sides), rollDie(rng, st.sides)] : [rollDie(rng, st.sides)];
    final = Math.max(0, Math.max(...dice) + st.bonus.total);
    outcome = outcomeFor(final, st.sides);
  }

  const effect = { ...gainFor({ gain: act.gain ?? {} }, outcome?.id) };
  for (const [k, n] of Object.entries(st.choice?.effect ?? {})) effect[k] = (effect[k] ?? 0) + n;
  const pay = act.pay ? jobPayFor(s, act, act.pay[outcome.id]) : 0;
  const money = st.money + pay;
  if (money) effect.money = (effect.money ?? 0) + money;
  if (st.energy) effect.energy = (effect.energy ?? 0) + st.energy;

  // A project to show for it (Satisfactory or better, as in college; Poor is
  // enough with Prototyping).
  let project = null;
  if (act.makes && outcome && outcome.from >= (projectSafety(s) ? 0.25 : 0.5)) {
    project = addProject(s, act.makes, outcome.id, act.difficulty);
    effect.projects = (effect.projects ?? 0) + project.points;
    if (project.users) effect.users = (effect.users ?? 0) + project.users;
  }

  const applied = applyCareerEffect(s, effect);
  commitment(s, act, outcome); // paid work kept or broken (engine/hidden.js)
  s.career.round.lastPlace = act.place; // that place's events are likelier now
  let item = null;
  if (act.gives) item = giveItem(s, act.gives);
  let regained = null;
  if (act.onlyIfLost && gainSkill(s, act.onlyIfLost)) regained = act.onlyIfLost;
  // A skill for doing it well (Version 1.9, as college's `award`). Never announced.
  let awarded = null;
  for (const a of [act.award ?? []].flat()) {
    if (outcome && outcome.from >= byId(data.outcomes, a.atLeast).from && gainSkill(s, a.skill)) awarded = a.skill;
  }

  recordAttributeGains(s, applied, act.name);

  const done = {
    kind: 'prep', id: act.id, act, choice: st.choice, round: roundNumber(s), time: st.time,
    dice, kept: dice.length ? Math.max(...dice) : null, sides: st.sides, bonus: st.bonus.total, bonusParts: st.bonus.parts,
    final, outcome, effect: applied, project, item, regained, awarded,
    // A fact after it, if one fits and this run hasn't shown it yet (Version 1.10).
    fact: pickFact(s, act),
  };
  s.career.log.push(done);
  syncSkills(s);
  return done;
}

// ---------------------------------------------------------------- items

const isConsumable = (id) => itemById(id).kind === 'consumable';
export const consumablesCarried = (s) => s.career.items.filter(isConsumable).length;
export const owns = (s, id) => s.career.items.includes(id);

// What an item costs you. The Bargaining skill takes a little off the dear ones.
export function itemCost(s, item) {
  if (!hasSkill(s, 'bargaining')) return item.cost;
  const e = skillById('bargaining').effect;
  return item.cost >= e.onCostAtLeast ? item.cost - e.discount : item.cost;
}

// Can you buy it? Consumables: up to PREP.maxConsumables. Equipment and
// utilities: one of each, kept.
export function itemShopStatus(s, itemId) {
  const item = itemById(itemId);
  const cost = itemCost(s, item);
  const no = (why) => ({ item, cost, ok: false, why });
  if (item.kind !== 'consumable' && owns(s, itemId)) return no('You own one');
  if (item.kind === 'consumable' && consumablesCarried(s) >= P().maxConsumables) return no(`You can carry ${P().maxConsumables}`);
  if (s.stats.money < cost) return no(`Needs ${moneyText(cost)}`);
  return { item, cost, ok: true, why: '' };
}

function giveItem(s, itemId) {
  s.career.items.push(itemId);
  // New in your bag: the watch counts it until you look at it in the Inventory.
  if (!s.unreadItems.includes(itemId)) s.unreadItems.push(itemId);
  return itemById(itemId);
}

export function buyItem(s, itemId) {
  const st = itemShopStatus(s, itemId);
  if (!st.ok) throw new Error(`Can't buy ${st.item.name}: ${st.why}`);
  s.stats.money -= st.cost;
  return giveItem(s, itemId);
}

// Eat or drink something in the city (items with a `prep` effect).
export function usePrepItemStatus(s, itemId) {
  const item = itemById(itemId);
  if (!item.prep) return { ok: false, why: item.effect ? 'Only in a fight' : '' };
  if (!owns(s, itemId)) return { ok: false, why: "You don't have one" };
  if (item.prep.energy && !item.prep.maxEnergy && s.stats.energy >= s.stats.maxEnergy) return { ok: false, why: 'Your Energy is full' };
  return { ok: true, why: '' };
}
// What eating it does for you: Meal Preparation (foodBonus) adds Energy to food.
export function prepItemEffect(s, itemId) {
  const prep = { ...itemById(itemId).prep };
  if (itemById(itemId).food && prep.energy) prep.energy += skillEffects(s, 'foodBonus').reduce((n, x) => n + x.e, 0);
  return prep;
}
export function usePrepItem(s, itemId) {
  const st = usePrepItemStatus(s, itemId);
  if (!st.ok) throw new Error(`Can't use ${itemId}: ${st.why}`);
  const prep = prepItemEffect(s, itemId);
  s.career.items.splice(s.career.items.indexOf(itemId), 1);
  return applyCareerEffect(s, prep);
}

// The items a fight can use (the rest stay in your bag while you fight).
export const fightItems = (s) => s.career.items.filter((id) => itemById(id).effect);

// ---------------------------------------------------------------- the two prep skills

/*
  Borrow Money: when you leave for the fight short of the rent, a friend offers
  a loan (more with Charisma), once per Round (src/ui/borrowOffer.js). You
  carry the hidden condition Outstanding Debt until it comes due at the start
  of the next round (repayDebt, below). Nobody offers while you keep to
  yourself (Social Isolation).
*/
export function borrowStatus(s) {
  if (!hasSkill(s, 'borrowMoney')) return { has: false, ok: false, why: '', amount: 0 };
  const e = skillById('borrowMoney').effect;
  const amount = Math.min(e.max, e.base + Math.floor(s.stats.charisma / e.perCharisma));
  const why = s.debt > 0 ? `You still owe ${moneyText(s.debt)}` : usedThisRound(s, 'borrowMoney') ? 'Once per Round' : hasHidden(s, 'socialIsolation') ? 'Nobody to ask' : '';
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

// The design's Debt Repayment (a recurring event): pay the friend back with what
// you have. Not enough: the friendship (a friend, and the skill) is gone. Either
// way the debt is over. Returns { amount, paid, lost }.
function repayDebt(s) {
  const amount = s.debt;
  const paid = Math.min(amount, s.stats.money);
  s.debt = 0;
  applyCareerEffect(s, { money: -paid });
  if (paid < amount) applyCareerEffect(s, { friends: -1 }); // first, so a new friend can bring the skill back
  const lost = paid < amount && loseSkill(s, 'borrowMoney');
  return { amount, paid, lost, money: -paid };
}


// ---------------------------------------------------------------- events

// Events come once half the round's Time is spent (engine/events.js cityEvents:
// an emergency or consequence from round 1, one from the pool from round 2).
// The screen asks after every activity.
export function prepEventDue(s) {
  const r = s.career.round;
  return !r.eventDone && r.timeLeft <= r.total / 2;
}

// The events that arrive now, in order (often none in round 1). The place you
// were just at makes its own events likelier.
export function drawCareerEvents(s, rng = Math.random) {
  s.career.round.eventDone = true;
  return cityEvents(s, rng, { place: s.career.round.lastPlace });
}

// Same reply rules as college events (Resilience ignores the bad side).
export function chooseCareerEvent(s, ev, index, rng = Math.random) {
  const out = resolveEvent(s, ev, index, rng, applyCareerEffect);
  s.career.log.push({ kind: 'event', id: ev.id, round: roundNumber(s), choice: index, success: out.success });
  return out;
}

// ---------------------------------------------------------------- rent

// Rent is paid when you leave for the fight. Family may cover it (by finances).
// Resourcefulness takes a little off when you are short (engine/skills.js).
export const rentFor = (s) => P().rent - requiredLess(s, P().rent);
export function rentStatus(s) {
  const amount = rentFor(s);
  const short = Math.max(0, amount - s.stats.money);
  const help = familyHelpLeft(s);
  return { amount, short, canPay: short === 0, help, endsRun: short > 0 && help <= 0, paid: s.career.round.rentPaid };
}

// Returns payRequired's answer. Nobody can cover it: the run ends here.
export function payRent(s) {
  const r = s.career.round;
  if (r.rentPaid) return { paid: true, already: true };
  const rent = rentFor(s);
  if (rent < P().rent) useRequiredLess(s);
  const out = payRequired(s, rent, `Rent, round ${roundNumber(s)}`);
  r.rentPaid = out.paid;
  if (out.paid) {
    roundHabits(s);
    afterPayment(s); // money to spare counts toward clearing Financial Instability
  }
  if (!out.paid) {
    s.career.failed = 'rent';
    s.phase = 'ending';
  }
  syncSkills(s);
  return { ...out, amount: rent };
}

// The round's habits (engine/hidden.js endPeriod), as you leave for the fight.
function roundHabits(s) {
  const r = s.career.round;
  const acts = s.career.log.filter((e) => e.kind === 'prep' && e.round === r.number);
  const cat = (c) => acts.some((e) => e.act?.cat === c);
  endPeriod(s, {
    rested: cat('rest'),
    // Extra paid work on top of the job (the job alone doesn't count: everyone has one).
    worked: cat('employment'),
    social: cat('socialize'),
  });
}

// ---------------------------------------------------------------- after a fight

/*
  Copy the fight's result into the state. After a win: its Score lines and stars
  (from the round's Score, engine/score.js), Energy back
  (FIGHT.afterWin), and the next round begins (with its paycheck). After a loss
  the run ends. Returns the fight summary plus { restored, news } after a win.
*/
export function finishFight(s, fight) {
  const sum = summary(fight);
  s.stats.energy = fight.player.energy;
  // Items the fight couldn't use stayed in your bag; the fight's own come back as they are.
  s.career.items = [...s.career.items.filter((id) => !itemById(id).effect), ...fight.items];
  s.career.results.push(sum);

  if (sum.result !== 'won') {
    s.career.lostTo = fight.boss.id;
    s.phase = 'ending';
    return sum;
  }
  // The reward is worked out before the fight's Score lines are written, so its
  // stars (from the round's Score, engine/score.js) match the "why" card's.
  const reward = rewardFor(s, fight);
  const stars = recordFight(s, fight); // the win, Energy left, speed, the rating
  s.career.stars.push(stars);
  sum.stars = stars;
  // The win's reward (Version 1.6, battle.rewardFor): the boss's own reward,
  // Employer Recognition for a first 3-star win, and Energy back (40%, more
  // with Healthy Routine or Stress Management, less with Overworking).
  const gained = Object.keys(reward.effect).length ? applyCareerEffect(s, reward.effect) : {};
  for (const id of reward.skills) gainSkill(s, id);
  const restored = restorePct(s, reward.energyPct);
  s.career.bossIndex += 1;
  let news = [];
  if (s.career.bossIndex >= s.career.ladder.length) {
    s.phase = 'ending';
    record(s, 'gameCompleted');
  } else {
    news = beginRound(s);
  }
  return { ...sum, restored, reward: { ...reward, gained }, news };
}

// The final ending for a run that beat all five bosses (null otherwise), from
// the final Score (Version 1.8; it was total stars).
export function finalEnding(s) {
  if (s.career.lostTo || s.career.failed || s.career.bossIndex < s.career.ladder.length) return null;
  return endingForScore(finalScore(s));
}
