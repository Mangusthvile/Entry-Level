/*
  The watch's apps (Version 1.2; design document, Idea 1). Clicking the watch
  opens them; pointing at it still shows your stats.

    Skills      the skills you HAVE. The list scrolls (there will be many skills);
                the one you pick opens BESIDE the watch (Version 1.7,
                src/ui/watchSide.js): icon, name, what it is, tags, and a few
                plain points. No numbers and no "how to earn it": that is the
                Dictionary's job. The item you pick in the Inventory opens beside it too.
    Inventory   your Money on top, then an endless grid of round slots you can
                drag around. Items near the middle are big; slots shrink
                towards the edge (like the watch art's own inventory picture).
    Dictionary  Version 1.7: the open section's entries on the watch (four at a
                time), and the entry as ONE page of the book beside the watch
                (src/ui/watchSide.js); the bookmarks on that page switch sections. The title screen keeps the
                full open book (src/ui/dictionaryView.js).
    Settings    volume, and the speed challenges start at (src/ui/settings.js)
    Mute        sound on or off (the M key does the same)
    Quit Game   asks first, then goes to the title screen

  initWatchApps()                 call once (main.js)
  openApps({ app, skill })        open them (app: 'home' | 'skills' | ...)

  They only open during a run (college, graduation, the prep map, a fight), not
  in the creator.

  How it looks ("On the wrist", picked in Version 1.2 from three; the others
  were a sheet sliding in from the right and a big window): the watch comes to
  the middle of the screen, as it does for an event, and everything happens on
  its round screen. Home is a ring of six app icons with Close in the middle.
  Every app has a header row near the top of the circle: a round back arrow on
  the left, the title (or Money) in the middle, and on Skills and Inventory a
  search icon on the right that opens a search box in the title's place.
  Every size is in watch pixels (--u); positions are measured from the centre
  of the round screen (297 watch pixels across).

  The green numbers count what's new: on the Skills icon, skills you haven't
  opened yet (opening one marks it read); on the Inventory icon, items you
  haven't looked at yet (pointing at one marks it seen, and until then it has a
  thin green ring). The small watch in its corner shows both added up.

  FUTURE (Version 1.3): projects will be inventory objects too. Different
  qualities and project types stack separately, which is why the inventory is
  an endless grid you drag, not a fixed nine. stacks() is where the grouping
  rule goes.

  Styles: src/styles/apps.css.
*/

import { state, resetState, unreadItemsCarried } from '../state.js';
import { data, byId } from '../data/index.js';
import { heldSkills, markRead } from '../engine/skills.js';
import { icon } from './icons.js';
import { escapeHtml, moneyText } from './format.js';
import { isMuted, setMuted } from './sound.js';
import { SETTINGS, getSetting, setSetting } from './settings.js';
import { setWatchClick, enterWatchApps, leaveWatchApps, refreshWatchBadge } from './watch.js';
import { showSideCard, showBookPage, closeSide } from './watchSide.js';
import { setNoteClick, dismissNotes } from './skillNotes.js';
import { setTipRulebook } from './tutorial.js';
import { tagsOf, sections, entries } from './dictionaryModel.js';
import { showScreen, currentScreen } from './router.js';
import { holdGame, releaseGame } from './pause.js';
import { projectStacks } from './collegeParts.js';
import { projectKey } from '../engine/college.js';
import { usePrepItemStatus, usePrepItem } from '../engine/career.js';
import { factView } from '../engine/facts.js';
import { factButton } from './factPop.js';

const h = escapeHtml;

/*
  ui, while the apps are open:
    app      'home' | 'skills' | 'inventory' | 'settings' | 'quit'
    skill    the skill being read (Skills), or null for the list
    item     the stack picked in the Inventory (its index)
    find     the search text, or null when the search box is closed
    scroll   where the Skills list was scrolled to
    pan      { x, y }  how far the Inventory grid has been dragged (watch pixels)
*/
let ui = null;
let layer = null; // the watch's round screen: the apps are drawn into it
let drag = null; // an Inventory drag in progress

// Only on the screens of a run in progress (not the creator, which shows the watch too).
// (And the Showcase, Version 1.7, which shows the apps with the side panels.)
const canOpen = () => ['college', 'graduation', 'prep', 'fight', 'showcase'].includes(currentScreen());

