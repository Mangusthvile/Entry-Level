/*
  Runs the college screen (Version 1.3): turns clicks into rules
  (src/engine/college.js), redraws, rolls the dice, updates the stat watch, and
  shows events on it (inside an activity, and at the end of the year).

  A layout only has to draw HTML from (state, ui) and mark its buttons:
    data-cat="classes"     open a category's list
    data-act="smallGame"   do an activity (aria-disabled="true" when it can't be done)
    data-end-year          End year (asks first if something is worth a warning)
    data-cancel-end        "keep going" on that question
    data-dice              the box holding the latest dice (they flick when new)
    data-watch-slot        the round slot the stat watch sits on

  ui = {
    cat        the category whose list is open
    last       the latest activity result (from doActivity), or null
    fresh      true right after a click, so the dice flick
    confirmEnd true while asking "end the year?"
    news       what happened when the year began (engine startYear), plus the bills
  }
*/

import { state } from '../state.js';
import { data } from '../data/index.js';
import * as college from '../engine/college.js';
import { renderWatch, openWatchEvent, dockWatch } from './watch.js';
import { borrowOffer } from './borrowOffer.js';
import { rollDice, endWarnings } from './collegeParts.js';
import { eventSession, familyText, recurringEvent } from './eventView.js';
import { moneyText } from './format.js';
import { familyHelpLeft } from '../engine/resources.js';
import { showSkillNotes } from './skillNotes.js';
import { play } from './sound.js';
import { tip } from './tutorial.js';

export function mountCollege(root, { render, onGraduate, onFailed }) {
  const s = state;
  s.phase = 'college';
  const news = college.startYear(s);
  const ui = { cat: 'classes', last: null, fresh: false, confirmEnd: false, news };
  let stopDice = null;
  let closeEvent = null;
  let busy = false; // an event is on the watch: clicks on the screen wait

  // The watch's ring shows this year's Time: used, and left.
  const showStats = () => {
    renderWatch(
      s.stats,
      { name: s.character.name, avatar: s.character.avatar, line: `${s.college.timeLeft} Time left` },
      { ring: { total: data.college.timePerYear, left: s.college.timeLeft, locked: 0 } },
    );
    showSkillNotes(s); // a skill earned or lost buzzes the watch with a note
  };

  function draw() {
    stopDice?.();
    root.innerHTML = render(s, ui);
    dockWatch(root.querySelector('[data-watch-slot]'));
    const tray = root.querySelector('[data-dice]');
    if (ui.fresh && tray) {
      // Stats update when the dice land, so the roll isn't spoiled.
      stopDice = rollDice(tray, showStats);
    } else {
      showStats();
    }
    ui.fresh = false;
  }

  // One event on the watch (a conversation goes on over several replies).
  // Calls done(the engine's answer to the last reply) when it is closed.
  function showEvent(ev, { act = null, choose, closeLabel, done }) {
    busy = true;
    const go = eventSession(s, ev, choose, act);
    closeEvent = openWatchEvent({
      event: ev,
      replies: go.replies,
      conversation: go.conversation,
      closeLabel,
      choose(n) {
        const out = go.choose(n);
        showStats();
        return out;
      },
      onClose() {
        closeEvent = null;
        busy = false;
        tip('event'); // Version 1.11: after the first event
        done(go.last);
      },
    });
  }

  function doIt(act, mods = {}) {
    ui.last = college.doActivity(s, act.id, Math.random, mods);
    ui.cat = act.cat;
    ui.fresh = true;
    ui.confirmEnd = false;
    ui.news = [];
    draw();
    // Version 1.11: first-time notes once the dice have landed.
    const last = ui.last;
    setTimeout(() => {
      if (last.dice.length) tip('dice');
      if (last.act.cat === 'classes') tip('class');
    }, 1300);
  }

  function onClick(e) {
    if (busy) return;
    if (e.target.closest('[data-redraw]')) return draw(); // the layout itself changed something
    const cat = e.target.closest('[data-cat]');
    if (cat) {
      ui.cat = cat.dataset.cat;
      ui.confirmEnd = false;
      return draw();
    }
    const btn = e.target.closest('[data-act]');
    if (btn) {
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
      const act = college.activityById(btn.dataset.act);
      // Now and then something comes up first, and your reply changes the roll.
      const ev = college.activityEvent(s, act);
      if (!ev) return doIt(act);
      return showEvent(ev, {
        act,
        closeLabel: 'On with it',
        choose: (e, i) => college.chooseActivityEvent(s, e, i, act),
        done: (out) => doIt(act, out?.mods ?? {}),
      });
    }
    if (e.target.closest('[data-cancel-end]')) {
      ui.confirmEnd = false;
      return draw();
    }
    if (e.target.closest('[data-end-year]')) {
      if (!college.endYearStatus(s).ok) return play('error');
      if (endWarnings(s).length && !ui.confirmEnd) {
        ui.confirmEnd = true;
        return draw();
      }
      ui.confirmEnd = false;
      return endYear();
    }
  }

  // Bills first, then the year's events one after another, then the next year.
  // Short for the bills with the Borrow Money skill: a friend offers a loan first.
  function endYear() {
    const due = college.billStatus(s);
    const loan = college.borrowStatus(s);
    if (due.short > 0 && loan.ok) {
      busy = true;
      const offer = borrowOffer({ amount: loan.amount, short: due.short, what: 'your bills are due', due: 'when next year starts' });
      closeEvent = openWatchEvent({
        event: offer.event,
        replies: offer.replies,
        choose(i) {
          if (i === 0) college.borrow(s);
          showStats();
          return { close: true };
        },
        onClose() {
          closeEvent = null;
          busy = false;
          payAndGo();
        },
      });
      return;
    }
    payAndGo();
  }

  function payAndGo() {
    const bills = college.payBills(s);
    if (!bills.paid) return onFailed();
    const billNews = [{ kind: 'bill', amount: bills.bill, helped: bills.helped }];
    draw();
    const queue = college.yearEndEvents(s);
    // Family covered the bills: their message comes first (the Family Assistance event).
    if (bills.helped) {
      busy = true;
      closeEvent = openWatchEvent({
        event: { name: recurringEvent('familyAssistance').name, sender: recurringEvent('familyAssistance').sender, lead: familyText(bills.helped, familyHelpLeft(s)) },
        replies: [{ label: 'Thank you', ok: true, why: '', effectText: `You have ${moneyText(s.stats.money)} now.` }],
        choose: () => ({ close: true }),
        onClose() {
          closeEvent = null;
          busy = false;
          next();
        },
      });
    }
    const next = () => {
      const ev = queue.shift();
      if (!ev) return nextYear(billNews);
      showEvent(ev, {
        closeLabel: queue.length ? 'Next' : 'Back to it',
        choose: (e, i) => college.chooseEvent(s, e, i),
        done: next,
      });
    };
    if (!bills.helped) next();
  }

  function nextYear(billNews) {
    const res = college.finishYear(s);
    if (res.failed) return onFailed();
    if (res.graduated) return onGraduate();
    ui.last = null;
    ui.cat = 'classes';
    ui.news = [...billNews, ...res.news];
    draw();
    if (s.college.year >= 3) tip('junior');
  }

  root.addEventListener('click', onClick);
  draw();
  tip('college');
  tip('activity');
  if (s.college.year >= 3) tip('junior');

  return () => {
    stopDice?.();
    closeEvent?.();
    root.removeEventListener('click', onClick);
  };
}
