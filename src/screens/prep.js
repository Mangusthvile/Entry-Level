/*
  The city (Version 1.5; design document "Career Preparation and Shops").
  Before every fight is a ROUND of preparation: some Time to spend at 12
  places in a 3D city. Clicking a building goes inside it: merchandise to buy
  (no Time) and activities (Time, the college dice). Picking an activity opens
  it on the watch, as a message with replies. Halfway through a round (from
  round 2) something comes up on the watch. The boss's tower starts the fight;
  rent is paid as you leave.

  The rules are in src/engine/career.js; this screen only shows them and
  passes on clicks. The facts come from src/ui/prepInfo.js, the HTML from
  src/ui/city3d.js (the city), src/ui/placeParts.js (inside a place) and
  src/ui/prepParts.js (the ladder, the bag, the boss preview).

  Layout:
    top      the round ("Round 2 of 5"), the boss and its day, Time left as
             segments, Money, rent, the paycheck, and the button for the fight
    city     the 3D city on the left; a column on the right: the boss ladder,
             your bag, and the "you" panel with the watch
    place    one of three layouts (src/ui/placeParts.js), the watch at the
             bottom showing the Time left
  Two switchers at the top middle compare the versions (city look 1 to 3,
  place layout 1 to 3); the user picks one of each in review.
  Styles: src/styles/career.css.
*/

import { showSkillNotes } from '../ui/skillNotes.js';
import { data } from '../data/index.js';
import * as career from '../engine/career.js';
import { eventChoiceStatus } from '../engine/college.js';
import { renderWatch, dockWatch, openWatchEvent } from '../ui/watch.js';
import { youPanel } from '../ui/youPanel.js';
import { icon } from '../ui/icons.js';
import { escapeHtml, formatEffect, moneyText } from '../ui/format.js';
import { replyText } from '../ui/collegeController.js';
import { run, ladderOf, goFight } from '../ui/careerController.js';
import { roundView, cityPlaces, placeView, activityReplies, hqInfo } from '../ui/prepInfo.js';
import { ladderList, bagHtml, hqPanel } from '../ui/prepParts.js';
import { cityHtml, bindCity } from '../ui/city3d.js';
import { placeHtml } from '../ui/placeParts.js';
import { showScreen } from '../ui/router.js';
import { play } from '../ui/sound.js';

const h = escapeHtml;

// The versions being compared. Kept between visits (module variables).
const pick = { look: 1, layout: 1 };
const LOOKS = ['Day', 'Night', 'Model'];
const LAYOUTS = ['Sketch', 'Wide room', 'Room on top'];

// ---------------------------------------------------------------- the top bar

function timePips(v) {
  return Array.from({ length: v.total }, (_, i) => `<i class="${i < v.total - v.timeLeft ? '' : 'is-left'}"></i>`).join('');
}

