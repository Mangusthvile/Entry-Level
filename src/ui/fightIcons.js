/*
  Icons for the fight screen. Since the fight now uses the main game's
  workspace look (changed 2026-11-30), these are the same Lucide outline icons
  as everywhere else (src/ui/icons.js). This file only maps fight names
  (skill ids, item ids, 'boss', 'star'...) onto them.

  Use:  ficon('writeCode')  or  ficon('rubberDuck', 'icon--lg')
*/

import { data } from '../data/index.js';
import { icon } from './icons.js';

const NAMES = {
  // stats
  charisma: 'charisma', knowledge: 'knowledge', experience: 'experience', discipline: 'discipline',
  creativity: 'creativity', adaptability: 'adaptability', projects: 'projects', grades: 'grades',
  energy: 'energy', money: 'money',
  // everything else the fight shows
  info: 'info', skull: 'skull', lock: 'lock', boss: 'boss', avatar: 'user', star: 'star', clock: 'time',
  play: 'play', fast: 'fast-forward', skip: 'skip-forward', warning: 'alert', trophy: 'trophy',
  heal: 'heart', stall: 'hourglass', flag: 'flag', done: 'circle-check', todo: 'circle', log: 'message-square',
};
// Skills, items and battle actions (Version 1.6) use the Lucide name in their data entry.
for (const a of [...data.skills, ...data.items, ...data.actions]) NAMES[a.id] = a.icon;

export function ficon(name, size = '') {
  const lucide = NAMES[name];
  if (!lucide) throw new Error(`No fight icon named "${name}". Add it in src/ui/fightIcons.js.`);
  return icon(lucide, size);
}
