/*
  The Score Report on the ending (Version 1.8; design document "Final Score
  Interface"). Three numbered versions wait for the user's pick in the
  Showcase; until then the ending uses version 1.

    1 Side column   the report card on the left, a Score column on the right:
                    six digit boxes (JetBrains Mono), each part with its Lucide icon
    2 Reveal first  the ending opens on the Score alone: huge digits (Fredoka),
                    tiles for college and each round, then "See your review"
    3 Receipt       a "Score" tab on the report card: a paper receipt in
                    monospace, dotted lines to the numbers, no icons

  Every version shows the design's list: the final Score (six digits, counted up
  from 000,000), the finances multiplier, the College Score, each round's Score
  and stars, the biggest bonuses and deductions, and your best earlier Score. A
  new high score gets a glow and its own sound.

    scoreStyle() / setScoreStyle(n)    which version the ending shows
    scoreView(s, saved)                the numbers every version draws
    scoreHtml(n, view)                 the version's HTML (v3: the receipt only)
    countUp(root, view)                count the digits up, then the high-score moment
  Styles: src/styles/score.css.
*/

import { data, byId } from '../data/index.js';
import { scoreReport } from '../engine/score.js';
import { icon } from './icons.js';
import { escapeHtml } from './format.js';
import { starText } from './prepParts.js';
import { play } from './sound.js';

const h = escapeHtml;

export const SCORE_STYLES = { 1: 'Side column', 2: 'Reveal first', 3: 'Receipt' };
let style = 1;
export const scoreStyle = () => style;
export function setScoreStyle(n) {
  if (SCORE_STYLES[n]) style = Number(n);
}

// 512340 -> "512,340"; 4200 -> "004,200" (always six digits, as the design asks).
export const sixDigits = (n) => String(Math.max(0, Math.round(n))).padStart(6, '0').replace(/(\d{3})(\d{3})$/, '$1,$2');
const num = (n) => `${n < 0 ? '-' : ''}${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const signed = (n) => `${n > 0 ? '+' : ''}${num(n)}`;
const lineIcon = (id) => byId(data.score.lines, id)?.icon ?? 'star';

/*
  What every version draws:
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
const roundLabel = (v, r) => `${r.n}. ${v.bossName(r.boss)}`;

// ---------------------------------------------------------------- 1 Side column

function html1(v) {
  const digits = sixDigits(0).split('').map((c) => (c === ',' ? '<i>,</i>' : '<b>0</b>')).join('');
  const parts = [
    { ic: 'graduation-cap', label: 'College', pts: v.college },
    ...v.rounds.map((r) => ({ ic: 'swords', label: roundLabel(v, r), pts: r.points, stars: r.stars, off: !r.reached })),
    { ic: 'crown', label: 'Beat all five', pts: v.completion, off: !v.completion },
  ];
  const list = (items, cls) => items.map((g) => `<li class="${cls}">${icon(lineIcon(g.id))}<span>${h(g.label)}${g.count > 1 ? ` <small>x${g.count}</small>` : ''}</span><b>${signed(g.points)}</b></li>`).join('');
  return `
    <aside class="sr1" data-score>
      <header class="sr1__head"><small>Score report</small><span class="sr1__new">${icon('sparkles')} New high score</span></header>
      <div class="sr1__digits" data-digits aria-label="Final Score ${sixDigits(v.final)}">${digits}</div>
      <p class="sr1__mult">${num(v.raw)} <span>${h(multText(v))}</span> = ${num(v.final)}${v.raw * v.multiplier > data.score.max ? ' (the most there is)' : ''}</p>
      <ul class="sr1__parts">
        ${parts.map((p) => `<li class="${p.off ? 'is-off' : ''}">${icon(p.ic)}<span>${h(p.label)}${p.stars ? ` ${starText(p.stars)}` : ''}</span><b>${p.off ? '–' : num(p.pts)}</b></li>`).join('')}
      </ul>
      <h3>Biggest bonuses</h3>
      <ul class="sr1__list">${list(v.bonuses.slice(0, 4), 'is-plus')}</ul>
      ${v.deductions.length ? `<h3>Deductions</h3><ul class="sr1__list">${list(v.deductions.slice(0, 2), 'is-minus')}</ul>` : ''}
      <p class="sr1__best">${h(bestLine(v))}</p>
    </aside>`;
}

// ---------------------------------------------------------------- 2 Reveal first

function html2(v) {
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

// ---------------------------------------------------------------- 3 Receipt

function html3(v) {
  const row = (label, value, cls = '') => `<li class="${cls}"><span>${h(label)}</span><i></i><b>${value}</b></li>`;
  const stars = (n) => (n ? ` ${'*'.repeat(n)}${'.'.repeat(3 - n)}` : '');
  return `
    <div class="sr3" data-score>
      <div class="sr3__paper">
        <header><b>ENTRY LEVEL</b><span>SCORE RECEIPT</span></header>
        <div class="sr3__cols">
          <ul class="sr3__rows">
            ${row('COLLEGE', num(v.college))}
            ${v.rounds.map((r) => row(`ROUND ${r.n}${stars(r.stars)}`, r.reached ? num(r.points) : '--')).join('')}
            ${row('BEAT ALL FIVE', v.completion ? num(v.completion) : '--')}
            ${row('SUBTOTAL', num(v.raw), 'is-sub')}
            ${row(multText(v).toUpperCase(), `x${v.multiplier.toFixed(2)}`)}
          </ul>
          <ul class="sr3__rows sr3__rows--items">
            <li class="sr3__cap">BONUSES</li>
            ${v.bonuses.slice(0, 5).map((g) => row(`${g.label.toUpperCase()}${g.count > 1 ? ` x${g.count}` : ''}`, signed(g.points))).join('')}
            ${v.deductions.length ? '<li class="sr3__cap">DEDUCTIONS</li>' : ''}
            ${v.deductions.slice(0, 3).map((g) => row(`${g.label.toUpperCase()}${g.count > 1 ? ` x${g.count}` : ''}`, signed(g.points), 'is-minus')).join('')}
          </ul>
        </div>
        <div class="sr3__total"><span>TOTAL</span><b data-digits aria-label="Final Score ${sixDigits(v.final)}">000,000</b></div>
        <p class="sr3__new">*** NEW HIGH SCORE ***</p>
        <p class="sr3__best">${h(bestLine(v).toUpperCase())}</p>
      </div>
    </div>`;
}

export function scoreHtml(n, v) {
  return { 1: html1, 2: html2, 3: html3 }[n](v);
}

// ---------------------------------------------------------------- the count-up

// Put a number in a counter: its six digit boxes (version 1) or its text.
export function fillDigits(out, n) {
  const text = sixDigits(n);
  const boxes = out.querySelectorAll('b');
  if (boxes.length) text.replace(',', '').split('').forEach((d, i) => { boxes[i].textContent = d; });
  else out.textContent = text;
}

/*
  Count the digits from 000,000 to the final Score (about 2.4 s, slowing down at
  the end), ticking quietly. Then, for a new high score, the glow and the sound.
  Returns a function that stops it (when the screen closes).
*/
export function countUp(root, v, { ms = 2400 } = {}) {
  const box = root.querySelector('[data-score]');
  const out = root.querySelector('[data-digits]');
  if (!box || !out) return () => {};
  const show = (n) => fillDigits(out, n);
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