function topBar(v, ui) {
  const rentCls = v.rent.paid ? 'is-paid' : v.rent.endsRun ? 'is-bad' : v.rent.canPay ? '' : 'is-warn';
  const rentTip = v.rent.paid ? 'Rent is paid for this round.'
    : v.rent.canPay ? `Rent is paid when you leave for the fight. You have ${moneyText(v.money)}.`
      : v.rent.endsRun ? "You can't pay it yet, and nobody can help. Earn money before you go, or the run ends."
        : `You are ${moneyText(v.rent.short)} short. Your family will cover it if you go now.`;
  const versions = ui.view === 'city'
    ? `<span>City look</span>${LOOKS.map((n, i) => `<button class="${pick.look === i + 1 ? 'is-on' : ''}" data-look="${i + 1}" data-tip="${n}" data-tip-pos="below">${i + 1}</button>`).join('')}`
    : `<span>Layout</span>${LAYOUTS.map((n, i) => `<button class="${pick.layout === i + 1 ? 'is-on' : ''}" data-layout="${i + 1}" data-tip="${n}" data-tip-pos="below">${i + 1}</button>`).join('')}`;
  return `
    <header class="pt">
      <div class="pt__round"><b>Round ${v.number}</b><small>of ${v.count}</small></div>
      <div class="pt__boss"><b>vs ${h(v.boss.name)}</b><small>${h(v.day)}</small></div>
      <div class="pt__versions">${versions}</div>
      <div class="pt__time" data-tip="Time for this round. Activities use it; buying things doesn't. What is left when you go to the fight is lost." data-tip-pos="below">
        <span class="pt__pips">${timePips(v)}</span><b>${v.timeLeft}</b><small>of ${v.total} Time</small></div>
      <div class="pt__chip" data-tip="Your money" data-tip-pos="below">${icon('money')}<b>${moneyText(v.money)}</b></div>
      <div class="pt__chip ${rentCls}" data-tip="${h(rentTip)}" data-tip-pos="below">${icon('house')}Rent <b>${moneyText(v.rent.amount)}</b>${v.rent.paid ? ' paid' : ''}</div>
      ${v.employed ? `<div class="pt__chip is-paid" data-tip="You have a job: a paycheck arrives at the start of every round." data-tip-pos="below">${icon('briefcase')}Pay <b>${moneyText(v.paycheck)}</b></div>` : `<div class="pt__chip is-dim" data-tip="No job yet: beat ${h(data.bosses.find((b) => b.id === data.prep.employedAfter).name)} and a paycheck arrives every round." data-tip-pos="below">${icon('briefcase')}No job yet</div>`}
      ${ui.view === 'city'
        ? `<button class="btn btn--primary pt__go" data-hq>${icon('swords')} The fight</button>`
        : `<button class="btn pt__go" data-city data-sound="back">${icon('arrow-left')} City</button>`}
    </header>`;
}

// ---------------------------------------------------------------- the city view

function cityView(s, ui) {
  return `
    <div class="pc">
      <div class="pc-map">
        ${cityHtml({ look: pick.look, places: cityPlaces(s, ui.hq ? 'hq' : null) })}
        ${ui.hq ? hqPanel(hqInfo(s), ui) : ''}
      </div>
      <aside class="pc-rail">
        <section class="panel panel--tight panel--boss">
          <h3 class="panel__title">the ladder</h3>
          ${ladderList(ladderOf(s))}
        </section>
        <section class="panel panel--tight">
          <h3 class="panel__title">your bag</h3>
          ${bagHtml(s)}
        </section>
        ${youPanel(s, { note: 'Point at the watch for your stats' })}
      </aside>
    </div>`;
}

// ---------------------------------------------------------------- the screen

