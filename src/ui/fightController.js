/*
  Runs a fight on screen (Stage 5). Works with any layout: it only looks for
  the data- attributes described in src/ui/fightParts.js.

  What it does:
    - a clock that runs about 60 times a second and calls the engine's
      advance(fight, seconds x speed). The screen never decides anything:
      it draws what advance() returns.
    - the speed buttons: 1x, 2x, and Skip (runToEnd)
    - the item tokens (useItem)
    - speech bubbles, floating damage numbers, and a shake on the side that's hit
    - when the fight ends: a banner and the Continue button

  Use:
    const stop = runFight(root, fight, state, { onContinue, onUpdate });
    // later (leaving the screen): stop()
*/

import { onGameHold, gameHeld } from './pause.js';
import { getSetting } from './settings.js';
import { advance, runToEnd, charges, useItem, previewBossHit, previewAction, nextAttack } from '../engine/battle.js';
import { data } from '../data/index.js';
import { actionViews, helperViews, attackTip, bubbleHtml, itemTokens } from './fightParts.js';
import { play, hit } from './sound.js';

const MAX_STEP = 0.1; // never move more than this many seconds in one frame (tab switching)

export function runFight(root, f, s, { onContinue, onUpdate } = {}) {
  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => [...root.querySelectorAll(sel)];
  // A layout can have one log, or one per side (data-sides="player,teammate,item").
  const logs = $$('[data-log]').map((el) => ({
    el,
    max: Number(el.dataset.max ?? 5),
    cls: el.dataset.bubbleClass || 'fs-line',
    sides: el.dataset.sides ? el.dataset.sides.split(',') : null,
  }));
  const tokenClass = $('[data-items]')?.dataset.tokenClass ?? 'fs-token';
  const scene = data.scenes[f.boss.id]; // the meter's name and stages (data/scenes.js)

  let running = false;
  let started = false;
  let speed = 1;
  let last = 0;
  let frame = 0;
  let lastItems = '';

  // ------------------------------------------------------------ drawing

  const setBar = (name, value) => {
    for (const el of $$(`[data-bar="${name}"]`)) el.style.setProperty('--value', Math.max(0, Math.min(1, value)));
  };
  const setText = (name, text) => {
    for (const el of $$(`[data-text="${name}"]`)) if (el.textContent !== text) el.textContent = text;
  };
  const setTip = (name, text) => {
    for (const el of $$(`[data-tipbind="${name}"]`)) el.dataset.tip = text;
  };

  // Things that change only when someone acts (cheap enough to redo then).
  function drawSlow() {
    const p = f.player;
    const foe = f.foe;
    setBar('energy', p.energy / p.maxEnergy);
    setText('energy', `${p.energy} / ${p.maxEnergy}`);
    // The meter fills as you make progress: it is the boss's health, counted upward.
    const progress = 1 - foe.health / foe.maxHealth;
    setBar('progress', progress);
    setText('progress', `${Math.round(100 * progress)}%`);
    const stages = scene.stages;
    const stageIndex = Math.min(stages.length - 1, Math.floor(progress * stages.length));
    // Each stage is an equal part of the meter: done once the meter passes its end.
    for (const el of $$('[data-stage]')) {
      const i = Number(el.dataset.stage);
      el.classList.toggle('is-done', progress >= (i + 1) / stages.length - 1e-9);
      el.classList.toggle('is-current', i === stageIndex && f.result !== 'won');
    }
    if (f.teammate) setText('mateNext', `Teammate · +${previewAction(f, 'teammate').damage}`);

    const next = nextAttack(f); // the attack your very next turn will use
    setText('next', `${next.action.name} · +${next.damage}`);
    const atk = foe.next;
    const bossHit = previewBossHit(f, atk);
    setText('charging', atk.name);
    setText('chargingDmg', bossHit.heal ? `heals ${bossHit.heal}` : `${bossHit.damage}`);
    setText('bossNext', bossHit.heal ? `${atk.name} · -${bossHit.heal} ${scene.meter}` : `${atk.name} · -${bossHit.damage} Energy`);
    setTip('charging', attackTip(f, atk));
    for (const el of $$('[data-attack]')) {
      el.classList.toggle('is-charging', el.dataset.attack === atk.id);
      const a = f.boss.attacks.find((x) => x.id === el.dataset.attack);
      el.dataset.tip = attackTip(f, a);
      const v = el.querySelector('[data-val]');
      if (v) {
        const h = previewBossHit(f, a);
        v.textContent = h.heal ? `-${h.heal} ${scene.meter}` : `-${h.damage}`;
      }
    }
    setText('blocked', f.blockNext ? 'Mentor on the line: next hit blocked' : '');
    root.classList.toggle('is-blocking', f.blockNext);
    root.classList.toggle('is-coffee', p.coffeeLeft > 0);
    setText('coffee', p.coffeeLeft > 0 ? `Coffee: ${p.coffeeLeft} fast action${p.coffeeLeft === 1 ? '' : 's'} left` : '');

    // Your battle actions (Version 1.6): number, state, how soon each is ready.
    for (const v of actionViews(f, s)) {
      for (const el of $$(`[data-action="${v.action.id}"]`)) {
        const val = el.querySelector('[data-val]');
        if (val && val.textContent !== v.badge) val.textContent = v.badge;
        el.dataset.tip = v.tip;
        el.dataset.state = f.over ? 'over' : v.state;
        el.style.setProperty('--cool', v.action.every ? v.wait / v.action.every : 0);
      }
    }
    for (const x of helperViews(f, s)) {
      for (const el of $$(`[data-helper="${x.id}"]`)) {
        const val = el.querySelector('[data-val]');
        if (val) val.textContent = x.badge;
        el.dataset.tip = x.tip;
        el.classList.toggle('is-off', x.off);
      }
    }

    const items = f.items.join(',') + (f.over ? 'over' : '') + (f.blockNext ? 'b' : '');
    const box = $('[data-items]');
    if (box && items !== lastItems) {
      box.innerHTML = itemTokens(f, tokenClass);
      lastItems = items;
    }
    onUpdate?.(f);
  }

  // Things that move every frame: the charge bars and the clock.
  function drawFast() {
    const c = charges(f);
    setBar('cPlayer', c.player);
    setBar('cBoss', c.boss);
    if (c.teammate !== null) setBar('cMate', c.teammate);
    setText('clock', `${f.time.toFixed(1)} s`);
  }

  function pop(target, text, kind) {
    for (const el of $$(`[data-pop="${target}"]`)) {
      const n = document.createElement('span');
      n.className = `fs-float fs-float--${kind}`;
      n.textContent = text;
      n.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 60)}px`);
      el.append(n);
      setTimeout(() => n.remove(), 1100);
      if (kind === 'dmg' || kind === 'hurt') {
        el.classList.remove('is-hit');
        void el.offsetWidth; // restart the shake
        el.classList.add('is-hit');
      }
    }
  }

  function show(lines, { quiet = false } = {}) {
    if (!lines.length) return;
    for (const log of logs) {
      let mine = log.sides ? lines.filter((l) => log.sides.includes(l.side)) : lines;
      if (quiet) mine = mine.slice(-log.max); // after Skip: only the last few
      for (const line of mine) {
        log.el.insertAdjacentHTML('beforeend', bubbleHtml(line, log.cls, f));
        while (log.el.children.length > log.max) log.el.firstElementChild.remove();
      }
    }
    if (!quiet) {
      for (const line of lines) {
        if (line.kind === 'hit') hit(line.side === 'boss' ? 'boss' : 'player');
        if (line.kind === 'heal') hit('boss');
        if (line.kind === 'hit' && line.side !== 'boss') pop('boss', `+${line.amount} ${scene.meter}`, 'dmg');
        if (line.kind === 'hit' && line.side === 'boss') pop('player', `-${line.amount}`, 'hurt');
        if (line.kind === 'heal') pop('boss', `-${line.amount} ${scene.meter}`, 'hurt');
        if (line.kind === 'block') pop('player', 'Blocked', 'block');
        if (line.kind === 'item' && line.amount && line.source === 'energyDrink') pop('player', `+${line.amount}`, 'heal');
        if (line.kind === 'recover' && line.amount) pop('player', `+${line.amount}`, 'heal');
        if (line.kind === 'guard') pop('player', `-${line.amount}% next`, 'block');
        for (const el of $$(`[data-act-flash="${line.side}"]`)) {
          if (line.side === 'note') continue;
          el.classList.remove('is-acting');
          void el.offsetWidth;
          el.classList.add('is-acting');
        }
      }
    }
    drawSlow();
    if (f.over) finish();
  }

  // ------------------------------------------------------------ the clock

  function tick(now) {
    if (!running) return;
    const dt = Math.min(MAX_STEP, (now - last) / 1000);
    last = now;
    const lines = advance(f, dt * speed);
    drawFast();
    show(lines);
    if (running) frame = requestAnimationFrame(tick);
  }

  function start() {
    if (f.over || running) return;
    started = true;
    root.classList.add('is-running');
    root.classList.remove('is-waiting');
    // Something is covering the game (a tutorial note, Version 1.11): start when it lets go.
    if (gameHeld()) {
      heldByApps = true;
      root.classList.add('is-held');
      return;
    }
    running = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  // The watch's apps (or the Dictionary) cover the game: stop the clock, and
  // start it again when they close. A challenge not started yet stays as it is.
  let heldByApps = false;
  const stopHold = onGameHold((held) => {
    if (held && running) {
      heldByApps = true;
      running = false;
      cancelAnimationFrame(frame);
      root.classList.add('is-held');
    } else if (!held && heldByApps) {
      heldByApps = false;
      root.classList.remove('is-held');
      if (f.over) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  });

  function setSpeed(n) {
    speed = n;
    for (const b of $$('[data-act^="speed"]')) b.classList.toggle('is-on', b.dataset.act === `speed${n}`);
    root.dataset.speed = n;
    if (!started) start();
  }

  function skip() {
    if (f.over) return;
    started = true;
    running = false;
    cancelAnimationFrame(frame);
    const lines = runToEnd(f);
    drawFast();
    show(lines, { quiet: true });
  }

  function finish() {
    running = false;
    cancelAnimationFrame(frame);
    root.classList.remove('is-running', 'is-waiting');
    root.classList.add('is-over', `is-${f.result}`);
    const text = { won: scene.win, lost: 'Out of Energy', stalled: 'Time!' }[f.result];
    play(f.result === 'won' ? 'win' : 'lose');
    setText('banner', text);
    for (const b of $$('[data-act="continue"]')) {
      b.disabled = false;
      b.focus();
    }
    for (const b of $$('[data-act="skip"], [data-act^="speed"]')) b.disabled = true;
  }

  // ------------------------------------------------------------ clicks

  function onClick(e) {
    const item = e.target.closest('[data-item]');
    if (item && !item.disabled) {
      const line = useItem(f, item.dataset.item);
      show([line]);
      if (line.source === 'rubberDuck' && !f.over) pop('boss', `-${line.amount}`, 'dmg');
      return;
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'start') start();
    else if (act === 'speed1') setSpeed(1);
    else if (act === 'speed2') setSpeed(2);
    else if (act === 'skip') skip();
    else if (act === 'continue' && f.over) onContinue?.();
  }
  root.addEventListener('click', onClick);

  // Pause when the tab is hidden, so a fight doesn't run on without you.
  function onVisibility() {
    if (document.hidden) last = performance.now() + 1e9; // next frame's dt clamps to 0
    else last = performance.now();
  }
  document.addEventListener('visibilitychange', onVisibility);

  root.classList.add('is-waiting');
  // Start at the speed chosen in the Settings app (without starting the fight).
  speed = getSetting('fightSpeed');
  root.dataset.speed = speed;
  for (const b of $$('[data-act^="speed"]')) b.classList.toggle('is-on', b.dataset.act === `speed${speed}`);
  for (const b of $$('[data-act="continue"]')) b.disabled = true;
  // Lines from before the first turn: a skill or hidden condition that changed the meter's size.
  show(f.log.slice(), { quiet: true });
  drawSlow();
  drawFast();

  const stop = () => {
    running = false;
    cancelAnimationFrame(frame);
    stopHold();
    root.removeEventListener('click', onClick);
    document.removeEventListener('visibilitychange', onVisibility);
  };
  // Draw everything again (after a part of the screen was rebuilt).
  stop.redraw = () => {
    lastItems = '';
    drawSlow();
    drawFast();
  };
  return stop;
}
