/*
  Dev-only Data Viewer (Stage 1). Shows every data table from src/data/ and
  the live game state, so content and state can be checked without a real
  screen. Remove before the class conference, like the UI Kit.
*/

import { showScreen } from '../ui/router.js';
import { renderWatch } from '../ui/watch.js';
import { data, byId } from '../data/index.js';
import { state, newRun, resetState } from '../state.js';

// ---------------------------------------------------------------- helpers

const esc = (v) =>
  String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const LABELS = {
  ...Object.fromEntries(data.stats.map((s) => [s.key, s.label])),
  ...Object.fromEntries(data.counters.map((c) => [c.key, c.label])),
  [data.maxEnergy.key]: data.maxEnergy.label,
  energyRestorePct: 'Restore % of max Energy',
};

const sign = (n) => (n > 0 ? `+${n}` : `${n}`);

// { skill: 1, maxEnergy: -3 }  ->  "Skill +1, Max Energy -3"
function effectText(effect) {
  const parts = Object.entries(effect ?? {}).map(([k, v]) => `${LABELS[k] ?? k} ${sign(v)}`);
  return parts.length ? parts.join(', ') : 'nothing';
}

// { portfolio: 4 }  ->  "Portfolio 4+"
function needsText(needs) {
  if (!needs) return 'always';
  return Object.entries(needs).map(([k, v]) => `${LABELS[k] ?? k} ${v}+`).join(', ');
}

const skillName = (id) => byId(data.skills, id).name;
const bossName = (id) => byId(data.bosses, id).name;
const sourceName = (id) => byId(data.sources, id).name;

function attackText(a) {
  const bits = [a.heal ? `boss heals ${a.heal}` : `${a.damage} damage`];
  if (a.growsPerUse) bits.push(`+${a.growsPerUse} each use`);
  if (a.perAiShortcut) bits.push(`+${a.perAiShortcut} per AI shortcut`);
  if (a.technical) bits.push('technical');
  if (a.halvedIf?.skill) bits.push(`halved if you have ${skillName(a.halvedIf.skill)}`);
  if (a.halvedIf?.min) bits.push(`halved if ${needsText(a.halvedIf.min)}`);
  if (a.disables) bits.push(`disables ${skillName(a.disables)}`);
  return `<strong>${esc(a.name)}</strong>: ${esc(bits.join(', '))}`;
}

function factList(ids) {
  if (!ids?.length) return '<span class="faint">none</span>';
  return ids.map((id) => `<code>${esc(id)}</code>`).join(' ');
}

function table(headers, rows) {
  return `
    <table class="data-table">
      <thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>`;
}

const panel = (title, body) => `<section class="panel"><h3 class="panel__title">${esc(title)}</h3>${body}</section>`;

// ---------------------------------------------------------------- data sections

