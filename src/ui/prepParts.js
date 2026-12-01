/*
  Building blocks for the prep map (Stage 6, src/screens/prep.js). This file
  only makes HTML; the facts come from src/ui/prepInfo.js.

    streetMap()            the top-down street map, drawn in code (an SVG)
    pinHtml(spot, ...)     a place on the map
    popupBody(info, ui)    what is inside a place's pop-up
    ladderList(ladder)     the boss ladder, with the stars you have won
    bagChips(items)        the items you carry

  Buttons are marked so the screen can listen for them:
    data-place="practice"  open that place's pop-up
    data-do="practice"     do the prep action
    data-buy="coffee"      buy an item
    data-skill-do="borrowMoney"  use a conditional skill's extra choice (Version 1.2)
    data-go                go to the fight
    data-close             close the pop-up
*/

import { data } from '../data/index.js';
import { icon } from './icons.js';
import { escapeHtml, moneyText } from './format.js';
import { ladderSteps } from './fightParts.js';

const h = escapeHtml;

// ---------------------------------------------------------------- the street map

// Small seeded random generator, so the map looks the same every time.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/*
  A grid of city blocks with roads between them, rooftops in each block and a
  few parks (from the Style Lab's version 5C). It stretches to fill its box, so
  a pin at "30% across, 68% down" stays in the same block at any window size.
*/
export function streetMap({ seed = 8, w = 1000, h: height = 600, cols = 7, rows = 4, road = 26 } = {}) {
  const c = { block: '#161e29', roof: '#1e2836', park: '#14302a', road: '#0a0f15', line: 'rgba(255,255,255,0.08)' };
  const r = seeded(seed);
  const out = [`<rect width="${w}" height="${height}" fill="${c.road}"/>`];
  const bw = (w - road * (cols + 1)) / cols;
  const bh = (height - road * (rows + 1)) / rows;

  for (let i = 0; i <= cols; i++) {
    const x = road * i + bw * i + road / 2;
    out.push(`<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="${c.line}" stroke-width="2" stroke-dasharray="10 12"/>`);
  }
  for (let j = 0; j <= rows; j++) {
    const y = road * j + bh * j + road / 2;
    out.push(`<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${c.line}" stroke-width="2" stroke-dasharray="10 12"/>`);
  }
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = road + i * (bw + road);
      const y = road + j * (bh + road);
      const park = r() < 0.14;
      out.push(`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="6" fill="${park ? c.park : c.block}"/>`);
      if (park) {
        for (let t = 0; t < 7; t++) out.push(`<circle cx="${x + 14 + r() * (bw - 28)}" cy="${y + 14 + r() * (bh - 28)}" r="${6 + r() * 6}" fill="rgba(80,170,120,0.35)"/>`);
      } else {
        const n = 2 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) {
          const rw = bw * (0.2 + r() * 0.3);
          const rh = bh * (0.25 + r() * 0.35);
          out.push(`<rect x="${x + 8 + r() * (bw - rw - 16)}" y="${y + 8 + r() * (bh - rh - 16)}" width="${rw}" height="${rh}" rx="3" fill="${c.roof}"/>`);
        }
      }
    }
  }
  return `<svg class="pm-streets" viewBox="0 0 ${w} ${height}" preserveAspectRatio="none" aria-hidden="true">${out.join('')}</svg>`;
}

// ---------------------------------------------------------------- pins

/*
  One place on the map: its name, and a round coloured pin under it.
  opts: { open, used (times used before this boss), ready (the HQ, when no actions are left) }
*/
export function pinHtml(spot, opts = {}) {
  const cls = ['pm-pin', spot.kind === 'hq' ? 'pm-pin--hq' : '', opts.open ? 'is-open' : '', opts.ready ? 'is-ready' : ''].join(' ');
  const used = opts.used ? `<span class="pm-pin__used">${icon('check')}${opts.used > 1 ? opts.used : ''}</span>` : '';
  const label = `${spot.place}. ${spot.does}: ${spot.short}`;
  return `
    <button class="${cls}" data-place="${spot.id}" data-sound="open" style="left:${spot.x}%; top:${spot.y}%; --c:${spot.color}" aria-label="${h(label)}">
      <span class="pm-pin__name">${h(spot.place)}</span>
      <span class="pm-pin__head">${icon(spot.icon, 'icon--lg')}${used}</span>
    </button>`;
}

// ---------------------------------------------------------------- the ladder

// "★★☆": stars won against a boss (the endings use it too).
export const starText = (n) => (n ? `<span class="cl-stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>` : '');

// Top to bottom, with every boss's name and the stars you won.
export function ladderList(ladder) {
  return `
    <ol class="cl-list" aria-label="The boss ladder">
      ${ladderSteps(ladder).map((st) => `
        <li class="cl-item is-${st.state}">
          <span class="ladder__step is-${st.state}">${st.n}</span>
          <span class="cl-item__name">${h(st.name)}</span>
          ${st.state === 'done' ? starText(st.stars) : st.state === 'current' ? '<small>next</small>' : ''}
        </li>`).join('')}
    </ol>`;
}

// ---------------------------------------------------------------- the bag

