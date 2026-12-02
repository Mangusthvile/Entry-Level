/*
  The smart watch: the game's stat display (it replaced the top stat bar).

  Every screen that shows it gives it a home: a round slot in a "you" panel
  (src/ui/youPanel.js), where it sits like a gauge (dockWatch).
    - At rest it shows your portrait in its round frame (src/ui/portrait.js;
      a person icon if the portrait parts aren't installed). The ring around its screen is this year's
      time during college (one segment per time), otherwise Energy.
    - Point at it (or tab to it) and it grows and shows your stats, laid out as in
      the Version 1.1 sketch (src/ui/watchStats.js): an Energy arc with Energy now
      and max Energy at its two ends, Money, then the six attributes in two
      columns, each number above its name. It grows around its slot and always stays fully on screen.
    - When a stat changes it opens by itself for a moment, with the change marked
      ("+2" beside the number). Changes add up until you have looked at them
      once (the watch opened, or you pointed at it); then they fade away.
    - On a screen that already lists your stats (the creator's last page,
      graduation) it is "still": it never grows, it only glows when something
      changes (dockWatch(slot, { expand: false })).
    - Click it and its apps open: Skills, Inventory, Dictionary, Settings, Mute
      and Quit (src/ui/watchApps.js, Version 1.2). It buzzes with a note when you
      earn or lose a skill (src/ui/skillNotes.js).
    - Random events happen ON the watch: it slides to the middle of the screen,
      grows, and shows the message and your two replies (openWatchEvent).

  The watch body and strap are images (HumblePixel "Pocket Inventory Series #11
  Smart Watch", in public/assets/watch/). Everything on its screen is drawn in
  CSS, so text stays sharp at any size. Styles: src/styles/watch.css.

  Use:
    setWatchVisible(true);
    renderWatch(state.stats, { name: 'Sam', avatar: state.character.avatar });   // call whenever stats change
    renderWatch(stats, { name }, { quiet: true }); // glow instead of opening (creator)
    renderWatch(stats, who, { ring: { total: 6, left: 3, locked: 2 } }); // time on the ring
    renderWatch(stats, { time: { left: 3, total: 5 } }, { ring: ... }); // "3/5 Time" instead of the portrait (null to go back)
    dockWatch(element);          // sit on this element (null = the bottom-left corner)
    dockWatch(element, { expand: false });   // ...and never grow (stats are on screen)
    openWatchEvent({ event, replies, choose, onClose });
*/

import { icon } from './icons.js';
import { avatarHtml, onPortraitsReady } from './portrait.js';
import { escapeHtml } from './format.js';
import { play } from './sound.js';
import { statsHtml } from './watchStats.js';
import { diceHtml, rollDice } from './collegeParts.js';
import { data } from '../data/index.js';
import { state, unreadCount } from '../state.js';

// How long the watch stays open by itself after a stat changes (milliseconds).
const POP_MS = 2600;
// How long the "+2" marks stay once the stats are being looked at.
const SEEN_MS = 1800;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let el = null; // the watch element, made on first use
let backdrop = null; // blocks clicks on the screen behind an event
let last = null; // stats shown last time, to spot changes
let who = { name: '', avatar: null }; // avatar: the portrait (state.character.avatar)
let popTimer = null;
let pending = {}; // changes not looked at yet: { knowledge: 2, money: -1 }
let seenTimer = null;
let showAfterEvent = false; // stats changed during an event: show them when it closes
let inEvent = false;
let slotEl = null; // the element the watch is docked on, if any
let still = false; // true = never grows (the screen already lists the stats)
let onClickWatch = null; // what a click on the watch does (src/ui/watchApps.js sets it)
let inApps = false; // its apps are open on its own screen (the "On the wrist" version)
// How replies unlocked by a skill and replies blocked by a hidden condition look
// (Version 1.7, three numbered versions to compare; "Replies 1 2 3" above an event):
//   1 Note line   a small pill under the reply names the skill ("Your Networking")
//   2 Badge       the skill's icon in a round badge on the left of the reply; a lock for a blocked one
//   3 Grouped     unlocked replies under "Because of your skills", blocked ones last and compact
let replyLayout = 1;
export const REPLY_LAYOUTS = { 1: 'Note line', 2: 'Badge', 3: 'Grouped' };
// The Showcase on the title screen (src/screens/showcase.js) opens a version directly.
export function setReplyLayout(n) {
  replyLayout = n;
}

