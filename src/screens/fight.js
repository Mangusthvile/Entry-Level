/*
  The fight screen (Stage 5), in the Card Battler look (PLAN.md sections 8 and 12).

  Open it with:
    showScreen('fight', {
      state,               the run (src/state.js); the fight never changes it
      bossId,              who you fight
      ladder,              { ids, index, stars } for the boss ladder
      layout,              1 to 4 (src/screens/fightLayouts.js)
      buttons,             the buttons on the "why" card: [{ label, act, primary }]
      onDone(act, fight),  called with the button's act when one is clicked
    });

  Right now only the Fight Lab (dev) opens it. Stage 6's career loop will
  open it from the prep map and call career.finishFight() in onDone.
*/

import { createFight } from '../engine/battle.js';
import { whyFor } from '../engine/why.js';
import { runFight } from '../ui/fightController.js';
import { abilityViews, whoYouAre } from '../ui/fightParts.js';
import { setFightIconWeight } from '../ui/fightIcons.js';
import { whyCardHtml } from '../ui/whyCard.js';
import { layoutByN } from './fightLayouts.js';
import { dockWatch, renderWatch, setWatchVisible } from '../ui/watch.js';

export const fightScreen = {
  bg: 'boss1',
  watch: false,

  render(root, params) {
    const { state: s, bossId, ladder, buttons = [], onDone } = params;
    const layout = layoutByN(params.layout);
    setFightIconWeight(layout.icons);

    const f = createFight(s, bossId);
    document.body.dataset.bg = f.boss.bg;

    root.innerHTML = layout.render({ f, s, you: whoYouAre(s), ladder, abilities: abilityViews(f, s) });
    const fightEl = root.querySelector('.fight');

    // Layout 2 docks the stat watch as your portrait.
    const watchStats = () => ({ ...s.stats, energy: f.player.energy });
    let lastEnergy = null;
    if (layout.watch) {
      setWatchVisible(true);
      renderWatch(watchStats(), { name: s.character.name, line: whoYouAre(s).code });
      requestAnimationFrame(() => dockWatch(root.querySelector('[data-watch-slot]')));
    }

    const stop = runFight(fightEl, f, s, {
      onUpdate() {
        if (layout.watch && f.player.energy !== lastEnergy) {
          lastEnergy = f.player.energy;
          renderWatch(watchStats(), null, { quiet: true });
        }
      },
      onContinue() {
        if (root.querySelector('.why-backdrop')) return;
        if (layout.watch) setWatchVisible(false);
        root.insertAdjacentHTML('beforeend', whyCardHtml(whyFor(s, f), { buttons }));
        const card = root.querySelector('.why-backdrop');
        card.addEventListener('click', (e) => {
          const act = e.target.closest('[data-why-act]')?.dataset.whyAct;
          if (act) onDone?.(act, f);
        });
        card.querySelector('.btn--primary')?.focus();
      },
    });

    return () => {
      stop();
      setFightIconWeight('fill');
    };
  },
};
