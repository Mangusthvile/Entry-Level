/*
  Graduation summary (PLAN.md section 4, step 4): final stats, what your
  choices unlocked, and your four years at a glance. The point of this
  screen is the thesis: what you did in college decides what you start with.
*/

import { showScreen } from '../ui/router.js';
import { renderWatch, dockWatch } from '../ui/watch.js';
import { youPanel } from '../ui/youPanel.js';
import { icon } from '../ui/icons.js';
import { escapeHtml, formatEffect, moneyText } from '../ui/format.js';
import { bossList } from '../ui/ladder.js';
import { beginCareer } from '../ui/careerController.js';
import { buildList, probation, ACT_COLOR } from '../ui/collegeParts.js';
import { state } from '../state.js';
import { data } from '../data/index.js';

export const graduationScreen = {
  bg: 'college',
  watch: true,

  render(root) {
    const s = state;
    s.phase = 'graduation';
    // Quiet: this screen lists the final stats itself, so the watch doesn't pop open.
    renderWatch(s.stats, { name: s.character.name, avatar: s.character.avatar }, { quiet: true });

    const build = buildList(s);
    const on = build.filter((b) => b.unlocked);
    const off = build.filter((b) => !b.unlocked);
    const prob = probation(s);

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
              ${data.counters.map((k) => `<span class="chip" data-tip="${k.label}">${k.short} <b>${s.counters[k.key]}</b></span>`).join('')}
            </div>
            ${prob.active
              ? `<div class="grad__prob">${icon('alert')} <span><b>Academic Probation.</b> Coursework ${prob.have}, under ${prob.need}. The Job Hunt starts with 30% more health.</span></div>`
              : `<div class="grad__ok">${icon('check')} Coursework ${prob.have}: no probation.</div>`}
          </section>
          </div>

          <section class="panel panel--tight grad__build">
            <h3 class="panel__title">your build: ${on.length} of ${build.length} unlocked</h3>
            <div class="grad__abs">
              ${on.map((b) => `
                <div class="grad__ab is-on" data-tip="${b.ability.text}">${icon(b.ability.icon)}<span><b>${b.ability.name}</b><small>${unlockedBy(b)}</small></span></div>`).join('')}
              ${off.map((b) => `
                <div class="grad__ab" data-tip="${b.ability.text}">${icon('lock')}<span><b>${b.ability.name}</b><small>Needed ${b.needText}</small></span></div>`).join('')}
            </div>
          </section>

          <section class="panel panel--tight grad__years">
            <h3 class="panel__title">your four years, then five bosses</h3>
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

    root.querySelector('[data-action="title"]').addEventListener('click', () => showScreen('title'));
    root.querySelector('[data-action="new"]').addEventListener('click', () => showScreen('creator'));
    root.querySelector('[data-action="career"]').addEventListener('click', () => beginCareer(s));
  },
};

// "From: Personal Project x2" (which activities raised what this ability needed).
function unlockedBy(b) {
  if (!b.progress.length) return 'Always yours';
  const keys = b.progress.map((p) => p.key);
  const counts = {};
  for (const e of state.college.log) {
    if (e.kind !== 'activity' && e.kind !== 'event') continue;
    if (!keys.some((k) => (e.effect?.[k] ?? 0) > 0)) continue;
    const name = e.kind === 'activity' ? e.act.name : e.event.name;
    counts[name] = (counts[name] ?? 0) + 1;
  }
  const list = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([n, k]) => (k > 1 ? `${n} x${k}` : n));
  return list.length ? `From ${list.join(', ')}` : b.needText;
}

function yearRow(s, year) {
  const entries = s.college.log.filter((e) => e.year === year);
  const acts = entries.filter((e) => e.kind === 'activity');
  const ev = entries.find((e) => e.kind === 'event');
  const job = entries.find((e) => e.kind === 'job');
  return `
    <div class="grad__year">
      <b class="grad__yearnum">Y${year}</b>
      <div class="grad__chips">
        ${job ? `<span class="grad__chip grad__chip--job">${icon('lock')} Job</span>` : ''}
        ${acts.map((e) => `<span class="grad__chip" style="--c:${ACT_COLOR[e.id]}">${icon(e.act.icon)} ${e.act.name}${e.kept ? ` <i>${e.kept}</i>` : ''}</span>`).join('') || '<span class="faint">Nothing</span>'}
        ${ev ? `<span class="grad__chip grad__chip--ev" data-tip="${escapeHtml(`${ev.event.name}: ${ev.choice.label}. ${formatEffect(ev.effect) || 'Nothing changed'}`)}">${icon('messages-square')} ${ev.event.name}</span>` : ''}
      </div>
    </div>`;
}