function build() {
  if (el) return el;
  el = document.createElement('div');
  el.id = 'watch';
  el.className = 'watch';
  el.tabIndex = 0;
  el.hidden = true;
  el.setAttribute('aria-label', 'Your watch: point at it to see your stats');
  el.innerHTML = `
    <div class="watch__strap"></div>
    <div class="watch__body"></div>
    <div class="watch__screen">
      <div class="watch__ring"></div>
      <div class="watch__app watch__app--portrait"></div>
      <div class="watch__app watch__app--stats"></div>
      <div class="watch__app watch__app--event"></div>
      <div class="watch__app watch__app--apps"></div>
    </div>
    <span class="watch__badge" hidden></span>`;
  backdrop = document.createElement('div');
  backdrop.className = 'watch-backdrop';
  backdrop.hidden = true;
  document.body.append(backdrop, el);
  // Pointing at the watch (or tabbing to it) counts as looking at the changes.
  el.addEventListener('pointerenter', seen);
  el.addEventListener('focus', seen);
  // A click opens the apps (not during an event, and not while they are open).
  // A click inside the apps (Close, Quit) is theirs: by the time it reaches the
  // watch the apps have already closed, and it must not open them again.
  el.addEventListener('click', (e) => {
    if (e.target.closest('.watch__app--apps, .watch__app--event')) return; // also an event's own buttons ("Back to it")
    if (!inEvent && !inApps && !el.hidden) onClickWatch?.();
  });
  el.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === el && !inEvent && !inApps) onClickWatch?.();
  });
  return el;
}

const part = (name) => build().querySelector(`.watch__${name}`);

export function setWatchVisible(visible) {
  build().hidden = !visible;
  // Forget old values when hidden, so a new run doesn't mark every stat as "changed".
  if (!visible) {
    last = null;
    pending = {};
    clearTimeout(seenTimer);
    clearTimeout(popTimer);
    el.classList.remove('is-open');
  }
}

// Draw the stats (and who you are) on the watch. Opens it briefly if something changed.
// quiet: just glow for a moment instead of opening (for screens where opening would
// cover something, like the character creator).
export function renderWatch(stats, person, { quiet = false, ring = null } = {}) {
  build();
  if (person) who = { ...who, ...person };
  const first = last === null;
  const changes = {};
  if (!first) {
    for (const key of Object.keys(stats)) {
      if (typeof stats[key] === 'number' && typeof last[key] === 'number' && stats[key] !== last[key]) {
        changes[key] = stats[key] - last[key];
      }
    }
  }
  const changed = Object.keys(changes).length > 0;
  // Add them to the changes that haven't been looked at yet. On a screen that
  // already lists the stats (quiet or still: the creator, graduation) the player
  // sees the change there, so it doesn't wait on the watch for later.
  if (quiet || still) pending = {};
  else {
    for (const [key, n] of Object.entries(changes)) {
      pending[key] = (pending[key] ?? 0) + n;
      if (!pending[key]) delete pending[key];
    }
  }

  drawFace();

  part('app--stats').innerHTML = statsHtml(stats, pending);

  part('ring').style.setProperty('--ring', ringPicture(stats, ring));

  last = { ...stats };
  if (el.hidden) return;
  if (inEvent) {
    if (changed) showAfterEvent = true;
  } else if (quiet || still) {
    if (changed) ping();
  } else if (changed || first) {
    pop();
  }
  // Already being looked at (the mouse is on it): the new marks count as seen too.
  if (changed && el.matches(':hover')) seen();
}

