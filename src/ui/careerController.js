/*
  The career loop (Stage 6, PLAN.md sections 4 and 8):

    graduation -> the city (round 1) -> fight -> "why" card
               -> the city (round 2) ... -> an ending

  The rules are in src/engine/career.js. This file only moves between screens
  and remembers a few things the screens need:

    run.s      the run being played (normally the game's one `state`)
    run.whys   the "why" card of every fight so far (the endings show them)
    run.after  what the last win and the new round changed ({ energy, money }),
               so the city can open the watch with the changes marked

  Use:
    beginCareer(state)       from graduation: round 1 in the city
    goFight()                from the boss's tower in the city
    restartSameCharacter()   same creator choices, back to the start of college
    restartFresh()           back to the character creator
*/

import { showScreen } from './router.js';
import * as career from '../engine/career.js';
import { whyFor } from '../engine/why.js';
import { state, newRun, resetState } from '../state.js';

export const run = { s: state, whys: [], after: null };

// Energy back after the win, plus the money the new round brought (paycheck, gifts, a loan repaid).
function afterWin(out) {
  const money = (out.news ?? []).reduce((n, x) => n + (x.money ?? 0), 0);
  return { energy: out.restored?.energy ?? 0, money };
}

export function beginCareer(s) {
  run.s = s;
  run.whys = [];
  run.after = null;
  career.startCareer(s); // Energy full, round 1 begins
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
      const out = career.finishFight(s, fight); // stars, Energy back, the next round (or the run ends)
      run.after = out.result === 'won' ? afterWin(out) : null;
      showScreen(s.phase === 'ending' ? 'ending' : 'prep');
    },
  });
}

// Same name, portrait, interest, finances and personality; college starts over.
// (Not "the same graduate at boss 1": that would be a retry, and the point of
// the game is that a different college gives a different career.)
export function restartSameCharacter() {
  const c = run.s.character;
  newRun({ name: c.name, interest: c.interest, finance: c.finance, type: c.type, avatar: c.avatar });
  run.s = state;
  run.whys = [];
  run.after = null;
  showScreen('college');
}

export function restartFresh() {
  resetState();
  run.s = state;
  run.whys = [];
  run.after = null;
  showScreen('creator');
}
