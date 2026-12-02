/*
  The prep map (Stage 6, PLAN.md section 8): before every boss you get two
  actions, each at a place on a street map. The shop is free. Before bosses
  2 to 5 an event arrives on the stat watch first. The HQ pin starts the fight.

  The rules are in src/engine/career.js; this screen only shows them and
  passes on clicks. What a pop-up says comes from src/ui/prepInfo.js.

  Layout ("Side rail", picked on 2026-11-30 from three in a Career Lab):
    left    a title strip (area, day, actions left, paycheck) and the map card
            with a round pin per place. A pop-up opens beside the pin you click.
    right   a column: the boss ladder, your bag, and the "you" panel with the watch.
  Styles: src/styles/career.css.
*/

import { showSkillNotes } from '../ui/skillNotes.js';
import { data } from '../data/index.js';
import * as career from '../engine/career.js';
import { eventChoiceStatus } from '../engine/college.js';
import { renderWatch, dockWatch, openWatchEvent } from '../ui/watch.js';
import { youPanel } from '../ui/youPanel.js';
import { icon } from '../ui/icons.js';
import { escapeHtml, formatEffect } from '../ui/format.js';
import { replyText } from '../ui/collegeController.js';
import { run, ladderOf, goFight } from '../ui/careerController.js';
import { places, placeInfo } from '../ui/prepInfo.js';
import { streetMap, pinHtml, popupBody, ladderList, bagChips } from '../ui/prepParts.js';
import { play } from '../ui/sound.js';

const h = escapeHtml;

// "Downtown   Monday · the interview is tomorrow   pick 2 more"
function strip(v) {
  const pick = v.left > 0 ? `pick ${v.left} more` : 'ready when you are';
  return `
    <div class="pm-strip">
      <b>${h(data.prepMap.area)}</b>
      <span>${h(v.day)}</span>
      <span class="pm-strip__pick ${v.left ? '' : 'is-ready'}">${pick}</span>
      ${v.paid ? `<span class="pm-strip__paid" data-tip="${h(`${v.paid}${v.paidWhy ? ` (${v.paidWhy})` : ''}`)}" data-tip-pos="below">${icon('money')} After the win: ${h(v.paid)}${v.paidWhy ? ` (${h(v.paidWhy)})` : ''}</span>` : ''}
    </div>`;
}

function layout(v) {
  const pins = v.spots.map((spot) => pinHtml(spot, {
    open: v.ui.open === spot.id,
    used: v.ui.used[spot.id] ?? 0,
    ready: spot.kind === 'hq' && v.left === 0,
  })).join('');

  // The pop-up sits beside its pin, on the side with more room. The transform
  // keeps it inside the map from top to bottom.
  let popup = '';
  if (v.info) {
    const side = v.info.x > 52 ? `right: ${100 - v.info.x + 4}%` : `left: ${v.info.x + 4}%`;
    popup = `<section class="pp" style="${side}; top: ${v.info.y}%; transform: translateY(-${v.info.y}%)" role="dialog" aria-label="${h(v.info.place)}">${popupBody(v.info, v.ui)}</section>`;
  }
  return `
    <div class="pm">
      <div class="pm-main">
        ${strip(v)}
        <div class="pm-map">${streetMap()}${pins}${popup}</div>
      </div>
      <aside class="pm-rail">
        <section class="panel panel--tight panel--boss pm-rail__ladder">
          <h3 class="panel__title">the ladder</h3>
          ${ladderList(v.ladder)}
        </section>
        <section class="panel panel--tight">
          <h3 class="panel__title">in your bag</h3>
          ${bagChips(v.items)}
        </section>
        ${youPanel(v.s, { note: 'Point at the watch for your stats' })}
      </aside>
    </div>`;
}

