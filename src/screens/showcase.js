/*
  The Showcase (Version 1.7): every screen choice that is waiting for the
  user's pick, live, from the title screen. A choice leaves this list once it
  is picked (its versions are removed from the game).

  Each choice in CHOICES has a title, what it decides, its numbered versions,
  and `open(n, what)`: shows version n for real, with the switch above it to
  compare. The Showcase lends the run's state some sample skills and items while
  it is open, and resets it when you leave.

  Styles: src/styles/showcase.css.
*/

import { data, byId } from '../data/index.js';
import { state, resetState } from '../state.js';
import { showScreen } from '../ui/router.js';
import { escapeHtml } from '../ui/format.js';
import { renderWatch, openWatchEvent } from '../ui/watch.js';
import { setSideStyle, SIDE_LAYOUTS } from '../ui/watchSide.js';
import { openApps } from '../ui/watchApps.js';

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
    id: 'messages',
    version: '1.7',
    title: 'Messages beside the watch',
    about: 'A conversation opens in a panel beside the watch: who it is from and the event on top, what they say as text messages, then your reply and what happened. The watch keeps only your choices. A skill or an item you pick in the Skills or Inventory app opens beside it too.',
    versions: SIDE_LAYOUTS,
    tries: [['event', 'Event'], ['skills', 'Skills app'], ['inventory', 'Inventory app']],
    open(n, what) {
      setSideStyle(n);
      renderWatch(state.stats, { name: state.character.name, avatar: state.character.avatar }, { quiet: true });
      if (what === 'skills') return openApps({ app: 'skills', skill: 'networking' });
      if (what === 'inventory') return openApps({ app: 'inventory' });
      return openWatchEvent({
        event: SAMPLE.event,
        replies: SAMPLE.replies,
        closeLabel: 'Back to the Showcase',
        choose: (i) => ({ die: null, effectText: SAMPLE.replies[i].effectText, fact: 'mearianDemonstrated' }),
        onClose() {},
      });
    },
  },
];

// Sample things for the Skills and Inventory apps (only while the Showcase is open).
function lendSamples() {
  for (const id of ['networking', 'teamwork', 'portfolio']) if (!state.skills.includes(id)) state.skills.push(id);
  state.career.items = ['coffee', 'coffee', 'mechanicalKeyboard', 'backupDrive', 'rubberDuck'];
}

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
                  <div class="sc-v"><b>${n}</b><span>${h(name)}</span>
                    ${c.tries.map(([what, label]) => `<button class="btn btn--sm" data-choice="${c.id}" data-n="${n}" data-what="${what}">${h(label)}</button>`).join('')}
                  </div>`).join('')}
              </div>
            </section>`).join('') : '<p class="faint">Nothing waiting. Every choice has been picked.</p>'}
        </div>
      </div>`;

    const onClick = (e) => {
      if (e.target.closest('[data-back]')) return showScreen('title');
      const b = e.target.closest('[data-choice]');
      if (!b) return;
      close?.();
      close = CHOICES.find((c) => c.id === b.dataset.choice).open(Number(b.dataset.n), b.dataset.what);
    };
    lendSamples();
    root.addEventListener('click', onClick);
    return () => {
      close?.();
      root.removeEventListener('click', onClick);
      resetState(); // the samples were only for the Showcase
    };
  },
};
