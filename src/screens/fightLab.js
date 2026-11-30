/*
  Fight Lab (dev): a way into the fight screen before the career loop exists
  (Stage 6). Title screen -> "Fight Lab (dev)".

  Builds a character by playing four years of college with one of the
  simulator's named plans (scripts/sim-builds.js) and real dice, picks a boss,
  hands you up to 3 items, and opens the fight in one of the four layouts.

  Nothing here is saved, and finishFight() is never called: no stars, Energy
  or pay carry over. (Stars you win show on the lab's ladder until you leave.)
*/

import { data, byId } from '../data/index.js';
import { createState, lettersFromCode } from '../state.js';
import * as college from '../engine/college.js';
import { buildStatus, penaltyStatus } from '../engine/college.js';
import { starsFor } from '../engine/battle.js';
import { BUILDS } from '../../scripts/sim-builds.js';
import { showScreen } from '../ui/router.js';
import { icon } from '../ui/icons.js';
import { escapeHtml } from '../ui/format.js';
import { LAYOUTS } from './fightLayouts.js';

const h = escapeHtml;

// The lab's settings live here, so coming back from a fight keeps them.
const lab = {
  build: 'balanced',
  interest: 'games',
  finance: 'middleClass',
  type: 'INTJ',
  bossIndex: 0,
  items: ['coffee', 'rubberDuck'],
  layout: 1,
  character: null, // the state built from the settings above
  stars: [], // stars won in the lab, per boss index
};

// Four years of college with the build's plan (same rules as npm run sim).
function makeCharacter() {
  const build = BUILDS[lab.build];
  const finance = build.character?.finance ?? lab.finance; // poorBalanced is always Poor
  const s = createState({ name: 'Casey', interest: lab.interest, finance, personality: lettersFromCode(lab.type) });
  s.phase = 'college';
  college.startYear(s);
  for (let guard = 0; s.phase === 'college' && guard < 10; guard++) {
    const year = s.college.year;
    if (build.years) {
      for (const id of build.years[year - 1]) {
        if (college.activityStatus(s, byId(data.activities, id)).ok) college.doActivity(s, id);
      }
    } else {
      for (;;) {
        const open = data.activities.filter((a) => college.activityStatus(s, a).ok);
        if (open.length === 0 || Math.random() < 0.1) break;
        college.doActivity(s, open[Math.floor(Math.random() * open.length)].id);
      }
    }
    const ev = college.drawEvent(s);
    if (ev) {
      const ok = [0, 1].filter((i) => college.eventChoiceStatus(s, ev, i).ok);
      college.chooseEvent(s, ev, ok[Math.floor(Math.random() * ok.length)]);
    }
    college.finishYear(s);
  }
  s.phase = 'career';
  s.stats.energy = s.stats.maxEnergy;
  lab.character = s;
}

function startFight() {
  const s = lab.character;
  s.career.items = [...lab.items];
  s.stats.energy = s.stats.maxEnergy;
  const ids = s.career.ladder;
  showScreen('fight', {
    state: s,
    bossId: ids[lab.bossIndex],
    ladder: { ids, index: lab.bossIndex, stars: lab.stars },
    layout: lab.layout,
    buttons: [
      { label: 'Fight again', act: 'again', primary: true },
      { label: 'Back to Fight Lab', act: 'lab' },
    ],
    onDone(act, fight) {
      if (fight.result === 'won') {
        const stars = starsFor(fight.player.energy, fight.player.maxEnergy);
        lab.stars[lab.bossIndex] = Math.max(lab.stars[lab.bossIndex] ?? 0, stars);
      }
      if (act === 'again') startFight();
      else showScreen('fightLab');
    },
  });
}

function characterSummary(s) {
  const stats = data.stats.map((st) => `<span class="chip">${icon(st.key)} ${st.label} <b>${st.key === 'energy' ? s.stats.maxEnergy : s.stats[st.key]}</b></span>`).join('');
  const counters = data.counters.map((c) => `<span class="chip">${c.short} <b>${s.counters[c.key]}</b></span>`).join('');
  const abilities = buildStatus(s).map((b) => `
    <li class="${b.unlocked ? 'is-on' : ''}">${icon(b.unlocked ? b.ability.icon : 'lock')} ${b.ability.name}
      ${b.unlocked ? '' : `<small>${b.progress.map((p) => `${p.label} ${p.have}/${p.need}`).join(', ')}</small>`}</li>`).join('');
  const probation = penaltyStatus(s).filter((p) => p.active).map((p) => `<li class="is-bad">${icon('alert')} ${p.penalty.name}</li>`).join('');
  return `
    <div class="lab-chips">${stats}</div>
    <div class="lab-chips">${counters}</div>
    <ul class="lab-abilities">${abilities}${probation}</ul>`;
}

