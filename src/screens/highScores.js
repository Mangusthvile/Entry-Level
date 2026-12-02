/*
  The High Scores screen (Version 1.8; design document "High Score Records"),
  from the title screen and the ending. The ten best runs (src/ui/highScores.js,
  kept in saves/high-scores.json): name, portrait, personality, finances,
  interest, ending, the stars for each boss, and the final Score.

  Layout "Podium", picked by the user from three in the Showcase (the others
  were a Table and a List with the picked run as a card): the top three as cards
  on steps, first in the middle and tallest, in Fredoka; places 4 to 10 in two
  columns under them.

    params: { back: 'title' | 'ending' | 'showcase', sample: [entries] (the Showcase's made-up runs) }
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

const financeName = (id) => byId(data.financeTiers, id)?.name ?? '';
const interestName = (id) => byId(data.interests, id)?.name ?? '';
const who = (e) => [e.type, financeName(e.finance), interestName(e.interest)].filter(Boolean).join(' · ');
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

export const highScoresScreen = {
  bg: 'title',
  watch: false,

  render(root, params = {}) {
    const back = params.back ?? 'title';
    const sample = params.sample ?? null;
    let asking = false;

    const draw = () => {
      const list = sample ?? highScores();
      const body = list.length
        ? podium(list)
        : `<p class="hs-empty">${icon('trophy')} No runs yet. Finish a run, won or lost, and it lands here.</p>`;
      root.innerHTML = `
        <div class="hs">
          <div class="hs-top">
            <button class="btn btn--ghost btn--sm" data-hs="back" data-sound="back" data-autofocus>← ${back === 'ending' ? 'Back to your review' : back === 'showcase' ? 'Back to the Showcase' : 'Title'}</button>
            <h1>${icon('trophy')} High Scores</h1>
            <span class="faint">${sample ? 'Made-up runs, to show the layout.' : `The ${data.score.highScoresKept} best runs, kept in the game's saves folder. Nothing leaves this computer.`}</span>
            ${!sample && list.length ? `<button class="btn btn--ghost btn--sm hs-clear ${asking ? 'is-asking' : ''}" data-hs="clear">${icon('trash-2')} ${asking ? 'Sure? Click again to clear' : 'Clear the table'}</button>` : ''}
          </div>
          <div class="hs-body">${body}</div>
        </div>`;
    };
    draw();

    const onClick = (e) => {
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
