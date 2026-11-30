/*
  The mute button (Stage 8). One small round button in the top-right corner
  of the window, on every screen, above pop-ups and the watch so it always
  works. The M key does the same thing. (Picked on 2026-11-30 from three
  places: the corner, docked in each screen's header, and a tab on the
  right edge.)

  Styles: src/styles/mute.css.
*/

import { icon } from './icons.js';
import { isMuted, setMuted, onMuteChange } from './sound.js';

let btn = null;

function draw() {
  const m = isMuted();
  btn.innerHTML = icon(m ? 'volume-x' : 'volume-2');
  btn.classList.toggle('is-muted', m);
  btn.setAttribute('aria-pressed', String(m));
  btn.setAttribute('aria-label', m ? 'Sound is off. Turn it on' : 'Sound is on. Mute it');
  btn.dataset.tip = m ? 'Sound is off. Click or press M to turn it on.' : 'Sound is on. Click or press M to mute.';
}

function toggle() {
  setMuted(!isMuted());
}

export function initMute() {
  btn = document.createElement('button');
  btn.className = 'mute';
  btn.id = 'mute';
  btn.type = 'button';
  // Its own sound would be confusing: muting plays nothing, unmuting plays a click.
  btn.dataset.sound = 'none';
  btn.addEventListener('click', toggle);
  document.body.append(btn);
  draw();
  onMuteChange(draw);

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'm' && e.key !== 'M') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, [contenteditable="true"]')) return; // typing a name
    toggle();
  });
}
