/*
  College (Version 1.3; PLAN.md section 7). "Timeline over the campus":
  the user's mix of two of the versions they compared.

    top     your "you" panel (with the watch), the year as a timeline of its
            eight months (September to April) with a block for each thing you
            did, and the latest result with End year
    below   the campus picture as a map, with a pin for each of the seven
            places (one per category), and the list of the place you picked

  A class is required each year: until one is taken, a flag over the Lecture
  Hall says so (the user's pick of three ways; it goes when you take a class
  and comes back with each new year).

  The campus is the campus picture with a pin for each place (the user's pick
  over two 3D models; the 3D city goes to the prep phase in Version 1.5,
  docs/design/city-3d/).

  This file only draws. Clicks, dice and events are run by
  src/ui/collegeController.js, and the rules are in src/engine/college.js.
  Styles: the "college screen" part of src/styles/college.css.
*/

import { showScreen } from '../ui/router.js';
import { mountCollege } from '../ui/collegeController.js';
import { data } from '../data/index.js';
import { icon } from '../ui/icons.js';
import { youPanel } from '../ui/youPanel.js';
import { moneyText } from '../ui/format.js';
import {
  categoryList, activitiesIn, diceHtml, gainChips, resultInfo, yearInfo, timeSlots, markOf, endWarnings,
  newsText, catColor, escapeHtml as h,
} from '../ui/collegeParts.js';

// ---------------------------------------------------------------- the campus

/*
  Where each place stands on the campus picture (public/assets/bg/college.webp),
  in percent of the picture: x across, y down. The pin's point touches (x, y).
*/
// Moved by the user in dev mode (2026-12-01).
export const PLACES = {
  classes: { name: 'Lecture Hall', x: 52.3, y: 62 },
  internships: { name: 'Career Center', x: 63.3, y: 37.2 },
  clubs: { name: 'Student Union', x: 19.3, y: 67.8 },
  employment: { name: 'Dining Hall', x: 78.4, y: 69.8 },
  projects: { name: 'Computer Lab', x: 43.2, y: 69.8 },
  rest: { name: 'Your Dorm', x: 93.7, y: 46.6 },
  socialize: { name: 'The Quad', x: 7.8, y: 68.7 }, // 1.7 left of where it was moved: at 1366 x 650 its name plate touched the Student Union's
};

let dept = 'programming'; // the department open in the Classes list

// ---------------------------------------------------------------- the screen

export const collegeScreen = {
  bg: 'college',
  watch: true,
  render(root) {
    // A department tab is handled here first; the controller then redraws ([data-redraw]).
    const onOwn = (e) => {
      const d = e.target.closest('[data-dept]');
      if (d) dept = d.dataset.dept;
    };
    root.addEventListener('click', onOwn, true);
    const stop = mountCollege(root, {
      render,
      onGraduate: () => showScreen('graduation'),
      onFailed: () => showScreen('ending'),
    });
    return () => {
      root.removeEventListener('click', onOwn, true);
      stop();
    };
  },
};

function render(s, ui) {
  const y = yearInfo(s);
  const cats = categoryList(s);
  const cat = cats.find((c) => c.id === ui.cat);
  // A class just taken opens its own department next time.
  if (ui.last?.act.cat === 'classes' && ui.fresh) dept = ui.last.act.dept;
  const acts = activitiesIn(s, ui.cat).filter((a) => ui.cat !== 'classes' || a.act.dept === dept);
  const needClass = y.held > 0;
  return `
    <div class="cm">
      <div class="cm-top">
        ${youPanel(s, { note: 'Point at the watch for stats, click it for your skills and projects.' })}
        ${timeline(s, y)}
        <section class="cm-now panel panel--tight">
          ${result(ui, y)}
          ${endBox(s, ui, y)}
        </section>
      </div>
      <div class="cm-main">
        ${campus(cats, ui, y, needClass, resultInfo(ui.last)?.fact)}
        ${list(s, cat, acts, ui, y)}
      </div>
    </div>`;
}

// ---------------------------------------------------------------- the timeline

