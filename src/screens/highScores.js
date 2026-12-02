/*
  The High Scores screen (Version 1.8; design document "High Score Records"),
  from the title screen and the ending. The ten best runs played in this browser
  (src/ui/highScores.js): name, personality, finances, interest, ending, the
  stars for each boss, and the final Score.

  Three numbered versions wait for the user's pick in the Showcase; until then
  the title screen opens version 1.
    1 Table          one row per run, every column, Inter with a monospace Score
    2 Podium         the top three as cards on steps (Fredoka), 4 to 10 in a list under them
    3 List + detail  ranks and Scores down the left; the picked run as a full card on the right

    params: { back: 'title' | 'ending', style: 1-3, sample: [entries] (the Showcase's made-up runs) }
  Styles: src/styles/score.css.
*/

import { data, byId } from '../data/index.js';
import { showScreen } from '../ui/router.js';
import { escapeHtml } from '../ui/format.js';
import { icon } from '../ui/icons.js';
import { avatarHtml } from '../ui/portrait.js';
import { starText } from '../ui/prepParts.js';
import { highScores, clearHighScores, onHighScoresChange } from '../ui/highScores.js';
import { sixDigits } from '../ui/scoreReport.js';

const h = escapeHtml;

export const HIGH_SCORE_STYLES = { 1: 'Table', 2: 'Podium', 3: 'List + detail' };
let style = 1;
export const highScoreStyle = () => style;
export function setHighScoreStyle(n) {
  if (HIGH_SCORE_STYLES[n]) style = Number(n);
}

const financeName = (id) => byId(data.financeTiers, id)?.name ?? '';
const interestName = (id) => byId(data.interests, id)?.name ?? '';
const who = (e) => [e.type, financeName(e.finance), interestName(e.interest)].filter(Boolean).join(' · ');
const date = (e) => new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const endClass = (e) => (e.ending?.kind === 'won' ? `is-${e.ending.id ?? 'won'}` : 'is-lost');

// Stars for each of the five bosses: ★★☆ for a win, a skull where the run ended, a dash after.
function bossStars(e) {
  return Array.from({ length: 5 }, (_, i) => {
    const n = e.stars?.[i] ?? 0;
    if (n) return `<span class="hs-st">${starText(n)}</span>`;
    const endedHere = i === (e.stars?.length ?? 0) && ['lost', 'rent'].includes(e.ending?.kind);
    return `<span class="hs-st is-none">${endedHere ? icon('skull') : '–'}</span>`;
  }).join('');
}

// ---------------------------------------------------------------- 1 Table

