/*
  Fight layout "B": the arrangement changes with the boss (Fight Lab, round 2).

  The pieces are the same in every fight (they are layout 1's: the two cards,
  the bubbles, the card hand, the tokens). The top bar and the bottom dock
  never move. What changes is how the two cards and the log are arranged in
  the middle, so each kind of fight feels a little different:

    The Job Hunt             face to face: you, the inbox, the boss
    The Technical Interview  a big whiteboard on the left; the interviewer and you stacked on the right
    The Legacy Codebase      the codebase stands in the middle; its history runs down the right
    The Deadline             the deadline hangs across the top with a big clock; you sit under it
    The Pitch Meeting        you stand centre stage; the room's questions are on the left
    The Production Outage    two status panels on top; the incident channel fills the bottom

  Each boss also gets its own icon and a name for its log. If this idea is
  kept, ARRANGEMENTS moves into src/data/bosses.js.

  Styles: the "B" block in src/styles/fightLayoutsMore.css.
*/

import { ficon } from '../ui/fightIcons.js';
import { healthTip, statPills, weakText } from '../ui/fightParts.js';
import {
  h, hand, speedButtons, continueButton, startAndBanner, itemsBox, logBox, bossTitle, mateMeter, ladderCircles, lockup,
} from './fightLayoutBits.js';

// you / boss: 'tall' (an upright card) or 'wide' (a flat card).
export const ARRANGEMENTS = {
  jobHunt: { you: 'tall', boss: 'tall', log: 'Inbox', logIcon: 'inbox' },
  techInterview: { you: 'wide', boss: 'wide', log: 'Whiteboard', logIcon: 'techInterview' },
  legacyCodebase: { you: 'tall', boss: 'tall', log: 'Commit history', logIcon: 'commits' },
  deadline: { you: 'wide', boss: 'wide', log: 'Countdown', logIcon: 'clock', clock: true },
  pitchMeeting: { you: 'tall', boss: 'tall', log: 'Questions from the room', logIcon: 'questions' },
  productionOutage: { you: 'wide', boss: 'wide', log: 'Incident channel', logIcon: 'incident' },
};

function byBoss(view) {
  const { f, you } = view;
  const arr = ARRANGEMENTS[f.boss.id] ?? ARRANGEMENTS.jobHunt;
  return `
  <div class="fight fv1 fvb fvb--${f.boss.id}">
    <header class="fv1-top">
      ${lockup()}
      <div class="fv1-stats">${statPills(view.s)}</div>
      ${ladderCircles(view)}
    </header>

    <div class="fvb-arena">
      <section class="fcard fcard--you fcard--${arr.you}" data-pop="player" data-act-flash="player">
        <div class="fcard__ribbon">You</div>
        <div class="fcard__portrait">${ficon('avatar')}</div>
        <h2 class="fcard__name">${h(you.name)}</h2>
        <div class="fcard__chips">
          <span class="f-chip f-chip--accent">${h(you.interest)}</span>
          <span class="f-chip" data-tip="${h(you.title)}">${h(you.code)}</span>
          <span class="f-chip">${h(you.finance)}</span>
        </div>
        <div class="fcard__meter fcard__meter--first">
          <span>${ficon('energy')} Energy</span>
          <div class="bar bar--energy bar--thick" data-bar="energy"><span class="bar__fill"></span><span class="bar__label" data-text="energy"></span></div>
        </div>
        <div class="fcard__meter">
          <span>Next: <b data-text="next"></b></span>
          <div class="bar bar--charge" data-bar="cPlayer"><span class="bar__fill"></span></div>
        </div>
        ${mateMeter(f, 'fcard__meter')}
      </section>

      <section class="fcard fcard--boss fcard--${arr.boss}" data-pop="boss" data-act-flash="boss">
        <div class="fcard__ribbon">${bossTitle(f)}</div>
        <div class="fcard__portrait">${ficon(f.boss.id)}</div>
        <h2 class="fcard__name">${h(f.boss.name)}</h2>
        <div class="fcard__chips">
          <span class="f-chip f-chip--boss" data-tipbind="charging" data-tip="" tabindex="0">Charging: <b data-text="charging"></b> · <b data-text="chargingDmg"></b></span>
        </div>
        <div class="fcard__meter fcard__meter--first" data-tip="${h(healthTip(f))}">
          <span>${ficon('heal')} Health</span>
          <div class="bar bar--boss bar--thick" data-bar="health"><span class="bar__fill"></span><span class="bar__label" data-text="health"></span></div>
        </div>
        <div class="fcard__meter">
          <span>${h(weakText(f.boss))}</span>
          <div class="bar bar--charge bar--bosscharge" data-bar="cBoss"><span class="bar__fill"></span></div>
        </div>
        ${arr.clock ? `<div class="fvb-clock">${ficon('deadline')}<b data-text="clock"></b></div>` : ''}
      </section>

      <div class="fvb-board">
        <h3 class="fvb-board__title">${ficon(arr.logIcon)} ${h(arr.log)}</h3>
        ${logBox('f-log fvb-log', 5)}
        <div class="fvb-over">${startAndBanner()}</div>
      </div>
    </div>

    <footer class="fv1-dock">
      <div class="fv1-hand">${hand(view, 'fv1-card')}</div>
      ${itemsBox(view)}
      <div class="fv1-actions">
        ${continueButton()}
        ${speedButtons()}
      </div>
    </footer>
  </div>`;
}

export const byBossLayout = {
  n: 11,
  label: 'B',
  name: 'Changes with the boss',
  about: 'Layout 1\'s pieces, but the two cards and the log are arranged differently for each boss: a whiteboard for the interview, a big clock for the deadline, centre stage for the pitch. Try it on all five bosses, and both interests for boss 5.',
  icons: 'fill',
  render: byBoss,
};
