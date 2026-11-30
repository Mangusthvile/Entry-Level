import { showScreen } from '../ui/router.js';
import { resetState } from '../state.js';

export const titleScreen = {
  bg: 'title',
  topbar: false,

  render(root) {
    root.innerHTML = `
      <div class="title-screen">
        <section class="panel panel--accent title-card">
          <p class="title-card__eyebrow">A career sim</p>
          <h1 class="title-card__name">Entry <span>Level</span></h1>
          <p class="title-card__tagline">Four years of college. Five bosses after it. A degree alone won't carry you.</p>

          <div class="title-card__buttons">
            <button class="btn btn--primary btn--lg" data-action="new" data-autofocus>New Run</button>
            <button class="btn" data-action="credits" disabled data-tip="Coming in Stage 8">Credits</button>
            <button class="btn btn--ghost btn--sm" data-action="kit">UI Kit (dev)</button>
          </div>

          <p class="title-card__foot faint">Stage 0 build</p>
        </section>
      </div>
    `;

    root.querySelector('[data-action="new"]').addEventListener('click', () => {
      resetState();
      showScreen('newRun');
    });
    root.querySelector('[data-action="kit"]').addEventListener('click', () => showScreen('uiKit'));
  },
};
