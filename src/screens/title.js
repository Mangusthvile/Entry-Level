import { icon } from '../ui/icons.js';
import { showScreen } from '../ui/router.js';
import { resetState } from '../state.js';
import { VERSION } from '../data/version.js';

// The dev tools (UI Kit, Data Viewer) are hidden from players. They show only
// when the address ends in ?dev, for example http://localhost:5173/?dev
const showDevTools = new URLSearchParams(window.location.search).has('dev');

export const titleScreen = {
  bg: 'title',
  watch: false,

  render(root) {
    root.innerHTML = `
      <div class="title-screen">
        <section class="panel title-card">
          <p class="title-card__eyebrow">A career sim</p>
          <h1 class="title-card__name">Entry <span>Level</span></h1>
          <p class="title-card__tagline">3 Years Experience Required</p>

          <div class="title-card__buttons">
            <button class="btn btn--primary btn--lg" data-action="new" data-autofocus>New Run</button>
            <button class="btn" data-action="scores">${icon('trophy')} High Scores</button>
            <div class="row">
              <button class="btn" data-action="dictionary">Dictionary</button>
              <button class="btn" data-action="credits">Credits</button>
            </div>
            <button class="btn btn--ghost btn--sm" data-action="showcase">Showcase: choices to pick</button>
            ${showDevTools ? `
            <div class="row">
              <button class="btn btn--ghost btn--sm" data-action="kit">UI Kit (dev)</button>
              <button class="btn btn--ghost btn--sm" data-action="data">Data Viewer (dev)</button>
            </div>` : ''}
          </div>

          <p class="title-card__foot faint">Version ${VERSION}</p>
        </section>
      </div>
    `;

    const onClick = (e) => {
      const act = e.target.closest('[data-action]')?.dataset.action;
      if (act === 'new') {
        resetState();
        showScreen('creator');
      } else if (act === 'credits') showScreen('credits');
      else if (act === 'dictionary') showScreen('dictionary');
      else if (act === 'showcase') showScreen('showcase');
      else if (act === 'scores') showScreen('highScores');
      else if (act === 'kit') showScreen('uiKit');
      else if (act === 'data') showScreen('dataViewer');
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  },
};
