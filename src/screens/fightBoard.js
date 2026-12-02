/*
  The fight screen's layout (Stage 5), in the main game's workspace look.
  Picked on 2026-11-30 from six boards in the Fight Lab: board 1 "Top meter",
  with the meter moved into the scene as plain text over a thin line.

  Three rows:
    top    which boss this is, the ladder, the fight clock
    board  the scene picture (where this fight happens), with the meter and
           the opponent's next move drawn over its top as plain text and thin
           lines, no boxes; the "what happened" log down the right
    tray   everything of yours, along the bottom: the "you" panel with the
           stat watch, Energy, your charge bar, a seat for your Teammate (only
           if you have one), your battle actions and the skills helping them
           (three layouts to compare in Version 1.6: TRAYS), items, speed and Continue

  You don't have a card on the board: only the opponent is on it.

  view = { f, s, sc (the boss's scene from data/scenes.js), you, ladder,
         actions (fightParts actionViews), helpers (fightParts helperViews) }.
  The live parts use the data- attributes listed in src/ui/fightParts.js.
  Styles: src/styles/fight.css.
*/

import { data } from '../data/index.js';
import { ficon } from '../ui/fightIcons.js';
import { escapeHtml } from '../ui/format.js';
import { youCard } from '../ui/youPanel.js';
import { ladderSteps, itemTokens, fitsText } from '../ui/fightParts.js';

const h = escapeHtml;

// ---------------------------------------------------------------- the board

// The meter is the boss's health counted upward, so its size changes the same way.
function meterTip(f, sc) {
  const changes = f.healthChanges.map((c) => `${c.name} ${c.pct > 0 ? '+' : ''}${c.pct}%`).join(', ');
  return `${sc.meter} fills as you make progress. It is full at ${f.foe.maxHealth}` +
    (changes ? ` (normally ${f.boss.health}; ${changes}).` : '.');
}

/*
  Everything drawn over the top of the scene, with no box around it:
    - the meter: a line of text, and a thin line under it that fills
    - under that, in small text: what the opponent does next (with a short
      line that fills until it happens), and what counts extra in this fight
  Pointing at the "Next" text explains the attack.
*/
function meter(view) {
  const { f, sc } = view;
  return `
    <div class="fs-meter">
      <div class="fs-meter__head" data-tip="${h(meterTip(f, sc))}" data-tip-pos="below">
        <b>${h(sc.meter)}</b>
        <span class="fs-meter__stages">${sc.stages.map((st, i) => `${i ? '<i>→</i>' : ''}<span data-stage="${i}">${h(st)}</span>`).join('')}</span>
        <span class="fs-meter__pct" data-text="progress"></span>
      </div>
      <div class="fs-meter__line" data-bar="progress"><i></i><span></span></div>
      <div class="fs-next">
        <span class="fs-next__what" data-tipbind="charging" data-tip="" data-tip-pos="below" tabindex="0">Next: <b data-text="bossNext"></b></span>
        <span class="fs-next__line" data-bar="cBoss"><i></i></span>
        <span class="fs-next__weak" data-tip="How much this challenge counts your actions. The engine picks the action that adds most here." data-tip-pos="below">${h(fitsText(f))}</span>
      </div>
    </div>`;
}

function board(view) {
  return `
    <div class="fs-board">
      <div class="fs-scene" style="--scene: url('/assets/scenes/${view.sc.picture}.webp')" data-pop="boss" data-act-flash="boss">
        ${meter(view)}
        <div class="fs-centre">
          <button class="btn btn--primary btn--lg fs-start" data-act="start">${ficon('play')} Start</button>
          <div class="fs-banner" data-text="banner" aria-live="polite"></div>
          <div class="fs-status"><span data-text="coffee"></span><span data-text="blocked"></span></div>
        </div>
      </div>
      <aside class="panel panel--tight fs-logpanel">
        <h3 class="panel__title">what happened</h3>
        <div class="fs-log" data-log data-max="12" data-bubble-class="fs-line" aria-live="polite"></div>
      </aside>
    </div>`;
}

// ---------------------------------------------------------------- top and tray

// The tray layouts being compared (Version 1.6). Kept between fights.
export const TRAYS = ['Tiles', 'List', 'Queue'];
export const pick = { tray: 1, why: 1 };

