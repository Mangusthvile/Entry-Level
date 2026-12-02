/*
  Messages beside the watch (Version 1.7, after review; the user's idea from a
  messaging-app picture). For anything bigger than a one-line notice, the
  conversation opens in a panel beside the watch, and the watch keeps only
  your choices:
    - an event with two or more replies (college, the city, an activity's
      message from the keeper): who it is from and the event's name on top,
      what they say as text messages, then your reply, the result and the fact;
    - the Skills and Inventory apps: the skill or item you pick opens beside
      the watch.

  Three numbered versions to compare (the Showcase on the title screen, or the
  "Messages 1 2 3" switch over an event):
    1 Thread   a chat to the right of the watch: bubbles, yours on the right (Inter)
    2 Cards    stacked message cards to the left, coloured by the kind of event (Fredoka)
    3 Script   two panels around the watch: who it is on the left, a transcript
               on the right (JetBrains Mono)

  Use (src/ui/watch.js and src/ui/watchApps.js call these):
    sideOn()                  is a side version active (always, until one is picked)
    openSide(convo)           show the panel; convo = { who, title, kind, tags, portrait, lines }
    sideAfter(after)          add your reply and what happened: { you, rollText, fxHtml, skipHtml, fact }
    showSideCard(html, kind)  the Skills or Inventory panel (kind: 'skill' | 'item')
    closeSide()
  Styles: src/styles/side.css.
*/

import { icon } from './icons.js';
import { escapeHtml } from './format.js';
import { avatarHtml } from './portrait.js';
import { state } from '../state.js';

const h = escapeHtml;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const SIDE_LAYOUTS = { 1: 'Thread', 2: 'Cards', 3: 'Script' };
let style = 1;
export const sideStyle = () => style;
export function setSideStyle(n) {
  style = n;
  document.body.classList.remove('side-v1', 'side-v2', 'side-v3');
  if (document.body.classList.contains('has-side')) document.body.classList.add(`side-v${n}`);
}
export const sideOn = () => true;

const KIND_NAMES = { emergency: 'Emergency', consequence: 'Because of you', opportunity: 'Opportunity', activity: 'Right now', random: 'Message', recurring: 'Every round', place: 'At the counter' };

let box = null; // the panel(s)
let picker = null;
let convo = null; // what is showing, so the switch can redraw it
let after = null;
let card = null;
let typing = 0; // a newer conversation cancels the typing of an older one

function ensure() {
  if (box) return box;
  box = document.createElement('div');
  box.className = 'side';
  box.hidden = true;
  document.body.append(box);
  return box;
}

// "Why didn't you join us? We all missed you." -> two messages.
export function splitLines(text) {
  // A message that is one quote ("You did well. What next?") is said as it is: drop the quotes.
  let s = String(text).trim();
  if (/^"[^"]*"$/.test(s)) s = s.slice(1, -1);
  // Split after . ! or ? (and a closing quote) where the next sentence starts.
  return s.split(/(?<=[.!?]["”']?)\s+(?=["“A-Z0-9])/).map((x) => x.trim()).filter(Boolean);
}

const avatarOf = (c) => (c.portrait ? avatarHtml(c.portrait, 'sd-av sd-av--img') : `<span class="sd-av">${icon(c.icon ?? 'user')}</span>`);
const youAvatar = () => avatarHtml(state.character.avatar, 'sd-av sd-av--img');
const kindName = (c) => KIND_NAMES[c.kind] ?? 'Message';

// ---------------------------------------------------------------- the three versions

function thread(c, a, shown) {
  const msgs = c.lines.slice(0, shown).map((l) => `<div class="s1-msg"><p>${h(l)}</p></div>`).join('');
  const more = shown < c.lines.length ? '<div class="s1-msg s1-msg--typing"><p><i></i><i></i><i></i></p></div>' : '';
  return `
    <section class="s1">
      <header class="s1__head">${avatarOf(c)}<div><b>${h(c.who)}</b><small>${h(c.title)}</small></div><span class="s1__kind">${h(kindName(c))}</span></header>
      <div class="s1__thread">
        <span class="s1__time">now</span>
        ${msgs}${more}
        ${a ? `<div class="s1-msg s1-msg--you"><p>${h(a.you)}</p></div>
          ${a.rollText ? `<div class="s1__note">${icon('dices')} ${h(a.rollText)}</div>` : ''}
          <div class="s1__fx">${a.fxHtml || '<span class="wfx">Nothing changes.</span>'}</div>${a.skipHtml ?? ''}
          ${a.fact ? `<div class="s1__fact"><b>${icon('info')} Did you know?</b><p>${a.fact.text}</p><small>${h(a.fact.source)}</small></div>` : ''}` : ''}
      </div>
      <footer class="s1__foot">${icon('chevron-left')} ${a ? 'Back on your watch' : 'Reply on your watch'}</footer>
    </section>`;
}

function cards(c, a, shown) {
  const msgs = c.lines.slice(0, shown).map((l, i) => `
    <article class="s2-card"><header>${i === 0 ? 'New message' : 'And then'}</header>
      <div class="s2-card__row">${avatarOf(c)}<div><b>${h(c.who)}</b><p>${h(l)}</p></div></div></article>`).join('');
  return `
    <section class="s2 s2--${h(c.kind ?? 'random')}">
      <header class="s2__head"><h2>${h(c.title)}</h2><span>${h(kindName(c))}</span></header>
      <div class="s2__stack">
        ${msgs}
        ${shown < c.lines.length ? '<article class="s2-card s2-card--typing"><header>typing…</header></article>' : ''}
        ${a ? `<article class="s2-card s2-card--you"><header>You</header><div class="s2-card__row">${youAvatar()}<div><b>${h(state.character.name)}</b><p>${h(a.you)}</p></div></div></article>
          <article class="s2-card s2-card--result"><header>${a.rollText ? h(a.rollText) : 'What happened'}</header><div class="s2-card__fx">${a.fxHtml || '<span class="wfx">Nothing changes.</span>'}${a.skipHtml ?? ''}</div></article>
          ${a.fact ? `<article class="s2-card s2-card--fact"><header>${icon('info')} Did you know?</header><p>${a.fact.text}</p><small>${h(a.fact.source)}</small></article>` : ''}` : ''}
      </div>
      <footer class="s2__foot">${a ? 'Back on your watch' : 'Reply on your watch'} ${icon('chevron-right')}</footer>
    </section>`;
}

