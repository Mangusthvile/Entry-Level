/*
  Events (PLAN.md section 9). They arrive on the watch.

  College (Version 1.3): about two at the end of each year (COLLEGE_EVENTS),
  and now and then one inside an activity, before its roll (ACTIVITY_EVENTS).
  Career: one a round from round 2, halfway through its Time (CAREER_EVENTS). Each event happens once a run.
  Version 1.7 replaces and extends all three lists.

  Event fields:
    sender, lead   who the message is from, and its first line
    when           the rule for when it can happen (src/engine/events.js). Missing = any time.
    fact           a fact id shown after the reply (facts.js). PICK = my choice, change freely.

  Choice fields:
    effect      what happens (stat and counter names; `energy` is your Energy now,
                `maxEnergy` your capacity)
    roll        optional: roll a d6, the effect only happens on atLeast or higher
                (win / lose: what the watch says after the roll)
    skill       optional: a skill this reply hands out. Never shown on the button.
    loseSkill   optional: a skill this reply takes away, if you have it
    project     optional: a finished project it gives you: { type, quality } (college.js PROJECTS)
    gradeBoost  optional: raises your lowest grade by this much
    needsSkill  optional: the reply only shows if you have this skill
    blockedBy   optional: a hidden condition that makes the reply unavailable
    time        activity events: extra Time the reply costs
    rollBonus   activity events: added to the activity's roll
*/

