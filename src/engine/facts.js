/*
  Which fact to show (Version 1.10; design document, "Repetition and
  Presentation"): "The game should track which educational facts have already
  been displayed during the current playthrough. When multiple relevant facts
  are available, preference should be given to facts the player has not
  previously encountered."

  Everything that can show a fact lists the ones that fit it, best first
  (`facts` on events, activities, bosses, endings). The run remembers the ones
  it has shown in s.factsSeen.

    pickFact(s, ids)                 the first id not seen yet, now marked seen; null if all were seen
    pickFact(s, ids, { repeat: true })  the same, but falls back to the first id (the "why" card,
                                     which always has one)
    factView(id)                     { id, text, source, label, type, quote } for the screen
    factsOf(thing)                   the ids a thing names: `facts`, or an old single `fact`

  No browser code here, so the simulator and the checks can use it.
*/

import { data, byId } from '../data/index.js';

export function factsOf(thing) {
  if (!thing) return [];
  if (Array.isArray(thing)) return thing;
  if (Array.isArray(thing.facts)) return thing.facts;
  return thing.fact ? [thing.fact] : [];
}

export function pickFact(s, ids, { repeat = false } = {}) {
  const list = factsOf(ids).filter(Boolean);
  if (!list.length) return null;
  s.factsSeen ??= [];
  const fresh = list.find((id) => !s.factsSeen.includes(id));
  if (fresh) {
    s.factsSeen.push(fresh);
    return fresh;
  }
  return repeat ? list[0] : null;
}

export function factView(id) {
  const f = id ? byId(data.facts, id) : null;
  if (!f) return null;
  const src = byId(data.sources, f.source);
  return {
    id: f.id,
    text: f.text,
    source: src?.name ?? '',
    type: f.type,
    label: data.factTypes[f.type] ?? 'Did you know?',
    quote: f.type === 'quote',
  };
}
