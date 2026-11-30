/*
  The "why" card after every fight (PLAN.md section 8): turns the fight's
  summary() into plain sentences. Pure logic, no browser code, so
  `npm run check` can test it on thousands of fights.

    whyFor(state, fight, { rng })  ->  {
      result, stars, seconds, energy, maxEnergy, bossHealthLeft,
      headline,                       the scene's win line, or 'Out of Energy at 64% Impression'
      meter, progress                 the meter's name and how full it got (0-100)
      carried: { name, icon, amount, share, line, because } | null
      dealt:   [{ id, name, icon, amount, share }]   most first (the bar chart)
      hurt:    { name, amount, times, line, helps: [text] } | null
      taken:   [{ id, name, amount, share }]
      fact:    { text, source }
      advice:  the boss's defeat line (only after a loss)
    }

  Nothing here is written per boss: the sentences come from the data
  (what an ability requires, what halves an attack, the attack's `tip`).
*/

import { data, byId } from '../data/index.js';
import { summary } from './battle.js';
import { valueOf } from './college.js';

const LABELS = Object.fromEntries(
  [...data.stats, data.maxEnergy, ...data.counters].map((x) => [x.key, x.short ?? x.label]),
);
const label = (k) => LABELS[k] ?? k;

// "Portfolio 4+" or "Clubs 2+"
function requirementText(req) {
  return Object.entries(req ?? {}).map(([k, n]) => `${label(k)} ${n}+`).join(' and ');
}

// Which college activities raise a stat or counter: "Ship It" or "Club or Reach Out".
function raisedBy(key) {
  const names = data.activities
    .filter((a) => (a.gain?.[key] ?? 0) > 0)
    .sort((a, b) => b.gain[key] - a.gain[key])
    .map((a) => a.name);
  return names.slice(0, 2).join(' or ');
}

// "Users 1+, from Ship It"
function requirementHow(req) {
  return Object.entries(req ?? {})
    .map(([k, n]) => `${label(k)} ${n}+${raisedBy(k) ? `, from ${raisedBy(k)}` : ''}`)
    .join(' and ');
}

// What you did in college that raised this stat or counter, most first:
// "Personal Project x3, Hackathon x2". Empty if nothing did.
function whereItCameFrom(s, key) {
  const counts = new Map();
  for (const entry of s.college.log ?? []) {
    if ((entry.effect?.[key] ?? 0) <= 0) continue;
    const name = entry.kind === 'event' ? `the "${entry.event.name}" event` : entry.act.name;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, n]) => (n > 1 ? `${name} x${n}` : name))
    .join(', ');
}

function sourceInfo(id) {
  if (data.abilities.some((a) => a.id === id)) {
    const a = byId(data.abilities, id);
    return { name: a.name, icon: id, ability: a };
  }
  const item = byId(data.items, id);
  return { name: item.name, icon: id, item };
}

// The sentence under "What carried you".
function carriedBecause(s, src) {
  if (src.item) return `${src.name} is an item from the shop. Items help, but they can't carry a career.`;
  const a = src.ability;
  const stat = a.damage?.stat;
  const statLine = stat
    ? `It hits harder with ${label(stat)} (you had ${valueOf(s, stat)})`
    : '';
  const from = stat ? whereItCameFrom(s, stat) : '';
  if (!a.requires) {
    return `${a.name} is the attack everyone starts with. ${statLine}${from ? `, built with ${from}` : ''}.`;
  }
  const [[key]] = Object.entries(a.requires);
  const unlockFrom = whereItCameFrom(s, key);
  return `Unlocked by ${requirementText(a.requires)}${unlockFrom ? `, from ${unlockFrom}` : ''}. ${statLine}${from && stat !== key ? `, built with ${from}` : ''}.`;
}

// What would have softened this attack (or did). Returns a list of sentences.
function helpsAgainst(s, fight, attack) {
  const has = fight.has;
  const out = [];
  const rule = attack.halvedIf;
  if (rule?.ability) {
    const ab = byId(data.abilities, rule.ability);
    out.push(
      has.has(ab.id)
        ? `Your ${ab.name} halved it.`
        : `${ab.name} (${requirementHow(ab.requires)}) would have halved it.`,
    );
  }
  if (rule?.min) {
    const ok = Object.entries(rule.min).every(([k, n]) => valueOf(s, k) >= n);
    out.push(ok ? `Your ${requirementText(rule.min)} halved it.` : `${requirementHow(rule.min)} would have halved it.`);
  }
  if (attack.technical) {
    const f = byId(data.abilities, 'fundamentals');
    out.push(
      has.has('fundamentals')
        ? `It is technical, and your Fundamentals took 25% off.`
        : `It is technical: Fundamentals (${requirementHow(f.requires)}) would take 25% off.`,
    );
  }
  if (attack.perAiShortcut) {
    const n = valueOf(s, 'aiShortcuts');
    out.push(
      n
        ? `Each of your ${n} AI shortcut${n === 1 ? '' : 's'} added ${attack.perAiShortcut} to every hit.`
        : `It punishes AI shortcuts, and you took none.`,
    );
  }
  if (attack.disables && has.has(attack.disables)) {
    out.push(`It also switched off your ${byId(data.abilities, attack.disables).name}.`);
  }
  if (attack.tip) out.push(attack.tip);
  return out;
}

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

export function whyFor(s, fight, { rng = Math.random } = {}) {
  const sum = summary(fight);
  const boss = fight.boss;

  const totalDealt = sum.dealt.reduce((a, d) => a + d.amount, 0) || 1;
  const dealt = sum.dealt.map((d) => ({
    ...d,
    ...sourceInfo(d.id),
    share: Math.round((100 * d.amount) / totalDealt),
  }));

  const totalTaken = sum.taken.reduce((a, d) => a + d.amount, 0) || 1;
  const taken = sum.taken.map((d) => ({
    ...d,
    name: byId(boss.attacks, d.id).name,
    share: Math.round((100 * d.amount) / totalTaken),
  }));

  const scene = data.scenes[boss.id];
  const meter = scene.meter;

  let carried = null;
  if (dealt.length) {
    const top = dealt[0];
    carried = {
      ...top,
      line: `${top.name}: +${top.amount} ${meter}, ${top.share}% of your progress.`,
      because: carriedBecause(s, top),
    };
  }

  let hurt = null;
  if (taken.length) {
    const top = taken[0];
    const attack = byId(boss.attacks, top.id);
    const times = sum.hits.taken[top.id] ?? 1;
    hurt = {
      ...top,
      times,
      line: `${top.name}: cost you ${top.amount} Energy over ${times} time${times === 1 ? '' : 's'}.`,
      helps: helpsAgainst(s, fight, attack),
    };
  }

  const factId = pick(boss.facts, rng);
  const fact = byId(data.facts, factId);
  const source = byId(data.sources, fact.source).name;

  // The meter fills instead of a health bar draining (data/scenes.js).
  const progress = Math.round((100 * (fight.foe.maxHealth - fight.foe.health)) / fight.foe.maxHealth);
  const headline = {
    won: scene.win,
    lost: `Out of Energy at ${progress}% ${meter}`,
    stalled: 'Nobody could finish this one',
  }[sum.result];

  return {
    ...sum,
    bossName: boss.name,
    bossNumber: boss.number,
    meter,
    progress,
    headline,
    carried,
    dealt,
    hurt,
    taken,
    fact: { text: fact.text, source },
    advice:
      sum.result === 'won' ? '' : data.defeatEndings.find((e) => e.boss === boss.id)?.advice ?? '',
  };
}
