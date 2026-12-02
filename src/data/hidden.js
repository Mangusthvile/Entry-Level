/*
  Hidden conditions (Version 1.2; filled in Version 1.7 from the design
  document's "Events and Hidden Conditions").

  The opposite of skills: bad habits and circumstances that build up from what
  you do. The player is never shown a list (state.hidden). They show through
  what happens: an event that only comes because of them, a reply you can't
  pick ("You couldn't explain a line of it."), a worse roll, a purple line in
  the fight log, the "why" card, and the ending's report card.

  Rules live in src/engine/hidden.js. Fields:
    name, description   for the "why" card and the ending (never a list on screen)
    cause, consequence, clears   in words (the Dictionary's Rulebook doesn't list
                        them; they are here for the "why" card and for reading)
    computed     true = its own rule in engine/hidden.js decides it (AI Dependency,
                 Poor Academic Record, Outstanding Debt, Academic Probation)
    personality  true = some personality types start with it (data/creator.js `hidden`)
    startsWith   finance tiers that start with it (Financial Instability)
    build        { tally: n }: you get it once that tally has gone up by n since
                 the start (or since it last cleared). Tallies: TALLIES below.
    clear        { key: n }: it goes away once that number has gone up by n
                 since you got it. A key is a tally, an attribute or a counter.
                 Once cleared it can come back the same way (Version 1.7).
    odds         { tag: x }: events with that tag are x times as likely while
                 you carry it (data/events.js tags)
    blockedText  what a reply it blocks says (blockedBy in data/events.js)
    rolls        [{ on, amount, label }]: added to the rolls of those activities,
                 college and city ('cat:classes', 'tag:outreach', an activity id).
                 The label is vague on purpose: hidden conditions are never named.
    closes       activities you can't take while you carry it, with closedText
    battle       what it does in a fight (engine/battle.js)
    fightNote    the purple line the fight log writes the first time it costs you
    effect       afterWinRestorePct: less Energy back after a win
    blocksSkill  a skill you cannot earn while you carry it
  All wording DRAFT.
*/

// Things the game counts so conditions can build up and clear (s.tally,
// engine/hidden.js bump). A "period" is a college year or a city round.
export const TALLIES = {
  rested: 'Periods in which you rested',
  overworked: 'Periods of work without any rest',
  lonely: 'Periods with nothing social at all',
  delays: 'Times you put things off (an event reply)',
  classesFailed: 'Classes failed',
  kept: 'Commitments kept (a Good result at a job or internship, some replies)',
  broke: 'Commitments broken (a Failure at a job or internship, some replies)',
  repairs: 'Times you fixed or looked after your equipment',
  ignoredRepairs: 'Times you ignored an equipment problem',
  aiRedone: 'AI work you redid yourself',
  familyHelped: 'Times family had to cover a required payment',
  cushion: 'Periods you ended with money to spare',
};

// The numbers behind the period tallies (engine/hidden.js endPeriod).
export const HIDDEN_RULES = {
  workTime: 3, // a college year with this much Time at jobs and internships counts as "worked"
  cushion: 5, // ending a period with $500 or more (after the bills or the rent)
};

