/*
  Character creator choices (PLAN.md section 5).

  How effects are written, here and in every data file:
    { skill: 1, maxEnergy: -3 }   means Skill +1 and Max Energy -3.
  Keys are stat names (stats.js) or hidden counter names.
*/

// Interest = game mode. Decides the final boss and swaps some flavor text.
export const INTERESTS = [
  {
    id: 'games',
    name: 'Games',
    description: 'You want to make video games.',
    startBonus: { portfolio: 1 },
    finalBoss: 'pitchMeeting',
    // DRAFT flavor text: rewrite in your own voice.
    flavor: {
      dreamJob: 'game developer',
      project: 'a small game',
      workplace: 'the studio',
    },
  },
  {
    id: 'software',
    name: 'Software',
    description: 'You want to build apps and the systems behind them.',
    startBonus: { skill: 1 },
    finalBoss: 'productionOutage',
    // DRAFT flavor text: rewrite in your own voice.
    flavor: {
      dreamJob: 'software developer',
      project: 'a small app',
      workplace: 'the office',
    },
  },
];

// Finances = difficulty. Labels stay neutral on screen; "difficulty" is only
// for code and the simulator.
export const FINANCE_TIERS = [
  {
    id: 'familySupport',
    name: 'Family support',
    difficulty: 'easy',
    startMoney: 6,
    moneyPerYear: 2,
    freeTime: 6,
    lockedJob: null,
  },
  {
    id: 'gettingBy',
    name: 'Getting by',
    difficulty: 'normal',
    startMoney: 3,
    moneyPerYear: 1,
    freeTime: 6,
    lockedJob: null,
  },
  {
    id: 'payingOwnWay',
    name: 'Paying your own way',
    difficulty: 'hard',
    startMoney: 1,
    moneyPerYear: 0,
    freeTime: 4,
    // 2 time is locked into a job each year, which gives +3 money.
    lockedJob: { time: 2, money: 3 },
  },
];

/*
  Personality (MBTI): four either/or toggles. Each letter gives one small bonus.

  Bonus kinds:
    rollTwice: [activity ids]       roll two dice, keep the better (college.js)
    damageBonusPct + bosses         more damage in those fights
    teammateDamagePct               Teammate hits harder
    damageTakenPct + bosses         less damage taken in those fights (negative = less)
    ignoreEventDownsides            negative parts of random events do nothing
*/
export const PERSONALITY_AXES = [
  {
    id: 'EI',
    letters: [
      {
        letter: 'E',
        name: 'Extravert',
        description: 'You get energy from being around people.',
        bonusText: 'Roll twice, keep the better, on Club and Reach Out.',
        bonus: { rollTwice: ['club', 'reachOut'] },
      },
      {
        letter: 'I',
        name: 'Introvert',
        description: 'You recharge by spending time alone.',
        bonusText: 'Roll twice, keep the better, on Personal Project.',
        bonus: { rollTwice: ['personalProject'] },
      },
    ],
  },
  {
    id: 'SN',
    letters: [
      {
        letter: 'S',
        name: 'Sensing',
        description: 'You trust facts and step-by-step details.',
        bonusText: 'Roll twice, keep the better, on Classes.',
        bonus: { rollTwice: ['classes'] },
      },
      {
        letter: 'N',
        name: 'Intuition',
        description: 'You like big ideas and what could be.',
        bonusText: 'Roll twice, keep the better, on Hackathon.',
        bonus: { rollTwice: ['hackathon'] },
      },
    ],
  },
  {
    id: 'TF',
    letters: [
      {
        letter: 'T',
        name: 'Thinking',
        description: 'You decide with logic first.',
        bonusText: '+10% damage in technical fights (bosses 2 and 3).',
        bonus: { damageBonusPct: 10, bosses: ['techInterview', 'legacyCodebase'] },
      },
      {
        letter: 'F',
        name: 'Feeling',
        description: 'You decide with people and values first.',
        bonusText: 'Teammate deals +25% damage. Roll twice on Ship It.',
        bonus: { teammateDamagePct: 25, rollTwice: ['shipIt'] },
      },
    ],
  },
  {
    id: 'JP',
    letters: [
      {
        letter: 'J',
        name: 'Judging',
        description: 'You like plans and finishing early.',
        bonusText: 'Takes 25% less damage from The Deadline.',
        bonus: { damageTakenPct: -25, bosses: ['deadline'] },
      },
      {
        letter: 'P',
        name: 'Perceiving',
        description: 'You keep your options open and adapt.',
        bonusText: 'Ignores the negative side of random events.',
        bonus: { ignoreEventDownsides: true },
      },
    ],
  },
];
