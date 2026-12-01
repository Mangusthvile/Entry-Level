/*
  The career loop (Stage 6, PLAN.md sections 4 and 8):

    graduation -> prep map -> (event before bosses 2 to 5) -> fight -> "why" card
               -> next prep map ... -> an ending

  The rules are in src/engine/career.js. This file only moves between screens
  and remembers a few things the screens need:

    run.s      the run being played (normally the game's one `state`)
    run.whys   the "why" card of every fight so far (the endings show them)
    run.paid   what the last win changed ({ energy, money }), for the prep map
    run.why    why the money isn't just the paycheck: a loan repaid, Financial Freedom

  Use:
    beginCareer(state)       from graduation: boss 1's prep map
    goFight()                from the prep map's HQ pin
    restartSameCharacter()   same creator choices, back to the start of college
    restartFresh()           back to the character creator
*/

import { showScreen } from './router.js';
import * as career from '../engine/career.js';
import { whyFor } from '../engine/why.js';
import { state, newRun, resetState } from '../state.js';
import { moneyText } from './format.js';

export const run = { s: state, whys: [], paid: null, why: '' };

// "$500 went back to your friend" / "+$200 from family" (Version 1.2 skills).
function paidNote(out) {
  const bits = [];
  if (out.repaid) bits.push(out.repaid.lost ? `you could only repay ${moneyText(out.repaid.paid)} of ${moneyText(out.repaid.amount)}` : `${moneyText(out.repaid.paid)} went back to your friend`);
  if (out.gift) bits.push(`${moneyText(out.gift)} of it from family`);
  return bits.join(', ');
}

export function beginCareer(s) {
  run.s = s;
  run.whys = [];
  run.paid = null;
  run.why = '';
  career.startCareer(s); // Energy full, boss 1 next
  showScreen('prep');
}

// The boss ladder as the fight screen and the ladder pieces want it.
export function ladderOf(s) {
  return { ids: s.career.ladder, index: s.career.bossIndex, stars: s.career.stars };
}

export function goFight() {
  const s = run.s;
  const lastBoss = s.career.bossIndex === s.career.ladder.length - 1;
  showScreen('fight', {
    state: s,
    bossId: career.currentBoss(s),
    ladder: ladderOf(s),
    // After a win: the "why" card, then on. After a loss: no card here, because
    // the defeat ending shows it (with the advice line and the restart buttons).
    buttons: (fight) =>
      fight.result === 'won'
        ? [{ label: lastBoss ? 'See how it ends' : 'On to the next one', act: 'next', primary: true }]
        : null,
    onDone(act, fight) {
      run.whys.push(whyFor(s, fight));
      const out = career.finishFight(s, fight); // stars, paycheck, next boss (or the run ends)
      run.paid = out.paid ?? null;
      run.why = paidNote(out);
      showScreen(s.phase === 'ending' ? 'ending' : 'prep');
    },
  });
}

// Same name, portrait, interest, finances and personality; college starts over.
// (Not "the same graduate at boss 1": that would be a retry, and the point of
// the game is that a different college gives a different career.)
export function restartSameCharacter() {
  const c = run.s.character;
  newRun({ name: c.name, interest: c.interest, finance: c.finance, personality: { ...c.personality }, avatar: c.avatar });
  run.s = state;
  run.whys = [];
  run.paid = null;
  run.why = '';
  showScreen('college');
}

export function restartFresh() {
  resetState();
  run.s = state;
  run.whys = [];
  run.paid = null;
  run.why = '';
  showScreen('creator');
}