const SECTIONS = {
  creator: () =>
    panel(
      'interests',
      table(
        ['Interest', 'Start bonus', 'Final boss', 'Flavor (draft)'],
        data.interests.map((i) => [
          esc(i.name),
          esc(effectText(i.startBonus)),
          esc(bossName(i.finalBoss)),
          esc(Object.values(i.flavor).join(' / ')),
        ]),
      ),
    ) +
    panel(
      'finance tiers',
      table(
        ['Tier', 'Difficulty', 'Start money', 'Money per year', 'Bills a year', 'Family help'],
        data.financeTiers.map((t) => [
          esc(t.name),
          esc(t.difficulty),
          t.startMoney,
          sign(t.moneyPerYear),
          t.bill,
          t.familyHelp.unlimited ? 'always' : `${t.familyHelp.times} time(s)`,
        ]),
      ),
    ) +
    panel(
      'personality',
      table(
        ['Type', 'Attributes', 'Skills', 'Hidden', 'Event odds'],
        data.personalityTypes.map((ty) => [
          `<strong>${ty.code}</strong> ${esc(ty.title)}`,
          esc(Object.entries(ty.attributes).map(([k, n]) => `${k} ${n}`).join(', ')),
          esc(ty.skills.join(', ')),
          esc(ty.hidden),
          esc(Object.entries(ty.eventOdds).map(([k, n]) => `${k} x${n}`).join(', ')),
        ]),
      ),
    ),

  college: () =>
    data.categories.map((cat) =>
      panel(
        cat.name.toLowerCase(),
        table(
          ['Activity', 'Time', 'Money', 'Energy', 'Roll', 'Gain', 'Needs', 'Hands out', 'Facts'],
          data.activities.filter((a) => a.cat === cat.id).map((a) => [
            `<strong>${esc(a.name)}</strong><br><span class="faint">${esc(a.about ?? '')}</span>`,
            a.time,
            a.pay ? `by result, up to ${sign(Math.max(...Object.values(a.pay)))}` : a.money ? sign(a.money) : '',
            a.energy ? sign(a.energy) : '',
            a.difficulty ? `${esc(data.difficulty[a.difficulty].name)} (d${data.difficulty[a.difficulty].sides})<br><span class="faint">${esc((a.attrs ?? []).map((k) => LABELS[k]).join(', '))}</span>` : 'no',
            esc(effectText(a.gain)),
            esc([needsText(a.needs), (a.after ?? []).length ? `after ${a.after.join(', ')}` : '', a.needsProject ? `a ${a.needsProject.join(' or ')}` : '', a.years ? `years ${a.years.join(', ')}` : ''].filter(Boolean).join('; ')),
            esc([a.award ? `skill ${a.award.skill} (${a.award.atLeast}+)` : '', a.makes ? `project ${a.makes}` : ''].filter(Boolean).join('; ')),
            factList(a.facts),
          ]),
        ),
      )).join('') +
    panel(
      'results',
      table(
        ['Result', 'From this share of the die'],
        data.outcomes.map((o) => [esc(o.name), `${Math.round(o.from * 100)}%`]),
      ),
    ),

  abilities: () =>
    panel(
      'skills',
      table(
        ['Skill', 'Type', 'How you earn it', 'Exact effects', 'Loss'],
        data.skills.map((k) => [`<strong>${esc(k.name)}</strong>`, esc(k.type), esc(k.acquisition.text), esc(k.exact.join(' ')), esc(k.loss?.text ?? '')]),
      ),
    ) +
    panel(
      'hidden conditions (never listed for players)',
      table(['Condition', 'Cause', 'Consequence'], data.hiddenConditions.map((p) => [`<strong>${esc(p.name)}</strong>`, esc(p.cause), esc(p.consequence)])),
    ),

  career: () =>
    panel(
      `rounds (Time ${data.prep.timePerRound.join(', ')}; rent ${data.prep.rent}, paycheck ${data.prep.paycheck} after ${data.prep.employedAfter})`,
      table(
        ['Place', 'Builds', 'Sells', 'Activities (Time)'],
        data.places.map((p) => [
          `<strong>${esc(p.name)}</strong>`,
          esc(p.builds),
          esc(p.sells.join(', ')),
          esc(data.prepActivities.filter((a) => a.place === p.id).map((a) => `${a.name} (${a.time})`).join(', ')),
        ]),
      ),
    ) +
    panel(
      `items (carry up to ${data.prep.maxConsumables} consumables)`,
      table(['Item', 'Kind', 'Cost', 'Effect'], data.items.map((i) => [`<strong>${esc(i.name)}</strong>`, esc(i.kind), i.cost ?? '-', esc(i.text)])),
    ) +
    panel(
      'fight rules',
      table(
        ['Rule', 'Value'],
        [
          ['Player acts every', `${data.fight.playerInterval} s`],
          ['Boss acts every', `${data.fight.bossInterval} s`],
          ['Teammate acts every', `${data.fight.teammateInterval} s`],
          ['Target length', `${data.fight.targetLengthSeconds.min} to ${data.fight.targetLengthSeconds.max} s at 1x`],
          ['After a win', esc(effectText(data.fight.afterWin))],
          ['Stars (from the round Score)', data.score.roundStars.map((r) => `Round ${r.round}: 2★ ${r.great.toLocaleString('en-US')}, 3★ ${r.exceptional.toLocaleString('en-US')}`).join('; ')],
          ['City events', `one per round from round ${data.prep.eventsFromRound}`],
        ],
      ),
    ),

  bosses: () =>
    panel(
      'bosses (balanced with npm run sim; Version 1.6 added fits and rewards)',
      table(
        ['#', 'Boss', 'Health', 'Attacks', 'Counts each kind of action', 'Reward', 'Facts'],
        data.bosses.map((b) => [
          b.number + (b.interest ? `<br><span class="faint">${esc(b.interest)}</span>` : ''),
          `<strong>${esc(b.name)}</strong>`,
          b.health,
          b.attacks.map(attackText).join('<br>'),
          Object.entries(b.fits).map(([type, x]) => `${esc(data.actionTypes[type])} x${x}`).join('<br>'),
          b.reward ? esc(b.reward.text) : '-',
          factList(b.facts),
        ]),
      ),
    ),

  events: () => {
    const rows = (list) =>
      list.map((e) => [
        `<strong>${esc(e.name)}</strong>` +
          (e.sender ? `<br><span class="muted">from ${esc(e.sender)}: "${esc(e.lead)}"</span>` : '') +
          (e.needs ? `<br><span class="faint">needs ${esc(needsText(e.needs))}</span>` : ''),
        ...e.choices.map(
          (c) =>
            `${esc(c.label)}<br><span class="muted">${c.roll ? `roll ${c.roll.atLeast}+: ` : ''}${esc(effectText(c.effect))}</span>`,
        ),
        factList(e.facts),
      ]);
    return (
      panel('college events', table(['Event', 'Choice A', 'Choice B', 'Fact'], rows(data.collegeEvents))) +
      panel('career events', table(['Event', 'Choice A', 'Choice B', 'Fact'], rows(data.careerEvents)))
    );
  },

  endings: () =>
    panel(
      'defeat endings',
      table(['Boss', 'Title', 'Advice'], data.defeatEndings.map((d) => [esc(bossName(d.boss)), esc(d.title), esc(d.advice)])),
    ) +
    panel(
      'final endings',
      table(
        ['Ending', 'Final Score from', 'Games', 'Software'],
        data.finalEndings.map((e) => [`<strong>${esc(e.name)}</strong>`, e.minScore.toLocaleString('en-US'), esc(e.text.games), esc(e.text.software)]),
      ),
    ) +
    panel('ending screen', `<p>Facts: ${factList(data.endingFacts)}. After a win: games ${factList(data.winFacts.games)}, software ${factList(data.winFacts.software)}.</p><p class="muted">${esc(data.salaryJoke)}</p>`),

  facts: () =>
    panel(
      `facts (${data.facts.length}, Version 1.10: the design's table, checked against the papers)`,
      table(['Id', 'Type', 'Fact', 'Source', 'Where'], data.facts.map((f) => [`<code>${esc(f.id)}</code>`, esc(data.factTypes[f.type]), esc(f.text), esc(sourceName(f.source)), esc(f.where)])),
    ),
};

