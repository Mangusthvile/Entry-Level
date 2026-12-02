/*
  College (Version 1.3; design document "College System"). PLAN.md section 7.

  Four years, 8 Time each (September to April). Seven CATEGORIES, each a list of ACTIVITIES.

  Activity fields:
    id, name, cat   cat is the category id
    icon            Lucide icon (src/ui/icons.js)
    about           one short line for the list (DRAFT wording)
    time            Time it costs
    money           money it changes: negative costs, positive pays
    energy          Energy it changes: negative costs, positive gives back
    difficulty      'easy' | 'moderate' | 'hard' | 'veryHard' (see DIFFICULTY), or
                    missing for something that isn't rolled
    attrs           the attributes that help the roll (bonus = a third of their average)
    skills          skills that each add +1 to the roll, if you have them
    gain            what a Satisfactory or Good result gives. The first key is
                    the "main" one: an Excellent result adds +1 to it, a Poor
                    result gives half (the main one at least 1), a Failure nothing.
    needs           minimum stats, counters or computed values to take it:
                    { knowledge: 3, gpa: 3.0, projects: 2 }
    after           class ids that must be passed first (classes)
    needsProject    project ids: you must have finished one of them
                    (needsProjectText: a shorter way to say it on screen)
    years           which years it is open (missing = every year)
    dept, code      classes only: the department (DEPARTMENTS) and a course code
    tags            'work' (a job), 'outreach' (meeting professional contacts),
                    'friends' (makes a friend). Skills are earned from these.
    award           { skill, atLeast } a skill handed out by a result this good
                    or better. NEVER shown on screen: skills are discovered.
    pay             jobs paid by result: { failure: 0, poor: 2, ... } (replaces money)
    facts           fact ids shown after it (facts.js)

  Money is in points of $100 (stats.js MONEY_UNIT).
  All names and numbers are a first pass: balance is Version 1.11.
*/

export const COLLEGE = {
  years: 4,
  yearNames: ['Freshman', 'Sophomore', 'Junior', 'Senior'],
  // 8 Time a year, one for each month from September to April (the user, 2026-12-01:
  // the design's 10 months became 8).
  timePerYear: 8,
  months: ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'],
  // At least one class a year. Until you take one, you can't spend the Time
  // the shortest class you could take would need (engine/college.js heldTime).
  // A class takes Time by how hard it is:
  classTime: { easy: 2, moderate: 2, hard: 3, veryHard: 4 },
  // Energy you get back over the summer, at the start of years 2 to 4.
  summerEnergy: 20,
  // Doing something without enough Energy for it: the roll gets this.
  tiredRoll: -2,
  // The roll's bonus from attributes: their average divided by this, rounded down.
  attrsPerBonus: 3,
  // End-of-year events: this many normally (about 8 a run). Ones that something
  // you did calls for (probation, exhaustion...) come first; never more than max.
  eventsPerYear: 2,
  maxEventsPerYear: 4,
  // An event inside an activity: how likely, and at most this many a year.
  activityEventChance: 0.3,
  activityEventsPerYear: 1,
};

export const CATEGORIES = [
  { id: 'classes', name: 'Classes', icon: 'notebook-pen', color: '#58a6ff', about: 'Grades, a GPA, and what you actually learn.' },
  { id: 'clubs', name: 'Clubs', icon: 'flag', color: '#3fb950', about: 'People who like what you like.' },
  { id: 'projects', name: 'Projects', icon: 'hammer', color: '#a371f7', about: 'Things you built, to show people.' },
  { id: 'internships', name: 'Internships', icon: 'briefcase', color: '#79c0ff', about: 'Real work. Junior and Senior year only.' },
  { id: 'socialize', name: 'Socialize', icon: 'party-popper', color: '#f778ba', about: 'Friends, contacts and a life.' },
  { id: 'employment', name: 'Employment', icon: 'hand-coins', color: '#e3b341', about: 'Money, paid for with Time.' },
  { id: 'rest', name: 'Rest', icon: 'bed', color: '#7ee787', about: 'Get your Energy back.' },
];

// The Classes list has 24 classes, so it is split into four departments of six.
export const DEPARTMENTS = [
  { id: 'programming', name: 'Programming' },
  { id: 'systems', name: 'Math & Systems' },
  { id: 'games', name: 'Games & AI' },
  { id: 'people', name: 'People & Senior' },
];

// The die gets bigger with the difficulty, so the same bonus matters less.
export const DIFFICULTY = {
  easy: { name: 'Easy', sides: 6 },
  moderate: { name: 'Moderate', sides: 8 },
  hard: { name: 'Hard', sides: 12 },
  veryHard: { name: 'Very Hard', sides: 20 },
};