export const COLLEGE_EVENTS = [
  {
    id: 'groupProject',
    name: 'Group Project From Hell',
    sender: 'Your group', // DRAFT
    lead: 'Four people, one project, and only you have opened the doc.', // DRAFT
    choices: [
      { label: 'Carry the team', effect: { discipline: 1, energy: -6 } },
      { label: 'Split the work and communicate', effect: { charisma: 1 } },
    ],
    fact: 'onetTeamwork', // PICK
  },
  {
    id: 'exposureGig',
    name: 'The "Exposure" Gig',
    sender: 'A friend', // DRAFT
    lead: 'They want an app built. They can\'t pay, but it will be "great exposure".', // DRAFT
    choices: [
      { label: "Build a friend's app for free", effect: { money: -1, energy: -4 }, project: { type: 'friendsApp', quality: 'satisfactory' } },
      { label: 'Pick up a shift instead', effect: { money: 2 } },
    ],
    fact: 'grayCurrentJobs', // PICK
  },
  {
    id: 'aiHomework',
    name: 'AI Wrote My Homework',
    sender: 'Your roommate', // DRAFT
    lead: 'The assignment is due at midnight and the AI could write it in a minute.', // DRAFT
    choices: [
      { label: 'Submit it', effect: { aiShortcuts: 1, energy: 6 } },
      { label: 'Use it to learn, then write it yourself', effect: { knowledge: 1, aiLessons: 1, energy: -3 }, skill: 'aiLiteracy' },
    ],
    fact: 'mockRusso', // PICK
  },
  {
    id: 'clubFair',
    name: 'Club Fair',
    sender: 'The quad', // DRAFT
    lead: 'Fifty tables, free stickers, and someone is yelling about the AI Club.', // DRAFT
    when: { years: [1, 2] },
    choices: [
      { label: 'Sign up for the AI Club', effect: { charisma: 1, clubs: 1 } },
      { label: 'Walk past and go play games', effect: { energy: 6 } },
    ],
    fact: 'ryanAdvice', // PICK
  },
  {
    id: 'annoyingProblem',
    name: 'An Annoying Problem',
    sender: 'Yourself', // DRAFT
    lead: 'You copy the same thing by hand every week. There has to be a script for this.', // DRAFT
    choices: [
      { label: 'Automate it', effect: { creativity: 1, energy: -5 }, project: { type: 'weeklyScript', quality: 'satisfactory' } },
      { label: 'Live with it', effect: {} },
    ],
    fact: 'ryanAdvice', // PICK
  },
  {
    id: 'midtermMeltdown',
    name: 'Midterm Meltdown',
    sender: 'Your planner', // DRAFT
    lead: 'Three midterms in two days. Something has to give.', // DRAFT
    choices: [
      { label: 'All-nighters', effect: { maxEnergy: -3 }, gradeBoost: 0.5 },
      { label: 'Sleep and take the B', effect: { maxEnergy: 2 } },
    ],
    fact: 'grayCourseLoad', // PICK
  },
  {
    id: 'coldEmail',
    name: 'Cold Email',
    sender: 'Your outbox', // DRAFT
    lead: 'An alum works at your dream company. Their email is right there.', // DRAFT
    choices: [
      { label: 'Message an alum', roll: { atLeast: 3, win: 'They wrote back!', lose: 'No reply.' }, effect: { charisma: 2 } },
      { label: "Don't bother", effect: {} },
    ],
    fact: 'ryanReachOut', // PICK
  },
  {
    id: 'appHasUser',
    name: 'Your App Has a User',
    sender: 'A stranger', // DRAFT
    lead: 'Someone actually uses your app. They found a bug.', // DRAFT
    when: { needs: { projects: 2 } },
    choices: [
      { label: 'Fix their bug and ask for feedback', effect: { users: 1 } },
      { label: 'Polish your portfolio instead', effect: { projects: 1 } },
    ],
    fact: 'ryanUserBase', // PICK
  },
  {
    id: 'laptopDies',
    name: 'Laptop Dies',
    sender: 'Your laptop', // DRAFT
    lead: 'Black screen. A faint smell. It is gone.', // DRAFT
    choices: [
      { label: 'Pay for repair', effect: { money: -2 } },
      // Your project files die with the laptop: the Portfolio skill is lost until you finish another project.
      { label: 'Use the lab computers', effect: { maxEnergy: -3 }, loseSkill: 'portfolio' },
    ],
    fact: null, // PICK: no fact fits well. Add one or leave it without.
  },

  // ------------------------------------------------ new in Version 1.3 (all DRAFT)
  {
    id: 'hackathonWeekend',
    name: 'Hackathon Weekend',
    sender: 'A flyer',
    lead: '36 hours, free energy drinks, and a prize for whatever you can finish.',
    choices: [
      { label: 'Sign up', effect: { money: -1, adaptability: 1, energy: -6 }, project: { type: 'hackathonProject', quality: 'satisfactory' } },
      { label: 'Sleep in', effect: { energy: 8 } },
    ],
    fact: 'onetTimePressure', // PICK
  },
  {
    id: 'professorOffer',
    name: 'Office Hours',
    sender: 'A professor',
    lead: '"You did well in my class. What are you planning to do with it?"',
    when: { needs: { classesPassed: 3 } },
    choices: [
      { label: 'Ask for a recommendation', effect: { charisma: 2 } },
      { label: 'Ask to help with their research', effect: { knowledge: 1, experience: 1, energy: -4 } },
    ],
    fact: 'blsDegree', // PICK
  },
  {
    id: 'familyCall',
    name: 'A Call From Home',
    sender: 'Home',
    lead: '"You never visit. Are you eating? You sound tired."',
    choices: [
      { label: 'Go home for the weekend', effect: { money: -1, energy: 12 } },
      { label: 'Stay and catch up on work', effect: { discipline: 1 } },
    ],
    fact: 'iacovidesRelief', // PICK
  },
  {
    id: 'textbookPrices',
    name: 'The Textbook',
    sender: 'The bookstore',
    lead: 'The required edition is new this year. So is the price.',
    choices: [
      { label: 'Buy it', effect: { money: -2, knowledge: 1 } },
      { label: "Share a classmate's copy", effect: { charisma: 1 } },
    ],
    fact: 'grayCurrentJobs', // PICK
  },

  // Consequences: these arrive because of what you did (when.type).
  {
    id: 'probationMeeting',
    name: 'Academic Probation',
    sender: 'Your advisor',
    lead: 'Your GPA is under 2.0. If it is still there after Senior year, you do not graduate.',
    when: { type: 'consequence', probation: true },
    choices: [
      { label: 'Sign up for tutoring', effect: { knowledge: 1, energy: -6 }, gradeBoost: 1 },
      { label: 'Promise to do better', effect: { discipline: 1 } },
    ],
    fact: 'grayCourseLoad', // PICK
  },
  {
    id: 'burnout',
    name: 'Running on Empty',
    sender: 'Your body',
    lead: 'You fell asleep in the library. Twice. Today.',
    when: { type: 'consequence', below: { energy: 8 } },
    choices: [
      { label: 'Take the weekend off', effect: { energy: 15 } },
      { label: 'Push through', effect: { discipline: 1, maxEnergy: -4 } },
    ],
    fact: 'ghagHours', // PICK
  },
  {
    id: 'scholarship',
    name: "Dean's List",
    sender: "The dean's office",
    lead: 'Your grades put you on the list. There is a small scholarship you could apply for.',
    when: { type: 'consequence', needs: { gpa: 3.5, classesPassed: 3 } },
    choices: [
      { label: 'Apply', roll: { atLeast: 3, win: 'You got it!', lose: 'Not this year.' }, effect: { money: 4 } },
      { label: 'No time for forms', effect: { energy: 4 } },
    ],
    fact: 'blsDegree', // PICK
  },
];

