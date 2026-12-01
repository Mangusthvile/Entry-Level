/*
  Building blocks for the fight screen (Stage 5). Every layout is made from
  these.

  Nothing here changes the fight. Numbers come from the engine's preview
  functions (src/engine/battle.js); this file only turns them into HTML.

  The live parts carry data- attributes that the fight controller
  (src/ui/fightController.js) fills in every frame:
    data-bar="energy|health|cPlayer|cBoss|cMate|tug"   a bar (--value 0 to 1);
                               "tug" is one shared bar: who has more left
    data-text="energy|health|next|charging|clock|energyPct|bossNext|..."   text
    data-dealt="writeCode" / data-taken="ghosted"   damage so far (--value, and
                               [data-total] inside gets the number)
    data-ability="writeCode"   an ability card ([data-val] inside is its number)
    data-attack="ghosted"      a boss attack (gets .is-charging)
    data-items                 where the item tokens go
    data-log                   where the speech bubbles go (data-sides limits whose)
    data-pop="player|boss"     where damage numbers pop up (and what shakes)
    data-act="start|speed1|speed2|skip|continue"   buttons
*/

import { data, byId } from '../data/index.js';
import { personalityCode, personalityType } from '../state.js';
import { valueOf } from '../engine/college.js';
import { previewPlayerHit, previewTeammateHit, previewBossHit, itemStatus } from '../engine/battle.js';
import { ficon } from './fightIcons.js';
import { escapeHtml } from './format.js';

const LABELS = Object.fromEntries(
  [...data.stats, data.maxEnergy, ...data.counters].map((x) => [x.key, x.short ?? x.label]),
);
const label = (k) => LABELS[k] ?? k;
const attr = (t) => escapeHtml(t);
const num = (n) => (Number.isInteger(n) ? `${n}` : n.toFixed(1));

// "weak spot x1.25, Boilerplate Bot +4"
export function partsText(parts) {
  return parts.map((p) => (p.add ? `${p.label} +${p.add}` : `${p.label} x${p.x}`)).join(', ');
}

// ---------------------------------------------------------------- abilities

/*
  How hard Write Code or Show Portfolio will hit the next time it is used.
  The engine only previews your very next action, so this briefly pretends
  you are at the right action number and puts it back straight after.
*/
export function previewAbility(f, id) {
  if (id === 'teammate') return previewTeammateHit(f);
  const saved = f.player.actions;
  const every = byId(data.abilities, 'showPortfolio').effect.everyNthAction;
  const hasPortfolio = f.has.has('showPortfolio');
  let n = saved + 1;
  if (id === 'showPortfolio') while (n % every !== 0) n += 1;
  else while (hasPortfolio && n % every === 0) n += 1;
  f.player.actions = n - 1;
  const hit = previewPlayerHit(f);
  f.player.actions = saved;
  return hit;
}

// The badge and tooltip for every ability, right now.
export function abilityView(f, s, ab) {
  const unlocked = f.has.has(ab.id);
  const reqs = Object.entries(ab.requires ?? {});
  const need = reqs.map(([k, n]) => `${label(k)} ${n}+ (you have ${valueOf(s, k)})`).join(', ');
  if (!unlocked) {
    return { ab, unlocked, kind: ab.damage ? 'attack' : 'passive', badge: '', tip: `${ab.name} (locked). ${ab.text} Needs ${need}.` };
  }
  if (ab.damage) {
    const hit = previewAbility(f, ab.id);
    const d = ab.damage;
    const plus = Object.entries(d.plus ?? {});
    const raw = d.base + d.per * valueOf(s, d.stat) + plus.reduce((sum, [k, per]) => sum + per * valueOf(s, k), 0);
    const plusText = plus.map(([k, per]) => ` + ${per} x ${label(k)} ${valueOf(s, k)}`).join('');
    const why = hit.parts.length ? `, then ${partsText(hit.parts)}` : '';
    return {
      ab,
      unlocked,
      kind: 'attack',
      badge: `+${hit.damage}`,
      tip: `${ab.name}. ${ab.text} Now: ${d.base} + ${d.per} x ${label(d.stat)} ${valueOf(s, d.stat)}${plusText} = ${num(raw)}${why}: +${hit.damage} ${data.scenes[f.boss.id].meter}.`,
    };
  }
  const e = ab.effect;
  let badge = '';
  let note = '';
  if (ab.id === 'referral') {
    const applies = e.bosses.includes(f.boss.id);
    badge = applies ? `${e.bossHealthPct}%` : 'off';
    note = applies ? ` Someone vouched for you: the ${data.scenes[f.boss.id].meter} meter is ${-e.bossHealthPct}% shorter.` : ` It doesn't help against ${f.boss.name}.`;
  } else if (ab.id === 'realExperience') {
    badge = `+${e.damageBonusPct}%`;
    if (f.player.actions === 0) note = ' Your first hit is coming: double damage.';
  } else if (ab.id === 'userFeedback') {
    badge = `+${Math.min(e.cap, f.player.actions * e.damagePerAction)}`;
    note = ` Right now: ${badge} on your next hit.`;
  } else if (ab.id === 'fundamentals') {
    badge = `${e.technicalDamageTakenPct}%`;
    const tech = f.boss.attacks.filter((a) => a.technical).map((a) => a.name);
    note = tech.length ? ` Here it softens ${tech.join(' and ')}.` : ` ${f.boss.name} has no technical attacks.`;
  } else if (ab.id === 'boilerplateBot') {
    const add = e.damagePerShortcut * valueOf(s, 'aiShortcuts');
    badge = f.botActive ? `+${add}` : 'off';
    note = f.botActive ? ` Right now: +${add} on every hit.` : ' It was switched off for this fight.';
  }
  return { ab, unlocked, kind: 'passive', badge, tip: `${ab.name}. ${ab.text}${note}` };
}

