/*
  The endings (Stage 6, PLAN.md section 10).

    Lose a fight      that boss's defeat ending: its title and advice line
                      (src/data/endings.js), and why that fight went wrong.
    Beat all five     one of three final endings, by the final Score (Version 1.8).

  Layout ("Report card", picked on 2026-11-30 from three in a Career Lab):
  one document, like a performance review. Your name and who you are, a stamp
  with the result, the ending's text, then a table with a row per boss: the
  result, how long it took, what carried you and what hurt you. That table is
  also the boss ladder. The fight you lost gets the full reasons; bosses you
  never reached are greyed out. Under it: the real salary numbers (Bureau of
  Labor Statistics) and the restart buttons.
  Styles: src/styles/career.css.
*/

import { data, byId } from '../data/index.js';
import * as career from '../engine/career.js';
import { finalScore } from '../engine/score.js';
import { state, personalityType } from '../state.js';
import { showScreen } from '../ui/router.js';
import { gpa, gpaOrNull } from '../engine/values.js';
import { icon } from '../ui/icons.js';
import { escapeHtml } from '../ui/format.js';
import { starText } from '../ui/prepParts.js';
import { run, restartSameCharacter, restartFresh } from '../ui/careerController.js';
import { saveRun } from '../ui/highScores.js';
import { SCORE_STYLES, scoreStyle, scoreView, scoreHtml, countUp, fillDigits } from '../ui/scoreReport.js';

const h = escapeHtml;
const money = (n) => `$${n.toLocaleString('en-US')}`;

// What this ending says: the stamp, the title and the text.
function endingView(s, whys) {
  const who = `${s.character.type ?? ''} ${personalityType(s)?.title ?? ''} · ${byId(data.interests, s.character.interest).name} · ${byId(data.financeTiers, s.character.finance).name}`;
  const base = { s, whys, who };

  // College ended the run: a GPA under 2.0, or a bill nobody could pay.
  if (s.college.failed) {
    const e = data.collegeEndings[s.college.failed];
    const f = data.facts.find((x) => x.id === e.fact);
    const fact = f ? ` Did you know? ${f.text} (${byId(data.sources, f.source).name})` : '';
    const where = `${data.college.yearNames[s.college.year - 1]} year, GPA ${gpaOrNull(s) === null ? 'none yet' : gpa(s).toFixed(2)}.`;
    return { ...base, whys: [], kind: 'defeat', stamp: e.stamp, title: e.title, text: `${e.text} ${where}${fact}` };
  }
  // The rent came due in the city and nobody could cover it (Version 1.5).
  if (s.career.failed) {
    const e = data.careerEndings[s.career.failed];
    const f = data.facts.find((x) => x.id === e.fact);
    const fact = f ? ` Did you know? ${f.text} (${byId(data.sources, f.source).name})` : '';
    return { ...base, kind: 'defeat', stamp: e.stamp, title: e.title, text: `${e.text} Round ${s.career.bossIndex + 1}.${fact}` };
  }
  if (s.career.lostTo) {
    const boss = byId(data.bosses, s.career.lostTo);
    const d = data.defeatEndings.find((e) => e.boss === boss.id);
    return { ...base, kind: 'defeat', stamp: `Ended at boss ${boss.number}`, title: d.title, text: d.advice };
  }
  const e = career.finalEnding(s) ?? data.finalEndings.at(-1);
  return { ...base, kind: 'final', stamp: `Score ${finalScore(s).toLocaleString('en-US')}`, title: e.title, text: e.text[s.character.interest] };
}

const carriedText = (w) => (w.carried ? `${w.carried.name} · ${w.carried.share}%` : 'Nothing');
const hurtText = (w) => (w.hurt ? `${w.hurt.name} · -${w.hurt.amount} Energy` : 'Nothing');

