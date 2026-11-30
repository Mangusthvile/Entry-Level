/*
  Small helpers for turning data into text on screen.

  Use:
    formatEffect({ portfolio: 1 })            -> 'Portfolio +1'
    formatEffect({ skill: 1, maxEnergy: -3 }) -> 'Skill +1, Max Energy -3'
    escapeHtml('<b>Sam</b>')                  -> '&lt;b&gt;Sam&lt;/b&gt;'
*/

import { STATS, MAX_ENERGY, COUNTERS } from '../data/stats.js';

// Every key an effect can use, with the name the player sees.
const LABELS = Object.fromEntries(
  [...STATS, MAX_ENERGY, ...COUNTERS].map((s) => [s.key, s.label]),
);

export function statLabel(key) {
  return LABELS[key] ?? key;
}

// "+1" or "-3" (and "+0" for zero).
export function signed(n) {
  return n < 0 ? `${n}` : `+${n}`;
}

export function formatEffect(effect) {
  return Object.entries(effect)
    .map(([key, amount]) => `${statLabel(key)} ${signed(amount)}`)
    .join(', ');
}

// Text the player typed (like their name) must go through this before it is
// put into innerHTML. Otherwise typing "<b>" would turn into real HTML.
export function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
