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
import { setConvoStyle, CONVO_LAYOUTS } from '../ui/watchSide.js';
import { openApps } from '../ui/watchApps.js';

const h = escapeHtml;
const skill = (id) => byId(data.skills, id);

// A made-up conversation in three steps (the real ones are in data/events.js `next`).
const SAMPLE = {
  event: { name: 'The Screening Call', sender: 'A recruiter', type: 'opportunity', lead: 'Your phone rings. "Hi! Do you have fifteen minutes? I have a role that might be a fit."' },
  steps: [
    [{ label: 'Take the call', ok: true, why: '', effectText: '' }, { label: 'Ask them to email instead', ok: true, why: '', effectText: '' }],
    [{ label: 'Walk them through your best project', ok: true, why: '', effectText: 'Charisma +1' }, { label: 'Talk about your degree', ok: true, why: '', effectText: '' }],
    [
      { label: 'Ask what the range is first', ok: true, why: '', effectText: 'Charisma +2', unlockedBy: { name: skill('negotiation').name, icon: skill('negotiation').icon } },
      { label: 'Name a fair number', ok: true, why: '', effectText: 'Charisma +1' },
      { label: '"Whatever is standard."', ok: true, why: '', effectText: '' },
    ],
  ],
  leads: ['', '"Great. Tell me about a project you are proud of."', '"Love it. Last question: what are you hoping to earn?"'],
};

function sampleConversation() {
  let step = 0;
  let charisma = 0; // the sample's changes, added up
  return openWatchEvent({
    event: SAMPLE.event,
    replies: SAMPLE.steps[0],
    conversation: true,
    closeLabel: 'Back to the Showcase',
    choose(i) {
      const r = SAMPLE.steps[step][i];
      charisma += Number(r.effectText.match(/Charisma \+(\d)/)?.[1] ?? 0);
      // The first reply of steps 1 and 2 leads on; anything else ends it.
      if (i === 0 && step < 2) {
        step += 1;
        return { next: { lead: SAMPLE.leads[step], replies: SAMPLE.steps[step] } };
      }
      return { die: null, effectText: charisma ? `Charisma +${charisma}` : '', fact: 'mearianDemonstrated' };
    },
    onClose() {},
  });
}

const CHOICES = [
  {
    id: 'conversations',
    version: '1.7',
    title: 'Conversations beside the watch',
    about: 'Rare events that go on over several choices. The messages open as cards beside the watch; your replies stay on the watch; at the end the watch shows what happened and the fact. (Take the call, then talk about your best project, to see all three steps.)',
    versions: CONVO_LAYOUTS,
    tries: [['conversation', 'Conversation']],
    open(n) {
      setConvoStyle(n);
      renderWatch(state.stats, { name: state.character.name, avatar: state.character.avatar }, { quiet: true });
      return sampleConversation();
    },
  },
];

// Decided already (not a choice): shown here so they are easy to look at.
const DECIDED = [
  ['skills', 'Skills app'],
  ['inventory', 'Inventory app'],
  ['dictionary', 'Rulebook app'],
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
          <section class="panel sc-card sc-card--decided">
            <header><small>Decided in Version 1.7</small><h2>Panels for the watch's apps</h2></header>
            <p>Skills and Inventory: the watch in the middle, the skill or item on a card beside it. The Rulebook: its index on the watch, one page of the book beside it.</p>
            <div class="sc-v">${DECIDED.map(([app, label]) => `<button class="btn btn--sm" data-app-try="${app}">${label}</button>`).join('')}</div>
          </section>
        </div>
      </div>`;

    const onClick = (e) => {
      if (e.target.closest('[data-back]')) return showScreen('title');
      const appTry = e.target.closest('[data-app-try]');
      if (appTry) return openApps({ app: appTry.dataset.appTry, skill: appTry.dataset.appTry === 'skills' ? 'networking' : null });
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
