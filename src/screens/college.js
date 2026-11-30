/*
  College phase. Stage 2 placeholder: proves the creator's choices reached the
  game state. Stage 3 replaces the inside of this file with the real college
  screen (activities, dice, "Your Build", events).
*/

import { showScreen } from '../ui/router.js';
import { renderTopbar } from '../ui/topbar.js';
import { icon } from '../ui/icons.js';
import { escapeHtml } from '../ui/format.js';
import { bossList } from '../ui/ladder.js';
import { state, personalityCode, personalityType } from '../state.js';
import { data, byId } from '../data/index.js';

export const collegeScreen = {
  bg: 'college',
  topbar: true,

  render(root) {
    state.phase = 'college';
    renderTopbar(state.stats);

    const c = state.character;
    const interest = byId(data.interests, c.interest);
    const finance = byId(data.financeTiers, c.finance);

    root.innerHTML = `
      <div class="page">
        <div class="page__header">
          <h2 class="page__title">College</h2>
          <button class="btn btn--ghost" data-action="title">Back to title</button>
        </div>

        <div class="college-placeholder">
          <section class="panel panel--accent">
            <h3 class="panel__title">you</h3>
            <div class="row who">
              <div class="hex"><div class="hex__inner">${icon('user', 'icon--xl')}</div></div>
              <div class="col who__text">
                <span class="who__name">${escapeHtml(c.name)}</span>
                <span><b class="type-code">${personalityCode()}</b> ${personalityType()?.title ?? ''}</span>
                <span class="row who__chips">
                  <span class="chip chip--accent">${interest.name}</span>
                  <span class="chip chip--accent">${finance.name}</span>
                </span>
              </div>
            </div>
            <p class="muted" style="margin-top: var(--sp-4)">
              Year ${state.college.year} of ${data.college.years}.
              ${state.college.timeLeft} free time this year.
            </p>
          </section>

          <section class="panel">
            <h3 class="panel__title">the five bosses after college</h3>
            ${bossList(state.career.ladder)}
          </section>

          <section class="panel">
            <h3 class="panel__title">coming in stage 3</h3>
            <p class="muted">The college years go here: pick activities with your time and
              money, roll dice, and get one event per year. For now this screen only shows
              that your character was created. Your stats are in the bar at the top.</p>
            <div class="row" style="margin-top: var(--sp-4)">
              <button class="btn" data-action="again" data-autofocus>Make another character</button>
            </div>
          </section>
        </div>
      </div>
    `;

    root.querySelector('[data-action="title"]').addEventListener('click', () => showScreen('title'));
    root.querySelector('[data-action="again"]').addEventListener('click', () => showScreen('creator'));
  },
};