// The stats are being looked at: let the "+2" marks show a moment longer, then
// fade them out and forget them. Does nothing where the stats never show.
function seen() {
  if (still || inEvent || !Object.keys(pending).length) return;
  clearTimeout(seenTimer);
  seenTimer = setTimeout(() => {
    const app = part('app--stats');
    app.classList.add('is-seen');
    pending = {};
    seenTimer = setTimeout(() => {
      if (last && !Object.keys(pending).length) app.innerHTML = statsHtml(last, {});
      app.classList.remove('is-seen');
    }, 450);
  }, SEEN_MS);
}

// The watch at rest: your portrait, and (in the corner) your name.
function drawFace() {
  refreshWatchBadge();
  // Inside a place in the city (Version 1.5) the watch shows the round's Time
  // left instead of your portrait; its ring shows the same in segments.
  if (who.time) {
    part('app--portrait').innerHTML = `
      <span class="wface__time"><b>${who.time.left}<small>/${who.time.total}</small></b><span>Time left</span></span>`;
    return;
  }
  part('app--portrait').innerHTML = `
    <span class="wface__avatar">${avatarHtml(who.avatar)}</span>
    <span class="wface__name">${escapeHtml(who.name || 'You')}</span>
    ${who.line ? `<span class="wface__line">${escapeHtml(who.line)}</span>` : ''}`;
}
// The green number in the top-right corner of the small watch: skills not opened
// yet in the Skills app, plus new items not looked at yet in the Inventory.
// Not in the creator (no run yet).
export function refreshWatchBadge() {
  if (!el) return;
  const badge = el.querySelector('.watch__badge');
  const n = state.phase === 'creator' ? 0 : unreadCount(state);
  badge.hidden = n === 0;
  badge.textContent = n > 9 ? '9+' : String(n);
  el.setAttribute('aria-label', `Your watch${n ? `, ${n} unread` : ''}: point at it for your stats, click it for its apps`);
}

// The portrait parts load a moment after the page: redraw the face when they arrive.
if (typeof document !== 'undefined') onPortraitsReady(() => el && drawFace());

// A short glow, to say "something changed" without opening.
function ping() {
  el.classList.remove('is-pinged');
  void el.offsetWidth; // restart the animation
  el.classList.add('is-pinged');
}

// Open the watch by itself for a moment.
function pop(ms = POP_MS) {
  el.classList.add('is-open');
  seen();
  clearTimeout(popTimer);
  popTimer = setTimeout(() => el.classList.remove('is-open'), ms);
}

