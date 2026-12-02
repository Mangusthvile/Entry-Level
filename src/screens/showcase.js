/*
  The Showcase (Version 1.7): every screen choice that is waiting for the
  user's pick, live, from the title screen. A choice leaves this list once it
  is picked (its versions are removed from the game).

  Each choice in CHOICES has a title, what it decides, its numbered versions,
  and `open(n)`: shows version n for real (here: a sample event on the watch,
  with the "Replies 1 2 3" switch above it to compare).

  Styles: src/styles/showcase.css.
*/

import { data, byId } from '../data/index.js';
import { state } from '../state.js';
import { showScreen } from '../ui/router.js';
import { escapeHtml } from '../ui/format.js';
import { icon } from '../ui/icons.js';
import { renderWatch, openWatchEvent, setReplyLayout, REPLY_LAYOUTS } from '../ui/watch.js';

const h = escapeHtml;
const skill = (id) => byId(data.skills, id);

// A made-up event with one plain reply, one a skill unlocked, one a hidden
// condition closes, and one more plain one: everything the versions differ on.
const SAMPLE = {
  event: {
    name: 'Recruiter Message',
    sender: 'A recruiter',
    lead: 'Your inbox has nine messages about a "rockstar ninja" role. One of them looks real.',
  },
  replies: [
    { label: 'Reply politely', ok: true, why: '', effectText: 'Charisma +1' },
    { label: 'Ask for an informational call', ok: true, why: '', effectText: 'Charisma +1, Knowledge +1', unlockedBy: { name: skill('networking').name, icon: skill('networking').icon } },
    { label: 'Walk them through your projects', ok: false, why: "You couldn't explain a line of it.", effectText: '', blocked: true },
    { label: 'Ignore it', ok: true, why: '', effectText: 'Energy +5' },
  ],
};

const CHOICES = [
  {
    id: 'replies',
    version: '1.7',
    title: 'Event replies on the watch',
    about: 'How a reply that one of your skills unlocked, and a reply that a hidden condition closes, look on the watch. The closed one gives its reason in its own words and never names the condition.',
    versions: REPLY_LAYOUTS,
    open(n) {
      setReplyLayout(n);
      renderWatch(state.stats, { name: state.character.name, avatar: state.character.avatar }, { quiet: true });
      return openWatchEvent({
        event: SAMPLE.event,
        replies: SAMPLE.replies,
        closeLabel: 'Back to the Showcase',
        choose: () => ({ die: null, effectText: '', fact: null }),
        onClose() {},
      });
    },
  },
];

export const showcaseScreen = {
  bg: 'title',
  watch: true,

  render(root) {
    let close = null;
    root.innerHTML = `
      <div class="sc">
        <div class="sc-top">
          <button class="btn btn--ghost btn--sm" data-back data-sound="back" data-autofocus>← Title</button>
          <h1>Showcase</h1>
          <span class="faint">Screen choices waiting for your pick. Open a version, compare with the switch at the top, then tell Claude the number.</span>
        </div>
        <div class="sc-list">
          ${CHOICES.length ? CHOICES.map((c) => `
            <section class="panel sc-card">
              <header><small>Version ${h(c.version)}</small><h2>${h(c.title)}</h2></header>
              <p>${h(c.about)}</p>
              <div class="sc-versions">
                ${Object.entries(c.versions).map(([n, name]) => `
                  <button class="btn sc-v" data-choice="${c.id}" data-n="${n}"><b>${n}</b> ${h(name)} ${icon('arrow-right')}</button>`).join('')}
              </div>
            </section>`).join('') : '<p class="faint">Nothing waiting. Every choice has been picked.</p>'}
        </div>
      </div>`;

    const onClick = (e) => {
      if (e.target.closest('[data-back]')) return showScreen('title');
      const b = e.target.closest('[data-choice]');
      if (!b) return;
      close?.();
      close = CHOICES.find((c) => c.id === b.dataset.choice).open(Number(b.dataset.n));
    };
    root.addEventListener('click', onClick);
    return () => {
      close?.();
      root.removeEventListener('click', onClick);
    };
  },
};
