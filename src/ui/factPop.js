/*
  A fact you point at (Version 1.10): a small "Did you know?" button that opens
  the fact in a box under it. Used where a fact follows a result that has no
  room for it (the college result box).

  Unlike the CSS tooltips (data-tip), the box is drawn on the page itself, so a
  panel that hides its overflow can't cut it off.

    factButton(view, cls, word)   the button's HTML; view comes from engine/facts.js factView();
                                  word is its label ('Did you know?', or 'Fact' where room is short)

  Pointing at the button (or focusing it with the keyboard) opens the box; a
  click keeps it open until the next click anywhere.
*/

import { icon } from './icons.js';
import { escapeHtml as h } from './format.js';

let pop = null;
let pinned = false;

export function factButton(f, cls = '', word = 'Did you know?') {
  if (!f) return '';
  return `<button type="button" class="factbtn ${cls}" data-fact-pop data-label="${h(f.label)}" data-text="${h(f.text)}" data-source="${h(f.source)}" aria-label="${h(f.label)}">${icon(f.quote ? 'quote' : 'info')}<small>${h(word)}</small></button>`;
}

function show(btn) {
  pop ??= Object.assign(document.createElement('div'), { className: 'factpop' });
  pop.innerHTML = `<b>${h(btn.dataset.label)}</b><p>${h(btn.dataset.text)}</p><small>${h(btn.dataset.source)}</small>`;
  document.body.append(pop);
  const r = btn.getBoundingClientRect();
  const w = Math.min(360, innerWidth - 16);
  pop.style.width = `${w}px`;
  // Under the button, reading on from its left edge; at the right edge of the screen, ending at its right.
  const left = r.left + w <= innerWidth - 8 ? r.left : r.right - w;
  pop.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, left))}px`;
  pop.style.top = `${r.bottom + 8}px`;
  // No room under it: above it instead.
  if (r.bottom + 8 + pop.offsetHeight > innerHeight - 8) pop.style.top = `${Math.max(8, r.top - 8 - pop.offsetHeight)}px`;
  btn.classList.add('is-seen');
}
function hide() {
  pop?.remove();
  pinned = false;
}

document.addEventListener('mouseover', (e) => {
  const btn = e.target.closest?.('[data-fact-pop]');
  if (btn) show(btn);
  else if (!pinned && pop?.isConnected && !e.target.closest?.('.factpop')) hide();
});
document.addEventListener('focusin', (e) => {
  const btn = e.target.closest?.('[data-fact-pop]');
  if (btn) show(btn);
});
document.addEventListener('focusout', (e) => {
  if (e.target.closest?.('[data-fact-pop]') && !pinned) hide();
});
document.addEventListener('click', (e) => {
  const btn = e.target.closest?.('[data-fact-pop]');
  if (btn) {
    show(btn);
    pinned = true;
    return;
  }
  if (pinned) hide();
}, true);
