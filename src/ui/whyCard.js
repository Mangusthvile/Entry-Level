/*
  The "why" card (PLAN.md section 8): shown after every fight, win or lose.
  The sentences come from src/engine/why.js; this file only lays them out.

  Use:
    root.insertAdjacentHTML('beforeend', whyCardHtml(why, { buttons: [{ label: 'Next round', act: 'next', primary: true }] }));
  Each button gets data-why-act="<act>"; the caller listens for clicks.

  Version 1.6: every bar names the skill behind its action ("Show Portfolio ·
  Portfolio"), and the card shows the Energy your support actions kept, the
  hidden conditions that cost you (named after the fact) and the win's reward.
  Layout: "Columns" (picked in review of Version 1.6 from Columns, Ledger and
  Story): what carried you and what hurt you side by side, the reward as a
  strip under them.
*/

import { ficon } from './fightIcons.js';
import { starsHtml } from './fightParts.js';
import { escapeHtml } from './format.js';

const h = escapeHtml;

function bars(rows, side) {
  if (!rows.length) return '<p class="why__none">Nothing.</p>';
  const max = Math.max(...rows.map((r) => r.amount)) || 1;
  return `<ul class="why__bars why__bars--${side}">${rows.map((r) => `
    <li>
      <span class="why__barname">${r.icon ? ficon(r.icon) : ''}<span>${h(r.name)}${r.from ? `<small>${h(r.from)}</small>` : ''}</span></span>
      <span class="why__bar"><span style="--value: ${r.amount / max}"></span></span>
      <b>${r.amount}</b><small>${r.share}%</small>
    </li>`).join('')}</ul>`;
}

function head(w) {
  const resultWord = { won: 'Won', lost: 'Lost', stalled: 'Stalled' }[w.result];
  return `
      <div class="why__ribbon">${resultWord} · Boss ${w.bossNumber}</div>
      <header class="why__head">
        <div class="why__title">
          <h2>${h(w.headline)}</h2>
          <p class="why__sub">Here's why.</p>
        </div>
        <div class="why__facts">
          ${w.result === 'won' ? `<span data-tip="${h(w.rating)}. Stars come from how the whole round went: what you did in the city, the events, and this challenge (Energy left, how quickly).">${starsHtml(w.stars, 3, 'why__stars')}</span>` : `<span class="why__ko">${ficon(w.result === 'stalled' ? 'stall' : 'skull', 'icon--xl')}</span>`}
          <span class="why__chip">${ficon('clock')} ${w.seconds} s</span>
          <span class="why__chip">${ficon('energy')} Energy ${w.energy} / ${w.maxEnergy}</span>
          ${w.result !== 'won' ? `<span class="why__chip why__chip--boss">${ficon('boss')} Boss health left ${w.bossHealthLeft}</span>` : ''}
        </div>
      </header>`;
}

function foot(w, buttons) {
  return `
      ${w.advice ? `<p class="why__advice">${h(w.advice)}</p>` : ''}
      <footer class="why__foot">
        <div class="why__fact">
          <span class="why__factico">${ficon('info', 'icon--lg')}</span>
          <div><b>${h(w.fact.label)}</b><p>${h(w.fact.text)}</p><small>${h(w.fact.source)}</small></div>
        </div>
        <div class="why__buttons">
          ${buttons.map((b) => `<button class="btn ${b.primary ? 'btn--primary' : ''}" data-why-act="${b.act}">${h(b.label)}</button>`).join('')}
        </div>
      </footer>`;
}

const savedLines = (w) => w.saved.map((x) => `<p class="why__saved">${ficon(x.icon)} ${h(x.line)}</p>`).join('');
const hiddenLines = (w) => w.hidden.map((x) => `<p class="why__hidden"><b>${h(x.name)}</b> (hidden): ${h(x.text)}</p>`).join('');
const rewardLines = (w) => (w.reward ? w.reward.lines.map((l) => `<li>${ficon(l.icon)}<span>${h(l.text)}</span></li>`).join('') : '');

// ---------------------------------------------------------------- the two columns

function columns(w) {
  return `
      <div class="why__cols">
        <div class="why__col why__col--you">
          <h3>${ficon('trophy')} What carried you</h3>
          ${w.carried
            ? `<p class="why__lead">${h(w.carried.line)}</p><p class="why__because">${h(w.carried.because)}</p>`
            : '<p class="why__lead">You never landed a hit.</p>'}
          ${bars(w.dealt.slice(0, 5), 'you')}
          ${savedLines(w)}
        </div>
        <div class="why__col why__col--boss">
          <h3>${ficon('warning')} What hurt you</h3>
          ${w.hurt
            ? `<p class="why__lead">${h(w.hurt.line)}</p>${w.hurt.helps.slice(0, 2).map((t) => `<p class="why__because">${h(t)}</p>`).join('')}`
            : '<p class="why__lead">Nothing. Not one hit landed on you.</p>'}
          ${bars(w.taken, 'boss')}
          ${hiddenLines(w)}
        </div>
      </div>
      ${w.reward ? `<ul class="why__reward"><li class="why__reward-h">${ficon('trophy')}<b>You get</b></li>${rewardLines(w)}</ul>` : ''}`;
}

export function whyCardHtml(w, { buttons = [] } = {}) {
  return `
  <div class="why-backdrop">
    <section class="why why--${w.result}" role="dialog" aria-label="Why it went that way">
      ${head(w)}${columns(w)}${foot(w, buttons)}
    </section>
  </div>`;
}
