/*
  Events (PLAN.md section 9; the design document's "Events and Hidden
  Conditions", Version 1.7). They arrive on the watch. The rules for when they
  happen and how likely they are live in src/engine/events.js (read its top).

  College: about two at the end of each year (COLLEGE_EVENTS), and now and then
  one inside an activity, before its roll (ACTIVITY_EVENTS).
  The city: halfway through a round (CAREER_EVENTS): an emergency or
  consequence from round 1, one from the pool from round 2.
  Recurring ones (rent, payday, a debt, family help) are RECURRING_EVENTS.
  Each event happens once a run.

  Event fields:
    sender, lead   who the message is from, and its first line
    type           'random' (the default), 'opportunity', 'consequence', 'emergency',
                   'activity', 'recurring', or a list of them
    tags           what it is about, for the odds (EVENT_TAGS): hidden conditions,
                   finance tiers and skills make tagged events more or less likely
    when           the rule for when it can happen (engine/events.js). Missing = any time.
    facts          fact ids that fit it (facts.js), best first. After the reply the
                   first one not seen yet this run is shown (engine/facts.js); [] = none fits.

  Choice fields:
    effect      what happens (stat and counter names; `energy` is your Energy now,
                `maxEnergy` your capacity; money in $100s)
    roll        optional: { atLeast, attrs, win, lose }: a d6 plus a third of the
                average of attrs; the effect only happens on atLeast or higher
    skill / loseSkill   a skill this reply hands out / takes away. Never shown on the button.
    project     a finished project it gives you: { type, quality } (college.js PROJECTS)
    item        an item it hands you (career.js ITEMS)
    gradeBoost  raises your lowest grade by this much
    needsSkill  the reply only shows if you have this skill (an unlocked reply)
    needsItem   the reply only shows if you own this item
    next        a conversation (Version 1.7): more messages and another choice,
                { lead, choices }. Only rare events have one; they open beside the watch.
    needs       minimum values to pick it (shown greyed with what it needs)
    blockedBy   hidden condition(s) that make it unavailable (blockedText: its own reason)
    addsHidden / clearsHidden   a hidden condition it gives or takes away
    tally       counts toward a hidden condition: { broke: 1 } (data/hidden.js TALLIES)
    failTally   the same, but only when its roll fails
    time        activity events: extra Time the reply costs
    rollBonus   activity events: added to the activity's roll
  All wording is DRAFT.
*/

export const EVENT_TYPES = ['activity', 'random', 'opportunity', 'consequence', 'emergency', 'recurring'];

// What an event can be about. Hidden conditions (data/hidden.js odds), finance
// tiers (creator.js eventOdds) and skills (skills.js eventOdds) change the odds by tag.
export const EVENT_TAGS = {
  money: 'Money trouble and surprise bills',
  aid: 'Help with money (grants, scholarships, a community fund)',
  burnout: 'Exhaustion and too much work',
  academic: 'Grades and warnings',
  deadline: 'Due dates and last-minute work',
  professional: 'Career chances: referrals, mentors, funding',
  recruiter: 'Recruiters and interviews',
  help: 'Someone offering help, or asking for it',
  social: 'Friends and people',
  equipment: 'Laptops, drives and things that break',
  ai: 'Using AI, and explaining your work',
  team: 'Working with a team',
};

