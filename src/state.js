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
import { syncSkills } from './engine/skills.js';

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

  const s = {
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

    // Skills and hidden conditions (Version 1.2, engine/skills.js).
    skills: [], // ids of the skills you have, in the order you got them
    skillsLost: {}, // skills you lost, with what you had then (so they can come back)
    hidden: [], // hidden conditions: [{ id, stacks }]. Never listed on screen.
    notes: [], // news for the watch: [{ kind: 'gained' | 'regained' | 'lost', id }]
    unread: [], // skills earned but not opened in the watch's Skills app yet (the green number)
    unreadItems: [], // new things in the watch's Inventory not looked at yet: an item id, or 'project:<type>:<quality>'
    roundUses: {}, // conditional skills already used this Round
    debt: 0, // money owed to a friend (the Borrow Money skill)

    // Money help from family (data/creator.js familyHelp): how many times it has
    // been used, and whether the run ended because money ran out (engine/resources.js).
    familyHelpUsed: 0,
    brokeOut: false,

    // The score ledger (engine/score.js): one line per thing that will earn or
    // cost points. Version 1.8 gives the lines their points.
    score: [],

    college: {
      year: 1,
      timeLeft: data.college.timePerYear,
      usedThisYear: [], // activity ids taken this year (each once per year)
      startedYear: 0, // the year startYear last set up (engine/college.js)
      classes: [], // every class taken: { id, grade, year, passed }. The GPA is their average.
      probation: false, // GPA under 2.0 when the last year ended
      billPaid: false, // this year's bills are paid
      activityEvents: 0, // events inside activities so far this year
      borrowedYear: 0, // the year you last borrowed from a friend
      failed: null, // 'gpa' or 'money' if college ended the run
      log: [], // everything that happened, for the graduation summary (engine/college.js)
    },

    // Finished projects: [{ type, quality, year, points, users }]. They show in the
    // watch's Inventory, stacked by type and quality (data/college.js PROJECTS).
    projects: [],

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
  syncSkills(s); // the skills everyone starts with (Programming), and the 1%'s Financial Freedom
  return s;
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

// The green number on the watch: skills not opened yet, plus kinds of item you
// carry but haven't looked at yet (an item used up before you looked doesn't count).
export function unreadCount(s = state) {
  return (s.unread?.length ?? 0) + unreadItemsCarried(s).length;
}

// New things that are still in your Inventory: items in your bag, and projects.
export function unreadItemsCarried(s = state) {
  const have = new Set([...s.career.items, ...(s.projects ?? []).map((p) => `project:${p.type}:${p.quality}`)]);
  return (s.unreadItems ?? []).filter((id) => have.has(id));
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