// Five results. (roll + bonus) / the die's size decides: `from` is the lowest
// share that still counts. Classes use their grade instead (GRADES below).
export const OUTCOMES = [
  { id: 'failure', name: 'Failure', from: 0 },
  { id: 'poor', name: 'Poor', from: 0.25 },
  { id: 'satisfactory', name: 'Satisfactory', from: 0.5 },
  { id: 'good', name: 'Good', from: 0.75 },
  { id: 'excellent', name: 'Excellent', from: 1 },
];

/*
  Grades and the GPA.
    grade = (roll + bonus) / die size x 4, rounded to the nearest 0.5, from 0 to 4.
    A grade under `pass` fails the class: it counts in the GPA and can be retaken.
    GPA = the average of every class grade, failed ones included.
*/
export const GRADES = {
  pass: 1,
  // The result a grade counts as (for gains and skills).
  outcomes: [
    { from: 3.5, outcome: 'excellent' },
    { from: 3, outcome: 'good' },
    { from: 2, outcome: 'satisfactory' },
    { from: 1, outcome: 'poor' },
    { from: 0, outcome: 'failure' },
  ],
  letters: [
    { from: 4, letter: 'A' }, { from: 3.5, letter: 'A-' }, { from: 3, letter: 'B' }, { from: 2.5, letter: 'C+' },
    { from: 2, letter: 'C' }, { from: 1.5, letter: 'D+' }, { from: 1, letter: 'D' }, { from: 0, letter: 'F' },
  ],
  // Standing, from the top. Under `probationBelow` after Senior year you don't graduate.
  probationBelow: 2,
  standings: [
    { id: 'excellence', from: 3.5, name: 'Academic Excellence', result: 'You graduate with honors.' },
    { id: 'good', from: 3, name: 'Good Standing', result: 'You graduate with a record worth showing.' },
    { id: 'satisfactory', from: 2.5, name: 'Satisfactory Standing', result: 'You graduate.' },
    { id: 'poor', from: 2, name: 'Poor Standing', result: 'You graduate, barely. Recruiters can read a transcript.' },
    { id: 'probation', from: 0, name: 'Academic Probation', result: 'You cannot graduate with this GPA.' },
  ],
};

// What a project is worth to your Portfolio, by how hard it was and how it
// turned out. A failed project is abandoned: nothing to show.
export const PROJECT_POINTS = {
  easy: { poor: 1, satisfactory: 1, good: 1, excellent: 2 },
  moderate: { poor: 1, satisfactory: 1, good: 2, excellent: 2 },
  hard: { poor: 1, satisfactory: 2, good: 2, excellent: 3 },
  veryHard: { poor: 2, satisfactory: 2, good: 3, excellent: 4 },
};
// A project this good finds real users.
export const PROJECT_USERS_FROM = 'good';
export const QUALITY_NAMES = { poor: 'Rough', satisfactory: 'Solid', good: 'Good', excellent: 'Excellent' };

const cls = (a) => ({ cat: 'classes', icon: 'notebook-pen', time: COLLEGE.classTime[a.difficulty], money: 0, ...a });
// Every club also gives Charisma +1: you meet people (added for 8 Time a year).
const club = (a) => ({ cat: 'clubs', icon: 'flag', time: 1, money: 0, energy: -4, difficulty: 'easy', ...a, gain: { ...a.gain, charisma: (a.gain.charisma ?? 0) + (a.gain.charisma ? 0 : 1), clubs: 1 } });
const project = (a) => ({ cat: 'projects', icon: 'hammer', money: 0, ...a });
const intern = (a) => ({ cat: 'internships', icon: 'briefcase', time: 3, years: [3, 4], energy: -12, facts: a.paid ? ['INT04', 'INT05', 'INT02'] : ['INT03', 'INT04', 'INT01'], ...a, gain: { ...a.gain, internships: 1 } });
const social = (a) => ({ cat: 'socialize', icon: 'party-popper', time: 1, money: 0, ...a });
const job = (a) => ({ cat: 'employment', icon: 'hand-coins', tags: ['work'], ...a });
const rest = (a) => ({ cat: 'rest', icon: 'bed', time: 1, money: 0, ...a });