export function bagChips(items, max = data.shop.maxCarried) {
  const chips = items.map((it) => `<span class="pm-item" data-tip="${h(`${it.name}: ${it.text}`)}">${icon(it.icon)} ${h(it.name)}</span>`);
  while (chips.length < max) chips.push('<span class="pm-item is-empty">empty</span>');
  return `<div class="pm-bag__items">${chips.join('')}</div>`;
}

// ---------------------------------------------------------------- pop-ups

function head(info, sub) {
  return `
    <header class="pp__head" style="--c:${info.color}">
      <span class="pp__ico">${icon(info.icon, 'icon--lg')}</span>
      <div class="pp__name"><b>${h(info.place)}</b><small>${h(sub)}</small></div>
      <button class="pp__x" data-close data-sound="close" aria-label="Close">${icon('close')}</button>
    </header>`;
}

function lines(list) {
  return `<ul class="pp__lines">${list.map((l) => `<li class="is-${l.tone}">${h(l.text)}</li>`).join('')}</ul>`;
}

function actionBody(info) {
  return `
    ${head(info, `${info.does} · uses 1 action`)}
    <p class="pp__about">${h(info.about)}</p>
    <div class="pp__change">
      ${info.change.map((c) => `<span>${icon(c.key)} ${h(c.label)} <b>${c.from}</b> <i>→</i> <b class="is-new">${c.to}</b></span>`).join('')}
    </div>
    ${info.versus ? `<h4 class="pp__h">against ${h(info.versus)}</h4>` : ''}
    ${lines(info.lines)}
    ${info.extra ? `
    <div class="pp__skill ${info.extra.ok ? '' : 'is-off'}">
      <span class="pp__shopico">${icon(info.extra.icon)}</span>
      <span class="pp__shoptxt"><b>${h(info.extra.label)}</b><small>${h(info.extra.note)}</small></span>
      <button class="btn btn--sm" data-skill-do="${info.extra.skillId}" ${info.extra.ok ? '' : 'disabled'}>Do it</button>
    </div>` : ''}
    <footer class="pp__foot">
      ${info.button.ok ? '' : `<small class="is-bad">${h(info.button.why)}</small>`}
      <button class="btn btn--primary" data-do="${info.id}" ${info.button.ok ? 'data-autofocus' : 'disabled'}>${h(info.button.label)}</button>
    </footer>`;
}

function shopBody(info) {
  return `
    ${head(info, 'Shop · does not use an action')}
    <p class="pp__about">${h(info.about)}</p>
    <div class="pp__wallet"><span>${icon('money')} Money <b>${moneyText(info.money)}</b></span><span>Carrying <b>${info.carried.length} of ${info.max}</b></span></div>
    <ul class="pp__shop">
      ${info.items.map((row) => `
        <li class="${row.ok ? '' : 'is-off'}">
          <span class="pp__shopico">${icon(row.item.icon)}</span>
          <span class="pp__shoptxt"><b>${h(row.item.name)}</b><small>${h(row.ok ? row.item.text : row.why)}</small></span>
          <button class="btn btn--sm" data-buy="${row.item.id}" ${row.ok ? '' : 'disabled'}>Buy · ${moneyText(row.cost)}</button>
        </li>`).join('')}
    </ul>
    ${bagChips(info.carried, info.max)}
    <footer class="pp__foot">
      <small>Items are the only thing you can use during a fight.</small>
      <button class="btn" data-close data-sound="close" data-autofocus>Done</button>
    </footer>`;
}

function hqBody(info, ui) {
  const sc = info.scene;
  const warn = info.left > 0
    ? `You still have ${info.left} action${info.left === 1 ? '' : 's'}. Unused actions are lost.`
    : 'Ready. The fight starts paused, so you can use an item first.';
  return `
    ${head(info, `Boss ${info.boss.number} of ${data.sharedLadder.length + 1} · vs ${sc.opponent.toLowerCase()}`)}
    <div class="pp__meter"><b>${h(sc.meter)}</b><span>${sc.stages.map(h).join(' → ')}</span><small>${h(info.meterNote)}</small></div>
    <h4 class="pp__h">what it does to you</h4>
    <ul class="pp__atk">
      ${info.attacks.map((a) => `<li data-tip="${h(a.tip)}" tabindex="0"><span>${h(a.name)}</span><b>${h(a.cost)}</b></li>`).join('')}
    </ul>
    ${info.weak ? `<p class="pp__weak ${info.weakHave ? '' : 'is-missing'}">${icon('zap')} ${h(info.weak)}${info.weakHave ? '' : ". You don't have it."}</p>` : ''}
    <div class="pp__wallet"><span>${icon('energy')} Energy <b>${info.energy}</b></span><span>Carrying <b>${info.carried.length ? info.carried.map((i) => h(i.name)).join(', ') : 'nothing'}</b></span></div>
    <footer class="pp__foot">
      <small class="${info.left > 0 ? 'is-bad' : ''}">${warn}</small>
      <button class="btn btn--primary" data-go data-autofocus>${ui.confirmGo ? 'Go anyway' : 'Go to the fight'} ${icon('arrow-right')}</button>
    </footer>`;
}

export function popupBody(info, ui) {
  if (info.kind === 'action') return actionBody(info);
  if (info.kind === 'shop') return shopBody(info);
  return hqBody(info, ui);
}
