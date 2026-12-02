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
import { state, resetState, createState } from '../state.js';
import { showScreen } from '../ui/router.js';
import { escapeHtml } from '../ui/format.js';
import { renderWatch, openWatchEvent } from '../ui/watch.js';
import { openApps } from '../ui/watchApps.js';
import { autoYear, CAREFUL_PLAN } from '../engine/collegeAuto.js';
import * as career from '../engine/career.js';
import * as battle from '../engine/battle.js';
import { whyFor } from '../engine/why.js';
import { finalScore } from '../engine/score.js';
import { randomLook } from '../ui/portrait.js';

const h = escapeHtml;
const skill = (id) => byId(data.skills, id);

// A made-up conversation in three steps (the real ones are in data/events.js `next`).
// `effectText` here is what a reply gives; the watch only learns it after you choose.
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

// The replies as the watch shows them: labels, nothing about what they give.
const hidden = (list) => list.map((r) => ({ ...r, effectText: '' }));

function sampleConversation() {
  let step = 0;
  let charisma = 0; // the sample's changes, added up
  return openWatchEvent({
    event: SAMPLE.event,
    replies: hidden(SAMPLE.steps[0]),
    conversation: true,
    closeLabel: 'Back to the Showcase',
    choose(i) {
      const r = SAMPLE.steps[step][i];
      charisma += Number(r.effectText.match(/Charisma \+(\d)/)?.[1] ?? 0);
      // The first reply of steps 1 and 2 leads on; anything else ends it.
      if (i === 0 && step < 2) {
        step += 1;
        return { next: { lead: SAMPLE.leads[step], replies: hidden(SAMPLE.steps[step]) } };
      }
      return { die: null, effectText: charisma ? `Charisma +${charisma}` : '', fact: 'JOB04' };
    },
    onClose() {},
  });
}

// ---------------------------------------------------------------- Version 1.8 samples

// A made-up finished run for the Score Report: real college (the careful plan,
// real dice) and real fights, with strong stats so it gets far. Not saved.
function sampleRun(won) {
  const who = won
    ? { name: 'Sam', interest: 'games', finance: 'poor', type: 'ENFP' }
    : { name: 'Riley', interest: 'software', finance: 'middleClass', type: 'ISTJ' };
  let s;
  let whys;
  // Played again until it ends the way the sample wants (a win, or a loss at boss 3).
  for (let tries = 0; tries < 20; tries++) {
    s = createState({ ...who, avatar: randomLook() });
    s.phase = 'college';
    while (s.phase === 'college' && !s.college.failed) autoYear(s, CAREFUL_PLAN[s.college.year - 1]);
    if (s.college.failed) continue;
    career.startCareer(s);
    if (won) Object.assign(s.stats, { knowledge: 30, charisma: 12, experience: 12, discipline: 10, creativity: 10, maxEnergy: 150, energy: 150 });
    whys = [];
    while (s.phase === 'career') {
      if (!won && s.career.bossIndex === 2) s.stats.energy = 3; // the sample loses at boss 3
      const fight = battle.createFight(s, career.currentBoss(s));
      battle.runToEnd(fight);
      whys.push(whyFor(s, fight));
      career.finishFight(s, fight);
    }
    if (won ? career.finalEnding(s) : s.career.lostTo === s.career.ladder[2]) break;
  }
  const final = finalScore(s);
  return { s, whys, saved: { rank: won ? 1 : 4, newHigh: won, best: won ? Math.round(final * 0.82) : null } };
}

// Ten made-up runs for the High Scores samples.
function sampleTable() {
  const rows = [
    ['Sam', 'ENFP', 'poor', 'games', 'won', 'best', [3, 3, 2, 3, 3], 912400],
    ['Alex', 'INTJ', 'workingClass', 'software', 'won', 'best', [3, 2, 3, 3, 2], 741250],
    ['Jordan', 'ESFJ', 'middleClass', 'games', 'won', 'neutral', [2, 3, 2, 2, 3], 588300],
    ['Casey', 'ISTP', 'middleClass', 'software', 'won', 'neutral', [2, 2, 1, 2, 2], 497100],
    ['Morgan', 'ENTJ', 'upperClass', 'software', 'won', 'neutral', [3, 2, 2, 1, 2], 452900],
    ['Taylor', 'INFP', 'onePercent', 'games', 'won', 'bad', [2, 1, 2, 2, 1], 371600],
    ['Riley', 'ISTJ', 'middleClass', 'software', 'lost', null, [2, 2], 236800],
    ['Jamie', 'ESTP', 'workingClass', 'games', 'lost', null, [1], 198450],
    ['Quinn', 'INTP', 'poor', 'software', 'college', null, [], 61500],
    ['Avery', 'ENFJ', 'upperClass', 'games', 'lost', null, [], 54200],
  ];
  return rows.map(([name, type, finance, interest, kind, id, stars, score], i) => {
    const e = id ? byId(data.finalEndings, id) : null;
    const ending = kind === 'won' ? { kind, id, title: e.title, short: e.title }
      : kind === 'college' ? { kind, title: 'Academic Dismissal', short: 'Did not finish college' }
      : { kind, title: 'Lost', short: `Lost at boss ${stars.length + 1}` };
    return { id: `s${i}`, date: new Date(Date.now() - i * 86400000).toISOString(), name, type, finance, interest, avatar: randomLook(), ending, stars, score };
  });
}

