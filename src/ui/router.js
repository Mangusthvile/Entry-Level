/*
  Screen router: shows one screen at a time.

  A screen is an object:
    {
      bg: 'title',          // which background to show (see base.css)
      watch: true,          // show the stat watch (bottom-left corner) on this screen?
      render(root, params)  // draw into root; may return a cleanup function
    }

  Use:
    registerScreen('title', titleScreen);
    showScreen('title');
*/

import { setWatchVisible, resetWatchLook } from './watch.js';
import { play } from './sound.js';

const screens = {};
let cleanup = null;
let current = null;

const root = () => document.getElementById('screen');

export function registerScreen(name, screen) {
  screens[name] = screen;
}

export function currentScreen() {
  return current;
}

export function showScreen(name, params = {}) {
  const screen = screens[name];
  if (!screen) {
    throw new Error(`No screen named "${name}". Did you registerScreen it in main.js?`);
  }

  const el = root();
  const swap = () => {
    if (typeof cleanup === 'function') cleanup();
    cleanup = null;

    current = name;
    document.body.dataset.screen = name;
    document.body.dataset.bg = screen.bg ?? 'title';
    setWatchVisible(Boolean(screen.watch));
    resetWatchLook(); // corner + picture, unless this screen asks for something else

    el.innerHTML = '';
    cleanup = screen.render(el, params) ?? null;
    el.classList.remove('is-leaving');
    window.scrollTo(0, 0);

    // Put keyboard focus on the first button so Enter/Space work right away.
    el.querySelector('[data-autofocus]')?.focus();
    // Version 1.11: anything floating beside the watch (a tutorial note) can follow it.
    window.dispatchEvent(new CustomEvent('screenchange', { detail: name }));
  };

  // Short fade out, then swap. The first screen appears with no fade.
  if (current === null) {
    swap();
  } else {
    play('swipe');
    el.classList.add('is-leaving');
    setTimeout(swap, 120);
  }
}
