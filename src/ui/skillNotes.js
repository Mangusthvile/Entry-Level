/*
  "New skill" notes (Version 1.2). When you earn, lose or get back a skill, the
  watch buzzes and a small note appears beside it:

      [icon]  New skill
              Portfolio
              Click your watch to read it

  The rules only write the news down (state.notes, src/engine/skills.js). A
  screen calls showSkillNotes(state) whenever it redraws the watch, and this
  shows them one after another. Clicking a note opens the Skills app at that
  skill. Opening the watch any other way makes the notes go away (dismissNotes).

  Styles: .wnote in src/styles/apps.css.
*/

import { takeNotes, skillById } from '../engine/skills.js';
import { watchBox, watchShowing, buzzWatch } from './watch.js';
import { icon } from './icons.js';
import { play } from './sound.js';
import { tip } from './tutorial.js';

const SHOW_MS = 3200;
const TITLES = { gained: 'New skill', regained: 'Skill regained', lost: 'Skill lost' };

const queue = [];
let showing = false;
let onOpen = null; // set by watchApps.js: open the Skills app at a skill
let current = null; // the note on screen now: { el, timer }

export function setNoteClick(fn) {
  onOpen = fn;
}

// The watch was opened: the note on screen has done its job, and so have any waiting.
export function dismissNotes() {
  queue.length = 0;
  if (!current) return;
  clearTimeout(current.timer);
  current.el.remove();
  current = null;
  showing = false;
}

export function showSkillNotes(s) {
  // Earned by doing something (not the skills a run starts with): the tutorial's skill note follows it.
  const earned = s.college.log.length > 0 || s.phase !== 'college';
  queue.push(...takeNotes(s).map((n) => ({ ...n, earned })));
  if (showing || !queue.length) return;
  showing = true;
  // Wait a moment: on a new screen the watch is still sliding into its slot.
  setTimeout(next, 420);
}

function next() {
  const note = queue.shift();
  if (!note || !watchShowing()) {
    queue.length = 0;
    showing = false;
    return;
  }
  showing = true;
  const skill = skillById(note.id);
  const el = document.createElement('button');
  el.className = `wnote wnote--${note.kind}`;
  el.dataset.sound = 'none';
  el.innerHTML = `
    <span class="wnote__ico">${icon(skill.icon, 'icon--lg')}</span>
    <span class="wnote__text"><small>${TITLES[note.kind]}</small><b>${skill.name}</b>
      <i>${note.kind === 'lost' ? skill.loss.note : 'Click your watch to read it'}</i></span>`;
  document.body.append(el);

  // Beside the watch: to its right if there is room, otherwise to its left.
  const box = watchBox();
  const w = el.offsetWidth;
  const left = box.right + 14 + w < window.innerWidth ? box.right + 14 : box.left - 14 - w;
  el.style.left = `${Math.max(8, left)}px`;
  el.style.top = `${Math.max(8, Math.min(window.innerHeight - el.offsetHeight - 8, box.top + box.height / 2 - el.offsetHeight / 2))}px`;

  buzzWatch();
  play('open');
  if (note.kind === 'gained' && note.earned) tip('skill'); // Version 1.11: the first skill earned
  requestAnimationFrame(() => el.classList.add('is-in'));

  const mine = { el, timer: null };
  current = mine;
  const finish = () => {
    if (current !== mine) return; // already dismissed
    current = null;
    el.classList.remove('is-in');
    setTimeout(() => {
      el.remove();
      if (!current) next();
    }, 200);
  };
  mine.timer = setTimeout(finish, SHOW_MS);
  el.addEventListener('click', () => {
    if (note.kind === 'lost') {
      clearTimeout(mine.timer);
      return finish();
    }
    onOpen?.(note.id); // opening the watch dismisses the note
  });
}
