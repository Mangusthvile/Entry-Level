/*
  Fight screen layouts 1 to 4 for the Fight Lab (Stage 5), and the list of all
  of them. Every layout shows the same live fight; they differ in structure,
  the second font and the icon style. The one that gets picked stays; the
  others are deleted at the end of Stage 5.

    1 Face-off           the mock: two tilted cards, bubbles between them, a hand at the bottom
    2 Tabletop           boss on top, you at the bottom, a chat column, the ladder down the left,
                         the stat watch as your portrait
    3 Fighting-game HUD  two long bars meeting at a clock, big fighters, one slim strip of controls
    4 Chat duel          a big group chat in the middle, tall narrow cards at both ends
    5 to 10              src/screens/fightLayoutsMore.js
    B                    src/screens/fightLayoutByBoss.js (the arrangement changes with the boss)

  Each layout is a function (view) => HTML. view = { f, s, you, ladder, abilities }.
  All the live parts use the data- attributes from src/ui/fightParts.js.
  Styles: src/styles/fightLayouts.css and fightLayoutsMore.css (one block per layout).
*/

import { ficon } from '../ui/fightIcons.js';
import { healthTip, ladderSteps, starsHtml, statPills, statViews, weakText } from '../ui/fightParts.js';
import {
  h, hand, speedButtons, continueButton, startAndBanner, itemsBox, logBox, bossTitle, mateMeter, ladderCircles, lockup,
} from './fightLayoutBits.js';
import { MORE_LAYOUTS } from './fightLayoutsMore.js';
import { byBossLayout } from './fightLayoutByBoss.js';

// ---------------------------------------------------------------- 1 Face-off

