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
import { formatEffect } from './format.js';
import { showSkillNotes } from './skillNotes.js';
import { play } from './sound.js';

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

  // One event on the watch. Calls done(result of choose) when it is closed.
  function showEvent(ev, { act = null, choose, closeLabel, done }) {
    busy = true;
    const shown = ev.choices.map((_, i) => i).filter((i) => college.eventChoiceStatus(s, ev, i, act).shown);
    const replies = shown.map((i) => {
      const st = college.eventChoiceStatus(s, ev, i, act);
      return { label: st.choice.label, ok: st.ok, why: st.why, effectText: replyText(st), ignoredText: formatEffect(st.ignored), ignoredBy: st.ignoredBy?.name };
    });
    let out = null;
    closeEvent = openWatchEvent({
      event: ev,
      replies,
      closeLabel,
      choose(n) {
        out = choose(shown[n]);
        showStats();
        return {
          die: out.die,
          success: out.success,
          rollText: out.die ? `Rolled a ${out.die}. ${out.success ? out.choice.roll.win ?? 'It worked.' : out.choice.roll.lose ?? 'No luck.'}` : '',
          effectText: afterText(out),
          ignoredText: formatEffect(out.ignored),
          fact: out.fact,
        };
      },
      onClose() {
        closeEvent = null;
        busy = false;
        done(out);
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
        choose: (i) => college.chooseActivityEvent(s, ev, i, act),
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
    const next = () => {
      const ev = queue.shift();
      if (!ev) return nextYear(billNews);
      showEvent(ev, {
        closeLabel: queue.length ? 'Next' : 'Back to it',
        choose: (i) => college.chooseEvent(s, ev, i),
        done: next,
      });
    };
    next();
  }

  function nextYear(billNews) {
    const res = college.finishYear(s);
    if (res.failed) return onFailed();
    if (res.graduated) return onGraduate();
    ui.last = null;
    ui.cat = 'classes';
    ui.news = [...billNews, ...res.news];
    draw();
  }

  root.addEventListener('click', onClick);
  draw();

  return () => {
    stopDice?.();
    closeEvent?.();
    root.removeEventListener('click', onClick);
  };
}

// What a reply will do, as shown on its button. (The prep map uses it too.)
// A skill is never mentioned; a project, extra Time and a roll bonus are.
export function replyText(st) {
  const c = st.choice;
  const parts = [];
  if (c.time) parts.push(`Time -${c.time}`);
  if (c.rollBonus) parts.push(`Roll +${c.rollBonus}`);
  const fx = formatEffect(st.effect);
  if (fx) parts.push(fx);
  if (c.project) parts.push('a finished project');
  if (c.gradeBoost) parts.push(`your lowest grade +${c.gradeBoost}`);
  const text = parts.join(', ');
  if (st.roll) return `Roll ${st.roll.atLeast}+ for ${text}`;
  return text || 'Nothing changes';
}

// What a reply did, after choosing it.
function afterText(out) {
  const parts = [];
  if (out.mods?.time) parts.push(`Time -${out.mods.time}`);
  if (out.mods?.rollBonus) parts.push(`Roll +${out.mods.rollBonus}`);
  const fx = formatEffect(Object.fromEntries(Object.entries(out.effect).filter(([k, v]) => v && k !== 'projects' && k !== 'users')));
  if (fx) parts.push(fx);
  if (out.project) parts.push('a new project in your Inventory');
  if (out.boosted) parts.push(`${college.activityById(out.boosted.id).name} is now ${college.gradeLetter(out.boosted.grade)}`);
  return parts.join(', ');
}
