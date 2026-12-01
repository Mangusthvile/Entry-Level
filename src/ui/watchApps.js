/*
  The watch's apps (Version 1.2; design document, Idea 1). Clicking the watch
  opens them; pointing at it still shows your stats.

    Skills      the skills you HAVE: icon, name, what it is, tags, and a few
                plain points. No numbers and no "how to earn it": that is the
                Dictionary's job. The list scrolls (there will be many skills).
    Inventory   your Money on top, then the items you carry in round slots
    Dictionary  opens the Game Dictionary over the game (src/ui/dictionaryView.js)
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
  Every app has a Back button at its top, inside the watch. Every size is in
  watch pixels (--u).

  The green number on the Skills icon (and on the small watch in its corner)
  counts skills you haven't opened yet. Opening a skill marks it read.
  Styles: src/styles/apps.css.
*/

import { state, resetState } from '../state.js';
import { data, byId } from '../data/index.js';
import { heldSkills, markRead } from '../engine/skills.js';
import { icon } from './icons.js';
import { escapeHtml, moneyText } from './format.js';
import { isMuted, setMuted } from './sound.js';
import { SETTINGS, getSetting, setSetting } from './settings.js';
import { setWatchClick, enterWatchApps, leaveWatchApps, refreshWatchBadge } from './watch.js';
import { setNoteClick, dismissNotes } from './skillNotes.js';
import { openDictionary } from './dictionaryView.js';
import { tagsOf } from './dictionaryModel.js';
import { showScreen, currentScreen } from './router.js';

const h = escapeHtml;

let ui = null; // { app, skill, item, scroll } while open
let layer = null; // the watch's round screen: the apps are drawn into it

// Only on the screens of a run in progress (not the creator, which shows the watch too).
const canOpen = () => ['college', 'graduation', 'prep', 'fight'].includes(currentScreen());

export function initWatchApps() {
  setWatchClick(() => openApps());
  setNoteClick((skillId) => openApps({ app: 'skills', skill: skillId }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui && !document.querySelector('.dict-layer')) closeApps();
  });
}

export function openApps({ app = 'home', skill = null } = {}) {
  if (!canOpen()) return;
  if (ui) closeApps();
  dismissNotes(); // you are looking at the watch now: the "new skill" note has done its job
  ui = { app, skill, item: 0, scroll: 0 };
  if (skill) markRead(state, skill);
  layer = enterWatchApps();
  layer.addEventListener('click', onClick);
  layer.addEventListener('pointerover', onPoint);
  // A click on the darkened game behind the watch closes the apps.
  document.querySelector('.watch-backdrop').addEventListener('click', closeApps);
  draw();
}

function closeApps() {
  if (!ui) return;
  layer.removeEventListener('click', onClick);
  layer.removeEventListener('pointerover', onPoint);
  document.querySelector('.watch-backdrop').removeEventListener('click', closeApps);
  leaveWatchApps();
  refreshWatchBadge();
  ui = null;
  layer = null;
}

// ---------------------------------------------------------------- what the apps hold

const APPS = () => [
  { id: 'skills', name: 'Skills', icon: 'sparkles', badge: state.unread.length || '' }, // unread only
  { id: 'inventory', name: 'Inventory', icon: 'backpack', badge: state.career.items.length || '' },
  { id: 'dictionary', name: 'Dictionary', icon: 'book-a' },
  { id: 'settings', name: 'Settings', icon: 'settings' },
  { id: 'mute', name: isMuted() ? 'Unmute' : 'Mute', icon: isMuted() ? 'volume-x' : 'volume-2' },
  { id: 'quit', name: 'Quit Game', icon: 'log-out' },
];

const skills = () => heldSkills(state).reverse(); // newest first

// The items you carry, the same ones stacked: [{ item, count }]
function stacks() {
  const out = [];
  for (const id of state.career.items) {
    const found = out.find((s) => s.item.id === id);
    if (found) found.count += 1;
    else out.push({ item: byId(data.items, id), count: 1 });
  }
  return out;
}

// ---------------------------------------------------------------- drawing

function draw() {
  const list = layer.querySelector('.wa__list');
  if (list) ui.scroll = list.scrollTop; // remember where the skills list was scrolled to
  layer.innerHTML = VIEWS[ui.app]();
  const again = layer.querySelector('.wa__list');
  if (again) again.scrollTop = ui.scroll;
}

// The Back button at the top of every app, inside the watch.
const back = (label = 'Apps', attr = 'data-app="home"') =>
  `<button class="wa__back" ${attr} data-sound="back">${icon('chevron-left')} ${label}</button>`;

