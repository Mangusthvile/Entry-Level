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
    data-action="writeCode"    an action's tile ([data-val] inside is its number;
                               gets is-next / is-ready / is-waiting / is-idle / is-on)
    data-helper="fundamentals" a helping skill or equipment ([data-val] inside)
    data-attack="ghosted"      a boss attack (gets .is-charging)
    data-items                 where the item tokens go
    data-log                   where the speech bubbles go (data-sides limits whose)
    data-pop="player|boss"     where damage numbers pop up (and what shakes)
    data-act="start|speed1|speed2|skip|continue"   buttons
*/

import { data, byId } from '../data/index.js';
import { personalityType } from '../state.js';
import { valueOf } from '../engine/college.js';
import { previewAction, previewBossHit, itemStatus, nextAttack, fitOf, powerOf, turnsUntilReady, actionById } from '../engine/battle.js';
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

// ---------------------------------------------------------------- actions (Version 1.6)

// "3 + 1.2 x Knowledge 5" (the attributes behind an action's power, with your numbers)
function powerText(s, action) {
  const per = Object.entries(action.power.per ?? {}).map(([k, n]) => ` + ${n} x ${label(k)} ${valueOf(s, k)}`).join('');
  return `${action.power.base}${per}`;
}

// The number on an action's tile: "+18", "-35%", "+8".
function badgeOf(action, p) {
  if (action.kind === 'guard') return `-${p.amount}%`;
  if (action.kind === 'recover') return `+${p.amount}`;
  return `+${p.damage}`;
}

/*
  One of your battle actions, right now, for the tray:
    { action, skill (or null), from ("Portfolio" / "Basic"), badge, fit (x1.5),
      wait (turns until ready, 0 = ready),
      state ('next' | 'ready' | 'waiting' | 'idle' | 'on'), tip }
  'idle': a support action that is ready but whose moment hasn't come.
  'on':   Stay on Track is waiting for the next attack.
*/
export function actionView(f, s, action) {
  const p = previewAction(f, action);
  const skill = action.skill ? byId(data.skills, action.skill) : null;
  const meter = data.scenes[f.boss.id].meter;
  const fit = fitOf(f.boss, action);
  const wait = action.kind === 'ally' ? 0 : turnsUntilReady(f, action.id);
  const support = action.kind === 'guard' || action.kind === 'recover';
  let state = wait ? 'waiting' : 'ready';
  if (!f.over && nextAttack(f)?.action.id === action.id) state = 'next';
  if (support && !wait) state = 'idle';
  if (action.kind === 'guard' && f.guard) state = 'on';

  const who = skill ? `from your ${skill.name} skill` : 'a basic action everyone has';
  const raw = powerOf(f, action);
  const parts = p.parts.length ? `, then ${partsText(p.parts)}` : '';
  let now;
  if (action.kind === 'guard') now = `Now: ${powerText(s, action)} = ${num(raw)}%${parts}: the next attack costs ${p.amount}% less.`;
  else if (action.kind === 'recover') now = `Now: ${powerText(s, action)} = ${num(raw)}${parts}: +${p.amount} Energy.`;
  else now = `Now: ${powerText(s, action)} = ${num(raw)}${parts}: +${p.damage} ${meter}.`;
  const fitNote = fit === 1 ? '' : ` ${f.boss.name} counts ${data.actionTypes[action.type]} work x${fit}.`;
  const waitNote = wait ? ` Ready in ${wait} turn${wait === 1 ? '' : 's'}.` : '';
  return {
    action,
    skill,
    from: skill ? skill.name : 'Basic',
    badge: badgeOf(action, p),
    fit,
    wait,
    state,
    tip: `${action.name} (${who}). ${action.text} ${now}${fitNote}${waitNote}`,
  };
}

// Every battle action you have, in the tray's order (data/actions.js; at most 8).
export function actionViews(f, s) {
  return f.actions.map((a) => actionView(f, s, a));
}

// What THIS boss counts extra and less, for the actions you have:
// "Extra here: Show Portfolio x1.5 · Less: Debug x0.75"
export function fitsText(f) {
  const extra = f.actions.filter((a) => fitOf(f.boss, a) > 1).map((a) => `${a.name} x${fitOf(f.boss, a)}`);
  const less = f.actions.filter((a) => fitOf(f.boss, a) < 1).map((a) => `${a.name} x${fitOf(f.boss, a)}`);
  const out = [];
  if (extra.length) out.push(`Extra here: ${extra.join(', ')}`);
  if (less.length) out.push(`Less: ${less.join(', ')}`);
  if (f.leftOut.length) out.push(`Not part of this one: ${f.leftOut.map((a) => a.name).join(', ')}`);
  return out.join(' · ');
}

