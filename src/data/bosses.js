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
    fits                how much each type of action counts here (data/actions.js):
                        { presentation: 1.5, creative: 0.75 }. A type left out
                        counts x1. 0 = not part of this challenge at all: those
                        actions don't come into the fight (no Teammate at the
                        interviews, where you are alone). The engine picks the
                        action that adds most, so this is how a boss "prefers"
                        some actions (Version 1.6).
    reward              after a win: { effect, text }. The last boss has none
                        (the run ends). Version 1.6.
    tip                 for the "why" card: what would help against an attack that
                        no skill softens (the other attacks get their advice
                        worked out from the fields above). DRAFT wording.

  bg: background name (src/styles/base.css, real images in Stage 8).
*/

// Bosses 1 to 4 are shared. Boss 5 is the interest's finalBoss (creator.js).
export const SHARED_LADDER = ['jobHunt', 'techInterview', 'legacyCodebase', 'deadline'];

// Version 1.11: every meter 5% longer (Job Hunt 1100 -> 1155, Technical Interview 1120 -> 1175,
// Legacy Codebase 1250 -> 1310, Deadline 1045 -> 1100, Pitch Meeting 1455 -> 1530, Production
// Outage 1570 -> 1650): the stronger Charisma actions made every build a few points stronger.
export const BOSSES = [
  {
    id: 'jobHunt',
    facts: ['JOB04', 'INT06', 'PRO01', 'PRO02'],
    number: 1,
    name: 'The Job Hunt',
    bg: 'boss1',
    health: 1155,
    attacks: [
      {
        id: 'ghosted',
        name: 'Ghosted',
        damage: 5,
        tip: 'A stronger portfolio ends the hunt sooner, so you get ghosted less.', // DRAFT
      },
      {
        id: 'entryLevel',
        name: '"Entry Level, 3 Years Experience Required"',
        damage: 8,
        halvedIf: { skill: 'realExperience' },
      },
    ],
    fits: { presentation: 1.5, practical: 0, creative: 0, team: 0 }, // alone, showing what you have done
    reward: { effect: { money: 3 }, text: 'A signing bonus' }, // DRAFT
  },
  {
    id: 'techInterview',
    facts: ['AI03', 'AI05', 'JOB05', 'EDU02'],
    number: 2,
    name: 'The Technical Interview',
    bg: 'boss2',
    health: 1175,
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
    fits: { technical: 1.25, presentation: 1.25, creative: 0.75, team: 0 }, // alone in the room
    reward: { effect: { knowledge: 1 }, text: 'You learned from the questions you missed' }, // DRAFT
  },
  {
    id: 'legacyCodebase',
    facts: ['DEV03', 'DEV02', 'DEV05'],
    number: 3,
    name: 'The Legacy Codebase',
    bg: 'boss3',
    health: 1310,
    attacks: [
      { id: 'undocumented', name: 'Undocumented Function', damage: 9, technical: true },
      { id: 'mergeConflict', name: 'Merge Conflict', damage: 8, halvedIf: { skill: 'teamwork' } },
    ],
    fits: { practical: 1.5, technical: 1.25, creative: 0.75, presentation: 0 },
    reward: { effect: { experience: 1 }, text: 'You know this codebase now' }, // DRAFT
  },
  {
    id: 'deadline',
    facts: ['TEAM04', 'GAME05', 'TEAM03'],
    number: 4,
    name: 'The Deadline',
    bg: 'boss4',
    health: 1100,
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
    fits: { team: 1.5, practical: 1.25, creative: 0.75, presentation: 0 },
    reward: { effect: { discipline: 1, money: 2 }, text: 'Overtime pay, and a lesson in pacing' }, // DRAFT
  },
  {
    id: 'pitchMeeting',
    facts: ['GAME03', 'GAME02', 'GAME04'],
    number: 5,
    name: 'The Pitch Meeting',
    interest: 'games',
    bg: 'boss5a',
    health: 1530,
    attacks: [
      { id: 'isItFun', name: '"Is It Fun?"', damage: 12, halvedIf: { skill: 'userFeedback' } },
      { id: 'willItSell', name: '"Will It Sell?"', damage: 12, halvedIf: { min: { charisma: 6 } } },
    ],
    fits: { presentation: 1.5, creative: 1.5, technical: 0.75, practical: 0 },
  },
  {
    id: 'productionOutage',
    facts: ['DEV04', 'DEV01', 'PRO05'],
    number: 5,
    name: 'The Production Outage',
    interest: 'software',
    bg: 'boss5b',
    health: 1650,
    attacks: [
      {
        id: 'threeAmPage',
        name: '3 AM Page',
        damage: 8,
        tip: 'Come in rested, or keep a Mentor Call to block one.', // DRAFT
      },
      {
        id: 'rootCause',
        name: '"What\'s the Root Cause?"',
        damage: 5,
        technical: true,
        disables: 'aiLiteracy',
      },
    ],
    fits: { practical: 1.5, technical: 1.25, creative: 0.75, presentation: 0 },
  },
];
