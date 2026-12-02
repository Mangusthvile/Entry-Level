/*
  The Credits screen (Stage 8, PLAN.md section 12). Opens from the title
  screen and from the ending; Back returns to wherever you came from.

  Everything it lists is in src/data/credits.js.

  Layout ("Report", picked on 2026-11-30 from three: a CREDITS.md file in a
  code editor, cards with samples, and this): one document with a table, like
  the ending's report card, so the game opens and closes with the same kind
  of page. Styles: src/styles/credits.css (it borrows .rc from career.css).

  Version 1.10: a second page, Sources: every source the game's facts come
  from, as the two papers cite them, with its address and how many facts use it
  (src/data/facts.js). Two tabs above the document switch between them.
*/

import { data } from '../data/index.js';
import { showScreen } from '../ui/router.js';
import { escapeHtml } from '../ui/format.js';

const h = escapeHtml;
const GROUPS = ['Art', 'Characters', 'Sound', 'Fonts', 'Icons', 'Research']; // "Game" goes in the header

const byGroup = (g) => data.credits.filter((c) => c.group === g);

// "DRAFT: ..." shows as a marked placeholder until it's rewritten.
function txt(s) {
  if (!s) return '';
  return s.startsWith('DRAFT:') ? `<mark class="crd-draft">${h(s.slice(6).trim())}</mark>` : h(s);
}

// The Sources page (Version 1.10): one column per paper.
function sources() {
  const col = (paper) => {
    const list = data.sources.filter((src) => src.paper === paper.id);
    return `
      <section class="crs__col">
        <h2>${h(paper.name)}</h2>
        <ol>
          ${list.map((src) => {
            const n = data.facts.filter((f) => f.source === src.id).length;
            return `<li><p>${h(src.cite)}</p><small>${src.link ? `${h(src.link)} · ` : ''}<em>${n} fact${n === 1 ? '' : 's'} in the game</em></small></li>`;
          }).join('')}
        </ol>
      </section>`;
  };
  return `
    <article class="rc crc crs">
      <header class="rc__head">
        <div>
          <small>Sources</small>
          <h1>Where the facts come from</h1>
          <span>${data.facts.length} facts and quotes, each checked against the two papers. Every one is in the Dictionary under Facts.</span>
        </div>
      </header>
      <div class="crs__cols">${data.papers.map(col).join('')}</div>
    </article>`;
}

function report() {
  const rows = GROUPS.flatMap((g) => byGroup(g).map((c, i) => `
    <tr>
      <td>${i === 0 ? h(g) : ''}</td>
      <td><b>${h(c.what)}</b></td>
      <td>${txt(c.by)}</td>
      <td>${txt(c.where)}</td>
      <td>${h(c.license)}${c.link ? `<small>${h(c.link)}</small>` : ''}</td>
    </tr>`)).join('');
  const [game, code] = byGroup('Game');
  return `
    <article class="rc crc">
      <header class="rc__head">
        <div>
          <small>Credits</small>
          <h1>${h(game.what)}</h1>
          <span>${h(game.where)}</span>
        </div>
        <div class="crc__by">
          <span>Made by</span> <b>${txt(game.by)}</b>
          <span>${txt(code.by)}</span>
        </div>
      </header>
      <table class="rc__table crc__table">
        <thead><tr><th></th><th>What</th><th>By</th><th>Used for</th><th>License</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </article>`;
}

export const creditsScreen = {
  bg: 'title',
  watch: false,

  render(root, params = {}) {
    const back = params.back ?? 'title';
    let page = params.page ?? 'credits';
    const draw = () => {
    root.innerHTML = `
      <div class="crd">
        <div class="crd-top">
          <button class="btn btn--ghost btn--sm" data-back data-sound="back" data-autofocus>← ${back === 'ending' ? 'Back to your review' : back === 'showcase' ? 'Showcase' : 'Title'}</button>
          <nav class="crd-tabs">
            <button class="${page === 'credits' ? 'is-on' : ''}" data-page="credits">Credits</button>
            <button class="${page === 'sources' ? 'is-on' : ''}" data-page="sources">Sources</button>
          </nav>
        </div>
        <div class="crd-body">${page === 'sources' ? sources() : report()}</div>
      </div>`;
    };
    draw();

    const onClick = (e) => {
      if (e.target.closest('[data-back]')) return showScreen(back);
      const tab = e.target.closest('[data-page]');
      if (tab && tab.dataset.page !== page) {
        page = tab.dataset.page;
        draw();
      }
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  },
};
