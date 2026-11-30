/*
  The fight screen's layout (Stage 5), in the main game's workspace look.
  Picked on 2026-11-30 from six boards in the Fight Lab: board 1 "Top meter",
  with the meter moved into the scene as plain text over a thin line.

  Three rows:
    top    which boss this is, the ladder, the fight clock (and, in the lab,
           a strip to switch boss)
    board  the scene picture (where this fight happens), with the meter and
           the opponent's next move drawn over its top as plain text and thin
           lines, no boxes; the "what happened" log down the right
    tray   everything of yours, along the bottom: the "you" panel with the
           stat watch, Energy, your charge bar, a seat for your Teammate (only
           if you have one), your abilities, items, speed and Continue

  You don't have a card on the board: only the opponent is on it.

  view = { f, s, sc (the boss's scene from data/scenes.js), you, ladder, abilities }.
  The live parts use the data- attributes listed in src/ui/fightParts.js.
  Styles: src/styles/fight.css.
*/

import { data, byId } from '../data/index.js';
import { ficon } from '../ui/fightIcons.js';
import { escapeHtml } from '../ui/format.js';
import { youCard } from '../ui/youPanel.js';
import { ladderSteps, itemTokens } from '../ui/fightParts.js';

const h = escapeHtml;

// ---------------------------------------------------------------- the board

// "Write Code counts extra here (x1.25)"
function weakLine(boss) {
  const w = boss.weakTo;
  return w ? `${byId(data.abilities, w.ability).name} counts extra here (x${w.multiplier})` : '';
}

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
        <span class="fs-next__weak">${h(weakLine(f.boss))}</span>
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

function topBar(view, switcher) {
  const { f, sc } = view;
  const steps = ladderSteps(view.ladder);
  return `
    <header class="fs-top">
      <div class="fs-top__boss"><span class="fs-top__n">Boss ${f.boss.number}</span><b>${h(f.boss.name)}</b><span class="faint">vs ${h(sc.opponent.toLowerCase())}</span></div>
      <div class="ladder" aria-label="The boss ladder">${steps.map((st, i) => `
        ${i ? '<span class="ladder__link"></span>' : ''}<span class="ladder__step is-${st.state}" data-tip="${h(st.tip)}" data-tip-pos="below" tabindex="0">${st.n}</span>`).join('')}
      </div>
      <span class="fs-top__clock">${ficon('clock')}<span data-text="clock">0.0 s</span></span>
      ${switcher}
    </header>`;
}

function abilityCell(v) {
  return `
    <div class="fs-ab ${v.unlocked ? '' : 'is-locked'} fs-ab--${v.kind}" data-ability="${v.ab.id}" data-tip="${h(v.tip)}" tabindex="0">
      <span class="fs-ab__ico">${ficon(v.unlocked ? v.ab.id : 'lock', 'icon--lg')}</span>
      <span class="fs-ab__val" data-val>${h(v.badge)}</span>
      <small>${h(v.ab.name)}</small>
    </div>`;
}

function tray(view) {
  const { f, s, you } = view;
  const attacks = view.abilities.filter((v) => v.kind === 'attack');
  const passives = view.abilities.filter((v) => v.kind === 'passive');
  return `
    <footer class="fs-tray">
      ${youCard({ name: you.name, lines: [`<i>${h(you.code)}</i> ${h(you.title)}`, `${h(you.interest)} · ${h(you.finance)}`], note: 'Point at the watch for your stats', extraClass: 'fs-you' })}

      <section class="fs-mine panel panel--tight panel--accent">
        <div class="fs-bars">
          <div class="fs-gauge fs-gauge--energy" data-pop="player" data-act-flash="player">
            <span class="fs-gauge__label">${ficon('energy')} Energy <b data-text="energy"></b></span>
            <div class="bar bar--energy bar--thick" data-bar="energy"><span class="bar__fill"></span></div>
          </div>
          <div class="fs-gauge">
            <span class="fs-gauge__label">Next: <b data-text="next"></b></span>
            <div class="bar bar--charge" data-bar="cPlayer"><span class="bar__fill"></span></div>
          </div>
          ${f.teammate ? `
          <div class="fs-gauge fs-gauge--mate" data-tip="Your Teammate works on its own timer, every ${data.fight.teammateInterval} s. You have one because you joined ${s.counters.clubs} clubs.">
            <span class="fs-gauge__label">${ficon('teammate')} <b data-text="mateNext"></b></span>
            <div class="bar bar--charge bar--mate" data-bar="cMate"><span class="bar__fill"></span></div>
          </div>` : ''}
        </div>
        <div class="fs-abs">${[...attacks, ...passives].map(abilityCell).join('')}</div>
      </section>

      <section class="fs-side panel panel--tight">
        <div class="fs-items" data-items data-token-class="fs-token">${itemTokens(f, 'fs-token')}</div>
        <div class="fs-ctrl">
          <div class="fs-speed" role="group" aria-label="Speed">
            <button class="btn btn--sm is-on" data-act="speed1" data-tip="Normal speed">${ficon('play')}1x</button>
            <button class="btn btn--sm" data-act="speed2" data-tip="Twice as fast">${ficon('fast')}2x</button>
            <button class="btn btn--sm btn--danger" data-act="skip" data-tip="Jump to the end of the fight">${ficon('skip')}Skip</button>
          </div>
          <button class="btn btn--primary fs-continue" data-act="continue" data-tip="See why it went the way it did">Continue</button>
        </div>
      </section>
    </footer>`;
}

// The whole screen. switcher: extra HTML for the top bar (the lab's boss strip), or ''.
export function fightLayout(view, switcher = '') {
  return `
    <div class="fight fs">
      ${topBar(view, switcher)}
      ${board(view)}
      ${tray(view)}
    </div>`;
}
