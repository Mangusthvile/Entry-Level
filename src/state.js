/*
  Game state: ONE object that holds everything about the current run.

  It lives only in memory. Refreshing the page wipes it. Nothing is saved
  between sessions.

  No browser code here either, so the Stage 4 simulator can build states in Node.

  Use:
    import { state, newRun, resetState } from './state.js';
    newRun({ name: 'Sam', interest: 'games', finance: 'middleClass',
             personality: { EI: 'I', SN: 'N', TF: 'T', JP: 'J' },
             avatar: { ... } });   // the portrait (data/avatars.js); left out = the starter one
    state.stats.knowledge += 1;
*/

import { data, byId } from './data/index.js';
import { STARTER_AVATAR } from './data/avatars.js';

// Used for any choice the player hasn't made yet (Stage 2 adds the real creator).
export const DEFAULT_CHOICES = {
  name: 'Player',
  interest: 'games',
  finance: 'middleClass',
  personality: { EI: 'I', SN: 'N', TF: 'T', JP: 'J' },
};

// Build a fresh run from creator choices. Returns a new object; doesn't touch `state`.
export function createState(choices = {}) {
  const c = {
    ...DEFAULT_CHOICES,
    ...choices,
    personality: { ...DEFAULT_CHOICES.personality, ...choices.personality },
  };
  const interest = byId(data.interests, c.interest);
  const finance = byId(data.financeTiers, c.finance);

  const stats = {
    ...data.startingStats,
    money: finance.startMoney,
  };
  // Hidden counters (data/stats.js COUNTERS), most starting at 0.
  const counters = Object.fromEntries(data.counters.map((k) => [k.key, data.startingCounters[k.key] ?? 0]));
  // Interest bonus: Games gives Creativity +1, Software gives Knowledge +1.
  for (const [key, amount] of Object.entries(interest.startBonus)) {
    if (key in counters) counters[key] += amount;
    else stats[key] += amount;
  }
  stats.energy = stats.maxEnergy;

  return {
    // Where the player is: 'creator', 'college', 'graduation', 'career', 'ending'.
    phase: 'creator',

    character: {
      name: c.name,
      interest: interest.id,
      finance: finance.id,
      personality: c.personality,
      // The portrait from the avatar picker (a copy, so later edits can't change this run).
      avatar: JSON.parse(JSON.stringify(c.avatar ?? STARTER_AVATAR)),
    },

    stats,

    counters,

    // Money help from family (data/creator.js familyHelp): how many times it has
    // been used, and whether the run ended because money ran out (engine/resources.js).
    familyHelpUsed: 0,
    brokeOut: false,

    // The score ledger (engine/score.js): one line per thing that will earn or
    // cost points. Version 1.8 gives the lines their points.
    score: [],

    college: {
      year: 1,
      timeLeft: finance.freeTime,
      usedThisYear: [], // activity ids taken this year (each once per year)
      rolls: [], // dice results, for showing on screen: { year, activity, die }
      startedYear: 0, // the year whose job pay and yearly money were last paid (engine/college.js)
      eventDone: false, // has this year's event been answered?
      log: [], // everything that happened, for the graduation summary (engine/college.js)
    },

    career: {
      ladder: [...data.sharedLadder, interest.finalBoss], // boss ids, in order
      bossIndex: 0, // 0 = boss 1
      prepActionsLeft: data.prep.actionsPerBoss,
      stars: [], // stars per boss won, e.g. [3, 2]
      items: [], // consumable ids carried (max data.shop.maxCarried)
      results: [], // one fight summary per fight (engine/battle.js summary())
      lostTo: null, // boss id that ended the run, if any
      eventSeenFor: -1, // bossIndex whose pre-fight event has been shown (the prep screen sets it)
    },

    eventsSeen: [], // event ids already drawn, so they don't repeat
  };
}

// The live state. Other code imports this object and reads or changes it.
export const state = createState();

// Start a new run: replace everything in `state` with a fresh run.
// (We change the same object instead of making a new one, so every file
// that imported `state` keeps seeing the current run.)
export function newRun(choices = {}) {
  const fresh = createState(choices);
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, fresh);
  return state;
}

// Back to a default run, as if the page had just loaded.
export function resetState() {
  return newRun();
}

// "INTJ" from { EI: 'I', SN: 'N', TF: 'T', JP: 'J' }.
export function personalityCode(s = state) {
  const p = s.character.personality;
  return `${p.EI}${p.SN}${p.TF}${p.JP}`;
}

// The personality type entry (title, bonuses) for a run, from data/creator.js.
export function personalityType(s = state) {
  return data.personalityTypes.find((t) => t.code === personalityCode(s));
}

// { EI: 'I', SN: 'S', TF: 'T', JP: 'J' } from 'ISTJ', for newRun().
export function lettersFromCode(code) {
  return Object.fromEntries(data.personalityAxes.map((axis, i) => [axis.id, code[i]]));
}
