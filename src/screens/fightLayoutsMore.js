/*
  Fight screen layouts 5 to 10 for the Fight Lab (Stage 5, round 2).
  Same live fight as layouts 1 to 4; each one tries a different structure.

     5 Split screen     the screen is cut in two halves; each side has its own feed
     6 RPG text box     fighters on a diagonal, one big text box that tells the story
     7 Turn track       three lanes: whoever reaches the flag first acts next
     8 Ring arena       the boss in the middle, health and charge as rings
     9 Comic strip      every action is a comic panel with a big number
    10 Scoreboard       one shared bar (who has more left) and live damage totals

  Styles: src/styles/fightLayoutsMore.css.
*/

import { data, byId } from '../data/index.js';
import { ficon } from '../ui/fightIcons.js';
import { healthTip, ladderSteps, statPills, statViews, weakText } from '../ui/fightParts.js';
import {
  h, abilityCard, hand, speedButtons, continueButton, startAndBanner, itemsBox, logBox, bossTitle, ladderCircles, lockup,
} from './fightLayoutBits.js';

// ---------------------------------------------------------------- small shared pieces

// The five stats as a tiny grid (icon, number, name).
const miniStats = (s) => `
  <div class="fmini">${statViews(s).map((st) => `
    <span data-tip="${h(st.tip)}" data-tip-pos="below" tabindex="0">${ficon(st.key)}<b>${st.value}</b><small>${st.label}</small></span>`).join('')}</div>`;

const whoLine = (you) => `${h(you.code)} ${h(you.title)} · ${h(you.interest)} · ${h(you.finance)}`;

// The boss's two attacks as cards: name, what the next one would do, and which is charging.
const attackCards = (f, cls) => f.boss.attacks.map((a) => `
  <div class="${cls}" data-attack="${a.id}" data-tip="" tabindex="0">
    <span class="${cls}__flag">Charging</span>
    <span class="${cls}__name">${h(a.name)}</span>
    <b data-val></b>
  </div>`).join('');

// ---------------------------------------------------------------- 5 Split screen

function splitScreen(view) {
  const { f, you } = view;
  const steps = ladderSteps(view.ladder);
  return `
  <div class="fight fv5">
    <section class="fv5-half fv5-half--you">
      <header class="fv5-who" data-pop="player" data-act-flash="player">
        <div class="fv5-face">${ficon('avatar')}</div>
        <div class="fv5-id"><h2>${h(you.name)}</h2><span>${whoLine(you)}</span></div>
        ${miniStats(view.s)}
      </header>
      <div class="fv5-meters">
        <div class="bar bar--energy bar--thick" data-bar="energy"><span class="bar__fill"></span><span class="bar__label" data-text="energy"></span></div>
        <div class="fv5-line"><span>Next: <b data-text="next"></b></span><div class="bar bar--charge" data-bar="cPlayer"><span class="bar__fill"></span></div></div>
        ${f.teammate ? `<div class="fv5-line"><span>${ficon('teammate')} <b data-text="mateNext"></b></span><div class="bar bar--charge bar--mate" data-bar="cMate"><span class="bar__fill"></span></div></div>` : ''}
      </div>
      ${logBox('f-log fv5-log', 4, { sides: 'player,teammate,item,system' })}
      <footer class="fv5-foot">${hand(view, 'fab')}</footer>
    </section>

    <div class="fv5-spine">
      <div class="fv5-ladder">${steps.map((st) => `<span class="is-${st.state}" data-tip="${h(st.tip)}" data-tip-pos="below" tabindex="0">${st.n}</span>`).join('')}</div>
      <div class="fv5-vs">VS</div>
      <b class="fv5-clock" data-text="clock"></b>
      ${itemsBox(view, 'fv3-token')}
      ${speedButtons()}
      ${continueButton()}
    </div>

    <section class="fv5-half fv5-half--boss">
      <header class="fv5-who" data-pop="boss" data-act-flash="boss">
        <div class="fv5-face">${ficon('boss')}</div>
        <div class="fv5-id"><h2>${h(f.boss.name)}</h2><span>${bossTitle(f)} · ${h(weakText(f.boss))}</span></div>
      </header>
      <div class="fv5-meters">
        <div class="bar bar--boss bar--thick" data-bar="health" data-tip="${h(healthTip(f))}" data-tip-pos="below"><span class="bar__fill"></span><span class="bar__label" data-text="health"></span></div>
        <div class="fv5-line" data-tipbind="charging" data-tip="" data-tip-pos="below"><span>Charging: <b data-text="bossNext"></b></span><div class="bar bar--charge bar--bosscharge" data-bar="cBoss"><span class="bar__fill"></span></div></div>
      </div>
      ${logBox('f-log fv5-log', 4, { sides: 'boss' })}
      <footer class="fv5-foot fv5-foot--boss">${attackCards(f, 'fv5-atk')}</footer>
    </section>

    <div class="fv5-over">${startAndBanner()}</div>
  </div>`;
}

