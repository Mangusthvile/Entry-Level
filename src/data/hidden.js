/*
  Hidden conditions (Version 1.2; design document "Hidden Conditions").

  The opposite of skills: bad things that build up from what you do. The player
  is never shown the list (state.hidden). They show through what happens: a
  line in the fight log, the "why" card, the ending.

  Version 1.2 added the three that the first skills need, Version 1.4 the four
  a personality can start with. Version 1.7 adds the rest (Damaged Reputation,
  Neglected Maintenance...) and their events.

  Fields:
    name, description   for the "why" card and the ending (never a list on screen)
    cause               what sets it (the rule is in src/engine/skills.js syncHidden,
                        or the code named here)
    consequence         what it does, in words
    clears              how it goes away, in words
    stacks              true = it counts up (AI Dependency: one per AI shortcut)
    battle              what it does in a fight (engine/battle.js)
    fightNote           the line the fight log writes the first time it costs you
                        (Version 1.6). DRAFT wording.
*/

export const HIDDEN_CONDITIONS = [
  {
    id: 'aiDependency',
    name: 'AI Dependency',
    description: 'You let AI do the work so often that you cannot explain your own code.',
    cause: 'Two or more AI shortcuts (letting AI do an assignment, submitting AI homework, shipping an untested AI patch).',
    consequence: '"Explain Your Code" costs 4 more Energy per AI shortcut. It and "What\'s the Root Cause?" switch AI Literacy off for the rest of the challenge.',
    clears: 'It does not clear (Version 1.7 may add a way).',
    stacks: true,
    minShortcuts: 2,
    battle: { disablesSkill: 'aiLiteracy' },
    fightNote: 'AI Dependency: you leaned on AI so often that you cannot explain your own code.',
  },
  {
    id: 'poorAcademicRecord',
    name: 'Poor Academic Record',
    description: 'You graduated, barely. Recruiters can read a transcript.',
    cause: 'Graduating in Poor Standing: a GPA from 2.0 to below 2.5 (data/college.js GRADES.standings).',
    consequence: 'The Job Hunt starts with a meter 30% longer.',
    clears: 'It does not clear.',
    battle: { kind: 'bossHealth', bossHealthPct: 30, bosses: ['jobHunt'] },
    fightNote: 'Poor Academic Record: recruiters read your transcript. This hunt starts 30% longer.',
  },
  {
    id: 'outstandingDebt',
    name: 'Outstanding Debt',
    description: 'You owe a friend money.',
    cause: 'Borrowing with the Borrow Money skill. state.debt holds the amount.',
    consequence: 'It is taken out of your next paycheck. If you cannot repay in full, you lose Borrow Money. You cannot borrow again while you owe.',
    clears: 'Repaying, in full or not.',
  },

  // ------------------------------------------------ from your personality (Version 1.4)
  // Every personality type starts with one of these (data/creator.js `hidden`).
  // Each goes away for good once its `clear` rule is met (engine/skills.js
  // syncHidden), so a player can grow out of a habit during college.
  //   clear     the same kind of rule a skill's acquisition has:
  //             requires { values }, did { things done in college }
  //   battle    what it does in a fight while you still carry it
  //   college   what it does in college while you still carry it
  //   blocksSkill  a skill you cannot earn while you carry it
  {
    id: 'procrastination',
    name: 'Procrastination',
    description: 'You start things the night before. It has worked so far.',
    cause: 'Some personalities start with it.',
    consequence: "The Deadline's Crunch grows twice as fast (+2 a use instead of +1).",
    clears: 'Reaching Discipline 4.',
    personality: true,
    clear: { requires: { discipline: 4 } },
    battle: { kind: 'attackGrows', attack: 'crunch', extraPerUse: 1 },
    fightNote: 'Procrastination: you left it all to the last minute, so the Crunch grows faster.',
  },
  {
    id: 'socialIsolation',
    name: 'Social Isolation',
    description: 'You keep to yourself. Nobody thinks to ask you along.',
    cause: 'Some personalities start with it.',
    consequence: 'Your Teammate adds 10% less. You cannot earn Borrow Money.',
    clears: 'Making two friends.',
    personality: true,
    clear: { requires: { friends: 2 } },
    battle: { kind: 'passive', teammateDamagePct: -10 },
    fightNote: 'Social Isolation: you kept to yourself in college, so your Teammate holds back a little (-10%).',
    blocksSkill: 'borrowMoney',
  },
  {
    id: 'overworking',
    name: 'Overworking',
    description: 'You treat rest as something you will get around to.',
    cause: 'Some personalities start with it.',
    consequence: 'After a win you get back 5% less of your max Energy (35% instead of 40%).',
    clears: 'Resting in two different years of college.',
    personality: true,
    clear: { did: { rest: 2 } },
    effect: { afterWinRestorePct: -5 },
  },
  {
    id: 'academicNeglect',
    name: 'Academic Neglect',
    description: 'Class is the thing you do between the things you care about.',
    cause: 'Some personalities start with it.',
    consequence: '-1 to the roll of every class.',
    clears: 'Passing a class.',
    personality: true,
    clear: { requires: { classesPassed: 1 } },
    college: { classRoll: -1 },
  },
];
