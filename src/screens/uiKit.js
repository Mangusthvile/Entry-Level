/*
  Dev-only showcase of every UI building block, so the look can be judged
  before real screens are built on it. Remove before the class conference.
*/

import { showScreen } from '../ui/router.js';

const BACKGROUNDS = ['title', 'college', 'city', 'boss1', 'boss2', 'boss3', 'boss4', 'boss5a', 'boss5b', 'ending'];

const SWATCHES = [
  ['--panel-solid', 'Panel'],
  ['--border', 'Border'],
  ['--accent', 'Accent (player)'],
  ['--boss', 'Boss'],
  ['--energy', 'Energy bar'],
  ['--boss-hp', 'Boss health'],
  ['--text', 'Text'],
  ['--text-muted', 'Muted text'],
];

export const uiKitScreen = {
  bg: 'title',
  watch: false,

  render(root) {
    root.innerHTML = `
      <div class="page">
        <div class="page__header">
          <h2 class="page__title">UI Kit</h2>
          <button class="btn btn--ghost" data-action="back" data-autofocus>Back</button>
        </div>

        <div class="kit-grid">
          <section class="panel">
            <h3 class="panel__title">Panels</h3>
            <div class="col">
              <div class="card">Plain card inside a panel</div>
              <div class="panel panel--accent panel--tight">Player panel (blue bar)</div>
              <div class="panel panel--boss panel--tight">Boss panel (coral bar)</div>
            </div>
          </section>

          <section class="panel">
            <h3 class="panel__title">Buttons</h3>
            <div class="col" style="align-items: flex-start">
              <button class="btn btn--primary">Primary</button>
              <button class="btn">Default</button>
              <button class="btn btn--ghost">Ghost (Back)</button>
              <button class="btn btn--danger">Danger</button>
              <button class="btn" disabled>Disabled</button>
              <button class="btn btn--sm">Small</button>
            </div>
          </section>

          <section class="panel">
            <h3 class="panel__title">Bars</h3>
            <div class="col">
              <span class="muted">Energy</span>
              <div class="bar bar--energy bar--thick" style="--value: 0.72">
                <span class="bar__fill"></span><span class="bar__label">43 / 60</span>
              </div>
              <span class="muted">Boss health</span>
              <div class="bar bar--boss bar--thick" style="--value: 0.4">
                <span class="bar__fill"></span><span class="bar__label">56 / 140</span>
              </div>
              <span class="muted">Charge (animated)</span>
              <div class="bar bar--charge" data-demo-charge style="--value: 0">
                <span class="bar__fill" style="transition: none"></span>
              </div>
            </div>
          </section>

          <section class="panel">
            <h3 class="panel__title">Chips and tooltips</h3>
            <div class="row" style="flex-wrap: wrap">
              <span class="chip">Year 1</span>
              <span class="chip chip--accent" tabindex="0" data-tip="Write Code: damage 3 + 1.2 x Skill.">Hover me</span>
              <span class="chip chip--boss" tabindex="0" data-tip="Ghosted: deals 4 damage.">Boss attack</span>
            </div>
          </section>

          <section class="panel">
            <h3 class="panel__title">Colours</h3>
            <div class="col">
              ${SWATCHES.map(([v, label]) => `<div class="kit-swatch"><i style="background: var(${v})"></i>${label} <span class="faint">${v}</span></div>`).join('')}
            </div>
          </section>

          <section class="panel">
            <h3 class="panel__title">Backgrounds</h3>
            <p class="muted" style="margin-bottom: var(--sp-3)">Placeholder colours, dimmed behind the panels. Real images arrive in Stage 8.</p>
            <div class="row" style="flex-wrap: wrap; gap: var(--sp-2)">
              ${BACKGROUNDS.map((b) => `<button class="btn btn--sm" data-bg="${b}">${b}</button>`).join('')}
            </div>
          </section>
        </div>
      </div>
    `;

    root.querySelector('[data-action="back"]').addEventListener('click', () => showScreen('title'));

    root.querySelectorAll('[data-bg]').forEach((btn) =>
      btn.addEventListener('click', () => {
        document.body.dataset.bg = btn.dataset.bg;
      }),
    );

    // Fill the demo charge bar over 2 seconds, then loop (the player's 2.0s timer).
    const charge = root.querySelector('[data-demo-charge]');
    let start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = ((now - start) / 2000) % 1;
      charge.style.setProperty('--value', t.toFixed(3));
      frame = requestAnimationFrame(tick);
    });

    // Cleanup: stop the animation when leaving this screen.
    return () => cancelAnimationFrame(frame);
  },
};
