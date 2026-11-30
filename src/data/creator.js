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

// Finances = difficulty, from the hardest start to the easiest.
// The screen never says "easy" or "hard"; "difficulty" is only for code and
// the simulator. Numbers are starting points: balance in Stage 7.
// lockedJob: time locked into a job every year, and the money it pays.
export const FINANCE_TIERS = [
  {
    id: 'poor',
    name: 'Poor',
    difficulty: 'hardest',
    // DRAFT description: rewrite in your own voice.
    description: 'Every dollar is already spoken for.',
    startMoney: 0,
    moneyPerYear: 0,
    freeTime: 4,
    lockedJob: { time: 2, money: 3 },
  },
  {
    id: 'workingClass',
    name: 'Working Class',
    difficulty: 'hard',
    // DRAFT
    description: 'You work to cover what aid does not.',
    startMoney: 1,
    moneyPerYear: 0,
    freeTime: 5,
    lockedJob: { time: 1, money: 2 },
  },
  {
    id: 'middleClass',
    name: 'Middle Class',
    difficulty: 'normal',
    // DRAFT
    description: 'Family helps a little. Loans do the rest.',
    startMoney: 3,
    moneyPerYear: 1,
    freeTime: 6,
    lockedJob: null,
  },
  {
    id: 'upperClass',
    name: 'Upper Class',
    difficulty: 'easy',
    // DRAFT
    description: 'Tuition is covered, with some left over.',
    startMoney: 6,
    moneyPerYear: 2,
    freeTime: 6,
    lockedJob: null,
  },
  {
    id: 'onePercent',
    name: '1%',
    difficulty: 'easiest',
    // DRAFT
    description: "Money's not the problem. Time still is.",
    startMoney: 10,
    moneyPerYear: 4,
    freeTime: 6,
    lockedJob: null,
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

/*
  The 16 personality types. The player picks one of these.

  Titles are the well-known ones from the 16Personalities website
  (credit on the Credits screen). The one-line descriptions are our own.

  bonuses: this type's own list of bonuses. Each entry is
    { text: 'what the player reads', bonus: { ...same kinds as above } }.
  For the prototype every type starts with the bonuses of its four letters
  (fromLetters below), so they stay small and even. To give a type something
  different, replace its fromLetters('XXXX') with your own list.
*/

// The bonuses the four letters of a code give, e.g. fromLetters('ISTJ').
function fromLetters(code) {
  return [...code].map((letter) => {
    const l = PERSONALITY_AXES.flatMap((a) => a.letters).find((x) => x.letter === letter);
    return { text: l.bonusText, bonus: l.bonus };
  });
}

// The four usual groups, in the order the picker shows them (one row each).
export const PERSONALITY_GROUPS = [
  { id: 'analysts', name: 'Analysts' },
  { id: 'diplomats', name: 'Diplomats' },
  { id: 'sentinels', name: 'Sentinels' },
  { id: 'explorers', name: 'Explorers' },
];

export const PERSONALITY_TYPES = [
  // Analysts
  { code: 'INTJ', title: 'Architect', group: 'analysts',
    description: 'Has a five-year plan, and a backup plan.', bonuses: fromLetters('INTJ') },
  { code: 'INTP', title: 'Logician', group: 'analysts',
    description: 'Wonders how things work, then takes them apart.', bonuses: fromLetters('INTP') },
  { code: 'ENTJ', title: 'Commander', group: 'analysts',
    description: 'Runs the group project by minute two.', bonuses: fromLetters('ENTJ') },
  { code: 'ENTP', title: 'Debater', group: 'analysts',
    description: 'Argues the other side just to see what happens.', bonuses: fromLetters('ENTP') },

  // Diplomats
  { code: 'INFJ', title: 'Advocate', group: 'diplomats',
    description: 'Quietly wants their work to matter.', bonuses: fromLetters('INFJ') },
  { code: 'INFP', title: 'Mediator', group: 'diplomats',
    description: 'Follows their values and their curiosity.', bonuses: fromLetters('INFP') },
  { code: 'ENFJ', title: 'Protagonist', group: 'diplomats',
    description: 'Gets everyone in the room pulling the same way.', bonuses: fromLetters('ENFJ') },
  { code: 'ENFP', title: 'Campaigner', group: 'diplomats',
    description: 'Has ten ideas before lunch and shares all of them.', bonuses: fromLetters('ENFP') },

  // Sentinels
  { code: 'ISTJ', title: 'Logistician', group: 'sentinels',
    description: 'Reads the whole syllabus. Twice.', bonuses: fromLetters('ISTJ') },
  { code: 'ISFJ', title: 'Defender', group: 'sentinels',
    description: "Remembers everyone's deadline, including yours.", bonuses: fromLetters('ISFJ') },
  { code: 'ESTJ', title: 'Executive', group: 'sentinels',
    description: 'Makes the schedule and sticks to it.', bonuses: fromLetters('ESTJ') },
  { code: 'ESFJ', title: 'Consul', group: 'sentinels',
    description: 'Knows everyone on the floor by name.', bonuses: fromLetters('ESFJ') },

  // Explorers
  { code: 'ISTP', title: 'Virtuoso', group: 'explorers',
    description: 'Learns by taking things apart and fixing them.', bonuses: fromLetters('ISTP') },
  { code: 'ISFP', title: 'Adventurer', group: 'explorers',
    description: 'Tries things out and sees how they feel.', bonuses: fromLetters('ISFP') },
  { code: 'ESTP', title: 'Entrepreneur', group: 'explorers',
    description: 'Jumps in first and figures it out on the way.', bonuses: fromLetters('ESTP') },
  { code: 'ESFP', title: 'Entertainer', group: 'explorers',
    description: 'Makes any study session more fun.', bonuses: fromLetters('ESFP') },
];