// One row per boss on the ladder: fought, lost, or never reached.
function rows(v) {
  const fought = new Map(v.whys.map((w) => [w.boss, w]));
  return v.s.career.ladder.map((id, i) => {
    const boss = byId(data.bosses, id);
    const w = fought.get(id);
    if (!w) return `<tr class="is-never"><td>${i + 1}</td><td>${h(boss.name)}</td><td colspan="4">Never got here</td></tr>`;
    const lost = w.result !== 'won';
    return `
      <tr class="${lost ? 'is-lost' : ''}">
        <td>${i + 1}</td>
        <td><b>${h(boss.name)}</b></td>
        <td>${lost ? `<span class="rc-ko">${icon('skull')} ${h(w.headline)}</span>` : starText(w.stars)}</td>
        <td>${w.seconds} s<small>Energy left ${w.energy}/${w.maxEnergy}</small></td>
        <td>${h(carriedText(w))}${lost && w.carried ? `<small>${h(w.carried.because)}</small>` : ''}</td>
        <td>${h(hurtText(w))}${lost && w.hurt?.helps[0] ? `<small>${h(w.hurt.helps[0])}</small>` : ''}</td>
      </tr>`;
  }).join('');
}

// The three salary numbers and the growth figure, with their source and the joke.
function salaryLine() {
  const S = data.salary;
  return `
    <p class="sal-line">
      <b>${money(S.low10)}</b> lowest 10% earn less · <b>${money(S.median)}</b> median · <b>${money(S.high10)}</b> highest 10% earn more
      · jobs +${S.growthPct}% projected, ${h(S.growthYears)}
      <small>${h(byId(data.sources, S.source).name)}, ${h(S.asOf)}. ${h(data.salaryJoke)}</small>
    </p>`;
}

// The hidden conditions, named at last (Version 1.7; ROADMAP.md section 4, point 3):
// what you still carried, and what you grew out of. Point at a name for how it clears.
function hiddenLine(s) {
  const def = (id) => byId(data.hiddenConditions, id);
  const tag = (id) => `<span class="rc-hid__name" data-tip="${h(def(id).description)} ${h(def(id).consequence)} Clears: ${h(def(id).clears)}">${h(def(id).name)}</span>`;
  const carried = s.hidden.map((x) => x.id);
  const grew = s.hiddenCleared.filter((id) => !carried.includes(id));
  if (!carried.length && !grew.length) return '';
  return `
    <p class="rc-hid">
      <b>Hidden conditions</b>
      ${carried.length ? `<span>Held you back: ${carried.map(tag).join(' ')}</span>` : '<span>Nothing held you back at the end.</span>'}
      ${grew.length ? `<span class="rc-hid__grew">Grew out of: ${grew.map(tag).join(' ')}</span>` : ''}
      <small>Point at one to see what it did and how it clears.</small>
    </p>`;
}

