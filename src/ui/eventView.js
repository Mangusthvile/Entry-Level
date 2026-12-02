/*
  How an event's replies and results read on the watch (Version 1.7). One place
  for the college screen (src/ui/collegeController.js) and the city
  (src/screens/prep.js), which used to build these each in their own way.

  Use:
    const { shown, replies } = replyViews(s, ev, act);   // for openWatchEvent
    const out = college.chooseEvent(...);  return resultView(out);   // from choose()
    recurringText('payday', 'got', { money: 5 })   // "Your paycheck: +$500."
*/

import { data, byId } from '../data/index.js';
import { eventChoiceStatus, activityById, gradeLetter } from '../engine/college.js';
import { formatEffect, moneyText } from './format.js';

// What a reply will do, as shown on its button. A skill or hidden condition is
// never mentioned; a project, an item, extra Time, a roll bonus and a roll are.
export function replyText(st) {
  const c = st.choice;
  const parts = [];
  if (c.time) parts.push(`Time -${c.time}`);
  if (c.rollBonus) parts.push(`Roll +${c.rollBonus}`);
  const fx = formatEffect(st.effect);
  if (fx) parts.push(fx);
  if (c.project) parts.push('a finished project');
  if (c.item) parts.push(byId(data.items, c.item).name);
  if (c.gradeBoost) parts.push(`your lowest grade +${c.gradeBoost}`);
  const text = parts.join(', ');
  // "roll d6+1 · needs 4 · Charisma +2": the roll is a blue chip, the rest as usual.
  if (st.roll) return [`roll d${st.roll.sides}${st.roll.bonus ? `+${st.roll.bonus}` : ''}`, `needs ${st.roll.atLeast}`, text].filter(Boolean).join(' · ');
  return text || 'Nothing changes';
}

// The replies of an event that can be seen (a reply unlocked by a skill you
// lack isn't drawn). `shown[n]` is the index in ev.choices of reply n.
export function replyViews(s, ev, act = null) {
  const shown = ev.choices.map((_, i) => i).filter((i) => eventChoiceStatus(s, ev, i, act).shown);
  const replies = shown.map((i) => {
    const st = eventChoiceStatus(s, ev, i, act);
    return {
      label: st.choice.label,
      ok: st.ok,
      why: st.why,
      effectText: replyText(st),
      ignoredText: formatEffect(st.ignored),
      ignoredBy: st.ignoredBy?.name,
      unlockedBy: st.unlockedBy,
      blocked: st.blocked,
    };
  });
  return { shown, replies };
}

// What a reply did, after choosing it.
function afterText(out) {
  const parts = [];
  if (out.mods?.time) parts.push(`Time -${out.mods.time}`);
  if (out.mods?.rollBonus) parts.push(`Roll +${out.mods.rollBonus}`);
  const fx = formatEffect(Object.fromEntries(Object.entries(out.effect).filter(([k, v]) => v && k !== 'projects' && k !== 'users')));
  if (fx) parts.push(fx);
  if (out.project) parts.push('a new project in your Inventory');
  if (out.item) parts.push(`${out.item.name} in your bag`);
  if (out.boosted) parts.push(`${activityById(out.boosted.id).name} is now ${gradeLetter(out.boosted.grade)}`);
  return parts.join(', ');
}

// The watch's "after" view of a reply (college.resolveEvent's answer).
export function resultView(out) {
  let rollText = '';
  if (out.die) {
    const sum = out.bonus ? `${out.die} + ${out.bonus} = ${out.die + out.bonus}` : `${out.die}`;
    rollText = `Rolled ${sum}. ${out.success ? out.choice.roll.win ?? 'It worked.' : out.choice.roll.lose ?? 'No luck.'}`;
  }
  return {
    die: out.die,
    success: out.success,
    rollText,
    effectText: afterText(out),
    ignoredText: formatEffect(out.ignored),
    fact: out.fact,
  };
}

// A recurring event's sentence, with its numbers filled in (money in $100s).
export function recurringText(id, key, vals = {}) {
  const r = byId(data.recurringEvents, id);
  return r.lines[key].replace(/\{(\w+)\}/g, (_, k) => (k === 'left' ? String(vals[k]) : moneyText(vals[k] ?? 0)));
}
export const recurringEvent = (id) => byId(data.recurringEvents, id);

// Family covered a required payment (the Family Assistance emergency).
// `helped` is what they sent, `left` how many more times they can.
export function familyText(helped, left) {
  if (left === Infinity) return recurringText('familyAssistance', 'always', { money: helped });
  if (left <= 0) return recurringText('familyAssistance', 'last', { money: helped });
  return recurringText('familyAssistance', 'some', { money: helped, left });
}
