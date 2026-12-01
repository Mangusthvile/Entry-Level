/*
  Abilities unlocked by college choices (PLAN.md section 7).
  The "Your Build" panel shows them, with locked ones grayed out and their
  requirement visible.

  Fields:
    requires   minimum stats or counters, e.g. { projects: 4 }. null = always.
    damage     { base, per, stat }  means  base + per x stat
    effect     what the fight engine (Stage 4) does with it
    icon       Lucide name, PLAN.md section 12
*/

export const ABILITIES = [
  {
    id: 'writeCode',
    name: 'Write Code',
    icon: 'code-xml',
    requires: null,
    damage: { base: 3, per: 1.2, stat: 'knowledge' },
    effect: { kind: 'attack' },
    text: 'Basic attack. Damage 3 + 1.2 x Knowledge.',
  },
  {
    id: 'showPortfolio',
    name: 'Show Portfolio',
    icon: 'presentation',
    requires: { projects: 4 },
    // Creativity adds 0.5 per point on top (TEMPORARY until Version 1.6).
    damage: { base: 4, per: 1.6, stat: 'projects', plus: { creativity: 0.5 } },
    effect: { kind: 'attack', everyNthAction: 3 },
    text: 'Every third action. Damage 4 + 1.6 x Projects + 0.5 x Creativity.',
  },
  {
    id: 'teammate',
    name: 'Teammate',
    icon: 'users',
    requires: { clubs: 2 },
    damage: { base: 2, per: 0.8, stat: 'charisma' },
    effect: { kind: 'ally' }, // attacks on its own timer (career.js FIGHT.teammateInterval)
    text: 'An ally attacks on its own timer. Damage 2 + 0.8 x Charisma.',
    facts: ['onetTeamwork'],
  },
  {
    id: 'referral',
    name: 'Referral',
    icon: 'handshake',
    requires: { charisma: 6 },
    damage: null,
    effect: { kind: 'bossHealth', bossHealthPct: -25, bosses: ['jobHunt', 'techInterview'] },
    text: 'Bosses 1 and 2 start with 25% less health.',
  },
  {
    id: 'realExperience',
    name: 'Real Experience',
    icon: 'briefcase',
    requires: { internships: 1 },
    damage: null,
    effect: { kind: 'passive', firstActionMultiplier: 2, damageBonusPct: 15 },
    text: 'First action each fight deals double. +15% damage always.',
  },
  {
    id: 'userFeedback',
    name: 'User Feedback',
    icon: 'messages-square',
    requires: { users: 1 },
    damage: null,
    effect: { kind: 'passive', damagePerAction: 1, cap: 8 },
    text: 'Each of your actions adds +1 damage for the rest of the fight (cap +8).',
    facts: ['ryanUserBase'],
  },
  {
    id: 'fundamentals',
    name: 'Fundamentals',
    icon: 'book-open',
    requires: { grades: 6 },
    damage: null,
    effect: { kind: 'passive', technicalDamageTakenPct: -25 },
    text: 'Take 25% less damage from technical attacks.',
  },
  {
    id: 'boilerplateBot',
    name: 'Boilerplate Bot',
    icon: 'bot',
    requires: { aiShortcuts: 1 },
    damage: null,
    // Some boss attacks disable it and punish it (see "disables" in bosses.js).
    effect: { kind: 'passive', damagePerShortcut: 2 },
    text: '+2 damage per AI shortcut on every action, but some boss attacks disable it and punish it.',
  },
];

// Not an ability, but it works like one: a penalty from college.
export const PENALTIES = [
  {
    id: 'academicProbation',
    name: 'Academic Probation',
    icon: 'graduation-cap',
    // Applies when graduating with Coursework below 4 (college.js COLLEGE.probationBelowGrades).
    effect: { kind: 'bossHealth', bossHealthPct: 30, bosses: ['jobHunt'] },
    text: 'Graduated with Coursework below 4: The Job Hunt has 30% more health.',
  },
];
