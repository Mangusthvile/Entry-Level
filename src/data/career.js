/*
  Career phase: prep, shop, and fight rules (PLAN.md section 8).
  Numbers balanced in Stage 7 with the simulator (DEVLOG.md).
*/

export const PREP = {
  actionsPerBoss: 2,
  // Random event before these boss numbers (1 = first boss).
  eventBeforeBosses: [2, 3, 4, 5],
};

// energyRestorePct: restore that % of max Energy.
// place / placeIcon: where it sits on the prep map (PLAN.md section 8). Place names are DRAFT.
// about: one line in the place's pop-up (Stage 6). DRAFT.
export const PREP_ACTIONS = [
  { id: 'practice', name: 'Practice', icon: 'code-xml', place: 'Library', placeIcon: 'library', effect: { knowledge: 1 },
    about: 'A quiet table and a stack of practice problems.' },
  { id: 'polishPortfolio', name: 'Polish Portfolio', icon: 'presentation', place: 'Coworking Space', placeIcon: 'laptop', effect: { projects: 1 },
    about: 'Good wifi. Time to make your projects look like someone finished them.' },
  { id: 'coffeeChat', name: 'Coffee Chat', icon: 'coffee', place: 'Café', placeIcon: 'coffee', effect: { charisma: 1 },
    about: 'Buy someone a coffee and ask how they got their job.' },
  { id: 'rest', name: 'Rest', icon: 'bed', place: 'Your Apartment', placeIcon: 'house', effect: { energyRestorePct: 40 },
    about: 'Your bed, your games, your phone on silent.' },
];

// The prep map's title strip (Stage 6): the area, and one line per boss saying
// what day it is. ALL DRAFT.
export const PREP_MAP = {
  area: 'Downtown',
  hq: 'HQ', // the pin where the next boss waits
  days: {
    jobHunt: 'Sunday · applications open tomorrow',
    techInterview: 'Monday · the interview is tomorrow',
    legacyCodebase: 'Friday · your first ticket is waiting',
    deadline: 'Wednesday · launch is on Friday',
    pitchMeeting: 'Thursday · the pitch is in the morning',
    productionOutage: 'Saturday · you are on call tonight',
  },
};

// Consumables. The shop is open during prep and does not use an action.
// These are the only things the player can activate during a fight.
export const SHOP = {
  maxCarried: 3,
  place: 'Corner Store', // DRAFT name on the prep map
  placeIcon: 'store',
  about: 'Open late. Sells everything a developer runs on.', // DRAFT
};

// art: the picture the watch's Inventory shows (public/assets/items/<art>.png,
// copied from the Raven Fantasy Icons pack by `npm run items`). Missing = the
// outline icon instead. Rule: real, physical things get a Raven picture;
// symbolic ones, actions included (Day Off, Mentor Call), keep their outline symbol.
export const ITEMS = [
  {
    id: 'coffee',
    name: 'Coffee',
    icon: 'coffee',
    art: 'coffee',
    cost: 1,
    effect: { chargeSpeedMultiplier: 2, actions: 3 },
    text: 'Your next 3 actions charge twice as fast.',
  },
  {
    id: 'dayOff',
    name: 'Day Off',
    icon: 'calendar-off',
    cost: 4,
    effect: { energy: 10 },
    text: 'Restore 10 Energy.',
  },
  {
    id: 'rubberDuck',
    name: 'Rubber Duck',
    icon: 'bird',
    art: 'rubberDuck',
    cost: 2,
    effect: { instantDamage: 40 },
    text: 'Deal 40 damage instantly.',
  },
  {
    id: 'mentorCall',
    name: 'Mentor Call',
    icon: 'phone-call',
    cost: 4,
    effect: { blockNextAttack: true },
    text: "Block the boss's next attack.",
  },
];

export const FIGHT = {
  // Seconds between actions at 1x speed.
  playerInterval: 2.0,
  bossInterval: 4.0, // 2.6 before Stage 7: longer fights need fewer boss hits
  teammateInterval: 3.2,
  speeds: ['1x', '2x', 'skip'],
  targetLengthSeconds: { min: 30, max: 45 },

  // A fight still going after this many seconds (at 1x) ends as "stalled" and
  // counts as a loss. Only weak builds against a healing boss should get here.
  stallSeconds: 180,

  // After a win: restore some Energy and get paid. Energy carries between fights.
  afterWin: { energyRestorePct: 40, money: 3 },

  // Stars from Energy left at the end of a won fight. First match wins.
  stars: [
    { minEnergyPct: 45, stars: 3 },
    { minEnergyPct: 20, stars: 2 },
    { minEnergyPct: 0, stars: 1 },
  ],

  // Losing ends the run with that boss's defeat ending. No retry.
  onLoss: ['restart', 'restartSameCharacter'],
};