export const prepScreen = {
  bg: 'city',
  watch: true,

  render(root) {
    const s = run.s;
    const ui = {
      open: null, // the place whose pop-up is open
      confirmGo: false, // asked "go with actions left?" once already
      used: {}, // place id -> times used before this boss
      busy: false, // an event is on its way: the map waits
    };
    let closeEvent = null;
    let eventTimer = null;

    const who = { name: s.character.name, avatar: s.character.avatar, line: `Boss ${s.career.bossIndex + 1} next` };
    const showStats = (opts) => {
      renderWatch(s.stats, who, opts);
      showSkillNotes(s); // a skill earned or lost since last time buzzes the watch
    };

    function draw() {
      const boss = data.bosses.find((b) => b.id === career.currentBoss(s));
      root.innerHTML = layout({
        s,
        ui,
        spots: places(s),
        left: s.career.prepActionsLeft,
        day: data.prepMap.days[boss.id] ?? '',
        paid: run.paid ? formatEffect(Object.fromEntries(Object.entries(run.paid).filter(([, n]) => n))) : '',
        paidWhy: run.why,
        ladder: ladderOf(s),
        items: s.career.items.map((id) => data.items.find((it) => it.id === id)),
        info: ui.open ? placeInfo(s, ui.open) : null,
      });
      dockWatch(root.querySelector('[data-watch-slot]'));
      root.querySelector('.pp [data-autofocus]')?.focus();
    }

    // The event before bosses 2 to 5, on the watch (same as in college).
    function openEvent() {
      eventTimer = null;
      const ev = career.drawCareerEvent(s);
      if (!ev) {
        ui.busy = false;
        return;
      }
      const replies = ev.choices.map((c, i) => {
        const st = eventChoiceStatus(s, ev, i);
        return { label: c.label, ok: st.ok, why: st.why, effectText: replyText(st), ignoredText: formatEffect(st.ignored), ignoredBy: st.ignoredBy?.name };
      });
      closeEvent = openWatchEvent({
        event: ev,
        replies,
        closeLabel: 'Back to the map',
        choose(i) {
          const out = career.chooseCareerEvent(s, ev, i);
          showStats();
          return {
            die: out.die,
            success: out.success,
            effectText: formatEffect(Object.fromEntries(Object.entries(out.effect).filter(([, n]) => n))),
            ignoredText: formatEffect(out.ignored),
            fact: out.fact,
          };
        },
        onClose() {
          closeEvent = null;
          ui.busy = false;
          draw(); // the pop-ups' numbers may have changed
        },
      });
    }

    function onClick(e) {
      const t = e.target;
      if (ui.busy) return;

      const act = t.closest('[data-do]');
      if (act && !act.disabled) {
        const out = career.doPrepAction(s, act.dataset.do);
        ui.used[out.act.id] = (ui.used[out.act.id] ?? 0) + 1;
        ui.open = null;
        draw();
        return showStats(); // the watch opens to show what changed
      }
      const useSkill = t.closest('[data-skill-do]');
      if (useSkill && !useSkill.disabled) {
        if (useSkill.dataset.skillDo === 'borrowMoney') career.borrow(s);
        else career.doSideHustle(s);
        draw();
        return showStats();
      }
      const buy = t.closest('[data-buy]');
      if (buy && !buy.disabled) {
        career.buyItem(s, buy.dataset.buy);
        draw();
        return showStats();
      }
      if (t.closest('[data-go]')) {
        if (s.career.prepActionsLeft > 0 && !ui.confirmGo) {
          ui.confirmGo = true;
          return draw();
        }
        return goFight();
      }
      if (t.closest('[data-close]')) {
        ui.open = null;
        ui.confirmGo = false;
        return draw();
      }
      const place = t.closest('[data-place]');
      if (place) {
        ui.open = ui.open === place.dataset.place ? null : place.dataset.place;
        ui.confirmGo = false;
        return draw();
      }
      // A click on the bare map closes the pop-up.
      if (ui.open && !t.closest('.pp')) {
        play('close');
        ui.open = null;
        draw();
      }
    }

    function onKey(e) {
      if (e.key === 'Escape' && ui.open) {
        play('close');
        ui.open = null;
        draw();
      }
    }

    root.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);

    // After a win, show the watch as it was before the paycheck, then let it
    // open with the changes marked ("+3").
    if (run.paid) {
      const before = { ...s.stats };
      for (const [key, n] of Object.entries(run.paid)) before[key] -= n;
      renderWatch(before, who, { quiet: true });
    }
    draw();
    showStats();

    if (career.eventDue(s) && s.career.eventSeenFor !== s.career.bossIndex) {
      s.career.eventSeenFor = s.career.bossIndex;
      ui.busy = true;
      eventTimer = setTimeout(openEvent, run.paid ? 1600 : 700);
    }

    return () => {
      clearTimeout(eventTimer);
      closeEvent?.();
      root.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  },
};