const VIEWS = {
  // A ring of six app icons.
  home: () => `
    <div class="wa wa--home">
      ${APPS().map((a, i) => {
        const ang = (-90 + i * 60) * (Math.PI / 180);
        return `<button class="wa__app" data-app="${a.id}" style="--x:${(98 * Math.cos(ang)).toFixed(1)};--y:${(98 * Math.sin(ang)).toFixed(1)}">
          <span>${icon(a.icon)}${a.badge ? `<i>${a.badge}</i>` : ''}</span><small>${a.name}</small></button>`;
      }).join('')}
      <button class="wa__close" data-apps-close data-sound="close">${icon('close')}<small>Close</small></button>
    </div>`,

  // The list (it scrolls), or one skill.
  skills() {
    const all = skills();
    const k = all.find((x) => x.id === ui.skill);
    if (k) {
      return `
        <div class="wa">
          ${back('Skills', 'data-skill=""')}
          <div class="sk">
            <header class="sk__head"><span class="sk__ico">${icon(k.icon)}</span>
              <div><b>${h(k.name)}</b><small>${k.type === 'passive' ? 'Passive' : 'Conditional'} skill</small></div></header>
            <p class="sk__about">${h(k.description)}</p>
            <div class="sk__tags">${tagsOf(k).map((t) => `<span>${h(t)}</span>`).join('')}</div>
            <ul class="sk__points">${k.general.map((g) => `<li>${h(g)}</li>`).join('')}</ul>
          </div>
        </div>`;
    }
    return `
      <div class="wa">
        ${back()}
        <h3 class="wa__h">Skills <i>${all.length}</i></h3>
        <div class="wa__list ${all.length > 4 ? 'is-long' : ''}">
          ${all.map((s) => `<button data-skill="${s.id}" class="${state.unread.includes(s.id) ? 'is-unread' : ''}">${icon(s.icon)}<b>${h(s.name)}</b>${state.unread.includes(s.id) ? '<em>new</em>' : ''}${icon('chevron-right')}</button>`).join('')}
        </div>
        ${all.length > 4 ? '<small class="wa__more">scroll for more</small>' : ''}
      </div>`;
  },

  /*
    Money on top, then round slots as in the watch art's own inventory picture
    (HumblePixel): nine in the middle, and a ring of small empty ones around
    them. Point at (or click) an item to read it at the bottom.
  */
  inventory() {
    const list = stacks();
    const picked = list[Math.min(ui.item, list.length - 1)] ?? null;
    const slots = [];
    for (let i = 0; i < 9; i++) {
      const s = list[i];
      const x = ((i % 3) - 1) * 40;
      const y = (Math.floor(i / 3) - 1) * 40;
      slots.push(s
        ? `<button class="inv__slot ${s === picked ? 'is-on' : ''}" data-item="${i}" style="--x:${x};--y:${y}" aria-label="${h(s.item.name)}">${icon(s.item.icon)}${s.count > 1 ? `<i>x${s.count}</i>` : ''}</button>`
        : `<span class="inv__slot is-empty" style="--x:${x};--y:${y}"></span>`);
    }
    // The small empty slots around them (watch pixels from the middle of the board).
    const RING = [[-40, -74], [0, -81], [40, -74], [40, 74], [0, 81], [-40, 74], [-76, -40], [-85, 0], [-76, 40], [76, -40], [85, 0], [76, 40]];
    return `
      <div class="wa wa--inv">
        <span class="inv__back">${back()}</span>
        <div class="inv__money" aria-label="Money">${icon('money')}<b>${moneyText(state.stats.money)}</b></div>
        <div class="inv__board">
          ${RING.map(([x, y]) => `<span class="inv__dot" style="--x:${x};--y:${y}"></span>`).join('')}
          ${slots.join('')}
        </div>
        <p class="inv__about">${picked
          ? `<b>${h(picked.item.name)}${picked.count > 1 ? ` x${picked.count}` : ''}.</b> ${h(picked.item.text)}`
          : 'Nothing yet. Items come from the Corner Store once your career starts.'}</p>
      </div>`;
  },

  settings: () => `
    <div class="wa">
      ${back()}
      <h3 class="wa__h">Settings</h3>
      <div class="set">
        <div class="set__row"><b>Sound</b>
          <span class="seg"><button class="${isMuted() ? '' : 'is-on'}" data-mute="0">On</button><button class="${isMuted() ? 'is-on' : ''}" data-mute="1">Off</button></span></div>
        ${SETTINGS.map((s) => `
          <div class="set__row"><b>${s.label}</b>
            <span class="seg">${s.options.map((o) => `<button class="${getSetting(s.key) === o.value ? 'is-on' : ''}" data-set="${s.key}" data-val="${o.value}">${o.label}</button>`).join('')}</span></div>`).join('')}
      </div>
    </div>`,

  quit: () => `
    <div class="wa">
      <div class="quit">
        <b>End this run?</b>
        <p>You go back to the title screen. Nothing is saved.</p>
        <div class="quit__btns"><button class="btn" data-app="home" data-sound="back">Keep playing</button><button class="btn btn--danger" data-quit>Quit</button></div>
      </div>
    </div>`,
};

// ---------------------------------------------------------------- clicks

// Pointing at an item in the inventory shows what it is.
function onPoint(e) {
  const slot = e.target.closest('[data-item]');
  if (!slot || ui.app !== 'inventory' || Number(slot.dataset.item) === ui.item) return;
  ui.item = Number(slot.dataset.item);
  draw();
}

function onClick(e) {
  const t = e.target;
  if (t.closest('[data-apps-close]')) return closeApps();
  const item = t.closest('[data-item]');
  if (item) { ui.item = Number(item.dataset.item); return draw(); }
  const sk = t.closest('[data-skill]');
  if (sk) {
    ui.skill = sk.dataset.skill || null;
    if (ui.skill) markRead(state, ui.skill); // opened: no longer new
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
  if (app === 'dictionary') {
    // The Dictionary takes the whole screen; the apps come back when it closes.
    closeApps();
    return openDictionary({ start: { section: 'skills' }, onClose: () => openApps() });
  }
  ui.app = app;
  ui.skill = null;
  ui.scroll = 0;
  draw();
}
