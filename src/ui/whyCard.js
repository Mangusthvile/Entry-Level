/*
  The "why" card (PLAN.md section 8): shown after every fight, win or lose.
  The sentences come from src/engine/why.js; this file only lays them out.

  Use:
    root.insertAdjacentHTML('beforeend', whyCardHtml(why, { buttons: [{ label: 'Next round', act: 'next', primary: true }] }));
  Each button gets data-why-act="<act>"; the caller listens for clicks.

  Version 1.6: every bar names the skill behind its action ("Show Portfolio ·
  Portfolio"), and the card shows the Energy your support actions kept, the
  hidden conditions that cost you (named after the fact) and the win's reward.
  Three layouts to compare (WHY_LAYOUTS), switched with the numbers in the
  card's corner:
    1 Columns  the old two columns, with the new parts added in them
    2 Ledger   one table of everything that happened, rewards on the side
    3 Story    three numbered steps, one sentence each, rewards as tiles
*/

import { ficon } from './fightIcons.js';
import { starsHtml } from './fightParts.js';
import { escapeHtml } from './format.js';

const h = escapeHtml;
export const WHY_LAYOUTS = ['Columns', 'Ledger', 'Story'];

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

function head(w, picked) {
  const resultWord = { won: 'Won', lost: 'Lost', stalled: 'Stalled' }[w.result];
  return `
      <div class="why__ribbon">${resultWord} · Boss ${w.bossNumber}
        <span class="pt__versions why__versions"><span>Card</span>${WHY_LAYOUTS.map((n, i) => `<button class="${picked === i + 1 ? 'is-on' : ''}" data-why-layout="${i + 1}" data-tip="${n}">${i + 1}</button>`).join('')}</span>
      </div>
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
      </header>`;
}

function foot(w, buttons) {
  return `
      ${w.advice ? `<p class="why__advice">${h(w.advice)}</p>` : ''}
      <footer class="why__foot">
        <div class="why__fact">
          <span class="why__factico">${ficon('info', 'icon--lg')}</span>
          <div><b>Did you know?</b><p>${h(w.fact.text)}</p><small>${h(w.fact.source)}</small></div>
        </div>
        <div class="why__buttons">
          ${buttons.map((b) => `<button class="btn ${b.primary ? 'btn--primary' : ''}" data-why-act="${b.act}">${h(b.label)}</button>`).join('')}
        </div>
      </footer>`;
}

const savedLines = (w) => w.saved.map((x) => `<p class="why__saved">${ficon(x.icon)} ${h(x.line)}</p>`).join('');
const hiddenLines = (w) => w.hidden.map((x) => `<p class="why__hidden"><b>${h(x.name)}</b> (hidden): ${h(x.text)}</p>`).join('');
const rewardLines = (w) => (w.reward ? w.reward.lines.map((l) => `<li>${ficon(l.icon)}<span>${h(l.text)}</span></li>`).join('') : '');

// ---------------------------------------------------------------- 1 Columns

function layout1(w) {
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
      ${w.reward ? `<ul class="why__reward1"><li class="why__reward1-h">${ficon('trophy')}<b>You get</b></li>${rewardLines(w)}</ul>` : ''}`;
}

// ---------------------------------------------------------------- 2 Ledger

function layout2(w) {
  const max = Math.max(1, ...w.dealt.map((d) => d.amount), ...w.taken.map((d) => d.amount));
  const row = (cls, icon, name, from, amount, share, unit) => `
          <tr class="${cls}">
            <td>${icon ? ficon(icon) : ''}</td><td>${h(name)}</td><td class="why2__from">${h(from)}</td>
            <td><span class="why__bar"><span style="--value: ${amount / max}"></span></span></td>
            <td class="why2__n">${unit}${amount}</td><td class="why2__n faint">${share === '' ? '' : `${share}%`}</td>
          </tr>`;
  const rows = [
    `<tr class="why2__sec"><td colspan="6">${ficon('trophy')} what moved the ${h(w.meter.toLowerCase())} meter</td></tr>`,
    ...w.dealt.slice(0, 6).map((d) => row('is-you', d.icon, d.name, d.from, d.amount, d.share, '+')),
    ...w.saved.map((d) => row('is-saved', d.icon, d.name, `${d.from} · Energy kept`, d.amount, '', '+')),
    `<tr class="why2__sec is-boss"><td colspan="6">${ficon('warning')} what cost you Energy</td></tr>`,
    ...w.taken.map((d) => row('is-boss', 'boss', d.name, 'the challenge', d.amount, d.share, '-')),
  ].join('');
  return `
      <div class="why2">
        <div class="why2__main">
          <table class="why2__table"><tbody>${rows}</tbody></table>
          ${w.carried ? `<p class="why__because"><b>${h(w.carried.name)}:</b> ${h(w.carried.because)}</p>` : ''}
          ${w.hurt?.helps[0] ? `<p class="why__because"><b>${h(w.hurt.name)}:</b> ${h(w.hurt.helps[0])}</p>` : ''}
        </div>
        <aside class="why2__side">
          ${w.reward ? `<h3>${ficon('trophy')} you get</h3><ul class="why2__reward">${rewardLines(w)}</ul>` : `<h3>${ficon('skull')} no reward</h3><p class="why__because">The run ends here.</p>`}
          ${w.hidden.length ? `<h3 class="is-boss">${ficon('warning')} it caught up with you</h3>${hiddenLines(w)}` : ''}
        </aside>
      </div>`;
}

// ---------------------------------------------------------------- 3 Story

function layout3(w) {
  const step = (n, cls, title, body) => `
        <section class="why3__step ${cls}"><span class="why3__n">${n}</span><div><h3>${title}</h3>${body}</div></section>`;
  const top = w.dealt.slice(0, 4).map((d) => `<span class="why3__chip">${ficon(d.icon)}${h(d.name)} <i>${h(d.from)}</i> <b>${d.share}%</b></span>`).join('');
  const tiles = w.reward ? w.reward.lines.map((l) => `<div class="why3__tile">${ficon(l.icon, 'icon--lg')}<span>${h(l.text)}</span></div>`).join('') : '';
  return `
      <div class="why3">
        ${step(1, 'is-you', 'What carried you', w.carried
          ? `<p class="why__lead">${h(w.carried.line)}</p><p class="why__because">${h(w.carried.because)}</p><div class="why3__chips">${top}</div>${savedLines(w)}`
          : '<p class="why__lead">You never landed a hit.</p>')}
        ${step(2, 'is-boss', 'What hurt you', w.hurt
          ? `<p class="why__lead">${h(w.hurt.line)}</p>${w.hurt.helps.slice(0, 2).map((t) => `<p class="why__because">${h(t)}</p>`).join('')}${hiddenLines(w)}`
          : '<p class="why__lead">Nothing. Not one hit landed on you.</p>')}
        ${w.reward ? step(3, 'is-win', 'What you take with you', `<div class="why3__tiles">${tiles}</div>`) : ''}
      </div>`;
}

const LAYOUTS = [layout1, layout2, layout3];

export function whyCardHtml(w, { buttons = [], layout = 1 } = {}) {
  return `
  <div class="why-backdrop">
    <section class="why why--${w.result} why--l${layout}" role="dialog" aria-label="Why it went that way">
      ${whyInner(w, { buttons, layout })}
    </section>
  </div>`;
}

// The inside of the card (the switcher redraws only this).
export function whyInner(w, { buttons = [], layout = 1 } = {}) {
  return `${head(w, layout)}${LAYOUTS[layout - 1](w)}${foot(w, buttons)}`;
}
