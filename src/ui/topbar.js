/*
  Top stat bar. Always shows the six stats (PLAN.md section 6).
  Call renderTopbar(stats) whenever stats change.
*/

import { icon } from './icons.js';
import { STATS } from '../data/stats.js';

// Labels and tooltips come from src/data/stats.js. Energy is drawn separately as a bar.
const STAT_ORDER = STATS.filter((s) => s.key !== 'energy');
const ENERGY = STATS.find((s) => s.key === 'energy');

const bar = () => document.getElementById('topbar');
let last = {};

export function setTopbarVisible(visible) {
  bar().hidden = !visible;
  // Forget old values when hidden so a fresh run doesn't flash every stat as "changed".
  if (!visible) last = {};
}

export function renderTopbar(stats) {
  const changed = (key) => last[key] !== undefined && last[key] !== stats[key];
  const energyPct = stats.maxEnergy > 0 ? stats.energy / stats.maxEnergy : 0;

  bar().innerHTML = `
    <div class="topbar__brand">Entry Level</div>
    <div class="topbar__stats">
      ${STAT_ORDER.map(
        (s) => `
        <div class="stat ${changed(s.key) ? 'is-changed' : ''}" data-tip="${s.tip}" data-tip-pos="below" tabindex="0">
          <span class="stat__icon">${icon(s.key)}</span>
          <span class="stat__label">${s.label}</span>
          <span class="stat__value">${stats[s.key]}</span>
        </div>`,
      ).join('')}
      <div class="stat stat--energy ${changed('energy') || changed('maxEnergy') ? 'is-changed' : ''}"
           data-tip="${ENERGY.tip}" data-tip-pos="below" tabindex="0">
        <span class="stat__icon" style="color: var(--energy)">${icon('energy')}</span>
        <span class="stat__label">${ENERGY.label}</span>
        <div class="bar bar--energy" style="--value: ${energyPct}"><span class="bar__fill"></span></div>
        <span class="stat__value">${stats.energy}/${stats.maxEnergy}</span>
      </div>
    </div>
  `;

  last = { ...stats };
}