function faceOff(view) {
  const { f, you } = view;
  return `
  <div class="fight fv1">
    <header class="fv1-top">
      ${lockup()}
      <div class="fv1-stats">${statPills(view.s)}</div>
      ${ladderCircles(view)}
    </header>

    <div class="fv1-arena">
      <section class="fcard fcard--you" data-pop="player" data-act-flash="player">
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

      <div class="fv1-mid">
        <div class="fv1-vs">VS</div>
        ${startAndBanner()}
        ${logBox('f-log fv1-log', 5)}
      </div>

      <section class="fcard fcard--boss" data-pop="boss" data-act-flash="boss">
        <div class="fcard__ribbon">${bossTitle(f)}</div>
        <div class="fcard__portrait">${ficon('boss')}</div>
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
      </section>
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

// ---------------------------------------------------------------- 2 Tabletop

function tabletop(view) {
  const { f, you } = view;
  const steps = ladderSteps(view.ladder);
  return `
  <div class="fight fv2">
    <aside class="fv2-rail">
      ${lockup()}
      <h3 class="fv2-h">The ladder</h3>
      <ol class="fv2-ladder">${steps.map((st) => `
        <li class="is-${st.state}" data-tip="${h(st.tip)}" tabindex="0">
          <span class="fv2-ladder__n">${st.state === 'done' ? ficon('flag') : st.n}</span>
          <span class="fv2-ladder__name">${h(st.name)}${st.state === 'done' && st.stars ? starsHtml(st.stars, 3, 'fv2-ladder__stars') : ''}</span>
        </li>`).join('')}</ol>
      <h3 class="fv2-h">Your pockets</h3>
      ${itemsBox(view)}
    </aside>

    <main class="fv2-table">
      <section class="fv2-boss" data-pop="boss" data-act-flash="boss">
        <div class="fv2-boss__ico">${ficon('boss')}</div>
        <div class="fv2-boss__main">
          <div class="fv2-boss__title"><small>${bossTitle(f)}</small><h2>${h(f.boss.name)}</h2><span class="f-chip f-chip--boss">${h(weakText(f.boss))}</span></div>
          <div class="bar bar--boss bar--thick" data-bar="health" data-tip="${h(healthTip(f))}"><span class="bar__fill"></span><span class="bar__label" data-text="health"></span></div>
          <div class="fv2-boss__charge">
            <span>Charging</span>
            <div class="bar bar--charge bar--bosscharge" data-bar="cBoss"><span class="bar__fill"></span></div>
          </div>
          <div class="fv2-attacks">${f.boss.attacks.map((a) => `
            <span class="fv2-attack" data-attack="${a.id}" data-tip="" tabindex="0">${h(a.name)} <b data-val></b></span>`).join('')}</div>
        </div>
      </section>

      <div class="fv2-center">${startAndBanner()}</div>

      <div class="fv2-bottom">
        <section class="fv2-you" data-pop="player" data-act-flash="player">
          <div class="fv2-you__slot" data-watch-slot data-tip="Point at your watch to see your stats" data-tip-pos="below"></div>
          <div class="fv2-you__main">
            <div class="fv2-you__who"><h2>${h(you.name)}</h2><span>${h(you.code)} ${h(you.title)} · ${h(you.interest)}</span></div>
            <div class="bar bar--energy bar--thick" data-bar="energy"><span class="bar__fill"></span><span class="bar__label" data-text="energy"></span></div>
            <div class="fv2-you__charge"><span>Next: <b data-text="next"></b></span><div class="bar bar--charge" data-bar="cPlayer"><span class="bar__fill"></span></div></div>
            ${mateMeter(f, 'fv2-you__charge')}
          </div>
        </section>
        <div class="fv2-hand">${hand(view, 'fv2-card')}</div>
      </div>
    </main>

    <aside class="fv2-chat">
      <h3 class="fv2-h">Play by play <span class="fv2-clock" data-text="clock"></span></h3>
      ${logBox('f-log fv2-log', 9)}
      <div class="fv2-controls">${speedButtons()}${continueButton()}</div>
    </aside>
  </div>`;
}

// ---------------------------------------------------------------- 3 Fighting-game HUD

function hud(view) {
  const { f, you } = view;
  const steps = ladderSteps(view.ladder);
  return `
  <div class="fight fv3">
    <header class="fv3-hud">
      <div class="fv3-side fv3-side--you">
        <div class="fv3-name"><b>${h(you.name)}</b><span>${h(you.code)} · ${h(you.interest)} · ${h(you.finance)}</span></div>
        <div class="bar bar--energy fv3-big" data-bar="energy"><span class="bar__fill"></span><span class="bar__label" data-text="energy"></span></div>
        <div class="fv3-sub"><span>Next: <b data-text="next"></b></span><div class="bar bar--charge" data-bar="cPlayer"><span class="bar__fill"></span></div></div>
        ${mateMeter(f, 'fv3-sub')}
      </div>
      <div class="fv3-clock">
        <b data-text="clock">0.0 s</b>
        <div class="fv3-ladder">${steps.map((st) => `<span class="is-${st.state}" data-tip="${h(st.tip)}" data-tip-pos="below" tabindex="0">${st.n}</span>`).join('')}</div>
        <small>Boss ${view.ladder.index + 1} of 5</small>
      </div>
      <div class="fv3-side fv3-side--boss">
        <div class="fv3-name"><b>${h(f.boss.name)}</b><span>${h(weakText(f.boss))}</span></div>
        <div class="bar bar--boss fv3-big" data-bar="health" data-tip="${h(healthTip(f))}" data-tip-pos="below"><span class="bar__fill"></span><span class="bar__label" data-text="health"></span></div>
        <div class="fv3-sub" data-tipbind="charging" data-tip="" data-tip-pos="below"><span>Charging: <b data-text="charging"></b> · <b data-text="chargingDmg"></b></span><div class="bar bar--charge bar--bosscharge" data-bar="cBoss"><span class="bar__fill"></span></div></div>
      </div>
    </header>

    <div class="fv3-pills">${statPills(view.s, 'fv3-pill')}</div>

    <div class="fv3-stage">
      <div class="fv3-fighter fv3-fighter--you" data-pop="player" data-act-flash="player">
        <div class="fv3-disc">${ficon('avatar')}</div>
        <span class="fv3-plate">You</span>
      </div>
      <div class="fv3-center">
        <div class="fv3-vs">VS</div>
        ${startAndBanner()}
        ${logBox('f-log fv3-log', 4)}
      </div>
      <div class="fv3-fighter fv3-fighter--boss" data-pop="boss" data-act-flash="boss">
        <div class="fv3-disc">${ficon('boss')}</div>
        <span class="fv3-plate">${bossTitle(f)}</span>
      </div>
    </div>

    <footer class="fv3-strip">
      <div class="fv3-hand">${hand(view, 'fv3-tile')}</div>
      ${itemsBox(view, 'fv3-token')}
      ${speedButtons()}
      ${continueButton()}
    </footer>
  </div>`;
}

// ---------------------------------------------------------------- 4 Chat duel

function chatDuel(view) {
  const { f, you } = view;
  const steps = ladderSteps(view.ladder);
  return `
  <div class="fight fv4">
    <section class="fv4-side fv4-you" data-pop="player" data-act-flash="player">
      <div class="fv4-portrait">${ficon('avatar')}</div>
      <h2>${h(you.name)}</h2>
      <span class="fv4-line">${h(you.code)} ${h(you.title)}</span>
      <span class="fv4-line">${h(you.interest)} · ${h(you.finance)}</span>
      <div class="fv4-grid">${statViews(view.s).map((st) => `
        <span data-tip="${h(st.tip)}" tabindex="0">${ficon(st.key)}<b>${st.value}</b><small>${st.label}</small></span>`).join('')}</div>
      <div class="fv4-bars">
        <div class="fv4-vbar fv4-vbar--energy" data-tip="Your Energy. You lose when it hits 0.">
          <div class="fv4-vbar__track"><div class="fv4-vbar__fill" data-bar="energy"></div></div>
          <b data-text="energy"></b><small>Energy</small>
        </div>
        <div class="fv4-vbar fv4-vbar--charge" data-tip="Your charge bar. When it fills, you act.">
          <div class="fv4-vbar__track"><div class="fv4-vbar__fill" data-bar="cPlayer"></div></div>
          <small>You</small>
        </div>
        ${f.teammate ? `<div class="fv4-vbar fv4-vbar--charge fv4-vbar--mate" data-tip="Your Teammate's charge bar.">
          <div class="fv4-vbar__track"><div class="fv4-vbar__fill" data-bar="cMate"></div></div>
          <small>Mate</small>
        </div>` : ''}
      </div>
    </section>

    <main class="fv4-chat">
      <header class="fv4-head">
        <div class="fv4-avatars"><span>${ficon('avatar')}</span>${f.teammate ? `<span>${ficon('teammate')}</span>` : ''}<span class="is-boss">${ficon('boss')}</span></div>
        <div class="fv4-title"><b>You vs ${h(f.boss.name)}</b><small>Next from you: <span data-text="next"></span></small></div>
        <div class="fv4-ladder">${steps.map((st) => `<span class="is-${st.state}" data-tip="${h(st.tip)}" data-tip-pos="below" data-tip-align="end" tabindex="0">${st.n}</span>`).join('')}</div>
        <span class="fv4-clock" data-text="clock"></span>
      </header>
      <div class="fv4-msgs">
        ${logBox('f-log fv4-log', 12)}
        <div class="fv4-overlay">${startAndBanner()}</div>
      </div>
      <footer class="fv4-compose">
        <div class="fv4-hand">${hand(view, 'fv4-chip')}</div>
        <div class="fv4-row">${itemsBox(view, 'fv4-token')}<span class="grow"></span>${speedButtons()}${continueButton()}</div>
      </footer>
    </main>

    <section class="fv4-side fv4-boss" data-pop="boss" data-act-flash="boss">
      <div class="fv4-portrait">${ficon('boss')}</div>
      <small class="fv4-kicker">${bossTitle(f)}</small>
      <h2>${h(f.boss.name)}</h2>
      <span class="f-chip f-chip--boss">${h(weakText(f.boss))}</span>
      <div class="fv4-bars">
        <div class="fv4-vbar fv4-vbar--boss" data-tip="${h(healthTip(f))}">
          <div class="fv4-vbar__track"><div class="fv4-vbar__fill" data-bar="health"></div></div>
          <b data-text="health"></b><small>Health</small>
        </div>
        <div class="fv4-vbar fv4-vbar--bosscharge" data-tip="The boss's charge bar. When it fills, it attacks.">
          <div class="fv4-vbar__track"><div class="fv4-vbar__fill" data-bar="cBoss"></div></div>
          <small>Charge</small>
        </div>
      </div>
      <div class="fv4-attacks">${f.boss.attacks.map((a) => `
        <div class="fv4-attack" data-attack="${a.id}" data-tip="" tabindex="0"><span>${h(a.name)}</span><b data-val></b></div>`).join('')}</div>
    </section>
  </div>`;
}

// ---------------------------------------------------------------- the list

// label: what the lab shows on its button. icons: which Phosphor set the layout uses.
export const LAYOUTS = [
  { n: 1, label: '1', name: 'Face-off', about: 'The mock: two tilted cards facing off, bubbles between them, a hand of cards at the bottom.', icons: 'fill', render: faceOff },
  { n: 2, label: '2', name: 'Tabletop', about: 'Boss across the top, you at the bottom, a chat column on the right, the ladder down the left. Your watch is your portrait.', icons: 'duotone', watch: true, render: tabletop },
  { n: 3, label: '3', name: 'Fighting-game HUD', about: 'Two long bars meeting at a clock, big round fighters, one slim strip of controls.', icons: 'bold', render: hud },
  { n: 4, label: '4', name: 'Chat duel', about: 'A big group chat in the middle, tall narrow cards at both ends with upright bars.', icons: 'fill', render: chatDuel },
  ...MORE_LAYOUTS,
  byBossLayout,
];

export const layoutByN = (n) => LAYOUTS.find((l) => l.n === Number(n)) ?? LAYOUTS[0];
