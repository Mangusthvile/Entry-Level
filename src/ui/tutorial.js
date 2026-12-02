/*
  First-time tutorial notes (Version 1.11; design document, "Smartwatch
  Tutorial Notifications"). The words are in src/data/tutorial.js.

    tip('college')              show that note, if it hasn't been read yet
    tip('battle', { hold: true })  the same, and hold the game (a running
                                challenge waits) until it is closed
    resetTips()                 every note shows again (the Settings app does this
                                when the notes are turned back on)

  A note shows beside the watch, with a notification sound and a buzz: under
  the watch if there is room, else above it, else beside it. With no watch on the screen
  it sits in the bottom-left corner. "Got it" closes it; "Rulebook" opens the
  Rulebook page with the rest. It closes by itself after a while unless it
  holds the game. Notes that come at the same moment wait their turn, and none
  shows while the watch is busy (an event or its apps are open).

  Which notes were read is saved in the browser (localStorage), like the
  settings, so a second run doesn't explain everything again. The Settings app
  turns them off ("Tutorial notes").

  Styles: .wtip in src/styles/apps.css.
*/

import { data } from '../data/index.js';
import { watchBox, watchShowing, buzzWatch } from './watch.js';
import { icon } from './icons.js';
import { escapeHtml as h } from './format.js';
import { play } from './sound.js';
import { getSetting, onSettingChange } from './settings.js';
import { holdGame, releaseGame } from './pause.js';

const KEY = 'entryLevel.tipsRead';
const SHOW_MS = 16000; // long enough to read two sentences twice
const queue = [];
let current = null; // { el, timer, def, hold }
let onRulebook = null; // set by watchApps.js: { can(), open(page) }: the Rulebook at a page, where the apps can open

let read = load();
function load() {
  try { return new Set(JSON.parse(localStorage.getItem(KEY)) ?? []); } catch { return new Set(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify([...read])); } catch { /* private window: just don't remember */ }
}

export function setTipRulebook(fn) {
  onRulebook = fn;
}

export function resetTips() {
  read = new Set();
  save();
}

// Turning the notes back on shows them all again.
onSettingChange((key, value) => {
  if (key === 'tips' && value === 'on') resetTips();
});

export function tip(id, { hold = false } = {}) {
  if (getSetting('tips') === 'off' || read.has(id)) return;
  if (queue.some((q) => q.id === id) || current?.def.id === id) return;
  const def = data.tutorial.find((t) => t.id === id);
  if (!def) throw new Error(`No tutorial note "${id}" (data/tutorial.js).`);
  queue.push({ id, def, hold });
  if (!current) setTimeout(next, 450); // let the screen and the watch settle first
}

// The watch is busy (an event or its apps are open): wait.
const watchBusy = () => document.body.classList.contains('has-event') || Boolean(document.querySelector('.watch.is-apps'));

function next() {
  if (current || !queue.length) return;
  if (watchBusy()) return void setTimeout(next, 700);
  const item = queue.shift();
  read.add(item.id);
  save();
  show(item);
}

function place(el) {
  const W = innerWidth;
  const H = innerHeight;
  const w = el.offsetWidth;
  const hgt = el.offsetHeight;
  if (!watchShowing()) {
    el.style.left = '16px';
    el.style.top = `${H - hgt - 16}px`;
    return;
  }
  const box = watchBox();
  let left;
  let top;
  if (box.bottom + 12 + hgt <= H - 8) {
    // Under the watch.
    left = box.left + box.width / 2 - 60;
    top = box.bottom + 12;
  } else if (box.top - 12 - hgt >= 8) {
    // Above it (a watch low on the screen: the city, a challenge), so the tray stays clear.
    left = box.left + box.width / 2 - 60;
    top = box.top - 12 - hgt;
  } else {
    // Beside it: right if there is room, else left.
    left = box.right + 14 + w < W ? box.right + 14 : box.left - 14 - w;
    top = box.top + box.height / 2 - hgt / 2;
  }
  el.style.left = `${Math.max(8, Math.min(W - w - 8, left))}px`;
  el.style.top = `${Math.max(8, Math.min(H - hgt - 8, top))}px`;
}

function show(item) {
  const { def, hold } = item;
  const el = document.createElement('div');
  el.className = 'wtip';
  el.setAttribute('role', 'status');
  el.innerHTML = `
    <span class="wtip__ico">${icon('bell')}</span>
    <div class="wtip__body">
      <small>New here</small>
      <b>${h(def.title)}</b>
      <p>${h(def.text)}</p>
      <div class="wtip__btns">
        <button class="wtip__btn wtip__btn--go" data-tip-close data-sound="close">Got it</button>
        ${def.page && onRulebook?.can() ? `<button class="wtip__btn" data-tip-book>${icon('scroll-text')} Rulebook</button>` : ''}
      </div>
    </div>`;
  document.body.append(el);
  place(el);
  if (watchShowing()) buzzWatch();
  play('notify');
  if (hold) holdGame('tip');
  requestAnimationFrame(() => el.classList.add('is-in'));

  const mine = { el, timer: null, def, hold, watch: null };
  current = mine;
  // An event or the apps opening on the watch hide the note until they close (it
  // came first, but the watch's message matters more right now).
  let away = false;
  mine.watch = setInterval(() => {
    const busy = watchBusy();
    if (busy === away) return;
    away = busy;
    el.classList.toggle('is-away', busy);
    if (!busy) place(el);
  }, 250);
  const finish = () => {
    if (current !== mine) return;
    current = null;
    clearInterval(mine.timer);
    clearInterval(mine.watch);
    if (hold) releaseGame('tip');
    el.classList.remove('is-in');
    setTimeout(() => {
      el.remove();
      next();
    }, 220);
  };
  // It closes by itself after a while, counting only the time it could be seen.
  if (!hold) {
    let shown = 0;
    mine.timer = setInterval(() => {
      if (!away) shown += 500;
      if (shown >= SHOW_MS) finish();
    }, 500);
  }
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-tip-book]')) {
      finish();
      onRulebook?.open(def.page);
      return;
    }
    if (e.target.closest('[data-tip-close]')) finish();
  });
}

// A new screen: the note moves with the watch (a held one closes, its moment is over).
window.addEventListener('screenchange', () => {
  if (!current) return;
  if (current.hold) return void current.el.querySelector('[data-tip-close]')?.click();
  setTimeout(() => current && place(current.el), 650);
});
