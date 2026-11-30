/*
  Pieces shared by every fight layout in the Fight Lab (Stage 5): the ability
  cards, speed buttons, "Fight!" button, item tokens, log box and ladder.
  The layouts are in fightLayouts.js (1 to 4), fightLayoutsMore.js (5 to 10)
  and fightLayoutByBoss.js (B).
*/

import { data } from '../data/index.js';
import { ficon } from '../ui/fightIcons.js';
import { escapeHtml } from '../ui/format.js';
import { ladderSteps, itemTokens } from '../ui/fightParts.js';

export const h = escapeHtml;

// ---------------------------------------------------------------- shared bits

export function abilityCard(v, cls) {
  const locked = !v.unlocked;
  return `
    <div class="${cls} ${cls}--${v.kind} ${locked ? 'is-locked' : ''}" data-ability="${v.ab.id}" data-tip="${h(v.tip)}" tabindex="0">
      <span class="${cls}__val" data-val>${h(v.badge)}</span>
      <span class="${cls}__ico">${ficon(locked ? 'lock' : v.ab.id, 'icon--lg')}</span>
      <b>${h(v.ab.name)}</b>
    </div>`;
}

// Damage dealers first (big cards), then the passives.
export function hand(view, cls) {
  const attacks = view.abilities.filter((v) => v.kind === 'attack');
  const passives = view.abilities.filter((v) => v.kind === 'passive');
  return [...attacks, ...passives].map((v) => abilityCard(v, cls)).join('');
}

export function speedButtons() {
  return `
    <div class="f-speed" role="group" aria-label="Speed">
      <button class="f-speed__b is-on" data-act="speed1" data-tip="Normal speed">${ficon('play')}1x</button>
      <button class="f-speed__b" data-act="speed2" data-tip="Twice as fast">${ficon('fast')}2x</button>
      <button class="f-speed__b f-speed__b--skip" data-act="skip" data-tip="Jump to the end of the fight">${ficon('skip')}Skip</button>
    </div>`;
}

export const continueButton = (cls = '') =>
  `<button class="btn btn--primary f-continue ${cls}" data-act="continue" data-tip="See why the fight went the way it did">Continue</button>`;

export function startAndBanner() {
  return `
    <button class="f-start" data-act="start">${ficon('play', 'icon--lg')}<span>Fight!</span></button>
    <div class="f-banner" data-text="banner" aria-live="polite"></div>
    <div class="f-status"><span data-text="coffee"></span><span data-text="blocked"></span></div>`;
}

export function itemsBox(view, cls = 'f-token') {
  return `<div class="f-items" data-items data-token-class="${cls}">${itemTokens(view.f, cls)}</div>`;
}

/*
  Where the speech bubbles go.
    max     how many bubbles stay on screen
    sides   only show lines from these sides, e.g. 'player,teammate,item' (default: all)
    bubble  the bubble's CSS class, for layouts that draw the log differently
*/
export function logBox(cls = 'f-log', max = 6, { sides = '', bubble = 'f-bubble' } = {}) {
  return `<div class="${cls}" data-log data-max="${max}" data-sides="${sides}" data-bubble-class="${bubble}" aria-live="polite"></div>`;
}

export const bossTitle = (f) => `Boss ${f.boss.number}`;

export function mateMeter(f, cls) {
  if (!f.teammate) return '';
  return `
    <div class="${cls}" data-tip="Your Teammate attacks every ${data.fight.teammateInterval} seconds on its own bar.">
      <span>${ficon('teammate')} Teammate</span>
      <div class="bar bar--charge bar--mate" data-bar="cMate"><span class="bar__fill"></span></div>
    </div>`;
}

export function ladderCircles(view) {
  const steps = ladderSteps(view.ladder);
  return `
    <div class="f-ladder" aria-label="The boss ladder">
      <small>Boss ${view.ladder.index + 1} of ${steps.length}</small>
      <div>${steps.map((st) => `
        <span class="f-ladder__step is-${st.state}" data-tip="${h(st.tip)}" data-tip-pos="below" data-tip-align="end" tabindex="0">
          ${st.n}${st.state === 'done' && st.stars ? `<i>${'★'.repeat(st.stars)}</i>` : ''}
        </span>`).join('')}</div>
    </div>`;
}

export const lockup = () => `
  <div class="f-lockup">
    <h1>Entry <span>Level</span></h1>
    <p>3 Years Experience Required</p>
  </div>`;