// ======================================================================= college: end of year
export const COLLEGE_EVENTS = [
  {
    id: 'groupProject',
    name: 'Group Project From Hell',
    sender: 'Your group',
    lead: 'Four people, one project, and only you have opened the doc.',
    tags: ['team'],
    choices: [
      { label: 'Carry the team', effect: { discipline: 1, energy: -6 } },
      { label: 'Split the work and communicate', effect: { charisma: 1 } },
      { label: 'Run it like a real team', needsSkill: 'leadership', effect: { charisma: 1, discipline: 1 } },
      { label: 'Let it fail and blame them', effect: { energy: 4 }, tally: { broke: 1 } },
    ],
    facts: ['TEAM01', 'TEAM02'],
  },
  {
    id: 'exposureGig',
    name: 'The "Exposure" Gig',
    sender: 'A friend',
    lead: 'They want an app built. They can\'t pay, but it will be "great exposure".',
    choices: [
      { label: "Build a friend's app for free", effect: { money: -1, energy: -4 }, project: { type: 'friendsApp', quality: 'satisfactory' } },
      { label: 'Pick up a shift instead', effect: { money: 2 } },
      { label: 'Talk them into paying something', needsSkill: 'persuasion', effect: { money: 2, energy: -4 }, project: { type: 'friendsApp', quality: 'satisfactory' } },
      { label: 'Say yes, then never start', effect: {}, tally: { broke: 1, delays: 1 } },
    ],
    facts: ['INT03'],
  },
  {
    id: 'aiHomework',
    name: 'AI Wrote My Homework',
    sender: 'Your roommate',
    lead: 'The assignment is due at midnight and the AI could write it in a minute.',
    tags: ['ai'],
    // Weighted up in Version 1.7 so it stays about as common as before the pool grew.
    when: { weight: 3 },
    choices: [
      { label: 'Submit it', effect: { aiShortcuts: 1, energy: 6 } },
      { label: 'Use it to learn, then write it yourself', effect: { knowledge: 1, aiLessons: 1, energy: -3 }, skill: 'aiLiteracy' },
    ],
    facts: ['AI02', 'AI01'],
  },
  {
    id: 'clubFair',
    name: 'Club Recruitment',
    sender: 'The quad',
    lead: 'Fifty tables, free stickers, and someone is yelling about the AI Club.',
    tags: ['social'],
    when: { years: [1, 2] },
    choices: [
      { label: 'Sign up for the AI Club', effect: { charisma: 1, clubs: 1 } },
      { label: 'Run for an officer spot', needsSkill: 'leadership', roll: { atLeast: 4, attrs: ['charisma'], win: 'Elected!', lose: 'You lost by three votes.' }, effect: { charisma: 2, clubs: 1 } },
      { label: 'Walk past and go play games', effect: { energy: 6 } },
    ],
    facts: ['EDU04', 'EDU03'],
  },
  {
    id: 'annoyingProblem',
    name: 'An Annoying Problem',
    sender: 'Yourself',
    lead: 'You copy the same thing by hand every week. There has to be a script for this.',
    choices: [
      { label: 'Automate it', effect: { creativity: 1, energy: -5 }, project: { type: 'weeklyScript', quality: 'satisfactory' }, skill: 'automation' },
      { label: 'Live with it', effect: {} },
    ],
    facts: ['EDU05'],
  },
  {
    id: 'midtermMeltdown',
    name: 'Overwhelming Workload',
    sender: 'Your planner',
    lead: 'Three midterms in two days. Something has to give.',
    tags: ['burnout', 'deadline'],
    choices: [
      { label: 'All-nighters', effect: { maxEnergy: -3 }, gradeBoost: 0.5 },
      { label: 'Make a schedule and stick to it', needsSkill: 'timeManagement', effect: { discipline: 1 }, gradeBoost: 0.5 },
      { label: 'Sleep and take the B', effect: { maxEnergy: 2 }, tally: { rested: 1 } },
    ],
    facts: ['INT01'],
  },
  {
    id: 'coldEmail',
    name: 'Cold Email',
    sender: 'Your outbox',
    lead: 'An alum works at your dream company. Their email is right there.',
    tags: ['professional'],
    choices: [
      { label: 'Message an alum', roll: { atLeast: 3, attrs: ['charisma'], win: 'They wrote back!', lose: 'No reply.' }, effect: { charisma: 2 } },
      { label: 'Ask a contact to introduce you', needsSkill: 'networking', effect: { charisma: 2, experience: 1 } },
      { label: "Don't bother", effect: {} },
    ],
    facts: ['INT06', 'PRO01'],
  },
  {
    id: 'appHasUser',
    name: 'First Real Users',
    sender: 'A stranger',
    lead: 'Someone actually uses your app. They found a bug.',
    type: 'opportunity',
    when: { needs: { projects: 2 } },
    choices: [
      { label: 'Fix their bug and ask for feedback', effect: { users: 1 } },
      { label: 'Polish your portfolio instead', effect: { projects: 1 } },
    ],
    facts: ['PRO02', 'PRO03'],
  },
  {
    id: 'laptopDies',
    name: 'Laptop Dies',
    sender: 'Your laptop',
    lead: 'Black screen. A faint smell. It is gone.',
    tags: ['equipment', 'money'],
    choices: [
      { label: 'Pay for repair', effect: { money: -2 }, tally: { repairs: 1 } },
      { label: 'Fix it yourself', needsSkill: 'computerRepair', effect: { money: -1, experience: 1 }, tally: { repairs: 1 } },
      // Your files are safe in your repository (Version 1.9): no project is lost.
      { label: 'Use the lab computers; your code is in your repository', needsSkill: 'versionControl', effect: { maxEnergy: -3 } },
      // Your project files die with the laptop: the Portfolio skill is lost until you finish another project.
      { label: 'Use the lab computers', effect: { maxEnergy: -3 }, loseSkill: 'portfolio' },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'laptopFan',
    name: 'A New Noise',
    sender: 'Your laptop',
    lead: 'The fan sounds like a small plane now. The battery lasts about an hour.',
    tags: ['equipment'],
    choices: [
      { label: 'Clean it out and replace the battery', effect: { money: -1 }, tally: { repairs: 1 } },
      { label: 'Open it up and clean it yourself', needsSkill: 'computerRepair', effect: { experience: 1 }, tally: { repairs: 1 } },
      { label: 'Ignore it. It still turns on.', effect: {}, tally: { ignoredRepairs: 1 } },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'hackathonWeekend',
    name: 'Hackathon Invitation',
    sender: 'A flyer',
    lead: '36 hours, free energy drinks, and a prize for whatever you can finish.',
    choices: [
      { label: 'Sign up', effect: { money: -1, adaptability: 1, energy: -6 }, project: { type: 'hackathonProject', quality: 'satisfactory' } },
      { label: 'Bring your team and go for the prize', needsSkill: 'teamwork', roll: { atLeast: 4, attrs: ['experience', 'creativity'], win: 'Second place!', lose: 'No prize, but it runs.' }, effect: { money: 2, adaptability: 1, energy: -6 }, project: { type: 'hackathonProject', quality: 'good' } },
      { label: 'Sleep in', effect: { energy: 8 } },
    ],
    facts: ['TEAM04', 'PRO04'],
  },
  {
    id: 'familyCall',
    name: 'A Call From Home',
    sender: 'Home',
    lead: '"You never visit. Are you eating? You sound tired."',
    tags: ['social'],
    choices: [
      { label: 'Go home for the weekend', effect: { money: -1, energy: 12 }, tally: { rested: 1 } },
      { label: 'Stay and catch up on work', effect: { discipline: 1 } },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'textbookPrices',
    name: 'Unexpected Expenses',
    sender: 'The bookstore',
    lead: 'The required edition is new this year. So is the price.',
    tags: ['money'],
    choices: [
      { label: 'Buy it', effect: { money: -2, knowledge: 1 } },
      { label: 'Talk them down to a used copy', needsSkill: 'negotiation', effect: { money: -1, knowledge: 1 } },
      { label: "Share a classmate's copy", effect: { charisma: 1 } },
    ],
    facts: ['INT02'],
  },
  {
    id: 'carRepair',
    name: 'The Bill Nobody Planned For',
    sender: 'Your phone',
    lead: 'The dentist, the phone screen and the bus pass all want money in the same week.',
    tags: ['money'],
    choices: [
      { label: 'Pay it all', effect: { money: -2 } },
      { label: 'Find a cheaper way for each one', needsSkill: 'resourcefulness', effect: { money: -1, adaptability: 1 } },
      { label: 'Put it off until next month', effect: { energy: -5 }, tally: { delays: 1 } },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'makingFriends',
    name: 'Making Friends',
    sender: 'Someone from class',
    lead: '"A few of us are getting food after this. You coming?"',
    tags: ['social'],
    choices: [
      { label: 'Go', effect: { friends: 1, charisma: 1, energy: -2 } },
      { label: 'Too much to do', effect: {} },
    ],
    facts: ['TEAM02'],
  },
  {
    id: 'projectCollab',
    name: 'Project Collaboration',
    sender: 'A classmate',
    lead: '"I saw your project. I have an idea, and I can do the art if you do the code."',
    type: 'opportunity',
    tags: ['team', 'social'],
    when: { needs: { projects: 1 } },
    choices: [
      { label: 'Build it together', effect: { friends: 1, charisma: 1, creativity: 1, energy: -5 }, project: { type: 'prototype', quality: 'satisfactory' } },
      { label: 'Say no for now', effect: {} },
    ],
    facts: ['EDU03', 'TEAM01'],
  },
  {
    id: 'conflictingShift',
    name: 'Conflicting Responsibilities',
    sender: 'Your manager',
    lead: 'They need you for an extra shift on the night of the exam review session.',
    tags: ['money', 'academic'],
    when: { didThisYear: 'cat:employment' },
    choices: [
      { label: 'Go to the review session', effect: { knowledge: 1 }, gradeBoost: 0.5 },
      { label: 'Take the shift', effect: { money: 2, energy: -4 }, tally: { kept: 1 } },
      { label: 'Skip both and sleep', effect: { energy: 8 }, tally: { broke: 1 } },
    ],
    facts: ['INT02', 'INT01'],
  },
  {
    id: 'internshipOffer',
    name: 'Internship Opportunity',
    sender: 'A recruiter',
    lead: 'A summer internship, paid, at a company you have heard of. They liked your work.',
    type: 'opportunity',
    tags: ['professional', 'recruiter'],
    when: { years: [2, 3], needs: { projects: 3 } },
    choices: [
      { label: 'Apply', roll: { atLeast: 4, attrs: ['knowledge', 'experience'], win: 'You got it!', lose: 'They went with someone else.' }, effect: { experience: 2, money: 2 }, blockedBy: ['damagedReputation', 'academicProbation'], blockedText: 'Your application would not get far right now.' },
      { label: 'Spend the summer resting', effect: { energy: 10 }, tally: { rested: 1 } },
    ],
    facts: ['INT04', 'INT05', 'JOB04'],
  },
  {
    id: 'unpaidInternship',
    name: 'Unpaid Internship',
    sender: 'A small studio',
    lead: '"We can\'t pay, but you\'d work on a real product. Twenty hours a week."',
    type: 'opportunity',
    tags: ['professional', 'money'],
    when: { years: [2, 3] },
    choices: [
      { label: 'Take it', effect: { experience: 2, charisma: 1, money: -2, energy: -6 } },
      { label: 'You need a paid job', effect: { money: 2 } },
    ],
    facts: ['INT03'],
  },
  {
    id: 'needGrant',
    name: 'Scholarship Opportunity',
    sender: 'Financial aid office',
    lead: 'There is a grant for students whose families can\'t help. The form is eleven pages.',
    type: 'opportunity',
    tags: ['aid'],
    when: { finance: ['poor', 'workingClass'] },
    choices: [
      { label: 'Fill in all eleven pages', roll: { atLeast: 3, attrs: ['discipline'], win: 'Approved!', lose: 'Missing a signature. Denied.' }, effect: { money: 4 } },
      { label: 'Later', effect: {}, tally: { delays: 1 } },
    ],
    facts: ['EDU01'],
  },

  // ------------------------------------------------ conversations (Version 1.7, after review)
  // Rare events where a reply leads to more messages and another choice (`next`).
  // They open beside the watch (src/ui/watchSide.js). All DRAFT.
  {
    id: 'groupChat',
    name: 'The Group Chat',
    sender: 'Your project group',
    lead: 'It is 11 PM. "guys the demo is tomorrow and nothing works"',
    tags: ['team', 'social'],
    when: { weight: 0.6 },
    choices: [
      {
        label: 'Hop on a call and fix it together', effect: { energy: -4 },
        next: {
          lead: '"ok it runs now. but the login is broken." Also, Sam has not said a word all week.',
          choices: [
            { label: 'Message Sam on their own', effect: { charisma: 1, friends: 1 }, tally: { kept: 1 } },
            { label: "Do Sam's part yourself", effect: { discipline: 1, energy: -4 } },
            { label: 'Complain about Sam in the chat', effect: { charisma: -1 } },
          ],
        },
      },
      {
        label: 'Mute the chat until morning', effect: { energy: 4 },
        next: {
          lead: 'Morning. 63 unread messages. The last one says "where are you??"',
          choices: [
            { label: 'Apologize and take the slides', effect: { discipline: 1, energy: -3 }, tally: { kept: 1 } },
            { label: 'Show up and say nothing', effect: {}, tally: { broke: 1 } },
          ],
        },
      },
    ],
    facts: ['TEAM02', 'TEAM01'],
  },
  {
    id: 'advisorMeeting',
    name: 'The Advisor Meeting',
    sender: 'Your advisor',
    lead: '"Come in, sit down. So. What do you actually want to do after this?"',
    tags: ['academic', 'professional'],
    when: { years: [2, 3], weight: 0.6 },
    choices: [
      {
        label: '"Work as a developer."', effect: {},
        next: {
          lead: '"Good. What have you built so far that shows it?"',
          choices: [
            { label: 'Show your projects', needs: { projects: 2 }, effect: { charisma: 1, experience: 1 } },
            { label: '"Nothing yet."', effect: { creativity: 1 } },
            { label: 'Map out every class until graduation', effect: { discipline: 1 }, skill: 'academicPlanning' },
          ],
        },
      },
      {
        label: '"Honestly, I don\'t know."', effect: {},
        next: {
          lead: '"That is more common than you think. Want me to put you in touch with an alum who went through the same thing?"',
          choices: [
            { label: 'Yes, please', effect: { charisma: 1, friends: 1 } },
            { label: 'Not yet', effect: {} },
          ],
        },
      },
    ],
    facts: ['EDU03', 'JOB04', 'EDU01'],
  },
  {
    id: 'dormStartup',
    name: 'The Dorm Startup',
    sender: 'Your roommate',
    lead: 'Your roommate has an app idea. "It is like a calendar, but for your friends." They want a co-founder.',
    type: 'opportunity',
    tags: ['professional', 'team'],
    when: { years: [2, 3, 4], needs: { projects: 2 }, weight: 0.6 },
    choices: [
      {
        label: 'Hear them out', effect: {},
        next: {
          lead: '"I have no code and no money. But I have a pitch deck with nine slides." They want you on it this weekend.',
          choices: [
            { label: 'Build a prototype with them', effect: { creativity: 1, energy: -6 }, project: { type: 'prototype', quality: 'satisfactory' } },
            { label: 'Help shape the idea, then step back', effect: { charisma: 1 } },
            { label: 'Say it is not for you', effect: {} },
          ],
        },
      },
      { label: 'Not interested', effect: {} },
    ],
    facts: ['PRO03', 'GAME03'],
  },

  // ------------------------------------------------ consequences: these arrive because of what you did
  {
    id: 'probationMeeting',
    name: 'Academic Probation',
    sender: 'Your advisor',
    lead: 'Your GPA is under 2.0. If it is still there after Senior year, you do not graduate. Paid internships will not take you until it is back up.',
    type: 'consequence',
    tags: ['academic'],
    when: { hasHidden: 'academicProbation' },
    choices: [
      { label: 'Sign up for tutoring', effect: { knowledge: 1, energy: -6 }, gradeBoost: 1 },
      { label: 'Promise to do better', effect: { discipline: 1 } },
    ],
    facts: ['EDU01', 'INT01'],
  },
  {
    id: 'academicWarning',
    name: 'Academic Warning',
    sender: 'Your professor',
    lead: '"You\'ve missed three classes and the last quiz. Is everything all right?"',
    type: 'consequence',
    tags: ['academic'],
    when: { hasHidden: 'academicNeglect', below: { gpa: 2.75 } },
    choices: [
      { label: 'Go to office hours and catch up', effect: { knowledge: 1, energy: -4 }, clearsHidden: 'academicNeglect' },
      { label: '"Everything is fine."', effect: {}, tally: { delays: 1 } },
    ],
    facts: ['INT01'],
  },
  {
    id: 'burnout',
    name: 'Running on Empty',
    sender: 'Your body',
    lead: 'You fell asleep in the library. Twice. Today.',
    type: 'consequence',
    tags: ['burnout'],
    when: { below: { energy: 8 } },
    choices: [
      { label: 'Take the weekend off', effect: { energy: 15 }, tally: { rested: 1 } },
      { label: 'Use what you know about stress', needsSkill: 'stressManagement', effect: { energy: 12, discipline: 1 }, tally: { rested: 1 } },
      { label: 'Push through', effect: { discipline: 1, maxEnergy: -4 }, blockedBy: 'overworking', blockedText: 'You already are. That is the problem.' },
    ],
    facts: ['GAME05'],
  },
  {
    id: 'burnoutWarningCollege',
    name: 'Burnout Warning',
    sender: 'Your roommate',
    lead: '"You worked every night this month. When did you last do nothing?"',
    type: 'consequence',
    tags: ['burnout'],
    when: { hasHidden: 'overworking', years: [2, 3, 4] },
    choices: [
      { label: 'Take a real break', effect: { energy: 12 }, tally: { rested: 1 } },
      { label: '"Next month."', effect: { discipline: 1, maxEnergy: -3 } },
    ],
    facts: ['GAME05'],
  },
  {
    id: 'explainThisLine',
    name: 'Explain This Line',
    sender: 'Your TA',
    lead: '"Walk me through line 42. Why does it do that?" It is your code. In theory.',
    type: 'consequence',
    tags: ['ai'],
    when: { hasHidden: 'aiDependency' },
    choices: [
      { label: 'Walk them through it', blockedBy: 'aiDependency', effect: { knowledge: 1 } },
      { label: 'Admit the AI wrote it and redo it yourself', effect: { knowledge: 1, energy: -6 }, tally: { aiRedone: 1 } },
      { label: '"I\'ll explain next week."', effect: {}, tally: { delays: 1 } },
    ],
    facts: ['AI03', 'AI01'],
  },
  {
    id: 'eatingAlone',
    name: 'Lunch for One',
    sender: 'The dining hall',
    lead: 'Every table is full of people who already know each other. One has a free seat.',
    type: 'consequence',
    tags: ['social'],
    when: { hasHidden: 'socialIsolation' },
    choices: [
      { label: 'Ask if you can sit there', roll: { atLeast: 3, attrs: ['charisma'], win: 'They make room.', lose: 'It is saved. Awkward.' }, effect: { friends: 1, charisma: 1 } },
      { label: 'Headphones in, eat fast', effect: {} },
    ],
    facts: ['TEAM02'],
  },
  {
    id: 'nightBefore',
    name: 'The Night Before',
    sender: 'Your calendar',
    lead: 'The project you had three weeks for is due at 9 AM. You have started the title page.',
    type: 'consequence',
    tags: ['deadline'],
    when: { hasHidden: 'procrastination', years: [2, 3, 4] },
    choices: [
      { label: 'All-nighter', effect: { maxEnergy: -2, discipline: 1 } },
      { label: 'Ask for an extension', roll: { atLeast: 4, attrs: ['charisma'], win: 'Two more days.', lose: '"No."' }, effect: { energy: 4 }, tally: { delays: 1 } },
      { label: 'Start the next one the day it is assigned', blockedBy: 'procrastination', effect: { discipline: 2 } },
    ],
    facts: ['TEAM04'],
  },
  {
    id: 'wordGetsAroundCollege',
    name: 'Word Gets Around',
    sender: 'A club officer',
    lead: '"Someone said you bailed on your last group. We\'re picking teams for the showcase."',
    type: 'consequence',
    tags: ['team'],
    when: { hasHidden: 'damagedReputation' },
    choices: [
      { label: 'Own it and promise to deliver', effect: { charisma: 1, energy: -4 }, tally: { kept: 1 } },
      { label: '"That wasn\'t my fault."', effect: { charisma: -1 } },
    ],
    facts: ['TEAM01'],
  },
  {
    id: 'scholarship',
    name: "Dean's List",
    sender: "The dean's office",
    lead: 'Your grades put you on the list. There is a small scholarship you could apply for.',
    type: ['consequence', 'opportunity'],
    tags: ['aid', 'academic'],
    when: { needs: { gpa: 3.5, classesPassed: 3 } },
    choices: [
      { label: 'Apply', roll: { atLeast: 3, win: 'You got it!', lose: 'Not this year.' }, effect: { money: 4 } },
      { label: 'No time for forms', effect: { energy: 4 } },
    ],
    facts: ['EDU01'],
  },
  {
    id: 'professorOffer',
    name: 'Office Hours',
    sender: 'A professor',
    lead: '"You did well in my class. What are you planning to do with it?"',
    type: 'opportunity',
    tags: ['professional'],
    when: { needs: { classesPassed: 3 } },
    choices: [
      { label: 'Ask for a recommendation', effect: { charisma: 2 }, blockedBy: 'damagedReputation' },
      { label: 'Ask to help with their research', effect: { knowledge: 1, experience: 1, energy: -4 } },
    ],
    facts: ['EDU03', 'EDU02'],
  },
];

// ======================================================================= college: inside an activity
// After you pick it, before its roll. All DRAFT.
export const ACTIVITY_EVENTS = [
  {
    id: 'upcomingExam',
    name: 'Upcoming Examination',
    sender: 'The syllabus',
    lead: 'The exam is on Friday. It is worth a third of the grade.',
    type: 'activity',
    tags: ['academic', 'deadline'],
    when: { category: 'classes' },
    choices: [
      { label: 'Study for the examination', time: 1, rollBonus: 1, effect: {}, blockedBy: 'procrastination' },
      { label: 'Continue without extra studying', effect: {} },
      { label: 'Form a study group', needsSkill: 'teamwork', rollBonus: 1, effect: { friends: 1 } },
    ],
    facts: ['EDU02', 'JOB05'],
  },
  {
    id: 'aiAssignment',
    name: 'The Big Assignment',
    sender: 'Your laptop',
    lead: 'It is due tomorrow. The AI could write all of it right now.',
    type: 'activity',
    tags: ['ai'],
    when: { category: 'classes', weight: 1.5 },
    choices: [
      { label: 'Let AI do it', rollBonus: 2, effect: { aiShortcuts: 1 } },
      { label: 'Do it yourself', effect: {} },
    ],
    facts: ['AI01', 'AI02'],
  },
  {
    id: 'popQuiz',
    name: 'Pop Quiz',
    sender: 'Your professor',
    lead: '"Phones away. This one counts."',
    type: 'activity',
    tags: ['academic'],
    when: { category: 'classes' },
    choices: [
      { label: 'Stay calm and work through it', roll: { atLeast: 4, attrs: ['knowledge'], win: 'You knew this.', lose: 'Blank. Total blank.' }, rollBonus: 1, effect: {} },
      { label: 'Guess and move on', effect: {} },
      { label: 'Check it twice', needsSkill: 'attentionToDetail', rollBonus: 1, effect: {} },
      { label: 'Answer what you can, bluff the rest with style', needsSkill: 'improvisation', rollBonus: 1, effect: { adaptability: 1 } },
    ],
    facts: ['EDU02'],
  },
  {
    id: 'clubNeedsYou',
    name: 'Someone Has To',
    sender: 'The club president',
    lead: '"We need someone to run the next meeting. Anyone?"',
    type: 'activity',
    tags: ['team'],
    when: { category: 'clubs' },
    choices: [
      { label: 'Raise your hand', rollBonus: 2, effect: { energy: -3 }, tally: { kept: 1 } },
      { label: 'Study your shoes', effect: {} },
    ],
    facts: ['TEAM01', 'EDU03'],
  },
  {
    id: 'oneMoreFeature',
    name: 'One More Feature',
    sender: 'Your own brain',
    lead: 'It works. But it would be so much better with one more thing.',
    type: 'activity',
    tags: ['deadline'],
    when: { category: 'projects' },
    choices: [
      { label: 'Stay up and polish it', rollBonus: 2, effect: { energy: -6 } },
      { label: 'Ship what you have', effect: {} },
    ],
    facts: ['PRO02'],
  },
  {
    id: 'firstDay',
    name: 'First Day',
    sender: 'Your new team lead',
    lead: '"Here is the codebase. Shout if you get stuck." It has 4,000 files.',
    type: 'activity',
    tags: ['team'],
    when: { category: 'internships' },
    choices: [
      { label: 'Ask a lot of questions', rollBonus: 1, effect: {} },
      { label: 'Figure it out alone', effect: { adaptability: 1, energy: -4 } },
    ],
    facts: ['DEV05', 'DEV03'],
  },
  {
    id: 'codeReview',
    name: 'Your First Code Review',
    sender: 'A senior developer',
    lead: '"Can you walk me through why you did it this way?"',
    type: 'activity',
    tags: ['ai', 'team'],
    when: { category: 'internships' },
    choices: [
      { label: 'Walk them through it', rollBonus: 2, effect: {}, blockedBy: 'aiDependency' },
      { label: 'Take the notes and fix it', effect: { knowledge: 1 }, skill: 'codeReview' },
    ],
    facts: ['DEV03', 'TEAM01'],
  },
  {
    id: 'shiftSwap',
    name: 'Cover for Me?',
    sender: 'A coworker',
    lead: '"My kid is sick. Can you take my shift tonight? I owe you."',
    type: 'activity',
    tags: ['help'],
    when: { category: 'employment' },
    choices: [
      { label: 'Cover the shift', effect: { money: 1, energy: -4, friends: 1 }, tally: { kept: 1 } },
      { label: 'Sorry, you can\'t', effect: {} },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'partyInvite',
    name: 'One More Hour?',
    sender: 'Your friends',
    lead: '"Stay! It\'s only eleven." You have a class at eight.',
    type: 'activity',
    tags: ['social'],
    when: { category: 'socialize' },
    choices: [
      { label: 'Stay', rollBonus: 1, effect: { energy: -4 } },
      { label: 'Go home and sleep', effect: { energy: 3 } },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
];

// ======================================================================= the city (career)
export const CAREER_EVENTS = [
  // ------------------------------------------------ the pool
  {
    id: 'recruiterSpam',
    name: 'Recruiter Message',
    sender: 'A recruiter',
    lead: 'Your inbox has nine messages about a "rockstar ninja" role. One of them looks real.',
    type: 'opportunity',
    tags: ['recruiter'],
    when: { needs: { projects: 1 } },
    choices: [
      { label: 'Reply politely', effect: { charisma: 1 } },
      { label: 'Ask for an informational call', needsSkill: 'networking', effect: { charisma: 1, knowledge: 1 } },
      { label: 'Ignore it', effect: { energy: 5 } },
    ],
    facts: ['JOB04', 'JOB05'],
  },
  {
    id: 'vibeCodedHotfix',
    name: 'Vibe-Coded Hotfix',
    sender: 'Your team lead',
    lead: 'Production is broken and the AI just wrote a fix in four seconds. Nobody has tested it.',
    tags: ['ai'],
    when: { employed: true, weight: 2 },
    choices: [
      { label: 'Ship the AI patch untested', effect: { energy: 8, aiShortcuts: 1 } },
      { label: 'Write tests first', effect: { knowledge: 1, aiLessons: 1, energy: -5 }, skill: 'aiLiteracy' },
    ],
    facts: ['AI05', 'AI04'],
  },
  {
    id: 'standupRunsLong',
    name: 'Standup Runs Long',
    sender: 'The standup',
    lead: 'The 15-minute standup is on minute 40. Someone is sharing their screen again.',
    tags: ['team'],
    when: { employed: true },
    choices: [
      { label: 'Speak up to get it on track', effect: { charisma: 1 } },
      { label: 'Turn it into a joke that ends the meeting', needsSkill: 'improvisation', effect: { charisma: 1, energy: 5 } },
      { label: 'Zone out', effect: { energy: 5 } },
    ],
    facts: ['DEV05', 'TEAM02'],
  },
  {
    id: 'learnTheStack',
    name: 'New Technology',
    sender: 'Your manager',
    lead: 'The team is switching frameworks on Monday. You have one weekend.',
    when: { employed: true },
    choices: [
      { label: 'Spend the weekend learning', effect: { adaptability: 1, energy: -5 } },
      { label: 'Learn it fast, it is what you do', needsSkill: 'quickLearner', effect: { adaptability: 1, knowledge: 1, energy: -3 } },
      { label: 'Rest', effect: { energy: 10 }, tally: { rested: 1 } },
    ],
    facts: ['PRO04', 'PRO05'],
  },
  {
    id: 'spreadsheet',
    name: 'The Spreadsheet',
    sender: 'The producer',
    lead: 'There is a spreadsheet. It has 40 tabs. It needs a developer.',
    when: { employed: true },
    choices: [
      { label: 'Help balance the numbers', effect: { experience: 1 }, tally: { kept: 1 } },
      { label: '"Not my job"', effect: { charisma: -1 } },
    ],
    facts: ['GAME04'],
  },
  {
    id: 'layoffRumors',
    name: 'Layoff Rumors',
    sender: 'Group chat',
    lead: 'Someone saw a calendar invite called "Org Update". Everyone is whispering.',
    when: { employed: true },
    choices: [
      { label: 'Update your portfolio', effect: { projects: 1 } },
      { label: 'Volunteer to help with whatever comes next', needsSkill: 'improvisation', effect: { adaptability: 1, experience: 1 } },
      { label: 'Doomscroll', effect: { energy: -5 } },
    ],
    facts: ['JOB03'],
  },
  {
    id: 'raiseOrVisible',
    name: 'Raise or Stay Visible',
    sender: 'Your manager',
    lead: 'Review season. You can push for money or for a spotlight project.',
    tags: ['professional'],
    when: { employed: true },
    choices: [
      { label: 'Negotiate', effect: { money: 3 } },
      { label: 'Negotiate like you mean it', needsSkill: 'negotiation', effect: { money: 4 } },
      { label: 'Argue for both, and get both', needsSkill: 'persuasion', effect: { money: 2, charisma: 1 } },
      { label: 'Take the high-profile project', effect: { charisma: 1 } },
    ],
    facts: ['JOB01', 'JOB02'],
  },
  {
    id: 'driveFails',
    name: 'Computer Failure',
    sender: 'Your laptop',
    lead: 'Click. Click. Click. The drive with all your projects on it is making a noise drives should never make.',
    tags: ['equipment', 'money'],
    when: { needs: { projects: 1 } },
    choices: [
      { label: 'Restore everything from your backup', effect: {}, needsItem: 'backupDrive', tally: { repairs: 1 } },
      { label: 'Clone your repositories onto a new drive', needsSkill: 'versionControl', effect: { money: -1 }, tally: { repairs: 1 } },
      { label: 'Pay for an emergency repair', effect: { money: -3 }, tally: { repairs: 1 } },
      { label: 'Let it go and start over', effect: { energy: -5 }, loseSkill: 'portfolio' },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'laptopHot',
    name: 'Too Hot to Touch',
    sender: 'Your laptop',
    lead: 'It shuts itself off whenever you open more than two tabs.',
    tags: ['equipment'],
    choices: [
      { label: 'Get it serviced', effect: { money: -1 }, tally: { repairs: 1 } },
      { label: 'Open it up and replace the thermal paste', needsSkill: 'computerRepair', effect: { experience: 1 }, tally: { repairs: 1 } },
      { label: 'Put it on a cold drink can and carry on', effect: {}, tally: { ignoredRepairs: 1 } },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'friendInNeed',
    name: 'A Friend in Need',
    sender: 'A friend',
    lead: '"I hate asking. My rent is short this month. Could you spare $200?"',
    tags: ['help', 'social'],
    when: { needs: { friends: 1 } },
    choices: [
      { label: 'Lend it', effect: { money: -2, charisma: 1, friends: 1 } },
      { label: 'Help them find a gig instead', needsSkill: 'emotionalIntelligence', effect: { charisma: 1 } },
      { label: "You can't right now", effect: {} },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'recommendation',
    name: 'Professional Recommendation',
    sender: 'Someone you met',
    lead: '"There\'s an opening on my old team. Want me to put your name in?"',
    type: 'opportunity',
    tags: ['professional'],
    when: { needs: { charisma: 4 } },
    choices: [
      { label: 'Yes, please', effect: { charisma: 1, experience: 1 }, blockedBy: 'damagedReputation' },
      { label: 'Not right now', effect: {} },
    ],
    facts: ['INT06'],
  },
  {
    id: 'interviewInvite',
    name: 'Interview Invitation',
    sender: 'A hiring manager',
    lead: '"Thanks for applying. Can you do a technical interview on Thursday?"',
    type: 'opportunity',
    tags: ['recruiter'],
    when: { rounds: [2] },
    choices: [
      { label: 'Practice with old interview questions', effect: { knowledge: 1, energy: -5 }, skill: 'interviewPreparation' },
      { label: 'Walk through your own projects out loud', needs: { projects: 2 }, blockedBy: 'aiDependency', effect: { experience: 1, charisma: 1 } },
      { label: 'Wing it', effect: { energy: 5 } },
    ],
    facts: ['JOB05', 'EDU02'],
  },
  {
    id: 'freelanceGig',
    name: 'Freelance Opportunity',
    sender: 'A local bakery',
    lead: '"Our website shows prices from 2014. Could you fix it this weekend? We pay."',
    type: 'opportunity',
    tags: ['money'],
    when: { needs: { knowledge: 3 } },
    choices: [
      { label: 'Take the job', roll: { atLeast: 4, attrs: ['knowledge', 'experience'], win: 'They love it.', lose: 'It broke on their phones. They didn\'t pay.' }, effect: { money: 3, energy: -6 }, tally: { kept: 1 }, failTally: { broke: 1 } },
      { label: 'You need the weekend', effect: { energy: 6 } },
    ],
    facts: ['DEV02'],
  },
  {
    id: 'overtime',
    name: 'Unexpected Overtime',
    sender: 'Your manager',
    lead: '"Launch slipped. Can you stay late every night this week? We\'ll notice."',
    tags: ['burnout'],
    when: { employed: true },
    choices: [
      { label: 'Stay late', effect: { money: 2, experience: 1, energy: -8 }, tally: { kept: 1 } },
      { label: 'Stay two nights, then go home', effect: { money: 1, energy: -4 } },
      { label: 'Go home on time', effect: {}, blockedBy: 'overworking' },
    ],
    facts: ['GAME05', 'TEAM03'],
  },
  {
    id: 'disagreement',
    name: 'Workplace Disagreement',
    sender: 'A coworker',
    lead: '"Your pull request undoes my whole refactor. Did you even read it?"',
    tags: ['team'],
    when: { employed: true },
    choices: [
      { label: 'Talk it through', roll: { atLeast: 4, attrs: ['charisma'], win: 'You find a middle way.', lose: 'It got heated.' }, effect: { charisma: 1, experience: 1 } },
      { label: 'Listen first, then explain', needsSkill: 'emotionalIntelligence', effect: { charisma: 2 } },
      { label: 'Show them why both changes can live together', needsSkill: 'persuasion', effect: { charisma: 1, experience: 1 }, tally: { kept: 1 } },
      { label: 'Take it to the manager', effect: { experience: 1, charisma: -1 } },
    ],
    facts: ['TEAM01', 'DEV01'],
  },
  {
    id: 'userComplaints',
    name: 'User Complaints',
    sender: 'Your app store page',
    lead: '"One star. Crashes when I open it. Fix your app." Twelve people agree.',
    tags: ['deadline'],
    when: { needs: { users: 1 } },
    choices: [
      { label: 'Fix it tonight', effect: { experience: 1, energy: -5 }, tally: { kept: 1 } },
      { label: 'Reply and ask for details', effect: { charisma: 1 } },
      { label: 'Ignore them', effect: { users: -1 } },
    ],
    facts: ['PRO02', 'DEV03'],
  },
  {
    id: 'scopeCreepEvent',
    name: 'Scope Creep',
    sender: 'The client',
    lead: '"Small thing: can it also do payments? And a chat? By Friday?"',
    tags: ['deadline'],
    when: { employed: true },
    choices: [
      { label: 'Push back politely', roll: { atLeast: 4, attrs: ['charisma', 'discipline'], win: 'Friday stays Friday.', lose: 'They went over your head.' }, effect: { discipline: 1 }, skill: 'scopeManagement' },
      { label: 'Say yes to everything', effect: { experience: 1, energy: -7 } },
      { label: 'Say yes and hope', effect: {}, tally: { delays: 1, broke: 1 } },
    ],
    facts: ['TEAM04', 'DEV01'],
  },
  {
    id: 'recognition',
    name: 'Professional Recognition',
    sender: 'Your manager',
    lead: '"The whole team saw what you did on that last one. Want to present it at the all-hands?"',
    type: 'opportunity',
    tags: ['professional'],
    when: { hasSkill: 'employerRecognition' },
    choices: [
      { label: 'Present it', effect: { charisma: 2, energy: -3 } },
      { label: 'Let the work speak for itself', effect: { experience: 1 } },
    ],
    facts: ['JOB01', 'JOB02'],
  },
  {
    id: 'projectFunding',
    name: 'Project Funding',
    sender: 'A small fund',
    lead: '"We back small games and tools. Send us a demo and a one-page pitch."',
    type: 'opportunity',
    tags: ['professional', 'money'],
    when: { needs: { projects: 4 } },
    choices: [
      { label: 'Pitch it', roll: { atLeast: 4, attrs: ['creativity', 'charisma'], win: 'Funded!', lose: '"Not a fit for us right now."' }, effect: { money: 4, creativity: 1 }, blockedBy: 'damagedReputation', skill: 'entrepreneurship' },
      { label: 'Keep it a side project', effect: { creativity: 1 } },
    ],
    facts: ['PRO03', 'GAME03'],
  },
  {
    id: 'networkingOpp',
    name: 'Networking Opportunity',
    sender: 'A meetup page',
    lead: 'A developer meetup tonight, two streets away. Free pizza, a talk on testing.',
    type: 'opportunity',
    tags: ['professional', 'social'],
    when: { needs: { charisma: 2 } },
    choices: [
      { label: 'Go', effect: { charisma: 1, friends: 1, energy: -4 } },
      { label: 'Work the room', needsSkill: 'networking', effect: { charisma: 2, friends: 1, energy: -4 } },
      { label: 'Stay in', effect: { energy: 5 } },
    ],
    facts: ['INT06', 'TEAM02'],
  },
  {
    id: 'workMentor',
    name: 'Workplace Mentorship',
    sender: 'A senior developer',
    lead: '"I remember being new. Want to grab a coffee every couple of weeks?"',
    type: 'opportunity',
    tags: ['professional', 'help'],
    when: { employed: true },
    choices: [
      { label: 'Yes', effect: { knowledge: 1 }, item: 'mentorCall', skill: 'professionalMentor' },
      { label: 'You are fine on your own', effect: {} },
    ],
    facts: ['INT06', 'DEV05'],
  },
  {
    id: 'surpriseBill',
    name: 'Surprise Bill',
    sender: 'Your mailbox',
    lead: 'The heating bill is three times what it was last month.',
    tags: ['money'],
    choices: [
      { label: 'Pay it', effect: { money: -2 } },
      { label: 'Set up a payment plan and seal the windows', needsSkill: 'resourcefulness', effect: { money: -1, adaptability: 1 } },
      { label: 'Call and dispute it', roll: { atLeast: 4, attrs: ['charisma'], win: 'They fixed the meter reading.', lose: 'On hold for an hour, then the same bill.' }, effect: { charisma: 1 } },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'communityFund',
    name: 'Community Fund',
    sender: 'Community Center',
    lead: '"We have a small fund for people just starting out. You qualify. Want the form?"',
    type: 'opportunity',
    tags: ['aid'],
    when: { finance: ['poor', 'workingClass'] },
    choices: [
      { label: 'Fill it in', effect: { money: 3 } },
      { label: 'Someone else needs it more', effect: { charisma: 1 } },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },

  // ------------------------------------------------ the city's places (likelier right after you were there)
  {
    id: 'overheardPitch',
    name: 'Overheard at the Café',
    sender: 'Maya, Café',
    lead: '"The two at the corner table are founders. They just said they need someone who can code."',
    type: 'opportunity',
    tags: ['professional', 'social'],
    when: { places: ['cafe'], needs: { charisma: 2 } },
    choices: [
      { label: 'Introduce yourself', roll: { atLeast: 4, attrs: ['charisma'], win: 'They take your number.', lose: 'They are polite. Very polite.' }, effect: { charisma: 1, experience: 1 } },
      { label: 'Finish your coffee', effect: { energy: 3 } },
    ],
    facts: ['INT06', 'PRO01'],
  },
  {
    id: 'quietHours',
    name: 'Rebuild It Without AI',
    sender: 'Mr. Okafor, Library',
    lead: '"I see you in here asking the chatbot everything. Want the book that explains it instead?"',
    tags: ['ai'],
    when: { places: ['library'], hasHidden: 'aiDependency' },
    choices: [
      { label: 'Take the book and work it out yourself', effect: { knowledge: 1, energy: -5 }, tally: { aiRedone: 1 } },
      { label: '"The chatbot is faster."', effect: { aiShortcuts: 1 } },
    ],
    facts: ['AI01', 'AI03'],
  },
  {
    id: 'gymSpotter',
    name: 'Need a Spot?',
    sender: 'Coach Reyes, Gym',
    lead: '"You\'re here every week now. Want a real plan instead of guessing?"',
    type: 'opportunity',
    tags: ['help'],
    when: { places: ['gym'], needs: { discipline: 2 } },
    choices: [
      { label: 'Follow the plan', effect: { discipline: 1, maxEnergy: 2 } },
      { label: 'Guessing works fine', effect: {} },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'openCritique',
    name: 'Open Critique Night',
    sender: 'Creative Studio',
    lead: 'Everyone puts their work on the wall and strangers tell them what is wrong with it.',
    tags: ['social'],
    when: { places: ['studio'] },
    choices: [
      { label: 'Put yours up', roll: { atLeast: 3, attrs: ['creativity'], win: 'Hard notes, good notes.', lose: 'Ouch.' }, effect: { creativity: 2 } },
      { label: 'Just watch', effect: { creativity: 1 } },
    ],
    facts: ['GAME04', 'GAME02'],
  },
  {
    id: 'volunteerShortage',
    name: 'Short-Handed',
    sender: 'Community Center',
    lead: '"Two volunteers didn\'t show. Could you run the kids\' coding club this afternoon?"',
    tags: ['help', 'social'],
    when: { places: ['community'] },
    choices: [
      { label: 'Run it', effect: { charisma: 1, adaptability: 1, energy: -4 }, tally: { kept: 1 } },
      { label: 'You have plans', effect: {} },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'clearanceSale',
    name: 'Open-Box Deal',
    sender: 'Priya, Electronics Store',
    lead: '"Someone returned a mechanical keyboard. Not a scratch. Half price, today only."',
    type: 'opportunity',
    tags: ['equipment', 'money'],
    when: { places: ['electronics'], lacksItem: 'mechanicalKeyboard' },
    choices: [
      { label: 'Buy it for $300', effect: { money: -3 }, item: 'mechanicalKeyboard' },
      { label: 'Haggle it down', needsSkill: 'bargaining', effect: { money: -2 }, item: 'mechanicalKeyboard' },
      { label: 'Not today', effect: {} },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'tuneUp',
    name: 'Free Tune-Up',
    sender: 'Priya, Electronics Store',
    lead: '"Your laptop sounds awful. Leave it with me for an hour and I\'ll clean it out."',
    type: 'consequence',
    tags: ['equipment'],
    when: { places: ['electronics'], hasHidden: 'neglectedMaintenance', didThisRound: 'place:electronics' },
    choices: [
      { label: 'Leave it with her', effect: { money: -1 }, tally: { repairs: 1 } },
      { label: 'It\'s fine', effect: {}, tally: { ignoredRepairs: 1 } },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'jobFair',
    name: 'Job Fair',
    sender: 'Ms. Alvarez, Career Center',
    lead: '"Twenty companies in the hall downstairs. Even with a job, it pays to know who is hiring."',
    type: 'opportunity',
    tags: ['recruiter', 'professional'],
    when: { places: ['careerCenter'], needs: { charisma: 2 } },
    choices: [
      { label: 'Work the hall', effect: { charisma: 1, energy: -4 } },
      { label: 'Lead with your best project', needs: { projects: 3 }, effect: { charisma: 1, experience: 1, energy: -4 } },
    ],
    facts: ['JOB03', 'JOB04'],
  },
  {
    id: 'dinnerRush',
    name: 'Dinner Rush',
    sender: 'Restaurant',
    lead: 'The owner is drowning. "You! Can you run food for an hour? Dinner\'s on me."',
    tags: ['help'],
    when: { places: ['restaurant'] },
    choices: [
      { label: 'Grab a tray', effect: { energy: 6, adaptability: 1 } },
      { label: 'Wave and leave', effect: {} },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'noShowShift',
    name: 'The No-Show',
    sender: 'Employment Agency',
    lead: '"The client is furious: the temp you replaced never came back. Can you finish their week?"',
    tags: ['money'],
    when: { places: ['agency'] },
    choices: [
      { label: 'Finish the week', effect: { money: 2, energy: -6 }, tally: { kept: 1 } },
      { label: 'One day only', effect: { money: 1, energy: -2 } },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'gigPlatform',
    name: 'The App Changed Its Rules',
    sender: 'Your gig app',
    lead: 'The gig app cut its rates by a third. Your Side Hustle just got worse.',
    tags: ['money'],
    when: { hasSkill: 'sideHustle' },
    choices: [
      { label: 'Find your own clients', roll: { atLeast: 4, attrs: ['charisma', 'discipline'], win: 'Two regulars already.', lose: 'Nobody bit.' }, effect: { money: 2, charisma: 1 } },
      { label: 'Put up with it', effect: {} },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'pairProgramming',
    name: 'Pair With Me?',
    sender: 'A teammate',
    lead: '"I\'m stuck on this bug. Want to pair for an hour?"',
    tags: ['team', 'help'],
    when: { hasSkill: 'teamwork', employed: true },
    choices: [
      { label: 'Pair up', effect: { experience: 1, charisma: 1, energy: -3 } },
      { label: 'Send them a link to the docs', effect: {} },
    ],
    facts: ['TEAM01', 'DEV03'],
  },

  // ------------------------------------------------ conversations (Version 1.7, after review)
  {
    id: 'screeningCall',
    name: 'The Screening Call',
    sender: 'A recruiter',
    lead: 'Your phone rings. "Hi! Do you have fifteen minutes? I have a role that might be a fit."',
    type: 'opportunity',
    tags: ['recruiter', 'professional'],
    when: { needs: { charisma: 2 }, weight: 0.6 },
    choices: [
      {
        label: 'Take the call', effect: {},
        next: {
          lead: '"Great. Tell me about a project you are proud of."',
          choices: [
            {
              label: 'Walk them through your best project', needs: { projects: 3 }, effect: { charisma: 1 },
              next: {
                lead: '"Love it. Last question: what are you hoping to earn?"',
                choices: [
                  { label: 'Ask what the range is first', needsSkill: 'negotiation', effect: { charisma: 2 } },
                  { label: 'Name a fair number', effect: { charisma: 1 } },
                  { label: '"Whatever is standard."', effect: {} },
                ],
              },
            },
            { label: 'Talk about your degree', effect: {} },
          ],
        },
      },
      { label: 'Ask them to email instead', effect: {} },
    ],
    facts: ['JOB04', 'PRO01'],
  },
  {
    id: 'clientCall',
    name: 'The Client Changes Their Mind',
    sender: 'A client',
    lead: '"We love the site! Small thing: can it take orders too? By Monday?"',
    tags: ['deadline', 'money'],
    when: { employed: true, weight: 0.6 },
    choices: [
      {
        label: 'Ask what they can pay for it', effect: {},
        next: {
          lead: '"Pay? I thought it was a small thing." There is a long pause.',
          choices: [
            { label: 'Explain what it takes and quote a price', roll: { atLeast: 4, attrs: ['charisma'], win: '"Okay. That is fair."', lose: '"We will find someone else."' }, effect: { money: 3, charisma: 1 }, skill: 'scopeManagement' },
            { label: 'Do it for free, this once', effect: { experience: 1, energy: -6 }, tally: { kept: 1 } },
            { label: 'Say no', effect: {} },
          ],
        },
      },
      { label: 'Say yes and figure it out', effect: { experience: 1, energy: -8 }, tally: { kept: 1 } },
    ],
    facts: ['TEAM04', 'DEV01'],
  },
  {
    id: 'gameJam',
    name: "Maya's Friend",
    sender: 'Maya, Café',
    lead: 'Maya leans over the counter. "My friend runs a little studio. They need one more person for a weekend game jam. Interested?"',
    tags: ['social', 'professional'],
    when: { places: ['cafe'], needs: { friends: 1 }, weight: 0.6 },
    choices: [
      {
        label: '"Tell me more."', effect: {},
        next: {
          lead: '"Three people, one weekend, and the theme is a secret until Friday."',
          choices: [
            { label: 'Sign up', effect: { creativity: 1, friends: 1, energy: -6 } },
            {
              label: 'Ask if it pays', effect: {},
              next: {
                lead: '"It pays in pizza. And they hire people they like."',
                choices: [
                  { label: 'Fine. Sign up.', effect: { creativity: 1, friends: 1, energy: -6 } },
                  { label: 'Pass', effect: {} },
                ],
              },
            },
          ],
        },
      },
      { label: '"Not this time."', effect: {} },
    ],
    facts: ['GAME01', 'GAME05'],
  },

  // ------------------------------------------------ consequences and emergencies
  {
    id: 'transcriptPlease',
    name: 'Your Transcript, Please',
    sender: 'A recruiter',
    lead: '"Before we go on, could you send your transcript?" You know what it says.',
    type: 'consequence',
    tags: ['recruiter'],
    when: { hasHidden: 'poorAcademicRecord' },
    choices: [
      { label: 'Send it with a link to your best projects', needs: { projects: 3 }, effect: { charisma: 1 } },
      { label: 'Send it and hope', effect: {} },
    ],
    facts: ['JOB04', 'EDU01'],
  },
  {
    id: 'explainThisPr',
    name: 'Explain This PR',
    sender: 'Your reviewer',
    lead: '"Before I approve this: why does it retry three times? What happens on the fourth?"',
    type: 'consequence',
    tags: ['ai'],
    when: { hasHidden: 'aiDependency' },
    choices: [
      { label: 'Walk them through it', blockedBy: 'aiDependency', effect: { experience: 1 } },
      { label: 'Admit you don\'t know, and rewrite it yourself', effect: { knowledge: 1, energy: -6 }, tally: { aiRedone: 1 } },
      { label: 'Ask the AI to explain it', effect: { aiShortcuts: 1, energy: 3 } },
    ],
    facts: ['AI03', 'AI05'],
  },
  {
    id: 'burnoutWarning',
    name: 'Burnout Warning',
    sender: 'Your doctor',
    lead: '"Your blood pressure says you work too much. Your face says it too."',
    type: 'consequence',
    tags: ['burnout'],
    when: { hasHidden: 'overworking' },
    choices: [
      { label: 'Take the weekend completely off', effect: { energy: 15 }, tally: { rested: 1 } },
      { label: '"After this launch."', effect: { maxEnergy: -3 } },
    ],
    facts: ['TEAM03'],
  },
  {
    id: 'exhausted',
    name: 'Running on Empty',
    sender: 'Your body',
    lead: 'You read the same line of code eleven times. It is 3 PM.',
    type: 'emergency',
    tags: ['burnout'],
    when: { below: { energy: 10 } },
    choices: [
      { label: 'Go home and sleep', effect: { energy: 12 }, tally: { rested: 1 } },
      { label: 'Cut today down to the one thing that matters', roll: { atLeast: 4, attrs: ['adaptability', 'discipline'], win: 'One thing, done. You go home on time.', lose: 'You tried. Everything still feels urgent.' }, effect: { energy: 8 }, skill: 'crisisManagement' },
      { label: 'Another coffee', effect: { energy: 4, maxEnergy: -2 } },
    ],
    facts: ['TEAM03', 'GAME05'],
  },
  {
    id: 'wordGetsAround',
    name: 'Word Gets Around',
    sender: 'A recruiter',
    lead: '"I spoke to someone you worked with. They had... notes."',
    type: 'consequence',
    tags: ['professional'],
    when: { hasHidden: 'damagedReputation' },
    choices: [
      { label: 'Own it and explain what you learned', roll: { atLeast: 4, attrs: ['charisma'], win: '"Fair enough."', lose: '"We\'ll be in touch."' }, effect: { charisma: 1 }, tally: { kept: 1 } },
      { label: 'Blame the client', effect: { charisma: -1 } },
    ],
    facts: ['TEAM01'],
  },
  {
    id: 'laptopDiesCity',
    name: 'The Laptop Gives Up',
    sender: 'Your laptop',
    lead: 'The fan you ignored has stopped. So has everything else.',
    type: 'emergency',
    tags: ['equipment', 'money'],
    // Not in round 1: right before The Job Hunt it cost too much (Version 1.7 balance).
    when: { hasHidden: 'neglectedMaintenance', rounds: [2, 3, 4, 5] },
    choices: [
      { label: 'Restore from your backup on a new laptop', needsItem: 'backupDrive', effect: { money: -3 }, tally: { repairs: 1 } },
      { label: 'Get a cheap used laptop and clone your repositories', needsSkill: 'versionControl', effect: { money: -2 }, tally: { repairs: 1 } },

      { label: 'Pay for the repair', effect: { money: -3 }, tally: { repairs: 1 } },
      { label: 'Borrow an old one and lose your files', effect: { energy: -5 }, loseSkill: 'portfolio', tally: { repairs: 1 } },
    ],
    facts: [], // no fact fits (the design: "If an appropriate educational fact cannot be found, the event should not contain one.")
  },
  {
    id: 'lunchAlone',
    name: 'Lunch at Your Desk',
    sender: 'Your team chat',
    lead: '"Team lunch! Who\'s in?" Nobody tagged you. Nobody ever does.',
    type: 'consequence',
    tags: ['social'],
    when: { hasHidden: 'socialIsolation', employed: true },
    choices: [
      { label: '"Me!"', effect: { friends: 1, charisma: 1, money: -1 } },
      { label: 'Keep eating at your desk', effect: { energy: 3 } },
    ],
    facts: ['TEAM02'],
  },
  {
    id: 'lastMinute',
    name: 'Due Tomorrow',
    sender: 'Your ticket tracker',
    lead: 'The ticket you were assigned two weeks ago is due tomorrow. It is still "To Do".',
    type: 'consequence',
    tags: ['deadline'],
    when: { hasHidden: 'procrastination', employed: true },
    choices: [
      { label: 'Stay up and finish it', effect: { experience: 1, maxEnergy: -2 } },
      { label: 'Ask for another day', effect: {}, tally: { delays: 1, broke: 1 } },
      { label: 'Start the next one today', blockedBy: 'procrastination', effect: { discipline: 2 } },
    ],
    facts: ['TEAM04'],
  },
];

/*
  Recurring events (the design's "Recurring Events"): guaranteed, not drawn.
  The screens show them as messages on the watch, with these words; the rules
  are in engine/career.js (beginRound, payRent) and engine/college.js.
    lines   the message's sentences; {money}, {paid}, {amount}, {left} are filled in
*/
export const RECURRING_EVENTS = [
  { id: 'payday', name: 'Payday', type: 'recurring', sender: 'Your bank', lines: { got: 'Your paycheck: +{money}.' } },
  { id: 'familyGift', name: 'From Home', type: 'recurring', sender: 'Your bank', lines: { got: 'From your family, as always: +{money}.' } },
  { id: 'rentDue', name: 'Rent Is Due', type: 'recurring', sender: 'Your landlord', lines: { due: 'Rent this round: {money} (paid when you leave for the challenge).' } },
  {
    id: 'debtRepayment', name: 'Debt Repayment', type: 'recurring', sender: 'Your friend',
    lines: { full: 'You paid your friend back {paid}.', short: 'You could only pay your friend {paid} of {amount}. They stopped answering.' },
  },
  {
    id: 'familyAssistance', name: 'Family Assistance', type: ['recurring', 'emergency'], sender: 'Your family',
    lines: {
      some: 'We heard you were short, so we sent {money}. We can do this {left} more time(s).',
      last: 'We sent {money}. That is the last we can do, so be careful.',
      always: 'We covered it. Don\'t worry about it.',
    },
  },
];
