/*
  The fight screen (Stage 5), in the main game's workspace look (changed
  2026-11-30: the Card Battler look was too gamey). Only the opponent is on
  the board, as a scene; everything of yours is in the tray at the bottom.

  Open it with:
    showScreen('fight', {
      state,               the run (src/state.js); the fight never changes it
      bossId,              who you fight
      ladder,              { ids, index, stars } for the boss ladder
      buttons,             the buttons on the "why" card: [{ label, act, primary }].
                           Or a function (fight) => that list, for buttons that
                           depend on the result. If it returns null there is no
                           card: Continue calls onDone(null, fight) straight away
                           (the career loop does this after a loss, because the
                           defeat ending shows the card itself).
      onDone(act, fight),  called once, with the button's act, when one is clicked

  The layout itself is in src/screens/fightBoard.js.
    });

  The career loop (src/ui/careerController.js) opens it from the prep map and
  calls career.finishFight() in onDone.
*/

import { data } from '../data/index.js';
import { createFight } from '../engine/battle.js';
import { whyFor } from '../engine/why.js';
import { runFight } from '../ui/fightController.js';
import { actionViews, helperViews, whoYouAre } from '../ui/fightParts.js';
import { whyCardHtml } from '../ui/whyCard.js';
import { fightLayout } from './fightBoard.js';
import { dockWatch, renderWatch, setWatchVisible } from '../ui/watch.js';
import { play } from '../ui/sound.js';
import { tip } from '../ui/tutorial.js';

export const fightScreen = {
  bg: 'boss1',
  watch: true,

  render(root, params) {
    const { state: s, bossId, ladder, buttons = [], onDone } = params;

    const f = createFight(s, bossId);
    const sc = data.scenes[f.boss.id];
    document.body.dataset.bg = f.boss.bg;

    const view = { f, s, sc, you: whoYouAre(s), ladder, actions: actionViews(f, s), helpers: helperViews(f, s) };
    root.innerHTML = fightLayout(view);
    const fightEl = root.querySelector('.fight');

    // The stat watch lives in the "you" panel in the tray; its ring shows Energy.
    const watchStats = () => ({ ...s.stats, energy: f.player.energy });
    let lastEnergy = f.player.energy;
    renderWatch(watchStats(), { name: s.character.name, avatar: s.character.avatar, line: whoYouAre(s).code });
    requestAnimationFrame(() => dockWatch(root.querySelector('[data-watch-slot]')));
    tip('battle', { hold: true }); // Version 1.11: the first challenge waits while you read it

    // onDone runs once, even if a button is clicked twice while the screen fades.
    let finished = false;
    const done = (act) => {
      if (finished) return;
      finished = true;
      onDone?.(act, f);
    };

    const stop = runFight(fightEl, f, s, {
      onUpdate() {
        if (f.player.energy !== lastEnergy) {
          lastEnergy = f.player.energy;
          renderWatch(watchStats(), null, { quiet: true });
        }
      },
      onContinue() {
        if (finished || root.querySelector('.why-backdrop')) return;
        const list = typeof buttons === 'function' ? buttons(f) : buttons;
        if (!list) return done(null);
        setWatchVisible(false); // the watch floats above everything; the card covers the screen
        const why = whyFor(s, f);
        root.insertAdjacentHTML('beforeend', whyCardHtml(why, { buttons: list }));
        play('open');
        const card = root.querySelector('.why-backdrop');
        card.addEventListener('click', (e) => {
          const act = e.target.closest('[data-why-act]')?.dataset.whyAct;
          if (act) done(act);
        });
        card.querySelector('.btn--primary')?.focus();
      },
    });

    return () => stop();
  },
};
