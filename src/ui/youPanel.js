/*
  The "you" panel: the stat watch's home on a screen.

  It is a panel with a round slot on the left. The watch (src/ui/watch.js) sits
  exactly on that slot, so it looks like a gauge built into the panel rather
  than something stuck on top. Beside it: your name and who you are. The bar
  down its left edge takes the colour of your portrait's frame.

  Use:
    root.innerHTML = `... ${youPanel(state, { note: '3 time left' })} ...`;
    dockWatch(root.querySelector('[data-watch-slot]'));   // after drawing

  The creator uses youCard() directly, because the character isn't made yet:
    youCard({ name: 'Sam', lines: ['Games · ?'], note: '...', frame: '#58a6ff' })

  The college screen docks it for you (src/ui/collegeController.js).
  Styles: .you in src/styles/watch.css.
*/

import { data, byId } from '../data/index.js';
import { escapeHtml } from './format.js';
import { personalityCode, personalityType } from '../state.js';

// The panel itself. lines are HTML (escape anything the player typed first).
// frame: the portrait's frame colour ('#rrggbb'), for the bar down the left edge.
export function youCard({ name, lines = [], note = '', extraClass = '', frame = '' }) {
  const bar = /^#[0-9a-f]{6}$/i.test(frame) ? `style="--you-bar:${frame}"` : '';
  return `
    <section class="you panel panel--tight panel--accent ${extraClass}" ${bar}>
      <div class="you__slot" data-watch-slot></div>
      <div class="you__text">
        <b>${escapeHtml(name)}</b>
        ${lines.map((l) => `<span>${l}</span>`).join('')}
        ${note ? `<small>${note}</small>` : ''}
      </div>
    </section>`;
}

// The panel for a run that has started.
// note: one short line under who you are (for example a hint about the watch).
export function youPanel(s, { note = '' } = {}) {
  const c = s.character;
  return youCard({
    name: c.name,
    lines: [
      `<i>${personalityCode(s)}</i> ${personalityType(s)?.title ?? ''}`,
      `${byId(data.interests, c.interest).name} · ${byId(data.financeTiers, c.finance).name}`,
    ],
    note,
    frame: c.avatar?.frame,
  });
}
