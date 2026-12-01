/*
  The Game Dictionary on screen (Version 1.2). What it says comes from
  src/ui/dictionaryModel.js; this file draws it.

  It opens two ways, and looks the same both times:
    - from the title screen, as its own screen (src/screens/dictionary.js)
    - from the watch's Dictionary app, on top of the game (openDictionary())

  mountDictionary(root, { onClose, start })   draws into root, returns a cleanup function
  openDictionary({ start })                   the same, as an overlay over the game
    start: { section: 'skills', entry: 'portfolio' }  where to open (optional)

  The look is an open book ("Open book", picked in Version 1.2 from three; the
  others were a three-column manual and a wall of cards): bookmarks down the
  left edge for the five sections, the index and a search box on the left page,
  the entry on the right page. Nothing scrolls: a long index turns pages.
  Styles: src/styles/dictionary.css.
*/

import { icon } from './icons.js';
import { escapeHtml } from './format.js';
import { sections, entries } from './dictionaryModel.js';

const h = escapeHtml;
const PER_PAGE = 13; // index entries on one page

export function mountDictionary(root, { onClose, start = {}, closeLabel = 'Back' } = {}) {
  const ui = { section: start.section ?? 'rulebook', entry: start.entry ?? null, page: 0, find: '' };

  // The section's entries, narrowed by the search box.
  const list = () => {
    const all = entries(ui.section);
    const q = ui.find.trim().toLowerCase();
    return q ? all.filter((e) => e.name.toLowerCase().includes(q) || e.chips.some((c) => c.toLowerCase().includes(q))) : all;
  };

  function view() {
    const all = list();
    const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
    // Show the page the open entry is on.
    if (ui.entry && all.some((e) => e.id === ui.entry)) ui.page = Math.floor(all.findIndex((e) => e.id === ui.entry) / PER_PAGE);
    ui.page = Math.min(ui.page, pages - 1);
    // An entry is always open: the first on the page if none was chosen.
    if (!all.some((e) => e.id === ui.entry)) ui.entry = all[ui.page * PER_PAGE]?.id ?? null;
    const current = all.find((e) => e.id === ui.entry) ?? null;
    return { secs: sections(), all, shown: all.slice(ui.page * PER_PAGE, ui.page * PER_PAGE + PER_PAGE), pages, current, index: all.indexOf(current) };
  }

  const pager = (v) => v.pages > 1 ? `
    <div class="dict__pager">
      <button class="dict__pg" data-page="-1" ${ui.page === 0 ? 'disabled' : ''} aria-label="Previous page">${icon('chevron-left')}</button>
      <span>${ui.page + 1} / ${v.pages}</span>
      <button class="dict__pg" data-page="1" ${ui.page >= v.pages - 1 ? 'disabled' : ''} aria-label="Next page">${icon('chevron-right')}</button>
    </div>` : '';

  const body = (e) => e ? `
    ${e.chips.length ? `<div class="dict__chips">${e.chips.map((c) => `<span class="chip">${h(c)}</span>`).join('')}</div>` : ''}
    ${e.blocks.map((b) => `
      <section class="dict__block">
        ${b.h ? `<h4>${h(b.h)}</h4>` : ''}
        ${b.lines.length > 1 ? `<ul>${b.lines.map((l) => `<li>${h(l)}</li>`).join('')}</ul>` : `<p>${h(b.lines[0] ?? '')}</p>`}
      </section>`).join('')}` : '<p class="db__none">Nothing matches.</p>';

  function draw(keepFocus = false) {
    const v = view();
    const sec = v.secs.find((s) => s.id === ui.section);
    const n = v.all.length;
    root.innerHTML = `
      <div class="dict">
        <header class="dict__top">
          <button class="btn btn--sm btn--ghost" data-dict-close data-sound="back">${icon('arrow-left')} ${h(closeLabel)}</button>
          <h2 class="dict__title">${icon('book-a')} Game Dictionary</h2>
        </header>
        <div class="db">
          <nav class="db__marks">
            ${v.secs.map((s) => `<button class="db__mark ${s.id === ui.section ? 'is-on' : ''}" data-sec="${s.id}">${icon(s.icon)}<span>${h(s.name)}</span></button>`).join('')}
          </nav>
          <div class="db__page db__page--left">
            <p class="db__kicker">${h(sec.about)}</p>
            <label class="db__find">${icon('search')}<input type="text" data-find value="${h(ui.find)}" placeholder="Find in ${h(sec.name)}" spellcheck="false"></label>
            <ol class="db__index">
              ${v.shown.map((e) => `<li><button class="${e.id === ui.entry ? 'is-on' : ''}" data-entry="${h(e.id)}"><span>${h(e.name)}</span><i></i><small>${h(e.sub)}</small></button></li>`).join('')}
            </ol>
            ${pager(v)}
          </div>
          <div class="db__page db__page--right">
            ${v.current ? `
              <header class="db__head">${icon(v.current.icon, 'icon--xl')}<div><small>${h(v.current.sub)}</small><h3>${h(v.current.name)}</h3></div></header>` : ''}
            ${body(v.current)}
            <footer class="db__turn">
              <button data-step="-1" ${v.index <= 0 ? 'disabled' : ''}>${icon('chevron-left')} previous</button>
              <span>${n ? `${v.index + 1} of ${n}` : ''}</span>
              <button data-step="1" ${v.index < 0 || v.index >= n - 1 ? 'disabled' : ''}>next ${icon('chevron-right')}</button>
            </footer>
          </div>
        </div>
      </div>`;
    if (keepFocus) {
      const box = root.querySelector('[data-find]');
      box?.focus();
      box?.setSelectionRange(box.value.length, box.value.length);
    }
  }

  function onClick(e) {
    const t = e.target;
    if (t.closest('[data-dict-close]')) return onClose?.();
    const sec = t.closest('[data-sec]');
    if (sec) { ui.section = sec.dataset.sec; ui.entry = null; ui.page = 0; ui.find = ''; return draw(); }
    const ent = t.closest('[data-entry]');
    if (ent) { ui.entry = ent.dataset.entry; return draw(); }
    const pg = t.closest('[data-page]');
    if (pg && !pg.disabled) { ui.page += Number(pg.dataset.page); ui.entry = null; return draw(); }
    const step = t.closest('[data-step]');
    if (step && !step.disabled) { const v = view(); ui.entry = v.all[v.index + Number(step.dataset.step)].id; return draw(); }
  }
  function onInput(e) {
    if (!e.target.matches('[data-find]')) return;
    ui.find = e.target.value;
    ui.entry = null;
    ui.page = 0;
    draw(true); // keep typing in the search box
  }
  function onKey(e) {
    if (e.key === 'Escape') onClose?.();
  }
  root.addEventListener('click', onClick);
  root.addEventListener('input', onInput);
  document.addEventListener('keydown', onKey);
  draw();
  return () => {
    root.removeEventListener('click', onClick);
    root.removeEventListener('input', onInput);
    document.removeEventListener('keydown', onKey);
  };
}

// Over the game (from the watch's Dictionary app). Returns a function that closes it.
export function openDictionary({ start, onClose } = {}) {
  const layer = document.createElement('div');
  layer.className = 'dict-layer';
  document.body.append(layer);
  let cleanup = null;
  const close = () => {
    cleanup?.();
    layer.remove();
    onClose?.();
  };
  cleanup = mountDictionary(layer, { start, onClose: close, closeLabel: 'Back to the game' });
  return close;
}
