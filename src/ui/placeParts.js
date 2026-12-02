/*
  The inside of a place in the city (Version 1.5), following the user's Café
  sketch: "Merchandise" as boxes (picture, name, price) and "Activities" as wide
  rows with their Time; the room, drawn in code, with its keeper behind the
  counter (made with the portrait maker, set in data/career.js) and a speech
  bubble; the watch at the bottom showing the Time left.

  Three layouts to compare (the user picks one in review):
    1 sketch   lists on the left, the room on the right, the watch between them at the bottom
    2 wide     a wide room on the left, the lists in a narrow column on the right
    3 stage    the room across the top; merchandise and activities in strips underneath

  Buttons are marked for src/screens/prep.js:
    data-buy="coffee"       buy an item (no Time)
    data-act="readDocs"     pick an activity: it opens on the watch
    data-act="skill:borrowMoney"   a skill's choice (Borrow Money, Side Hustle)
    data-city               back to the city
    data-watch-slot         where the watch sits
*/

import { icon } from './icons.js';
import { escapeHtml, moneyText } from './format.js';
import { lookUrl, portraitsReady } from './portrait.js';
import { itemPic } from './prepParts.js';

const h = escapeHtml;

// ---------------------------------------------------------------- the room

// Props on the back wall, drawn with plain shapes (no pictures).
const PROPS = {
  cups: ['#f0ead8', '#7a5537', '#f0ead8', '#c0483c', '#f0ead8', '#7a5537'],
  books: ['#c0483c', '#3d5a9a', '#5c9a4a', '#e3b341', '#8a63d2', '#e08a4a', '#3fb0a0', '#c0483c'],
  screens: ['#1f2630', '#1f2630', '#1f2630'],
  weights: ['#2b2330', '#4a4f5c', '#2b2330', '#4a4f5c'],
  easels: ['#e87aa4', '#58a6ff', '#e3b341'],
  board: ['#f2cc60', '#9db8d9', '#f2b8c6', '#abc4b2', '#f2cc60'],
  couch: ['#3d5a9a'],
  shelves: ['#c0483c', '#e3b341', '#58a6ff', '#5c9a4a', '#e08a4a', '#f0ead8', '#8a63d2', '#c0483c'],
  gadgets: ['#58a6ff', '#1f2630', '#39c5bb', '#1f2630', '#58a6ff'],
  files: ['#e6d9a8', '#cec3bd', '#e6d9a8', '#cec3bd'],
  plates: ['#f0ead8', '#f0ead8', '#f0ead8', '#f0ead8'],
};

function keeperPic(place) {
  if (!portraitsReady()) return `<span class="room__nokeeper">${icon('user')}</span>`;
  const look = { ...place.keeper.look, parts: { ...place.keeper.look.parts } };
  delete look.parts.bg; // no backdrop: the room is behind them
  return `<img class="room__keeper" src="${lookUrl(look)}" alt="${h(place.keeper.name)}" draggable="false">`;
}

/*
  The room: the wall with a menu board along the top (what is sold, or what
  you can do), props on the back wall, the keeper behind the counter, and a
  speech bubble (their greeting, or what just happened).
*/
export function roomHtml(v, say) {
  const p = v.place;
  const board = v.items.length ? v.items.map((x) => `${h(x.item.name)} <b>${moneyText(x.cost)}</b>`) : v.activities.slice(0, 4).map((a) => h(a.name));
  // Heights vary a little, the same way every time (45% to 95% of the shelf).
  const props = (PROPS[p.room.props] ?? []).map((c, i) => `<i style="--pc:${c}; --ph:${45 + ((i * 37) % 50)}%"></i>`).join('');
  return `
    <div class="room room--${p.room.props}" style="--wall:${p.room.wall}; --floor:${p.room.floor}; --counter:${p.room.counter}; --accent:${p.color}">
      <div class="room__board"><span class="room__sign">${icon(p.icon)} ${h(p.name)}</span><span class="room__menu">${board.join('<i>·</i>')}</span></div>
      <div class="room__props">${props}</div>
      <div class="room__window"></div>
      ${keeperPic(p)}
      <div class="room__counter"><span>${h(p.keeper.name)} · ${h(p.keeper.role)}</span></div>
      <div class="room__bubble"><p>${h(say)}</p></div>
    </div>`;
}

// ---------------------------------------------------------------- merchandise and activities