function timeline(s, y) {
  const slots = timeSlots(s);
  const blocks = [];
  slots.forEach((sl, i) => {
    if (sl && !sl.first) return;
    if (sl) {
      const e = sl.e;
      blocks.push(`
        <span class="cm-block is-used" style="grid-column: span ${Math.min(sl.span, 8 - i)}; --c:${catColor(e.act.cat)}"
          data-tip-pos="below" data-tip="${h(e.act.name)}${e.outcome ? `: ${e.outcome.name}` : ''}${e.grade !== null ? ` (${markOf(e)})` : ''}">
          ${icon(e.act.icon)}<b>${h(e.act.name)}</b>${markOf(e) ? `<em>${e.grade !== null ? markOf(e) : e.outcome.name}</em>` : ''}
        </span>`);
    } else {
      blocks.push('<span class="cm-block"></span>');
    }
  });

  const bills = y.end;
  return `
    <section class="cm-year panel panel--tight">
      <header class="cm-year__head">
        <b>${y.name}</b><small>year ${y.year} of ${y.years}</small>
        <span class="cm-left"><strong>${y.left}</strong> of ${y.total} Time left</span>
      </header>
      <div class="cm-months">${data.college.months.map((m) => `<i>${m}</i>`).join('')}</div>
      <div class="cm-blocks">${blocks.join('')}</div>
      <div class="cm-nums">
        <span data-tip-pos="below" data-tip="${h(y.standing ? `${y.standing.name}. ${y.standing.result}` : 'The average of your class grades.')}"><small>GPA</small><b class="${y.probation ? 'text-boss' : ''}">${y.gpa}</b></span>
        <span data-tip-pos="below" data-tip="Paid when the year ends."><small>Bills due</small><b class="${bills.canPay ? '' : 'text-boss'}">${moneyText(bills.bill)}</b></span>
        <span><small>Money</small><b>${moneyText(y.money)}</b></span>
        <span><small>Energy</small><b class="${y.energy <= 0 ? 'text-boss' : ''}">${y.energy}/${y.maxEnergy}</b></span>
        ${y.borrow.has ? `<button class="btn btn--sm cm-borrow" data-borrow ${y.borrow.ok ? '' : 'aria-disabled="true"'} data-tip-pos="below" data-tip="${y.borrow.ok ? 'A friend lends it. It comes due when next year starts.' : h(y.borrow.why)}">${icon('hand-coins')} Borrow ${moneyText(y.borrow.amount)}</button>` : ''}
      </div>
    </section>`;
}

// ---------------------------------------------------------------- the latest result, and End year

function result(ui, y) {
  const info = resultInfo(ui.last);
  if (!info) {
    const n = newsText(ui.news);
    return `<div class="cl-res cl-res--idle" data-dice>${icon('map-pin', 'icon--lg')}<span>${n ? `<b>${h(n)}.</b> ` : ''}${y.name} year. Pick a place on campus, then something to do there.</span></div>`;
  }
  const { r } = info;
  return `
    <div class="cl-res cl-res--${info.tone}" data-dice style="--c:${catColor(r.act.cat)}">
      <div class="cl-res__top">
        <span class="cl-res__dice">${info.rolled ? diceHtml(r, 'md') : `<span class="cl-res__icon">${icon(r.act.icon, 'icon--lg')}</span>`}</span>
        <span class="cl-res__what after-roll">
          <small>${h(r.act.name)}</small>
          <b>${info.title}</b>
          ${info.math ? `<i data-tip="${h(info.mathTip)}">${info.math}</i>` : ''}
        </span>
      </div>
      <div class="cl-res__gains after-roll">${gainChips(info.gains) || '<span class="faint">Nothing gained.</span>'}</div>
      ${info.lines.length ? `<p class="cl-res__line after-roll" data-tip="${h(info.lines.join(' '))}">${h(info.lines[0])}</p>` : ''}
    </div>`;
}

