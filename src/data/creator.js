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
// College bills use it (1.3), and so does rent (1.5).
// eventOdds (Version 1.7): { tag: x } events with that tag (data/events.js
// EVENT_TAGS) are x times as likely. Need-based aid goes to those who need it.
// Poor and Working Class also start with the hidden condition Financial
// Instability (data/hidden.js startsWith).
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
    bill: 7, // Version 1.11: 5 -> 7, and aid events x2 -> x1.5 (DEVLOG 1.11, the finance targets)
    familyHelp: { times: 0, amount: 0 },
    eventOdds: { aid: 1.5 },
  },
  {
    id: 'workingClass',
    name: 'Working Class',
    difficulty: 'hard',
    // DRAFT
    description: 'You work to cover what aid does not.',
    startMoney: 2,
    moneyPerYear: 0,
    bill: 5, // Version 1.11: 3 -> 5
    familyHelp: { times: 1, amount: 1 },
    eventOdds: { aid: 1.5 },
  },
  {
    id: 'middleClass',
    name: 'Middle Class',
    difficulty: 'normal',
    // DRAFT
    description: 'Family helps a little. Loans do the rest.',
    startMoney: 3,
    moneyPerYear: 1,
    bill: 3, // Version 1.11: 2 -> 3
    familyHelp: { times: 2, amount: 2 },
    eventOdds: {},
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
    eventOdds: { money: 0.75, aid: 0.5 },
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
    eventOdds: { money: 0.5, aid: 0 },
  },
];