export const prepScreen = {
  bg: 'city',
  watch: true,

  render(root) {
    const s = run.s;
    const ui = {
      view: 'city', // 'city' or a place id
      hq: false, // the boss preview is open
      confirmGo: false, // asked "go with Time left / rent?" once already
      say: '', // what the keeper's bubble says
      busy: false, // a message is on the watch: the screen waits
    };
    let closeEvent = null;
    let timer = null;
    const who = () => ({ name: s.character.name, avatar: s.character.avatar, line: `Round ${career.roundNumber(s)}` });

    function showStats(opts = {}) {
      if (ui.view === 'city') renderWatch(s.stats, { ...who(), time: null }, opts);
      else {
        const r = s.career.round;
        renderWatch(s.stats, { ...who(), time: { left: r.timeLeft, total: r.total } }, { ...opts, ring: { total: r.total, left: r.timeLeft, locked: 0 } });
      }
      showSkillNotes(s); // a skill earned or lost since last time buzzes the watch
    }

    function draw() {
      const v = roundView(s);
      const body = ui.view === 'city' ? cityView(s, ui) : placeHtml(placeView(s, ui.view), ui.say || career.placeById(ui.view).keeper.hello, pick.layout);
      root.innerHTML = `<div class="pm pm--${ui.view === 'city' ? 'city' : 'place'}">${topBar(v, ui)}${body}</div>`;
      bindCity(root);
      dockWatch(root.querySelector('[data-watch-slot]'));
      root.querySelector('.hq [data-autofocus]')?.focus();
    }

    // A message on the watch. replies: [{ label, ok, why, effectText, act(i) -> result }]
    function message(ev, replies, choose, done, closeLabel = 'Back to it') {
      ui.busy = true;
      closeEvent = openWatchEvent({
        event: ev,
        replies,
        closeLabel,
        choose(i) {
          const out = choose(i);
          showStats();
          return out;
        },
        onClose() {
          closeEvent = null;
          ui.busy = false;
          draw();
          showStats();
          done?.();
        },
      });
    }

    // The news when a round begins: the paycheck, Financial Freedom, a loan repaid.
    function roundNews(after) {
      const r = s.career.round;
      if (r.newsShown || !r.news?.length) return after?.();
      r.newsShown = true;
      const lines = r.news.map((n) => {
        if (n.kind === 'paycheck') return `Your paycheck: +${moneyText(n.money)}.`;
        if (n.kind === 'gift') return `From your family, as always: +${moneyText(n.money)}.`;
        if (n.paid === n.amount) return `You paid your friend back ${moneyText(n.paid)}.`;
        return `You could only pay your friend ${moneyText(n.paid)} of ${moneyText(n.amount)}.${n.lost ? ' They stopped answering.' : ''}`;
      });
      message(
        { name: `Round ${r.number}`, sender: 'Your bank', lead: lines.join(' ') },
        [{ label: 'Got it', ok: true, why: '', effectText: `You have ${moneyText(s.stats.money)}. Rent is ${moneyText(data.prep.rent)} this round.` }],
        () => ({ close: true }),
        after,
      );
    }

    // From round 2, once half the round's Time is spent: one event on the watch.
    function maybeEvent() {
      if (!career.prepEventDue(s)) return;
      const ev = career.drawCareerEvent(s);
      if (!ev) return;
      const shown = ev.choices.map((_, i) => i).filter((i) => eventChoiceStatus(s, ev, i).shown);
      const replies = shown.map((i) => {
        const st = eventChoiceStatus(s, ev, i);
        return { label: st.choice.label, ok: st.ok, why: st.why, effectText: replyText(st), ignoredText: formatEffect(st.ignored), ignoredBy: st.ignoredBy?.name };
      });
      timer = setTimeout(() => message(ev, replies, (n) => {
        const out = career.chooseCareerEvent(s, ev, shown[n]);
        return {
          die: out.die,
          success: out.success,
          rollText: out.die ? `Rolled a ${out.die}. ${out.success ? out.choice.roll.win ?? 'It worked.' : out.choice.roll.lose ?? 'No luck.'}` : '',
          effectText: formatEffect(Object.fromEntries(Object.entries(out.effect).filter(([, x]) => x))),
          ignoredText: formatEffect(out.ignored),
          fact: out.fact,
        };
      }), 500);
    }

    // An activity: its message on the watch, with its replies and "Not now".
    function openActivity(id) {
      const act = career.prepActivityById(id);
      const place = career.placeById(act.place);
      const replies = activityReplies(s, act);
      const all = [...replies, { index: 'no', label: 'Not now', ok: true, why: '', effectText: 'Nothing happens. No Time used.' }];
      let did = null;
      message(
        { name: act.name, sender: `${place.keeper.name}, ${place.name}`, lead: act.lead },
        all,
        (n) => {
          const r = all[n];
          if (r.index === 'no') return { die: null, effectText: 'Maybe later.', fact: null };
          did = career.doPrepActivity(s, id, r.index);
          return { die: null, effectText: resultText(did), fact: null };
        },
        () => {
          if (did) {
            ui.say = sayAfter(did);
            draw();
            maybeEvent();
          }
        },
      );
    }

    function onClick(e) {
      const t = e.target;
      if (ui.busy) return;
      const look = t.closest('[data-look]');
      if (look) { pick.look = Number(look.dataset.look); return draw(); }
      const layout = t.closest('[data-layout]');
      if (layout) { pick.layout = Number(layout.dataset.layout); draw(); return showStats(); }

      if (t.closest('[data-city]')) {
        ui.view = 'city';
        ui.say = '';
        draw();
        return showStats();
      }
      if (t.closest('[data-hq]')) {
        ui.hq = true;
        ui.confirmGo = false;
        play('open');
        return draw();
      }
      if (t.closest('[data-close]')) {
        ui.hq = false;
        ui.confirmGo = false;
        return draw();
      }
      if (t.closest('[data-go]')) return go();

      const use = t.closest('[data-use]');
      if (use) {
        career.usePrepItem(s, use.dataset.use);
        play('confirm');
        draw();
        return showStats();
      }
      const buy = t.closest('[data-buy]');
      if (buy) {
        if (buy.getAttribute('aria-disabled') === 'true') return play('error');
        const item = career.buyItem(s, buy.dataset.buy);
        ui.say = `${item.name}, there you go. ${item.kind === 'consumable' ? 'It is in your bag.' : 'Take good care of it.'}`;
        play('confirm');
        draw();
        return showStats();
      }
      const act = t.closest('[data-act]');
      if (act) {
        if (act.getAttribute('aria-disabled') === 'true') return play('error');
        const id = act.dataset.act;
        if (id === 'skill:borrowMoney') { const n = career.borrow(s); ui.say = `A friend sent you ${moneyText(n)}. It is due when the next round starts.`; draw(); return showStats(); }
        if (id === 'skill:sideHustle') { const n = career.doSideHustle(s); ui.say = `Gig done: +${moneyText(n)}.`; draw(); showStats(); return maybeEvent(); }
        return openActivity(id);
      }
      const place = t.closest('[data-place]');
      if (place) {
        if (place.dataset.place === 'hq') { ui.hq = true; ui.confirmGo = false; play('open'); return draw(); }
        ui.view = place.dataset.place;
        ui.hq = false;
        ui.say = '';
        play('open');
        draw();
        return showStats();
      }
    }

    // Leave for the fight: ask once if Time is left or rent is a problem, then pay rent.
    function go() {
      const r = career.rentStatus(s);
      if ((s.career.round.timeLeft > 0 || !r.canPay) && !ui.confirmGo) {
        ui.confirmGo = true;
        return draw();
      }
      const paid = career.payRent(s);
      if (!paid.paid) return showScreen('ending');
      goFight();
    }

    function onKey(e) {
      if (e.key !== 'Escape' || ui.busy) return;
      if (ui.hq) { ui.hq = false; play('close'); return draw(); }
      if (ui.view !== 'city') { ui.view = 'city'; play('close'); draw(); showStats(); }
    }

    // The watch's Inventory used something: redraw the bag and the numbers.
    const onChanged = () => { draw(); showStats(); };

    root.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('prep:changed', onChanged);

    // After a win, show the watch as it was before the Energy came back and the
    // paycheck arrived, then let it open with the changes marked.
    if (run.after) {
      const before = { ...s.stats };
      for (const [key, n] of Object.entries(run.after)) before[key] -= n;
      renderWatch(before, who(), { quiet: true });
      run.after = null;
    }
    draw();
    showStats();
    timer = setTimeout(() => roundNews(), 700);

    return () => {
      clearTimeout(timer);
      closeEvent?.();
      root.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('prep:changed', onChanged);
    };
  },
};

