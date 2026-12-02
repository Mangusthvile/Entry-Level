/*
  The High Score System (Version 1.8). No browser code, so the simulator and
  `npm run check` can use it. The points and caps are in src/data/score.js.

    record(s, id, detail, { key, amount })   one line in s.score, with its points
    recordAttributeGains(s, applied, detail)  a line for each attribute that went up
    fightStars(s, fight)      1 to 3 for a win, from the round's Score (0 for a loss)
    recordFight(s, fight)     the fight's lines and its rating, after a win
    roundScore(s, n)          what round n earned so far
    finalScore(s)             everything, times the finances multiplier, 0 to 999,999
    scoreReport(s)            what the ending's Score Report shows

  Every line keeps its own points, worked out when it is written: a line past its
  cap is still written down (so you can see it happened) but is worth 0.
*/

import { data, byId } from '../data/index.js';

const S = () => data.score;
const lineDef = (id) => byId(S().lines, id);
const KNOWN = new Set(data.score.lines.map((l) => l.id));

// Where in the run a line happened: "college 2", "graduation", "round 3".
function when(s) {
  if (s.phase === 'college') return `college ${s.college.year}`;
  if (s.phase === 'career') return `round ${s.career.bossIndex + 1}`;
  return s.phase;
}
const roundOf = (s) => (s.phase === 'career' ? s.career.bossIndex + 1 : null);
const inCollege = (s) => s.phase === 'college' || s.phase === 'graduation';

// What one more line of `id` is worth right now (0 once its cap is reached).
export function pointsFor(s, id, { key = '', amount = 1, period = when(s) } = {}) {
  const def = lineDef(id);
  const value = Math.round(def.perUnit ? def.points * amount : def.points);
  if (!def.cap) return value;
  const same = (s.score ?? []).filter((l) =>
    l.id === id && l.points !== 0 &&
    (def.capPer === 'key' ? l.key === key : def.capPer === 'period' ? l.when === period : true));
  return same.length < def.cap ? value : 0;
}

export function record(s, id, detail = '', { key = '', amount = 1 } = {}) {
  if (!KNOWN.has(id)) throw new Error(`Unknown score line "${id}" (data/score.js).`);
  if (!s.score) s.score = [];
  const points = pointsFor(s, id, { key, amount });
  const line = { id, detail, key, when: when(s), round: roundOf(s), college: inCollege(s), points };
  s.score.push(line);
  return line;
}

// Lines for each attribute that went up in an applied effect ({ knowledge: 1 }).
// Each attribute counts up to its cap (data/score.js), so studying the same thing
// over and over stops paying.
export function recordAttributeGains(s, applied, detail = '') {
  for (const a of data.attributes) {
    for (let i = 0; i < (applied[a.key] ?? 0); i++) record(s, 'attributeUp', `${a.label}${detail ? `, ${detail}` : ''}`, { key: a.key });
  }
}

// A skill you earned: exceptional ones are worth more. Each skill counts once.
export function recordSkill(s, skill) {
  record(s, S().rareSkills.includes(skill.id) ? 'skillGainedRare' : 'skillGained', skill.name, { key: skill.id });
}

// ---------------------------------------------------------------- rounds and stars

export function roundScore(s, n) {
  return (s.score ?? []).filter((l) => l.round === n).reduce((sum, l) => sum + l.points, 0);
}

// The lines a won fight adds: the win, the Energy left (%), the seconds under par.
export function fightLines(f) {
  if (f.result !== 'won') return [];
  const pct = Math.round((100 * f.player.energy) / f.player.maxEnergy);
  const quick = Math.max(0, Math.round(S().parSeconds - f.time));
  return [
    { id: 'bossBeaten', detail: f.boss.name, amount: 1 },
    { id: 'fightEnergy', detail: `${pct}% Energy left`, amount: pct },
    { id: 'fightSpeed', detail: `${Math.round(f.time)} s`, amount: quick },
  ];
}

// Stars from a round's Score (before the rating's own bonus).
export function starsForRound(n, points) {
  const bar = S().roundStars.find((r) => r.round === n) ?? S().roundStars.at(-1);
  return points >= bar.exceptional ? 3 : points >= bar.great ? 2 : 1;
}

// The round's Score with this fight counted, and its stars. For a fight not yet
// written down (the "why" card is built before career.finishFight records it).
export function fightRating(s, f) {
  const n = s.career.bossIndex + 1;
  if (f.result !== 'won') return { round: n, points: roundScore(s, n), stars: 0 };
  const period = `round ${n}`;
  const extra = fightLines(f).reduce((sum, l) => sum + pointsFor(s, l.id, { amount: l.amount, period }), 0);
  const points = roundScore(s, n) + extra;
  return { round: n, points, stars: starsForRound(n, points) };
}
export const fightStars = (s, f) => fightRating(s, f).stars;

// After a win: the fight's lines, then the rating's bonus. Returns the stars.
export function recordFight(s, f) {
  const stars = fightStars(s, f);
  for (const l of fightLines(f)) record(s, l.id, l.detail, { amount: l.amount });
  if (stars === 3) record(s, 'ratingExceptional', f.boss.name);
  if (stars === 2) record(s, 'ratingGreat', f.boss.name);
  return stars;
}

// ---------------------------------------------------------------- the final Score

export const rawScore = (s) => (s.score ?? []).reduce((sum, l) => sum + l.points, 0);
export const multiplierOf = (s) => S().multiplier[s.character.finance] ?? 1;

export function finalScore(s) {
  return Math.min(S().max, Math.max(0, Math.round(rawScore(s) * multiplierOf(s))));
}

/*
  What the Score Report shows:
    { final, raw, multiplier, college, rounds: [{ n, boss, points, stars }],
      completion, bonuses: [{ id, label, points, count }], deductions: [...] }
  bonuses: the biggest kinds of points, most first; deductions: every kind of minus.
*/
export function scoreReport(s) {
  const lines = s.score ?? [];
  const sum = (list) => list.reduce((n, l) => n + l.points, 0);
  const rounds = s.career.ladder.map((boss, i) => ({
    n: i + 1,
    boss,
    points: sum(lines.filter((l) => l.round === i + 1)),
    stars: s.career.stars[i] ?? 0,
    reached: Boolean(s.career.results?.[i]) || i < s.career.bossIndex,
  }));
  const groups = {};
  for (const l of lines) {
    if (!l.points) continue;
    const g = (groups[l.id] ??= { id: l.id, label: lineDef(l.id).label, points: 0, count: 0 });
    g.points += l.points;
    g.count += 1;
  }
  const all = Object.values(groups);
  return {
    final: finalScore(s),
    raw: rawScore(s),
    multiplier: multiplierOf(s),
    college: sum(lines.filter((l) => l.college)),
    rounds,
    completion: sum(lines.filter((l) => l.id === 'gameCompleted')),
    bonuses: all.filter((g) => g.points > 0).sort((a, b) => b.points - a.points),
    deductions: all.filter((g) => g.points < 0).sort((a, b) => a.points - b.points),
  };
}

// The final ending a Score gives (data/endings.js FINAL_ENDINGS, by minScore).
export function endingForScore(score) {
  return [...data.finalEndings].sort((a, b) => b.minScore - a.minScore).find((e) => score >= e.minScore) ?? null;
}
