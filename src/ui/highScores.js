/*
  The High Scores table (Version 1.8; design document "High Score Records").
  Saved in the browser (localStorage), like the settings and the mute button, so
  it is still there next visit. The run itself is never saved.

  Every run that reaches an ending is offered to the table, won or lost (the
  design: "players who fail the game still receive a final Score"). The best
  HIGH_SCORES_KEPT stay. Each entry is one run, so two players who pick the same
  name keep their own entries.

    highScores()             the table, best first
    saveRun(s)               add this run (once; a second call returns the same answer)
                             -> { entry, rank (1 = top, null = not kept), newHigh, best }
                                best: the best earlier Score under the same name (null if none)
    clearHighScores()        empty the table (the High Scores screen asks first)
    entryFor(s)              what an entry records about a run (also for the Showcase samples)
*/

import { data, byId } from '../data/index.js';
import { finalScore } from '../engine/score.js';
import { finalEnding } from '../engine/career.js';

const KEY = 'entryLevel.highScores';
const kept = () => data.score.highScoresKept;

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter((e) => Number.isFinite(e?.score)) : [];
  } catch {
    return [];
  }
}

function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private window: just don't remember */ }
}

const order = (a, b) => b.score - a.score || a.date.localeCompare(b.date);

export function highScores() {
  return read().sort(order);
}

// How a run ended, in a few words: "The Dream Job", "Lost at boss 2", "Failed college".
function endingOf(s) {
  if (s.college.failed) return { kind: 'college', title: data.collegeEndings[s.college.failed].title, short: 'Did not finish college' };
  if (s.career.failed) return { kind: 'rent', title: data.careerEndings[s.career.failed].title, short: `Rent, round ${s.career.bossIndex + 1}` };
  if (s.career.lostTo) {
    const boss = byId(data.bosses, s.career.lostTo);
    return { kind: 'lost', title: boss.name, short: `Lost at boss ${boss.number}` };
  }
  const e = finalEnding(s);
  return { kind: 'won', id: e?.id, title: e?.title ?? 'Beat all five', short: e?.title ?? 'Beat all five' };
}

export function entryFor(s) {
  return {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString(),
    name: s.character.name || 'Nameless',
    type: s.character.type ?? '',
    finance: s.character.finance,
    interest: s.character.interest,
    avatar: s.character.avatar ?? null,
    ending: endingOf(s),
    stars: [...(s.career.stars ?? [])],
    score: finalScore(s),
  };
}

// Runs already saved this visit (run id -> its answer), so going back to the
// ending screen (Credits, then back) doesn't add the same run twice.
const saved = new Map();

export function saveRun(s) {
  if (saved.has(s.runId)) return saved.get(s.runId);
  const before = highScores();
  const entry = entryFor(s);
  const sameName = before.filter((e) => e.name.toLowerCase() === entry.name.toLowerCase());
  const best = sameName.length ? Math.max(...sameName.map((e) => e.score)) : null;
  const list = [...before, entry].sort(order).slice(0, kept());
  write(list);
  const rank = list.indexOf(entry) + 1 || null;
  const answer = { entry, rank, newHigh: rank === 1 && entry.score > 0, best, table: list };
  saved.set(s.runId, answer);
  return answer;
}

export function clearHighScores() {
  write([]);
}