/*
  A random event, shown on the watch (PLAN.md section 9).
    event     from src/data/events.js: { name, sender, lead, ... }
    replies   [{ label, effectText, ignoredText, ignoredBy, ok, why }]
              (ignoredBy: the name of the skill that ignores the bad side, e.g. Resilience)
    choose(i) applies the choice and returns { die, success, effectText, ignoredText, fact }
    onClose() after the player dismisses it
  Returns a function that closes it at once (for when the screen goes away).
*/
// choose(i) returns what happened ({ die, effectText, fact, ... }), or
// { close: true } for a reply that just closes the message.
export function openWatchEvent({ event, replies, choose, onClose, closeLabel = 'Back to it' }) {
  build();
  const app = part('app--event');
  let closed = false;
  inEvent = true;
  showAfterEvent = false;
  clearTimeout(popTimer);
  el.classList.remove('is-open');

  app.innerHTML = `
    <div class="wev ${replies.length >= 4 ? 'wev--many' : ''}">
      <div class="wev__from"><span class="wev__avatar">${icon('user')}</span>${escapeHtml(event.sender)}</div>
      <h3 class="wev__title">${escapeHtml(event.name)}</h3>
      <p class="wev__lead">${escapeHtml(event.lead)}</p>
      <div class="wev__replies wev__replies--v${replyLayout}">${repliesHtml(replies)}</div>
    </div>`;
  // The three ways to show unlocked and blocked replies, to compare (Version 1.7).
  // Only when this event has such a reply.
  const special = replies.some((r) => r.unlockedBy || r.blocked);
  const picker = special ? layoutPicker(app, replies) : null;

  // Buzz in the corner, then come to the middle of the screen.
  play('open');
  el.classList.add('is-buzzing');
  backdrop.hidden = false;
  setTimeout(() => {
    if (closed) return;
    el.classList.remove('is-buzzing');
    el.classList.add('is-event');
    document.body.classList.add('has-event');
    setTimeout(() => app.querySelector('button:not([disabled])')?.focus(), 380);
  }, 520);

  async function onClick(e) {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    if (btn.dataset.close !== undefined) return close();
    const i = Number(btn.dataset.choice);
    if (Number.isNaN(i)) return;

    const out = choose(i);
    picker?.remove();
    if (out.close) return close(); // a plain message ("Got it"): nothing to show after
    const fact = out.fact ? factOf(out.fact) : null;
    // Version 1.6: a city activity's roll is a numbered die of its own size (d6 to d20).
    const big = out.roll?.sides ? out.roll : null;
    const rolled = big || (out.die !== null && out.die !== undefined);
    app.innerHTML = `
      <div class="wev wev--after">
        <div class="wev__you">${escapeHtml(replies[i].label)}</div>
        ${big ? `<div class="wev__roll wev__roll--big"><span class="wev__dice">${diceHtml(big, 'md')}</span><span class="wev__rolltext"></span></div>` : rolled ? `<div class="wev__roll">${dieHtml(out.die)}<span class="wev__rolltext"></span></div>` : ''}
        <div class="wev__fx ${out.effectText ? '' : 'wev__fx--none'}" ${rolled ? 'hidden' : ''}>${out.effectText ? fxHtml(out.effectText) : 'Nothing changes.'}</div>
        ${out.ignoredText ? `<div ${rolled ? 'hidden' : ''}>${skipNote(replies[i].ignoredBy, out.ignoredText, 'shrugged off')}</div>` : ''}
        ${fact ? `<div class="wev__fact" ${rolled ? 'hidden' : ''}><span class="wev__factlabel">${icon('info')} Did you know?</span><p>${fact.text}</p><small>${fact.source}</small></div>` : ''}
        <button class="wev__reply wev__reply--go" data-close data-sound="close" ${rolled ? 'hidden' : ''}>${closeLabel}</button>
      </div>`;

    if (rolled) {
      const roll = app.querySelector('.wev__roll');
      if (big) await new Promise((done) => rollDice(roll.querySelector('.wev__dice'), done, 900));
      else await spin(roll.querySelector('.die'), out.die);
      if (closed) return;
      // The label, not the die (the die is a <span> too).
      roll.querySelector('.wev__rolltext').textContent = out.rollText ? out.rollText : out.success ? `Rolled a ${out.die}. They wrote back!` : `Rolled a ${out.die}. No reply.`;
      await wait(350);
      app.querySelectorAll('[hidden]').forEach((n) => (n.hidden = false));
    }
    app.querySelector('[data-close]')?.focus();
  }
  app.addEventListener('click', onClick);

  function finish() {
    closed = true;
    inEvent = false;
    picker?.remove();
    app.removeEventListener('click', onClick);
    el.classList.remove('is-event', 'is-buzzing');
    document.body.classList.remove('has-event');
    backdrop.hidden = true;
  }

  function close() {
    if (closed) return;
    finish();
    el.blur();
    // Wait for the watch to slide back to its corner, then carry on.
    setTimeout(() => {
      app.innerHTML = '';
      onClose?.();
      if (showAfterEvent && !el.hidden) (still ? ping() : pop());
      showAfterEvent = false;
    }, 360);
  }

  return () => {
    if (closed) return;
    finish();
    app.innerHTML = '';
  };
}