export function abilityViews(f, s) {
  return data.abilities.map((ab) => abilityView(f, s, ab));
}

// ---------------------------------------------------------------- the boss

export function attackTip(f, attack) {
  const hit = previewBossHit(f, attack);
  if (hit.heal) return `${attack.name}: pushes ${data.scenes[f.boss.id].meter} back by ${hit.heal}.`;
  const bits = [];
  if (attack.technical) bits.push('Technical.');
  if (attack.halvedIf?.ability) bits.push(`Halved if you have ${byId(data.abilities, attack.halvedIf.ability).name}.`);
  if (attack.halvedIf?.min) bits.push(`Halved with ${Object.entries(attack.halvedIf.min).map(([k, n]) => `${label(k)} ${n}+`).join(' and ')}.`);
  if (attack.perAiShortcut) bits.push(`+${attack.perAiShortcut} per AI shortcut.`);
  if (attack.growsPerUse) bits.push(`Grows by ${attack.growsPerUse} every use.`);
  if (attack.disables) bits.push(`Switches off ${byId(data.abilities, attack.disables).name}.`);
  const why = hit.parts.length ? ` (${attack.damage} base, ${partsText(hit.parts)})` : '';
  return `${attack.name}: costs you ${hit.damage} Energy${why}. ${bits.join(' ')}`.trim();
}

export function weakText(boss) {
  const w = boss.weakTo;
  return w ? `Weak to ${byId(data.abilities, w.ability).name} (x${w.multiplier})` : '';
}

export function healthTip(f) {
  const base = f.boss.health;
  const ch = f.healthChanges.map((c) => `${c.name} ${c.pct > 0 ? '+' : ''}${c.pct}%`).join(', ');
  return ch ? `${f.boss.name} normally has ${base} health. ${ch}: ${f.foe.maxHealth}.` : `${f.boss.name} has ${base} health.`;
}

// ---------------------------------------------------------------- you

export function whoYouAre(s) {
  const c = s.character;
  return {
    name: c.name,
    code: personalityCode(s),
    title: personalityType(s)?.title ?? '',
    interest: byId(data.interests, c.interest).name,
    finance: byId(data.financeTiers, c.finance).name,
  };
}

// The five stats that don't change in a fight (Energy is the big bar).
export function statViews(s) {
  return data.stats
    .filter((st) => st.key !== 'energy')
    .map((st) => ({ key: st.key, label: st.label, value: s.stats[st.key], tip: `${st.label} ${s.stats[st.key]}. ${st.tip}` }));
}

export function statPills(s, cls = 'f-pill') {
  return statViews(s)
    .map((st) => `
      <span class="${cls}" data-tip="${attr(st.tip)}" data-tip-pos="below" tabindex="0">
        <span class="${cls}__ico">${ficon(st.key)}</span><b>${st.value}</b><small>${st.label}</small>
      </span>`)
    .join('');
}

// ---------------------------------------------------------------- the ladder

/*
  ladder = { ids: [5 boss ids], index: 0-4 (the boss you're fighting), stars: [per boss won] }
*/
export function ladderSteps(ladder) {
  return ladder.ids.map((id, i) => {
    const b = byId(data.bosses, id);
    const state = i < ladder.index ? 'done' : i === ladder.index ? 'current' : 'next';
    const stars = ladder.stars?.[i] ?? 0;
    const tip =
      state === 'done'
        ? `Boss ${i + 1}: ${b.name}. Beaten${stars ? ` with ${stars} star${stars === 1 ? '' : 's'}` : ''}.`
        : state === 'current'
          ? `Boss ${i + 1}: ${b.name}. Fighting now.`
          : `Boss ${i + 1}: ${b.name}. Still ahead.`;
    return { id, n: i + 1, name: b.name, state, stars, tip };
  });
}

