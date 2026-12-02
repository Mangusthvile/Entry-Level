/*
  Sound effects (Stage 8, PLAN.md section 12). JDSherbert's Ultimate UI SFX
  Pack, copied and renamed by `npm run sfx` (scripts/copy-sfx.js picks which
  file is which). The files are not in git, so the game must also work with
  none of them: anything that fails to load just stays silent.

  How it works, in plain words:
    - Nothing loads or plays until the player's first click or key press
      (browsers block sound before that anyway).
    - Buttons get their sounds from one listener on the whole page, so screens
      don't need any sound code: pointing at a button ticks, clicking it
      clicks, clicking a greyed-out one buzzes (error).
    - A button can ask for a different sound with data-sound="back" (or
      "open", "close", "none", ...).
    - Other moments call play('open'), hit('player'), ... where they happen.

  Use:
    initSound()             once, in main.js
    play('error')           anywhere
    hit('player' | 'boss')  a hit lands in a fight (rotates and thins out)
    setMuted(true) / isMuted() / onMuteChange(fn)
*/

// How loud each sound plays, on top of the overall volume (VOLUMES). The pack's files are all
// about equally loud, so these only make the frequent ones quieter.
import { getSetting, onSettingChange } from './settings.js';

const SOUNDS = {
  hover: 0.35,
  click: 0.7,
  back: 0.7,
  error: 0.55,
  open: 0.75,
  close: 0.6,
  swipe: 0.35,
  hit1: 0.5, hit2: 0.5, hit3: 0.5,
  bossHit1: 0.65, bossHit2: 0.55,
  win: 0.8,
  lose: 0.7,
  tick: 0.2, // the Score counting up (Version 1.8): quiet, it repeats
  highScore: 0.9,
  notify: 0.6, // a tutorial note on the watch (Version 1.11)
};
// "Keep the volume low by default": Normal is 30%. The Settings app can change it.
const VOLUMES = { quiet: 0.14, normal: 0.3, loud: 0.55 };
const volumeNow = () => VOLUMES[getSetting('volume')];
const HIT_GAP = 0.26;          // seconds: at most one hit sound per side this often
const HOVER_GAP = 0.06;        // seconds between hover ticks when sweeping across buttons
const MUTE_KEY = 'entryLevel.muted'; // remembered between visits, like the settings and the High Scores

let ctx = null;
let master = null;
const buffers = {};
let muted = readMuted();
const listeners = new Set();
const lastAt = {};             // name -> time it last played (for thinning out)
const turn = { player: 0, boss: 0 };

function readMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}

// ------------------------------------------------------------ loading

function unlock() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : volumeNow();
  master.connect(ctx.destination);
  for (const name of Object.keys(SOUNDS)) load(name);
}

async function load(name) {
  try {
    const res = await fetch(`/assets/sfx/${name}.mp3`);
    if (!res.ok) return;
    buffers[name] = await ctx.decodeAudioData(await res.arrayBuffer());
  } catch {
    // Missing or broken file: this sound stays silent.
  }
}

// ------------------------------------------------------------ playing

export function play(name, { gap = 0 } = {}) {
  if (!ctx || muted || !buffers[name]) return;
  const now = ctx.currentTime;
  if (gap && now - (lastAt[name] ?? -1) < gap) return;
  lastAt[name] = now;
  const src = ctx.createBufferSource();
  src.buffer = buffers[name];
  const vol = ctx.createGain();
  vol.gain.value = SOUNDS[name] ?? 0.5;
  src.connect(vol).connect(master);
  src.start();
}

// A hit lands. Rotates through the side's sounds, and plays at most one per
// HIT_GAP seconds of real time, so 2x speed doesn't sound like a machine gun
// (it just skips a few). Skip plays no hits at all: the fight screen only
// calls this for hits it shows one by one.
export function hit(side) {
  if (!ctx || muted) return;
  const key = side === 'boss' ? 'boss' : 'player';
  const names = key === 'boss' ? ['bossHit1', 'bossHit2'] : ['hit1', 'hit2', 'hit3'];
  const now = ctx.currentTime;
  if (now - (lastAt[`side:${key}`] ?? -1) < HIT_GAP) return;
  lastAt[`side:${key}`] = now;
  play(names[turn[key]++ % names.length]);
}

// ------------------------------------------------------------ mute

export function isMuted() {
  return muted;
}

export function setMuted(on) {
  muted = Boolean(on);
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch { /* private window: just don't remember */ }
  if (master) master.gain.value = muted ? 0 : volumeNow();
  for (const fn of listeners) fn(muted);
}

export function onMuteChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ------------------------------------------------------------ buttons, page-wide

// What counts as "a button" for the hover and click sounds.
const CLICKABLE = 'button, [data-place], [role="button"], a[href]';

const isOff = (el) => el.disabled || el.getAttribute('aria-disabled') === 'true';

// The Settings app changed the volume.
onSettingChange((key) => {
  if (key === 'volume' && master) master.gain.value = muted ? 0 : volumeNow();
});

export function initSound() {
  // First click or key: start the sound system (and load the files).
  const first = () => unlock();
  document.addEventListener('pointerdown', first, true);
  document.addEventListener('keydown', first, true);

  // Pointing at a button: a quiet tick, once per button. Only when the mouse
  // really moved: a screen that redraws under a still mouse ticks nothing.
  let hovered = null;
  let at = '';
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.(CLICKABLE);
    if (el === hovered) return;
    hovered = el;
    const here = `${e.clientX},${e.clientY}`;
    if (here === at) return;
    at = here;
    if (el && !isOff(el) && el.dataset.sound !== 'none') play('hover', { gap: HOVER_GAP });
  });

  // Clicking. A greyed-out button (disabled) never gets a click event, so
  // its buzz comes from pointerdown instead.
  document.addEventListener('pointerdown', (e) => {
    const el = e.target.closest?.(CLICKABLE);
    if (el?.disabled && el.dataset.sound !== 'none') play('error');
  }, true);
  document.addEventListener('click', (e) => {
    const el = e.target.closest?.(CLICKABLE);
    if (!el || el.disabled) return;
    unlock(); // keyboard clicks (Enter, Space) count as the first click too
    const asked = el.dataset.sound;
    if (asked === 'none') return;
    if (el.getAttribute('aria-disabled') === 'true') return play('error');
    play(asked || 'click');
  }, true);
}
