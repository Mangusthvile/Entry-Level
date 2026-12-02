/*
  Building blocks for the city (Version 1.5, src/screens/prep.js) that the
  endings use too. This file only makes HTML.

    ladderList(ladder)     the boss ladder, with the stars you have won
    starText(n)            "★★☆"
    bagHtml(s)             what you own: consumables (click one to use it in the
                           city), then equipment and utilities
    hqPanel(info, ui)      the boss preview over the city, with "Go to the fight"

  Buttons are marked so the screen can listen for them:
    data-use="pastry"      eat or drink an item in the city
    data-go                go to the fight (asks first about Time left and rent)
    data-close             close the boss preview
*/

import { data, byId } from '../data/index.js';
import { icon } from './icons.js';
import { escapeHtml, moneyText } from './format.js';
import { ladderSteps } from './fightParts.js';
import { usePrepItemStatus, consumablesCarried } from '../engine/career.js';

const h = escapeHtml;

// ---------------------------------------------------------------- the ladder

// "★★☆": stars won against a boss (the endings use it too).
export const starText = (n) => (n ? `<span class="cl-stars">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>` : '');

// Top to bottom, with every boss's name and the stars you won.
export function ladderList(ladder) {
  return `
    <ol class="cl-list" aria-label="The boss ladder">
      ${ladderSteps(ladder).map((st) => `
        <li class="cl-item is-${st.state}">
          <span class="ladder__step is-${st.state}">${st.n}</span>
          <span class="cl-item__name">${h(st.name)}</span>
          ${st.state === 'done' ? starText(st.stars) : st.state === 'current' ? '<small>next</small>' : ''}
        </li>`).join('')}
    </ol>`;
}

// ---------------------------------------------------------------- the bag

// An item's picture: its Raven pixel art if copied (npm run items), else its outline symbol.
export function itemPic(item, cls = '') {
  const art = item.art ? `<img class="ip__art" src="${import.meta.env.BASE_URL}assets/items/${item.art}.png" alt="" draggable="false" onerror="this.remove()">` : '';
  return `<span class="ip ${cls}">${art}${icon(item.icon)}</span>`;
}

export function bagHtml(s) {
  const ids = s.career.items;
  const stacks = [];
  for (const id of ids) {
    const found = stacks.find((x) => x.id === id);
    if (found) found.n += 1;
    else stacks.push({ id, n: 1, item: byId(data.items, id) });
  }
  const cons = stacks.filter((x) => x.item.kind === 'consumable');
  const kept = stacks.filter((x) => x.item.kind !== 'consumable');
  const chip = (x) => {
    const use = usePrepItemStatus(s, x.id);
    const tip = `${x.item.name}: ${x.item.text}${use.ok ? ' Click to use it now.' : use.why ? ` (${use.why})` : ''}`;
    return `<button class="bag__it ${use.ok ? 'is-usable' : ''}" ${use.ok ? `data-use="${x.id}"` : 'aria-disabled="true"'} data-tip="${h(tip)}">${itemPic(x.item)}${x.n > 1 ? `<i>${x.n}</i>` : ''}</button>`;
  };
  const empty = Math.max(0, data.prep.maxConsumables - consumablesCarried(s));
  return `
    <div class="bag">
      <div class="bag__row">${cons.map(chip).join('')}${'<span class="bag__it is-empty"></span>'.repeat(Math.min(empty, data.prep.maxConsumables - cons.length))}</div>
      ${kept.length ? `<div class="bag__row bag__row--kept">${kept.map(chip).join('')}</div>` : ''}
    </div>`;
}

// ---------------------------------------------------------------- the boss preview

export function hqPanel(info, ui) {
  const sc = info.scene;
  const warn = [];
  if (info.timeLeft > 0) warn.push(`You still have ${info.timeLeft} Time. It is lost when you go.`);
  if (!info.rent.paid) {
    if (info.rent.canPay) warn.push(`Rent ${moneyText(info.rent.amount)} is paid as you leave.`);
    else if (info.rent.endsRun) warn.push(`You can't pay the ${moneyText(info.rent.amount)} rent and nobody can help. Going ends the run.`);
    else warn.push(`You are ${moneyText(info.rent.short)} short for rent: your family will cover it (${info.rent.help} time${info.rent.help === 1 ? '' : 's'} left).`);
  }
  return `
    <section class="hq" role="dialog" aria-label="${h(info.boss.name)}">
      <header class="hq__head">
        <span class="hq__ico">${icon('swords', 'icon--lg')}</span>
        <div><b>${h(info.boss.name)}</b><small>Boss ${info.boss.number} · vs ${h(sc.opponent.toLowerCase())}</small></div>
        <button class="hq__x" data-close data-sound="close" aria-label="Close">${icon('close')}</button>
      </header>
      <div class="hq__meter"><b>${h(sc.meter)}</b><span>${sc.stages.map(h).join(' → ')}</span><small>${h(info.meterNote)}</small></div>
      <ul class="hq__atk">
        ${info.attacks.map((a) => `<li data-tip="${h(a.tip)}" tabindex="0"><span>${h(a.name)}</span><b>${h(a.cost)}</b></li>`).join('')}
      </ul>
      ${info.weak ? `<p class="hq__weak ${info.weakHave ? '' : 'is-missing'}">${icon('zap')} ${h(info.weak)}${info.weakHave ? '' : ". You don't have it."}</p>` : ''}
      <p class="hq__line">${icon('energy')} Energy <b>${info.energy}</b> · for the fight: <b>${info.fightItems.length ? info.fightItems.map((i) => h(i.name)).join(', ') : 'no items'}</b></p>
      <footer class="hq__foot">
        <small class="${warn.length ? 'is-bad' : ''}">${warn.length ? warn.map(h).join(' ') : 'Ready. The fight starts paused, so you can use an item first.'}</small>
        <button class="btn btn--primary" data-go data-autofocus>${ui.confirmGo ? 'Go anyway' : 'Go to the fight'} ${icon('arrow-right')}</button>
      </footer>
    </section>`;
}
