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
    place    the Sketch layout (src/ui/placeParts.js), the watch at the
             bottom showing the Time left
  The city is the Night look and the place the Sketch layout (the user's
  picks in review of Version 1.5).
  Styles: src/styles/career.css.
*/

import { showSkillNotes } from '../ui/skillNotes.js';
import { data } from '../data/index.js';
import * as career from '../engine/career.js';
import { renderWatch, dockWatch, openWatchEvent } from '../ui/watch.js';
import { youPanel } from '../ui/youPanel.js';
import { icon } from '../ui/icons.js';
import { escapeHtml, formatEffect, moneyText, skillNewsText } from '../ui/format.js';
import { eventSession, recurringText, recurringEvent, familyText } from '../ui/eventView.js';
import { familyHelpLeft } from '../engine/resources.js';
import { run, ladderOf, goFight } from '../ui/careerController.js';
import { tip } from '../ui/tutorial.js';
import { borrowOffer } from '../ui/borrowOffer.js';
import { roundView, cityPlaces, placeView, activityReplies, hqInfo } from '../ui/prepInfo.js';
import { ladderList, bagHtml, hqPanel } from '../ui/prepParts.js';
import { cityHtml, bindCity } from '../ui/city3d.js';
import { placeHtml } from '../ui/placeParts.js';
import { showScreen } from '../ui/router.js';
import { play } from '../ui/sound.js';