const SECTION_NAMES = Object.keys(SECTIONS);

// ---------------------------------------------------------------- screen

export const dataViewerScreen = {
  bg: 'title',
  watch: false, // the state is shown in full on this screen

  render(root) {
    // The choices in the run builder. Starts from the current run.
    const pick = {
      name: state.character.name,
      interest: state.character.interest,
      finance: state.character.finance,
      type: state.character.type ?? 'INTJ',
    };
    let section = 'bosses';

    root.innerHTML = `
      <div class="page page--wide">
        <div class="page__header">
          <h2 class="page__title">Data Viewer</h2>
          <button class="btn btn--ghost" data-action="back" data-autofocus>Back</button>
        </div>

        <div class="viewer-top">
          <section class="panel panel--accent">
            <h3 class="panel__title">run builder</h3>
            <div class="col">
              <label class="field"><span class="muted">Name</span>
                <input class="input" data-field="name" value="${esc(pick.name)}" maxlength="24">
              </label>
              <div class="field"><span class="muted">Interest</span><div class="row" data-group="interest"></div></div>
              <div class="field"><span class="muted">Finances</span><div class="row" data-group="finance"></div></div>
              <div class="field"><span class="muted">Personality</span><div class="row" data-group="personality"></div></div>
              <div class="row">
                <button class="btn btn--primary" data-action="start">Start new run</button>
                <button class="btn" data-action="reset">Reset to default</button>
              </div>
              <div class="row">
                <span class="muted">Poke the state:</span>
                <button class="btn btn--sm" data-action="knowledge">+1 Knowledge</button>
                <button class="btn btn--sm" data-action="ai">+1 AI shortcut</button>
                <button class="btn btn--sm btn--danger" data-action="hurt">-10 Energy</button>
              </div>
            </div>
          </section>

          <section class="panel">
            <h3 class="panel__title">state <span class="faint" data-out="code"></span></h3>
            <pre class="state-dump" data-out="state"></pre>
          </section>
        </div>

        <div class="row data-tabs" data-group="tabs"></div>
        <div class="col" data-out="section"></div>
      </div>
    `;

    const $ = (sel) => root.querySelector(sel);

    // A row of toggle buttons. Clicking one calls onPick(value) and redraws.
    function toggles(container, options, isOn, onPick) {
      container.innerHTML = options
        .map((o) => `<button class="btn btn--sm ${isOn(o.value) ? 'btn--primary' : ''}" data-value="${esc(o.value)}" ${o.tip ? `data-tip="${esc(o.tip)}"` : ''}>${esc(o.label)}</button>`)
        .join('');
      container.onclick = (e) => {
        const b = e.target.closest('[data-value]');
        if (!b) return;
        onPick(b.dataset.value);
        drawBuilder();
      };
    }

    function drawBuilder() {
      toggles(
        $('[data-group="interest"]'),
        data.interests.map((i) => ({ value: i.id, label: i.name })),
        (v) => pick.interest === v,
        (v) => (pick.interest = v),
      );
      toggles(
        $('[data-group="finance"]'),
        data.financeTiers.map((t) => ({ value: t.id, label: t.name })),
        (v) => pick.finance === v,
        (v) => (pick.finance = v),
      );
      toggles(
        $('[data-group="personality"]'),
        data.personalityTypes.map((ty) => ({ value: ty.code, label: ty.code, tip: ty.title })),
        (v) => pick.type === v,
        (v) => (pick.type = v),
      );
    }

    function drawState() {
      $('[data-out="state"]').textContent = JSON.stringify(state, null, 2);
      $('[data-out="code"]').textContent = `# ${state.character.type ?? 'no type'}`;
      renderWatch(state.stats, { name: state.character.name, avatar: state.character.avatar });
    }

    function drawSection() {
      toggles(
        $('[data-group="tabs"]'),
        SECTION_NAMES.map((n) => ({ value: n, label: n })),
        (v) => section === v,
        (v) => {
          section = v;
          drawSection();
        },
      );
      $('[data-out="section"]').innerHTML = SECTIONS[section]();
    }

    const on = (action, fn) =>
      $(`[data-action="${action}"]`).addEventListener('click', () => {
        fn();
        drawState();
      });

    on('back', () => showScreen('title'));
    on('start', () => newRun({ ...pick, name: $('[data-field="name"]').value.trim() || 'Player' }));
    on('reset', () => {
      resetState();
      Object.assign(pick, {
        name: state.character.name,
        interest: state.character.interest,
        finance: state.character.finance,
        type: pick.type,
      });
      $('[data-field="name"]').value = pick.name;
      drawBuilder();
    });
    on('knowledge', () => (state.stats.knowledge += 1));
    on('ai', () => (state.counters.aiShortcuts += 1));
    on('hurt', () => (state.stats.energy = Math.max(0, state.stats.energy - 10)));

    drawBuilder();
    drawState();
    drawSection();
  },
};