function table(list) {
  return `
    <table class="hs1">
      <thead><tr><th>#</th><th>Name</th><th>Who</th><th>Ending</th><th>Bosses 1 to 5</th><th class="hs-num">Score</th><th>When</th></tr></thead>
      <tbody>
        ${list.map((e, i) => `
          <tr class="${i === 0 ? 'is-top' : ''}">
            <td class="hs-rank">${i + 1}</td>
            <td><span class="hs-name">${avatarHtml(e.avatar, 'hs-av')}${h(e.name)}</span></td>
            <td class="hs-who">${h(who(e))}</td>
            <td><span class="hs-end ${endClass(e)}">${h(e.ending?.short ?? '')}</span></td>
            <td><span class="hs-stars">${bossStars(e)}</span></td>
            <td class="hs-num"><b>${sixDigits(e.score)}</b></td>
            <td class="hs-when">${date(e)}</td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

// ---------------------------------------------------------------- 2 Podium

function podium(list) {
  const card = (e, place) => (e ? `
    <div class="hs2__card hs2__card--${place}">
      <span class="hs2__place">${icon(place === 1 ? 'crown' : 'medal')} ${place}</span>
      ${avatarHtml(e.avatar, 'hs2__av')}
      <b class="hs2__name">${h(e.name)}</b>
      <small>${h(who(e))}</small>
      <span class="hs2__score">${sixDigits(e.score)}</span>
      <span class="hs-end ${endClass(e)}">${h(e.ending?.short ?? '')}</span>
      <span class="hs-stars">${bossStars(e)}</span>
    </div>` : `<div class="hs2__card hs2__card--${place} is-empty"><span class="hs2__place">${place}</span><small>Nobody yet</small></div>`);
  return `
    <div class="hs2">
      <div class="hs2__steps">${card(list[1], 2)}${card(list[0], 1)}${card(list[2], 3)}</div>
      <ol class="hs2__rest" start="4">
        ${list.slice(3).map((e) => `
          <li><span class="hs-name">${avatarHtml(e.avatar, 'hs-av')}${h(e.name)}</span><small>${h(e.ending?.short ?? '')}</small><b>${sixDigits(e.score)}</b></li>`).join('')}
      </ol>
    </div>`;
}

// ---------------------------------------------------------------- 3 List + detail

function detail(e, i) {
  const ladder = [...data.sharedLadder, byId(data.interests, e.interest)?.finalBoss];
  const bosses = ladder.map((id) => byId(data.bosses, id)?.name ?? 'The final boss');
  return `
    <article class="hs3__card">
      <header>
        ${avatarHtml(e.avatar, 'hs3__av')}
        <div><small>#${i + 1} · ${date(e)}</small><h2>${h(e.name)}</h2><span>${h(who(e))}</span></div>
      </header>
      <div class="hs3__score"><small>Final Score</small><b>${sixDigits(e.score)}</b></div>
      <p class="hs-end ${endClass(e)}">${icon(e.ending?.kind === 'won' ? 'trophy' : 'skull')} ${h(e.ending?.kind === 'won' ? e.ending.title : e.ending?.short ?? '')}</p>
      <ol class="hs3__bosses">
        ${bosses.map((name, b) => `<li><span>${h(name)}</span>${(e.stars?.[b] ?? 0) ? starText(e.stars[b]) : `<small>${b === (e.stars?.length ?? 0) && ['lost', 'rent'].includes(e.ending?.kind) ? 'Ended here' : '–'}</small>`}</li>`).join('')}
      </ol>
    </article>`;
}

function listDetail(list, pick) {
  return `
    <div class="hs3">
      <ol class="hs3__list">
        ${list.map((e, i) => `
          <li><button class="hs3__row ${i === pick ? 'is-on' : ''}" data-hs-pick="${i}">
            <span class="hs-rank">${i + 1}</span><span class="hs3__nm">${h(e.name)}</span><b>${sixDigits(e.score)}</b>
          </button></li>`).join('')}
      </ol>
      ${detail(list[pick], pick)}
    </div>`;
}

// ---------------------------------------------------------------- the screen

export const highScoresScreen = {
  bg: 'title',
  watch: false,

  render(root, params = {}) {
    const back = params.back ?? 'title';
    const n = Number(params.style ?? style);
    const sample = params.sample ?? null;
    let pick = 0;
    let asking = false;

    const draw = () => {
      const list = sample ?? highScores();
      const body = !list.length
        ? `<p class="hs-empty">${icon('trophy')} No runs yet. Finish a run, won or lost, and it lands here.</p>`
        : n === 1 ? table(list) : n === 2 ? podium(list) : listDetail(list, Math.min(pick, list.length - 1));
      root.innerHTML = `
        <div class="hs hs--v${n}">
          <div class="hs-top">
            <button class="btn btn--ghost btn--sm" data-hs="back" data-sound="back" data-autofocus>← ${back === 'ending' ? 'Back to your review' : back === 'showcase' ? 'Back to the Showcase' : 'Title'}</button>
            <h1>${icon('trophy')} High Scores</h1>
            <span class="faint">The ${data.score.highScoresKept} best runs, kept in the game's saves folder. Nothing leaves this computer.</span>
            ${sample ? `<span class="end-pick">High Scores ${Object.keys(HIGH_SCORE_STYLES).map((k) => `<button class="btn btn--sm ${Number(k) === n ? 'btn--primary' : ''}" data-hs-style="${k}">${k}</button>`).join('')}</span>`
              : list.length ? `<button class="btn btn--ghost btn--sm hs-clear ${asking ? 'is-asking' : ''}" data-hs="clear">${icon('trash-2')} ${asking ? 'Sure? Click again to clear' : 'Clear the table'}</button>` : ''}
          </div>
          <div class="hs-body">${body}</div>
        </div>`;
    };
    draw();

    const onClick = (e) => {
      const p = e.target.closest('[data-hs-pick]');
      if (p) { pick = Number(p.dataset.hsPick); draw(); return; }
      const st = e.target.closest('[data-hs-style]');
      if (st) return showScreen('highScores', { ...params, style: Number(st.dataset.hsStyle) });
      const act = e.target.closest('[data-hs]')?.dataset.hs;
      if (act === 'back') showScreen(back);
      else if (act === 'clear') {
        if (asking) { clearHighScores(); asking = false; } else asking = true;
        draw();
      } else if (asking) { asking = false; draw(); }
    };
    root.addEventListener('click', onClick);
    // The saved file can arrive after the screen opened (the first second of a visit).
    const off = sample ? () => {} : onHighScoresChange(draw);
    return () => {
      off();
      root.removeEventListener('click', onClick);
    };
  },
};
