/*
  Random events (PLAN.md section 9). One per college year, and one before
  bosses 2 to 5. Drawn without repeats. Each has two choices. The related
  fact shows after choosing.

  Text Thread look (PLAN.md section 9): each event arrives as texts from
  "sender", starting with its name and then the "lead" line.

  Choice fields:
    effect    what happens (format in creator.js)
    roll      optional: roll a d6, the effect only happens on atLeast or higher
    skill     optional: a skill this reply hands out (Version 1.2). Never shown on the button.
    loseSkill optional: a skill this reply takes away, if you have it

  College events change maxEnergy. Career events change energy (your current
  health), because by then Energy carries between fights.

  "fact": the plan doesn't say which fact goes with each event. These are
  my picks from section 11 (marked PICK). Change any id to one in facts.js.
*/

export const COLLEGE_EVENTS = [
  {
    id: 'groupProject',
    name: 'Group Project From Hell',
    sender: "Your group", // DRAFT
    lead: "Four people, one project, and only you have opened the doc.", // DRAFT
    choices: [
      { label: 'Carry the team', effect: { discipline: 1, maxEnergy: -3 } },
      { label: 'Split the work and communicate', effect: { charisma: 1 } },
    ],
    fact: 'onetTeamwork', // PICK
  },
  {
    id: 'exposureGig',
    name: 'The "Exposure" Gig',
    sender: "A friend", // DRAFT
    lead: "They want an app built. They can't pay, but it will be \"great exposure\".", // DRAFT
    choices: [
      { label: "Build a friend's app for free", effect: { projects: 1, money: -1 } },
      { label: 'Pick up a shift instead', effect: { money: 2 } },
    ],
    fact: 'grayCurrentJobs', // PICK
  },
  {
    id: 'aiHomework',
    name: 'AI Wrote My Homework',
    sender: "Your roommate", // DRAFT
    lead: "The assignment is due at midnight and the AI could write it in a minute.", // DRAFT
    choices: [
      { label: 'Submit it', effect: { grades: 1, aiShortcuts: 1 } },
      { label: 'Use it to learn, then write it yourself', effect: { knowledge: 1, aiLessons: 1 }, skill: 'aiLiteracy' },
    ],
    fact: 'mockRusso', // PICK
  },
  {
    id: 'clubFair',
    name: 'Club Fair',
    sender: "The quad", // DRAFT
    lead: "Fifty tables, free stickers, and someone is yelling about the AI Club.", // DRAFT
    choices: [
      { label: 'Sign up for the AI Club', effect: { charisma: 1, clubs: 1 } },
      { label: 'Walk past and go play games', effect: { maxEnergy: 3 } },
    ],
    fact: 'ryanAdvice', // PICK
  },
  {
    id: 'annoyingProblem',
    name: 'An Annoying Problem',
    sender: "Yourself", // DRAFT
    lead: "You copy the same thing by hand every week. There has to be a script for this.", // DRAFT
    choices: [
      { label: 'Automate it', effect: { projects: 1, creativity: 1, maxEnergy: -2 } },
      { label: 'Live with it', effect: {} },
    ],
    fact: 'ryanAdvice', // PICK
  },
  {
    id: 'midtermMeltdown',
    name: 'Midterm Meltdown',
    sender: "Your planner", // DRAFT
    lead: "Three midterms in two days. Something has to give.", // DRAFT
    choices: [
      { label: 'All-nighters', effect: { grades: 1, maxEnergy: -4 } },
      { label: 'Sleep and take the B', effect: { maxEnergy: 2 } },
    ],
    fact: 'grayCourseLoad', // PICK
  },
  {
    id: 'coldEmail',
    name: 'Cold Email',
    sender: "Your outbox", // DRAFT
    lead: "An alum works at your dream company. Their email is right there.", // DRAFT
    choices: [
      { label: 'Message an alum', roll: { atLeast: 3 }, effect: { charisma: 2 } },
      { label: "Don't bother", effect: {} },
    ],
    fact: 'ryanReachOut', // PICK
  },
  {
    id: 'appHasUser',
    name: 'Your App Has a User',
    sender: "A stranger", // DRAFT
    lead: "Someone actually uses your app. They found a bug.", // DRAFT
    needs: { projects: 2 },
    choices: [
      { label: 'Fix their bug and ask for feedback', effect: { users: 1 } },
      { label: 'Start a shinier project', effect: { projects: 1 } },
    ],
    fact: 'ryanUserBase', // PICK
  },
  {
    id: 'laptopDies',
    name: 'Laptop Dies',
    sender: "Your laptop", // DRAFT
    lead: "Black screen. A faint smell. It is gone.", // DRAFT
    choices: [
      { label: 'Pay for repair', effect: { money: -2 } },
      // Your project files die with the laptop: the Portfolio skill is lost until you finish another project.
      { label: 'Use the lab computers', effect: { maxEnergy: -3 }, loseSkill: 'portfolio' },
    ],
    fact: null, // PICK: no section 11 fact fits well. Add one or leave it without.
  },
];

