/*
  Career phase: prep, shop, and fight rules (PLAN.md section 8).
  Numbers here are starting points. Balancing happens in Stage 7.
*/

export const PREP = {
  actionsPerBoss: 2,
  // Random event before these boss numbers (1 = first boss).
  eventBeforeBosses: [2, 3, 4, 5],
};

// energyRestorePct: restore that % of max Energy.
// place / placeIcon: where it sits on the prep map (PLAN.md section 8). Place names are DRAFT.
export const PREP_ACTIONS = [
  { id: 'practice', name: 'Practice', icon: 'code-xml', place: 'Library', placeIcon: 'library', effect: { skill: 1 } },
  { id: 'polishPortfolio', name: 'Polish Portfolio', icon: 'presentation', place: 'Coworking Space', placeIcon: 'laptop', effect: { portfolio: 1 } },
  { id: 'coffeeChat', name: 'Coffee Chat', icon: 'coffee', place: 'Café', placeIcon: 'coffee', effect: { network: 1 } },
  { id: 'rest', name: 'Rest', icon: 'bed', place: 'Your Apartment', placeIcon: 'house', effect: { energyRestorePct: 40 } },
];

// Consumables. The shop is open during prep and does not use an action.
// These are the only things the player can activate during a fight.
export const SHOP = {
  maxCarried: 3,
  place: 'Corner Store', // DRAFT name on the prep map
  placeIcon: 'store',
};

export const ITEMS = [
  {
    id: 'coffee',
    name: 'Coffee',
    icon: 'coffee',
    fightIcon: 'coffee',
    cost: 1,
    effect: { chargeSpeedMultiplier: 2, actions: 3 },
    text: 'Your next 3 actions charge twice as fast.',
  },
  {
    id: 'dayOff',
    name: 'Day Off',
    icon: 'calendar-off',
    fightIcon: 'bed',
    cost: 2,
    effect: { energy: 25 },
    text: 'Restore 25 Energy.',
  },
  {
    id: 'rubberDuck',
    name: 'Rubber Duck',
    icon: 'bird',
    fightIcon: 'bird',
    cost: 2,
    effect: { instantDamage: 20 },
    text: 'Deal 20 damage instantly.',
  },
  {
    id: 'mentorCall',
    name: 'Mentor Call',
    icon: 'phone-call',
    fightIcon: 'phone-call',
    cost: 3,
    effect: { blockNextAttack: true },
    text: "Block the boss's next attack.",
  },
];

export const FIGHT = {
  // Seconds between actions at 1x speed.
  playerInterval: 2.0,
  bossInterval: 2.6,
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
    { minEnergyPct: 60, stars: 3 },
    { minEnergyPct: 30, stars: 2 },
    { minEnergyPct: 0, stars: 1 },
  ],

  // Losing ends the run with that boss's defeat ending. No retry.
  onLoss: ['restart', 'restartSameCharacter'],
};
