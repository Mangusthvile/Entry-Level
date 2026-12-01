/*
  College (PLAN.md section 7, Stage 3). Chosen in the College Lab: the
  "Four-Year Plan", with the stat watch docked in a "you" panel.

  All four years are on screen at once, one row each:
    - past years show what you did, the dice, and the event you got
    - the current year is the tall row you are filling
    - future years already show the time your job will take
  Under the plan: the ten activities as cards, then the "you" panel (with the
  watch in it) and the skills you have earned so far. (Until Version 1.2 this
  was "Your Build", which listed all 8 abilities with the locked ones greyed
  out. Skills are discovered, so nothing locked is shown any more.)

  This file only draws. Clicks, dice and events are run by
  src/ui/collegeController.js, and the rules are in src/engine/college.js.
  Styles: the "plan" section of src/styles/college.css.
*/

import { showScreen } from '../ui/router.js';
import { mountCollege } from '../ui/collegeController.js';
import { data } from '../data/index.js';
import { icon } from '../ui/icons.js';
import { youPanel } from '../ui/youPanel.js';
import {
  activityList, diceHtml, academicRisk, internshipFactTip, ACT_COLOR, skillList,
  gainsOf, gainChips, resultInfo, yearInfo,
} from '../ui/collegeParts.js';
import { newsText } from '../ui/collegeController.js';
import { signedMoney } from '../ui/format.js';

export const collegeScreen = {
  bg: 'college',
  watch: true,
  render: (root) => mountCollege(root, { render, onGraduate: () => showScreen('graduation') }),
};