function endBox(s, ui, y) {
  if (ui.confirmEnd) {
    return `
      <div class="cl-end is-asking">
        <span class="text-boss">${endWarnings(s).map(h).join(' ')} End the year?</span>
        <span class="cl-end__btns">
          <button class="btn btn--sm btn--ghost" data-cancel-end data-sound="back">Not yet</button>
          <button class="btn btn--sm btn--danger" data-end-year>End year</button>
        </span>
      </div>`;
  }
  const blocked = !y.end.ok;
  return `
    <div class="cl-end">
      <button class="btn ${y.left === 0 || (!blocked && y.left < 2) ? 'btn--primary' : ''}" data-end-year ${blocked ? 'aria-disabled="true"' : ''}
        data-tip="${blocked ? 'Take a class first: every year needs one.' : `Bills of ${moneyText(y.end.bill)} are paid, then the year's events arrive.`}">
        ${blocked ? icon('lock') : ''} End ${y.name} year ${icon('arrow-right')}</button>
    </div>`;
}

// ---------------------------------------------------------------- the campus map

function campus(cats, ui, y, needClass, fact) {
  const caption = fact ? `<p class="cm-fact after-roll">${icon('info')}<span><b>Did you know?</b> ${h(fact.text)} <i>${h(fact.source)}</i></span></p>` : '';
  return `
    <section class="cm-map">
      <div class="cm-pic">
        ${cats.map((c) => {
          const p = PLACES[c.id];
          const flag = needClass && c.id === 'classes';
          return `
            <button class="cm-pin ${c.id === ui.cat ? 'is-on' : ''} ${c.closed ? 'is-closed' : ''} ${flag ? 'is-needed' : ''}"
              data-cat="${c.id}" style="--c:${c.color}; left:${p.x}%; top:${p.y}%">
              ${flag ? `<span class="cm-flag">${icon('alert')} Take a class this year</span>` : ''}
              <span class="cm-plate"><b>${p.name}</b><small>${c.name}${c.closed ? ' · Junior year' : c.done ? ` · ${c.done} done` : ''}</small></span>
              <span class="cm-dot">${icon(c.closed ? 'lock' : c.icon)}</span>
            </button>`;
        }).join('')}
      </div>
      ${caption}
    </section>`;
}

// ---------------------------------------------------------------- the list of the place you picked

function list(s, cat, acts, ui, y) {
  const tabs = ui.cat === 'classes'
    ? `<nav class="cm-depts">${data.departments.map((d) => {
        const taken = s.college.classes.filter((c) => data.activities.find((a) => a.id === c.id)?.dept === d.id && c.passed).length;
        return `<button class="${d.id === dept ? 'is-on' : ''}" data-dept="${d.id}" data-redraw>${d.name}${taken ? `<sup>${taken}</sup>` : ''}</button>`;
      }).join('')}</nav>`
    : '';
  return `
    <section class="cm-list panel panel--tight" style="--c:${cat.color}">
      <header class="cm-list__head">
        <span class="cm-dot">${icon(cat.icon)}</span>
        <div><b>${PLACES[cat.id].name}</b><small>${cat.name} · ${h(cat.about)}</small></div>
      </header>
      ${tabs}
      <div class="cm-rows" data-n="${acts.length}">
        ${acts.map((a, i) => `
          <button class="cm-row ${a.ok ? '' : 'is-off'}" data-act="${a.act.id}" ${a.ok ? '' : 'aria-disabled="true"'} data-tip="${h(a.tip)}" ${i < 3 ? 'data-tip-pos="below"' : ''}>
            <span class="cm-row__name">
              <b>${a.act.code ? `<code>${a.act.code}</code>` : ''}${h(a.act.name)}</b>
              ${under(a)}
            </span>
            <span class="k-costs">${costs(a)}</span>
          </button>`).join('')}
      </div>
    </section>`;
}

// The line under an activity's name: what it gives, what it needs, or why it is closed.
function under(a) {
  if (!a.ok) {
    const done = a.kind === 'passed' || a.kind === 'done';
    return `<small class="k-why is-${a.kind}">${icon(done ? 'check' : 'lock')} ${h(a.why)}</small>`;
  }
  if (a.needs) return `<small>Needs ${h(a.needs)}</small>`;
  const gives = a.gains.map((g) => `${g.label || 'Money'} ${g.text}`).join(' · ');
  return `<small class="cm-gives">${gives || h(a.act.about)}</small>`;
}

// Time, Money, Energy, and the die with your bonus.
function costs(a) {
  return `
    <i>${icon('time')}${a.fig.time}</i>
    ${a.fig.money ? `<i class="${a.money < 0 ? 'is-neg' : 'is-pos'}">${a.fig.money}</i>` : ''}
    ${a.fig.energy ? `<i class="${a.act.energy > 0 ? 'is-pos' : a.tired ? 'is-neg' : ''}">${icon('energy')}${a.fig.energy}</i>` : ''}
    ${a.sides ? `<i class="k-die cl-d--${a.sides}"><em>d${a.sides}</em>${a.fig.bonus}</i>` : '<i class="k-noroll">no roll</i>'}`;
}
