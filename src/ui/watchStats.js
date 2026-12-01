/*
  The watch's stats view: what shows when you point at the watch.

  From the user's sketch: an Energy arc around the screen that is open at the
  bottom, with Energy now at its left end and max Energy at its right end (the
  green drains from the left as Energy drops), "ENERGY" curved along the top,
  Money under it, and the six attributes in two columns.

  Every piece is placed from src/data/watchLayout.js, measured from the centre of
  the round screen, so the layout is symmetrical by construction.

  Use:  statsHtml(stats, changes)        the HTML for the stats view
*/

import { icon } from './icons.js';
import { moneyText, signedMoney } from './format.js';
import { ATTRIBUTES } from '../data/stats.js';
import { WATCH_LAYOUT } from '../data/watchLayout.js';

export const ARC_RADIUS = 138.5; // the middle of the 8-wide arc

// A point on a circle: angle in degrees clockwise from the top.
function at(radius, degrees) {
  const a = (degrees * Math.PI) / 180;
  return `${(radius * Math.sin(a)).toFixed(2)} ${(-radius * Math.cos(a)).toFixed(2)}`;
}

const place = (p) => `--x:${p.x};--y:${p.y};--s:${p.size}`;

/*
  stats    state.stats (money may be '?' on the creator before finances are picked)
  changes  { knowledge: 1, money: -2 } to mark what just changed
*/
export function statsHtml(stats, changes = {}, layout = WATCH_LAYOUT) {
  const delta = (key, cls = '') => {
    const n = changes[key];
    if (!n) return '';
    const text = key === 'money' ? signedMoney(n) : `${n > 0 ? '+' : ''}${n}`;
    return `<em class="${cls} ${n < 0 ? 'is-neg' : ''}">${text}</em>`;
  };
  const money = typeof stats.money === 'number' ? moneyText(stats.money) : '$0';
  const pct = stats.maxEnergy > 0 ? Math.max(0, Math.min(1, stats.energy / stats.maxEnergy)) : 0;

  // The arc runs from its right end, over the top, to its left end. The green
  // part starts at the right end, so its LEFT end moves as Energy changes.
  const half = 180 - layout.arc.gap / 2;
  const arc = `M ${at(ARC_RADIUS, half)} A ${ARC_RADIUS} ${ARC_RADIUS} 0 1 0 ${at(ARC_RADIUS, -half)}`;
  const r = -layout.energyLabel.y; // the label's circle
  const labelPath = `M ${at(r, -80)} A ${r} ${r} 0 0 1 ${at(r, 80)}`;

  return `
    <div class="wst">
      <svg class="wst__arc" viewBox="-148.5 -148.5 297 297" aria-hidden="true">
        <path class="wst__track" d="${arc}" pathLength="100" />
        <path class="wst__fill" d="${arc}" pathLength="100" stroke-dasharray="${(pct * 100).toFixed(2)} 100" />
        <path id="wst-label-path" d="${labelPath}" fill="none" />
        <text class="wst__label" data-piece="energyLabel" font-size="${layout.energyLabel.size}">
          <textPath href="#wst-label-path" startOffset="50%" text-anchor="middle">ENERGY</textPath>
        </text>
      </svg>
      <div class="wpiece wst__end ${changes.energy ? 'is-changed' : ''}" data-piece="energyNow" style="${place(layout.energyNow)}" aria-label="Energy now">
        <b>${stats.energy}</b>${delta('energy', 'wst__after')}
      </div>
      <div class="wpiece wst__end wst__end--max ${changes.maxEnergy ? 'is-changed' : ''}" data-piece="energyMax" style="${place(layout.energyMax)}" aria-label="Max Energy">
        ${delta('maxEnergy', 'wst__before')}<b>${stats.maxEnergy}</b>
      </div>
      <div class="wpiece wst__money ${changes.money ? 'is-changed' : ''}" data-piece="money" style="${place(layout.money)}" aria-label="Money">
        ${icon('money')}<b>${money}</b>${delta('money', 'wst__after')}
      </div>
      ${ATTRIBUTES.map((a) => `
        <div class="wpiece wstat ${changes[a.key] ? 'is-changed' : ''}" data-piece="${a.key}" style="${place(layout[a.key])}">
          <span class="wstat__num"><b>${stats[a.key]}</b>${delta(a.key)}</span>
          <small>${a.label}</small>
        </div>`).join('')}
    </div>`;
}