export const CAREER_EVENTS = [
  {
    id: 'recruiterSpam',
    name: 'Recruiter Spam',
    sender: "A recruiter", // DRAFT
    lead: "Your inbox has nine messages about a \"rockstar ninja\" role. You are neither.", // DRAFT
    choices: [
      { label: 'Reply politely', effect: { charisma: 1 } },
      { label: 'Ignore it', effect: { energy: 5 } },
    ],
    fact: 'mearianDemonstrated', // PICK
  },
  {
    id: 'vibeCodedHotfix',
    name: 'Vibe-Coded Hotfix',
    sender: "Your team lead", // DRAFT
    lead: "Production is broken and the AI just wrote a fix in four seconds. Nobody has tested it.", // DRAFT
    choices: [
      { label: 'Ship the AI patch untested', effect: { energy: 8, aiShortcuts: 1 } },
      { label: 'Write tests first', effect: { knowledge: 1, aiLessons: 1, energy: -5 }, skill: 'aiLiteracy' },
    ],
    fact: 'mockRusso', // PICK
  },
  {
    id: 'standupRunsLong',
    name: 'Standup Runs Long',
    sender: "The standup", // DRAFT
    lead: "The 15-minute standup is on minute 40. Someone is sharing their screen again.", // DRAFT
    choices: [
      { label: 'Speak up to get it on track', effect: { charisma: 1 } },
      { label: 'Zone out', effect: { energy: 5 } },
    ],
    fact: 'onetContact', // PICK
  },
  {
    id: 'learnTheStack',
    name: 'Learn the Stack',
    sender: "Your manager", // DRAFT
    lead: "The team is switching frameworks on Monday. You have one weekend.", // DRAFT
    choices: [
      { label: 'Spend the weekend learning', effect: { adaptability: 1, energy: -5 } },
      { label: 'Rest', effect: { energy: 10 } },
    ],
    fact: 'ryanTools', // PICK
  },
  {
    id: 'spreadsheet',
    name: 'The Spreadsheet',
    sender: "The producer", // DRAFT
    lead: "There is a spreadsheet. It has 40 tabs. It needs a developer.", // DRAFT
    choices: [
      { label: 'Help balance the numbers', effect: { experience: 1 } },
      { label: '"Not my job"', effect: { charisma: -1 } },
    ],
    fact: 'ghagJob', // PICK
  },
  {
    id: 'layoffRumors',
    name: 'Layoff Rumors',
    sender: "Group chat", // DRAFT
    lead: "Someone saw a calendar invite called \"Org Update\". Everyone is whispering.", // DRAFT
    choices: [
      { label: 'Update your portfolio', effect: { projects: 1 } },
      { label: 'Doomscroll', effect: { energy: -5 } },
    ],
    fact: 'blsGrowth', // PICK
  },
  {
    id: 'raiseOrVisible',
    name: 'Raise or Stay Visible',
    sender: "Your manager", // DRAFT
    lead: "Review season. You can push for money or for a spotlight project.", // DRAFT
    choices: [
      { label: 'Negotiate', effect: { money: 3 } },
      { label: 'Take the high-profile project', effect: { charisma: 1 } },
    ],
    fact: 'blsWages', // PICK
  },
];