// ---------------------------------------------------------------- 6 RPG text box

function rpgBox(view) {
  const { f, you } = view;
  return `
  <div class="fight fv6">
    <div class="fv6-stage">
      <div class="fv6-top">${ladderCircles(view)}</div>

      <section class="fv6-plate fv6-plate--boss">
        <div class="fv6-plate__top"><h2>${h(f.boss.name)}</h2><small>${bossTitle(f)}</small></div>
        <div class="bar bar--boss bar--thick" data-bar="health" data-tip="${h(healthTip(f))}" data-tip-pos="below"><span class="bar__fill"></span><span class="bar__label" data-text="health"></span></div>
        <div class="fv6-plate__row" data-tipbind="charging" data-tip="" data-tip-pos="below"><span>Charging: <b data-text="bossNext"></b></span><div class="bar bar--charge bar--bosscharge" data-bar="cBoss"><span class="bar__fill"></span></div></div>
        <span class="f-chip f-chip--boss">${h(weakText(f.boss))}</span>
      </section>
      <div class="fv6-sprite fv6-sprite--boss" data-pop="boss" data-act-flash="boss"><div class="fv6-disc">${ficon('boss')}</div><i></i></div>

      <div class="fv6-sprite fv6-sprite--you" data-pop="player" data-act-flash="player"><div class="fv6-disc">${ficon('avatar')}</div><i></i></div>
      <section class="fv6-plate fv6-plate--you">
        <div class="fv6-plate__top"><h2>${h(you.name)}</h2><small>${h(you.code)} · ${h(you.interest)} · ${h(you.finance)}</small></div>
        <div class="bar bar--energy bar--thick" data-bar="energy"><span class="bar__fill"></span><span class="bar__label" data-text="energy"></span></div>
        <div class="fv6-plate__row"><span>Next: <b data-text="next"></b></span><div class="bar bar--charge" data-bar="cPlayer"><span class="bar__fill"></span></div></div>
        ${f.teammate ? `<div class="fv6-plate__row"><span>${ficon('teammate')} <b data-text="mateNext"></b></span><div class="bar bar--charge bar--mate" data-bar="cMate"><span class="bar__fill"></span></div></div>` : ''}
      </section>

      <div class="fv6-pills">${statPills(view.s, 'fv3-pill')}</div>
      <div class="fv6-over">${startAndBanner()}</div>
    </div>

    <div class="fv6-box">
      <section class="fv6-text">
        ${logBox('fv6-log', 2, { bubble: 'fv6-line' })}
        <p class="fv6-hint">${h(f.boss.name)} stands in your way. Press Fight! when you're ready.</p>
        ${continueButton()}
      </section>
      <section class="fv6-menu">
        <div class="fv6-moves">${hand(view, 'fv3-tile')}</div>
        <div class="fv6-row">${itemsBox(view, 'fv3-token')}<span class="grow"></span>${speedButtons()}</div>
      </section>
    </div>
  </div>`;
}

// ---------------------------------------------------------------- 7 Turn track