export const fightLabScreen = {
  bg: 'title',
  watch: false,

  render(root) {
    if (!lab.character) makeCharacter();
    const s = lab.character;
    const ids = s.career.ladder;

    const draw = () => {
      const build = BUILDS[lab.build];
      root.innerHTML = `
      <div class="lab">
        <header class="lab__head">
          <h1>Fight Lab <span class="faint">(dev)</span></h1>
          <p class="muted">Build a character, pick a boss and some items, and try the fight screen in each layout. Nothing here is saved.</p>
          <button class="btn btn--ghost btn--sm" data-act="title">Back to title</button>
        </header>

        <div class="lab__cols">
          <section class="panel panel--tight panel--accent">
            <h2 class="panel__title">character</h2>
            <label class="lab-field"><span>College plan</span>
              <select data-set="build">${Object.entries(BUILDS).map(([id]) => `<option value="${id}" ${id === lab.build ? 'selected' : ''}>${id}</option>`).join('')}</select>
            </label>
            <p class="lab-about faint">${h(build.about)}</p>
            <div class="lab-row">
              <label class="lab-field"><span>Interest</span>
                <select data-set="interest">${data.interests.map((i) => `<option value="${i.id}" ${i.id === lab.interest ? 'selected' : ''}>${i.name}</option>`).join('')}</select>
              </label>
              <label class="lab-field"><span>Finances</span>
                <select data-set="finance" ${build.character?.finance ? 'disabled title="This plan sets its own finances"' : ''}>${data.financeTiers.map((t) => `<option value="${t.id}" ${t.id === lab.finance ? 'selected' : ''}>${t.name}</option>`).join('')}</select>
              </label>
              <label class="lab-field"><span>Type</span>
                <select data-set="type">${data.personalityTypes.map((t) => `<option value="${t.code}" ${t.code === lab.type ? 'selected' : ''}>${t.code} ${t.title}</option>`).join('')}</select>
              </label>
            </div>
            <button class="btn btn--sm" data-act="reroll">${icon('dices')} Reroll college (new dice)</button>
            ${characterSummary(s)}
          </section>

          <section class="panel panel--tight panel--boss">
            <h2 class="panel__title">boss</h2>
            <div class="lab-bosses">${ids.map((id, i) => {
              const b = byId(data.bosses, id);
              return `<button class="lab-pick ${i === lab.bossIndex ? 'is-on' : ''}" data-boss="${i}">
                <b>${i + 1}</b> ${b.name} <small>${b.health} HP${lab.stars[i] ? ` · ${'★'.repeat(lab.stars[i])}` : ''}</small></button>`;
            }).join('')}</div>

            <h2 class="panel__title lab-gap">items <span class="faint">(${lab.items.length} of ${data.shop.maxCarried})</span></h2>
            <div class="lab-items">${data.items.map((it) => `
              <button class="lab-pick" data-add="${it.id}" ${lab.items.length >= data.shop.maxCarried ? 'disabled' : ''}>+ ${it.name}<small>${it.text}</small></button>`).join('')}</div>
            <div class="lab-carried">${lab.items.length
              ? lab.items.map((id, i) => `<button class="chip chip--accent" data-remove="${i}" title="Remove">${byId(data.items, id).name} ×</button>`).join('')
              : '<span class="faint">Carrying nothing</span>'}</div>
          </section>

          <section class="panel panel--tight">
            <h2 class="panel__title">layout</h2>
            <div class="lab-layouts">${LAYOUTS.map((l) => `
              <button class="lab-layout ${l.n === lab.layout ? 'is-on' : ''}" data-layout="${l.n}">
                <span class="lab-layout__n">${l.label}</span>
                <b>${l.name}</b>
              </button>`).join('')}</div>
            ${(() => {
              const l = LAYOUTS.find((x) => x.n === lab.layout) ?? LAYOUTS[0];
              // WIP: layouts 5 to 10 and B have their HTML but no CSS yet (docs/NEXT_CHAT.md).
              const wip = l.n >= 5 ? ' <span class="text-boss">Not styled yet: it will look broken.</span>' : '';
              return `<p class="lab-about muted"><b>${l.label} ${l.name}.</b> ${h(l.about)}${wip}</p>`;
            })()}
            <button class="btn btn--primary btn--lg lab-go" data-act="fight" data-autofocus>${icon('play')} Fight ${h(byId(data.bosses, ids[lab.bossIndex]).name)}</button>
          </section>
        </div>
      </div>`;
    };

    draw();

    const onChange = (e) => {
      const key = e.target.dataset.set;
      if (!key) return;
      lab[key] = e.target.value;
      makeCharacter();
      lab.stars = [];
      fightLabScreen.render(root);
    };
    const onClick = (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.act === 'title') return showScreen('title');
      if (t.dataset.act === 'fight') return startFight();
      if (t.dataset.act === 'reroll') { makeCharacter(); lab.stars = []; }
      if (t.dataset.boss) lab.bossIndex = Number(t.dataset.boss);
      if (t.dataset.add && lab.items.length < data.shop.maxCarried) lab.items.push(t.dataset.add);
      if (t.dataset.remove) lab.items.splice(Number(t.dataset.remove), 1);
      if (t.dataset.layout) lab.layout = Number(t.dataset.layout);
      fightLabScreen.render(root);
    };
    root.onchange = onChange;
    root.onclick = onClick;
    return () => {
      root.onchange = null;
      root.onclick = null;
    };
  },
};
