/*
  The "why" card (PLAN.md section 8): shown after every fight, win or lose.
  The sentences come from src/engine/why.js; this file only lays them out.

  Use:
    root.append(whyCard(why, { buttons: [{ label: 'Fight again', act: 'again', primary: true }] }));
  Each button gets data-why-act="<act>"; the caller listens for clicks.

  The defeat endings (src/screens/ending.js) reuse bars() in their own layouts.
*/

import { ficon } from './fightIcons.js';
import { starsHtml } from './fightParts.js';
import { escapeHtml } from './format.js';

const h = escapeHtml;

export function bars(rows, side) {
  if (!rows.length) return '<p class="why__none">Nothing.</p>';
  const max = Math.max(...rows.map((r) => r.amount)) || 1;
  return `<ul class="why__bars why__bars--${side}">${rows.map((r) => `
    <li>
      <span class="why__barname">${r.icon ? ficon(r.icon) : ''}${h(r.name)}</span>
      <span class="why__bar"><span style="--value: ${r.amount / max}"></span></span>
      <b>${r.amount}</b><small>${r.share}%</small>
    </li>`).join('')}</ul>`;
}

// The two columns: what carried you, and what hurt you. (The endings use them too.)
export function whyColsHtml(w) {
  return `
      <div class="why__cols">
        <div class="why__col why__col--you">
          <h3>${ficon('trophy')} What carried you</h3>
          ${w.carried
            ? `<p class="why__lead">${h(w.carried.line)}</p><p class="why__because">${h(w.carried.because)}</p>`
            : '<p class="why__lead">You never landed a hit.</p>'}
          ${bars(w.dealt, 'you')}
        </div>
        <div class="why__col why__col--boss">
          <h3>${ficon('warning')} What hurt you</h3>
          ${w.hurt
            ? `<p class="why__lead">${h(w.hurt.line)}</p>${w.hurt.helps.map((t) => `<p class="why__because">${h(t)}</p>`).join('')}`
            : '<p class="why__lead">Nothing. Not one hit landed on you.</p>'}
          ${bars(w.taken, 'boss')}
        </div>
      </div>`;
}

export function whyCardHtml(w, { buttons = [] } = {}) {
  const resultClass = `why--${w.result}`;
  const resultWord = { won: 'Won', lost: 'Lost', stalled: 'Stalled' }[w.result];
  return `
  <div class="why-backdrop">
    <section class="why ${resultClass}" role="dialog" aria-label="Why it went that way">
      <div class="why__ribbon">${resultWord} · Boss ${w.bossNumber}</div>
      <header class="why__head">
        <div class="why__title">
          <h2>${h(w.headline)}</h2>
          <p class="why__sub">Here's why.</p>
        </div>
        <div class="why__facts">
          ${w.result === 'won' ? starsHtml(w.stars, 3, 'why__stars') : `<span class="why__ko">${ficon(w.result === 'stalled' ? 'stall' : 'skull', 'icon--xl')}</span>`}
          <span class="why__chip">${ficon('clock')} ${w.seconds} s</span>
          <span class="why__chip">${ficon('energy')} Energy ${w.energy} / ${w.maxEnergy}</span>
          ${w.result !== 'won' ? `<span class="why__chip why__chip--boss">${ficon('boss')} Boss health left ${w.bossHealthLeft}</span>` : ''}
        </div>
      </header>

      ${whyColsHtml(w)}

      ${w.advice ? `<p class="why__advice">${h(w.advice)}</p>` : ''}

      <footer class="why__foot">
        <div class="why__fact">
          <span class="why__factico">${ficon('info', 'icon--lg')}</span>
          <div><b>Did you know?</b><p>${h(w.fact.text)}</p><small>${h(w.fact.source)}</small></div>
        </div>
        <div class="why__buttons">
          ${buttons.map((b) => `<button class="btn ${b.primary ? 'btn--primary' : ''}" data-why-act="${b.act}">${h(b.label)}</button>`).join('')}
        </div>
      </footer>
    </section>
  </div>`;
}