// ---------------------------------------------------------------- apps and notes (Version 1.2)

// What a click on the watch does.
export function setWatchClick(fn) {
  onClickWatch = fn;
}

// Is the watch on this screen at all?
export function watchShowing() {
  return Boolean(el) && !el.hidden;
}

// Where the watch is on the page (for the "new skill" note beside it).
export function watchBox() {
  return build().querySelector('.watch__screen').getBoundingClientRect();
}

// A short buzz, without moving anywhere.
export function buzzWatch() {
  if (!el || inEvent) return;
  el.classList.remove('is-buzzing');
  void el.offsetWidth;
  el.classList.add('is-buzzing');
  setTimeout(() => !inEvent && el.classList.remove('is-buzzing'), 480);
}

/*
  The "On the wrist" version of the apps: the watch comes to the middle of the
  screen, as it does for an event, and the apps are drawn on its round screen.
  Returns the element to draw into. leaveWatchApps() sends it back.
*/
export function enterWatchApps() {
  build();
  inApps = true;
  inEvent = true; // no stat pop-ups while the apps are open
  clearTimeout(popTimer);
  el.classList.remove('is-open', 'is-buzzing');
  el.classList.add('is-event', 'is-apps');
  document.body.classList.add('has-event');
  backdrop.hidden = false;
  return part('app--apps');
}

export function leaveWatchApps() {
  if (!inApps) return;
  inApps = false;
  inEvent = false;
  el.classList.remove('is-event', 'is-apps');
  document.body.classList.remove('has-event');
  backdrop.hidden = true;
  el.blur();
  setTimeout(() => !inApps && (part('app--apps').innerHTML = ''), 320);
}

// ---------------------------------------------------------------- where it sits, how it looks

/*
  Dock the watch on an element (a square slot inside a panel): the dial sits
  exactly on it. Pass null to send it back to the bottom-left corner.
  Call again after redrawing the screen, because the slot is a new element then.
*/
export function dockWatch(slot, { expand = true } = {}) {
  build();
  slotEl = slot ?? null;
  still = Boolean(slotEl) && !expand;
  el.classList.toggle('watch--still', still);
  el.setAttribute('aria-label', still ? 'Your watch' : 'Your watch: point at it to see your stats');
  if (still) {
    clearTimeout(popTimer);
    el.classList.remove('is-open');
  }
  place();
}

// The dial is 340 picture-pixels wide (the picture is 384 x 432).
const DIAL = 340;
const OPEN_U = 0.66; // px per picture-pixel when open (matches --u-open in watch.css)
const EDGE = 8; // the open watch stays at least this far from the window's edges

/*
  Work out where the dial sits at rest and when open, as --sx (its left edge)
  and --sb (its bottom edge, from the bottom of the window).
  Open, it grows around the middle of its slot (so it covers the slot), then
  is nudged back inside the window if it would poke out.
*/
function place() {
  if (!el) return;
  const W = window.innerWidth;
  const H = window.innerHeight;
  const open = DIAL * OPEN_U;
  let rest;
  if (slotEl && slotEl.isConnected) {
    const r = slotEl.getBoundingClientRect();
    const size = Math.min(r.width, r.height);
    rest = { left: r.left + (r.width - size) / 2, top: r.top + (r.height - size) / 2, size };
    el.classList.add('watch--docked');
  } else {
    // No slot: the bottom-left corner.
    rest = { left: 17, top: H - 4 - DIAL * 0.33, size: DIAL * 0.33 };
    el.classList.remove('watch--docked');
  }
  const cx = rest.left + rest.size / 2;
  const cy = rest.top + rest.size / 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const openLeft = clamp(cx - open / 2, EDGE, W - EDGE - open);
  const openTop = clamp(cy - open / 2, EDGE, H - EDGE - open);

  el.style.setProperty('--u-rest', `${rest.size / DIAL}px`);
  el.style.setProperty('--sx-rest', `${rest.left}px`);
  el.style.setProperty('--sb-rest', `${H - rest.top - rest.size}px`);
  el.style.setProperty('--sx-open', `${openLeft}px`);
  el.style.setProperty('--sb-open', `${H - openTop - open}px`);
}
if (typeof window !== 'undefined') window.addEventListener('resize', place);

