/*
  Graduation summary (PLAN.md section 4, step 4): final stats, what your
  choices unlocked, and your four years at a glance. The point of this
  screen is the thesis: what you did in college decides what you start with.
*/

import { showScreen } from '../ui/router.js';
import { renderWatch, dockWatch } from '../ui/watch.js';
import { youPanel } from '../ui/youPanel.js';
import { icon } from '../ui/icons.js';
import { escapeHtml, moneyText } from '../ui/format.js';
import { bossList } from '../ui/ladder.js';
import { beginCareer } from '../ui/careerController.js';
import { skillList, catColor, timeSlots, markOf, gpaText } from '../ui/collegeParts.js';
import { standing } from '../engine/college.js';
import { state } from '../state.js';
import { showSkillNotes } from '../ui/skillNotes.js';
import { data } from '../data/index.js';
import { tip } from '../ui/tutorial.js';

export const graduationScreen = {
  bg: 'college',
  watch: true,

  render(root) {
    const s = state;
    s.phase = 'graduation';
    // Quiet: this screen lists the final stats itself, so the watch doesn't pop open.
    renderWatch(s.stats, { name: s.character.name, avatar: s.character.avatar }, { quiet: true });
    tip('graduation'); // Version 1.11

    const skills = skillList(s).reverse(); // in the order they were earned
    const st = standing(s); // Academic Excellence ... Poor Standing (data/college.js)
    const tone = st.id === 'poor' ? 'prob' : 'ok';
    const outcome = { excellence: 'You leave with honors.', good: 'A record worth showing.', satisfactory: 'A clean record.', poor: 'Recruiters can read a transcript: the Job Hunt will take 30% longer.' }[st.id];

    root.innerHTML = `
      <div class="grad">
        <header class="grad__head">
          <div class="hex"><div class="hex__inner">${icon('grades', 'icon--xl')}</div></div>
          <div>
            <p class="grad__eyebrow">Graduation day</p>
            <h2 class="grad__title">${escapeHtml(s.character.name)} graduated.</h2>
            <p class="muted">Everyone gets the same degree. What you did with your time is what you take with you.</p>
          </div>
        </header>

        <div class="grad__cols">
          <div class="grad__left">
          ${youPanel(s, { note: 'Your final stats are below.' })}
          <section class="panel panel--tight grad__stats">
            <h3 class="panel__title">final stats</h3>
            <div class="grad__grid">
              ${data.stats.map((st) => `
                <div class="grad__stat" data-tip="${st.tip}">
                  ${icon(st.key)}<span>${st.label}</span>
                  <b>${st.key === 'energy' ? `${s.stats.energy}/${s.stats.maxEnergy}` : st.key === 'money' ? moneyText(s.stats.money) : s.stats[st.key]}</b>
                </div>`).join('')}
            </div>
            <div class="grad__counters">
              ${data.counters.filter((k) => !k.key.startsWith('ai')).map((k) => `<span class="chip" data-tip="${k.label}">${k.short} <b>${s.counters[k.key]}</b></span>`).join('')}
              <span class="chip" data-tip="Classes passed">Classes <b>${s.college.classes.filter((c) => c.passed).length}</b></span>
            </div>
            <div class="grad__${tone}">${icon(tone === 'ok' ? 'check' : 'alert')} <span><b>GPA ${gpaText(s)}: ${st.name}.</b> ${outcome}</span></div>
          </section>
          </div>

          <section class="panel panel--tight grad__build">
            <h3 class="panel__title">skills you leave with: ${skills.length}</h3>
            <div class="grad__abs">
              ${skills.slice(0, skills.length > 7 ? 6 : 7).map((k) => `
                <div class="grad__ab is-on" data-tip="${escapeHtml(k.description)}">${icon(k.icon)}<span><b>${k.name}</b><small>${k.general[0]}</small></span></div>`).join('')}
              ${skills.length > 7 ? `<div class="grad__ab grad__ab--more">${icon('sparkles')}<span><small>and ${skills.length - 6} more. Click your watch to read them all.</small></span></div>` : ''}
            </div>
          </section>

          <section class="panel panel--tight grad__years">
            <h3 class="panel__title">your four years</h3>
            <div class="gt-year gt-year--head"><b class="gt-label"></b><div class="gt-blocks">${data.college.months.map((m) => `<i>${m}</i>`).join('')}</div><span class="gt-ev"></span></div>
            ${[1, 2, 3, 4].map((y) => yearRow(s, y)).join('')}
          </section>
        </div>

        <footer class="grad__foot">
          <div class="grad__ladder">${bossList(s.career.ladder)}</div>
          <div class="row">
            <button class="btn btn--ghost" data-action="title" data-sound="back">Back to title</button>
            <button class="btn" data-action="new">New run</button>
            <button class="btn btn--primary" data-action="career" data-autofocus>Start career ${icon('arrow-right')}</button>
          </div>
        </footer>
      </div>`;

    // Still: this screen lists the final stats, so the watch doesn't grow here.
    dockWatch(root.querySelector('[data-watch-slot]'), { expand: false });

    showSkillNotes(s); // graduation-day skills (Academic Honors)

    root.querySelector('[data-action="title"]').addEventListener('click', () => showScreen('title'));
    root.querySelector('[data-action="new"]').addEventListener('click', () => showScreen('creator'));
    root.querySelector('[data-action="career"]').addEventListener('click', () => beginCareer(s));
  },
};

// One year of the four-year timeline: its eight months, a block for each thing
// you did (as wide as its Time, with its grade or result), then its events.
function yearRow(s, year) {
  const slots = timeSlots(s, year);
  const evs = s.college.log.filter((e) => e.year === year && e.kind === 'event');
  const blocks = [];
  slots.forEach((sl, i) => {
    if (sl && !sl.first) return;
    if (!sl) return blocks.push('<span class="gt-block"></span>');
    const e = sl.e;
    const mark = e.grade !== null ? markOf(e) : e.outcome ? e.outcome.name[0] : '';
    blocks.push(`<span class="gt-block is-used" style="grid-column: span ${Math.min(sl.span, 8 - i)}; --c:${catColor(e.act.cat)}"
      data-tip="${escapeHtml(`${e.act.name}${e.outcome ? `: ${e.outcome.name}` : ''}${e.grade !== null ? ` (${markOf(e)})` : ''}`)}">
      ${icon(e.act.icon)}<b>${escapeHtml(shortName(e.act.name, sl.span))}</b>${mark ? `<i>${mark}</i>` : ''}</span>`);
  });
  return `
    <div class="gt-year">
      <b class="gt-label">Y${year}</b>
      <div class="gt-blocks">${blocks.join('')}</div>
      <span class="gt-ev" ${evs.length ? `data-tip="${escapeHtml(evs.map((ev) => `${ev.event.name}: ${ev.choice.label}`).join('. '))}"` : ''}>${evs.length ? `${icon('messages-square')}${evs.length}` : ''}</span>
    </div>`;
}

// Long names are cut to fit their block: about 11 letters a month.
function shortName(name, span = 1) {
  const max = 11 * span;
  return name.length > max ? `${name.slice(0, max - 1).trim()}…` : name;
}
