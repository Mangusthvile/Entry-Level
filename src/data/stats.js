/*
  The statistic system (Version 1.1; design document "Statistic System").

  Two kinds:
    Attributes  what you can do. Six of them, all start low and never go below 0.
                Having 0 never ends the game, it just limits you.
    Resources   what you spend: Energy, Money and Time.

  Data only: no browser code in this folder. The simulator imports these files from Node.
*/

// The six attributes, in the order the watch shows them (two columns, as in the
// sketch: Charisma | Knowledge, Experience | Discipline, Creativity | Adaptability).
// "battle" says what each does in a fight until Version 1.6 rebuilds the fight
// around skills (TEMPORARY: see ATTRIBUTE_BATTLE below).
export const ATTRIBUTES = [
  {
    key: 'charisma',
    label: 'Charisma',
    tip: 'Communicating, persuading and working with others. People help people they like.',
  },
  {
    key: 'knowledge',
    label: 'Knowledge',
    tip: 'What you understand: concepts, theory, technical ideas. Powers Write Code.',
  },
  {
    key: 'experience',
    label: 'Experience',
    tip: 'What you have actually done: practice, real work, real problems. Everything your side does hits a little harder.',
  },
  {
    key: 'discipline',
    label: 'Discipline',
    tip: 'Keeping focus, managing time, finishing what you start. You take a little less from every attack.',
  },
  {
    key: 'creativity',
    label: 'Creativity',
    tip: 'Original ideas and unusual solutions. Makes Show Portfolio stronger.',
  },
  {
    key: 'adaptability',
    label: 'Adaptability',
    tip: 'Handling the unexpected and recovering from mistakes. The other side attacks a little more slowly.',
  },
];

// The resources. Energy's cap is maxEnergy (shown as "Max Energy" in effects).
// Time is counted per college year and per prep round, not kept in state.stats.
export const RESOURCES = [
  {
    key: 'energy',
    label: 'Energy',
    tip: 'Your mental and physical capacity. In a fight, 0 Energy loses. In college or prep, at 0 you have to rest first.',
  },
  {
    key: 'money',
    label: 'Money',
    tip: 'Pays for activities, items and bills. Running out of help from family can end the run.',
  },
  {
    key: 'time',
    label: 'Time',
    tip: 'What you can do this year (college: 8 a year, September to April) or before the next challenge (prep). Leftover Time is lost.',
  },
];

// Everything that lives in state.stats and the watch shows, attributes first.
// (Kept under the old name STATS so screens that list "the stats" keep working.)
export const STATS = [
  ...ATTRIBUTES,
  RESOURCES[1], // money
  RESOURCES[0], // energy
];

// Extra key that effects can change. Shown as "Max Energy".
export const MAX_ENERGY = { key: 'maxEnergy', label: 'Max Energy' };

// Hidden counters. Not shown on the watch, but skills are earned from them
// (data/skills.js) and they change some boss attacks.
//   projects  how strong your Portfolio is: every finished project adds to it,
//             more for a harder or better one (college.js PROJECT_POINTS). The
//             projects themselves are objects in the Inventory (state.projects).
//   friends   people you can count on (Hang Out, Dinner, a Study Group...).
// The GPA is not a counter: it is worked out from your class grades (engine/values.js).
export const COUNTERS = [
  { key: 'projects', label: 'Portfolio strength', short: 'Projects' },
  { key: 'internships', label: 'Internships done', short: 'Internships' },
  { key: 'clubs', label: 'Clubs joined', short: 'Clubs' },
  { key: 'friends', label: 'Friends made', short: 'Friends' },
  { key: 'users', label: 'Users (shipped projects)', short: 'Users' },
  { key: 'aiShortcuts', label: 'AI shortcuts taken', short: 'AI shortcuts' },
  // Version 1.2: times you used AI to learn instead of to skip the work (AI Literacy counts both).
  { key: 'aiLessons', label: 'Things learned with AI', short: 'AI lessons' },
];

// Starting values before the creator adds interest and finance bonuses.
// Money comes from the finance tier (creator.js). Energy starts full.
// Knowledge 1, the rest 0 (as before Version 1.4); the personality adds 3 points (creator.js), the interest 1.
export const STARTING_STATS = {
  charisma: 0,
  knowledge: 1,
  experience: 0,
  discipline: 0,
  creativity: 0,
  adaptability: 0,
  maxEnergy: 60,
};

// Counters that don't start at 0 (the rest do).
export const STARTING_COUNTERS = {};

/*
  TEMPORARY (until Version 1.6): what the three new attributes do in a fight, so
  they matter before the fight is rebuilt around skills. Per point, with a cap.
    experience    +1.5% to everything your side adds (cap +30%)
    discipline    -1.5% Energy lost to every attack (cap -30%)
    adaptability  the other side's bar fills 1.5% more slowly (cap 30%)
  Knowledge, Creativity and Charisma work through skills (skills.js).
  (Tried at 2% first: every build came out 5 to 10 points stronger than before 1.1.)
*/
export const ATTRIBUTE_BATTLE = {
  experience: { pct: 1.5, cap: 30 },
  discipline: { pct: 1.5, cap: 30 },
  adaptability: { pct: 1.5, cap: 30 },
};

// Money is kept in small whole numbers; the screen shows each one as $100
// ("$1.2K" on the watch). Changing this changes only what the screen says.
export const MONEY_UNIT = 100;