/*
  Skills (and equipment) that change your actions or the boss's without being
  an action themselves, right now: { id, icon, name, badge, tip, off }.
  Only those that matter in THIS fight. Hidden conditions are never listed.
*/
export function helperViews(f, s) {
  const out = [];
  for (const id of f.has) {
    const skill = byId(data.skills, id);
    const e = skill.battle?.effect;
    if (!e || !matters(f, e)) continue;
    let badge = '';
    let note = '';
    if (e.kind === 'bossHealth') {
      badge = `${e.bossHealthPct}%`;
      note = ` The ${data.scenes[f.boss.id].meter} meter is ${-e.bossHealthPct}% shorter.`;
    } else if (id === 'realExperience') {
      badge = `+${e.damageBonusPct}%`;
      if (f.player.actions === 0) note = ' Your first attack is coming: it counts double.';
    } else if (id === 'userFeedback') {
      badge = `+${Math.min(e.cap, f.player.actions * e.damagePerAction)}`;
      note = ` Right now: ${badge} on your next attack.`;
    } else if (id === 'fundamentals') {
      badge = `${e.technicalDamageTakenPct}%`;
      const tech = f.boss.attacks.filter((a) => a.technical).map((a) => a.name);
      note = tech.length ? ` Here it softens ${tech.join(' and ')}.` : ` ${f.boss.name} has no technical attacks.`;
    } else if (e.damageBonusPct) {
      badge = `+${e.damageBonusPct}%`;
    } else if (e.damageTakenPct) {
      badge = `${e.damageTakenPct}%`;
      if (e.attacks) note = ` Here it softens ${f.boss.attacks.filter((a) => e.attacks.includes(a.id)).map((a) => a.name).join(' and ')}.`;
    } else if (e.healTakenPct) {
      badge = `${e.healTakenPct}%`;
    } else if (e.lowEnergyTakenPct) {
      const on = f.player.energy < (e.belowPct / 100) * f.player.maxEnergy;
      badge = on ? `${e.lowEnergyTakenPct}%` : 'ready';
      note = on ? ' Your Energy is low: it is working now.' : ` It starts when your Energy drops under ${e.belowPct}%.`;
    } else if (e.speedPct || e.teammateSpeedPct) {
      badge = `+${e.speedPct ?? e.teammateSpeedPct}%`;
    } else if (e.actionEvery) {
      badge = `every ${Object.values(e.actionEvery)[0]}`;
    } else if (e.actionAdd) {
      badge = `+${Math.min(e.actionAdd.cap, e.actionAdd.amount * (valueOf(s, e.actionAdd.per) ?? 0))}`;
    } else if (e.fitFloor) {
      badge = `x${e.fitFloor}`;
    } else if (e.kind === 'attackGrows') {
      badge = `${e.extraPerUse > 0 ? '+' : ''}${e.extraPerUse}`;
    } else if (e.teammateDamagePct) {
      badge = `+${e.teammateDamagePct}%`;
    } else if (e.actionBonusPct) {
      badge = `+${e.actionBonusPct}%`;
    } else if (e.lowEnergyBonusPct) {
      const on = f.player.energy < (e.belowPct / 100) * f.player.maxEnergy;
      badge = on ? `+${e.lowEnergyBonusPct}%` : 'ready';
      note = on ? ' Your Energy is low: it is working now.' : ` It starts when your Energy drops under ${e.belowPct}%.`;
    } else if (id === 'aiLiteracy') {
      badge = f.aiActive ? `+${Math.min(e.cap, e.damagePerUse * (valueOf(s, 'aiShortcuts') + valueOf(s, 'aiLessons')))}` : 'off';
      note = f.aiActive ? '' : " You couldn't explain the AI's code, so it is no help in this fight.";
    }
    out.push({ id, icon: id, name: skill.name, badge, off: badge === 'off', tip: `${skill.name} (a skill). ${skill.battle.text}${note}` });
  }
  for (const b of f.bonuses.filter((x) => x.item)) {
    const item = byId(data.items, b.item);
    out.push({ id: b.item, icon: b.item, name: item.name, badge: `+${b.actionBonusPct}%`, off: false, tip: `${item.name} (equipment). ${item.text}` });
  }
  return out;
}

// Does a skill's effect do anything in this fight? (Only its bosses; a Teammate
// bonus only with a Teammate; an action bonus only if you have that action.)
// Version 1.9: also only the attacks it softens, the actions it changes, a heal to shrink.
function matters(f, e) {
  const hasAction = (id) => f.actions.some((a) => a.id === id);
  const hasAttack = (id) => f.boss.attacks.some((a) => a.id === id);
  if (e.bosses && !e.bosses.includes(f.boss.id)) return false;
  if ((e.teammateDamagePct || e.teammateSpeedPct) && !f.teammate) return false;
  if (e.action && !hasAction(e.action)) return false;
  if (e.actions && !e.actions.some(hasAction)) return false;
  if (e.actionAdd && !hasAction(e.actionAdd.action)) return false;
  if (e.actionEvery && !Object.keys(e.actionEvery).some(hasAction)) return false;
  if (e.attacks && !e.attacks.some(hasAttack)) return false;
  if (e.attack && !hasAttack(e.attack)) return false;
  if (e.healTakenPct && !f.boss.attacks.some((a) => a.heal)) return false;
  if (e.fitFloor && !f.actions.some((a) => { const x = fitOf(f.boss, a); return x > 0 && x < 1; })) return false;
  return true;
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
    return `${strong(actionById(line.source).name)} ${numHtml(`+${line.amount}`, true)} ${m}`;
  }
  if (line.side === 'player' && line.kind === 'guard') {
    return `${strong(actionById(line.source).name)}: you plan for what is coming. The next attack costs ${numHtml(`${line.amount}%`, true)} less.`;
  }
  if (line.side === 'player' && line.kind === 'recover') {
    return `${strong(actionById(line.source).name)}: you step back and breathe. ${numHtml(`+${line.amount}`, true)} Energy.`;
  }
  if (line.side === 'note') {
    if (line.kind === 'hidden') {
      const [name, ...rest] = line.text.split(': ');
      return `${strong(name)}: ${escapeHtml(rest.join(': '))}`;
    }
    return escapeHtml(line.text);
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