function script(c, a, shown) {
  const name = c.who.split(',')[0].toUpperCase();
  const lines = c.lines.slice(0, shown).map((l) => `<p><b>${h(name)}</b><span>${h(l)}</span></p>`).join('');
  return `
    <section class="s3 s3--who">
      ${c.portrait ? avatarHtml(c.portrait, 's3__big') : `<span class="s3__big s3__big--icon">${icon(c.icon ?? 'user')}</span>`}
      <b class="s3__name">${h(c.who)}</b>
      <span class="s3__kind">${h(kindName(c))}</span>
      <h2 class="s3__title">${h(c.title)}</h2>
      ${c.tags?.length ? `<small class="s3__tags">About: ${c.tags.map(h).join(', ')}</small>` : ''}
    </section>
    <section class="s3 s3--script">
      <header>Transcript</header>
      <div class="s3__lines">
        ${lines}${shown < c.lines.length ? '<p class="s3__typing"><b>…</b></p>' : ''}
        ${a ? `<p class="s3__you"><b>YOU</b><span>${h(a.you)}</span></p>
          ${a.rollText ? `<p class="s3__stage">[${h(a.rollText)}]</p>` : ''}
          <div class="s3__fx">${a.fxHtml || '<span class="wfx">Nothing changes.</span>'}${a.skipHtml ?? ''}</div>
          ${a.fact ? `<div class="s3__fact"><b>// Did you know?</b><p>${a.fact.text}</p><small>${h(a.fact.source)}</small></div>` : '' }` : ''}
      </div>
      <footer>${a ? '◂ back on your watch' : '◂ reply on your watch'}</footer>
    </section>`;
}

const VERSIONS = { 1: thread, 2: cards, 3: script };

function draw(shown) {
  ensure();
  box.className = `side side--v${style}`;
  box.innerHTML = card ? cardHtml(card) : VERSIONS[style](convo, after, shown);
  const scroller = box.querySelector('.s1__thread, .s2__stack, .s3__lines');
  if (scroller) scroller.scrollTop = scroller.scrollHeight; // newest at the bottom (it never needs a scroll bar)
}

// ---------------------------------------------------------------- opening and closing

function showBox() {
  ensure();
  box.hidden = false;
  document.body.classList.add('has-side', `side-v${style}`);
  showPicker();
}

/*
  Open a conversation. Its lines arrive one by one, like text messages.
  Resolves when they have all arrived (the watch's replies wait for it).
*/
export async function openSide(c) {
  convo = { ...c, lines: c.lines?.length ? c.lines : splitLines(c.lead ?? '') };
  after = null;
  card = null;
  const me = ++typing;
  showBox();
  // Each line: a moment of "typing", then the message.
  for (let shown = 1; shown <= convo.lines.length; shown++) {
    draw(shown - 1);
    await wait(shown === 1 ? 250 : 420);
    if (me !== typing) return;
    draw(shown);
  }
}

export function sideAfter(a) {
  after = a;
  typing++;
  if (convo) draw(convo.lines.length);
}

// The Skills or Inventory panel: a ready-made card ({ kind, title, sub, iconName, art, body }).
export function showSideCard(c) {
  card = c;
  convo = null;
  typing++;
  showBox();
  draw(0);
}

function cardHtml(c) {
  const pic = c.art ?? `<span class="sd-card__ico">${icon(c.iconName ?? 'sparkles')}</span>`;
  return `
    <section class="sd-card sd-card--${style} sd-card--${c.kind}">
      <header>${pic}<div><small>${h(c.sub)}</small><b>${h(c.title)}</b></div></header>
      <div class="sd-card__body">${c.body}</div>
      <footer>${style === 2 ? `On your watch ${icon('chevron-right')}` : `${icon('chevron-left')} On your watch`}</footer>
    </section>`;
}

export function closeSide() {
  typing++;
  convo = null;
  after = null;
  card = null;
  if (box) {
    box.hidden = true;
    box.innerHTML = '';
  }
  picker?.remove();
  picker = null;
  document.body.classList.remove('has-side', 'side-v1', 'side-v2', 'side-v3');
}

// "Messages 1 2 3" at the top of the screen while a panel is open (until the user picks one).
function showPicker() {
  if (!picker) {
    picker = document.createElement('div');
    picker.className = 'wev-pick';
    picker.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sv]');
      if (!b) return;
      setSideStyle(Number(b.dataset.sv));
      drawPicker();
      if (convo || card) draw(convo ? convo.lines.length : 0);
    });
    document.body.append(picker);
  }
  drawPicker();
}
function drawPicker() {
  picker.innerHTML = `<span>Messages</span>${Object.entries(SIDE_LAYOUTS)
    .map(([n, name]) => `<button data-sv="${n}" class="${Number(n) === style ? 'is-on' : ''}" data-tip="${name}">${n}</button>`)
    .join('')}<em>${SIDE_LAYOUTS[style]}</em>`;
}
