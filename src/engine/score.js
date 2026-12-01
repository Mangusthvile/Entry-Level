/*
  The score ledger (Version 1.1). No browser code, so the simulator can use it.

  record(s, 'graduated', 'GPA ...') adds one line to s.score. Version 1.8 turns
  the lines into points; until then nothing on screen reads them.
*/

import { data } from '../data/index.js';

const KNOWN = new Set(data.scoreLines.map((l) => l.id));

// Where in the run a line happened: "college 2" or "round 3".
function when(s) {
  if (s.phase === 'college') return `college ${s.college.year}`;
  if (s.phase === 'career') return `round ${s.career.bossIndex + 1}`;
  return s.phase;
}

export function record(s, id, detail = '') {
  if (!KNOWN.has(id)) throw new Error(`Unknown score line "${id}" (data/score.js).`);
  if (!s.score) s.score = [];
  s.score.push({ id, detail, when: when(s) });
}

// Lines for each attribute that went up in an applied effect ({ knowledge: 1 }).
export function recordAttributeGains(s, applied, detail = '') {
  for (const a of data.attributes) {
    for (let i = 0; i < (applied[a.key] ?? 0); i++) record(s, 'attributeUp', `${a.label}${detail ? `, ${detail}` : ''}`);
  }
}
