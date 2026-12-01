/*
  Pausing the game while something covers it (Version 1.3).

  The watch's apps and the Dictionary hold the game; a challenge that is
  running stops its clock until they let go (src/ui/fightController.js).

    holdGame('apps')        something is covering the game
    releaseGame('apps')     it is gone
    onGameHold(fn)          fn(true) when the first hold starts, fn(false) when
                            the last one ends. Returns a function that stops listening.
*/

const holds = new Set();
const listeners = new Set();

const tell = (held) => listeners.forEach((fn) => fn(held));

export function holdGame(reason) {
  const was = holds.size > 0;
  holds.add(reason);
  if (!was) tell(true);
}

export function releaseGame(reason) {
  if (!holds.delete(reason)) return;
  if (holds.size === 0) tell(false);
}

export const gameHeld = () => holds.size > 0;

export function onGameHold(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
