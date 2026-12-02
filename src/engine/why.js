/*
  The "why" card after every fight (PLAN.md section 8): turns the fight's
  summary() into plain sentences. Pure logic, no browser code, so
  `npm run check` can test it on thousands of fights.

    whyFor(state, fight, { rng })  ->  {
      result, stars, rating, seconds, energy, maxEnergy, bossHealthLeft,
      headline,                       the scene's win line, or 'Out of Energy at 64% Impression'
      meter, progress                 the meter's name and how full it got (0-100)
      carried: { name, icon, from, amount, share, line, because } | null
      dealt:   [{ id, name, icon, from, amount, share }]   most first (the bar chart);
               from names the skill behind the action ("Portfolio skill", "basic action")
      saved:   [{ id, name, icon, from, amount, line }]   Energy your support actions kept
      hidden:  [{ id, name, text }]   hidden conditions that cost you (named after the fact)
      reward:  { lines: [text] } | null   what the win gives you
      hurt:    { name, amount, times, line, helps: [text] } | null
      taken:   [{ id, name, amount, share }]
      fact:    { text, source, label, quote }   one of the boss's facts (engine/facts.js)
      advice:  the boss's defeat line (only after a loss)
    }

  Nothing here is written per boss: the sentences come from the data
  (how a skill is earned, what halves an attack, the attack's `tip`).

  Skills the player hasn't found yet are named here with a plain hint about
  where they come from ("an internship"), never with their exact requirement:
  the card teaches after the fact, the Dictionary has the numbers.
*/

import { data, byId } from '../data/index.js';
import { summary, fitOf, rewardFor } from './battle.js';
import { fightStars } from './score.js';
import { valueOf } from './college.js';
import { moneyText } from '../ui/format.js';
import { pickFact, factView } from './facts.js';

const LABELS = Object.fromEntries(
  [...data.stats, data.maxEnergy, ...data.counters].map((x) => [x.key, x.short ?? x.label]),
);
const label = (k) => LABELS[k] ?? k;

// "Charisma 6+"
function requirementText(req) {
  return Object.entries(req ?? {}).map(([k, n]) => `${label(k)} ${n}+`).join(' and ');
}

// Which college activities raise a stat or counter: "Club or Reach Out".
function raisedBy(key) {
  const names = data.activities
    .filter((a) => (a.gain?.[key] ?? 0) > 0)
    .sort((a, b) => b.gain[key] - a.gain[key])
    .map((a) => a.name);
  return names.slice(0, 2).join(' or ');
}

// "Charisma 6+, from Reach Out or Club" (for an attack halved by a stat).
function requirementHow(req) {
  return Object.entries(req ?? {})
    .map(([k, n]) => `${label(k)} ${n}+${raisedBy(k) ? `, from ${raisedBy(k)}` : ''}`)
    .join(' and ');
}

// What you did in college and in the city that raised this stat or counter,
// most first: "Personal Project x3, Hackathon x2". Empty if nothing did.
function whereItCameFrom(s, key) {
  const counts = new Map();
  for (const entry of [...(s.college.log ?? []), ...(s.career.log ?? [])]) {
    if ((entry.effect?.[key] ?? 0) <= 0) continue;
    const name = entry.kind === 'event' ? `the "${entry.event.name}" event` : entry.act?.name;
    if (!name) continue;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name, n]) => (n > 1 ? `${name} x${n}` : name))
    .join(', ');
}

/*
  Who is behind a row of the card (Version 1.6: every row is an action or an item):
    { name, icon, from, action?, item?, skill? }
  from: "Portfolio skill", "basic action" or "item".
*/
export function sourceInfo(id) {
  const action = data.actions.find((a) => a.id === id);
  if (action) {
    const skill = action.skill ? byId(data.skills, action.skill) : null;
    return { name: action.name, icon: action.id, from: skill ? `${skill.name} skill` : 'basic action', action, skill };
  }
  const item = byId(data.items, id);
  return { name: item.name, icon: item.id, from: 'item', item };
}

