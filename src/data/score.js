/*
  The High Score System (Version 1.8; design document "High Score System").

  The rules write a line to state.score each time one of these things happens
  (engine/score.js `record`). Each line is worth `points` (times an amount for
  the fight's Energy and speed). The Score is all of them added up, times the
  finances multiplier at the end, kept between 0 and 999,999.

    points   what one line is worth (minus for a cost)
    cap      how many of this line count; after that it is still written down
             but worth 0, so doing the same thing again stops paying
    capPer   what the cap counts by:
               'run'     the whole run (the default)
               'key'     each thing separately: each attribute, each skill,
                         each class, each hidden condition
               'period'  each college year or city round
    perUnit  true: points x the amount given (Energy left %, seconds saved)
    icon     a Lucide icon for the Score Report (src/ui/icons.js)

  Values were set with `npm run sim` so a careful Middle Class win lands
  between 400,000 and 700,000 and the best runs pass 700,000 (DEVLOG.md 1.8).
*/

export const SCORE_LINES = [
  // ---------------------------------------------------------- anywhere
  { id: 'attributeUp', label: 'Raised an attribute', icon: 'arrow-up', points: 600, cap: 15, capPer: 'key' },
  { id: 'skillGained', label: 'Earned a skill', icon: 'sparkles', points: 1500, cap: 1, capPer: 'key' },
  { id: 'skillGainedRare', label: 'Earned an exceptional skill', icon: 'award', points: 6000, cap: 1, capPer: 'key' },
  { id: 'skillLost', label: 'Lost a skill', icon: 'arrow-down', points: -2500, cap: 1, capPer: 'key' },
  { id: 'eventAnswered', label: 'Answered an event', icon: 'message-square', points: 1000, cap: 4, capPer: 'period' },
  { id: 'conditionCleared', label: 'Grew out of a bad habit or circumstance', icon: 'leaf', points: 4000, cap: 1, capPer: 'key' },
  { id: 'projectDone', label: 'Finished a project', icon: 'projects', points: 2000, cap: 8 },
  { id: 'projectExcellent', label: 'Finished an excellent project', icon: 'rocket', points: 5000, cap: 4 },
  { id: 'projectShipped', label: 'A project found real users', icon: 'users', points: 5000, cap: 5 },
  { id: 'familyHelp', label: 'Needed family to cover a bill', icon: 'hand-coins', points: -2500 },
  { id: 'financialMiss', label: 'Could not pay a bill', icon: 'alert', points: -5000 },

  // ---------------------------------------------------------- college
  { id: 'classPassed', label: 'Passed a class', icon: 'graduation-cap', points: 1000, cap: 1, capPer: 'key' },
  { id: 'classExcellent', label: 'Did very well in a class', icon: 'star', points: 3000, cap: 1, capPer: 'key' },
  { id: 'classFailed', label: 'Failed a class', icon: 'ban', points: -2000 },
  { id: 'internshipDone', label: 'Did an internship', icon: 'briefcase', points: 8000, cap: 3 },
  { id: 'energyEmpty', label: 'Ran out of Energy', icon: 'energy', points: -1000, cap: 1, capPer: 'period' },
  { id: 'graduated', label: 'Graduated', icon: 'graduation-cap', points: 15000, cap: 1 },
  { id: 'graduatedHonors', label: 'Graduated with honors', icon: 'award', points: 15000, cap: 1 },
  { id: 'graduatedGoodStanding', label: 'Graduated in good standing', icon: 'check', points: 5000, cap: 1 },
  { id: 'graduatedPoorStanding', label: 'Graduated in poor standing', icon: 'alert', points: -10000, cap: 1 },
  { id: 'failedCollege', label: 'Did not finish college', icon: 'skull', points: -25000, cap: 1 },

  // ---------------------------------------------------------- the fights
  { id: 'bossBeaten', label: 'Overcame a challenge', icon: 'swords', points: 18000, cap: 1, capPer: 'period' },
  { id: 'fightEnergy', label: 'Energy left after a win', icon: 'energy', points: 350, perUnit: true, cap: 1, capPer: 'period' },
  { id: 'fightSpeed', label: 'A quick win', icon: 'zap', points: 700, perUnit: true, cap: 1, capPer: 'period' },
  { id: 'ratingGreat', label: 'Great rating (2 stars)', icon: 'star', points: 6000, cap: 1, capPer: 'period' },
  { id: 'ratingExceptional', label: 'Exceptional rating (3 stars)', icon: 'trophy', points: 22000, cap: 1, capPer: 'period' },
  { id: 'gameCompleted', label: 'Beat all five', icon: 'crown', points: 40000, cap: 1 },
];

// Skills that count as "exceptional" (design: +5,000 instead of an ordinary skill's points).
export const RARE_SKILLS = ['realExperience', 'academicHonors', 'employerRecognition', 'professionalReferral', 'productLaunch', 'professionalReputation', 'vrDevelopment'];

// A quick win: points for each second under this (design: "time required to overcome the Boss").
export const SCORE_PAR_SECONDS = 45;

// The finances multiplier, applied once at the end (design: "Difficulty Modifier").
export const SCORE_MULTIPLIER = {
  poor: 1.5,
  workingClass: 1.25,
  middleClass: 1,
  upperClass: 0.9,
  onePercent: 0.85, // 0.75 until Version 1.11: the 1% could not reach the best ending at all
};

export const SCORE_MAX = 999999;

/*
  Stars from each round's Score (design: "Battle Performance Ratings"). A
  round's Score is everything earned from the start of its preparation to the
  end of its fight (the rating's own bonus comes after). Each round has its own
  bar because rounds differ in Time and difficulty. 1 star for any win.
*/
export const ROUND_STARS = [
  { round: 1, great: 34000, exceptional: 44000 },
  { round: 2, great: 36000, exceptional: 43000 },
  { round: 3, great: 31000, exceptional: 38000 },
  { round: 4, great: 35000, exceptional: 42000 },
  { round: 5, great: 29000, exceptional: 36000 },
];
export const RATING_NAMES = { 1: 'Satisfactory', 2: 'Great', 3: 'Exceptional' };

// The High Scores table, saved in the browser (ui/highScores.js).
export const HIGH_SCORES_KEPT = 10;
