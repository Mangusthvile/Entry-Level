/*
  The five bosses (PLAN.md section 8). Boss 5 depends on your interest.

  Health and damage were balanced in Stage 7 with the simulator
  (npm run sim -- --all --real). Fights last about 30 to 45 seconds at 1x.
  Change numbers only, then run the simulator again (DEVLOG.md, Stage 7).

  Attack fields:
    damage              base damage
    technical           true = Fundamentals reduces it
    halvedIf            { ability: 'id' }  or  { min: { charisma: 6 } }
    perAiShortcut       extra damage for each AI shortcut taken
    growsPerUse         damage goes up by this much every time it is used
    heal                the boss heals instead of attacking
    disables            ability id switched off for the rest of the fight
    tip                 for the "why" card: what would help against an attack that
                        no ability softens (the other attacks get their advice
                        worked out from the fields above). DRAFT wording.

  bg: background name (src/styles/base.css, real images in Stage 8).
*/

// Bosses 1 to 4 are shared. Boss 5 is the interest's finalBoss (creator.js).
export const SHARED_LADDER = ['jobHunt', 'techInterview', 'legacyCodebase', 'deadline'];

export const BOSSES = [
  {
    id: 'jobHunt',
    number: 1,
    name: 'The Job Hunt',
    bg: 'boss1',
    health: 800,
    attacks: [
      {
        id: 'ghosted',
        name: 'Ghosted',
        damage: 5,
        tip: 'Nothing softens being ghosted. A stronger portfolio ends the hunt sooner, so you get ghosted less.', // DRAFT
      },
      {
        id: 'entryLevel',
        name: '"Entry Level, 3 Years Experience Required"',
        damage: 8,
        halvedIf: { ability: 'realExperience' },
      },
    ],
    weakTo: { ability: 'showPortfolio', multiplier: 1.5 },
    facts: ['mearianDemonstrated', 'ryanReachOut'],
  },
  {
    id: 'techInterview',
    number: 2,
    name: 'The Technical Interview',
    bg: 'boss2',
    health: 950,
    attacks: [
      { id: 'whiteboard', name: 'Whiteboard Problem', damage: 9, technical: true },
      {
        id: 'explainYourCode',
        name: 'Explain Your Code',
        damage: 6,
        perAiShortcut: 4,
        disables: 'boilerplateBot',
      },
    ],
    weakTo: { ability: 'writeCode', multiplier: 1.25 },
    facts: ['ryanAi', 'mockRusso'],
  },
  {
    id: 'legacyCodebase',
    number: 3,
    name: 'The Legacy Codebase',
    bg: 'boss3',
    health: 1000,
    attacks: [
      { id: 'undocumented', name: 'Undocumented Function', damage: 9, technical: true },
      { id: 'mergeConflict', name: 'Merge Conflict', damage: 8, halvedIf: { ability: 'teammate' } },
    ],
    weakTo: { ability: 'writeCode', multiplier: 1.25 },
    facts: ['onetTasks'],
  },
  {
    id: 'deadline',
    number: 4,
    name: 'The Deadline',
    bg: 'boss4',
    health: 800,
    attacks: [
      {
        id: 'crunch',
        name: 'Crunch',
        damage: 7,
        growsPerUse: 1,
        tip: 'Crunch gets worse every time, so a shorter fight hurts less. A Teammate (2 clubs) hits The Deadline for x1.5.', // DRAFT
      },
      { id: 'scopeCreep', name: 'Scope Creep', damage: 0, heal: 25 },
    ],
    weakTo: { ability: 'teammate', multiplier: 1.5 },
    facts: ['onetTimePressure', 'onet40Hours', 'ghagHours'],
  },
  {
    id: 'pitchMeeting',
    number: 5,
    name: 'The Pitch Meeting',
    interest: 'games',
    bg: 'boss5a',
    health: 1200,
    attacks: [
      { id: 'isItFun', name: '"Is It Fun?"', damage: 12, halvedIf: { min: { users: 1 } } },
      { id: 'willItSell', name: '"Will It Sell?"', damage: 12, halvedIf: { min: { charisma: 6 } } },
    ],
    weakTo: { ability: 'showPortfolio', multiplier: 1.5 },
    facts: ['ghagProducts', 'ghagJob'],
  },
  {
    id: 'productionOutage',
    number: 5,
    name: 'The Production Outage',
    interest: 'software',
    bg: 'boss5b',
    health: 1200,
    attacks: [
      {
        id: 'threeAmPage',
        name: '3 AM Page',
        damage: 8,
        tip: 'Nothing softens a 3 AM page. Come in rested, or keep a Mentor Call to block one.', // DRAFT
      },
      {
        id: 'rootCause',
        name: '"What\'s the Root Cause?"',
        damage: 5,
        technical: true,
        disables: 'boilerplateBot',
      },
    ],
    weakTo: { ability: 'writeCode', multiplier: 1.25 },
    facts: ['ryan200Apps', 'blsDuties'],
  },
];
