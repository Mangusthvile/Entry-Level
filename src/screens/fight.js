/*
  The fight screen (Stage 5), in the main game's workspace look (changed
  2026-11-30: the Card Battler look was too gamey). Only the opponent is on
  the board, as a scene; everything of yours is in the tray at the bottom.

  Open it with:
    showScreen('fight', {
      state,               the run (src/state.js); the fight never changes it
      bossId,              who you fight
      ladder,              { ids, index, stars } for the boss ladder
      buttons,             the buttons on the "why" card: [{ label, act, primary }]
      onDone(act, fight),  called with the button's act when one is clicked
      switcher,            (lab only) { bosses, boss, go(bossIndex), back() }

  The layout itself is in src/screens/fightBoard.js.
    });

  Right now only the Fight Lab (dev) opens it. Stage 6's career loop will
  open it from the prep map and call career.finishFight() in onDone.
*/

import { data } from '../data/index.js';
import { createFight } from '../engine/battle.js';
import { whyFor } from '../engine/why.js';
import { runFight } from '../ui/fightController.js';
import { abilityViews, whoYouAre } from '../ui/fightParts.js';
import { whyCardHtml } from '../ui/whyCard.js';
import { fightLayout } from './fightBoard.js';
import { dockWatch, renderWatch, setWatchVisible } from '../ui/watch.js';
import { escapeHtml } from '../ui/format.js';

// The lab's strip for jumping to another boss.
function switcherHtml(sw) {
  if (!sw) return '';
  return `
    <nav class="fs-switch" aria-label="Fight Lab">
      <span class="faint">boss</span>
      ${sw.bosses.map((name, i) => `<button class="fs-switch__b ${i === sw.boss ? 'is-on' : ''}" data-sw-boss="${i}" data-tip="${escapeHtml(name)}" data-tip-pos="below">${i + 1}</button>`).join('')}
      <button class="btn btn--ghost btn--sm" data-sw-back>Lab</button>
    </nav>`;
}

export const fightScreen = {
  bg: 'boss1',
  watch: true,

  render(root, params) {
    const { state: s, bossId, ladder, buttons = [], onDone, switcher } = params;

    const f = createFight(s, bossId);
    const sc = data.scenes[f.boss.id];
    document.body.dataset.bg = f.boss.bg;

    const view = { f, s, sc, you: whoYouAre(s), ladder, abilities: abilityViews(f, s) };
    root.innerHTML = fightLayout(view, switcherHtml(switcher));
    const fightEl = root.querySelector('.fight');

    // The stat watch lives in the "you" panel in the tray; its ring shows Energy.
    const watchStats = () => ({ ...s.stats, energy: f.player.energy });
    let lastEnergy = f.player.energy;
    renderWatch(watchStats(), { name: s.character.name, line: whoYouAre(s).code });
    requestAnimationFrame(() => dockWatch(root.querySelector('[data-watch-slot]')));

    if (switcher) {
      root.querySelector('.fs-switch').addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.swBoss) switcher.go(Number(b.dataset.swBoss));
        if ('swBack' in b.dataset) switcher.back();
      });
    }

    const stop = runFight(fightEl, f, s, {
      onUpdate() {
        if (f.player.energy !== lastEnergy) {
          lastEnergy = f.player.energy;
          renderWatch(watchStats(), null, { quiet: true });
        }
      },
      onContinue() {
        if (root.querySelector('.why-backdrop')) return;
        setWatchVisible(false); // the watch floats above everything; the card covers the screen
        root.insertAdjacentHTML('beforeend', whyCardHtml(whyFor(s, f), { buttons }));
        const card = root.querySelector('.why-backdrop');
        card.addEventListener('click', (e) => {
          const act = e.target.closest('[data-why-act]')?.dataset.whyAct;
          if (act) onDone?.(act, f);
        });
        card.querySelector('.btn--primary')?.focus();
      },
    });

    return () => stop();
  },
};
