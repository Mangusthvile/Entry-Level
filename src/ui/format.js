/*
  Small helpers for turning data into text on screen.

  Use:
    formatEffect({ projects: 1 })                 -> 'Projects +1'
    formatEffect({ knowledge: 1, maxEnergy: -3 }) -> 'Knowledge +1, Max Energy -3'
    formatEffect({ money: -2 })                   -> 'Money -$200'
    moneyText(12)                                 -> '$1.2K'
    escapeHtml('<b>Sam</b>')                  -> '&lt;b&gt;Sam&lt;/b&gt;'
*/

import { STATS, MAX_ENERGY, COUNTERS, MONEY_UNIT } from '../data/stats.js';
import { SKILLS } from '../data/skills.js';
import { ITEMS } from '../data/career.js';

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

// Money is kept in small numbers and shown in dollars (data/stats.js MONEY_UNIT):
// 3 -> "$300", 12 -> "$1.2K", 40 -> "$4K".
export function moneyText(n) {
  const dollars = Math.abs(n) * MONEY_UNIT;
  const text = dollars >= 1000 ? `$${(dollars / 1000).toFixed(1).replace(/\.0$/, '')}K` : `$${dollars}`;
  return n < 0 ? `-${text}` : text;
}

// "+$300" or "-$200".
export function signedMoney(n) {
  return n < 0 ? moneyText(n) : `+${moneyText(n)}`;
}

// The change to one key, as the screen shows it: "+2", or "+$300" for money.
export function signedFor(key, n) {
  return key === 'money' ? signedMoney(n) : signed(n);
}

export function formatEffect(effect) {
  return Object.entries(effect)
    .map(([key, amount]) => `${statLabel(key)} ${signedFor(key, amount)}`)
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

// News from a skill as a period begins (engine/skills.js periodStart, Version 1.9):
// "Scholarship Recipient: +$200", "Close Friendship: a friend checks in, Energy +9".
export function skillNewsText(n) {
  const name = SKILLS.find((k) => k.id === n.skill)?.name ?? n.skill;
  if (n.item) return `${name}: your mentor offers a call (a ${ITEMS.find((i) => i.id === n.item)?.name ?? n.item} in your bag)`;
  if (n.energy) return `${name}: a friend checks in, Energy ${signed(n.energy)}`;
  if (n.money) return `${name}: ${signedMoney(n.money)}`;
  return name;
}