export function initWatchApps() {
  setWatchClick(() => openApps());
  setNoteClick((skillId) => openApps({ app: 'skills', skill: skillId }));
  // Version 1.11: a tutorial note's "Rulebook" button opens its page in the Dictionary app.
  setTipRulebook({ can: canOpen, open: (page) => openApps({ app: 'dictionary', entry: page }) });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !ui) return;
    // Escape closes the search box first, then the apps.
    if (ui.find !== null) {
      ui.find = null;
      return draw();
    }
    closeApps();
  });
}

export function openApps({ app = 'home', skill = null, entry = null } = {}) {
  if (!canOpen()) return;
  if (ui) closeApps();
  dismissNotes(); // you are looking at the watch now: the "new skill" note has done its job
  holdGame('apps'); // a challenge that is running waits while the apps are open
  ui = { app, skill, item: 0, find: null, scroll: 0, pan: { x: 0, y: 0 }, sec: 'rulebook', entry, dpage: 0 };
  if (entry) ui.dpage = Math.max(0, Math.floor(entries('rulebook').findIndex((e) => e.id === entry) / BOOK_PER_PAGE));
  if (skill) markRead(state, skill);
  layer = enterWatchApps();
  layer.addEventListener('click', onClick);
  layer.addEventListener('pointerover', onPoint);
  layer.addEventListener('input', onInput);
  layer.addEventListener('pointerdown', onDragStart);
  // A click on the darkened game behind the watch closes the apps.
  document.querySelector('.watch-backdrop').addEventListener('click', closeApps);
  draw();
}

function closeApps() {
  if (!ui) return;
  layer.removeEventListener('click', onClick);
  layer.removeEventListener('pointerover', onPoint);
  layer.removeEventListener('input', onInput);
  layer.removeEventListener('pointerdown', onDragStart);
  document.querySelector('.watch-backdrop').removeEventListener('click', closeApps);
  closeSide();
  leaveWatchApps();
  refreshWatchBadge();
  releaseGame('apps');
  ui = null;
  layer = null;
  drag = null;
}

// ---------------------------------------------------------------- what the apps hold

const APPS = () => [
  { id: 'skills', name: 'Skills', icon: 'sparkles', badge: state.unread.length || '' }, // unread only
  { id: 'inventory', name: 'Inventory', icon: 'backpack', badge: unreadItemsCarried(state).length || '' }, // new items only
  { id: 'dictionary', name: 'Dictionary', icon: 'book-a' },
  { id: 'settings', name: 'Settings', icon: 'settings' },
  { id: 'mute', name: isMuted() ? 'Unmute' : 'Mute', icon: isMuted() ? 'volume-x' : 'volume-2' },
  { id: 'quit', name: 'Quit Game', icon: 'log-out' },
];

// Does this thing match the search box? (Name, or for skills a tag.)
const matches = (text) => !ui.find || text.toLowerCase().includes(ui.find.trim().toLowerCase());

const skills = () => heldSkills(state).reverse(); // newest first

// What the Inventory holds, the same things stacked: [{ item, count }].
// Shop items stack by id. Finished projects (Version 1.3) stack by type and
// quality, so "Small Video Game (Good)" and "(Rough)" are two stacks.
function stacks() {
  const out = [];
  for (const id of state.career.items) {
    const found = out.find((s) => s.item.id === id);
    if (found) found.count += 1;
    else out.push({ item: byId(data.items, id), count: 1 });
  }
  for (const p of projectStacks(state)) {
    const users = state.projects.some((x) => projectKey(x) === p.key && x.users);
    out.push({
      count: p.count,
      item: {
        id: p.key,
        name: `${p.def.name} (${p.qualityName})`,
        icon: p.def.icon,
        art: p.def.art,
        text: `A finished project. It adds to your Portfolio${users ? ', and real people use it' : ''}.`,
      },
    });
  }
  return out;
}

// ---------------------------------------------------------------- the endless inventory grid

const CELL = 40; // watch pixels between slot centres
const VIEW = 84; // the round window you see the grid through (radius)
const BIG = 32; // slot size in the middle 3 x 3
const FULL = 57; // out to here (the corners of the middle 3 x 3) slots keep the big size
const SMALL = 12; // slot size at the edge of the window

// The grid cells in the order items fill them: the middle 3 x 3 first (in
// reading order), then each ring around it. [{ gx, gy }]
function cellOrder(n) {
  const out = [];
  for (let ring = 1; out.length < n; ring++) {
    for (let gy = -ring; gy <= ring; gy++) {
      for (let gx = -ring; gx <= ring; gx++) {
        // Ring 1 is the whole middle 3 x 3; after that, only the new outer edge.
        const onEdge = Math.max(Math.abs(gx), Math.abs(gy)) === ring;
        if (ring === 1 || onEdge) out.push({ gx, gy });
      }
    }
  }
  return out.slice(0, n);
}

