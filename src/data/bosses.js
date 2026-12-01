/*
  The five bosses (PLAN.md section 8). Boss 5 depends on your interest.

  Health and damage were balanced in Stage 7 with the simulator. Version 1.2
  made every meter about 6% longer (800/950/1000/800/1200 before), because the
  new skills add about that much (DEVLOG.md). Balanced in Stage 7 with the simulator
  (npm run sim -- --all --real). Fights last about 30 to 45 seconds at 1x.
  Change numbers only, then run the simulator again (DEVLOG.md, Stage 7).

  Attack fields:
    damage              base damage
    technical           true = Fundamentals reduces it
    halvedIf            { skill: 'id' }  or  { min: { charisma: 6 } }
    perAiShortcut       extra damage for each AI shortcut, once you have the hidden
                        condition AI Dependency (2 or more shortcuts)
    growsPerUse         damage goes up by this much every time it is used
    heal                the boss heals instead of attacking
    disables            skill id switched off for the rest of the fight (AI Literacy,
                        and only with AI Dependency)
    weakTo              the skill whose action counts extra here
    tip                 for the "why" card: what would help against an attack that
                        no skill softens (the other attacks get their advice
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
    health: 850,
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
        halvedIf: { skill: 'realExperience' },
      },
    ],
    weakTo: { skill: 'portfolio', multiplier: 1.5 },
    facts: ['mearianDemonstrated', 'ryanReachOut'],
  },
  {
    id: 'techInterview',
    number: 2,
    name: 'The Technical Interview',
    bg: 'boss2',
    health: 1010,
    attacks: [
      { id: 'whiteboard', name: 'Whiteboard Problem', damage: 9, technical: true },
      {
        id: 'explainYourCode',
        name: 'Explain Your Code',
        damage: 6,
        perAiShortcut: 4,
        disables: 'aiLiteracy',
      },
    ],
    weakTo: { skill: 'programming', multiplier: 1.25 },
    facts: ['ryanAi', 'mockRusso'],
  },
  {
    id: 'legacyCodebase',
    number: 3,
    name: 'The Legacy Codebase',
    bg: 'boss3',
    health: 1060,
    attacks: [
      { id: 'undocumented', name: 'Undocumented Function', damage: 9, technical: true },
      { id: 'mergeConflict', name: 'Merge Conflict', damage: 8, halvedIf: { skill: 'teamwork' } },
    ],
    weakTo: { skill: 'programming', multiplier: 1.25 },
    facts: ['onetTasks'],
  },
  {
    id: 'deadline',
    number: 4,
    name: 'The Deadline',
    bg: 'boss4',
    health: 850,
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
    weakTo: { skill: 'teamwork', multiplier: 1.5 },
    facts: ['onetTimePressure', 'onet40Hours', 'ghagHours'],
  },
  {
    id: 'pitchMeeting',
    number: 5,
    name: 'The Pitch Meeting',
    interest: 'games',
    bg: 'boss5a',
    health: 1270,
    attacks: [
      { id: 'isItFun', name: '"Is It Fun?"', damage: 12, halvedIf: { skill: 'userFeedback' } },
      { id: 'willItSell', name: '"Will It Sell?"', damage: 12, halvedIf: { min: { charisma: 6 } } },
    ],
    weakTo: { skill: 'portfolio', multiplier: 1.5 },
    facts: ['ghagProducts', 'ghagJob'],
  },
  {
    id: 'productionOutage',
    number: 5,
    name: 'The Production Outage',
    interest: 'software',
    bg: 'boss5b',
    health: 1270,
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
        disables: 'aiLiteracy',
      },
    ],
    weakTo: { skill: 'programming', multiplier: 1.25 },
    facts: ['ryan200Apps', 'blsDuties'],
  },
];
