/*
  Character creator (PLAN.md section 5, Stage 2). Chosen in the Creator Lab:
  version 5, "Big choices".

  Six screens, one question each: name, portrait, interest, finances, personality, ready.
  The portrait page (Stage 9) is in src/screens/creatorAvatar.js.
  Clicking a card picks it and moves straight to the next screen. Back (top left)
  and the dots (bottom) go back. Uses the rounder Fredoka font, like the fight screen.

  How it works:
    - `d` (the draft) holds the choices so far; nothing starts picked.
    - Every click changes `d` or `step`, then draw() redraws the screen and the stat watch.
    - The numbers come from src/ui/creatorModel.js, which uses the same createState()
      as the real start, so what you see is what you get.
    - "Start college" calls startRun() (newRun underneath) and opens the college screen.
*/

import { showScreen } from '../ui/router.js';
import { renderWatch, dockWatch } from '../ui/watch.js';
import { youCard } from '../ui/youPanel.js';
import { avatarPage, paintAvatar, avatarClick, avatarColourDrag, newAvatarUi } from './creatorAvatar.js';
import { onPortraitsReady, portraitsReady } from '../ui/portrait.js';
import { icon } from '../ui/icons.js';
import { formatEffect, signed, signedMoney, moneyText, escapeHtml } from '../ui/format.js';
import { data, byId } from '../data/index.js';
import { DEFAULT_CHOICES } from '../state.js';
import {
  NAME_MAX, newDraft, cleanName, interestOf, financeOf, typeOf, missing, startRun,
  previewStats, statRows, yearRows, jobNote, ladderSlots, typeRows,
} from '../ui/creatorModel.js';

const SCREENS = ['name', 'avatar', 'interest', 'finance', 'type', 'ready'];

// The "you" card in the bottom-left corner: who you are so far, with the watch in it.
function draftCard(d) {
  const t = typeOf(d);
  const named = d.name.trim().length > 0;
  return youCard({
    name: named ? cleanName(d.name) : 'Your name',
    lines: [
      t ? `<i>${t.code}</i> ${t.title}` : '<span class="faint">Personality ?</span>',
      `${interestOf(d)?.name ?? '<span class="faint">Interest ?</span>'} · ${financeOf(d)?.name ?? '<span class="faint">Finances ?</span>'}`,
    ],
    note: 'Point at your watch for your starting stats.',
    frame: d.avatar.frame,
    extraClass: 'cr__you',
  });
}

