/*
  Panels beside the watch (Version 1.7, after review).

  Three uses:
    1. CONVERSATIONS (rare events where a reply leads to more messages and another
       choice, data/events.js `next`). The messages open beside the watch as
       cards; the watch keeps only your replies, and at the end shows what
       happened and the fact. Ordinary events stay on the watch.
       Five card versions to compare ("Messages 1 to 5" over a conversation,
       and the Showcase on the title screen):
         1 Stack     gradient cards stacked, watch on the right (Fredoka)
         2 Deck      the newest message as one big card, older ones as tabs behind it (Inter)
         3 Timeline  cards on both sides of a line, theirs left, yours right (Inter, mono times)
         4 Notes     notes pinned to a board, slightly turned (Fredoka)
         5 Inbox     a mail thread: one row card per message, replies indented (Inter)
       Old cards fold to one line when the panel runs out of room, so the
       top is never cut off.
    2. SKILLS and INVENTORY: the skill or item you pick, on a card beside the
       watch (watch in the middle, the Thread colours; picked by the user).
    3. The RULEBOOK in a run (the watch's Dictionary app): one page of the book
       beside the watch; the index is on the watch.

  Use:
    openConversation(c)       c = { who, title, kind, portrait, icon, lead }; resolves when its lines have arrived
    conversationSay(text)     your reply joins the conversation
    conversationMore(lead)    their next messages (resolves when they have arrived)
    drawConversation(c, items)  all of it at once, no typing (for measuring)
    showSideCard(card)        Skills / Inventory: { kind, title, sub, iconName, art, body }
    showBookPage(page)        the Rulebook: { section, sections, title, sub, iconName, chips, blocks }
    closeSide()
  Styles: src/styles/side.css.
*/

import { icon } from './icons.js';
import { escapeHtml } from './format.js';
import { avatarHtml } from './portrait.js';
import { state } from '../state.js';

const h = escapeHtml;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const CONVO_LAYOUTS = { 1: 'Stack', 2: 'Deck', 3: 'Timeline', 4: 'Notes', 5: 'Inbox' };
let style = 1;
export const convoStyle = () => style;
export function setConvoStyle(n) {
  style = n;
  if (mode === 'convo') setBodyMode();
}

const KIND_NAMES = { emergency: 'Emergency', consequence: 'Because of you', opportunity: 'Opportunity', random: 'Conversation', place: 'At the counter' };

let box = null; // the panel layer
let picker = null; // "Messages 1 to 5"
let mode = null; // 'convo' | 'card' | 'book'
let convo = null; // { who, title, kind, portrait, icon }
let items = []; // the conversation so far: [{ from: 'them' | 'you', text }]
let typingNow = false;
let card = null;
let page = null;
let run = 0; // a newer conversation stops the typing of an older one

function ensure() {
  if (box) return box;
  box = document.createElement('div');
  box.className = 'side';
  box.hidden = true;
  document.body.append(box);
  return box;
}

// Where the watch goes depends on what is open beside it (src/styles/side.css).
function setBodyMode() {
  const b = document.body.classList;
  [...b].filter((c) => c.startsWith('side-')).forEach((c) => b.remove(c));
  b.add('has-side', mode === 'convo' ? `side-c${style}` : mode === 'card' ? 'side-apps' : 'side-book');
}

/*
  A lead line as text messages. What someone SAYS (in quotes) is one message,
  without its quote marks; the words around it are split into sentences.
    'Your phone rings. "Hi! Got a minute?"'  ->  ['Your phone rings.', 'Hi! Got a minute?']
*/
export function splitLines(text) {
  const out = [];
  const sentences = (s) => s.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).map((x) => x.trim()).filter(Boolean);
  // A quote counts as something said when it starts a sentence; a quote in the
  // middle of one ("a \"rockstar ninja\" role") stays part of it.
  let carry = '';
  for (const part of String(text).split(/("[^"]*")/)) {
    if (!part) continue;
    const said = /^"[^"]*"$/.test(part) && !carry.trim() ? true : /^"[^"]*"$/.test(part) && /[.!?]\s*$/.test(carry);
    if (said) {
      out.push(...sentences(carry.trim()));
      carry = '';
      out.push(part.slice(1, -1).trim());
    } else carry += part;
  }
  out.push(...sentences(carry.trim()));
  return out.filter((x) => /[A-Za-z0-9]/.test(x));
}