// Events inside an activity: after you pick it, before its roll. All DRAFT.
export const ACTIVITY_EVENTS = [
  {
    id: 'upcomingExam',
    name: 'Upcoming Examination',
    sender: 'The syllabus',
    lead: 'The exam is on Friday. It is worth a third of the grade.',
    when: { category: 'classes' },
    choices: [
      { label: 'Study for the examination', time: 1, rollBonus: 1, effect: {} },
      { label: 'Continue without extra studying', effect: {} },
    ],
    fact: 'mearianSkills', // PICK
  },
  {
    id: 'aiAssignment',
    name: 'The Big Assignment',
    sender: 'Your laptop',
    lead: 'It is due tomorrow. The AI could write all of it right now.',
    when: { category: 'classes' },
    choices: [
      { label: 'Let AI do it', rollBonus: 2, effect: { aiShortcuts: 1 } },
      { label: 'Do it yourself', effect: {} },
    ],
    fact: 'ryanAi', // PICK
  },
  {
    id: 'clubNeedsYou',
    name: 'Someone Has To',
    sender: 'The club president',
    lead: '"We need someone to run the next meeting. Anyone?"',
    when: { category: 'clubs' },
    choices: [
      { label: 'Raise your hand', rollBonus: 2, effect: { energy: -3 } },
      { label: 'Study your shoes', effect: {} },
    ],
    fact: 'onetTeamwork', // PICK
  },
  {
    id: 'oneMoreFeature',
    name: 'One More Feature',
    sender: 'Your own brain',
    lead: 'It works. But it would be so much better with one more thing.',
    when: { category: 'projects' },
    choices: [
      { label: 'Stay up and polish it', rollBonus: 2, effect: { energy: -6 } },
      { label: 'Ship what you have', effect: {} },
    ],
    fact: 'ryanUserBase', // PICK
  },
  {
    id: 'firstDay',
    name: 'First Day',
    sender: 'Your new team lead',
    lead: '"Here is the codebase. Shout if you get stuck." It has 4,000 files.',
    when: { category: 'internships' },
    choices: [
      { label: 'Ask a lot of questions', rollBonus: 1, effect: {} },
      { label: 'Figure it out alone', effect: { adaptability: 1, energy: -4 } },
    ],
    fact: 'onetTasks', // PICK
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
  // Version 1.5: the Backup Drive (a utility from the Electronics Store) unlocks a reply.
  {
    id: 'driveFails',
    name: 'The Drive Clicks',
    sender: 'Your laptop', // DRAFT
    lead: 'Click. Click. Click. The drive with all your projects on it is making a noise drives should never make.', // DRAFT
    needs: { projects: 1 },
    choices: [
      { label: 'Restore everything from your backup', effect: {}, needsItem: 'backupDrive' },
      { label: 'Pay for an emergency repair', effect: { money: -3 } },
      { label: 'Let it go and start over', effect: { energy: -5 }, loseSkill: 'portfolio' },
    ],
    fact: null, // PICK: no fact fits well.
  },
];