export const creatorScreen = {
  bg: 'title',
  watch: true,

  render(root) {
    const d = newDraft();
    let step = 0;
    let hover = null; // personality type the mouse is pointing at
    let peek = null; // personality type whose pop-up is open
    const av = newAvatarUi(); // what the portrait page remembers (its open tab and layer)

    // A screen can be opened once every choice before it is made.
    const canOpen = (i) => {
      const page = SCREENS[i];
      if (page === 'finance') return Boolean(d.interest);
      if (page === 'type') return Boolean(d.interest && d.finance);
      if (page === 'ready') return !missing(d).length;
      return true; // name, portrait and interest are always open
    };

    function draw() {
      // Redrawing replaces the name box; keep typing in it if it had focus.
      const active = document.activeElement;
      const caret = active?.matches?.('[data-name]') ? active.selectionStart : null;

      root.innerHTML = `
        <div class="cr">
          <div class="cr__top">
            <button class="btn btn--ghost btn--sm" data-go="${step - 1}" data-sound="back">← ${step === 0 ? 'Title' : 'Back'}</button>
            <span class="cr__title">New Run</span>
            <span class="cr__count">${step + 1} / ${SCREENS.length}</span>
          </div>
          <div class="cr__stage ${SCREENS[step] === 'avatar' ? 'cr__stage--avatar' : ''}">${SCREENS[step] === 'avatar' ? avatarPage(d, av) : PAGES[SCREENS[step]](d, hover)}</div>
          <div class="cr__dots">
            ${SCREENS.map((_, i) => `<button class="cr__dot ${i === step ? 'is-current' : ''}" data-go="${i}"
                ${canOpen(i) ? '' : 'disabled'} aria-label="Screen ${i + 1}"></button>`).join('')}
          </div>
          ${SCREENS[step] === 'ready' ? '' : draftCard(d)}
          ${peek ? typePopup(peek) : ''}
        </div>`;

      renderWatch(previewStats(d), { name: cleanName(d.name), avatar: d.avatar }, { quiet: true });
      // The watch's home: the "you" card in the corner, which fills in as you choose.
      // On the last page it sits where the portrait is, and stays still there,
      // because that page lists your starting stats already.
      const ready = SCREENS[step] === 'ready';
      dockWatch(root.querySelector('[data-watch-slot]'), { expand: !ready });
      if (SCREENS[step] === 'avatar') paintAvatar(root, d, av);

      const input = root.querySelector('[data-name]');
      if (input && (caret !== null || step === 0)) {
        input.focus();
        const at = caret ?? input.value.length;
        input.setSelectionRange(at, at);
      }
    }

    root.addEventListener('click', (e) => {
      const el = e.target.closest('button');
      if (!el || el.disabled) return;

      // The portrait page has its own buttons (src/screens/creatorAvatar.js).
      if (SCREENS[step] === 'avatar' && avatarClick(el, d, av)) return draw();

      if (el.dataset.peek) {
        // A personality type: open its pop-up first. "Choose" inside it picks.
        peek = el.dataset.peek;
        hover = null;
      } else if (el.dataset.closePeek !== undefined) {
        peek = null;
      } else if (el.dataset.pick) {
        // Pick it and move straight on to the next screen.
        d[el.dataset.pick] = el.dataset.value;
        step = SCREENS.indexOf(el.dataset.pick) + 1;
        hover = null;
        peek = null;
      } else if (el.dataset.go !== undefined) {
        const to = Number(el.dataset.go);
        if (to < 0) return showScreen('title');
        step = to;
        hover = null;
        peek = null;
      } else if (el.dataset.action === 'start') {
        if (startRun(d)) showScreen('college');
        return;
      } else {
        return;
      }
      draw();
      if (peek) root.querySelector('[data-pick="type"]')?.focus();
    });

    // Clicking the dark area around the pop-up closes it.
    root.addEventListener('click', (e) => {
      if (peek && e.target.matches('[data-peek-shade]')) {
        peek = null;
        draw();
      }

    });

    // Pointing at a personality type shows its details.
    root.addEventListener('mouseover', (e) => {
      if (SCREENS[step] !== 'type' || peek) return;
      const tile = e.target.closest('[data-hover-type]');
      const inGrid = e.target.closest('[data-type-grid]');
      const next = tile ? tile.dataset.hoverType : inGrid ? hover : null;
      if (next !== hover) {
        hover = next;
        draw();
      }
    });

    root.addEventListener('input', (e) => {
      // Dragging inside the "any colour" box: repaint only, or the box would close.
      if (avatarColourDrag(e, d, av)) return paintAvatar(root, d, av);
      if (!e.target.matches('[data-name]')) return;
      d.name = e.target.value;
      draw();
    });

    // The "any colour" box closed: now redraw everything (the watch, the swatches).
    root.addEventListener('change', (e) => {
      if (e.target.matches('[data-av-any]')) draw();
    });

    // Enter in the name box = Continue.
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches('[data-name]')) {
        step = 1;
        draw();
      }
      // Escape closes the personality pop-up.
      if (e.key === 'Escape' && peek) {
        const code = peek;
        peek = null;
        draw();
        root.querySelector(`[data-peek="${code}"]`)?.focus();
      }
    });

    draw();
    // If the portrait parts arrive after the first draw, draw again with them.
    if (!portraitsReady()) onPortraitsReady(() => root.isConnected && draw());
  },
};

/* ---------- The screens (the portrait page is in creatorAvatar.js) ---------- */

const PAGES = {
  name: (d) => `
    <h2 class="cr__q">First things first. What's your name?</h2>
    <input class="cr__name" data-name type="text" maxlength="${NAME_MAX}" placeholder="${DEFAULT_CHOICES.name}"
           value="${escapeHtml(d.name)}" autocomplete="off" spellcheck="false" />
    <button class="btn btn--primary btn--lg cr__go" data-go="1">Continue</button>
    <p class="cr__hint">Leave it blank to be "${DEFAULT_CHOICES.name}".</p>`,

  interest: (d) => `
    <h2 class="cr__q">What do you want to build?</h2>
    <div class="cr__cards cr__cards--2">
      ${data.interests.map((it) => `
        <button class="cr__card ${d.interest === it.id ? 'is-selected' : ''}" data-pick="interest" data-value="${it.id}">
          <span class="cr__icon">${icon(it.id, 'icon--xl')}</span>
          <span class="cr__big">${it.name}</span>
          <span class="cr__desc">${it.description}</span>
          <span class="cr__meta">Start with <b>${formatEffect(it.startBonus)}</b></span>
          <span class="cr__meta">Final boss <b class="text-boss">${byId(data.bosses, it.finalBoss).name}</b></span>
        </button>`).join('')}
    </div>`,

  finance: (d) => `
    <h2 class="cr__q">How are you paying for college?</h2>
    <div class="cr__cards cr__cards--5">
      ${data.financeTiers.map((f) => `
        <button class="cr__card cr__card--tight ${d.finance === f.id ? 'is-selected' : ''}" data-pick="finance" data-value="${f.id}">
          <span class="cr__icon">${icon(f.id, 'icon--xl')}</span>
          <span class="cr__big">${f.name}</span>
          <span class="cr__desc">${f.description}</span>
          <span class="cr__nums">
            <span><b>${moneyText(f.startMoney)}</b>money now</span>
            <span><b>${signedMoney(f.moneyPerYear)}</b>a year</span>
            <span><b>${f.freeTime}</b>free time</span>
          </span>
          <span class="cr__job">${jobNote(f) || 'No job needed.'}</span>
        </button>`).join('')}
    </div>
    <p class="cr__hint">Free time is what you spend on classes, projects, clubs and rest each college year.</p>`,

  type: (d, hover) => `
    <h2 class="cr__q">Which one sounds most like you?</h2>
    <div class="cr__types" data-type-grid>
      ${typeRows().map(({ types }) => `
        ${types.map((t) => `
          <button class="cr__type ${d.type === t.code ? 'is-selected' : ''}" data-sound="open" data-peek="${t.code}" data-hover-type="${t.code}">
            <b>${t.title}</b><span>${t.code}</span>
          </button>`).join('')}`).join('')}
    </div>
    <div class="cr__detail">${typeDetail(d, hover)}</div>`,

  ready: (d) => {
    const t = typeOf(d);
    return `
      <div class="cr__who">
        <div class="cr__slot" data-watch-slot data-tip="Your watch: point at it for your starting stats"></div>
        <div class="col cr__who-text">
          <span class="cr__big">${escapeHtml(cleanName(d.name))}</span>
          <span class="cr__desc">${t ? `${t.title} (${t.code})` : ''} · ${interestOf(d)?.name ?? ''} · ${financeOf(d)?.name ?? ''}</span>
        </div>
      </div>
      <div class="cr__ready-cols">
        <div><h4 class="cr__sub">starting stats</h4>${statList(d)}</div>
        <div>
          <h4 class="cr__sub">each college year</h4>${yearList(d)}
          <h4 class="cr__sub">personality bonuses</h4>
          ${t ? `<ul class="cr__bonuses">${t.bonuses.map((b) => `<li>${b.text}</li>`).join('')}</ul>` : ''}
        </div>
      </div>
      <div class="cr__ladder">
        <h4 class="cr__sub">the five bosses after college</h4>
        ${bossStrip(d)}
      </div>
      <div class="cr__start">
        <button class="btn btn--primary btn--lg" data-action="start" ${missing(d).length ? 'disabled' : ''}>Start college</button>
        ${missing(d).length ? `<span class="cr__hint">Still to pick: ${missing(d).join(', ')}.</span>` : ''}
      </div>`;
  },
};