const theirAvatar = () => (convo.portrait ? avatarHtml(convo.portrait, 'sd-av sd-av--img') : `<span class="sd-av">${icon(convo.icon ?? 'user')}</span>`);
const yourAvatar = () => avatarHtml(state.character.avatar, 'sd-av sd-av--img');
const kindName = () => KIND_NAMES[convo.kind] ?? 'Conversation';
const whoOf = (it) => (it.from === 'you' ? state.character.name : convo.who.split(',')[0]);

// ---------------------------------------------------------------- the five conversation versions

// 1 Stack: gradient cards one under the other.
function stackHtml() {
  let firstThem = true;
  const cards = items.map((it) => {
    const head = it.from === 'you' ? 'You' : firstThem ? 'New message' : 'And then';
    if (it.from === 'them') firstThem = false;
    return `<article class="c1-card ${it.from === 'you' ? 'c1-card--you' : ''}" data-fold><header>${head}</header>
      <div class="c1-card__row">${it.from === 'you' ? yourAvatar() : theirAvatar()}<div><b>${h(whoOf(it))}</b><p>${h(it.text)}</p></div></div></article>`;
  }).join('');
  return `
    <section class="c1 c1--${h(convo.kind ?? 'random')}">
      <header class="c1__head"><h2>${h(convo.title)}</h2><span>${h(kindName())}</span></header>
      <div class="c1__stack" data-room>${cards}${typingNow ? '<article class="c1-card c1-card--typing"><header>typing…</header></article>' : ''}</div>
    </section>`;
}

// 2 Deck: the newest message big in front; the older ones as tabs above it.
function deckHtml() {
  const last = items.at(-1);
  const older = items.slice(0, -1);
  return `
    <section class="c2">
      <header class="c2__head">${theirAvatar()}<div><small>${h(kindName())}</small><b>${h(convo.who)}</b></div><span class="c2__count">${items.length}</span></header>
      <div class="c2__deck" data-room>
        ${older.map((it) => `<div class="c2-tab ${it.from === 'you' ? 'c2-tab--you' : ''}" data-fold><b>${h(whoOf(it))}</b><span>${h(it.text)}</span></div>`).join('')}
        ${last ? `<article class="c2-front ${last.from === 'you' ? 'c2-front--you' : ''}">
          <header>${last.from === 'you' ? yourAvatar() : theirAvatar()}<b>${h(whoOf(last))}</b><small>${h(convo.title)}</small></header>
          <p>${h(last.text)}</p>
          ${typingNow ? '<footer class="c2-typing"><i></i><i></i><i></i></footer>' : ''}
        </article>` : typingNow ? '<article class="c2-front"><footer class="c2-typing"><i></i><i></i><i></i></footer></article>' : ''}
      </div>
    </section>`;
}

// 3 Timeline: a line down the middle; their cards on the left, yours on the right.
function timelineHtml() {
  const at = (i) => `${String(9 + Math.floor(i / 2)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`;
  return `
    <section class="c3">
      <header class="c3__head">${theirAvatar()}<div><b>${h(convo.who)}</b><small>${h(convo.title)} · ${h(kindName())}</small></div></header>
      <div class="c3__line" data-room>
        ${items.map((it, i) => `
          <div class="c3-row c3-row--${it.from}" data-fold>
            <span class="c3-dot">${icon(it.from === 'you' ? 'message-circle' : 'user')}</span>
            <article class="c3-card"><small>${at(i)}</small><p>${h(it.text)}</p></article>
          </div>`).join('')}
        ${typingNow ? '<div class="c3-row c3-row--them"><span class="c3-dot c3-dot--typing">…</span></div>' : ''}
      </div>
    </section>`;
}

