/*
  Endings (PLAN.md section 10).

  Lines marked DRAFT are placeholder writing. Rewrite them in your own voice.
  Only the boss 1 defeat advice comes from the plan.
*/

// One defeat ending per boss. Each also shows that fight's "why" card.
export const DEFEAT_ENDINGS = [
  {
    boss: 'jobHunt',
    title: 'Still Applying', // DRAFT (the advice line below is from the plan)
    advice: "The degree got you to the door. It didn't open it.",
  },
  {
    boss: 'techInterview',
    title: 'We Went With Another Candidate', // DRAFT
    advice: "If you can't explain your code, it isn't really yours yet.", // DRAFT
  },
  {
    boss: 'legacyCodebase',
    title: 'Lost in the Old Code', // DRAFT
    advice: 'Most of the job is fixing code someone else wrote. Nobody does it alone.', // DRAFT
  },
  {
    boss: 'deadline',
    title: 'Burned Out Before Launch', // DRAFT
    advice: 'Rest and a team are what get you through crunch. You came in with neither.', // DRAFT
  },
  {
    boss: 'pitchMeeting',
    title: 'Back to the Drawing Board', // DRAFT
    advice: 'A game nobody has played is hard to sell. Real users make the pitch for you.', // DRAFT
  },
  {
    boss: 'productionOutage',
    title: 'The Postmortem', // DRAFT
    advice: 'At 3 AM, the AI does not know why it broke. You have to.', // DRAFT
  },
];

/*
  Endings inside college (Version 1.3): the run stops before the career starts.
    gpa    a GPA under 2.0 after Senior year (data/college.js GRADES.probationBelow)
    money  a year's bills you could not pay, with no help left (engine/resources.js)
  `facts`: shown under the text, with its source (facts.js); the first one not seen yet this run.
*/
export const COLLEGE_ENDINGS = {
  gpa: {
    stamp: 'Did not graduate',
    title: 'Academic Dismissal', // DRAFT
    text: 'Four years, and no degree at the end of them. Everything else you did still happened, but the door you were walking toward needs the paper too.', // DRAFT
    facts: ['EDU01'],
  },
  money: {
    stamp: 'Left college',
    title: 'The Bill Came Due', // DRAFT
    text: 'The bills were due and there was nobody to cover them. You leave to work full time. Plenty of people do, and it has nothing to do with how good they would have been.', // DRAFT
    facts: ['INT02'],
  },
};

/*
  Endings inside the career (Version 1.5): the run stops in the city.
    rent   rent you could not pay, with no help left (engine/career.js payRent)
*/
export const CAREER_ENDINGS = {
  rent: {
    stamp: 'Moved back home',
    title: 'The Rent Came Due', // DRAFT
    text: 'The rent was due and there was nobody left to cover it. You pack up and move back home to work and save. It is a setback, not a verdict on how good you are.', // DRAFT
    facts: [], // no fact fits paying rent (the design: no fact rather than an unrelated one)
  },
};

// Final endings after beating all five, by the final Score (Version 1.8; it was
// total stars). The bands are the design document's (engine/score.js endingForScore).
// "title" is the big line on the ending screen. "text" has one version per interest (creator.js ids).
export const FINAL_ENDINGS = [
  {
    id: 'best',
    name: 'Best',
    title: 'The Dream Job', // DRAFT
    minScore: 600000, // 700,000 until Version 1.11: no Middle Class run reached it
    text: {
      // DRAFT. Target: a nod to the full-dive VR dream from the narrative.
      games:
        'You ship your dream game. Players love it. Healthy, respected, growing. Somewhere on a whiteboard, someone has written "full-dive VR?" and nobody has erased it.',
      software: 'You lead the team now. Healthy, respected, growing.', // DRAFT
    },
  },
  {
    id: 'neutral',
    name: 'Neutral',
    title: 'A Steady Job', // DRAFT
    minScore: 400000,
    text: {
      games: 'A solid developer with a steady job at a studio. Not the dream game yet, but on the way.', // DRAFT
      software: 'A solid developer with a steady job. Not the dream yet, but on the way.', // DRAFT
    },
  },
  {
    id: 'bad',
    name: 'Bad',
    title: 'Made It, Barely', // DRAFT
    minScore: 0,
    text: {
      games: 'You made it into the industry, but you are burned out and updating your resume.', // DRAFT
      software: 'You made it, but you are burned out and updating your resume.', // DRAFT
    },
  },
];

// The ending screen shows the real salary range and growth (facts.js).
export const ENDING_FACTS = ['JOB01', 'JOB02', 'JOB03'];
// Under a win's text (Version 1.10), by interest: games end on the narrative's
// full-dive VR dream (said to be fiction), software on the report's main point.
export const WIN_FACTS = {
  games: ['VR03', 'GAME01'],
  software: ['JOB04', 'DEV01'],
};
export const SALARY_JOKE = 'Nobody starts at the median.'; // DRAFT

// The same Bureau of Labor Statistics numbers as the JOB01, JOB02 and JOB03
// facts (PLAN.md section 11), as numbers, so the ending screen can draw the
// salary range as a bar. Do not add numbers from anywhere else.
export const SALARY = {
  low10: 82460, // the lowest 10% earned less than this
  median: 135980,
  asOf: 'May 2025',
  high10: 214670, // the highest 10% earned more than this
  growthPct: 10, // projected employment growth
  growthYears: '2025 to 2035',
  source: 'bls',
};