// How far the grid may be dragged: far enough to bring any item to the middle, no further.
function panLimits(cells) {
  const xs = [0, ...cells.map((c) => c.gx)];
  const ys = [0, ...cells.map((c) => c.gy)];
  return {
    minX: -Math.max(...xs) * CELL, maxX: -Math.min(...xs) * CELL,
    minY: -Math.max(...ys) * CELL, maxY: -Math.min(...ys) * CELL,
  };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The slots you can see through the round window, sized by how far they are from its middle.
function boardHtml() {
  const list = stacks();
  const cells = cellOrder(list.length);
  const at = new Map(cells.map((c, i) => [`${c.gx},${c.gy}`, i]));
  const { x: px, y: py } = ui.pan;
  const out = [];
  for (let gy = Math.floor((-VIEW - py) / CELL); gy <= Math.ceil((VIEW - py) / CELL); gy++) {
    for (let gx = Math.floor((-VIEW - px) / CELL); gx <= Math.ceil((VIEW - px) / CELL); gx++) {
      const x = gx * CELL + px;
      const y = gy * CELL + py;
      const d = Math.hypot(x, y);
      const size = d <= FULL ? BIG : BIG - ((d - FULL) / (VIEW - FULL)) * (BIG - SMALL);
      if (size < SMALL - 0.01 || d + size / 2 > VIEW + SMALL / 2) continue;
      const pos = `--x:${x.toFixed(1)};--y:${y.toFixed(1)};--s:${size.toFixed(1)}`;
      const i = at.get(`${gx},${gy}`);
      const s = i === undefined ? null : list[i];
      if (!s) {
        out.push(`<span class="inv__slot is-empty" style="${pos}"></span>`);
        continue;
      }
      const dim = ui.find && !matches(s.item.name);
      const fresh = state.unreadItems.includes(s.item.id);
      out.push(`<button class="inv__slot ${i === ui.item ? 'is-on' : ''} ${dim ? 'is-dim' : ''} ${fresh ? 'is-new' : ''}" data-item="${i}" style="${pos}" aria-label="${h(s.item.name)}">${itemPicture(s.item)}${s.count > 1 && size > 24 ? `<i>${s.count}</i>` : ''}</button>`);
    }
  }
  return out.join('');
}

// An item's picture: its pixel-art icon from the Raven pack when it has one and
// it has been copied (npm run items), otherwise its outline icon. The outline
// icon sits behind the picture and only shows if the picture fails to load.
function itemPicture(item) {
  if (!item.art) return icon(item.icon);
  return `<img class="inv__art" src="${import.meta.env.BASE_URL}assets/items/${item.art}.png" alt="" draggable="false" onerror="this.remove()">${icon(item.icon)}`;
}

// Drag the grid to see more of it (a plain click still picks an item).
function onDragStart(e) {
  const view = e.target.closest('.inv__view');
  if (!view || e.button !== 0) return;
  const u = view.getBoundingClientRect().width / (VIEW * 2);
  drag = { x: e.clientX, y: e.clientY, pan: { ...ui.pan }, u, moved: false, id: e.pointerId };
  const move = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = (ev.clientX - drag.x) / drag.u;
    const dy = (ev.clientY - drag.y) / drag.u;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    drag.moved = true;
    const lim = panLimits(cellOrder(stacks().length));
    ui.pan = { x: clamp(drag.pan.x + dx, lim.minX, lim.maxX), y: clamp(drag.pan.y + dy, lim.minY, lim.maxY) };
    layer.querySelector('.inv__view').innerHTML = boardHtml();
  };
  const up = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    // A drag isn't a click: keep the click that follows from picking an item.
    if (drag.moved) layer.addEventListener('click', (c) => c.stopPropagation(), { capture: true, once: true });
    drag = null;
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

// Bring a stack to the middle of the window.
function centreOn(i) {
  const c = cellOrder(i + 1)[i];
  if (c) ui.pan = { x: -c.gx * CELL, y: -c.gy * CELL };
}

// What the picked item is, and (in the city, Version 1.5) a button to use it now.
// Food in the city can be used now, or says why not ("Your Energy is full").
function useHere(item) {
  if (currentScreen() !== 'prep' || !data.items.some((x) => x.id === item.id) || !item.prep) return '';
  const st = usePrepItemStatus(state, item.id);
  return st.ok ? ` <button class="inv__use" data-use-item="${item.id}">Use</button>` : ` <i class="inv__why">(${h(st.why)})</i>`;
}
function aboutHtml(st) {
  const use = useHere(st.item);
  return `<b>${h(st.item.name)}${st.count > 1 ? ` x${st.count}` : ''}</b>${use}`;
}

// Beside the watch (Version 1.7, src/ui/watchSide.js): the skill or item you picked.
const KIND = { consumable: 'Used up when you use it', equipment: 'Equipment: works while you own it', utility: 'Utility: a way out of a bad event' };
function syncSide() {
  if (ui.app === 'skills' && ui.skill) {
    const k = skills().find((x) => x.id === ui.skill);
    if (k) {
      return showSideCard({
        kind: 'skill', title: k.name, iconName: k.icon, sub: `${k.type === 'passive' ? 'Passive' : 'Conditional'} skill`,
        body: `<p class="sd-card__about">${h(k.description)}</p>
          <div class="sd-card__tags">${tagsOf(k).map((x) => `<span>${h(x)}</span>`).join('')}</div>
          <ul class="sd-card__points">${k.general.map((g) => `<li>${h(g)}</li>`).join('')}</ul>
          ${factButton(factView(k.facts?.[0]), 'sd-card__fact')}`,
      });
    }
  }
  if (ui.app === 'dictionary') {
    const e = bookEntry();
    const onSection = (id) => {
      if (id === ui.sec) return;
      ui.sec = id;
      ui.entry = null;
      ui.dpage = 0;
      draw();
    };
    if (e) return showBookPage({ section: ui.sec, sections: sections(), title: e.name, sub: e.sub, iconName: e.icon, chips: e.chips, blocks: e.blocks, onSection });
  }
  if (ui.app === 'inventory') {
    const list = stacks();
    const s = list[Math.min(ui.item, list.length - 1)];
    if (s) {
      return showSideCard({
        kind: 'item', title: `${s.item.name}${s.count > 1 ? ` x${s.count}` : ''}`, art: `<span class="sd-card__art">${itemPicture(s.item)}</span>`,
        sub: KIND[s.item.kind] ?? 'A finished project',
        body: `<p class="sd-card__about">${h(s.item.text)}</p>${s.item.cost ? `<p class="sd-card__cost">Costs ${moneyText(s.item.cost)} in the shops</p>` : ''}`,
      });
    }
  }
  closeSide();
}

// ---------------------------------------------------------------- drawing

function draw(keepTyping = false) {
  const list = layer.querySelector('.wa__list');
  if (list) ui.scroll = list.scrollTop; // remember where the skills list was scrolled to
  layer.innerHTML = VIEWS[ui.app]();
  const again = layer.querySelector('.wa__list');
  if (again) again.scrollTop = keepTyping ? 0 : ui.scroll;
  const box = layer.querySelector('[data-find]');
  if (box && (keepTyping || ui.justOpened)) {
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }
  ui.justOpened = false;
  syncSide();
}

/*
  The header row near the top of the circle: a back arrow on the left, the
  middle (a title or Money), and a search icon on the right (Skills and
  Inventory only). While searching, a search box takes the middle's place.
*/
function header(middle, { back = 'data-app="home"', search = false, placeholder = '' } = {}) {
  const open = search && ui.find !== null;
  return `
    <button class="wa__corner wa__corner--back" ${back} data-sound="back" aria-label="Back">${icon('chevron-left')}</button>
    <div class="wa__mid">${open ? `<input class="wa__find" data-find type="text" value="${h(ui.find)}" placeholder="${h(placeholder)}" spellcheck="false" aria-label="${h(placeholder)}">` : middle}</div>
    ${search ? `<button class="wa__corner wa__corner--search ${open ? 'is-on' : ''}" data-search aria-label="${open ? 'Close search' : 'Search'}">${icon(open ? 'close' : 'search')}</button>` : ''}`;
}

// The Rulebook in a run: the open section's entries, a few at a time on the watch.
const BOOK_PER_PAGE = 4;
const bookList = () => entries(ui.sec);
function bookEntry() {
  const all = bookList();
  return all.find((e) => e.id === ui.entry) ?? all[ui.dpage * BOOK_PER_PAGE] ?? null;
}

const VIEWS = {
  // The Rulebook: the back arrow and the section's name on top, four entries, page
  // arrows; the entry opens beside the watch, where the bookmarks switch sections.
  dictionary() {
    const secs = sections();
    const sec = secs.find((x) => x.id === ui.sec);
    const all = bookList();
    const pages = Math.max(1, Math.ceil(all.length / BOOK_PER_PAGE));
    const open = bookEntry();
    const shown = all.slice(ui.dpage * BOOK_PER_PAGE, ui.dpage * BOOK_PER_PAGE + BOOK_PER_PAGE);
    return `
      <div class="wa">
        ${header(`<h3 class="wa__h wa__h--book">${h(sec.name)}</h3>`)}
        <div class="wa__body">
          <div class="wa__list">
            ${shown.map((e) => `<button data-entry="${h(e.id)}" class="${e.id === open?.id ? 'is-on' : ''}">${icon(e.icon ?? 'book-a')}<b>${h(e.name)}</b>${icon('chevron-right')}</button>`).join('')}
          </div>
          ${pages > 1 ? `<div class="wa__pager"><button data-dpage="-1" ${ui.dpage === 0 ? 'disabled' : ''} aria-label="Previous page">${icon('chevron-left')}</button><span>${ui.dpage + 1} / ${pages}</span><button data-dpage="1" ${ui.dpage >= pages - 1 ? 'disabled' : ''} aria-label="Next page">${icon('chevron-right')}</button></div>` : ''}
        </div>
      </div>`;
  },

  // A ring of six app icons, with Close in the middle.
  home: () => `
    <div class="wa wa--home">
      ${APPS().map((a, i) => {
        const ang = (-90 + i * 60) * (Math.PI / 180);
        return `<button class="wa__app" data-app="${a.id}" style="--x:${(90 * Math.cos(ang)).toFixed(1)};--y:${(90 * Math.sin(ang)).toFixed(1)}">
          <span>${icon(a.icon)}${a.badge ? `<i>${a.badge}</i>` : ''}</span><small>${a.name}</small></button>`;
      }).join('')}
      <button class="wa__close" data-apps-close data-sound="close">${icon('close')}<small>Close</small></button>
    </div>`,

  // The list (it scrolls, and the search box narrows it), or one skill.
  skills() {
    const all = skills();
    const shown = all.filter((s) => matches(s.name) || tagsOf(s).some((t) => matches(t)));
    return `
      <div class="wa">
        ${header(`<h3 class="wa__h">Skills <i>${all.length}</i></h3>`, { search: true, placeholder: 'Find a skill' })}
        <div class="wa__body">
          <div class="wa__list ${shown.length > 4 ? 'is-long' : ''}">
            ${shown.map((s) => `<button data-skill="${s.id}" class="${state.unread.includes(s.id) ? 'is-unread' : ''} ${s.id === ui.skill ? 'is-on' : ''}">${icon(s.icon)}<b>${h(s.name)}</b>${state.unread.includes(s.id) ? '<em>new</em>' : ''}${icon('chevron-right')}</button>`).join('')}
            ${shown.length ? '' : '<p class="wa__none">No skill matches.</p>'}
          </div>
        </div>
      </div>`;
  },

  // Money on top, the endless grid in a round window, the picked item underneath.
  inventory() {
    const list = stacks();
    const picked = list[Math.min(ui.item, list.length - 1)] ?? null;
    const found = ui.find ? list.filter((s) => matches(s.item.name)).length : null;
    return `
      <div class="wa wa--inv">
        ${header(`<div class="inv__money" aria-label="Money">${icon('money')}<b>${moneyText(state.stats.money)}</b></div>`, { search: true, placeholder: 'Find an item' })}
        <div class="inv__view" title="Drag to look around">${boardHtml()}</div>
        <p class="inv__about">${found === 0
          ? 'Nothing you carry matches.'
          : picked
            ? aboutHtml(picked)
            : 'Nothing yet. Items come from the shops in the city once your career starts.'}</p>
      </div>`;
  },

  settings: () => `
    <div class="wa">
      ${header('<h3 class="wa__h">Settings</h3>')}
      <div class="wa__body set">
        <div class="set__row"><b>Sound</b>
          <span class="seg"><button class="${isMuted() ? '' : 'is-on'}" data-mute="0">On</button><button class="${isMuted() ? 'is-on' : ''}" data-mute="1">Off</button></span></div>
        ${SETTINGS.map((s) => `
          <div class="set__row"><b>${s.label}</b>
            <span class="seg">${s.options.map((o) => `<button class="${getSetting(s.key) === o.value ? 'is-on' : ''}" data-set="${s.key}" data-val="${o.value}">${o.label}</button>`).join('')}</span></div>`).join('')}
      </div>
    </div>`,

  quit: () => `
    <div class="wa">
      ${header('<h3 class="wa__h">Quit Game</h3>')}
      <div class="wa__body quit">
        <b>End this run?</b>
        <p>You go back to the title screen. Nothing is saved.</p>
        <div class="quit__btns"><button class="btn" data-app="home" data-sound="back">Keep playing</button><button class="btn btn--danger" data-quit>Quit</button></div>
      </div>
    </div>`,
};

// ---------------------------------------------------------------- clicks and typing

// An item has been looked at: it is no longer new (its green ring and its count go).
function seeItem(i, slot) {
  const s = stacks()[i];
  if (!s || !state.unreadItems.includes(s.item.id)) return;
  state.unreadItems = state.unreadItems.filter((id) => id !== s.item.id);
  slot?.classList.remove('is-new');
}

// Pointing at an item in the inventory shows what it is (not while dragging).
function onPoint(e) {
  const slot = e.target.closest('[data-item]');
  if (drag || !slot || ui.app !== 'inventory') return;
  seeItem(Number(slot.dataset.item), slot);
  if (Number(slot.dataset.item) === ui.item) return;
  ui.item = Number(slot.dataset.item);
  const about = layer.querySelector('.inv__about');
  const s = stacks()[ui.item];
  layer.querySelectorAll('.inv__slot.is-on').forEach((x) => x.classList.remove('is-on'));
  slot.classList.add('is-on');
  if (about && s) about.innerHTML = aboutHtml(s);
  syncSide();
}

function onInput(e) {
  if (!e.target.matches('[data-find]')) return;
  ui.find = e.target.value;
  // In the inventory, jump to the first item that matches.
  if (ui.app === 'inventory' && ui.find.trim()) {
    const i = stacks().findIndex((s) => matches(s.item.name));
    if (i >= 0) {
      ui.item = i;
      centreOn(i);
    }
  }
  draw(true);
}

function onClick(e) {
  const t = e.target;
  if (t.closest('[data-apps-close]')) return closeApps();
  if (t.closest('[data-find]')) return; // clicking into the search box
  if (t.closest('[data-search]')) {
    ui.find = ui.find === null ? '' : null;
    ui.justOpened = ui.find !== null;
    return draw();
  }
  const useIt = t.closest('[data-use-item]');
  if (useIt) {
    usePrepItem(state, useIt.dataset.useItem);
    document.dispatchEvent(new CustomEvent('prep:changed')); // the city redraws its bag and numbers
    ui.item = 0;
    return draw();
  }
  const item = t.closest('[data-item]');
  if (item) {
    ui.item = Number(item.dataset.item);
    seeItem(ui.item, item);
    return draw();
  }
  const sk = t.closest('[data-skill]');
  if (sk) {
    ui.skill = sk.dataset.skill || null;
    if (ui.skill) markRead(state, ui.skill); // opened: no longer new
    return draw();
  }
  // The Rulebook (Version 1.7): sections, pages and entries.
  const dpage = t.closest('[data-dpage]');
  if (dpage && !dpage.disabled) {
    ui.dpage += Number(dpage.dataset.dpage);
    ui.entry = null;
    return draw();
  }
  const ent = t.closest('[data-entry]');
  if (ent) {
    ui.entry = ent.dataset.entry;
    return draw();
  }
  const mute = t.closest('[data-mute]');
  if (mute) { setMuted(mute.dataset.mute === '1'); return draw(); }
  const set = t.closest('[data-set]');
  if (set) {
    const def = SETTINGS.find((s) => s.key === set.dataset.set);
    setSetting(def.key, def.options.find((o) => String(o.value) === set.dataset.val).value);
    return draw();
  }
  if (t.closest('[data-quit]')) {
    closeApps();
    resetState();
    return showScreen('title');
  }
  const app = t.closest('[data-app]')?.dataset.app;
  if (!app) return;
  if (app === 'mute') { setMuted(!isMuted()); return draw(); }
  ui.app = app;
  ui.skill = null;
  ui.entry = null;
  ui.dpage = 0;
  ui.scroll = 0;
  ui.find = null;
  ui.pan = { x: 0, y: 0 };
  draw();
}