// "Portfolio strength (you had 6) and Creativity (you had 3), built with Personal Project x2"
function powerLine(s, action) {
  const keys = Object.keys(action.power.per ?? {});
  const parts = keys.map((k) => `${label(k)} (you had ${valueOf(s, k)})`);
  const from = whereItCameFrom(s, keys[0]);
  return `It grows with ${parts.join(' and ')}${from ? `, built with ${from}` : ''}.`;
}

// "The Job Hunt counts presentation x1.5." or ''
function fitLine(boss, action) {
  const x = fitOf(boss, action);
  if (x === 1) return '';
  return ` ${boss.name} counts ${data.actionTypes[action.type]} work x${x}.`;
}

// The sentence under "What carried you".
function carriedBecause(s, boss, src) {
  if (src.item) return `${src.name} is an item from the shop. Items help, but they can't carry a career.`;
  const { action, skill } = src;
  const grow = `${powerLine(s, action)}${fitLine(boss, action)}`;
  if (!skill) return `${src.name} is a basic action everyone has. ${grow}`;
  if (skill.acquisition.start) return `${src.name} comes from ${skill.name}, the skill everyone starts with. ${grow}`;
  const [key] = Object.keys(skill.acquisition.requires ?? {});
  const earned = key ? whereItCameFrom(s, key) : '';
  return `It comes from your ${skill.name} skill, earned by ${skill.acquisition.hint}${earned ? ` (${earned})` : ''}. ${grow}`;
}

// What would have softened this attack (or did). Returns a list of sentences.
function helpsAgainst(s, fight, attack) {
  const has = fight.has;
  const out = [];
  const rule = attack.halvedIf;
  if (rule?.skill) {
    const k = byId(data.skills, rule.skill);
    out.push(
      has.has(k.id)
        ? `Your ${k.name} halved it.`
        : `The ${k.name} skill would have halved it. It comes from ${k.acquisition.hint}.`,
    );
  }
  if (rule?.min) {
    const ok = Object.entries(rule.min).every(([k, n]) => valueOf(s, k) >= n);
    out.push(ok ? `Your ${requirementText(rule.min)} halved it.` : `${requirementHow(rule.min)} would have halved it.`);
  }
  if (attack.technical) {
    const f = byId(data.skills, 'fundamentals');
    out.push(
      has.has('fundamentals')
        ? `It is technical, and your Fundamentals took 25% off.`
        : `It is technical: the Fundamentals skill would take 25% off. It comes from ${f.acquisition.hint}.`,
    );
  }
  if (attack.perAiShortcut) {
    // This is where a hidden condition gets named (ROADMAP.md section 4, point 3).
    const n = fight.aiDependency;
    out.push(
      n
        ? `You had built up an AI Dependency: each of your ${n} AI shortcuts added ${attack.perAiShortcut} to every hit.`
        : `It punishes people who let AI do their work. You could explain your own code.`,
    );
  }
  // Personality conditions (Version 1.4) that made this attack worse, and how they clear.
  for (const b of fight.bonuses) {
    if (b.kind === 'attackGrows' && b.attack === attack.id) {
      const def = byId(data.hiddenConditions, b.hidden);
      out.push(`You carried ${def.name}: it grew faster for you. ${def.clears.replace(/\.$/, '')} in college would have cleared it.`);
    }
  }
  // Skills that soften attacks (Time Management at The Deadline; since Version 1.9
  // also skills for one attack, like Algorithms for Whiteboard Problem).
  const fits = (e) => e?.damageTakenPct < 0 && (!e.bosses || e.bosses.includes(fight.boss.id)) && (!e.attacks || e.attacks.includes(attack.id));
  for (const b of fight.bonuses.filter((x) => x.skill && fits(x))) out.push(`Your ${b.label} took ${-b.damageTakenPct}% off.`);
  // One skill you don't have that is made for this attack, with a plain hint.
  const missed = data.skills.find((k) => !has.has(k.id) && k.battle?.effect?.attacks?.includes(attack.id) && fits(k.battle.effect));
  if (missed) out.push(`The ${missed.name} skill would have taken ${-missed.battle.effect.damageTakenPct}% off. It comes from ${missed.acquisition.hint}.`);
  if (attack.disables && has.has(attack.disables) && fight.aiDependency) {
    out.push(`It also switched off your ${byId(data.skills, attack.disables).name}.`);
  }
  if (attack.tip) out.push(attack.tip);
  return out;
}

