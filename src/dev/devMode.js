/*
  Dev mode (Version 1.1). Only loads when the address ends in ?dev
  (http://localhost:5173/?dev). Players never see it.

  A small bar along the bottom of the screen with two jobs:

  1. JUMP to any part of the game without playing up to it: a college year,
     graduation, the prep map or the fight for any boss, a won or a lost ending.
     It plays the skipped parts for you with a sensible plan and real dice.

  2. MOVE THINGS: with "Move things" on, drag anything on screen to where you
     want it (clicks don't press buttons while it is on). A list shows every
     piece you moved and by how much, so you can screenshot it and send it to
     Claude to make permanent. Nothing you move is saved: a reload undoes it.
       - click a piece to pick it; drag to move; arrow keys nudge by 1 pixel
       - "Pick its box" picks the piece's container instead
       - "Smaller" / "Bigger" resize the picked piece
       - "Hold watch open" keeps the watch's stats showing while you work on it
*/

import './dev.css';
import { showScreen } from '../ui/router.js';
import { state, newRun } from '../state.js';
import { data } from '../data/index.js';
import * as college from '../engine/college.js';
import * as career from '../engine/career.js';
import * as battle from '../engine/battle.js';
import { whyFor } from '../engine/why.js';
import { run, goFight } from '../ui/careerController.js';

// ---------------------------------------------------------------- jumping

// What a careful student might take, in order, until the year's time runs out.
const PLAN = ['classes', 'personalProject', 'club', 'internship', 'shipIt', 'reachOut', 'rest', 'hackathon'];

// A new run with the character you already made (or the default one).
function freshRun() {
  const c = state.character;
  newRun({ name: c.name, interest: c.interest, finance: c.finance, personality: { ...c.personality }, avatar: c.avatar });
  state.phase = 'college';
  return state;
}

// Play college up to the START of `year` (5 = all four years done).
function playCollegeTo(year) {
  const s = freshRun();
  while (s.college.year < year && s.phase === 'college') {
    college.startYear(s);
    for (const id of PLAN) {
      const act = data.activities.find((a) => a.id === id);
      if (college.activityStatus(s, act).ok) college.doActivity(s, id);
    }
    const ev = college.drawEvent(s);
    if (ev) college.chooseEvent(s, ev, college.eventChoiceStatus(s, ev, 0).ok ? 0 : 1);
    college.finishYear(s);
  }
  return s;
}

// Start the career without showing a screen yet (the jump shows the right one).
function startCareer(s) {
  run.s = s;
  run.whys = [];
  run.paid = null;
  career.startCareer(s);
}

// Graduate and stand in front of boss `n` (1 to 5), as if the earlier ones were won.
function careerAt(n) {
  const s = playCollegeTo(5);
  startCareer(s);
  s.career.bossIndex = n - 1;
  s.career.stars = Array(n - 1).fill(2);
  return s;
}

// Fight every boss for real, so the ending has its report card.
function playCareer({ win }) {
  const s = playCollegeTo(5);
  startCareer(s);
  if (win) Object.assign(s.stats, { knowledge: 30, charisma: 12, experience: 12, discipline: 12, maxEnergy: 150, energy: 150 });
  else s.stats.energy = 4;
  while (s.phase === 'career') {
    const fight = battle.createFight(s, career.currentBoss(s));
    battle.runToEnd(fight);
    run.whys.push(whyFor(s, fight));
    career.finishFight(s, fight);
  }
  return s;
}

const JUMPS = {
  title: () => showScreen('title'),
  creator: () => showScreen('creator'),
  grad: () => { playCollegeTo(5); showScreen('graduation'); },
  win: () => { playCareer({ win: true }); showScreen('ending'); },
  loss: () => { playCareer({ win: false }); showScreen('ending'); },
};
for (let y = 1; y <= 4; y++) JUMPS[`college${y}`] = () => { playCollegeTo(y); showScreen('college'); };
for (let n = 1; n <= 5; n++) {
  JUMPS[`prep${n}`] = () => { careerAt(n); showScreen('prep'); };
  JUMPS[`fight${n}`] = () => { careerAt(n); goFight(); };
}

// ---------------------------------------------------------------- moving things

let moving = false;
let picked = null;
let drag = null; // { x, y, dx, dy } while the mouse is down
let holdWatch = null;
const moved = new Map(); // element -> { dx, dy, scale }

const bar = document.createElement('div');
bar.className = 'devbar';
const list = document.createElement('div');
list.className = 'devlist';
list.hidden = true;

const num = (n) => `${n > 0 ? '+' : ''}${Math.round(n)}`;

// A short name for an element: its class and a few words of its text.
function nameOf(el) {
  const classes = typeof el.className === 'string' ? el.className.split(/\s+/).filter((c) => c && c !== 'dev-picked') : [];
  const cls = classes.length ? `.${classes.slice(0, 2).join('.')}` : el.tagName.toLowerCase();
  const piece = el.dataset?.piece ? ` [${el.dataset.piece}]` : '';
  const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 22);
  return `${cls}${piece}${text ? ` "${text}"` : ''}`;
}

// On the watch, also give the move in watch pixels (what watchLayout.js uses).
function watchUnits(el, m) {
  const watch = el.closest?.('.watch');
  if (!watch) return '';
  const u = parseFloat(getComputedStyle(watch).getPropertyValue('--u')) || 1;
  return `  (watch: x ${num(m.dx / u)}, y ${num(m.dy / u)})`;
}