export const HIDDEN_CONDITIONS = [
  {
    id: 'aiDependency',
    name: 'AI Dependency',
    description: 'You let AI do the work so often that you cannot explain your own code.',
    cause: 'Two or more AI shortcuts (letting AI do an assignment, submitting AI homework, shipping an untested AI patch).',
    consequence: '"Explain Your Code" costs 4 more Energy per AI shortcut. It and "What\'s the Root Cause?" switch AI Literacy off for the rest of the challenge. Replies that need you to explain your work are closed, and events that test it come more often.',
    clears: 'Redoing AI work yourself, one shortcut at a time (some event replies; "Rebuild it without AI" at the Library).',
    computed: true,
    stacks: true,
    minShortcuts: 2,
    odds: { ai: 2 },
    blockedText: "You couldn't explain a line of it.",
    battle: { disablesSkill: 'aiLiteracy' },
    fightNote: 'AI Dependency: you leaned on AI so often that you cannot explain your own code.',
  },
  {
    id: 'academicProbation',
    name: 'Academic Probation',
    description: 'Your GPA is under 2.0. The college is watching.',
    cause: 'A GPA under 2.0 in college (data/college.js GRADES.probationBelow).',
    consequence: 'No paid internships while it lasts (the unpaid ones stay open), and more academic events. Still under 2.0 after Senior year and you do not graduate.',
    clears: 'Getting the GPA back to 2.0.',
    computed: true,
    odds: { academic: 2 },
    // Closing every internship was tried first (Version 1.7): with no Real Experience
    // and a Poor Academic Record on top, low-GPA runs lost The Job Hunt three times as often.
    closes: ['webDevIntern', 'gameDevIntern', 'softwareIntern', 'cloudIntern', 'aiIntern'],
    closedText: 'Paid internships want a GPA of 2.0',
  },
  {
    id: 'poorAcademicRecord',
    name: 'Poor Academic Record',
    description: 'You graduated, barely. Recruiters can read a transcript.',
    cause: 'Graduating in Poor Standing: a GPA from 2.0 to below 2.5 (data/college.js GRADES.standings).',
    consequence: 'The Job Hunt starts with a meter 30% longer, and recruiters write less often.',
    clears: 'Getting the job: beating The Job Hunt. After that nobody asks for a transcript.',
    computed: true,
    odds: { recruiter: 0.5 },
    battle: { kind: 'bossHealth', bossHealthPct: 30, bosses: ['jobHunt'] },
    fightNote: 'Poor Academic Record: recruiters read your transcript. This hunt starts 30% longer.',
  },
  {
    id: 'outstandingDebt',
    name: 'Outstanding Debt',
    description: 'You owe a friend money.',
    cause: 'Borrowing with the Borrow Money skill. state.debt holds the amount.',
    consequence: 'The friend wants it back at the start of the next round (or year). If you cannot repay in full, you lose Borrow Money and the friend. You cannot borrow again while you owe. Money troubles come more often.',
    clears: 'Repaying, in full or not.',
    computed: true,
    odds: { money: 1.5 },
  },

  // ------------------------------------------------ habits: from your personality or from what you do
  {
    id: 'procrastination',
    name: 'Procrastination',
    description: 'You start things the night before. It has worked so far.',
    cause: 'Some personalities start with it. Anyone gets it by putting things off twice (a "later" reply to an event).',
    consequence: "The Deadline's Crunch grows twice as fast (+2 a use instead of +1). Replies that mean starting early are closed, and deadline trouble comes more often.",
    clears: 'Raising Discipline by 4.',
    personality: true,
    build: { delays: 2 },
    clear: { discipline: 4 },
    odds: { deadline: 2 },
    blockedText: "You'll start tonight. Probably.",
    battle: { kind: 'attackGrows', attack: 'crunch', extraPerUse: 1 },
    fightNote: 'Procrastination: you left it all to the last minute, so the Crunch grows faster.',
  },
  {
    id: 'socialIsolation',
    name: 'Social Isolation',
    description: 'You keep to yourself. Nobody thinks to ask you along.',
    cause: 'Some personalities start with it. Anyone gets it after two years or rounds with nothing social (no Socialize, no club).',
    consequence: 'Your Teammate adds 10% less. You cannot earn Borrow Money, and no friend offers a loan. Offers of help come half as often.',
    clears: 'Making two friends.',
    personality: true,
    build: { lonely: 2 },
    clear: { friends: 2 },
    odds: { help: 0.5, social: 0.75 },
    blockedText: "You don't really know anyone to ask.",
    battle: { kind: 'passive', teammateDamagePct: -10 },
    fightNote: 'Social Isolation: you kept to yourself, so your Teammate holds back a little (-10%).',
    blocksSkill: 'borrowMoney',
  },
  {
    id: 'overworking',
    name: 'Overworking',
    description: 'You treat rest as something you will get around to.',
    cause: 'Some personalities start with it. Anyone gets it after two years or rounds of work with no rest at all.',
    consequence: 'After a win you get back 5% less of your max Energy (35% instead of 40%). Burnout comes twice as often.',
    clears: 'Resting in a year or a round.',
    personality: true,
    build: { overworked: 2 },
    // Version 1.11: rested 2 -> 1 and burnout x3 -> x2. The four types that start with it were
    // four of the six weakest (DEVLOG 1.11, the personality spread).
    clear: { rested: 1 },
    odds: { burnout: 2 },
    blockedText: "You can't remember how to stop.",
    effect: { afterWinRestorePct: -5 },
  },
  {
    id: 'academicNeglect',
    name: 'Academic Neglect',
    description: 'Class is the thing you do between the things you care about.',
    cause: 'Some personalities start with it. Anyone gets it by failing two classes.',
    consequence: '-1 to the roll of every class. Academic warnings come twice as often.',
    clears: 'Passing a class.',
    personality: true,
    build: { classesFailed: 2 },
    clear: { classesPassed: 1 },
    odds: { academic: 2 },
    rolls: [{ on: ['cat:classes'], amount: -1, label: 'Your study habits' }],
  },

  // ------------------------------------------------ new in Version 1.7
  {
    id: 'damagedReputation',
    name: 'Damaged Reputation',
    description: 'You let people down, and people talk.',
    cause: 'Breaking two commitments: a Failure at a job or internship, or a reply that leaves someone hanging.',
    consequence: '-1 on internship and networking rolls. Professional opportunities come half as often, and replies that ask for a favour are closed. In a challenge, Show Portfolio and Present add 10% less.',
    clears: 'Keeping two commitments (a Good or Excellent result at a job or internship, or a reply that delivers).',
    build: { broke: 2 },
    clear: { kept: 2 },
    odds: { professional: 0.5, recruiter: 0.5 },
    blockedText: "They've heard about you.",
    rolls: [{ on: ['cat:internships', 'tag:outreach'], amount: -1, label: 'Your reputation' }],
    battle: { kind: 'passive', actionBonusPct: -10, actions: ['showPortfolio', 'present'] },
    fightNote: 'Damaged Reputation: people have heard about you, so your work convinces them less (-10%).',
  },
  {
    id: 'neglectedMaintenance',
    name: 'Neglected Maintenance',
    description: 'The fan is loud, the battery lasts an hour, and you keep meaning to deal with it.',
    cause: 'Ignoring a problem with your equipment (an event reply).',
    consequence: 'Equipment failures come four times as often. In a challenge your laptop freezes: your first turn does nothing.',
    clears: 'Fixing it: a repair reply, or a tune-up at the Electronics Store.',
    build: { ignoredRepairs: 1 },
    clear: { repairs: 1 },
    odds: { equipment: 4 },
    battle: { kind: 'lostTurns', turns: 1 },
    fightNote: 'Neglected Maintenance: your laptop froze, so your first turn did nothing.',
  },
  {
    id: 'financialInstability',
    name: 'Financial Instability',
    description: 'One surprise bill away from trouble.',
    cause: 'Poor and Working Class start with it. Anyone gets it when family has to cover a required payment.',
    consequence: 'Money troubles come a quarter more often, and offers of help with money twice as often.',
    clears: 'Ending a year or round with $500 or more to spare, after the bills or the rent.',
    startsWith: ['poor', 'workingClass'],
    build: { familyHelped: 1 },
    clear: { cushion: 1 },
    odds: { money: 1.25, aid: 2 },
  },
];