export const endingScreen = {
  bg: 'ending',
  watch: false,

  /*
    params (all optional):
      style    which Score Report version to show (1 to 3; default: the picked one)
      sample   { s, whys, saved }: a made-up finished run from the Showcase, not saved
  */
  render(root, params = {}) {
    const sample = params.sample ?? null;
    // A run that ended in college never started a career, so `run` is not set up yet.
    if (!sample && state.college.failed) Object.assign(run, { s: state, whys: [], after: null });
    const s = sample?.s ?? run.s;
    s.phase = 'ending';
    const v = endingView(s, sample?.whys ?? run.whys);
    // The run goes into the High Scores (once), won or lost (Version 1.8).
    const saved = sample ? sample.saved : saveRun(s);
    const n = Number(params.style ?? scoreStyle());
    const sv = scoreView(s, saved);
    const counted = !sample && countedRuns.has(s.runId); // back from Credits: no second count-up
    let tab = 'score'; // version 3's tabs

    const buttons = sample
      ? `<button class="btn btn--primary" data-end="showcase" data-sound="back" data-autofocus>← Back to the Showcase</button>
         <span class="end-pick">Score Report ${Object.keys(SCORE_STYLES).map((k) => `<button class="btn btn--sm ${Number(k) === n ? 'btn--primary' : ''}" data-end-style="${k}">${k}</button>`).join('')}</span>`
      : `<button class="btn btn--primary" data-end="same" data-autofocus data-tip="Same name, portrait, interest, finances and personality. College starts over.">${icon('restart')} Restart with same character</button>
         <button class="btn" data-end="fresh" data-tip="Make a new character">Restart</button>
         <button class="btn btn--ghost" data-end="scores">High Scores</button>
         <button class="btn btn--ghost" data-end="credits">Credits</button>
         <button class="btn btn--ghost" data-end="title" data-sound="back">Title</button>`;

    const review = `
          <p class="rc__verdict"><b>${h(v.title)}.</b> ${h(v.text)}</p>
          <table class="rc__table">
            <thead><tr><th>#</th><th>Boss</th><th>Result</th><th>Time</th><th>What carried you</th><th>What hurt you</th></tr></thead>
            <tbody>${rows(v)}</tbody>
          </table>
          ${hiddenLine(s)}`;

    root.innerHTML = `
      <div class="end is-${v.kind} end--v${n}">
        <article class="rc">
          <header class="rc__head">
            <div>
              <small>Career review</small>
              <h1>${h(s.character.name)}</h1>
              <span>${h(v.who)}</span>
            </div>
            ${n === 3 ? `<nav class="rc__tabs">
              <button class="btn btn--sm" data-tab="score">${icon('receipt-text')} Score</button>
              <button class="btn btn--sm" data-tab="review">${icon('list-ordered')} Review</button>
            </nav>` : ''}
            <div class="rc__stamp">${h(v.stamp)}</div>
          </header>
          ${n === 3 ? `<div class="rc__pane" data-pane="score">${scoreHtml(3, sv)}</div><div class="rc__pane" data-pane="review" hidden>${review}</div>` : review}
          <footer class="rc__foot">
            ${salaryLine()}
            <div class="end-btns">${buttons}</div>
          </footer>
        </article>
        ${n === 1 ? scoreHtml(1, sv) : ''}
        ${n === 2 && !counted ? scoreHtml(2, sv) : ''}
      </div>`;

    const showTab = (name) => {
      tab = name;
      root.querySelectorAll('[data-pane]').forEach((el) => { el.hidden = el.dataset.pane !== name; });
      root.querySelectorAll('[data-tab]').forEach((el) => el.classList.toggle('btn--primary', el.dataset.tab === name));
    };
    if (n === 3) showTab(counted ? 'review' : tab);

    // The count-up (once per run), then the high-score moment.
    let stop = () => {};
    if (!counted) stop = countUp(root, sv);
    else root.querySelector('[data-score]')?.classList.add('is-counted', ...(sv.newHigh ? ['is-newhigh'] : []));
    if (counted) root.querySelectorAll('[data-digits]').forEach((el) => fillDigits(el, sv.final));
    if (!sample) countedRuns.add(s.runId);

    const onClick = (e) => {
      const t = e.target.closest('[data-tab]');
      if (t) return showTab(t.dataset.tab);
      if (e.target.closest('[data-score-done]')) {
        stop();
        root.querySelector('.sr2')?.remove();
        root.querySelector('[data-end]')?.focus();
        return;
      }
      const st = e.target.closest('[data-end-style]');
      if (st) return showScreen('ending', { ...params, style: Number(st.dataset.endStyle) });
      const act = e.target.closest('[data-end]')?.dataset.end;
      if (act === 'same') restartSameCharacter();
      else if (act === 'fresh') restartFresh();
      else if (act === 'title') showScreen('title');
      else if (act === 'scores') showScreen('highScores', { back: 'ending' });
      else if (act === 'showcase') showScreen('showcase');
      else if (act === 'credits') showScreen('credits', { back: 'ending' });
    };
    root.addEventListener('click', onClick);
    return () => {
      stop();
      root.removeEventListener('click', onClick);
    };
  },
};

// Runs whose Score has been counted up already (going to Credits and back shows it at once).
const countedRuns = new Set(); // run ids