const pick = (list, rng) => list[Math.floor(rng() * list.length)];
const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1);

// The reward for a win as short lines: "A signing bonus: Money +$300".
function rewardLines(s, fight) {
  const r = rewardFor(s, fight);
  if (!r) return null;
  const lines = [];
  const bits = Object.entries(r.effect).map(([k, n]) => (k === 'money' ? `Money +${moneyText(n)}` : `${label(k)} +${n}`));
  if (bits.length) lines.push({ icon: 'trophy', text: `${r.text}: ${bits.join(', ')}` });
  for (const id of r.skills) {
    const k = byId(data.skills, id);
    lines.push({ icon: id, text: `New skill: ${k.name}. ${k.general[0]}` });
  }
  const changes = r.energyChanges.map((c) => `${c.name} ${c.pct > 0 ? '+' : ''}${c.pct}%`).join(', ');
  lines.push({ icon: 'energy', text: `Energy back: ${r.energyPct}% of your max${changes ? ` (${changes})` : ''}` });
  return { lines };
}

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
      because: carriedBecause(s, boss, top),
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

  // Energy your support actions kept (Stay on Track) or won back (Regroup).
  const saved = sum.saved.map((d) => {
    const src = sourceInfo(d.id);
    const verb = src.action.kind === 'guard' ? 'kept' : 'won back';
    return { ...d, ...src, line: `${src.name} ${verb} ${d.amount} Energy (${src.from}, grows with ${Object.keys(src.action.power.per).map(label).join(' and ')}).` };
  });

  // Hidden conditions are named here, after the fact (ROADMAP.md section 4, point 3).
  const hidden = sum.noted.map((id) => {
    const def = byId(data.hiddenConditions, id);
    return { id, name: def.name, text: `${def.consequence} ${def.clears.startsWith('It does not') ? '' : `It clears by ${lower(def.clears.replace(/\.$/, ''))}.`}`.trim() };
  });

  // What a win gives you (applied by career.finishFight).
  const reward = rewardLines(s, fight);

  // Version 1.10: the first of the boss's facts this run hasn't shown (any, if all were).
  // Kept on the fight, so the card and the ending (two calls) show the same one.
  fight.factId ??= pickFact(s, boss.facts, { repeat: true }) ?? pick(boss.facts, rng);
  const fact = factView(fight.factId);

  // The meter fills instead of a health bar draining (data/scenes.js).
  const progress = Math.round((100 * (fight.foe.maxHealth - fight.foe.health)) / fight.foe.maxHealth);
  const headline = {
    won: scene.win,
    lost: `Out of Energy at ${progress}% ${meter}`,
    stalled: 'Nobody could finish this one',
  }[sum.result];

  // Stars from the round's Score (Version 1.8). The Score itself stays hidden until the end.
  const stars = fightStars(s, fight);
  return {
    ...sum,
    stars,
    rating: stars ? data.score.ratingNames[stars] : '',
    bossName: boss.name,
    bossNumber: boss.number,
    meter,
    progress,
    headline,
    carried,
    dealt,
    hurt,
    taken,
    saved,
    hidden,
    reward,
    fact,
    advice:
      sum.result === 'won' ? '' : data.defeatEndings.find((e) => e.boss === boss.id)?.advice ?? '',
  };
}
