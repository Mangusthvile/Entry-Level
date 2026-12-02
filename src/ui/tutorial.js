/*
  The tutorial (Version 2.0): short pop-ups, one small step at a time, each one
  right beside the part of the screen it is about, with a tail pointing at it.
  The words and the order are in src/data/tutorial.js.

    tip('college')                 start that lesson, if it hasn't been shown yet
    tip('fight', { hold: true })   the same, and hold the game (a running fight
                                   waits) until the lesson is over
    resetTips()                    every lesson shows again (the Settings app does
                                   this when the tutorial is turned back on)

  A lesson is a list of steps. A step goes away when:
    - you press its button ("Okay"), or
    - you click the thing it asks for (a step with `click`), or
    - the part it points at leaves the screen (you moved on).
  Then the next step shows, until the lesson is done.

  While a step with only an "Okay" button is up, the rest of the screen is
  dimmed and can't be clicked, so the part being explained stands out. A step
  that asks you to click something (or one marked `free`) leaves the screen
  usable.

  Lessons that are asked for at the same moment wait their turn. None shows
  while the watch is busy (an event or its apps are open), except a step marked
  `overWatch`, which is about that event.

  Which lessons were shown is saved in the browser (localStorage), like the
  settings, so a second run doesn't explain everything again. The Settings app
  turns the tutorial off ("Tutorial").

  Styles: .coach in src/styles/apps.css.
*/

import { data } from '../data/index.js';
import { escapeHtml as h } from './format.js';
import { play } from './sound.js';
import { getSetting, onSettingChange } from './settings.js';
import { holdGame, releaseGame } from './pause.js';

const KEY = 'entryLevel.lessonsShown';
const TICK = 120; // how often a pop-up checks where its part is (milliseconds)
const WAIT_FIRST = 1500; // how long a lesson waits for its first part to be on screen
const WAIT_NEXT = 500; // ...and a later step for its part, before that step is skipped
const GAP = 18; // between a pop-up and the part it points at
const EDGE = 8; // a pop-up stays at least this far from the window's edges

const queue = [];
let current = null; // the lesson on screen: { id, def, hold, i, el, spot, block, timer, seen, waited }

let shown = load();
function load() {
  try { return new Set(JSON.parse(localStorage.getItem(KEY)) ?? []); } catch { return new Set(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify([...shown])); } catch { /* private window: just don't remember */ }
}

export function resetTips() {
  shown = new Set();
  save();
}

// Turning the tutorial back on shows everything again.
onSettingChange((key, value) => {
  if (key === 'tips' && value === 'on') resetTips();
});

export function tip(id, { hold = false } = {}) {
  if (getSetting('tips') === 'off' || shown.has(id)) return;
  if (queue.some((q) => q.id === id) || current?.id === id) return;
  const def = data.tutorial.find((t) => t.id === id);
  if (!def) throw new Error(`No tutorial lesson "${id}" (data/tutorial.js).`);
  queue.push({ id, def, hold });
  if (!current) setTimeout(next, 450); // let the screen settle first
}

// ---------------------------------------------------------------- one lesson at a time

function next() {
  if (current || !queue.length) return;
  const item = queue.shift();
  current = { ...item, i: -1, el: null, spot: null, block: null, timer: null, seen: false, waited: 0, started: false };
  current.timer = setInterval(tick, TICK);
  advance();
}

// On to the next step (or the end of the lesson).
function advance() {
  const c = current;
  if (!c) return;
  clear(c);
  c.i += 1;
  c.seen = false;
  c.waited = 0;
  if (c.i >= c.def.steps.length) return end();
  tick();
}

function end() {
  const c = current;
  if (!c) return;
  current = null;
  clearInterval(c.timer);
  clear(c);
  if (c.hold && c.started) releaseGame('tip');
  setTimeout(next, 250);
}

// Take the step's pop-up off the screen.
function clear(c) {
  for (const key of ['el', 'spot', 'block']) {
    const node = c[key];
    c[key] = null;
    if (!node) continue;
    node.classList.remove('is-in');
    setTimeout(() => node.remove(), 200);
  }
}

// The watch is busy (an event or its apps are open).
const watchBusy = () => document.body.classList.contains('has-event') || Boolean(document.querySelector('.watch.is-apps'));

// The part of the screen a step points at (null if it isn't on screen now).
function partOf(step) {
  if (!step.at) return null;
  for (const node of document.querySelectorAll(step.at)) {
    const r = node.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return node;
  }
  return null;
}

// Runs a few times a second: show the step when its part is there, keep the
// pop-up beside it, and move on when the part has gone.
function tick() {
  const c = current;
  if (!c) return;
  const step = c.def.steps[c.i];
  if (!step) return;

  // Not now: the watch has something on it. (A step about an event waits for the event instead.)
  const away = step.overWatch ? !document.body.classList.contains('has-event') : watchBusy();
  if (away) {
    if (step.overWatch) {
      if (c.seen) return advance(); // the event is over
      c.waited += TICK;
      if (c.waited > 3000) return end(); // the event never came
    }
    for (const key of ['el', 'spot', 'block']) c[key]?.classList.add('is-away');
    return;
  }

  const part = partOf(step);
  if (step.at && !part) {
    if (c.seen) return advance(); // you moved on: its moment is over
    c.waited += TICK;
    // Nothing to point at: skip this step. (A lesson that showed no step at all can still show another time.)
    if (c.waited > (c.i === 0 ? WAIT_FIRST : WAIT_NEXT)) advance();
    return;
  }

  if (!c.el) show(c, step);
  for (const key of ['el', 'spot', 'block']) c[key]?.classList.remove('is-away');
  place(c, step, part);
}