function turnTrack(view) {
  const { f, you } = view;
  const lane = (side, who, icon, bar, whatAttr) => `
    <div class="fv7-lane fv7-lane--${side}">
      <span class="fv7-lane__who">${who}</span>
      <div class="fv7-lane__road">
        <i class="fv7-lane__fill" data-bar="${bar}"></i>
        <span class="fv7-token" data-bar="${bar}">${ficon(icon)}</span>
        <span class="fv7-lane__flag">${ficon('flag')}</span>
      </div>
      <span class="fv7-lane__what" ${whatAttr}></span>
    </div>`;
  return `
  <div class="fight fv7">
    <header class="fv7-top">
      <section class="fv7-plate fv7-plate--you" data-pop="player" data-act-flash="player">
        <div class="fv7-face">${ficon('avatar')}</div>
        <div class="fv7-main">
          <div class="fv7-name"><h2>${h(you.name)}</h2><span>${h(you.code)} · ${h(you.interest)} · ${h(you.finance)}</span></div>
          <div class="bar bar--energy bar--thick" data-bar="energy"><span class="bar__fill"></span><span class="bar__label" data-text="energy"></span></div>
          <div class="fv7-pills">${statPills(view.s, 'fv3-pill')}</div>
        </div>
      </section>
      <div class="fv7-mid">
        ${ladderCircles(view)}
        <b class="fv7-clock" data-text="clock"></b>
      </div>
      <section class="fv7-plate fv7-plate--boss" data-pop="boss" data-act-flash="boss">
        <div class="fv7-main">
          <div class="fv7-name"><h2>${h(f.boss.name)}</h2><span>${bossTitle(f)}</span></div>
          <div class="bar bar--boss bar--thick" data-bar="health" data-tip="${h(healthTip(f))}" data-tip-pos="below"><span class="bar__fill"></span><span class="bar__label" data-text="health"></span></div>
          <div class="fv7-pills"><span class="f-chip f-chip--boss">${h(weakText(f.boss))}</span></div>
        </div>
        <div class="fv7-face">${ficon('boss')}</div>
      </section>
    </header>

    <section class="fv7-track">
      <h3>Who acts next? <small>First to reach the flag.</small></h3>
      ${lane('you', 'You', 'avatar', 'cPlayer', 'data-text="next"')}
      ${f.teammate ? lane('mate', 'Teammate', 'teammate', 'cMate', 'data-text="mateNext"') : ''}
      ${lane('boss', 'Boss', 'boss', 'cBoss', 'data-text="bossNext" data-tipbind="charging" data-tip="" tabindex="0"')}
    </section>

    <div class="fv7-feed">
      ${startAndBanner()}
      ${logBox('f-log fv7-log', 4)}
    </div>

    <footer class="fv3-strip">
      <div class="fv3-hand">${hand(view, 'fv3-tile')}</div>
      ${itemsBox(view, 'fv3-token')}
      ${speedButtons()}
      ${continueButton()}
    </footer>
  </div>`;
}

// ---------------------------------------------------------------- 8 Ring arena

function ringArena(view) {
  const { f, you } = view;
  return `
  <div class="fight fv8">
    <aside class="fv8-left">
      ${lockup()}
      ${ladderCircles(view)}
      <h3 class="fv8-h">Play by play <span data-text="clock"></span></h3>
      ${logBox('f-log fv8-log', 7)}
    </aside>

    <main class="fv8-centre">
      <div class="fv8-boss" data-pop="boss" data-act-flash="boss">
        <div class="fv8-ring fv8-ring--health" data-bar="health" data-tip="${h(healthTip(f))}" data-tip-pos="below">
          <div class="fv8-ring fv8-ring--bcharge" data-bar="cBoss">
            <div class="fv8-core">${ficon('boss')}<b data-text="health"></b><small>Health</small></div>
          </div>
        </div>
        <h2>${h(f.boss.name)}</h2>
        <div class="fv8-chips">
          <span class="f-chip f-chip--boss" data-tipbind="charging" data-tip="" tabindex="0">Charging: <b data-text="bossNext"></b></span>
          <span class="f-chip">${h(weakText(f.boss))}</span>
        </div>
      </div>

      <div class="fv8-gap">${startAndBanner()}</div>

      <div class="fv8-you" data-pop="player" data-act-flash="player">
        <div class="fv8-ring fv8-ring--energy" data-bar="energy" data-tip="Your Energy (outer ring) and your charge (inner ring).">
          <div class="fv8-ring fv8-ring--charge" data-bar="cPlayer">
            <div class="fv8-core">${ficon('avatar')}<b data-text="energy"></b></div>
          </div>
        </div>
        <div class="fv8-you__text">
          <h2>${h(you.name)}</h2>
          <span>${h(you.code)} ${h(you.title)}</span>
          <span>Next: <b data-text="next"></b></span>
        </div>
        ${f.teammate ? `
        <div class="fv8-mate" data-tip="Your Teammate attacks every ${data.fight.teammateInterval} seconds on its own.">
          <div class="fv8-ring fv8-ring--mate" data-bar="cMate"><div class="fv8-core">${ficon('teammate')}</div></div>
          <small data-text="mateNext"></small>
        </div>` : ''}
      </div>
    </main>

    <aside class="fv8-right">
      ${miniStats(view.s)}
      <h3 class="fv8-h">Your build</h3>
      <div class="fv8-build">${hand(view, 'fab')}</div>
      <h3 class="fv8-h">Pockets</h3>
      ${itemsBox(view, 'fv3-token')}
      <div class="fv8-ctrl">${speedButtons()}${continueButton()}</div>
    </aside>
  </div>`;
}

