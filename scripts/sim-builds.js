/*
  Named builds for the simulator (npm run sim -- --build balanced).

  A build is a four-year college plan: the activities to try each year, in
  order. Each run plays college through the real rules with real dice, so 2000
  runs are 2000 slightly different characters. An activity that can't be taken
  when its turn comes (no internship offer yet, not enough money, Ship It still
  locked) is skipped, and the simulator counts how often that happened.
  College events get a random reply, like a player who doesn't think about it.

  These are simulator settings, not game content, so they live here and not in
  src/data/. Add your own: copy one and change it.

  Middle Class has 6 time a year. Times: Classes 2, Personal Project 2,
  Ship It 2, Club 1, Reach Out 1, Hackathon 1 (and 1 money), Part-time Job 2,
  Rest 1, Let AI Do It 1, Internship 3 (years 2 to 4).
*/

export const DEFAULT_CHARACTER = { interest: 'games', finance: 'middleClass', type: 'INTJ' };

export const BUILDS = {
  classesOnly: {
    about: 'A degree alone: classes, a job, some rest. Should lose to boss 1 (PLAN.md section 13).',
    years: [
      ['classes', 'partTimeJob', 'rest'],
      ['classes', 'partTimeJob', 'rest'],
      ['classes', 'partTimeJob', 'rest'],
      ['classes', 'partTimeJob', 'rest'],
    ],
  },
  balanced: {
    about: 'Some classes, a project, a club, one internship, some rest. Target: beats all five about 70% of the time.',
    years: [
      ['classes', 'personalProject', 'club', 'rest'],
      ['classes', 'personalProject', 'club', 'reachOut'],
      ['internship', 'classes', 'rest'],
      ['shipIt', 'classes', 'club', 'rest'],
    ],
  },
  portfolio: {
    about: 'Builds and ships projects every year, with one internship.',
    years: [
      ['personalProject', 'classes', 'hackathon', 'rest'],
      ['personalProject', 'shipIt', 'hackathon', 'reachOut'],
      ['internship', 'personalProject', 'rest'],
      ['shipIt', 'personalProject', 'hackathon', 'rest'],
    ],
  },
  wellPlanned: {
    about: 'Two internships, a shipped project early, two clubs, two classes, and rest every year. Target: often the best ending, but not every time.',
    years: [
      ['personalProject', 'classes', 'club', 'rest'],
      ['personalProject', 'shipIt', 'club', 'rest'],
      ['internship', 'hackathon', 'rest', 'reachOut'],
      ['internship', 'classes', 'rest'],
    ],
  },
  aiHeavy: {
    about: 'Lets AI do the homework every year. Target: gets through boss 1, usually dies at boss 2.',
    years: [
      ['letAiDoIt', 'classes', 'partTimeJob', 'rest'],
      ['letAiDoIt', 'personalProject', 'partTimeJob', 'rest'],
      ['letAiDoIt', 'personalProject', 'partTimeJob', 'rest'],
      ['letAiDoIt', 'personalProject', 'partTimeJob', 'rest'],
    ],
  },
  networker: {
    about: 'Clubs, reaching out and hackathons, then an internship.',
    years: [
      ['club', 'reachOut', 'hackathon', 'classes', 'rest'],
      ['club', 'reachOut', 'hackathon', 'classes', 'rest'],
      ['internship', 'club', 'reachOut', 'rest'],
      ['personalProject', 'club', 'reachOut', 'hackathon', 'rest'],
    ],
  },
  poorBalanced: {
    about: 'A careful plan on the Poor tier (4 free time a year): projects early, Ship It, one internship, two clubs, some rest. The best of 200 Poor plans tried in Stage 7. Target: winnable with planning.',
    character: { finance: 'poor' },
    years: [
      ['personalProject', 'reachOut', 'rest'],
      ['club', 'rest', 'personalProject'],
      ['personalProject', 'shipIt'],
      ['internship', 'club'],
    ],
  },
  random: {
    about: 'Random activities every year, like the 2000 runs in npm run check. A baseline.',
    years: null,
  },
};
