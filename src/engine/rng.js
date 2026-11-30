/*
  Seeded random numbers. makeRng(42) gives a function that works like
  Math.random (a number from 0 up to, not including, 1), but the same seed
  always gives the same numbers. The simulator uses it so `--seed 42` prints
  the same results every time. The game itself can keep using Math.random.

  (This is the well-known "mulberry32" recipe. How it works doesn't matter;
  what matters is that it is fast and repeatable.)
*/

export function makeRng(seed = Date.now()) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