export function starsHtml(n, of = 3, cls = 'f-stars') {
  return `<span class="${cls}" aria-label="${n} of ${of} stars">${Array.from({ length: of }, (_, i) =>
    `<span class="${i < n ? 'is-lit' : ''}">${ficon('star')}</span>`).join('')}</span>`;
}

// ---------------------------------------------------------------- items

export function itemTokens(f, cls = 'fs-token') {
  const slots = [];
  for (let i = 0; i < data.shop.maxCarried; i++) {
    const id = f.items[i];
    if (!id) {
      slots.push(`<span class="${cls} is-empty" data-tip="An empty pocket. Items come from the shop before each fight." tabindex="0"><span class="${cls}__ico"></span><small>Empty</small></span>`);
      continue;
    }
    const item = byId(data.items, id);
    const st = itemStatus(f, id);
    const tip = `${item.name}: ${item.text}${st.ok ? ' Click to use it.' : ` (${st.why})`}`;
    slots.push(`
      <button class="${cls}" data-item="${id}" ${st.ok ? '' : 'disabled'} data-tip="${attr(tip)}">
        <span class="${cls}__ico">${ficon(id, 'icon--lg')}</span><small>${item.name}</small>
      </button>`);
  }
  return slots.join('');
}

// ---------------------------------------------------------------- the log

const strong = (t) => `<strong>${escapeHtml(t)}</strong>`;
const numHtml = (n, good) => `<b class="${good ? 'hit' : 'hurt'}">${n}</b>`;

/*
  One log line in the fight's own words. The fight is a metaphor, so the
  screen says "+19 Impression" and "costs you 5 Energy", not "hits for 19".
  The engine's own sentence (line.text) still has every detail; this keeps its
  extra sentences ("Your Real Experience halved it.").
  Returns HTML.
*/
export function sceneSentence(line, f) {
  const sc = data.scenes[f.boss.id];
  const m = escapeHtml(sc.meter);
  const atk = f.boss.attacks.find((a) => a.id === line.source);
  const rest = (after) => escapeHtml(line.text.slice(line.text.indexOf(after) + after.length).trim());

  if (line.side === 'player' && line.kind === 'hit') {
    return `${strong(byId(data.abilities, line.source).name)} ${numHtml(`+${line.amount}`, true)} ${m}`;
  }
  if (line.side === 'teammate') return `${strong('Your Teammate')} ${numHtml(`+${line.amount}`, true)} ${m}`;
  if (line.side === 'boss' && atk) {
    if (line.kind === 'hit') {
      const more = rest(`hits for ${line.amount}.`);
      return `${strong(atk.name)} costs you ${numHtml(line.amount)} Energy.${more ? ` ${more}` : ''}`;
    }
    if (line.kind === 'heal') return `${strong(atk.name)} pushes ${m} back ${numHtml(`-${line.amount}`)}.`;
    if (line.kind === 'block') {
      const would = line.text.match(/would have hit for (\d+)/)?.[1] ?? '';
      return `${strong(atk.name)} would have cost you ${would} Energy. Your mentor talked you through it.`;
    }
    if (line.kind === 'disable') return `${strong(atk.name)} switched off your Boilerplate Bot for the rest of this fight.`;
  }
  if (line.side === 'item') {
    const item = byId(data.items, line.source);
    if (line.source === 'rubberDuck') return `${strong(item.name)}: you explain the problem out loud and spot it. ${numHtml(`+${line.amount}`, true)} ${m}`;
    return `${strong(item.name)}: ${escapeHtml(line.text.slice(line.text.indexOf(':') + 1).trim())}`;
  }
  if (line.kind === 'end') {
    if (line.source === 'won') return strong(sc.win);
    if (line.source === 'lost') return `${strong('Out of Energy.')} ${escapeHtml(sc.opponent)} wins this one.`;
  }
  return escapeHtml(line.text);
}

// One log line as HTML. The reasons behind a number are small chips under the sentence.
export function bubbleHtml(line, cls = 'fs-line', f) {
  const side = line.side;
  const chips = (side === 'player' || side === 'teammate') && line.parts?.length
    ? `<span class="${cls}__why">${line.parts.map((p) => `<i>${escapeHtml(p.add ? `${p.label} +${p.add}` : `${p.label} x${p.x}`)}</i>`).join('')}</span>`
    : '';
  return `<div class="${cls} ${cls}--${side} ${cls}--${line.kind}"><p>${sceneSentence(line, f)}</p>${chips}</div>`;
}