// Version 1.9: sample skills for the Skills app ("List", picked in 1.9). "Many"
// is a strong run (28, every group); "few" an early one. The last three are new (unread).
const SAMPLE_SKILLS = {
  many: [
    'programming', 'quickLearner', 'emotionalIntelligence', 'financialAid', 'effectiveStudying', 'fundamentals', 'teamwork',
    'portfolio', 'webDevelopment', 'userFeedback', 'aiLiteracy', 'debugging', 'sideHustle', 'productivity', 'versionControl',
    'healthyRoutine', 'borrowMoney', 'closeFriendship', 'realExperience', 'industryKnowledge', 'publicSpeaking', 'professionalReferral',
    'prioritization', 'technicalWriting', 'professionalMentor', 'employerRecognition', 'perseverance', 'professionalReputation',
  ],
  few: ['programming', 'curiosity', 'creativeProblemSolving', 'portfolio', 'teamwork', 'healthyRoutine'],
};
function lendSkills(what) {
  state.skills = [...SAMPLE_SKILLS[what]];
  state.unread = state.skills.slice(-3);
}

// Screen choices waiting for a pick. Nothing is waiting now. A choice looks like:
//   { id, version, title, about, versions: { 1: 'Name' }, tries: [['what', 'Label']], open(n, what) }
// open() shows version n; it returns a close function, or nothing when it opens a screen.
const CHOICES = [];

// Version 1.10 (decided by Claude overnight, change freely): where the facts are.
const DECIDED_110 = [
  ['dictionary', 'Dictionary: Facts'],
  ['sources', 'Credits: Sources'],
  ['conversation', 'A fact on the watch'],
];

// Decided in Version 1.9: the Skills app stays a List (Groups and Grid were removed).
const DECIDED_19 = [
  ['many', 'Skills: 28 skills'],
  ['few', 'Skills: 6 skills'],
];

// Decided in Version 1.8: the Score Report ("Reveal first") and High Scores ("Podium").
// Each opens for real with a made-up run or table.
const DECIDED_18 = [
  ['won', 'Score Report: a win'],
  ['lost', 'Score Report: a loss'],
  ['table', 'High Scores'],
];

// Decided already (not a choice): shown here so they are easy to look at.
const DECIDED = [
  ['conversation', 'Conversation'],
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
          <span class="faint">Screen choices waiting for your pick, and the ones already decided, to look at.</span>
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
            <header><small>Decided in Version 1.7</small><h2>Beside the watch</h2></header>
            <p>A conversation (a rare event with several choices) as a chat beside the watch: take the call, then talk about your best project, to see all three steps. Inventory: the item on a card (Skills works the same way, below). The Rulebook: one page of the book, with its tabs.</p>
            <div class="sc-v">${DECIDED.map(([app, label]) => `<button class="btn btn--sm" data-app-try="${app}">${label}</button>`).join('')}</div>
          </section>
          <section class="panel sc-card sc-card--decided">
            <header><small>Decided in Version 1.8</small><h2>Score Report and High Scores</h2></header>
            <p>The Score Report opens the ending: the Score counts up alone in big digits, a tile for college and each round, then your review ("Your Score" opens it again). High Scores: the top three on a podium, the rest under them. Both open here with made-up runs (the sample win plays the new-high-score moment).</p>
            <div class="sc-v">${DECIDED_18.map(([what, label]) => `<button class="btn btn--sm" data-try18="${what}">${label}</button>`).join('')}</div>
          </section>
          <section class="panel sc-card sc-card--decided">
            <header><small>Decided in Version 1.9</small><h2>Skills app</h2></header>
            <p>With 84 skills, a strong run holds 20 to 30. The Skills app stays one list, newest first, that scrolls (picked over Groups and Grid). The skill you pick opens on the card beside the watch.</p>
            <div class="sc-v">${DECIDED_19.map(([what, label]) => `<button class="btn btn--sm" data-try19="${what}">${label}</button>`).join('')}</div>
          </section>
          <section class="panel sc-card sc-card--decided">
            <header><small>Version 1.10</small><h2>Facts and sources</h2></header>
            <p>Built overnight without a pick. The Dictionary's new Facts bookmark holds all 47 with full sources; Credits has a Sources page. On the watch a fact is labelled by its kind (Statistic, Direct quote...). After a college activity, and on a skill's card, point at the small fact button to read it.</p>
            <div class="sc-v">${DECIDED_110.map(([what, label]) => `<button class="btn btn--sm" data-try110="${what}">${label}</button>`).join('')}</div>
          </section>
        </div>
      </div>`;

    const onClick = (e) => {
      if (e.target.closest('[data-back]')) return showScreen('title');
      const appTry = e.target.closest('[data-app-try]');
      if (appTry?.dataset.appTry === 'conversation') {
        close?.();
        renderWatch(state.stats, { name: state.character.name, avatar: state.character.avatar }, { quiet: true });
        close = sampleConversation();
        return;
      }
      if (appTry) return openApps({ app: appTry.dataset.appTry, skill: appTry.dataset.appTry === 'skills' ? 'networking' : null });
      const t110 = e.target.closest('[data-try110]')?.dataset.try110;
      if (t110 === 'dictionary') return showScreen('dictionary', { back: 'showcase', section: 'facts' });
      if (t110 === 'sources') return showScreen('credits', { back: 'showcase', page: 'sources' });
      if (t110 === 'conversation') {
        close?.();
        renderWatch(state.stats, { name: state.character.name, avatar: state.character.avatar }, { quiet: true });
        close = sampleConversation();
        return;
      }
      const t19 = e.target.closest('[data-try19]')?.dataset.try19;
      if (t19) {
        lendSkills(t19);
        return openApps({ app: 'skills' });
      }
      const t18 = e.target.closest('[data-try18]')?.dataset.try18;
      if (t18 === 'table') return showScreen('highScores', { back: 'showcase', sample: sampleTable() });
      if (t18) return showScreen('ending', { sample: sampleRun(t18 === 'won') });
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
