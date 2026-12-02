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
    data-dealt="programming" / data-taken="ghosted"   damage so far (--value, and
                               [data-total] inside gets the number)
    data-ability="programming" a skill's tile ([data-val] inside is its number)
    data-attack="ghosted"      a boss attack (gets .is-charging)
    data-items                 where the item tokens go
    data-log                   where the speech bubbles go (data-sides limits whose)
    data-pop="player|boss"     where damage numbers pop up (and what shakes)
    data-act="start|speed1|speed2|skip|continue"   buttons
*/

import { data, byId } from '../data/index.js';
import { personalityType } from '../state.js';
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

// ---------------------------------------------------------------- skills

/*
  How hard Write Code, Show Portfolio or the Teammate will hit the next time it
  is used. id is the skill's id ('programming', 'portfolio', 'teamwork').
*/
export function previewAbility(f, id) {
  if (id === 'teamwork') return previewTeammateHit(f);
  return previewPlayerHit(f, id);
}


/*
  The tile and tooltip for one skill you hold, right now. Only skills that do
  something in a fight get a tile (skill.battle).
  kind: 'attack' (it has an action) or 'passive'. name: what the tile says.
*/
export function skillView(f, s, skill) {
  const b = skill.battle;
  if (b.action) {
    const hit = previewAbility(f, skill.id);
    const d = b.action.damage;
    const plus = Object.entries(d.plus ?? {});
    const raw = d.base + d.per * valueOf(s, d.stat) + plus.reduce((sum, [k, per]) => sum + per * valueOf(s, k), 0);
    const plusText = plus.map(([k, per]) => ` + ${per} x ${label(k)} ${valueOf(s, k)}`).join('');
    const why = hit.parts.length ? `, then ${partsText(hit.parts)}` : '';
    return {
      skill,
      name: b.action.name,
      kind: 'attack',
      badge: `+${hit.damage}`,
      tip: `${b.action.name} (from your ${skill.name} skill). Now: ${d.base} + ${d.per} x ${label(d.stat)} ${valueOf(s, d.stat)}${plusText} = ${num(raw)}${why}: +${hit.damage} ${data.scenes[f.boss.id].meter}.`,
    };
  }
  const e = b.effect;
  let badge = '';
  let note = '';
  if (e.kind === 'bossHealth') {
    badge = `${e.bossHealthPct}%`;
    note = ` The ${data.scenes[f.boss.id].meter} meter is ${-e.bossHealthPct}% shorter.`;
  } else if (skill.id === 'realExperience') {
    badge = `+${e.damageBonusPct}%`;
    if (f.player.actions === 0) note = ' Your first action is coming: it counts double.';
  } else if (skill.id === 'userFeedback') {
    badge = `+${Math.min(e.cap, f.player.actions * e.damagePerAction)}`;
    note = ` Right now: ${badge} on your next action.`;
  } else if (skill.id === 'fundamentals') {
    badge = `${e.technicalDamageTakenPct}%`;
    const tech = f.boss.attacks.filter((a) => a.technical).map((a) => a.name);
    note = tech.length ? ` Here it softens ${tech.join(' and ')}.` : ` ${f.boss.name} has no technical attacks.`;
  } else if (e.damageBonusPct) {
    badge = `+${e.damageBonusPct}%`;
  } else if (e.damageTakenPct) {
    badge = `${e.damageTakenPct}%`;
  } else if (e.teammateDamagePct) {
    badge = `+${e.teammateDamagePct}%`;
  } else if (e.actionBonusPct) {
    badge = `+${e.actionBonusPct}%`;
  } else if (e.lowEnergyBonusPct) {
    const on = f.player.energy < (e.belowPct / 100) * f.player.maxEnergy;
    badge = on ? `+${e.lowEnergyBonusPct}%` : 'ready';
    note = on ? ' Your Energy is low: it is working now.' : ` It starts when your Energy drops under ${e.belowPct}%.`;
  } else if (skill.id === 'aiLiteracy') {
    badge = f.aiActive ? `+${Math.min(e.cap, e.damagePerUse * (valueOf(s, 'aiShortcuts') + valueOf(s, 'aiLessons')))}` : 'off';
    note = f.aiActive ? '' : " You couldn't explain the AI's code, so it is no help in this fight.";
  }
  return { skill, name: skill.name, kind: 'passive', badge, tip: `${skill.name}. ${b.text}${note}` };
}

// Does a skill's effect do anything in this fight? (Only its bosses; a Teammate
// or Portfolio bonus only if you have that skill.)
function matters(f, e) {
  if (!e) return true; // an action
  if (e.bosses && !e.bosses.includes(f.boss.id)) return false;
  if (e.teammateDamagePct && !f.teammate) return false;
  if (e.actionBonusPct && !f.has.has(e.skill)) return false;
  return true;
}

// A tile for every skill you hold that matters in THIS fight.
export function skillViews(f, s) {
  return [...f.has]
    .map((id) => byId(data.skills, id))
    .filter((k) => k.battle && matters(f, k.battle.effect))
    .map((k) => skillView(f, s, k));
}

// ---------------------------------------------------------------- the boss

export function attackTip(f, attack) {
  const hit = previewBossHit(f, attack);
  if (hit.heal) return `${attack.name}: pushes ${data.scenes[f.boss.id].meter} back by ${hit.heal}.`;
  const bits = [];
  if (attack.technical) bits.push('Technical.');
  if (attack.halvedIf?.skill) bits.push(`Halved if you have the ${byId(data.skills, attack.halvedIf.skill).name} skill.`);
  if (attack.halvedIf?.min) bits.push(`Halved with ${Object.entries(attack.halvedIf.min).map(([k, n]) => `${label(k)} ${n}+`).join(' and ')}.`);
  if (attack.perAiShortcut) bits.push('Worse if you let AI do your work.');
  if (attack.growsPerUse) bits.push(`Grows by ${attack.growsPerUse} every use.`);

  const why = hit.parts.length ? ` (${attack.damage} base, ${partsText(hit.parts)})` : '';
  return `${attack.name}: costs you ${hit.damage} Energy${why}. ${bits.join(' ')}`.trim();
}



// ---------------------------------------------------------------- you

export function whoYouAre(s) {
  const c = s.character;
  return {
    name: c.name,
    code: s.character.type ?? '',
    title: personalityType(s)?.title ?? '',
    interest: byId(data.interests, c.interest).name,
    finance: byId(data.financeTiers, c.finance).name,
  };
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
  // Three pockets, more if you brought more (up to what you can carry).
  const pockets = Math.min(data.prep.maxConsumables, Math.max(3, f.items.length));
  for (let i = 0; i < pockets; i++) {
    const id = f.items[i];
    if (!id) {
      slots.push(`<span class="${cls} is-empty" data-tip="An empty pocket. Items come from the shops in the city." tabindex="0"><span class="${cls}__ico"></span><small>Empty</small></span>`);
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
    return `${strong(byId(data.skills, line.source).battle.action.name)} ${numHtml(`+${line.amount}`, true)} ${m}`;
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
    if (line.kind === 'disable') return `${strong(atk.name)}: you can't explain what the AI wrote. AI Literacy is no help for the rest of this fight.`;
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
