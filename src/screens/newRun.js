/*
  Stage 0 placeholder for where the run begins. Stage 2 replaces this with the
  character creator. For now it proves the top bar appears and updates.
*/

import { showScreen } from '../ui/router.js';
import { renderTopbar } from '../ui/topbar.js';
import { state } from '../state.js';

export const newRunScreen = {
  bg: 'college',
  topbar: true,

  render(root) {
    renderTopbar(state.stats);

    root.innerHTML = `
      <div class="page">
        <div class="page__header">
          <h2 class="page__title">New Run</h2>
          <button class="btn btn--ghost" data-action="back">Back</button>
        </div>

        <section class="panel panel--accent">
          <h3 class="panel__title">Placeholder</h3>
          <p class="muted">The character creator goes here in Stage 2.
            For now, use these buttons to check that the top bar updates.</p>
          <div class="row" style="margin-top: var(--sp-4)">
            <button class="btn" data-action="skill" data-autofocus>+1 Skill</button>
            <button class="btn" data-action="money">+1 Money</button>
            <button class="btn btn--danger" data-action="hurt">-10 Energy</button>
          </div>
        </section>
      </div>
    `;

    const on = (action, fn) => root.querySelector(`[data-action="${action}"]`).addEventListener('click', fn);
    const s = state.stats;

    on('back', () => showScreen('title'));
    on('skill', () => { s.skill += 1; renderTopbar(s); });
    on('money', () => { s.money += 1; renderTopbar(s); });
    on('hurt', () => { s.energy = Math.max(0, s.energy - 10); renderTopbar(s); });
  },
};
