/*
  College phase (PLAN.md section 7).

  Activity fields:
    time      time it costs
    money     money it changes (negative = costs money)
    gain      effect when it goes fine (see creator.js for the effect format)
    main      which key in "gain" the dice change (rolled activities only)
    rolled    true = roll a d6 (see DICE)
    needs     minimum stats or counters to pick it, e.g. { projects: 3 }
    years     which years it is available (missing = every year)
    facts     fact ids shown with it (facts.js)
    icon      Lucide icon (src/ui/icons.js). Picked so no activity shares an icon
              with a stat. Two share one with a skill on purpose, because the
              activity leads to it: Let AI Do It / AI Literacy (bot) and
              Internship / Real Experience (briefcase).
*/

export const COLLEGE = {
  years: 4,
  // Shown on the four-year plan. DRAFT: change freely.
  yearNames: ['Freshman', 'Sophomore', 'Junior', 'Senior'],
  oncePerYear: true, // each activity can be taken once per year
  eventsPerYear: 1,
  // Graduating with Coursework (the grades counter) below this adds the hidden condition Poor Academic Record (hidden.js).
  probationBelowGrades: 4,
};

// One d6 per rolled activity. The roll shows on screen.
export const DICE = {
  sides: 6,
  results: [
    { min: 1, max: 1, label: 'Flopped', mainDelta: -1 },
    { min: 2, max: 5, label: 'Went fine', mainDelta: 0 },
    { min: 6, max: 6, label: 'Went great', mainDelta: 1 },
  ],
};

export const ACTIVITIES = [
  {
    id: 'classes',
    name: 'Classes',
    icon: 'notebook-pen',
    time: 2,
    money: 0,
    gain: { grades: 2, knowledge: 1 },
    main: 'grades',
    rolled: true,
  },
  {
    id: 'personalProject',
    name: 'Personal Project',
    icon: 'hammer',
    time: 2,
    money: 0,
    gain: { projects: 2, knowledge: 1, creativity: 1 }, // Portfolio +2, Skill +1 before 1.1
    main: 'projects',
    rolled: true,
  },
  {
    id: 'shipIt',
    name: 'Ship It',
    subtitle: 'get real users',
    icon: 'rocket',
    time: 2,
    money: 0,
    gain: { users: 1, projects: 1, charisma: 1 },
    // The dice change Projects (was Portfolio), not Users: shipping always gets you a user.
    // (Until Stage 7 a flop gave Users +0, which cost User Feedback for the
    // whole career on one roll and made Feeling types, who roll twice here,
    // much stronger than the others.)
    main: 'projects',
    rolled: true,
    needs: { projects: 3 },
  },
  {
    id: 'club',
    name: 'Club',
    icon: 'flag',
    time: 1,
    money: 0,
    gain: { charisma: 1, clubs: 1 },
    main: 'charisma',
    rolled: true,
  },
  {
    id: 'reachOut',
    name: 'Reach Out',
    subtitle: 'career fair, cold emails',
    icon: 'mail',
    time: 1,
    money: 0,
    gain: { charisma: 2 },
    main: 'charisma',
    rolled: true,
  },
  {
    id: 'hackathon',
    name: 'Hackathon',
    icon: 'zap',
    time: 1,
    money: -1,
    gain: { projects: 1, charisma: 1, adaptability: 1 }, // Portfolio +1, Network +1 before 1.1
    main: 'projects',
    rolled: true,
  },
  {
    id: 'partTimeJob',
    name: 'Part-time Job',
    icon: 'hand-coins',
    time: 2,
    money: 3,
    gain: { discipline: 1 },
    rolled: false,
  },
  {
    id: 'rest',
    name: 'Rest',
    subtitle: 'sleep, games, friends',
    icon: 'bed',
    time: 1,
    money: 0,
    gain: { maxEnergy: 6 },
    rolled: false,
    facts: ['iacovidesRelief'],
  },
  {
    id: 'letAiDoIt',
    name: 'Let AI Do It',
    icon: 'bot',
    time: 1,
    money: 0,
    gain: { grades: 2, aiShortcuts: 1 },
    rolled: false,
  },
  {
    id: 'internship',
    name: 'Internship',
    icon: 'briefcase',
    time: 3,
    money: 0, // set by INTERNSHIP rules below
    gain: { knowledge: 2, experience: 2, charisma: 1, projects: 1, internships: 1 }, // Skill +2, Network +1, Portfolio +1 before 1.1
    rolled: false,
    years: [2, 3, 4],
    facts: ['grayCourseLoad', 'grayCurrentJobs', 'grayUnpaid'],
  },
];

/*
  Internship offers depend on Projects + Charisma (Portfolio + Network before Version 1.1). This is where the
  finance tier bites. Tiers are checked from the top; the first match wins.
*/
export const INTERNSHIP = {
  scoreStats: ['projects', 'charisma'],
  offers: [
    { minScore: 8, offer: 'paid', label: 'Paid offer', money: 2 },
    { minScore: 5, offer: 'unpaid', label: 'Unpaid offer', money: -3 },
    { minScore: 0, offer: null, label: 'No offers yet', money: 0 },
  ],
};
