/*
  The M key: sound on or off.

  Until Version 1.2 this file also drew a small round speaker button in the
  top-right corner of every screen. It was removed on the user's request once
  the watch got its own Mute app (src/ui/watchApps.js): one place, not two.
  The M key stays, because the title screen and the creator have no watch apps.
  Muting is remembered between visits (src/ui/sound.js).
*/

import { isMuted, setMuted } from './sound.js';

export function initMute() {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'm' && e.key !== 'M') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, [contenteditable="true"]')) return; // typing a name
    setMuted(!isMuted());
  });
}
