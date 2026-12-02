/*
  The High Scores table (Version 1.8; design document "High Score Records").
  Saved in a file in the game's own folder, saves/high-scores.json (the user:
  keep them even after an update or a restart), through the local server
  (scripts/saves-plugin.js). A copy also stays in the browser (localStorage):
  the built site has no server, and the copy fills in if the file can't be
  reached. The run itself is never saved.

  Every run that reaches an ending is offered to the table, won or lost (the
  design: "players who fail the game still receive a final Score"). The best
  HIGH_SCORES_KEPT stay. Each entry is one run, so two players who pick the same
  name keep their own entries.

    loadHighScores()         once at the start: read the file into the table (the first
                             time in a browser, its older runs move into the file too)
    highScores()             the table, best first
    onHighScoresChange(fn)   fn() when the table changes (the file arrived, a run was added)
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
const FILE_URL = 'api/high-scores'; // scripts/saves-plugin.js
const MOVED_KEY = 'entryLevel.highScoresMoved'; // this browser's old runs went into the file once
const kept = () => data.score.highScoresKept;
const valid = (list) => (Array.isArray(list) ? list.filter((e) => Number.isFinite(e?.score) && typeof e?.name === 'string') : []);
const order = (a, b) => b.score - a.score || String(a.date).localeCompare(String(b.date));

function readBrowser() {
  try { return valid(JSON.parse(localStorage.getItem(KEY))); } catch { return []; }
}

// The table while the game runs: the browser's copy until the file has been read.
let table = readBrowser().sort(order);
const listeners = new Set();

export function onHighScoresChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Keep the table: in the game, in the browser, and in saves/high-scores.json.
function write(list) {
  table = [...list].sort(order).slice(0, kept());
  try { localStorage.setItem(KEY, JSON.stringify(table)); } catch { /* private window: the file still has it */ }
  fetch(FILE_URL, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(table) })
    .catch(() => { /* no local server (the built site): the browser's copy is all there is */ });
  for (const fn of listeners) fn();
}

// The file and the browser's copy together, each run once (by its id), best first.
function merge(a, b) {
  const seen = new Map();
  for (const e of [...a, ...b]) if (!seen.has(e.id)) seen.set(e.id, e);
  return [...seen.values()].sort(order).slice(0, kept());
}

export async function loadHighScores() {
  try {
    const res = await fetch(FILE_URL);
    if (!res.ok) return;
    const fromFile = valid(await res.json());
    // Once only: runs this browser kept before the saves folder existed move into
    // the file. After that the file decides, so a cleared table stays cleared even
    // if another browser still has an old copy.
    let moved = false;
    try { moved = localStorage.getItem(MOVED_KEY) === 'yes'; localStorage.setItem(MOVED_KEY, 'yes'); } catch { /* fine */ }
    const both = moved ? fromFile.sort(order) : merge(fromFile, table);
    if (!moved && both.length !== fromFile.length) write(both);
    else {
      table = both;
      try { localStorage.setItem(KEY, JSON.stringify(table)); } catch { /* fine */ }
      for (const fn of listeners) fn();
    }
  } catch {
    // No local server (the built site): keep the browser's copy.
  }
}

export function highScores() {
  return [...table];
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
  write([...before, entry]);
  const list = highScores();
  const rank = list.findIndex((e) => e.id === entry.id) + 1 || null;
  const answer = { entry, rank, newHigh: rank === 1 && entry.score > 0, best, table: list };
  saved.set(s.runId, answer);
  return answer;
}

export function clearHighScores() {
  write([]);
}