// ---------------------------------------------------------------- drawing a step

// A step with only its button holds the screen; one that asks for a click, or is `free`, doesn't.
const holdsScreen = (step) => !step.free && !step.click;

function show(c, step) {
  const steps = c.def.steps;
  const blocked = holdsScreen(step);
  const button = step.ok === false ? '' : `<button class="coach__ok" data-coach-ok data-sound="confirm">${h(step.ok ?? 'Okay')}</button>`;
  const dots = steps.length > 1 ? `<span class="coach__dots">${steps.map((_, i) => `<i class="${i === c.i ? 'is-on' : ''}"></i>`).join('')}</span>` : '';
  // A lesson of several steps that holds the screen can be skipped.
  const skip = blocked && steps.length > 1 && c.i < steps.length - 1 ? '<button class="coach__skip" data-coach-skip data-sound="back">Skip</button>' : '';

  const el = document.createElement('div');
  el.className = 'coach';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Tutorial');
  el.innerHTML = `
    <i class="coach__tail"></i>
    <p>${h(step.text)}</p>
    ${dots || button || skip ? `<div class="coach__foot">${dots}${skip}${button}</div>` : ''}`;
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-coach-ok]')) return advance();
    if (e.target.closest('[data-coach-skip]')) return end();
  });

  if (blocked) {
    // Clicks on the rest of the screen do nothing; the pop-up nods to say "here".
    c.block = document.createElement('div');
    c.block.className = 'coach-block';
    c.block.addEventListener('click', () => {
      el.classList.remove('is-nudged');
      void el.offsetWidth; // restart the animation
      el.classList.add('is-nudged');
    });
    document.body.append(c.block);
  }
  // A frame around the part it is about (unless the step says `ring: false`).
  if (step.at && step.ring !== false && (blocked || step.click || step.ring)) {
    c.spot = document.createElement('div');
    c.spot.className = `coach-spot ${blocked ? 'is-dim' : 'is-pulse'} ${step.round ? 'is-round' : ''}`;
    document.body.append(c.spot);
  }
  document.body.append(el);
  c.el = el;
  c.seen = true;

  if (!c.started) {
    // The lesson is on screen now: remember it, and hold the game if it asked.
    c.started = true;
    shown.add(c.id);
    save();
    if (c.hold) holdGame('tip');
    play('notify');
  }
  requestAnimationFrame(() => {
    el.classList.add('is-in');
    c.spot?.classList.add('is-in');
    if (blocked) el.querySelector('[data-coach-ok]')?.focus({ preventScroll: true }); // Enter = Okay
  });
}

const OPPOSITE = { above: 'below', below: 'above', left: 'right', right: 'left' };

// Put the pop-up beside its part, on the side the step asks for if it fits
// there, and aim the tail at the part's middle.
function place(c, step, part) {
  const el = c.el;
  const W = innerWidth;
  const H = innerHeight;
  const w = el.offsetWidth;
  const hgt = el.offsetHeight;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  if (!part) {
    // Nothing to point at: the middle of the screen, a little above centre.
    el.dataset.side = 'none';
    el.style.left = `${(W - w) / 2}px`;
    el.style.top = `${Math.max(EDGE, H * 0.38 - hgt / 2)}px`;
    return;
  }

  const r = part.getBoundingClientRect();
  const fits = {
    above: r.top - GAP - hgt >= EDGE,
    below: r.bottom + GAP + hgt <= H - EDGE,
    left: r.left - GAP - w >= EDGE,
    right: r.right + GAP + w <= W - EDGE,
  };
  const want = step.side ?? 'below';
  const side = [want, OPPOSITE[want], 'below', 'above', 'right', 'left'].find((s) => fits[s]) ?? want;
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  let left;
  let top;
  if (side === 'above' || side === 'below') {
    left = clamp(cx - w / 2, EDGE, W - w - EDGE);
    top = side === 'above' ? r.top - GAP - hgt : r.bottom + GAP;
    el.style.setProperty('--tail', `${clamp(cx - left, 22, w - 22)}px`);
  } else {
    top = clamp(cy - hgt / 2, EDGE, H - hgt - EDGE);
    left = side === 'left' ? r.left - GAP - w : r.right + GAP;
    el.style.setProperty('--tail', `${clamp(cy - top, 22, hgt - 22)}px`);
  }
  el.dataset.side = side;
  el.style.left = `${clamp(left, EDGE, W - w - EDGE)}px`;
  el.style.top = `${clamp(top, EDGE, H - hgt - EDGE)}px`;

  if (c.spot) {
    const pad = step.round ? 2 : 6;
    c.spot.style.left = `${r.left - pad}px`;
    c.spot.style.top = `${r.top - pad}px`;
    c.spot.style.width = `${r.width + pad * 2}px`;
    c.spot.style.height = `${r.height + pad * 2}px`;
  }
}

// ---------------------------------------------------------------- what moves a lesson on

if (typeof window !== 'undefined') {
  // A step that asks for a click: the click itself goes through to the game, then the step is done.
  document.addEventListener('click', (e) => {
    const c = current;
    const step = c?.def.steps[c.i];
    if (!c?.el || !step?.click) return;
    const what = step.click === true ? step.at : step.click;
    if (!e.target.closest?.(what)) return;
    const at = c.i;
    setTimeout(() => current === c && c.i === at && advance(), 0);
  }, true);

  // A new screen: the lesson that was showing belonged to the old one.
  window.addEventListener('screenchange', () => current && end());
  window.addEventListener('resize', () => current && tick());
}