// 4 Notes: notes pinned to a board, theirs pale, yours yellow, each turned a little.
function notesHtml() {
  const turn = [-2.2, 1.6, -1.1, 2.4, -1.8, 1.2, -0.8, 2];
  return `
    <section class="c4">
      <header class="c4__head"><h2>${h(convo.title)}</h2><small>${h(convo.who)} · ${h(kindName())}</small></header>
      <div class="c4__board" data-room>
        ${items.map((it, i) => `
          <article class="c4-note c4-note--${it.from}" style="--r:${turn[i % turn.length]}deg" data-fold>
            <i class="c4-pin"></i><b>${h(whoOf(it))}</b><p>${h(it.text)}</p>
          </article>`).join('')}
        ${typingNow ? '<article class="c4-note c4-note--them c4-note--typing" style="--r:1deg"><i class="c4-pin"></i><p>…</p></article>' : ''}
      </div>
    </section>`;
}

// 5 Inbox: a mail thread, one row card per message, replies indented.
function inboxHtml() {
  return `
    <section class="c5">
      <header class="c5__head">${icon('mail')}<div><small>Inbox · ${h(kindName())}</small><b>${h(convo.title)}</b></div><span>${items.length} in thread</span></header>
      <div class="c5__thread" data-room>
        ${items.map((it, i) => `
          <article class="c5-mail ${it.from === 'you' ? 'c5-mail--you' : ''}" data-fold>
            ${it.from === 'you' ? yourAvatar() : theirAvatar()}
            <div><header><b>${h(whoOf(it))}</b><small>${it.from === 'you' ? `Re: ${h(convo.title)}` : i === 0 ? h(convo.title) : 'Follow-up'}</small></header><p>${h(it.text)}</p></div>
          </article>`).join('')}
        ${typingNow ? '<article class="c5-mail c5-mail--typing"><span class="sd-av">…</span><div><p>writing…</p></div></article>' : ''}
      </div>
    </section>`;
}

const CONVO_VERSIONS = { 1: stackHtml, 2: deckHtml, 3: timelineHtml, 4: notesHtml, 5: inboxHtml };

// ---------------------------------------------------------------- Skills / Inventory card, and the book page

function cardHtml(c) {
  const pic = c.art ?? `<span class="sd-card__ico">${icon(c.iconName ?? 'sparkles')}</span>`;
  return `
    <section class="sd-card sd-card--${c.kind}">
      <header>${pic}<div><small>${h(c.sub)}</small><b>${h(c.title)}</b></div></header>
      <div class="sd-card__body" data-room>${c.body}</div>
    </section>`;
}

function bookHtml(p) {
  return `
    <section class="bk">
      <nav class="bk__marks">${p.sections.map((s) => `<span class="bk__mark ${s.id === p.section ? 'is-on' : ''}">${icon(s.icon)}${h(s.name)}</span>`).join('')}</nav>
      <article class="bk__page" data-room>
        <header class="bk__head">${icon(p.iconName ?? 'book-a', 'icon--xl')}<div><small>${h(p.sub)}</small><h3>${h(p.title)}</h3></div></header>
        ${p.chips?.length ? `<div class="bk__chips">${p.chips.map((c) => `<span class="chip">${h(c)}</span>`).join('')}</div>` : ''}
        ${p.blocks.map((b) => `<section class="bk__block">${b.h ? `<h4>${h(b.h)}</h4>` : ''}${b.lines.length > 1 ? `<ul>${b.lines.map((l) => `<li>${h(l)}</li>`).join('')}</ul>` : `<p>${h(b.lines[0] ?? '')}</p>`}</section>`).join('')}
      </article>
      <footer class="bk__foot">${icon('chevron-left')} Pick a page on your watch</footer>
    </section>`;
}

// ---------------------------------------------------------------- drawing

function draw() {
  if (!mode) return;
  ensure();
  box.hidden = false;
  box.className = `side side--${mode}`;
  box.innerHTML = mode === 'convo' ? CONVO_VERSIONS[style]() : mode === 'card' ? cardHtml(card) : bookHtml(page);
  fit();
}