// Back to the default (the corner, free to grow). The router calls this before
// every screen, so a screen only has to ask for what it wants.
export function resetWatchLook() {
  dockWatch(null);
  who = { name: who.name, avatar: who.avatar };
}

/*
  The picture for the ring around the screen, as a CSS gradient. It sweeps 300
  degrees, leaving a gap at the bottom.
    ring = { total, left, locked }  one segment per time: locked (job), used, left
    no ring                         one arc: Energy
*/
function ringPicture(stats, ring) {
  const SWEEP = 300;
  if (!ring) {
    const pct = stats.maxEnergy > 0 ? Math.max(0, Math.min(1, stats.energy / stats.maxEnergy)) : 0;
    return `conic-gradient(from 210deg, var(--energy) ${pct * SWEEP}deg, rgba(255, 255, 255, 0.1) 0 ${SWEEP}deg, transparent 0)`;
  }
  const seg = SWEEP / ring.total;
  const gap = 6;
  const stops = [];
  for (let i = 0; i < ring.total; i++) {
    const colour = i < ring.locked ? '#59626e' : i < ring.total - ring.left ? 'rgba(255, 255, 255, 0.13)' : 'var(--accent)';
    const from = i * seg;
    stops.push(`${colour} ${from}deg ${from + seg - gap}deg`, `transparent ${from + seg - gap}deg ${from + seg}deg`);
  }
  return `conic-gradient(from 210deg, ${stops.join(', ')}, transparent 0)`;
}

// ---------------------------------------------------------------- small helpers

// A skill that ignores the bad part of a reply (Resilience): a small note.
//   skipNote('Resilience', 'Money -1', 'skips')  ->  [shield] Resilience skips Money -1
/*
  Effect text as small coloured pieces that never break in the middle
  (Version 1.6): "Knowledge +1, Energy -3" becomes two chips, a gain in green
  and a cost in red; "roll d8+4" is blue; plain sentences stay as they are.
  Pieces are split at " · " and ", ".
*/
const FX_PIECE = /[+\-−]\$?\d|^roll d\d/;
export function fxHtml(text) {
  if (!text) return '';
  return String(text)
    .split(/ · |, /)
    .map((piece) => {
      if (!FX_PIECE.test(piece)) return `<span class="wfx">${piece}</span>`;
      const kind = /^roll d/.test(piece) ? 'roll' : /[-−]\$?\d/.test(piece) ? 'bad' : 'good';
      return `<span class="wfx wfx--${kind}">${piece}</span>`;
    })
    .join(' ');
}