function topBar(view) {
  const { f, sc } = view;
  const steps = ladderSteps(view.ladder);
  return `
    <header class="fs-top">
      <div class="fs-top__boss"><span class="fs-top__n">Boss ${f.boss.number}</span><b>${h(f.boss.name)}</b><span class="faint">vs ${h(sc.opponent.toLowerCase())}</span></div>
      <div class="ladder" aria-label="The boss ladder">${steps.map((st, i) => `
        ${i ? '<span class="ladder__link"></span>' : ''}<span class="ladder__step is-${st.state}" data-tip="${h(st.tip)}" data-tip-pos="below" tabindex="0">${st.n}</span>`).join('')}
      </div>
      <div class="pt__versions fs-versions"><span>Tray</span>${TRAYS.map((n, i) => `<button class="${pick.tray === i + 1 ? 'is-on' : ''}" data-tray="${i + 1}" data-tip="${n}" data-tip-pos="below">${i + 1}</button>`).join('')}</div>
      <span class="fs-top__clock">${ficon('clock')}<span data-text="clock">0.0 s</span></span>
    </header>`;
}

// Energy, your charge bar and what your next turn will be, and the Teammate's seat.
// queue: tray 3 shows "coming up" (your next six attacks) in place of "Next".
function bars(f, { queue = false } = {}) {
  return `
        <div class="fs-bars">
          <div class="fs-gauge fs-gauge--energy" data-pop="player" data-act-flash="player">
            <span class="fs-gauge__label">${ficon('energy')} Energy <b data-text="energy"></b></span>
            <div class="bar bar--energy bar--thick" data-bar="energy"><span class="bar__fill"></span></div>
          </div>
          ${queue ? `
          <div class="fs-gauge t3q">
            <span class="t3q__label">coming up</span>
            <div class="t3q__list" data-queue></div>
            <div class="bar bar--charge" data-bar="cPlayer"><span class="bar__fill"></span></div>
          </div>` : `
          <div class="fs-gauge">
            <span class="fs-gauge__label">Next: <b data-text="next"></b></span>
            <div class="bar bar--charge" data-bar="cPlayer"><span class="bar__fill"></span></div>
          </div>`}
          ${f.teammate ? `
          <div class="fs-gauge fs-gauge--mate" data-tip="Your Teammate works on its own timer, every ${data.fight.teammateInterval} s. They come with your Teamwork skill.">
            <span class="fs-gauge__label">${ficon('teammate')} <b data-text="mateNext"></b></span>
            <div class="bar bar--charge bar--mate" data-bar="cMate"><span class="bar__fill"></span></div>
          </div>` : ''}
        </div>`;
}

const kindOf = (a) => (a.kind === 'guard' || a.kind === 'recover' ? 'support' : a.kind);
// A small arrow when this boss counts the action extra (up) or less (down).
const fitMark = (v) => (v.fit > 1 ? `<i class="fs-fit is-up" title="x${v.fit} here">▲</i>` : v.fit < 1 ? `<i class="fs-fit is-down" title="x${v.fit} here">▼</i>` : '');
// Many helping skills (more than 6) show as icons only; their numbers stay in the tooltips.
const dense = (view) => (view.helpers.length > 6 ? 'is-dense' : '');
const live = (v) => `data-action="${v.action.id}" data-tip="${h(v.tip)}" tabindex="0" style="--every: ${v.action.every ?? 1}"`;

// 1 Tiles: one row of square tiles (icon, number, name, the skill under it),
// with the helping skills as small icon chips at the end.
function tray1(view) {
  const tiles = view.actions.map((v) => `
      <div class="t1 t1--${kindOf(v.action)}" data-state="${v.state}" ${live(v)}>
        ${fitMark(v)}
        <span class="t1__ico">${ficon(v.action.id, 'icon--lg')}</span>
        <span class="t1__val" data-val>${h(v.badge)}</span>
        <small>${h(v.action.name)}</small>
        <em>${h(v.from)}</em>
        <span class="t1__cool"><i data-cool></i></span>
      </div>`).join('');
  const helpers = view.helpers.map((x) => `
      <div class="t1h ${x.off ? 'is-off' : ''}" data-helper="${x.id}" data-tip="${h(x.tip)}" tabindex="0">${ficon(x.icon)}<b data-val>${h(x.badge)}</b></div>`).join('');
  return `
      <section class="fs-mine fs-mine--1 panel panel--tight panel--accent">
        ${bars(view.f)}
        <div class="t1row">${tiles}${helpers ? `<div class="t1helpers ${dense(view)}" aria-label="Skills helping">${helpers}</div>` : ''}</div>
      </section>`;
}