export const ACTIVITIES = [
  // ---------------------------------------------------------------- classes (Time by difficulty: COLLEGE.classTime)
  cls({ id: 'introProgramming', facts: ['EDU02', 'EDU01'], dept: 'programming', name: 'Introduction to Programming', code: 'CSE 101', about: 'Variables, loops, and your first bug.', difficulty: 'easy', energy: -4, attrs: ['knowledge'], skills: ['programming'], gain: { knowledge: 1 } }),
  cls({ id: 'toolsTeamwork', facts: ['TEAM01', 'TEAM02'], award: { skill: 'versionControl', atLeast: 'good' }, dept: 'people', name: 'Tools, Teamwork and Time', code: 'CSE 102', about: 'Git, group work, and a calendar.', difficulty: 'easy', energy: -4, attrs: ['charisma', 'discipline'], skills: ['teamwork'], gain: { discipline: 1 } }),
  cls({ id: 'publicSpeaking', dept: 'people', name: 'Public Speaking', code: 'COM 100', about: 'Three speeches and a lot of sweating.', difficulty: 'moderate', energy: -6, attrs: ['charisma'], gain: { charisma: 1 }, award: { skill: 'publicSpeaking', atLeast: 'good' } }),
  cls({ id: 'technicalWriting', facts: ['DEV03'], award: { skill: 'technicalWriting', atLeast: 'good' }, dept: 'people', name: 'Technical Writing', code: 'WRA 110', about: 'Explaining hard things in plain words.', difficulty: 'moderate', energy: -6, attrs: ['knowledge', 'charisma'], gain: { knowledge: 1 } }),
  cls({ id: 'gameDesign', facts: ['GAME01', 'GAME02'], dept: 'games', name: 'Game Design', code: 'MI 230', about: 'Why fun works, and why yours does not yet.', difficulty: 'moderate', energy: -6, attrs: ['creativity', 'experience'], gain: { creativity: 1 }, award: { skill: 'gameDesign', atLeast: 'good' } }),
  cls({ id: 'intermediateProgramming', facts: ['EDU02'], dept: 'programming', name: 'Intermediate Programming', code: 'CSE 232', about: 'Bigger programs, bigger mistakes.', difficulty: 'moderate', energy: -6, attrs: ['knowledge', 'experience'], skills: ['programming'], after: ['introProgramming'], gain: { knowledge: 1 } }),
  cls({ id: 'discreteMath', dept: 'systems', name: 'Discrete Mathematics', code: 'CSE 260', about: 'Proofs. So many proofs.', difficulty: 'hard', energy: -8, attrs: ['knowledge'], skills: ['fundamentals'], gain: { knowledge: 2 } }),
  cls({ id: 'algorithms', award: { skill: 'algorithms', atLeast: 'good' }, dept: 'programming', name: 'Algorithms and Data Structures', code: 'CSE 331', about: 'The class every interview is about.', difficulty: 'hard', energy: -8, attrs: ['knowledge', 'discipline'], skills: ['programming', 'fundamentals'], after: ['intermediateProgramming'], gain: { knowledge: 1, discipline: 1 } }),
  cls({ id: 'softwareEngineering', facts: ['DEV01', 'DEV02'], award: { skill: 'debugging', atLeast: 'good' }, dept: 'programming', name: 'Software Engineering', code: 'CSE 335', about: 'Working on code that is not yours.', difficulty: 'hard', energy: -8, attrs: ['knowledge', 'experience'], skills: ['programming', 'teamwork'], after: ['intermediateProgramming'], gain: { experience: 1, knowledge: 1 } }),
  cls({ id: 'computerSystems', award: { skill: 'reverseEngineering', atLeast: 'good' }, dept: 'systems', name: 'Computer Systems', code: 'CSE 325', about: 'What the machine is really doing.', difficulty: 'hard', energy: -8, attrs: ['knowledge', 'experience'], skills: ['fundamentals'], after: ['intermediateProgramming'], gain: { knowledge: 1, adaptability: 1 } }),
  cls({ id: 'artificialIntelligence', facts: ['AI02', 'AI03'], award: { skill: 'research', atLeast: 'good' }, dept: 'games', name: 'Artificial Intelligence', code: 'CSE 440', about: 'How the thing writing your homework works.', difficulty: 'hard', energy: -8, attrs: ['knowledge', 'creativity'], skills: ['aiLiteracy', 'fundamentals'], after: ['discreteMath'], gain: { knowledge: 1, creativity: 1 } }),
  cls({ id: 'seniorCapstone', facts: ['EDU01', 'JOB04'], award: { skill: 'projectManagement', atLeast: 'good' }, dept: 'people', name: 'Senior Capstone', code: 'CSE 498', about: 'One real project for a real client.', difficulty: 'veryHard', energy: -12, attrs: ['experience', 'creativity', 'discipline'], skills: ['teamwork', 'portfolio', 'realExperience'], after: ['softwareEngineering'], years: [4], gain: { experience: 1, creativity: 1, discipline: 1 }, makes: 'capstoneProject' }),

  // Version 1.3, second round: twelve more classes (24 in all).
  cls({ id: 'webDevelopment', facts: ['JOB05'], award: { skill: 'webDevelopment', atLeast: 'good' }, dept: 'programming', name: 'Web Development', code: 'CSE 120', about: 'HTML, CSS, and a page that works on a phone.', difficulty: 'easy', energy: -4, attrs: ['knowledge', 'creativity'], skills: ['programming'], gain: { creativity: 1 } }),
  cls({ id: 'computerSecurity', award: { skill: 'cybersecurity', atLeast: 'good' }, dept: 'programming', name: 'Computer Security', code: 'CSE 425', about: 'How things break, on purpose.', difficulty: 'hard', energy: -8, attrs: ['knowledge', 'adaptability'], skills: ['fundamentals'], after: ['intermediateProgramming'], gain: { knowledge: 1, adaptability: 1 } }),
  cls({ id: 'calculus', dept: 'systems', name: 'Calculus I', code: 'MTH 132', about: 'Limits, derivatives, and a lot of homework.', difficulty: 'moderate', energy: -6, attrs: ['knowledge', 'discipline'], gain: { discipline: 1 } }),
  cls({ id: 'linearAlgebra', dept: 'systems', name: 'Linear Algebra', code: 'MTH 314', about: 'Matrices: the maths behind graphics and AI.', difficulty: 'hard', energy: -8, attrs: ['knowledge'], skills: ['fundamentals'], after: ['calculus'], gain: { knowledge: 1 } }),
  cls({ id: 'networks', award: { skill: 'cloudComputing', atLeast: 'good' }, dept: 'systems', name: 'Computer Networks', code: 'CSE 422', about: 'How a packet gets from here to there.', difficulty: 'hard', energy: -8, attrs: ['knowledge', 'adaptability'], skills: ['fundamentals'], after: ['computerSystems'], gain: { knowledge: 1, adaptability: 1 } }),
  cls({ id: 'databases', facts: ['JOB05'], award: { skill: 'databaseManagement', atLeast: 'good' }, dept: 'systems', name: 'Database Systems', code: 'CSE 480', about: 'Tables, queries, and keeping data safe.', difficulty: 'hard', energy: -8, attrs: ['knowledge', 'experience'], skills: ['programming'], after: ['intermediateProgramming'], gain: { knowledge: 1, experience: 1 } }),
  cls({ id: 'uxDesign', facts: ['PRO02'], award: { skill: 'uxDesign', atLeast: 'good' }, dept: 'games', name: 'User Experience Design', code: 'MI 220', about: 'Watching people get lost in your app.', difficulty: 'moderate', energy: -6, attrs: ['creativity', 'charisma'], skills: ['userFeedback'], gain: { creativity: 1 } }),
  cls({ id: 'gameEngines', facts: ['GAME01', 'VR02'], dept: 'games', name: 'Game Engine Programming', code: 'CSE 491', about: 'Physics, rendering and a game loop.', difficulty: 'hard', energy: -8, attrs: ['knowledge', 'creativity'], skills: ['programming', 'gameDesign'], after: ['gameDesign', 'intermediateProgramming'], gain: { creativity: 1, knowledge: 1 } }),
  cls({ id: 'computerGraphics', facts: ['VR01'], dept: 'games', name: 'Computer Graphics', code: 'CSE 472', about: 'Triangles, light and shaders.', difficulty: 'hard', energy: -8, attrs: ['knowledge', 'creativity'], skills: ['fundamentals'], after: ['linearAlgebra'], gain: { creativity: 1, knowledge: 1 } }),
  cls({ id: 'machineLearning', facts: ['AI04'], award: { skill: 'research', atLeast: 'good' }, dept: 'games', name: 'Machine Learning', code: 'CSE 404', about: 'Teaching a computer from examples.', difficulty: 'veryHard', energy: -10, attrs: ['knowledge', 'discipline'], skills: ['aiLiteracy', 'fundamentals'], after: ['artificialIntelligence', 'linearAlgebra'], gain: { knowledge: 2 } }),
  cls({ id: 'computingEthics', facts: ['AI03'], award: { skill: 'riskAssessment', atLeast: 'good' }, dept: 'people', name: 'Computing Ethics', code: 'PHL 344', about: 'Who gets hurt when the code is wrong?', difficulty: 'easy', energy: -4, attrs: ['charisma', 'adaptability'], gain: { adaptability: 1 } }),
  cls({ id: 'entrepreneurship', award: { skill: 'entrepreneurship', atLeast: 'good' }, dept: 'people', name: 'Entrepreneurship', code: 'BUS 210', about: 'Turning an idea into something people pay for.', difficulty: 'moderate', energy: -6, attrs: ['charisma', 'creativity'], skills: ['publicSpeaking'], gain: { charisma: 1 } }),

  // ---------------------------------------------------------------- clubs (1 Time, an easy roll)
  club({ id: 'aiClub', facts: ['EDU04', 'EDU03'], name: 'Artificial Intelligence Club', about: 'Demos, papers and arguments.', attrs: ['knowledge', 'creativity'], skills: ['aiLiteracy'], gain: { knowledge: 1 } }),
  club({ id: 'softwareClub', facts: ['EDU04', 'EDU03'], name: 'Software Development Club', about: 'Build something small every month.', attrs: ['experience', 'knowledge'], skills: ['programming'], gain: { experience: 1 } }),
  club({ id: 'gameDevClub', facts: ['EDU03', 'GAME01'], name: 'Game Development Club', about: 'Game jams and playtests.', attrs: ['creativity', 'experience'], skills: ['gameDesign'], gain: { creativity: 1 } }),
  club({ id: 'cybersecurityClub', name: 'Cybersecurity Club', about: 'Capture the flag, legally.', attrs: ['knowledge', 'adaptability'], gain: { adaptability: 1 } }),
  club({ id: 'roboticsClub', name: 'Robotics Club', about: 'Parts cost money. It is worth it.', money: -1, attrs: ['knowledge', 'experience'], gain: { experience: 1, knowledge: 1 } }),
  club({ id: 'entrepreneurshipClub', facts: ['PRO03'], name: 'Entrepreneurship Club', about: 'Everyone has an idea for an app.', attrs: ['charisma', 'creativity'], skills: ['publicSpeaking'], gain: { charisma: 1 } }),
  club({ id: 'hackathonClub', facts: ['TEAM04', 'EDU03'], name: 'Hackathon Club', about: 'A weekend, a team, no sleep.', time: 2, money: -1, energy: -8, difficulty: 'moderate', attrs: ['creativity', 'adaptability'], skills: ['programming', 'teamwork'], gain: { adaptability: 1, creativity: 1 }, makes: 'hackathonProject' }),
  club({ id: 'studentGovernment', name: 'Student Government', about: 'Meetings about meetings.', time: 2, energy: -6, attrs: ['charisma', 'discipline'], skills: ['publicSpeaking'], gain: { charisma: 1, discipline: 1 } }),
  club({ id: 'debateClub', name: 'Debate Club', about: 'Being wrong, out loud, on purpose.', attrs: ['charisma', 'adaptability'], skills: ['publicSpeaking'], gain: { charisma: 1 } }),

  // ---------------------------------------------------------------- projects
  project({ id: 'personalWebsite', facts: ['PRO04'], award: { skill: 'webDevelopment', atLeast: 'good' }, name: 'Personal Website', about: 'Your name, your work, one page.', time: 2, energy: -5, difficulty: 'easy', attrs: ['knowledge', 'creativity'], skills: ['programming'], gain: { creativity: 1 } }),
  project({ id: 'automationTool', facts: ['EDU05'], award: { skill: 'automation', atLeast: 'satisfactory' }, name: 'Simple Automation Tool', about: 'A script for the thing you do every week.', time: 2, energy: -5, difficulty: 'easy', attrs: ['knowledge'], skills: ['programming'], gain: { knowledge: 1 } }),
  project({ id: 'smallGame', facts: ['GAME01', 'GAME02'], name: 'Small Video Game', about: 'One mechanic, finished.', time: 3, energy: -8, difficulty: 'moderate', attrs: ['creativity', 'experience'], skills: ['programming', 'gameDesign'], gain: { creativity: 1 } }),
  project({ id: 'mobileApp', facts: ['PRO04', 'PRO03'], award: { skill: 'mobileDevelopment', atLeast: 'good' }, name: 'Mobile Application', about: 'An app someone could install.', time: 3, energy: -8, difficulty: 'moderate', attrs: ['experience', 'knowledge'], skills: ['programming'], gain: { experience: 1 } }),
  project({ id: 'openSource', facts: ['DEV03', 'TEAM01'], name: 'Open Source Contribution', about: "A fix in someone else's code.", time: 2, energy: -6, difficulty: 'moderate', attrs: ['experience', 'adaptability'], skills: ['programming'], needs: { knowledge: 3 }, gain: { adaptability: 1 } }),
  project({ id: 'aiChatbot', facts: ['PRO01'], name: 'AI Chatbot', about: 'A bot that answers questions about you.', time: 3, energy: -8, difficulty: 'moderate', attrs: ['knowledge', 'creativity'], skills: ['programming', 'aiLiteracy'], gain: { knowledge: 1 } }),
  project({ id: 'multiplayerGame', facts: ['GAME02'], award: { skill: 'systemDesign', atLeast: 'satisfactory' }, name: 'Multiplayer Game', about: 'Now with other people breaking it.', time: 4, money: -1, energy: -10, difficulty: 'hard', attrs: ['experience', 'knowledge'], skills: ['programming', 'gameDesign', 'teamwork'], needs: { knowledge: 5 }, needsProject: ['smallGame'], gain: { creativity: 1, experience: 1 } }),
  project({ id: 'fullStackApp', facts: ['PRO04', 'DEV01'], award: { skill: 'systemDesign', atLeast: 'satisfactory' }, name: 'Full Stack Application', about: 'A front, a back, and a database.', time: 4, money: -1, energy: -10, difficulty: 'hard', attrs: ['knowledge', 'experience'], skills: ['programming', 'fundamentals'], needs: { knowledge: 5, projects: 2 }, gain: { knowledge: 1, experience: 1 } }),
  project({ id: 'startup', facts: ['PRO03', 'GAME03'], award: { skill: 'entrepreneurship', atLeast: 'satisfactory' }, name: 'Independent Startup', about: 'A product, a pitch, and no salary.', time: 5, money: -3, energy: -14, difficulty: 'veryHard', attrs: ['charisma', 'creativity', 'experience'], skills: ['portfolio', 'teamwork', 'publicSpeaking', 'userFeedback'], needs: { projects: 4, charisma: 4 }, gain: { experience: 1, charisma: 1, creativity: 1 } }),

  // ---------------------------------------------------------------- internships (3 Time, Junior and Senior)
  intern({ id: 'itSupportIntern', name: 'IT Support Intern', about: 'Unpaid. "Have you tried restarting it?"', focus: 'Technical support', paid: false, money: -1, difficulty: 'easy', attrs: ['adaptability', 'charisma'], skills: ['networking'], gain: { experience: 1, adaptability: 1 } }),
  intern({ id: 'qaIntern', name: 'Quality Assurance Intern', about: 'Unpaid. You break things on purpose.', focus: 'Software testing', paid: false, money: -1, difficulty: 'moderate', attrs: ['discipline', 'knowledge'], skills: ['networking'], needs: { knowledge: 3 }, gain: { experience: 1, discipline: 1 } }),
  intern({ id: 'gameDesignIntern', facts: ['GAME04', 'INT03'], name: 'Game Design Intern', about: 'Unpaid. Spreadsheets, mostly.', focus: 'Creative design', paid: false, money: -1, difficulty: 'moderate', attrs: ['creativity', 'charisma'], skills: ['networking', 'gameDesign'], needs: { creativity: 3, charisma: 3 }, gain: { experience: 1, creativity: 1 } }),
  intern({ id: 'webDevIntern', award: { skill: 'webDevelopment', atLeast: 'good' }, name: 'Web Development Intern', about: 'Paid. Real tickets on a real site.', focus: 'Website development', paid: true, money: 3, difficulty: 'moderate', attrs: ['knowledge', 'experience'], skills: ['networking', 'programming', 'portfolio'], needs: { knowledge: 4, projects: 2 }, gain: { experience: 2, knowledge: 1 } }),
  intern({ id: 'gameDevIntern', facts: ['GAME01', 'INT04'], name: 'Game Development Intern', about: 'Paid. Your name in the credits.', focus: 'Game production', paid: true, money: 3, difficulty: 'hard', attrs: ['creativity', 'experience'], skills: ['networking', 'programming', 'gameDesign', 'portfolio'], needs: { creativity: 4, knowledge: 4 }, needsProject: ['smallGame', 'multiplayerGame'], needsProjectText: 'a finished game', gain: { experience: 2, creativity: 1 } }),
  intern({ id: 'softwareIntern', facts: ['INT05', 'INT04'], name: 'Software Engineering Intern', about: 'Paid. Code review will humble you.', focus: 'Software development', paid: true, money: 5, difficulty: 'hard', attrs: ['knowledge', 'experience'], skills: ['networking', 'programming', 'portfolio', 'fundamentals'], needs: { knowledge: 6, gpa: 3, projects: 4 }, gain: { experience: 2, knowledge: 1, charisma: 1 } }),
  intern({ id: 'cloudIntern', facts: ['DEV04', 'PRO05'], name: 'Cloud Engineering Intern', about: 'Paid. Pipelines, pagers, permissions.', focus: 'Infrastructure', paid: true, money: 5, difficulty: 'hard', attrs: ['knowledge', 'adaptability'], skills: ['networking', 'programming', 'realExperience'], needs: { knowledge: 5, adaptability: 2, charisma: 4 }, gain: { experience: 2, knowledge: 1, adaptability: 1 } }),
  intern({ id: 'aiIntern', facts: ['AI01', 'INT04'], name: 'AI Development Intern', about: 'Paid. Everyone wants this one.', focus: 'Artificial intelligence', paid: true, money: 6, difficulty: 'veryHard', attrs: ['knowledge', 'creativity'], skills: ['networking', 'programming', 'aiLiteracy', 'portfolio', 'fundamentals'], needs: { knowledge: 7, gpa: 3.5, projects: 4 }, gain: { experience: 2, knowledge: 2, creativity: 1 } }),

  // ---------------------------------------------------------------- socialize (1 Time)
  social({ id: 'hangOut', facts: ['TEAM02'], name: 'Hang Out With Friends', about: 'Nothing planned. That is the point.', energy: 8, tags: ['friends'], gain: { friends: 1 } }),
  social({ id: 'gamingNight', facts: ['WELL03', 'WELL01'], name: 'Attend a Gaming Night', about: 'Eight people, four controllers.', energy: 12, tags: ['friends'], gain: { friends: 1 } }),
  social({ id: 'dinner', name: 'Go Out for Dinner', about: 'Somewhere with real plates.', money: -1, energy: 10, tags: ['friends'], gain: { charisma: 1, friends: 1 } }),
  social({ id: 'party', name: 'Attend a Party', about: 'Loud, late, and full of strangers.', energy: -3, difficulty: 'easy', attrs: ['charisma'], skills: ['publicSpeaking'], tags: ['friends'], gain: { charisma: 1, friends: 1 } }),
  social({ id: 'campusEvent', name: 'Attend a Campus Event', about: 'A talk, free pizza, new faces.', energy: -2, difficulty: 'easy', attrs: ['charisma', 'adaptability'], gain: { adaptability: 1 } }),
  social({ id: 'studyGroup', facts: ['TEAM01'], name: 'Join a Study Group', about: 'Four people stuck on the same problem.', energy: -3, difficulty: 'easy', attrs: ['knowledge', 'charisma'], skills: ['teamwork'], tags: ['friends'], gain: { knowledge: 1, friends: 1 } }),
  social({ id: 'careerFair', facts: ['INT06', 'JOB03'], name: 'Attend a Career Fair', about: 'A hundred booths and one good conversation.', energy: -4, difficulty: 'moderate', attrs: ['charisma'], skills: ['publicSpeaking', 'portfolio'], tags: ['outreach'], gain: { charisma: 1 } }),
  social({ id: 'networkingEvent', facts: ['INT06', 'JOB04'], name: 'Attend a Networking Event', about: 'Name tags. Small talk. Business cards.', money: -1, energy: -5, difficulty: 'hard', attrs: ['charisma', 'experience'], skills: ['publicSpeaking', 'networking'], tags: ['outreach'], gain: { charisma: 1, experience: 1 } }),

  // ---------------------------------------------------------------- employment
  job({ id: 'libraryAssistant', name: 'Library Assistant', about: 'Quiet. You can almost study.', time: 1, money: 2, energy: -2, gain: {} }),
  job({ id: 'privateTutor', name: 'Private Tutor', about: 'Explaining loops to freshmen.', time: 1, money: 3, energy: -3, needs: { gpa: 3.5 }, gain: { charisma: 1 } }),
  job({ id: 'diningHall', facts: ['INT02'], name: 'Dining Hall Worker', about: 'Hairnet. Free fries.', time: 2, money: 4, energy: -6, gain: { discipline: 1 } }),
  job({ id: 'retailWorker', facts: ['INT02'], name: 'Retail Worker', about: 'The customer is always there.', time: 2, money: 4, energy: -6, gain: { charisma: 1 } }),
  job({ id: 'researchAssistant', name: 'Research Assistant', about: 'A professor needs their data cleaned.', time: 2, money: 4, energy: -5, needs: { gpa: 3 }, gain: { knowledge: 1 } }),
  job({ id: 'itHelpDesk', facts: ['DEV03'], name: 'IT Help Desk Assistant', about: 'Passwords, printers, patience.', time: 2, money: 4, energy: -5, needs: { knowledge: 3 }, gain: { experience: 1 } }),
  job({ id: 'restaurantServer', facts: ['INT02'], name: 'Restaurant Server', about: 'Good tips, long nights.', time: 3, money: 7, energy: -10, gain: { charisma: 1, discipline: 1 } }),
  job({ id: 'freelanceDeveloper', facts: ['DEV02'], name: 'Freelance Developer', about: 'A client, a deadline, an invoice. Pay depends on how it goes.', time: 2, energy: -7, difficulty: 'hard', attrs: ['experience', 'knowledge'], skills: ['programming', 'portfolio'], needs: { projects: 3 }, pay: { failure: 0, poor: 2, satisfactory: 5, good: 7, excellent: 9 }, gain: { experience: 1 } }),

  // ---------------------------------------------------------------- rest (1 Time; none are rolled)
  rest({ id: 'sleep', name: 'Sleep', about: 'Eight hours. On purpose.', energy: 18, gain: { maxEnergy: 3 } }),
  rest({ id: 'videoGames', facts: ['WELL02', 'WELL01', 'WELL04'], name: 'Play Video Games', about: 'One more turn.', energy: 15, gain: { maxEnergy: 3 } }),
  rest({ id: 'exercise', name: 'Exercise', about: 'It is awful and then it is not.', energy: 8, gain: { maxEnergy: 4, discipline: 1 } }),
  rest({ id: 'hobby', name: 'Pursue a Hobby', about: 'Something with no deadline.', energy: 10, gain: { maxEnergy: 3, creativity: 1 } }),
  rest({ id: 'meditation', name: 'Meditation', about: 'Ten minutes of nothing. Harder than it sounds.', energy: 10, gain: { maxEnergy: 3, discipline: 1 } }),
  rest({ id: 'dayOff', name: 'Take a Day Off', about: 'Out of town, phone off.', money: -1, energy: 28, gain: { maxEnergy: 5 } }),
];

