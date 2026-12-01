/*
  The Credits screen (Stage 8, PLAN.md section 12). Opens from the title
  screen and from the ending; Back returns to wherever you came from.

  Everything it lists is in src/data/credits.js.

  Layout ("Report", picked on 2026-11-30 from three: a CREDITS.md file in a
  code editor, cards with samples, and this): one document with a table, like
  the ending's report card, so the game opens and closes with the same kind
  of page. Styles: src/styles/credits.css (it borrows .rc from career.css).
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
    root.innerHTML = `
      <div class="crd">
        <div class="crd-top">
          <button class="btn btn--ghost btn--sm" data-back data-sound="back" data-autofocus>← ${back === 'ending' ? 'Back to your review' : 'Title'}</button>
        </div>
        <div class="crd-body">${report()}</div>
      </div>`;

    const onClick = (e) => {
      if (e.target.closest('[data-back]')) showScreen(back);
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  },
};