// 2 List: the bars stacked on the left; the actions as a two-column list of
// rows (name, the skill behind it, how this boss counts it, the number); the
// helping skills as one line of icons and numbers underneath. Inter for names.
function tray2(view) {
  const rows = view.actions.map((v) => `
      <div class="t2 t2--${kindOf(v.action)}" data-state="${v.state}" ${live(v)}>
        <span class="t2__ico">${ficon(v.action.id)}</span>
        <span class="t2__name">${h(v.action.name)}<small>${h(v.from)}${v.fit !== 1 ? ` <span class="${v.fit > 1 ? 'up' : 'down'}">${v.fit > 1 ? '▲' : '▼'}${v.fit}</span>` : ''}</small></span>
        <b class="t2__val" data-val>${h(v.badge)}</b>
        <span class="t2__cool"><i data-cool></i></span>
      </div>`).join('');
  const helpers = view.helpers.map((x) => `<span class="${x.off ? 'is-off' : ''}" data-helper="${x.id}" data-tip="${h(x.tip)}" tabindex="0">${ficon(x.icon)}<b data-val>${h(x.badge)}</b></span>`).join('');
  return `
      <section class="fs-mine fs-mine--2 panel panel--tight panel--accent">
        <div class="t2bars">${bars(view.f)}</div>
        <div class="t2main">
          <div class="t2list">${rows}</div>
          ${helpers ? `<div class="t2helpers ${dense(view)}"><i>also helping</i>${helpers}</div>` : ''}
        </div>
      </section>`;
}

// 3 Queue: "coming up", the attacks of your next six turns as a strip of
// chips (filled in live) where "Next" was, and every action you have as a
// round badge whose ring shows how soon it is ready again; the helping skills
// as a small grid. Fredoka for the labels.
function tray3(view) {
  const badges = view.actions.map((v) => `
      <div class="t3 t3--${kindOf(v.action)}" data-state="${v.state}" ${live(v)}>
        <span class="t3__ring"><i data-cool></i>${fitMark(v)}<span class="t3__ico">${ficon(v.action.id)}</span></span>
        <b data-val>${h(v.badge)}</b>
        <small>${h(v.action.name)}</small>
      </div>`).join('');
  const helpers = view.helpers.map((x) => `<span class="t3h ${x.off ? 'is-off' : ''}" data-helper="${x.id}" data-tip="${h(x.tip)}" tabindex="0">${ficon(x.icon)}<b data-val>${h(x.badge)}</b></span>`).join('');
  return `
      <section class="fs-mine fs-mine--3 panel panel--tight panel--accent">
        ${bars(view.f, { queue: true })}
        <div class="t3main">
          <div class="t3badges">${badges}</div>
          ${helpers ? `<div class="t3helpers ${dense(view)}">${helpers}</div>` : ''}
        </div>
      </section>`;
}

const TRAY_HTML = [tray1, tray2, tray3];

// The middle of the tray, in the layout picked at the top (1 to 3).
export function trayMine(view) {
  return TRAY_HTML[pick.tray - 1](view);
}

function tray(view) {
  const { f, you } = view;
  return `
    <footer class="fs-tray fs-tray--${pick.tray}">
      ${youCard({ name: you.name, lines: [`<i>${h(you.code)}</i> ${h(you.title)}`, `${h(you.interest)} · ${h(you.finance)}`], note: 'Point at the watch for your stats', extraClass: 'fs-you' })}

      ${trayMine(view)}

      <section class="fs-side panel panel--tight">
        <div class="fs-items" data-items data-token-class="fs-token">${itemTokens(f, 'fs-token')}</div>
        <div class="fs-ctrl">
          <div class="fs-speed" role="group" aria-label="Speed">
            <button class="btn btn--sm is-on" data-act="speed1" data-tip="Normal speed">${ficon('play')}1x</button>
            <button class="btn btn--sm" data-act="speed2" data-tip="Twice as fast">${ficon('fast')}2x</button>
            <button class="btn btn--sm btn--danger" data-act="skip" data-tip="Jump to the end of the fight">${ficon('skip')}Skip</button>
          </div>
          <button class="btn btn--primary fs-continue" data-act="continue" data-sound="none" data-tip="See why it went the way it did">Continue</button>
        </div>
      </section>
    </footer>`;
}

// The whole screen.
export function fightLayout(view) {
  return `
    <div class="fight fs">
      ${topBar(view)}
      ${board(view)}
      ${tray(view)}
    </div>`;
}
