/*
  The Score Report on the ending (Version 1.8; design document "Final Score
  Interface"). Layout "Reveal first", picked by the user from three in the
  Showcase (the others were a Side column beside the report card and a paper
  Receipt on a tab): the ending opens on the Score alone, huge digits in
  Fredoka over a dark screen, a tile for college and each round, the biggest
  bonuses and deductions as chips, then "See your review". The review's
  "Your Score" button opens it again.

  It shows the design's list: the final Score (six digits, counted up
  from 000,000), the finances multiplier, the College Score, each round's Score
  and stars, the biggest bonuses and deductions, and your best earlier Score. A
  new high score gets a glow and its own sound.

    scoreView(s, saved)                the numbers it draws
    scoreHtml(view)                    its HTML
    countUp(root, view, { instant })   count the digits up, then the high-score moment
                                       (instant: show the Score at once, no sound)
  Styles: src/styles/score.css.
*/

import { data, byId } from '../data/index.js';
import { scoreReport } from '../engine/score.js';
import { icon } from './icons.js';
import { escapeHtml } from './format.js';
import { starText } from './prepParts.js';
import { play } from './sound.js';

const h = escapeHtml;

// 512340 -> "512,340"; 4200 -> "004,200" (always six digits, as the design asks).
export const sixDigits = (n) => String(Math.max(0, Math.round(n))).padStart(6, '0').replace(/(\d{3})(\d{3})$/, '$1,$2');
const num = (n) => `${n < 0 ? '-' : ''}${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const signed = (n) => `${n > 0 ? '+' : ''}${num(n)}`;
const lineIcon = (id) => byId(data.score.lines, id)?.icon ?? 'star';

/*
  What the report draws:
    { final, raw, multiplier, finance, college, rounds: [{ n, boss, points, stars, reached }],
      completion, bonuses, deductions, best, rank, newHigh, kept }
*/
export function scoreView(s, saved) {
  const rep = scoreReport(s);
  return {
    ...rep,
    finance: byId(data.financeTiers, s.character.finance)?.name ?? '',
    bossName: (id) => byId(data.bosses, id)?.name ?? id,
    best: saved?.best ?? null,
    rank: saved?.rank ?? null,
    newHigh: Boolean(saved?.newHigh),
    kept: data.score.highScoresKept,
  };
}

// "Your best before: 488,200" / "Your first run under this name"; "Rank 2 of 10".
function bestLine(v) {
  const best = v.best === null ? 'Your first run under this name.' : `Your best before: ${num(v.best)}.`;
  const rank = v.rank ? `High Scores: #${v.rank} of ${v.kept}.` : `Not in the top ${v.kept} this time.`;
  return `${best} ${rank}`;
}

const multText = (v) => `x${v.multiplier} ${v.finance}`;

// ---------------------------------------------------------------- the report

export function scoreHtml(v) {
  const tiles = [
    { ic: 'graduation-cap', label: 'College', pts: v.college },
    ...v.rounds.map((r) => ({ ic: 'swords', label: `Round ${r.n}`, sub: v.bossName(r.boss), pts: r.points, stars: r.stars, off: !r.reached })),
    { ic: 'crown', label: 'Beat all five', pts: v.completion, off: !v.completion },
  ];
  const chips = (items, cls) => items.map((g) => `<span class="sr2__chip ${cls}">${icon(lineIcon(g.id))} ${h(g.label)} <b>${signed(g.points)}</b></span>`).join('');
  return `
    <div class="sr2" data-score>
      <div class="sr2__inner">
        <small class="sr2__kicker">Final Score</small>
        <div class="sr2__digits" data-digits aria-label="Final Score ${sixDigits(v.final)}">000,000</div>
        <div class="sr2__new">${icon('party-popper')} New high score!</div>
        <p class="sr2__mult">${num(v.raw)} points <span>${h(multText(v))}</span></p>
        <div class="sr2__tiles">
          ${tiles.map((t, i) => `
            <div class="sr2__tile ${t.off ? 'is-off' : ''}" style="--d:${i * 90}ms">
              ${icon(t.ic)}
              <b>${h(t.label)}</b>
              ${t.sub ? `<small>${h(t.sub)}</small>` : ''}
              <span class="sr2__pts">${t.off ? 'Never got here' : num(t.pts)}</span>
              ${t.stars ? starText(t.stars) : ''}
            </div>`).join('')}
        </div>
        <div class="sr2__chips">
          ${chips(v.bonuses.slice(0, 4), 'is-plus')}
          ${chips(v.deductions.slice(0, 2), 'is-minus')}
        </div>
        <p class="sr2__best">${h(bestLine(v))}</p>
        <button class="btn btn--primary btn--lg" data-score-done data-autofocus>See your review ${icon('arrow-right')}</button>
      </div>
    </div>`;
}

// ---------------------------------------------------------------- the count-up

/*
  Count the digits from 000,000 to the final Score (about 2.4 s, slowing down at
  the end), ticking quietly. Then, for a new high score, the glow and the sound.
  Returns a function that stops it (when the screen closes).
*/
export function countUp(root, v, { ms = 2400, instant = false } = {}) {
  const box = root.querySelector('[data-score]');
  const out = root.querySelector('[data-digits]');
  if (!box || !out) return () => {};
  const show = (n) => { out.textContent = sixDigits(n); };
  if (instant) {
    show(v.final);
    box.classList.add('is-counted', ...(v.newHigh ? ['is-newhigh'] : []));
    return () => {};
  }
  let raf = 0;
  let lastTick = 0;
  let stopped = false;
  const t0 = performance.now();
  const step = (now) => {
    if (stopped) return;
    const p = Math.min(1, (now - t0) / ms);
    const eased = 1 - (1 - p) ** 3;
    show(v.final * eased);
    if (now - lastTick > 90 && p < 1) { play('tick'); lastTick = now; }
    if (p < 1) raf = requestAnimationFrame(step);
    else done();
  };
  const done = () => {
    show(v.final);
    box.classList.add('is-counted');
    if (v.newHigh) {
      box.classList.add('is-newhigh');
      play('highScore');
      setTimeout(() => !stopped && play('win'), 260);
    }
  };
  raf = requestAnimationFrame(step);
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
  };
}
