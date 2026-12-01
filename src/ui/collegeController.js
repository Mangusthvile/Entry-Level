/*
  Runs the college screen: turns clicks into rules (src/engine/college.js),
  redraws, rolls the dice, updates the stat watch, and opens the year's event on it.

  A layout only has to draw HTML from (state, ui) and mark its buttons:
    data-act="classes"     an activity
    data-end-year          the End year button (asks first if time is left)
    data-cancel-end        "keep going" on that question
    data-dice              the box holding the latest dice (they spin when new)
    data-watch-slot        (optional) a square the stat watch sits on, instead of the corner

  ui = {
    last       the latest activity result (from doActivity), or null
    fresh      true right after a click, so the dice spin
    confirmEnd true while asking "end the year with time left?"
    news       what was paid when a new year began: [{ kind, money }]
  }
*/

import { state } from '../state.js';
import * as college from '../engine/college.js';
import { renderWatch, openWatchEvent, dockWatch } from './watch.js';
import { rollDice } from './collegeParts.js';
import { formatEffect, signedMoney } from './format.js';
import { showSkillNotes } from './skillNotes.js';

export function mountCollege(root, { render, bind, onGraduate }) {
  const s = state;
  s.phase = 'college';
  const news = college.startYear(s);
  const ui = { last: null, fresh: false, confirmEnd: false, news };
  let stopDice = null;
  let closeEvent = null;

  // The watch's ring shows this year's time: locked (job), used, and left.
  const showStats = () => {
    renderWatch(
      s.stats,
      { name: s.character.name, avatar: s.character.avatar, line: `${s.college.timeLeft} time left` },
      { ring: { total: college.yearTime(s), left: s.college.timeLeft, locked: college.lockedTime(s) } },
    );
    showSkillNotes(s); // a skill earned or lost buzzes the watch with a note
  };

  function draw() {
    stopDice?.();
    root.innerHTML = render(s, ui);
    bind?.(root, s, ui);
    // A layout can give the watch a home: an element marked data-watch-slot.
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

  function onClick(e) {
    const act = e.target.closest('[data-act]');
    if (act) {
      if (act.disabled || act.getAttribute('aria-disabled') === 'true') return;
      ui.last = college.doActivity(s, act.dataset.act);
      ui.fresh = true;
      ui.confirmEnd = false;
      ui.news = [];
      return draw();
    }
    if (e.target.closest('[data-cancel-end]')) {
      ui.confirmEnd = false;
      return draw();
    }
    if (e.target.closest('[data-end-year]')) {
      if (s.college.timeLeft > 0 && !ui.confirmEnd) {
        ui.confirmEnd = true;
        return draw();
      }
      ui.confirmEnd = false;
      draw();
      return yearEvent();
    }
  }

  function yearEvent() {
    const ev = college.drawEvent(s);
    if (!ev) return nextYear();
    const replies = ev.choices.map((c, i) => {
      const st = college.eventChoiceStatus(s, ev, i);
      return {
        label: c.label,
        ok: st.ok,
        why: st.why,
        effectText: replyText(st),
        ignoredText: formatEffect(st.ignored),
      };
    });
    closeEvent = openWatchEvent({
      event: ev,
      replies,
      choose(i) {
        const out = college.chooseEvent(s, ev, i);
        showStats();
        return {
          die: out.die,
          success: out.success,
          effectText: formatEffect(Object.fromEntries(Object.entries(out.effect).filter(([, v]) => v))),
          ignoredText: formatEffect(out.ignored),
          fact: out.fact,
        };
      },
      onClose: nextYear,
    });
  }

  function nextYear() {
    closeEvent = null;
    const res = college.finishYear(s);
    if (res.graduated) return onGraduate();
    ui.last = null;
    ui.news = res.paid;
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
export function replyText(st) {
  const fx = formatEffect(st.effect);
  if (st.roll) return `Roll ${st.roll.atLeast}+ for ${fx}`;
  return fx || 'Nothing changes';
}

// "Year 2 begins: your job paid +3 money."
export function newsText(news) {
  return (news ?? [])
    .map((n) => (n.kind === 'job' ? `Your job paid ${signedMoney(n.money)}` : `Yearly money ${signedMoney(n.money)}`))
    .join('. ');
}
