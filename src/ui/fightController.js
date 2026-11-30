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

import { advance, runToEnd, charges, useItem, previewBossHit, previewPlayerHit, previewTeammateHit } from '../engine/battle.js';
import { abilityViews, attackTip, bubbleHtml, itemTokens } from './fightParts.js';

const MAX_STEP = 0.1; // never move more than this many seconds in one frame (tab switching)

export function runFight(root, f, s, { onContinue, onUpdate } = {}) {
  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => [...root.querySelectorAll(sel)];
  // A layout can have one log, or one per side (data-sides="player,teammate,item").
  const logs = $$('[data-log]').map((el) => ({
    el,
    max: Number(el.dataset.max ?? 5),
    cls: el.dataset.bubbleClass || 'f-bubble',
    sides: el.dataset.sides ? el.dataset.sides.split(',') : null,
  }));
  const tokenClass = $('[data-items]')?.dataset.tokenClass ?? 'f-token';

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
    setBar('health', foe.health / foe.maxHealth);
    setText('health', `${foe.health} / ${foe.maxHealth}`);

    // Extras some layouts use: percentages, and one shared "who has more left" bar.
    const ePct = p.energy / p.maxEnergy;
    const hPct = foe.health / foe.maxHealth;
    setText('energyPct', `${Math.round(100 * ePct)}%`);
    setText('healthPct', `${Math.round(100 * hPct)}%`);
    setBar('tug', ePct + hPct > 0 ? ePct / (ePct + hPct) : 0.5);
    // Damage so far, per ability and per attack (the "why" card, live).
    const meter = (attr, totals) => {
      const max = Math.max(1, ...Object.values(totals));
      for (const el of $$(`[${attr}]`)) {
        const amount = totals[el.getAttribute(attr)] ?? 0;
        el.style.setProperty('--value', amount / max);
        const v = el.querySelector('[data-total]');
        if (v) v.textContent = `${amount}`;
      }
    };
    meter('data-dealt', f.dealt);
    meter('data-taken', f.taken);
    if (f.teammate) setText('mateNext', `Teammate · ${previewTeammateHit(f).damage}`);

    const next = previewPlayerHit(f); // your very next action
    setText('next', `${next.ability.name} · ${next.damage}`);
    setText('nextName', next.ability.name);
    const atk = foe.next;
    const bossHit = previewBossHit(f, atk);
    setText('charging', atk.name);
    setText('chargingDmg', bossHit.heal ? `heals ${bossHit.heal}` : `${bossHit.damage}`);
    setText('bossNext', `${atk.name} · ${bossHit.heal ? `heals ${bossHit.heal}` : bossHit.damage}`);
    setTip('charging', attackTip(f, atk));
    for (const el of $$('[data-attack]')) {
      el.classList.toggle('is-charging', el.dataset.attack === atk.id);
      const a = f.boss.attacks.find((x) => x.id === el.dataset.attack);
      el.dataset.tip = attackTip(f, a);
      const v = el.querySelector('[data-val]');
      if (v) {
        const h = previewBossHit(f, a);
        v.textContent = h.heal ? `+${h.heal}` : `${h.damage}`;
      }
    }
    setText('blocked', f.blockNext ? 'Mentor on the line: next hit blocked' : '');
    root.classList.toggle('is-blocking', f.blockNext);
    root.classList.toggle('is-coffee', p.coffeeLeft > 0);
    setText('coffee', p.coffeeLeft > 0 ? `Coffee: ${p.coffeeLeft} fast action${p.coffeeLeft === 1 ? '' : 's'} left` : '');

    for (const v of abilityViews(f, s)) {
      for (const el of $$(`[data-ability="${v.ab.id}"]`)) {
        const val = el.querySelector('[data-val]');
        if (val) val.textContent = v.badge;
        el.dataset.tip = v.tip;
        el.classList.toggle('is-next', v.ab.id === next.ability.id && !f.over);
        el.classList.toggle('is-off', v.badge === 'off');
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
      n.className = `f-float f-float--${kind}`;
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
        log.el.insertAdjacentHTML('beforeend', bubbleHtml(line, log.cls));
        while (log.el.children.length > log.max) log.el.firstElementChild.remove();
      }
    }
    if (!quiet) {
      for (const line of lines) {
        if (line.kind === 'hit' && line.side !== 'boss') pop('boss', `-${line.amount}`, 'dmg');
        if (line.kind === 'hit' && line.side === 'boss') pop('player', `-${line.amount}`, 'hurt');
        if (line.kind === 'heal') pop('boss', `+${line.amount}`, 'heal');
        if (line.kind === 'block') pop('player', 'Blocked', 'block');
        if (line.kind === 'item' && line.amount && line.source === 'dayOff') pop('player', `+${line.amount}`, 'heal');
        for (const el of $$(`[data-act-flash="${line.side}"]`)) {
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
    running = true;
    root.classList.add('is-running');
    root.classList.remove('is-waiting');
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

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
    const text = { won: 'You win!', lost: 'Out of Energy', stalled: 'Time!' }[f.result];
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
  root.dataset.speed = 1;
  for (const b of $$('[data-act="continue"]')) b.disabled = true;
  drawSlow();
  drawFast();

  return () => {
    running = false;
    cancelAnimationFrame(frame);
    root.removeEventListener('click', onClick);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