const h = escapeHtml;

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
  return `
    <header class="pt">
      <div class="pt__round"><b>Round ${v.number}</b><small>of ${v.count}</small></div>
      <div class="pt__boss"><b>vs ${h(v.boss.name)}</b><small>${h(v.day)}</small></div>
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
        ${cityHtml({ places: cityPlaces(s, ui.hq ? 'hq' : null) })}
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
      const body = ui.view === 'city' ? cityView(s, ui) : placeHtml(placeView(s, ui.view), ui.say || career.placeById(ui.view).keeper.hello);
      root.innerHTML = `<div class="pm pm--${ui.view === 'city' ? 'city' : 'place'}">${topBar(v, ui)}${body}</div>`;
      bindCity(root);
      dockWatch(root.querySelector('[data-watch-slot]'));
      root.querySelector('.hq [data-autofocus]')?.focus();
    }

    // A message on the watch. replies: [{ label, ok, why, effectText, act(i) -> result }]
    function message(ev, replies, choose, done, closeLabel = 'Back to it', conversation = false) {
      ui.busy = true;
      // A keeper's message shows their face beside the watch (Version 1.7).
      const keeper = data.places.find((pl) => ev.sender?.startsWith(pl.keeper.name))?.keeper;
      closeEvent = openWatchEvent({
        event: keeper && !ev.portrait ? { ...ev, portrait: keeper.look } : ev,
        replies,
        closeLabel,
        conversation,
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

    // The recurring events when a round begins (data/events.js RECURRING_EVENTS):
    // Payday and money from home in one message from the bank, with the rent
    // that is due; then the friend's Debt Repayment, if you owed them.
    function roundNews(after) {
      const r = s.career.round;
      if (r.newsShown) return after?.();
      r.newsShown = true;
      const news = r.news ?? [];
      const lines = news.flatMap((n) => {
        if (n.kind === 'paycheck') return [recurringText('payday', 'got', { money: n.money })];
        if (n.kind === 'gift') return [recurringText('familyGift', 'got', { money: n.money })];
        if (n.kind === 'skill') return [`${skillNewsText(n)}.`];
        return [];
      });
      const debt = news.find((n) => n.kind === 'repaid');
      const friend = () => {
        if (!debt) return after?.();
        message(
          { name: recurringEvent('debtRepayment').name, sender: recurringEvent('debtRepayment').sender, lead: recurringText('debtRepayment', debt.paid === debt.amount ? 'full' : 'short', debt) },
          [{ label: debt.paid === debt.amount ? 'Thanks again' : 'Sorry', ok: true, why: '', effectText: `-${moneyText(debt.paid)}` }],
          () => ({ close: true }),
          after,
        );
      };
      if (!lines.length) return friend();
      message(
        { name: `Round ${r.number}: ${recurringEvent('payday').name}`, sender: recurringEvent('payday').sender, lead: lines.join(' ') },
        [{ label: 'Got it', ok: true, why: '', effectText: `You have ${moneyText(s.stats.money)}. ${recurringText('rentDue', 'due', { money: data.prep.rent })}` }],
        () => ({ close: true }),
        friend,
      );
    }

    // Once half the round's Time is spent: the round's events on the watch, one
    // after another (an emergency or consequence, then one from the pool).
    function maybeEvent() {
      if (!career.prepEventDue(s)) return;
      const queue = career.drawCareerEvents(s);
      const next = () => {
        const ev = queue.shift();
        if (!ev) return tip('event');
        const go = eventSession(s, ev, (e, i) => career.chooseCareerEvent(s, e, i));
        message(ev, go.replies, (n) => go.choose(n), next, queue.length ? 'Next' : 'Back to it', go.conversation);
      };
      if (queue.length) timer = setTimeout(next, 500);
    }

    // An activity: its message on the watch, with its replies and "Not now".
    function openActivity(id) {
      const act = career.prepActivityById(id);
      const place = career.placeById(act.place);
      const replies = activityReplies(s, act);
      const all = [...replies, { index: 'no', label: 'Not now', ok: true, why: '', effectText: '' }];
      let did = null;
      message(
        { name: act.name, sender: `${place.keeper.name}, ${place.name}`, lead: act.lead, kind: 'place' },
        all,
        (n) => {
          const r = all[n];
          if (r.index === 'no') return { die: null, effectText: 'Maybe later.', fact: null };
          did = career.doPrepActivity(s, id, r.index);
          // The die rolls on the watch first, then the result (Version 1.6).
          return { die: null, roll: did.sides ? did : null, rollText: rollLine(did), effectText: resultText(did), fact: did.fact };
        },
        () => {
          if (did) {
            ui.say = sayAfter(did);
            draw();
            maybeEvent();
            tip('rent'); // after the first thing done in the city, before leaving for the first challenge
          }
        },
      );
    }

    function onClick(e) {
      const t = e.target;
      if (ui.busy) return;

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
        if (career.placeById(ui.view).sells?.length) tip('shop');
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
      // Short for the rent with the Borrow Money skill: a friend offers a loan first.
      const loan = career.borrowStatus(s);
      if (r.short > 0 && loan.ok && !ui.offered) {
        ui.offered = true;
        const offer = borrowOffer({ amount: loan.amount, short: r.short, what: 'your rent is due', due: 'when the next round starts' });
        return message(offer.event, offer.replies, (i) => {
          if (i === 0) career.borrow(s);
          return { close: true };
        }, go);
      }
      const paid = career.payRent(s);
      if (!paid.paid) return showScreen('ending');
      // Family covered the rent: their message first (the Family Assistance event).
      if (paid.helped) {
        return message(
          { name: recurringEvent('familyAssistance').name, sender: recurringEvent('familyAssistance').sender, lead: familyText(paid.helped, familyHelpLeft(s)) },
          [{ label: 'Thank you', ok: true, why: '', effectText: `Rent paid. You have ${moneyText(s.stats.money)}.` }],
          () => ({ close: true }),
          goFight,
        );
      }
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
    // Version 1.11: first-time notes (they wait while the round's messages are on the watch).
    tip('prep');
    if (career.roundNumber(s) >= 2) tip('victory');
    if ((s.career.round.news ?? []).some((n) => n.kind === 'paycheck')) tip('paycheck');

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
// Under the die: "Rolled 4 on a d8, +4 bonus = 8: Excellent." (two dice: "Rolled 3 and 6, kept 6...")
function rollLine(d) {
  if (!d.sides) return '';
  const rolled = d.dice.length > 1 ? `Rolled ${d.dice.join(' and ')} on two d${d.sides}, kept ${d.kept}` : `Rolled ${d.kept} on a d${d.sides}`;
  const bonus = d.bonus ? `, ${d.bonus > 0 ? '+' : '−'}${Math.abs(d.bonus)} bonus = ${d.final}` : '';
  return `${rolled}${bonus}: ${d.outcome.name}.`;
}

// What changed, for the chips under the roll.
function resultText(d) {
  const fx = formatEffect(Object.fromEntries(Object.entries(d.effect).filter(([k, n]) => n && k !== 'projects' && k !== 'users')));
  const extra = [d.project ? 'a new project in your Inventory' : '', d.item ? `${d.item.name} in your bag` : '', d.regained ? 'your projects are back' : ''].filter(Boolean).join(' · ');
  return [fx, extra].filter(Boolean).join(' · ') || 'Done.';
}

// What the keeper says after you did something.
function sayAfter(d) {
  if (!d.outcome) return d.item ? `${d.item.name} is booked. Use it when it counts.` : 'Done. Feel better?';
  const by = { failure: "That didn't go well. It happens to everyone.", poor: 'Rough, but you showed up.', satisfactory: 'Not bad at all.', good: 'Good work!', excellent: 'Wow. That was excellent.' };
  return by[d.outcome.id];
}