/*
  The 16 personality types (Version 1.4; design document "Personality System").
  The player picks one. Each type is designed on its own, not built from its letters.

  Titles are the well-known ones from the 16Personalities website
  (credit on the Credits screen). The one-line descriptions are our own.

  description  the funny one-liner on the picker.
  about        two sentences on what the type is like, for the pop-up. DRAFT: my own
               wording of the usual MBTI descriptions.
  attributes   what the type adds to the starting attributes: 3 points, at most 2
               in one and at most 1 in Knowledge (Knowledge decides most fights
               until Version 1.6, so 2 made a type clearly stronger). On top of
               everyone's Knowledge 1 and the interest's +1.
  maxEnergy    optional change to the starting Max Energy (60).
  skills       starting skills (data/skills.js, acquisition { personality: true }).
               Shown in the creator's pop-up with their general effects.
  hidden       a hidden condition it starts with (data/hidden.js). NEVER shown in
               the creator. Every type has one; each clears by doing something.
  eventOdds    { eventId: multiplier }: how much more (or less) likely those events
               are for this type (engine/events.js). NEVER shown on screen.
  The picture is public/assets/types/<CODE>.webp.

  Balance rule (PLAN.md section 5): no type should read as a better developer.
  npm run sim -- --types prints every type side by side (DEVLOG.md, Version 1.4).
*/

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
    attributes: { knowledge: 1, discipline: 1, creativity: 1 },
    skills: ['analyticalMind', 'strategicThinking'],
    hidden: 'socialIsolation',
    eventOdds: { professorOffer: 2, learnTheStack: 2, clubFair: 0.5 } },
  { code: 'INTP', title: 'Logician', group: 'analysts',
    description: 'Wonders how things work, then takes them apart.',
    about: "Curious inventors who can't leave a puzzle alone. Logicians love ideas and theories, and happily lose an afternoon working out why something works.",
    attributes: { knowledge: 1, creativity: 1, adaptability: 1 },
    skills: ['analyticalMind', 'curiosity'],
    hidden: 'procrastination',
    eventOdds: { annoyingProblem: 2, aiHomework: 1.5 } },
  { code: 'ENTJ', title: 'Commander', group: 'analysts',
    description: 'Runs the group project by minute two.',
    about: "Bold, decisive leaders who always find a way, or make one. Commanders like big goals, clear plans and getting a team moving.",
    attributes: { charisma: 1, knowledge: 1, discipline: 1 },
    skills: ['leadership', 'timeManagement'],
    hidden: 'overworking',
    eventOdds: { groupProject: 2, raiseOrVisible: 2 } },
  { code: 'ENTP', title: 'Debater', group: 'analysts',
    description: 'Argues the other side just to see what happens.',
    about: "Quick, curious thinkers who can't resist a challenge. Debaters love testing ideas by arguing every side of them.",
    attributes: { charisma: 1, creativity: 1, adaptability: 1 },
    skills: ['quickLearner', 'resilience'],
    hidden: 'procrastination',
    eventOdds: { coldEmail: 2, hackathonWeekend: 2 } },

  // Diplomats
  { code: 'INFJ', title: 'Advocate', group: 'diplomats',
    description: 'Quietly wants their work to matter.',
    about: "Quiet idealists with strong values. Advocates want their work to help people, and keep going long after others have stopped.",
    attributes: { charisma: 1, knowledge: 1, creativity: 1 },
    skills: ['focus', 'activeListening'],
    hidden: 'overworking',
    eventOdds: { familyCall: 2, standupRunsLong: 1.5 } },
  { code: 'INFP', title: 'Mediator', group: 'diplomats',
    description: 'Follows their values and their curiosity.',
    about: "Thoughtful, kind and creative. Mediators follow what they care about and look for the good in people and in projects.",
    attributes: { knowledge: 1, creativity: 2 },
    skills: ['creativeProblemSolving', 'curiosity'],
    hidden: 'socialIsolation',
    eventOdds: { appHasUser: 2, exposureGig: 1.5 } },
  { code: 'ENFJ', title: 'Protagonist', group: 'diplomats',
    description: 'Gets everyone in the room pulling the same way.',
    about: "Warm, inspiring leaders. Protagonists notice what people are good at and bring a whole group along with them.",
    attributes: { charisma: 2, discipline: 1 },
    skills: ['leadership', 'activeListening'],
    hidden: 'academicNeglect',
    eventOdds: { groupProject: 2, clubNeedsYou: 3 } },
  { code: 'ENFP', title: 'Campaigner', group: 'diplomats',
    description: 'Has ten ideas before lunch and shares all of them.',
    about: "Enthusiastic, creative and sociable. Campaigners see possibilities everywhere and make friends wherever they go.",
    attributes: { charisma: 1, knowledge: 1, creativity: 1 },
    skills: ['emotionalIntelligence', 'quickLearner'],
    hidden: 'procrastination',
    eventOdds: { clubFair: 2, hackathonWeekend: 1.5 } },

  // Sentinels
  { code: 'ISTJ', title: 'Logistician', group: 'sentinels',
    description: 'Reads the whole syllabus. Twice.',
    about: "Practical and dependable, with a head for facts. Logisticians do what they said they would, carefully and on time.",
    attributes: { knowledge: 1, discipline: 2 },
    skills: ['attentionToDetail', 'timeManagement'],
    hidden: 'socialIsolation',
    eventOdds: { upcomingExam: 2, textbookPrices: 1.5 } },
  { code: 'ISFJ', title: 'Defender', group: 'sentinels',
    description: "Remembers everyone's deadline, including yours.",
    about: "Dedicated and warm, always looking out for others. Defenders remember the details that matter to people and work hard without fuss.",
    attributes: { charisma: 1, knowledge: 1, discipline: 1 },
    skills: ['attentionToDetail', 'focus'],
    hidden: 'overworking',
    eventOdds: { groupProject: 2, familyCall: 1.5 } },
  { code: 'ESTJ', title: 'Executive', group: 'sentinels',
    description: 'Makes the schedule and sticks to it.',
    about: "Organised and direct. Executives are good at managing things and people, and like clear rules and finished work.",
    attributes: { charisma: 1, experience: 1, discipline: 1 },
    skills: ['timeManagement', 'negotiation'],
    hidden: 'overworking',
    eventOdds: { spreadsheet: 2, laptopDies: 0.5 } },
  { code: 'ESFJ', title: 'Consul', group: 'sentinels',
    description: 'Knows everyone on the floor by name.',
    about: "Caring, sociable and popular. Consuls keep a group together and are always ready to help.",
    attributes: { charisma: 2, experience: 1 },
    skills: ['emotionalIntelligence', 'activeListening'],
    hidden: 'academicNeglect',
    eventOdds: { familyCall: 2, recruiterSpam: 2 } },

  // Explorers
  { code: 'ISTP', title: 'Virtuoso', group: 'explorers',
    description: 'Learns by taking things apart and fixing them.',
    about: "Hands-on experimenters who master every kind of tool. Virtuosos learn by building, breaking and fixing.",
    attributes: { knowledge: 1, experience: 1, adaptability: 1 },
    skills: ['curiosity', 'composure'],
    hidden: 'socialIsolation',
    eventOdds: { laptopDies: 2, hackathonWeekend: 2 } },
  { code: 'ISFP', title: 'Adventurer', group: 'explorers',
    description: 'Tries things out and sees how they feel.',
    about: "Flexible, gentle artists. Adventurers like to explore, try something new and make things that look and feel right.",
    attributes: { knowledge: 1, creativity: 1, adaptability: 1 },
    skills: ['quickLearner', 'stressManagement'],
    hidden: 'academicNeglect',
    eventOdds: { annoyingProblem: 2, midtermMeltdown: 1.5 } },
  { code: 'ESTP', title: 'Entrepreneur', group: 'explorers',
    description: 'Jumps in first and figures it out on the way.',
    about: "Energetic, sharp and happy to take a risk. Entrepreneurs act first and learn as they go.",
    attributes: { charisma: 1, experience: 1, adaptability: 1 },
    skills: ['composure', 'negotiation'],
    hidden: 'academicNeglect',
    eventOdds: { exposureGig: 2, vibeCodedHotfix: 2 } },
  { code: 'ESFP', title: 'Entertainer', group: 'explorers',
    description: 'Makes any study session more fun.',
    about: "Spontaneous and full of energy. Entertainers make the people around them enjoy whatever they are doing.",
    attributes: { charisma: 1, knowledge: 1, adaptability: 1 },
    skills: ['emotionalIntelligence', 'stressManagement'],
    hidden: 'procrastination',
    eventOdds: { midtermMeltdown: 2, hackathonWeekend: 1.5 } },
];