// Nothing is cut off: while the panel runs out of room, fold the oldest card
// to one line; then (the book, a long card) make the text a little smaller.
function fit() {
  const room = box.querySelector('[data-room]');
  if (!room) return;
  const over = () => room.scrollHeight > room.clientHeight + 1;
  const folds = [...room.querySelectorAll('[data-fold]')];
  // 1. Fold the oldest cards to one line (the newest two stay whole).
  for (let i = 0; over() && i < folds.length - 2; i++) folds[i].classList.add('is-folded');
  // 2. Still too much: tuck the oldest away behind an "earlier" note.
  let gone = 0;
  for (let i = 0; over() && i < folds.length - 2; i++) {
    folds[i].hidden = true;
    gone += 1;
  }
  if (gone) {
    const note = document.createElement('div');
    note.className = 'sd-earlier';
    note.textContent = `${gone} earlier message${gone > 1 ? 's' : ''}`;
    room.prepend(note);
    for (let i = gone; over() && i < folds.length - 1; i++) { folds[i].hidden = true; note.textContent = `${i + 1} earlier messages`; }
  }
  // 3. The book or a long card: a little smaller text.
  for (let size = 14; over() && size > 10.5; size -= 0.5) room.style.fontSize = `${size}px`;
}

function showPicker() {
  if (picker) return drawPicker();
  picker = document.createElement('div');
  picker.className = 'wev-pick';
  picker.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cv]');
    if (!b) return;
    setConvoStyle(Number(b.dataset.cv));
    drawPicker();
    draw();
  });
  document.body.append(picker);
  drawPicker();
}
function drawPicker() {
  picker.innerHTML = `<span>Messages</span>${Object.entries(CONVO_LAYOUTS)
    .map(([n, name]) => `<button data-cv="${n}" class="${Number(n) === style ? 'is-on' : ''}" data-tip="${name}">${n}</button>`)
    .join('')}<em>${CONVO_LAYOUTS[style]}</em>`;
}

// ---------------------------------------------------------------- conversations

// Their lines arrive one by one, each after a moment of "typing".
async function arrive(lead) {
  const me = run;
  for (const line of splitLines(lead)) {
    typingNow = true;
    draw();
    await wait(items.length ? 480 : 260);
    if (me !== run) return;
    typingNow = false;
    items.push({ from: 'them', text: line });
    draw();
  }
}

export function openConversation(c) {
  run++;
  mode = 'convo';
  convo = c;
  items = [];
  typingNow = false;
  setBodyMode();
  showPicker();
  return arrive(c.lead);
}

export function conversationSay(text) {
  items.push({ from: 'you', text });
  draw();
}

export const conversationMore = (lead) => arrive(lead);

// A whole conversation at once, with no typing (for measuring that every
// version fits: items = [{ from: 'them' | 'you', text }]).
export function drawConversation(c, all) {
  run++;
  mode = 'convo';
  convo = c;
  items = all;
  typingNow = false;
  setBodyMode();
  draw();
  const room = box.querySelector('[data-room]');
  const panel = box.firstElementChild.getBoundingClientRect();
  return {
    cut: room.scrollHeight - room.clientHeight,
    outside: panel.left < 0 || panel.top < 0 || panel.right > window.innerWidth || panel.bottom > window.innerHeight,
    tucked: room.querySelectorAll('[hidden]').length,
  };
}

// ---------------------------------------------------------------- the apps

export function showSideCard(c) {
  run++;
  mode = 'card';
  card = c;
  setBodyMode();
  picker?.remove();
  picker = null;
  draw();
}

export function showBookPage(p) {
  run++;
  mode = 'book';
  page = p;
  setBodyMode();
  draw();
}

export function closeSide() {
  run++;
  mode = null;
  convo = null;
  items = [];
  card = null;
  page = null;
  if (box) {
    box.hidden = true;
    box.innerHTML = '';
  }
  picker?.remove();
  picker = null;
  const b = document.body.classList;
  [...b].filter((c) => c === 'has-side' || c.startsWith('side-')).forEach((c) => b.remove(c));
}
