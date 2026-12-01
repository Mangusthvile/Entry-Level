/*
  Character creator choices (PLAN.md section 5).

  How effects are written, here and in every data file:
    { knowledge: 1, maxEnergy: -3 }   means Knowledge +1 and Max Energy -3.
  Keys are attribute or resource names (stats.js) or hidden counter names.
*/

// Interest = game mode. Decides the final boss and swaps some flavor text.
export const INTERESTS = [
  {
    id: 'games',
    name: 'Games',
    description: 'You want to make video games.',
    startBonus: { creativity: 1 }, // Portfolio +1 before Version 1.1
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
    startBonus: { knowledge: 1 }, // Skill +1 before Version 1.1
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
// startMoney: what you arrive with. moneyPerYear: what family sends at the start
// of years 2 to 4. bill: what college costs you at the end of every year
// (tuition, books, rent) after aid. Nobody is forced to work, but a Poor or
// Working Class student can't pay the bill without a job (Version 1.3).
// familyHelp (Version 1.1): what happens when a required payment (tuition, rent,
// a debt) can't be paid. Each time, family covers what is missing and adds up to
// `amount` more, at most `times` times in a run. After that the run ends with the
// money-trouble ending. `unlimited` (the 1%): running out never ends the run.
// College bills use it (1.3); rent will (1.5).
// The numbers are a first guess, balanced in Version 1.11.
export const FINANCE_TIERS = [
  {
    id: 'poor',
    name: 'Poor',
    difficulty: 'hardest',
    // DRAFT description: rewrite in your own voice.
    description: 'Every dollar is already spoken for.',
    startMoney: 2,
    moneyPerYear: 0,
    bill: 5,
    familyHelp: { times: 0, amount: 0 },
  },
  {
    id: 'workingClass',
    name: 'Working Class',
    difficulty: 'hard',
    // DRAFT
    description: 'You work to cover what aid does not.',
    startMoney: 2,
    moneyPerYear: 0,
    bill: 3,
    familyHelp: { times: 1, amount: 1 },
  },
  {
    id: 'middleClass',
    name: 'Middle Class',
    difficulty: 'normal',
    // DRAFT
    description: 'Family helps a little. Loans do the rest.',
    startMoney: 3,
    moneyPerYear: 1,
    bill: 2,
    familyHelp: { times: 2, amount: 2 },
  },
  {
    id: 'upperClass',
    name: 'Upper Class',
    difficulty: 'easy',
    // DRAFT
    description: 'Tuition is covered, with some left over.',
    startMoney: 6,
    moneyPerYear: 3,
    bill: 2,
    familyHelp: { times: 3, amount: 3 },
  },
  {
    id: 'onePercent',
    name: '1%',
    difficulty: 'easiest',
    // DRAFT
    description: "Money's not the problem. Time still is.",
    startMoney: 10,
    moneyPerYear: 6,
    bill: 2,
    familyHelp: { unlimited: true, amount: 4 },
  },
];

/*
  Personality (MBTI): four either/or toggles. Each letter gives one small bonus.

  Bonus kinds:
    rollTwice: [activity ids or 'cat:<category>']   roll two dice, keep the better (college.js)
    (Version 1.3 pointed these at the new college as a stand-in; 1.4 redesigns every type.)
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
        bonusText: 'Roll twice, keep the better, in Clubs.',
        bonus: { rollTwice: ['cat:clubs'] },
      },
      {
        letter: 'I',
        name: 'Introvert',
        description: 'You recharge by spending time alone.',
        bonusText: 'Roll twice, keep the better, on Projects.',
        bonus: { rollTwice: ['cat:projects'] },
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
        bonusText: 'Roll twice, keep the better, in easy and moderate Classes.',
        bonus: { rollTwice: ['introProgramming', 'toolsTeamwork', 'publicSpeaking', 'technicalWriting', 'gameDesign', 'intermediateProgramming', 'webDevelopment', 'calculus', 'uxDesign', 'computingEthics', 'entrepreneurship'] },
      },
      {
        letter: 'N',
        name: 'Intuition',
        description: 'You like big ideas and what could be.',
        bonusText: 'Roll twice, keep the better, in hard Classes.',
        bonus: { rollTwice: ['discreteMath', 'algorithms', 'softwareEngineering', 'computerSystems', 'artificialIntelligence', 'seniorCapstone', 'computerSecurity', 'linearAlgebra', 'networks', 'databases', 'gameEngines', 'computerGraphics', 'machineLearning'] },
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
        bonusText: 'Teammate deals +25% damage. Roll twice when you Socialize.',
        bonus: { teammateDamagePct: 25, rollTwice: ['cat:socialize'] },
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

  description: the funny one-liner on the picker.
  about: two sentences on what the type is like, for the pop-up. DRAFT: my own
    wording of the usual MBTI descriptions.
  The type's picture is public/assets/types/<CODE>.webp.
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
    description: 'Has a five-year plan, and a backup plan.',
    about: "Imaginative and strategic, with a plan for everything. Architects like working alone on hard problems and hold their own work to a high standard.",
    bonuses: fromLetters('INTJ') },
  { code: 'INTP', title: 'Logician', group: 'analysts',
    description: 'Wonders how things work, then takes them apart.',
    about: "Curious inventors who can't leave a puzzle alone. Logicians love ideas and theories, and happily lose an afternoon working out why something works.",
    bonuses: fromLetters('INTP') },
  { code: 'ENTJ', title: 'Commander', group: 'analysts',
    description: 'Runs the group project by minute two.',
    about: "Bold, decisive leaders who always find a way, or make one. Commanders like big goals, clear plans and getting a team moving.",
    bonuses: fromLetters('ENTJ') },
  { code: 'ENTP', title: 'Debater', group: 'analysts',
    description: 'Argues the other side just to see what happens.',
    about: "Quick, curious thinkers who can't resist a challenge. Debaters love testing ideas by arguing every side of them.",
    bonuses: fromLetters('ENTP') },

  // Diplomats
  { code: 'INFJ', title: 'Advocate', group: 'diplomats',
    description: 'Quietly wants their work to matter.',
    about: "Quiet idealists with strong values. Advocates want their work to help people, and keep going long after others have stopped.",
    bonuses: fromLetters('INFJ') },
  { code: 'INFP', title: 'Mediator', group: 'diplomats',
    description: 'Follows their values and their curiosity.',
    about: "Thoughtful, kind and creative. Mediators follow what they care about and look for the good in people and in projects.",
    bonuses: fromLetters('INFP') },
  { code: 'ENFJ', title: 'Protagonist', group: 'diplomats',
    description: 'Gets everyone in the room pulling the same way.',
    about: "Warm, inspiring leaders. Protagonists notice what people are good at and bring a whole group along with them.",
    bonuses: fromLetters('ENFJ') },
  { code: 'ENFP', title: 'Campaigner', group: 'diplomats',
    description: 'Has ten ideas before lunch and shares all of them.',
    about: "Enthusiastic, creative and sociable. Campaigners see possibilities everywhere and make friends wherever they go.",
    bonuses: fromLetters('ENFP') },

  // Sentinels
  { code: 'ISTJ', title: 'Logistician', group: 'sentinels',
    description: 'Reads the whole syllabus. Twice.',
    about: "Practical and dependable, with a head for facts. Logisticians do what they said they would, carefully and on time.",
    bonuses: fromLetters('ISTJ') },
  { code: 'ISFJ', title: 'Defender', group: 'sentinels',
    description: "Remembers everyone's deadline, including yours.",
    about: "Dedicated and warm, always looking out for others. Defenders remember the details that matter to people and work hard without fuss.",
    bonuses: fromLetters('ISFJ') },
  { code: 'ESTJ', title: 'Executive', group: 'sentinels',
    description: 'Makes the schedule and sticks to it.',
    about: "Organised and direct. Executives are good at managing things and people, and like clear rules and finished work.",
    bonuses: fromLetters('ESTJ') },
  { code: 'ESFJ', title: 'Consul', group: 'sentinels',
    description: 'Knows everyone on the floor by name.',
    about: "Caring, sociable and popular. Consuls keep a group together and are always ready to help.",
    bonuses: fromLetters('ESFJ') },

  // Explorers
  { code: 'ISTP', title: 'Virtuoso', group: 'explorers',
    description: 'Learns by taking things apart and fixing them.',
    about: "Hands-on experimenters who master every kind of tool. Virtuosos learn by building, breaking and fixing.",
    bonuses: fromLetters('ISTP') },
  { code: 'ISFP', title: 'Adventurer', group: 'explorers',
    description: 'Tries things out and sees how they feel.',
    about: "Flexible, gentle artists. Adventurers like to explore, try something new and make things that look and feel right.",
    bonuses: fromLetters('ISFP') },
  { code: 'ESTP', title: 'Entrepreneur', group: 'explorers',
    description: 'Jumps in first and figures it out on the way.',
    about: "Energetic, sharp and happy to take a risk. Entrepreneurs act first and learn as they go.",
    bonuses: fromLetters('ESTP') },
  { code: 'ESFP', title: 'Entertainer', group: 'explorers',
    description: 'Makes any study session more fun.',
    about: "Spontaneous and full of energy. Entertainers make the people around them enjoy whatever they are doing.",
    bonuses: fromLetters('ESFP') },
];