/*
  Projects you can finish. They become objects in the watch's Inventory, stacked
  by type and quality. `art` is the picture's file name in public/assets/items/
  (npm run items); `icon` shows when the pictures aren't installed.
  The first nine are made by the activity with the same id; the last four come
  from somewhere else (a class, a club, an event).
*/
export const PROJECTS = [
  { id: 'personalWebsite', name: 'Personal Website', icon: 'globe', art: 'personalWebsite' },
  { id: 'automationTool', name: 'Automation Tool', icon: 'cog', art: 'automationTool' },
  { id: 'smallGame', name: 'Small Video Game', icon: 'gamepad-2', art: 'smallGame' },
  { id: 'mobileApp', name: 'Mobile Application', icon: 'smartphone', art: 'mobileApp' },
  { id: 'openSource', name: 'Open Source Contribution', icon: 'git-pull-request', art: 'openSource' },
  { id: 'aiChatbot', name: 'AI Chatbot', icon: 'bot', art: 'aiChatbot' },
  { id: 'multiplayerGame', name: 'Multiplayer Game', icon: 'swords', art: 'multiplayerGame' },
  { id: 'fullStackApp', name: 'Full Stack Application', icon: 'layers', art: 'fullStackApp' },
  { id: 'startup', name: 'Startup', icon: 'rocket', art: 'startup' },
  { id: 'capstoneProject', name: 'Capstone Project', icon: 'graduation-cap', art: 'capstoneProject', difficulty: 'hard' },
  { id: 'hackathonProject', name: 'Hackathon Project', icon: 'zap', art: 'hackathonProject', difficulty: 'easy' },
  { id: 'friendsApp', name: "A Friend's App", icon: 'smartphone', art: 'friendsApp', difficulty: 'easy' },
  { id: 'weeklyScript', name: 'Weekly Script', icon: 'cog', art: 'weeklyScript', difficulty: 'easy' },
  // Version 1.5: projects finished in the city (data/career.js PREP_ACTIVITIES).
  { id: 'sideProject', name: 'Side Project', icon: 'laptop', art: 'sideProject', difficulty: 'moderate' },
  { id: 'prototype', name: 'Game Prototype', icon: 'shapes', art: 'prototype', difficulty: 'moderate' },
];