function merchBox(x) {
  const tip = `${x.item.name}. ${x.item.text}${x.owned ? ` You have ${x.owned}.` : ''}${x.ok ? '' : ` (${x.why})`}`;
  return `
    <button class="mx ${x.ok ? '' : 'is-off'}" data-buy="${x.item.id}" ${x.ok ? '' : 'aria-disabled="true"'} data-tip="${h(tip)}" aria-label="${h(`Buy ${x.item.name}, ${moneyText(x.cost)}`)}">
      ${itemPic(x.item, 'mx__pic')}
      <b class="mx__name">${h(x.item.name)}</b>
      <span class="mx__price">${moneyText(x.cost)}</span>
      ${x.owned ? `<i class="mx__owned">${x.owned}</i>` : ''}
    </button>`;
}

const costChips = (a) => [
  a.money ? `<span class="ax__chip ${a.money > 0 ? 'is-good' : ''}">${icon('money')}${a.money > 0 ? '+' : '−'}${moneyText(Math.abs(a.money))}</span>` : '',
  a.energy ? `<span class="ax__chip ${a.energy > 0 ? 'is-good' : ''}">${icon('energy')}${a.energy > 0 ? '+' : ''}${a.energy}</span>` : '',
  a.die ? `<span class="ax__chip">${icon('dices')}${a.die}</span>` : '',
].join('');

function actRow(a) {
  return `
    <button class="ax ${a.ok ? '' : 'is-off'} ${a.skill ? 'is-skill' : ''}" data-act="${a.id}" ${a.ok ? '' : 'aria-disabled="true"'} data-tip="${h(a.ok ? a.tip : `${a.why}. ${a.tip}`)}">
      <span class="ax__ico">${icon(a.icon)}</span>
      <span class="ax__txt"><b>${h(a.name)}</b><small>${h(a.ok ? a.gives : a.why)}</small></span>
      <span class="ax__chips">${costChips(a)}</span>
      <span class="ax__time">${a.time ? `${a.time}<small>Time</small>` : '<small>no Time</small>'}</span>
    </button>`;
}

function actTile(a) {
  return `
    <button class="at ${a.ok ? '' : 'is-off'} ${a.skill ? 'is-skill' : ''}" data-act="${a.id}" ${a.ok ? '' : 'aria-disabled="true"'} data-tip="${h(a.ok ? a.tip : `${a.why}. ${a.tip}`)}">
      <span class="at__time">${a.time || '–'}</span>
      <b>${h(a.name)}</b>
      <small>${h(a.ok ? a.gives : a.why)}</small>
      <span class="at__chips">${costChips(a)}</span>
    </button>`;
}

function merchSection(v, cls = '') {
  if (!v.items.length) return '';
  return `
    <section class="pl-merch ${cls}">
      <h3 class="pl-h">Merchandise <small>no Time · carrying ${v.carried} of ${v.maxCarried} to use up</small></h3>
      <div class="pl-merch__grid">${v.items.map(merchBox).join('')}</div>
    </section>`;
}

function actSection(v, tiles = false) {
  if (!v.activities.length) return '';
  return `
    <section class="pl-acts ${tiles ? 'pl-acts--tiles' : ''}">
      <h3 class="pl-h">Activities</h3>
      <div class="pl-acts__list">${v.activities.map(tiles ? actTile : actRow).join('')}</div>
    </section>`;
}

function head(v) {
  const p = v.place;
  return `
    <header class="pl-head" style="--c:${p.color}">
      <button class="btn btn--sm pl-back" data-city data-sound="back">${icon('arrow-left')} City</button>
      <span class="pl-head__ico">${icon(p.icon)}</span>
      <div><b>${h(p.name)}</b><small>${h(p.about)}</small></div>
    </header>`;
}

/*
  v      placeView (src/ui/prepInfo.js)
  say    what the keeper's bubble says
  layout 1 | 2 | 3
*/
export function placeHtml(v, say, layout) {
  const slot = '<div class="pl-watch"><div class="pl-watch__slot" data-watch-slot></div></div>';
  if (layout === 2) {
    return `
      <div class="pl pl--2">
        <div class="pl-stage">${roomHtml(v, say)}${slot}</div>
        <div class="pl-side">${head(v)}${merchSection(v, 'pl-merch--small')}${actSection(v)}</div>
      </div>`;
  }
  if (layout === 3) {
    return `
      <div class="pl pl--3">
        <div class="pl-stage">${head(v)}${roomHtml(v, say)}</div>
        <div class="pl-under">${merchSection(v)}${slot}${actSection(v, true)}</div>
      </div>`;
  }
  return `
    <div class="pl pl--1">
      <div class="pl-side">${head(v)}${merchSection(v)}${actSection(v)}</div>
      <div class="pl-stage">${roomHtml(v, say)}</div>
      ${slot}
    </div>`;
}