// ---------------------------------------------------------------- words

// "d8: 5 + 2 = 7, Good. Charisma +1, Energy -3"
function resultText(d) {
  const roll = d.sides ? `d${d.sides}: ${d.dice.length > 1 ? `${d.dice.join(' and ')}, kept ${d.kept}` : d.kept}${d.bonus ? ` ${d.bonus > 0 ? '+' : '−'} ${Math.abs(d.bonus)} = ${d.final}` : ''}, ${d.outcome.name}.` : '';
  const fx = formatEffect(Object.fromEntries(Object.entries(d.effect).filter(([k, n]) => n && k !== 'projects' && k !== 'users')));
  const extra = [d.project ? 'a new project in your Inventory' : '', d.item ? `${d.item.name} in your bag` : '', d.regained ? 'your projects are back' : ''].filter(Boolean).join(', ');
  return [roll, fx, extra].filter(Boolean).join(' ') || 'Done.';
}

// What the keeper says after you did something.
function sayAfter(d) {
  if (!d.outcome) return d.item ? `${d.item.name} is booked. Use it when it counts.` : 'Done. Feel better?';
  const by = { failure: "That didn't go well. It happens to everyone.", poor: 'Rough, but you showed up.', satisfactory: 'Not bad at all.', good: 'Good work!', excellent: 'Wow. That was excellent.' };
  return by[d.outcome.id];
}
