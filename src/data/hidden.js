/*
  Hidden conditions (Version 1.2; design document "Hidden Conditions").

  The opposite of skills: bad things that build up from what you do. The player
  is never shown the list (state.hidden). They show through what happens: a
  line in the fight log, the "why" card, the ending.

  Version 1.2 has the three that the first skills need. Version 1.7 adds the
  rest (Overworking, Damaged Reputation, Social Isolation...) and their events.

  Fields:
    name, description   for the "why" card and the ending (never a list on screen)
    cause               what sets it (the rule is in src/engine/skills.js syncHidden,
                        or the code named here)
    consequence         what it does, in words
    clears              how it goes away, in words
    stacks              true = it counts up (AI Dependency: one per AI shortcut)
    battle              what it does in a fight (engine/battle.js)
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
  },
  {
    id: 'poorAcademicRecord',
    name: 'Poor Academic Record',
    description: 'You graduated, barely. Recruiters can read a transcript.',
    cause: 'Graduating in Poor Standing: a GPA from 2.0 to below 2.5 (data/college.js GRADES.standings).',
    consequence: 'The Job Hunt starts with a meter 30% longer.',
    clears: 'It does not clear.',
    battle: { kind: 'bossHealth', bossHealthPct: 30, bosses: ['jobHunt'] },
  },
  {
    id: 'outstandingDebt',
    name: 'Outstanding Debt',
    description: 'You owe a friend money.',
    cause: 'Borrowing with the Borrow Money skill. state.debt holds the amount.',
    consequence: 'It is taken out of your next paycheck. If you cannot repay in full, you lose Borrow Money. You cannot borrow again while you owe.',
    clears: 'Repaying, in full or not.',
  },
];
