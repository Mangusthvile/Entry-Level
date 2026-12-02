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
import { createState, newRun, DEFAULT_CHOICES } from '../state.js';
import { skillById } from '../engine/skills.js';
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
  if (d.type) choices.type = d.type;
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
  newRun(toChoices(d));
  return true;
}

// One row per stat: the number and where it comes from.
export function statRows(d, stats = previewStats(d)) {
  const interest = interestOf(d);
  const finance = financeOf(d);
  const type = typeOf(d);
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
      const bits = data.startingStats[s.key] ? [`${data.startingStats[s.key]} base`] : [];
      const fromType = type?.attributes?.[s.key];
      const fromInterest = interest?.startBonus[s.key];
      if (fromType) bits.push(`${signed(fromType)} from ${type.title}`);
      if (fromInterest) bits.push(`${signed(fromInterest)} from ${interest.name}`);
      why = bits.join(', ') || 'base';
    }
    return { key: s.key, label: statLabel(s.key), value, why, fromChoice: Boolean(interest?.startBonus[s.key] || type?.attributes?.[s.key]) };
  });
}

// Time and money each college year.
export function yearRows(d) {
  const f = financeOf(d);
  if (!f) {
    return [
      { key: 'time', label: 'Time', value: '?', why: 'pick finances' },
      { key: 'money', label: 'Bills', value: '?', why: 'pick finances' },
    ];
  }
  return [
    { key: 'time', label: 'Time', value: data.college.timePerYear, why: 'the same for everyone' },
    {
      key: 'money',
      label: 'Bills',
      value: moneyText(f.bill),
      why: f.moneyPerYear ? `due each year; family sends ${signedMoney(f.moneyPerYear)}` : 'due each year; nothing from family',
    },
  ];
}

// The finance card's last line: how the bills get paid.
export function jobNote(tier) {
  const net = tier.moneyPerYear - tier.bill;
  if (net >= 0) return 'Family covers the bills.';
  if (tier.moneyPerYear > 0) return 'Family covers part of the bills.';
  return `You pay the bills yourself: about ${Math.ceil(tier.bill / 2)} Time of work a year.`;
}

// The five boss slots. Boss 5 is a list of both options until an interest is picked.
export function ladderSlots(d) {
  const interest = interestOf(d);
  return [...data.sharedLadder, interest ? interest.finalBoss : data.interests.map((i) => i.finalBoss)];
}

// A type's starting attributes, in the watch's order (all six, 0s included).
export function typeAttributes(t) {
  return data.attributes.map((a) => ({ key: a.key, label: a.label, value: t.attributes[a.key] ?? 0 }));
}

// A type's starting skills, as data entries (name, icon, general effects).
// Hidden conditions and event odds are never shown in the creator (design document).
export function typeSkills(t) {
  return t.skills.map(skillById);
}

// Types grouped for the 4x4 grid: [{ group, types: [4 types] }, ...]
export function typeRows() {
  return data.personalityGroups.map((g) => ({
    group: g,
    types: data.personalityTypes.filter((t) => t.group === g.id),
  }));
}
