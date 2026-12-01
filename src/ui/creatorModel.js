/*
  Character creator logic, shared by every creator layout.
  No HTML here: just "choices so far -> what to show".

  A draft holds the choices made so far. Nothing starts picked (null), except
  the portrait, which starts as the starter one so the page can be skipped:
    { name: '', avatar: {...}, interest: null, finance: null, type: null }   // type = 'ISTJ'

  The preview numbers come from createState() in state.js, the same function
  the real start uses, so the preview always matches what you get.
*/

import { data, byId } from '../data/index.js';
import { createState, newRun, lettersFromCode, DEFAULT_CHOICES } from '../state.js';
import { signed, signedMoney, moneyText, statLabel } from './format.js';
import { STARTER_AVATAR } from '../data/avatars.js';

export const NAME_MAX = 20;

export function newDraft() {
  return { name: '', avatar: JSON.parse(JSON.stringify(STARTER_AVATAR)), interest: null, finance: null, type: null };
}

// Blank (or only spaces) means "Player".
export function cleanName(name) {
  return name.trim().slice(0, NAME_MAX) || DEFAULT_CHOICES.name;
}

export const interestOf = (d) => (d.interest ? byId(data.interests, d.interest) : null);
export const financeOf = (d) => (d.finance ? byId(data.financeTiers, d.finance) : null);
export const typeOf = (d) => (d.type ? data.personalityTypes.find((t) => t.code === d.type) : null);

// Only the choices actually made (createState fills in the rest).
function toChoices(d) {
  const choices = { name: cleanName(d.name), avatar: d.avatar };
  if (d.interest) choices.interest = d.interest;
  if (d.finance) choices.finance = d.finance;
  if (d.type) choices.personality = lettersFromCode(d.type);
  return choices;
}

// Stats to show while choosing. createState() fills unpicked choices with
// defaults, so undo those: no interest yet = no interest bonus, no finances = "?".
export function previewStats(d) {
  const stats = { ...createState(toChoices(d)).stats };
  if (!d.interest) {
    for (const interest of data.interests) {
      for (const key of Object.keys(interest.startBonus)) stats[key] = data.startingStats[key];
    }
  }
  if (!d.finance) stats.money = '?';
  return stats;
}

// What is still to pick, in words. Empty list = ready to start.
export function missing(d) {
  const list = [];
  if (!d.interest) list.push('an interest');
  if (!d.finance) list.push('finances');
  if (!d.type) list.push('a personality');
  return list;
}

// Start the real run. Returns false if something is still missing.
export function startRun(d) {
  if (missing(d).length) return false;
  newRun({ ...toChoices(d), personality: lettersFromCode(d.type) });
  return true;
}

// One row per stat: the number and where it comes from.
export function statRows(d, stats = previewStats(d)) {
  const interest = interestOf(d);
  const finance = financeOf(d);
  return data.stats.map((s) => {
    let value = stats[s.key];
    let why;
    if (s.key === 'energy') {
      value = `${stats.energy}/${stats.maxEnergy}`;
      why = 'everyone starts full';
    } else if (s.key === 'money') {
      value = typeof value === 'number' ? moneyText(value) : value;
      why = finance ? `from ${finance.name}` : 'pick finances';
    } else {
      const base = data.startingStats[s.key] ?? 0;
      const bonus = interest?.startBonus[s.key];
      why = bonus ? `${base} base, ${signed(bonus)} from ${interest.name}` : 'base';
    }
    return { key: s.key, label: statLabel(s.key), value, why, fromChoice: Boolean(interest?.startBonus[s.key]) };
  });
}

// Free time and money each college year.
export function yearRows(d) {
  const f = financeOf(d);
  if (!f) {
    return [
      { key: 'time', label: 'Free time', value: '?', why: 'pick finances' },
      { key: 'money', label: 'Money', value: '?', why: 'pick finances' },
    ];
  }
  const job = f.lockedJob;
  return [
    { key: 'time', label: 'Free time', value: f.freeTime, why: job ? `${job.time} more go to your job` : 'all yours' },
    {
      key: 'money',
      label: 'Money',
      value: signedMoney(f.moneyPerYear + (job?.money ?? 0)),
      why: job ? `${signedMoney(f.moneyPerYear)}, plus ${signedMoney(job.money)} from your job` : 'from family or savings',
    },
  ];
}

// The finance card's job line, or '' for tiers without a job.
export function jobNote(tier) {
  const job = tier.lockedJob;
  return job ? `You also work a job. It takes ${job.time} more time each year and pays ${signedMoney(job.money)}.` : '';
}

// The five boss slots. Boss 5 is a list of both options until an interest is picked.
export function ladderSlots(d) {
  const interest = interestOf(d);
  return [...data.sharedLadder, interest ? interest.finalBoss : data.interests.map((i) => i.finalBoss)];
}

// Types grouped for the 4x4 grid: [{ group, types: [4 types] }, ...]
export function typeRows() {
  return data.personalityGroups.map((g) => ({
    group: g,
    types: data.personalityTypes.filter((t) => t.group === g.id),
  }));
}