/*
  The reply buttons. A reply r: { label, ok, why, effectText, ignoredText, ignoredBy,
  unlockedBy: { name, icon } (a skill or item unlocked it), blocked (a hidden
  condition closes it: `why` says so in its own words, never naming it) }.
*/
function replyButton(r, i, { badge = false, note = true } = {}) {
  const cls = ['wev__reply', r.unlockedBy ? 'is-unlocked' : '', r.blocked ? 'is-blocked' : '', badge ? 'wev__reply--badge' : ''].join(' ');
  const mark = badge && (r.unlockedBy || r.blocked)
    ? `<span class="wev__mark" ${r.unlockedBy ? `data-tip="Because of your ${escapeHtml(r.unlockedBy.name)}"` : ''}>${icon(r.unlockedBy ? r.unlockedBy.icon : 'lock')}</span>`
    : '';
  return `
    <button class="${cls}" data-choice="${i}" ${r.ok ? '' : 'disabled'}>
      ${mark}<span class="wev__txt">
        <b>${escapeHtml(r.label)}</b>
        <small>${r.ok ? fxHtml(r.effectText) : escapeHtml(r.why)}</small>
        ${r.ok && r.ignoredText ? skipNote(r.ignoredBy, r.ignoredText, 'skips') : ''}
        ${note && r.unlockedBy ? `<span class="wev__why">${icon(r.unlockedBy.icon)} Your ${escapeHtml(r.unlockedBy.name)}</span>` : ''}
      </span>
    </button>`;
}

function repliesHtml(replies) {
  const all = replies.map((r, i) => ({ r, i }));
  if (replyLayout === 2) return all.map(({ r, i }) => replyButton(r, i, { badge: true, note: false })).join('');
  if (replyLayout === 3) {
    const plain = all.filter(({ r }) => !r.unlockedBy && !r.blocked);
    const unlocked = all.filter(({ r }) => r.unlockedBy);
    const blocked = all.filter(({ r }) => r.blocked && !r.unlockedBy);
    return [
      ...plain.map(({ r, i }) => replyButton(r, i, { note: false })),
      unlocked.length ? `<span class="wev__group">Because of your skills</span>` : '',
      ...unlocked.map(({ r, i }) => replyButton(r, i, { note: false })),
      ...blocked.map(({ r, i }) => `<button class="wev__reply wev__reply--closed" data-choice="${i}" disabled>${icon('lock')} <b>${escapeHtml(r.label)}</b> <small>${escapeHtml(r.why)}</small></button>`),
    ].join('');
  }
  return all.map(({ r, i }) => replyButton(r, i)).join('');
}

// "Replies 1 2 3": switch how this event's replies look (compare, then pick).
function layoutPicker(app, replies) {
  const box = document.createElement('div');
  box.className = 'wev-pick';
  const draw = () => {
    box.innerHTML = `<span>Replies</span>${Object.entries(REPLY_LAYOUTS)
      .map(([n, name]) => `<button data-rl="${n}" class="${Number(n) === replyLayout ? 'is-on' : ''}" data-tip="${name}">${n}</button>`)
      .join('')}<em>${REPLY_LAYOUTS[replyLayout]}</em>`;
  };
  draw();
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rl]');
    if (!b) return;
    replyLayout = Number(b.dataset.rl);
    const list = app.querySelector('.wev__replies');
    if (list) {
      list.className = `wev__replies wev__replies--v${replyLayout}`;
      list.innerHTML = repliesHtml(replies);
    }
    draw();
  });
  document.body.append(box);
  return box;
}

function skipNote(skillName, effectText, verb) {
  return `<span class="wev__skip">${icon('shield-check')} ${skillName ?? 'You'} ${verb} ${effectText}</span>`;
}

function factOf(id) {
  const f = data.facts.find((x) => x.id === id);
  if (!f) return null;
  return { text: f.text, source: data.sources.find((x) => x.id === f.source)?.name ?? '' };
}

// A die (same markup as the college dice, styled in college.css).
function dieHtml(face) {
  return `<span class="die die--sm" data-face="${face}">${'<i class="pip"></i>'.repeat(9)}</span>`;
}

// Flick through faces for a moment, then land on the real one.
function spin(die, face, ms = 600) {
  return new Promise((done) => {
    const box = die.parentElement;
    box.classList.add('is-rolling');
    const timer = setInterval(() => (die.dataset.face = 1 + Math.floor(Math.random() * 6)), 70);
    setTimeout(() => {
      clearInterval(timer);
      die.dataset.face = face;
      box.classList.remove('is-rolling');
      done();
    }, ms);
  });
}
