/*
  The score ledger (design document "High Score System").

  Since Version 1.1 the game writes a line to state.score each time one of these
  things happens (engine/score.js). Nothing is added up or shown yet: Version 1.8
  sets the real points, the star ratings and the Score Report.

  example  the value the design document suggests (for reference, not used yet)
*/

export const SCORE_LINES = [
  { id: 'attributeUp', label: 'Raised an attribute', example: 500 },
  { id: 'activityDone', label: 'Did a college activity', example: 0 },
  { id: 'classExcellent', label: 'Did very well in a class', example: 3000 },
  { id: 'classFailed', label: 'Failed a class', example: -2000 },
  { id: 'projectDone', label: 'Finished a project', example: 2500 },
  { id: 'projectShipped', label: 'A project found real users', example: 5000 },
  { id: 'internshipDone', label: 'Did an internship', example: 10000 },
  { id: 'eventAnswered', label: 'Answered an event', example: 2000 },
  { id: 'conditionCleared', label: 'Grew out of a bad habit or circumstance', example: 0 },
  { id: 'skillGained', label: 'Earned a skill', example: 3000 },
  { id: 'graduated', label: 'Graduated', example: 25000 },
  { id: 'graduatedHonors', label: 'Graduated with honors', example: 10000 },
  { id: 'graduatedGoodStanding', label: 'Graduated in good standing', example: 5000 },
  { id: 'graduatedPoorStanding', label: 'Graduated in poor standing', example: -10000 },
  { id: 'failedCollege', label: 'Did not finish college', example: -25000 },
  { id: 'prepActivity', label: 'Did something in the city', example: 0 },
  { id: 'paycheck', label: 'Got paid', example: 0 },
  { id: 'itemBought', label: 'Bought an item', example: 0 },
  { id: 'familyHelp', label: 'Needed money from family', example: 0 },
  { id: 'financialMiss', label: 'Could not pay a bill', example: -5000 },
  { id: 'bossBeaten', label: 'Overcame a challenge', example: 25000 },
  { id: 'bossLost', label: 'Lost to a challenge', example: 0 },
  { id: 'bossReward', label: 'Got a reward for a win', example: 0 },
  { id: 'gameCompleted', label: 'Beat all five', example: 50000 },
];
