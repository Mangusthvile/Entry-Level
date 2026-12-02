/*
  How an event's replies and results read on the watch (Version 1.7). One place
  for the college screen (src/ui/collegeController.js) and the city
  (src/screens/prep.js), which used to build these each in their own way.

  Use:
    const { shown, replies } = replyViews(s, ev, act);   // for openWatchEvent (labels only: no effects)
    const out = college.chooseEvent(...);  return resultView(out);   // from choose()
    recurringText('payday', 'got', { money: 5 })   // "Your paycheck: +$500."
*/

import { data, byId } from '../data/index.js';
import { eventChoiceStatus, activityById, gradeLetter } from '../engine/college.js';
import { isConversation, nextStep } from '../engine/events.js';
import { formatEffect, moneyText } from './format.js';

// The replies of an event that you can pick. A reply you can't pick isn't
// drawn at all (the user, Version 1.7: "if you can't choose an option it
// shouldn't be visible"): one a skill or item you lack would unlock, one a
// hidden condition closes, one you can't afford or haven't the attribute for.
// `shown[n]` is the index in ev.choices of reply n.
export function replyViews(s, ev, act = null) {
  const shown = ev.choices.map((_, i) => i).filter((i) => eventChoiceStatus(s, ev, i, act).ok);
  const replies = shown.map((i) => {
    const st = eventChoiceStatus(s, ev, i, act);
    return {
      label: st.choice.label,
      ok: st.ok,
      why: st.why,
      // What a reply gives stays secret until you have chosen it (the user,
      // Version 1.7: "if you know what you're going to get, that's unrealistic").
      // A conversation shows it once its last reply is chosen.
      effectText: '',
      ignoredText: '',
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

/*
  One event on the watch, from its first message to its last (Version 1.7): an
  ordinary event has one choice; a conversation goes on while a reply has a
  `next` step. resolve(stepEvent, index) runs the engine (college.chooseEvent,
  career.chooseCareerEvent...) and returns its answer.
    const go = eventSession(s, ev, (e, i) => college.chooseEvent(s, e, i));
    openWatchEvent({ event: ev, replies: go.replies, conversation: go.conversation, choose: go.choose });
  go.last is the engine's answer to the last reply (for done()).
  What earlier steps changed is added up with the last step's "what happened".
*/
export function eventSession(s, first, resolve, act = null) {
  let ev = first;
  let view = replyViews(s, ev, act);
  const before = {}; // what earlier steps changed, added up: { charisma: 1 }
  const go = {
    conversation: isConversation(first),
    replies: view.replies,
    last: null,
    choose(n) {
      const i = view.shown[n];
      const out = resolve(ev, i);
      go.last = out;
      const next = out.success ? nextStep(ev, ev.choices[i]) : null;
      if (next) {
        for (const [k, v] of Object.entries(out.effect ?? {})) before[k] = (before[k] ?? 0) + v;
        ev = next;
        view = replyViews(s, ev, act);
        return { next: { lead: ev.lead, replies: view.replies } };
      }
      // The whole conversation's changes, added up (Charisma +1 then +2 is Charisma +3).
      const all = { ...before };
      for (const [k, v] of Object.entries(out.effect ?? {})) all[k] = (all[k] ?? 0) + v;
      return resultView({ ...out, effect: all });
    },
  };
  return go;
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
