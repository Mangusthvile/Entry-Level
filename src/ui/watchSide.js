/*
  Panels beside the watch (Version 1.7, after review).

  Three uses:
    1. CONVERSATIONS (rare events where a reply leads to more messages and another
       choice, data/events.js `next`). The messages open beside the watch as a
       chat, like a messaging app: no panel behind them, their bubbles on the
       left with their picture, yours on the right. The watch (on the left)
       keeps only your replies, and at the end shows what happened and the
       fact. Ordinary events stay on the watch.
       (Picked by the user in Version 1.7 from five card versions: "Stack",
       reshaped as text-message bubbles. Deck, Timeline, Notes and Inbox were removed.)
       When the chat runs out of room the oldest messages tuck away behind
       "N earlier messages", so nothing is ever cut off.
    2. SKILLS and INVENTORY: the skill or item you pick, on a card beside the
       watch (watch in the middle, the Thread colours; picked by the user).
    3. The RULEBOOK in a run (the watch's Dictionary app): one page of the book
       beside the watch; the entries are on the watch, and the bookmarks on top
       of the page switch sections.

  Use:
    openConversation(c)       c = { who, title, kind, portrait, icon, lead }; resolves when its lines have arrived
    conversationSay(text)     your reply joins the conversation
    conversationMore(lead)    their next messages (resolves when they have arrived)
    drawConversation(c, items)  all of it at once, no typing (for measuring)
    showSideCard(card)        Skills / Inventory: { kind, title, sub, iconName, art, body }
    showBookPage(page)        the Rulebook: { section, sections, title, sub, iconName, chips, blocks, onSection(id) }
    closeSide()
  Styles: src/styles/side.css.
*/

import { icon } from './icons.js';
import { escapeHtml } from './format.js';
import { avatarHtml } from './portrait.js';

const h = escapeHtml;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const KIND_NAMES = { emergency: 'Emergency', consequence: 'Because of you', opportunity: 'Opportunity', random: 'Conversation', place: 'At the counter' };

let box = null; // the panel layer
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
  // The book's bookmarks switch sections (the Rulebook, mode 'book').
  box.addEventListener('click', (e) => {
    const mark = e.target.closest('[data-book-sec]');
    if (mark && page?.onSection) page.onSection(mark.dataset.bookSec);
  });
  document.body.append(box);
  return box;
}

// Where the watch goes depends on what is open beside it (src/styles/side.css).
function setBodyMode() {
  const b = document.body.classList;
  [...b].filter((c) => c.startsWith('side-')).forEach((c) => b.remove(c));
  b.add('has-side', `side-${mode}`);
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
    const quote = /^"[^"]*"$/.test(part);
    if (quote && (!carry.trim() || /[.!?]\s*$/.test(carry))) {
      out.push(...sentences(carry.trim()));
      carry = '';
      out.push(part.slice(1, -1).trim());
    } else carry += part;
  }
  out.push(...sentences(carry.trim()));
  return out.filter((x) => /[A-Za-z0-9]/.test(x));
}

const theirAvatar = () => (convo.portrait ? avatarHtml(convo.portrait, 'sd-av sd-av--img') : `<span class="sd-av">${icon(convo.icon ?? 'user')}</span>`);
const kindName = () => KIND_NAMES[convo.kind] ?? 'Conversation';

// ---------------------------------------------------------------- the chat

// Bubbles, no panel. Their picture sits beside the last bubble of each run of
// theirs (as messaging apps do); no names on the bubbles.
function chatHtml() {
  const rows = items.map((it, i) => {
    const lastOfRun = items[i + 1]?.from !== it.from;
    if (it.from === 'you') return `<div class="ch-row ch-row--you ${lastOfRun ? 'is-last' : ''}" data-fold><p>${h(it.text)}</p></div>`;
    return `<div class="ch-row ch-row--them ${lastOfRun && !typingNow ? 'is-last' : ''}" data-fold>${lastOfRun && !(typingNow && i === items.length - 1) ? theirAvatar() : '<span class="ch-gap"></span>'}<p>${h(it.text)}</p></div>`;
  }).join('');
  const typing = typingNow ? `<div class="ch-row ch-row--them is-last">${theirAvatar()}<p class="ch-typing"><i></i><i></i><i></i></p></div>` : '';
  return `
    <section class="ch">
      <header class="ch__head">${theirAvatar()}<b>${h(convo.who)}</b><small>${h(convo.title)} · ${h(kindName())}</small></header>
      <div class="ch__thread" data-room>${rows}${typing}</div>
    </section>`;
}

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
      <nav class="bk__marks">${p.sections.map((s) => `<button class="bk__mark ${s.id === p.section ? 'is-on' : ''}" data-book-sec="${h(s.id)}">${icon(s.icon)}${h(s.name)}</button>`).join('')}</nav>
      <article class="bk__page" data-room>
        <header class="bk__head">${icon(p.iconName ?? 'book-a', 'icon--xl')}<div><small>${h(p.sub)}</small><h3>${h(p.title)}</h3></div></header>
        ${p.chips?.length ? `<div class="bk__chips">${p.chips.map((c) => `<span class="chip">${h(c)}</span>`).join('')}</div>` : ''}
        ${p.blocks.map((b) => `<section class="bk__block">${b.h ? `<h4>${h(b.h)}</h4>` : ''}${b.lines.length > 1 ? `<ul>${b.lines.map((l) => `<li>${h(l)}</li>`).join('')}</ul>` : `<p>${h(b.lines[0] ?? '')}</p>`}</section>`).join('')}
      </article>
      <footer class="bk__foot">${icon('chevron-left')} Pick a page on your watch. The tabs above change the section.</footer>
    </section>`;
}

// ---------------------------------------------------------------- drawing

function draw() {
  if (!mode) return;
  ensure();
  box.hidden = false;
  box.className = `side side--${mode}`;
  box.innerHTML = mode === 'convo' ? chatHtml() : mode === 'card' ? cardHtml(card) : bookHtml(page);
  fit();
}

// Nothing is cut off: when the chat runs out of room, the oldest messages tuck
// away behind an "earlier" note; a long book page or card gets smaller text.
function fit() {
  const room = box.querySelector('[data-room]');
  if (!room) return;
  const over = () => room.scrollHeight > room.clientHeight + 1;
  const folds = [...room.querySelectorAll('[data-fold]')];
  if (folds.length && over()) {
    const note = document.createElement('div');
    note.className = 'sd-earlier';
    room.prepend(note);
    for (let i = 0; over() && i < folds.length - 1; i++) {
      folds[i].hidden = true;
      note.textContent = `${i + 1} earlier message${i ? 's' : ''}`;
    }
  }
  for (let size = 14; over() && size > 10.5; size -= 0.5) room.style.fontSize = `${size}px`;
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
  return arrive(c.lead);
}

export function conversationSay(text) {
  items.push({ from: 'you', text });
  draw();
}

export const conversationMore = (lead) => arrive(lead);

// A whole conversation at once, with no typing (for measuring that it fits:
// items = [{ from: 'them' | 'you', text }]).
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
  const b = document.body.classList;
  [...b].filter((c) => c === 'has-side' || c.startsWith('side-')).forEach((c) => b.remove(c));
}