function apply(el) {
  const m = moved.get(el);
  el.style.translate = `${m.dx}px ${m.dy}px`;
  el.style.scale = m.scale === 1 ? '' : String(m.scale);
}

function drawList() {
  const rows = [...moved].filter(([el, m]) => el.isConnected && (m.dx || m.dy || m.scale !== 1));
  list.hidden = !moving || rows.length === 0;
  list.innerHTML = `<b>Moved (${document.body.dataset.screen})</b>` + rows.map(([el, m], i) =>
    `<div class="${el === picked ? 'is-picked' : ''}">${i + 1}. ${nameOf(el).replace(/</g, '&lt;')} &rarr; x ${num(m.dx)}, y ${num(m.dy)}${m.scale !== 1 ? `, size ${Math.round(m.scale * 100)}%` : ''}${watchUnits(el, m)}</div>`).join('');
}

function pick(el) {
  picked?.classList.remove('dev-picked');
  picked = el;
  if (el) {
    el.classList.add('dev-picked');
    if (!moved.has(el)) moved.set(el, { dx: 0, dy: 0, scale: 1 });
  }
  bar.querySelector('[data-dev="picked"]').textContent = el ? nameOf(el) : 'nothing picked';
  drawList();
}

const mine = (t) => bar.contains(t) || list.contains(t);

function onDown(e) {
  if (!moving || mine(e.target) || e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  // On the watch, grab the whole piece (number and name together).
  pick(e.target.closest('.wpiece') ?? e.target);
  const m = moved.get(picked);
  drag = { x: e.clientX, y: e.clientY, dx: m.dx, dy: m.dy };
}
function onMove(e) {
  if (!drag || !picked) return;
  const m = moved.get(picked);
  m.dx = drag.dx + e.clientX - drag.x;
  m.dy = drag.dy + e.clientY - drag.y;
  apply(picked);
  drawList();
}
function onUp() {
  drag = null;
}
// While moving things, clicks must not press the game's buttons.
function swallow(e) {
  if (!moving || mine(e.target)) return;
  e.preventDefault();
  e.stopPropagation();
}
function onKey(e) {
  if (!moving || !picked) return;
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!step) return;
  e.preventDefault();
  e.stopPropagation();
  const m = moved.get(picked);
  m.dx += step[0];
  m.dy += step[1];
  apply(picked);
  drawList();
}

function setMoving(on) {
  moving = on;
  document.body.classList.toggle('dev-moving', on);
  bar.querySelector('[data-dev="move"]').classList.toggle('is-on', on);
  if (!on) pick(null);
  drawList();
}

function setHoldWatch(on) {
  clearInterval(holdWatch);
  holdWatch = on ? setInterval(() => document.getElementById('watch')?.classList.add('is-open'), 150) : null;
  if (!on) document.getElementById('watch')?.classList.remove('is-open');
  bar.querySelector('[data-dev="hold"]').classList.toggle('is-on', on);
}

const ACTIONS = {
  move: () => setMoving(!moving),
  hold: () => setHoldWatch(!holdWatch),
  parent: () => picked?.parentElement && !picked.parentElement.matches('body') && pick(picked.parentElement),
  smaller: () => resize(-0.05),
  bigger: () => resize(0.05),
  undo: () => {
    for (const el of moved.keys()) { el.style.translate = ''; el.style.scale = ''; }
    moved.clear();
    pick(null);
  },
  copy: () => navigator.clipboard?.writeText(list.innerText),
  hide: () => bar.classList.toggle('is-small'),
};
function resize(by) {
  if (!picked) return;
  const m = moved.get(picked);
  m.scale = Math.max(0.3, Math.round((m.scale + by) * 100) / 100);
  apply(picked);
  drawList();
}

// ---------------------------------------------------------------- the bar

const nums = (prefix, count) => Array.from({ length: count }, (_, i) => `<button data-jump="${prefix}${i + 1}">${i + 1}</button>`).join('');

bar.innerHTML = `
  <button data-dev="hide" title="Shrink or show this bar">dev</button>
  <span class="devbar__group">
    <button data-jump="title">Title</button><button data-jump="creator">Creator</button>
    <i>college</i>${nums('college', 4)}
    <button data-jump="grad">Grad</button>
    <i>prep</i>${nums('prep', 5)}
    <i>fight</i>${nums('fight', 5)}
    <button data-jump="win">Win</button><button data-jump="loss">Loss</button>
  </span>
  <span class="devbar__group">
    <button data-dev="move">Move things</button>
    <button data-dev="hold">Hold watch open</button>
    <button data-dev="parent">Pick its box</button>
    <button data-dev="smaller">Smaller</button><button data-dev="bigger">Bigger</button>
    <button data-dev="undo">Undo all</button>
    <button data-dev="copy">Copy list</button>
  </span>
  <em data-dev="picked">nothing picked</em>`;

bar.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.jump) {
    setMoving(false);
    moved.clear();
    JUMPS[b.dataset.jump]();
    // The skipped parts earned skills: don't replay a queue of "new skill" notes.
    state.notes = [];
  } else ACTIONS[b.dataset.dev]?.();
});

document.body.append(bar, list);
window.addEventListener('pointerdown', onDown, true);
window.addEventListener('pointermove', onMove, true);
window.addEventListener('pointerup', onUp, true);
window.addEventListener('click', swallow, true);
window.addEventListener('keydown', onKey, true);