// ---------------------------------------------------------------- 9 Comic strip

function comicStrip(view) {
  const { f, you } = view;
  return `
  <div class="fight fv9">
    <header class="fv9-top">
      <section class="fv9-plate fv9-plate--you" data-pop="player" data-act-flash="player">
        <div class="fv9-face">${ficon('avatar')}</div>
        <div class="fv9-main">
          <div class="fv9-name"><h2>${h(you.name)}</h2><span>${h(you.code)} · ${h(you.interest)} · ${h(you.finance)}</span></div>
          <div class="bar bar--energy bar--thick" data-bar="energy"><span class="bar__fill"></span><span class="bar__label" data-text="energy"></span></div>
          <div class="fv9-charges">
            <span>Next: <b data-text="next"></b></span>
            <div class="bar bar--charge" data-bar="cPlayer"><span class="bar__fill"></span></div>
            ${f.teammate ? `<div class="bar bar--charge bar--mate" data-bar="cMate" data-tip="Your Teammate's charge bar."><span class="bar__fill"></span></div>` : ''}
          </div>
          <div class="fv9-pills">${statPills(view.s, 'fv3-pill')}</div>
        </div>
      </section>
      <div class="fv9-mid">
        <div class="fv9-vs">VS</div>
        ${ladderCircles(view)}
      </div>
      <section class="fv9-plate fv9-plate--boss" data-pop="boss" data-act-flash="boss">
        <div class="fv9-main">
          <div class="fv9-name"><h2>${h(f.boss.name)}</h2><span>${bossTitle(f)}</span></div>
          <div class="bar bar--boss bar--thick" data-bar="health" data-tip="${h(healthTip(f))}" data-tip-pos="below"><span class="bar__fill"></span><span class="bar__label" data-text="health"></span></div>
          <div class="fv9-charges" data-tipbind="charging" data-tip="" data-tip-pos="below">
            <span>Charging: <b data-text="bossNext"></b></span>
            <div class="bar bar--charge bar--bosscharge" data-bar="cBoss"><span class="bar__fill"></span></div>
          </div>
          <div class="fv9-pills"><span class="f-chip f-chip--boss">${h(weakText(f.boss))}</span></div>
        </div>
        <div class="fv9-face">${ficon('boss')}</div>
      </section>
    </header>

    <div class="fv9-strip">
      ${logBox('fv9-log', 4, { bubble: 'fv9-panel' })}
      <div class="fv9-over">${startAndBanner()}</div>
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

// ---------------------------------------------------------------- 10 Scoreboard

function scoreboard(view) {
  const { f, you } = view;
  // Everything that can deal damage for you in this fight: your unlocked attacks, and a Rubber Duck if you carry one.
  const dealers = view.abilities.filter((v) => v.kind === 'attack' && v.unlocked);
  const passives = view.abilities.filter((v) => !(v.kind === 'attack' && v.unlocked));
  const duck = f.items.includes('rubberDuck') ? byId(data.items, 'rubberDuck') : null;
  return `
  <div class="fight fv10">
    <header class="fv10-head">
      <div class="fv10-side"><h2>${h(you.name)}</h2><span>${whoLine(you)}</span></div>
      <div class="fv10-centre">${ladderCircles(view)}<b class="fv10-clock" data-text="clock"></b></div>
      <div class="fv10-side fv10-side--boss"><h2>${h(f.boss.name)}</h2><span>${bossTitle(f)} · ${h(weakText(f.boss))}</span></div>
    </header>

    <section class="fv10-tug">
      <div class="fv10-nums">
        <span class="fv10-num" data-pop="player"><b data-text="energyPct"></b> Energy <i data-text="energy"></i></span>
        <span class="fv10-label">Who has more left?</span>
        <span class="fv10-num fv10-num--boss" data-pop="boss" data-tip="${h(healthTip(f))}" data-tip-pos="below"><i data-text="health"></i> Health <b data-text="healthPct"></b></span>
      </div>
      <div class="fv10-rope" data-bar="tug"><span class="fv10-rope__you"></span><span class="fv10-rope__knot"></span></div>
      <div class="fv10-charges">
        <div class="bar bar--charge" data-bar="cPlayer"><span class="bar__fill"></span></div>
        <div class="bar bar--charge bar--bosscharge fv10-flip" data-bar="cBoss"><span class="bar__fill"></span></div>
      </div>
      <div class="fv10-next">
        <span>Next from you: <b data-text="next"></b></span>
        <span data-tipbind="charging" data-tip="" tabindex="0">Charging: <b data-text="bossNext"></b></span>
      </div>
    </section>

    <div class="fv10-cols">
      <section class="fv10-panel fv10-panel--you" data-act-flash="player">
        <h3>${ficon('trophy')} Damage you've dealt</h3>
        ${dealers.map((v) => `
          <div class="fv10-row" data-dealt="${v.ab.id}" data-ability="${v.ab.id}" data-tip="${h(v.tip)}" tabindex="0">
            <span class="fv10-row__name">${ficon(v.ab.id)}${h(v.ab.name)} <em data-val>${h(v.badge)}</em></span>
            <span class="fv10-row__bar"><i></i></span><b data-total>0</b>
          </div>`).join('')}
        ${duck ? `
          <div class="fv10-row" data-dealt="rubberDuck" data-tip="${h(duck.text)}" tabindex="0">
            <span class="fv10-row__name">${ficon('rubberDuck')}${h(duck.name)}</span>
            <span class="fv10-row__bar"><i></i></span><b data-total>0</b>
          </div>` : ''}
        ${f.teammate ? `<div class="fv10-mate"><span>${ficon('teammate')} Teammate's bar</span><div class="bar bar--charge bar--mate" data-bar="cMate"><span class="bar__fill"></span></div></div>` : ''}
        <h3>${ficon('skill')} The rest of your build</h3>
        <div class="fv10-build">${passives.map((v) => abilityCard(v, 'fab')).join('')}</div>
        ${miniStats(view.s)}
      </section>

      <section class="fv10-feed">
        <h3>What just happened</h3>
        ${logBox('f-log fv10-log', 5)}
        <div class="fv10-over">${startAndBanner()}</div>
      </section>

      <section class="fv10-panel fv10-panel--boss" data-act-flash="boss">
        <h3>${ficon('warning')} Damage you've taken</h3>
        ${f.boss.attacks.map((a) => `
          <div class="fv10-row" data-taken="${a.id}" data-attack="${a.id}" data-tip="" tabindex="0">
            <span class="fv10-row__name">${h(a.name)} <em data-val></em></span>
            <span class="fv10-row__bar"><i></i></span><b data-total>0</b>
          </div>`).join('')}
        <h3>${ficon('coffee')} Pockets</h3>
        ${itemsBox(view, 'fv3-token')}
        <div class="fv10-ctrl">${speedButtons()}${continueButton()}</div>
      </section>
    </div>
  </div>`;
}

// ---------------------------------------------------------------- the list

export const MORE_LAYOUTS = [
  { n: 5, label: '5', name: 'Split screen', about: 'The screen is cut into your half and the boss\'s half. Each side has its own feed, so you see what you did and what was done to you side by side.', icons: 'regular', render: splitScreen },
  { n: 6, label: '6', name: 'RPG text box', about: 'Fighters on a diagonal with nameplates, and one big text box that tells the fight one line at a time.', icons: 'fill', render: rpgBox },
  { n: 7, label: '7', name: 'Turn track', about: 'Three lanes race to a flag: whoever gets there first acts next. Makes the timing visible.', icons: 'bold', render: turnTrack },
  { n: 8, label: '8', name: 'Ring arena', about: 'The boss sits in the middle with health and charge as rings. The log is on the left, your build is a list on the right.', icons: 'duotone', render: ringArena },
  { n: 9, label: '9', name: 'Comic strip', about: 'Every action becomes a comic panel with a big number. Nameplates on top, the card hand at the bottom.', icons: 'fill', render: comicStrip },
  { n: 10, label: '10', name: 'Scoreboard', about: 'One shared bar shows who has more left, and damage totals grow live: the "why" card while it happens. Inter and code-font numbers, thin icons.', icons: 'light', render: scoreboard },
];