/* ---------- Small pieces ---------- */

function typeDetail(d, hover) {
  const t = data.personalityTypes.find((x) => x.code === (hover || d.type));
  if (!t) return '<span class="cr__hint">Point at one to read about it. Click to meet them.</span>';
  return `<b>${t.title}</b> <span class="cr__hint">${t.description}</span>
    <span class="cr__bonus-row">${t.bonuses.map((b) => `<span>${b.text}</span>`).join('')}</span>`;
}

// The pop-up for one personality type: its character, what the type is like,
// and the bonuses it gives. "Choose" picks it; "Keep looking" (or Escape, or a
// click outside) closes it.
function typePopup(code) {
  const t = data.personalityTypes.find((x) => x.code === code);
  const group = byId(data.personalityGroups, t.group);
  return `
    <div class="cr__shade" data-peek-shade>
      <div class="cr__pop cr__pop--${t.group}" role="dialog" aria-modal="true" aria-label="${t.title}">
        <div class="cr__pop-art"><img src="/assets/types/${t.code}.webp" alt="${t.title} character" width="440" height="440" /></div>
        <div class="cr__pop-text">
          <span class="cr__pop-group">${group.name} · ${t.code}</span>
          <h3 class="cr__pop-title">${t.title}</h3>
          <p class="cr__pop-tag">${t.description}</p>
          <p class="cr__pop-about">${t.about}</p>
          <h4 class="cr__sub">what you get</h4>
          <ul class="cr__pop-bonuses">${t.bonuses.map((b) => `<li>${icon('check')}<span>${b.text}</span></li>`).join('')}</ul>
          <div class="cr__pop-buttons">
            <button class="btn btn--primary btn--lg" data-pick="type" data-value="${t.code}">Choose ${t.title}</button>
            <button class="btn btn--ghost" data-close-peek data-sound="back">Keep looking</button>
          </div>
        </div>
      </div>
    </div>`;
}

// Rows of icon, label, number, and where the number comes from.
function rows(list) {
  return `
    <ul class="cr__stats">
      ${list.map((r) => `
        <li>
          <span class="cr__stats-icon">${icon(r.key)}</span>
          <span>${r.label}</span>
          <span class="cr__stats-value ${r.fromChoice ? 'text-accent' : ''}">${r.value}</span>
          <span class="cr__stats-why">${r.why}</span>
        </li>`).join('')}
    </ul>`;
}

const statList = (d) => rows(statRows(d));
const yearList = (d) => rows(yearRows(d));

// The five bosses as a row of boxes. Boss 5 depends on the interest.
function bossStrip(d) {
  return `
    <ol class="cr__bosses">
      ${ladderSlots(d).map((slot, i) => `
        <li class="${i === 4 ? 'is-final' : ''}"><span class="cr__boss-num">${i + 1}</span>
          ${Array.isArray(slot) ? slot.map((id) => byId(data.bosses, id).name).join(' or ') : byId(data.bosses, slot).name}</li>`).join('')}
    </ol>`;
}