function render(s, ui) {
  const y = yearInfo(s);
  return `
    <div class="plan">
      <section class="plan-top panel panel--tight">
        <div class="plan-rows">
          <div class="plan-row plan-row--head">
            <span class="plan-row__label">4-year plan</span>
            <span class="plan-row__bars"><i>fall</i><i>spring</i></span>
            <span class="plan-row__event">event</span>
          </div>
          ${[1, 2, 3, 4].map((yr) => row(s, yr, ui)).join('')}
        </div>

        <div class="plan-now">
          <div class="plan-now__dice" data-dice>${now(ui, y)}</div>
          <div class="plan-now__end">
            ${ui.confirmEnd
              ? `<span class="text-boss">${y.left} time unused. End anyway?</span>
                 <button class="btn btn--sm btn--ghost" data-cancel-end data-sound="back">No</button>
                 <button class="btn btn--sm btn--danger" data-end-year>End year</button>`
              : `<span class="muted"><b>${y.left}</b> of ${y.free} time left</span>
                 <button class="btn ${y.left === 0 ? 'btn--primary' : ''}" data-end-year>End year ${y.year} ${icon('arrow-right')}</button>`}
          </div>
        </div>
      </section>

      <section class="plan-grid">${activityList(s).map(card).join('')}</section>

      <div class="plan-bottom">
        ${youPanel(s, { note: `Point at the watch for stats. Its ring is this year's time: ${y.left} left.` })}
        <section class="plan-skills panel panel--tight">
          <span class="plan-skills__title"><span>your skills</span>
            ${academicRisk(s) ? `<em data-tip="Your Coursework is low. Graduating like this will make the job hunt longer.">${icon('alert')} coursework is low</em>` : '<i>click your watch to read them</i>'}</span>
          <div class="plan-skills__list">
            ${skillList(s).map((k) => `
              <span class="plan-skill" data-tip="${k.name}: ${k.general[0]}">${icon(k.icon)}<b>${k.name}</b></span>`).join('')}
            <span class="plan-skill plan-skill--hint">${icon('sparkles')} What you do here earns more.</span>
          </div>
        </section>
      </div>
    </div>`;
}

// One year of the plan: its blocks, and the event it had.
function row(s, yr, ui) {
  const c = s.college;
  const { job, total } = yearInfo(s);
  const state = yr < c.year ? 'past' : yr === c.year ? 'now' : 'future';
  const acts = c.log.filter((e) => e.year === yr && e.kind === 'activity');
  const event = c.log.find((e) => e.year === yr && e.kind === 'event');
  const used = (job?.time ?? 0) + acts.reduce((sum, e) => sum + e.act.time, 0);

  const bars = [];
  if (job) bars.push(`<span class="plan-bar plan-bar--job" style="flex:${job.time}" data-tip="Locked into your job: ${signedMoney(job.money)} a year">${icon('lock')}<b>job</b></span>`);
  for (const e of acts) {
    bars.push(`<span class="plan-bar plan-bar--act ${e === ui.last ? 'is-new' : ''}" style="flex:${e.act.time}; --c:${ACT_COLOR[e.id]}">
      ${icon(e.act.icon)}<b>${e.act.name}</b>${e.kept ? `<em>${e.kept}</em>` : ''}</span>`);
  }
  for (let i = used; i < total; i++) {
    bars.push(`<span class="plan-bar ${state === 'past' ? 'plan-bar--unused' : 'plan-bar--free'}" style="flex:1">${state === 'past' ? 'unused' : ''}</span>`);
  }

  // A hint for the future: internships open in year 2 (college.js "years").
  const internshipYear = data.activities.find((a) => a.id === 'internship').years?.[0];
  const note = yr === internshipYear && state === 'future' ? 'internships open' : '';
  return `
    <div class="plan-row plan-row--${state}">
      <span class="plan-row__label"><b>Y${yr}</b> ${data.college.yearNames[yr - 1]}</span>
      <span class="plan-row__bars">${bars.join('')}</span>
      <span class="plan-row__event">${event ? `${icon('messages-square')} ${event.event.name}` : note ? `<i>${note}</i>` : state === 'past' ? '' : '<i>?</i>'}</span>
    </div>`;
}

function card(a) {
  return `
    <button class="plan-card ${a.ok ? '' : 'is-off'} ${a.kind === 'done' ? 'is-done' : ''}" data-act="${a.act.id}" style="--c:${a.color}"
      ${a.ok ? '' : 'aria-disabled="true"'} ${a.act.id === 'internship' ? `data-tip="${internshipFactTip()}"` : ''}>
      <span class="plan-card__head">
        <span class="plan-card__icon">${icon(a.act.icon)}</span>
        <b>${a.act.name}</b>
        <span class="plan-card__time" data-tip="Takes ${a.act.time} time this year">${a.act.time}t</span>
      </span>
      ${a.act.subtitle ? `<span class="plan-card__sub">${a.act.subtitle}</span>` : ''}
      <span class="plan-card__gains">${gainChips(gainsOf(a))}</span>
      <span class="plan-card__foot">
        ${a.ok
          ? `${a.offer?.offer ? `<em>${a.offer.label.toLowerCase()}</em> · ` : ''}${a.act.rolled ? `${icon('dices')} ${a.twice ? 'roll x2, keep best' : 'roll d6'}` : 'no roll'}`
          : `<span class="plan-card__why">${icon(a.kind === 'done' ? 'check' : 'lock')} ${a.why}</span>`}
      </span>
    </button>`;
}

// The latest roll (or, at the start of a year, what the year paid).
function now(ui, y) {
  const info = resultInfo(ui.last);
  if (!info) {
    const n = newsText(ui.news);
    return `<div class="plan-now__idle">${icon('dices', 'icon--lg')}
      <span>${n ? `<b>${n}.</b> ` : ''}Year ${y.year} of ${y.years}. Pick activities below to fill this year's row.</span></div>`;
  }
  const { r } = info;
  return `
    <div class="plan-now__top">
      <span class="plan-now__roll">${r.dice.length ? diceHtml(r, 'md') : `<span class="text-accent">${icon(r.act.icon, 'icon--lg')}</span>`}</span>
      <b class="after-roll">${r.act.name}:<br>${info.title}</b>
    </div>
    <span class="plan-now__gains after-roll">${gainChips(info.gains)}</span>
    <small class="after-roll">${info.fact ? `${info.fact.text} (${info.fact.source})` : info.sentence}</small>`;
}
