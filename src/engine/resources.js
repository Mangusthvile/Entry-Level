/*
  Resource rules (Version 1.1; design document "Statistic System").
  No browser code, so the simulator and npm run check can use them.

  Money
    Spending down to $0 by choice is fine. Trouble only comes when a REQUIRED
    payment (tuition, rent, a debt) can't be paid. Then family covers it, a
    limited number of times by finances (data/creator.js familyHelp). When that
    help is gone, the run ends (s.brokeOut = true). The 1% never run out.
    College bills and the city's rent use payRequired (engine/college.js payBills,
    engine/career.js payRent). Family covering one is the Family Assistance
    event (data/events.js RECURRING_EVENTS) and can start Financial Instability.

  Energy
    In a fight, 0 Energy loses (engine/battle.js). In college and prep, 0 Energy
    means you have to rest before anything demanding (mustRest). In college
    activities cost Energy and Rest gives it back (Version 1.3).
*/

import { data, byId } from '../data/index.js';
import { record } from './score.js';
import { bump } from './hidden.js';

function tier(s) {
  return byId(data.financeTiers, s.character.finance);
}

// How many more times family can help ("unlimited" for the 1%).
export function familyHelpLeft(s) {
  const help = tier(s).familyHelp;
  if (help.unlimited) return Infinity;
  return Math.max(0, help.times - (s.familyHelpUsed ?? 0));
}

/*
  Pay a required amount. Returns what happened:
    { paid: true }                         paid from your own money
    { paid: true, helped: n }              family added n so it could be paid
    { paid: false, brokeOut: true }        couldn't pay and no help left: the run ends
*/
export function payRequired(s, amount, reason = '') {
  if (s.stats.money >= amount) {
    s.stats.money -= amount;
    return { paid: true };
  }
  if (familyHelpLeft(s) > 0) {
    const short = amount - s.stats.money;
    const helped = short + tier(s).familyHelp.amount;
    s.familyHelpUsed = (s.familyHelpUsed ?? 0) + 1;
    s.stats.money = s.stats.money + helped - amount;
    record(s, 'familyHelp', reason);
    bump(s, 'familyHelped'); // Version 1.7: this is how Financial Instability starts
    return { paid: true, helped };
  }
  s.brokeOut = true;
  record(s, 'financialMiss', reason);
  return { paid: false, brokeOut: true };
}

// True when Energy is out and the next demanding thing must be rest (college, prep).
export function mustRest(s) {
  return s.stats.energy <= 0;
}
