/*
  Real facts from the two papers (PLAN.md section 11).

  USE ONLY THESE. Every fact shows its source name. Do not add statistics
  from anywhere else.

  Where each fact is shown is written on the thing that shows it
  ("facts" on bosses, abilities, activities, events, and ENDING_FACTS).
  `npm run check` lists every fact and where it is used.
*/

export const SOURCES = [
  { id: 'bls', name: 'Bureau of Labor Statistics' },
  { id: 'onet', name: 'O*NET OnLine' },
  { id: 'gray', name: 'Kevin Gray, National Association of Colleges and Employers' },
  { id: 'ryan', name: 'Interview with Ryan Aljaari, a cloud engineer' },
  { id: 'ghag', name: 'Akshay Ghag, senior game designer (interview in The Interview Portal)' },
  { id: 'mearian', name: 'Lucas Mearian, Computerworld' },
  { id: 'mockRusso', name: 'Mock and Russo, study on AI and test-driven development' },
  { id: 'iacovides', name: 'Iacovides and Mekler, study of 95 players' },
];

export const FACTS = [
  // Bureau of Labor Statistics
  {
    id: 'blsDuties',
    source: 'bls',
    text: "Developers analyze users' needs, design apps, recommend changes to existing software, and plan how the parts of a program work together.",
  },
  {
    id: 'blsDegree',
    source: 'bls',
    text: "Developers typically need a bachelor's degree. Important qualities include analytical thinking, communication, creativity, and attention to detail.",
  },
  {
    id: 'blsWages',
    source: 'bls',
    text: 'Median annual wage of $135,980 in May 2025. The lowest 10% earned less than $82,460. The highest 10% earned more than $214,670.',
  },
  {
    id: 'blsGrowth',
    source: 'bls',
    text: 'Projected 10% employment growth from 2025 to 2035.',
  },

  // O*NET OnLine
  {
    id: 'onetTeamwork',
    source: 'onet',
    text: '71% of surveyed developers said contributing to a team was extremely important.',
  },
  {
    id: 'onetContact',
    source: 'onet',
    text: '35% reported being in constant contact with other people.',
  },
  {
    id: 'onet40Hours',
    source: 'onet',
    text: '90% work a typical 40 hour week.',
  },
  {
    id: 'onetTimePressure',
    source: 'onet',
    text: '40% experience time pressure at least once a week but not every day.',
  },
  {
    id: 'onetTasks',
    source: 'onet',
    text: 'Common tasks: correcting errors, modifying existing programs, testing software, writing project reports.',
  },

  // Kevin Gray, NACE
  {
    id: 'grayCourseLoad',
    source: 'gray',
    text: 'More than 43% of surveyed students who faced barriers to internships said course loads left too little time to search.',
  },
  {
    id: 'grayCurrentJobs',
    source: 'gray',
    text: '38.9% said they needed to stay at their current jobs.',
  },
  {
    id: 'grayUnpaid',
    source: 'gray',
    text: '24.3% named unpaid internships as a barrier.',
  },

  // Ryan Aljaari, cloud engineer (full name allowed since Version 1.1; he is on the Credits screen)
  {
    id: 'ryan200Apps',
    source: 'ryan',
    text: 'His team manages cloud infrastructure used by more than 200 applications.',
  },
  {
    id: 'ryanDay',
    source: 'ryan',
    text: 'A normal day: running pipelines, checking automated processes, team meetings, and coding.',
  },
  {
    id: 'ryanReachOut',
    source: 'ryan',
    text: 'Reaching out to people and building personal projects got him internships. One project was an AI chatbot built from his resume.',
  },
  {
    id: 'ryanAdvice',
    source: 'ryan',
    text: 'Advice to first-years: join clubs and find problems in your own life to automate.',
  },
  {
    id: 'ryanTools',
    source: 'ryan',
    text: 'Tools worth learning: Python with FastAPI, React Native, Railway, and a cloud platform like AWS or Azure.',
  },
  {
    id: 'ryanUserBase',
    source: 'ryan',
    text: 'A real user base is what makes a project stand out.',
  },
  {
    id: 'ryanAi',
    source: 'ryan',
    text: 'He uses AI mostly for boilerplate code and relies on himself for critical thinking.',
  },

  // Akshay Ghag
  {
    id: 'ghagProducts',
    source: 'ghag',
    text: 'Designers must learn to see games as products that make money.',
  },
  {
    id: 'ghagJob',
    source: 'ghag',
    text: 'The job includes spreadsheets, analyzing player behavior, and pitching ideas to managers.',
  },
  {
    id: 'ghagHours',
    source: 'ghag',
    text: 'He described very long hours to meet deadlines.',
  },

  // Lucas Mearian
  {
    id: 'mearianSkills',
    source: 'mearian',
    text: 'Employers look for skills like Python, SQL, and JavaScript, plus critical thinking and time management.',
  },
  {
    id: 'mearianDemonstrated',
    source: 'mearian',
    text: 'Some employers care more about demonstrated skills than about the degree alone.',
  },

  // Mock and Russo
  {
    id: 'mockRusso',
    source: 'mockRusso',
    text: 'Results with AI varied widely: one participant reached a 100% test pass rate while another reached 16.7% because the generated test code failed to compile.',
  },

  // Iacovides and Mekler
  {
    id: 'iacovidesRelief',
    source: 'iacovides',
    text: 'Games can give relief from stress during difficult periods.',
  },
];
