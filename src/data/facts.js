/*
  Educational facts and quotes (Version 1.10; design document, "Educational
  Facts and Research Review").

  The design's table: 47 entries in ten topics (the document says 45; its
  table has 47 ids). Every one was checked against the two papers in
  docs/sources/ (the Software Development Report and the Cultural Inquiry
  Narrative). Where the design's wording and a paper differ, the paper wins
  (DEVLOG.md, Version 1.10, lists each change).

  USE ONLY THESE. Do not add numbers, quotes or advice from anywhere else.

  SOURCES
    id       used by facts
    name     the short name shown under a fact
    cite     the full citation, as in the papers' Works Cited (the Credits' Sources page)
    link     the address (shown as text: the game has no outside links)
    paper    'report' (Software Development Report) or 'narrative' (Cultural Inquiry Narrative)

  FACTS
    id       EDU01 ... VR03 (the design's ids)
    topic    one of TOPICS
    type     one of FACT_TYPES: how the fact is labelled on screen
    source   a SOURCES id
    title    a short name for the Dictionary's index
    text     what the player reads. A direct quote keeps its quotation marks
             and its exact words; an interview summary is never written as a quote.
    where    where the design suggests it goes (for the Dictionary and `npm run check`)

  Where each fact is really shown is written on the thing that shows it
  (`facts` on activities, events, skills, bosses and endings). `npm run check`
  lists every fact and where it is used. A run shows each fact once where it
  can (engine/facts.js).
*/

export const SOURCES = [
  {
    id: 'bls',
    name: 'Bureau of Labor Statistics',
    cite: 'Bureau of Labor Statistics. "Software Developers, Quality Assurance Analysts, and Testers." Occupational Outlook Handbook, U.S. Department of Labor.',
    link: 'bls.gov/ooh/computer-and-information-technology/software-developers.htm',
    paper: 'report',
  },
  {
    id: 'onet',
    name: 'O*NET OnLine',
    cite: 'National Center for O*NET Development. "Software Developers." O*NET OnLine, 2026.',
    link: 'onetonline.org/link/summary/15-1252.00',
    paper: 'report',
  },
  {
    id: 'gray',
    name: 'Kevin Gray, National Association of Colleges and Employers',
    cite: 'Gray, Kevin. "Students Reveal Obstacles Preventing Them From Taking Internships." National Association of Colleges and Employers, 27 Jan. 2025.',
    link: 'naceweb.org/talent-acquisition/student-attitudes/c079ec2e-3093-4747-b61c-764747ec579e',
    paper: 'report',
  },
  {
    id: 'ryan',
    name: 'Ryan Aljaari, cloud engineer (interview)',
    cite: 'Aljaari, Ryan. Personal interview for the Student Report on the Field of Software Development. A cloud engineer on Ally\'s Cloud Foundations team. The report gives summaries of his answers, not a transcript.',
    link: '',
    paper: 'report',
  },
  {
    id: 'mearian',
    name: 'Lucas Mearian, Computerworld',
    cite: 'Mearian, Lucas. "These Are the Skills You Need to Get Hired in Tech." Computerworld, 1 Aug. 2024.',
    link: 'computerworld.com/article/3479651/these-are-the-skills-you-need-to-get-hired-in-tech.html',
    paper: 'report',
  },
  {
    id: 'mockRusso',
    name: 'Mock and Russo, "Vibe Coding"',
    cite: 'Mock, Moritz, and Barbara Russo. "Vibe Coding: An Experiment with Test-Driven Development." Empirical Software Engineering, vol. 32, article 40, 2027.',
    link: 'doi.org/10.1007/s10664-026-10950-z',
    paper: 'report',
  },
  {
    id: 'report',
    name: 'Student Report on the Field of Software Development',
    cite: 'Willis, Christian. "Student Report on the Field of Software Development." WRA 101, 2026. Drawing on the Bureau of Labor Statistics and the interview with Ryan Aljaari.',
    link: '',
    paper: 'report',
  },
  {
    id: 'ghag',
    name: 'Akshay Ghag, senior game designer (The Interview Portal)',
    cite: 'Ghag, Akshay. "Game Designer Interview." Interview by Shyam Krishnamurthy, The Interview Portal, 25 Aug. 2024.',
    link: 'theinterviewportal.com/2024/08/25/game-designer-interview-3/',
    paper: 'narrative',
  },
  {
    id: 'iacovides',
    name: 'Iacovides and Mekler, "The Role of Gaming During Difficult Life Experiences"',
    cite: 'Iacovides, Ioanna, and Elisa D. Mekler. "The Role of Gaming During Difficult Life Experiences." Proceedings of the 2019 CHI Conference on Human Factors in Computing Systems, ACM, 2019.',
    link: 'doi.org/10.1145/3290605.3300453',
    paper: 'narrative',
  },
  {
    id: 'pallavicini',
    name: 'Pallavicini and Pepe, JMIR Serious Games',
    cite: 'Pallavicini, Federica, and Alessandro Pepe. "Virtual Reality Games and the Role of Body Involvement in Enhancing Positive Emotions and Decreasing Anxiety: Within-Subjects Pilot Study." JMIR Serious Games, vol. 8, no. 2, 2020.',
    link: 'doi.org/10.2196/15635',
    paper: 'narrative',
  },
  {
    id: 'narrative',
    name: 'Cultural Inquiry Narrative, "Escape into the Digital World"',
    cite: 'Willis, Christian. "Escape into the Digital World." Cultural Inquiry Narrative, WRA 101, 2026.',
    link: '',
    paper: 'narrative',
  },
];

// The two papers the game is a remix of (the Credits' Sources page).
export const PAPERS = [
  { id: 'report', name: 'Student Report on the Field of Software Development' },
  { id: 'narrative', name: 'Cultural Inquiry Narrative: Escape into the Digital World' },
];

// How a fact is labelled on screen (the design's "information types").
export const FACT_TYPES = {
  didYouKnow: 'Did you know?',
  statistic: 'Statistic',
  research: 'Research insight',
  interview: 'Interview insight',
  quote: 'Direct quote',
  tip: 'Career tip',
};

// The design's ten topics, in its order.
export const TOPICS = [
  { id: 'college', name: 'College and education' },
  { id: 'internships', name: 'Internships and money' },
  { id: 'jobs', name: 'Jobs and the job market' },
  { id: 'projects', name: 'Personal projects' },
  { id: 'development', name: 'Software development at work' },
  { id: 'teamwork', name: 'Teamwork and time' },
  { id: 'ai', name: 'Artificial intelligence' },
  { id: 'games', name: 'Game development' },
  { id: 'wellbeing', name: 'Gaming and wellbeing' },
  { id: 'vr', name: 'Virtual reality' },
];

export const FACTS = [
  // ------------------------------------------------------------ College and education
  {
    id: 'EDU01', topic: 'college', type: 'didYouKnow', source: 'bls',
    title: 'What the degree is, and what else counts',
    text: "Software developers typically need a bachelor's degree in a computer-related field. The Bureau of Labor Statistics also names analytical thinking, communication, creativity, and attention to detail as important qualities.",
    where: 'College introduction, graduation',
  },
  {
    id: 'EDU02', topic: 'college', type: 'didYouKnow', source: 'report',
    title: 'A language is not the whole job',
    text: 'Knowing a programming language does not automatically mean you can solve every problem you meet. Software development also takes strong analytical and problem-solving skills.',
    where: 'Programming classes',
  },
  {
    id: 'EDU03', topic: 'college', type: 'interview', source: 'ryan',
    title: 'Classes go wide, clubs and projects go deep',
    text: 'Cloud engineer Ryan Aljaari explained that classes give students a broad understanding of computer science, while clubs and personal projects let them go deeper and actually use what they learn.',
    where: 'Classes, clubs',
  },
  {
    id: 'EDU04', topic: 'college', type: 'tip', source: 'ryan',
    title: 'Join a club in your first year',
    text: 'Asked what a first-year computer science student should do to become a stronger internship applicant, Ryan Aljaari recommended joining organizations such as the AI Club and Imagine Software while continuing to build projects.',
    where: 'Club recruitment',
  },
  {
    id: 'EDU05', topic: 'college', type: 'tip', source: 'ryan',
    title: 'Automate your own problems',
    text: 'Ryan Aljaari suggested finding problems in your own life that could be automated and trying to build solutions for them.',
    where: 'Automation projects, personal projects',
  },

  // ------------------------------------------------------------ Internships and money
  {
    id: 'INT01', topic: 'internships', type: 'statistic', source: 'gray',
    title: 'Course loads and internships',
    text: 'More than 43% of surveyed students who experienced barriers to internships said their course loads left them too little time to search for one.',
    where: 'Too little time for internships',
  },
  {
    id: 'INT02', topic: 'internships', type: 'statistic', source: 'gray',
    title: 'Staying at a current job',
    text: 'Among surveyed students who experienced barriers to internships, 38.9% said they needed to stay at their current jobs.',
    where: 'A job and an internship in conflict',
  },
  {
    id: 'INT03', topic: 'internships', type: 'statistic', source: 'gray',
    title: 'Unpaid internships',
    text: 'Among surveyed students who experienced barriers to internships, 24.3% named unpaid internships as an obstacle.',
    where: 'Unpaid internship offers',
  },
  {
    id: 'INT04', topic: 'internships', type: 'didYouKnow', source: 'report',
    title: 'What an internship gives you',
    text: 'Internships give students experience in a real work environment before they graduate, although actually getting one can be difficult.',
    where: 'Finishing an internship',
  },
  {
    id: 'INT05', topic: 'internships', type: 'interview', source: 'ryan',
    title: 'Several internships first',
    text: "Cloud engineer Ryan Aljaari completed several internships before he joined Ally's Cloud Foundations team.",
    where: 'Finishing an internship, graduation',
  },
  {
    id: 'INT06', topic: 'internships', type: 'interview', source: 'ryan',
    title: 'Reaching out and building things',
    text: 'Ryan Aljaari said that reaching out to people and building personal projects were two of the biggest things that helped him secure internships.',
    where: 'Internship applications, networking',
  },

  // ------------------------------------------------------------ Jobs and the job market
  {
    id: 'JOB01', topic: 'jobs', type: 'statistic', source: 'bls',
    title: 'The median wage',
    text: 'Software developers earned a median annual wage of $135,980 in May 2025. That figure covers developers at every level of experience, so a new graduate should not expect to earn it right away.',
    where: 'First paycheck, choosing a career',
  },
  {
    id: 'JOB02', topic: 'jobs', type: 'statistic', source: 'bls',
    title: 'The lowest and highest paid',
    text: 'In May 2025, the lowest-paid 10% of software developers earned less than $82,460 a year, and the highest-paid 10% earned more than $214,670.',
    where: 'Salary events, endings',
  },
  {
    id: 'JOB03', topic: 'jobs', type: 'statistic', source: 'bls',
    title: 'Projected growth',
    text: 'The Bureau of Labor Statistics projects 10% employment growth for software developers, quality assurance analysts, and testers from 2025 to 2035.',
    where: 'Career Center, The Job Hunt',
  },
  {
    id: 'JOB04', topic: 'jobs', type: 'research', source: 'mearian',
    title: 'Showing what you can do',
    text: 'Some employers are becoming more interested in demonstrated skills instead of only looking at whether someone has a degree.',
    where: 'Graduation, The Job Hunt',
  },
  {
    id: 'JOB05', topic: 'jobs', type: 'research', source: 'mearian',
    title: 'Skills employers look for',
    text: 'Technical skills such as Python, SQL, and JavaScript are valued in the tech job market, but employers also look for critical thinking and time management.',
    where: 'Earning skills, Career Center',
  },

  // ------------------------------------------------------------ Personal projects
  {
    id: 'PRO01', topic: 'projects', type: 'interview', source: 'ryan',
    title: 'The résumé chatbot',
    text: "One project that caught an interviewer's attention for Ryan Aljaari was an AI chatbot he built using information from his résumé.",
    where: 'AI chatbot project, The Job Hunt',
  },
  {
    id: 'PRO02', topic: 'projects', type: 'interview', source: 'ryan',
    title: 'Real users',
    text: 'According to Ryan Aljaari, one of the biggest things that makes a personal project stand out is an actual user base, because it shows that people find value in what you made.',
    where: 'Publishing a project, User Feedback',
  },
  {
    id: 'PRO03', topic: 'projects', type: 'interview', source: 'ryan',
    title: 'Funding and users',
    text: 'Ryan Aljaari described raising around $40,000 for a mobile application, and later getting students to use a job-matching program he developed.',
    where: 'Project funding events',
  },
  {
    id: 'PRO04', topic: 'projects', type: 'tip', source: 'ryan',
    title: 'Tools worth learning',
    text: 'Ryan Aljaari recommends Python with FastAPI for backend development, React Native for mobile and web applications, and Railway for deploying smaller projects.',
    where: 'Library, programming activities',
  },
  {
    id: 'PRO05', topic: 'projects', type: 'tip', source: 'ryan',
    title: 'Learn a cloud platform',
    text: 'Ryan Aljaari also suggests learning a cloud platform such as AWS or Azure, because many larger companies rely on them.',
    where: 'Cloud Computing, internships',
  },

  // ------------------------------------------------------------ Software development at work
  {
    id: 'DEV01', topic: 'development', type: 'didYouKnow', source: 'bls',
    title: 'More than writing code',
    text: "Software development involves more than writing code. Developers analyze users' needs, design apps, recommend changes to existing software, and plan how the parts of a program will work together.",
    where: 'Career introduction, System Design',
  },
  {
    id: 'DEV02', topic: 'development', type: 'didYouKnow', source: 'bls',
    title: 'Software after release',
    text: 'Developers have to consider how their software will be maintained and updated after it is created. The work does not end when a program is finished.',
    where: 'The Legacy Codebase, project upkeep',
  },
  {
    id: 'DEV03', topic: 'development', type: 'research', source: 'onet',
    title: 'Common tasks',
    text: 'O*NET OnLine lists correcting errors, modifying existing programs, testing software, and writing project reports as common tasks for software developers.',
    where: 'The Legacy Codebase, Debugging',
  },
  {
    id: 'DEV04', topic: 'development', type: 'interview', source: 'ryan',
    title: 'More than 200 applications',
    text: "At the time of his interview, Ryan Aljaari's team managed the Amazon Web Services infrastructure used by more than 200 applications throughout Ally.",
    where: 'The Production Outage, Cloud Computing',
  },
  {
    id: 'DEV05', topic: 'development', type: 'interview', source: 'ryan',
    title: 'A normal workday',
    text: 'Ryan Aljaari described a normal day as running pipelines, checking automated processes, attending team meetings, and coding. Most of his coding happens after his team decides what to build and gives him a plan.',
    where: 'First day at work, The Legacy Codebase',
  },

  // ------------------------------------------------------------ Teamwork and time
  {
    id: 'TEAM01', topic: 'teamwork', type: 'statistic', source: 'onet',
    title: 'Contributing to a team',
    text: '71% of surveyed software developers said contributing to a team was extremely important.',
    where: 'Teamwork, group projects',
  },
  {
    id: 'TEAM02', topic: 'teamwork', type: 'statistic', source: 'onet',
    title: 'Constant contact',
    text: '35% of surveyed software developers reported being in constant contact with other people. Software development is not necessarily an isolated profession.',
    where: 'Social activities, workplace events',
  },
  {
    id: 'TEAM03', topic: 'teamwork', type: 'statistic', source: 'onet',
    title: 'The 40-hour week',
    text: '90% of surveyed software developers reported working a typical 40-hour workweek.',
    where: 'Jobs, paychecks',
  },
  {
    id: 'TEAM04', topic: 'teamwork', type: 'statistic', source: 'onet',
    title: 'Time pressure',
    text: '40% of surveyed software developers reported time pressure at least once a week, but not every day.',
    where: 'The Deadline, Time Management',
  },

  // ------------------------------------------------------------ Artificial intelligence
  {
    id: 'AI01', topic: 'ai', type: 'interview', source: 'ryan',
    title: 'AI for the boilerplate',
    text: 'Cloud engineer Ryan Aljaari uses AI mostly for boilerplate code, while still relying on himself for critical thinking and more complicated decisions.',
    where: 'AI Literacy, AI events',
  },
  {
    id: 'AI02', topic: 'ai', type: 'didYouKnow', source: 'report',
    title: 'What boilerplate code is',
    text: 'Boilerplate code is repetitive or standard code that developers regularly have to write. Using AI for it leaves more time for work that needs real decisions.',
    where: 'Using AI responsibly',
  },
  {
    id: 'AI03', topic: 'ai', type: 'interview', source: 'ryan',
    title: 'AI will not replace everything',
    text: 'Ryan Aljaari expects AI to keep improving, but does not believe it can currently replace everything a developer does, because software development takes more than generating code.',
    where: 'The Technical Interview, AI events',
  },
  {
    id: 'AI04', topic: 'ai', type: 'research', source: 'mockRusso',
    title: 'An experiment with AI and testing',
    text: 'In their study of AI-assisted test-driven development, Moritz Mock and Barbara Russo studied 16 professional developers during part of their experiment. One agentic workflow reached an average test pass rate of 94.58%.',
    where: 'AI activities, Software Testing',
  },
  {
    id: 'AI05', topic: 'ai', type: 'research', source: 'mockRusso',
    title: '100% and 16.7%',
    text: "In Mock and Russo's experiment, one participant reached a 100% test pass rate, while another reached only 16.7% because the generated test code failed to compile. AI did not work equally well in every situation.",
    where: 'AI going wrong, The Technical Interview',
  },

  // ------------------------------------------------------------ Game development
  {
    id: 'GAME01', topic: 'games', type: 'interview', source: 'ghag',
    title: 'A game designer\'s work',
    text: "Senior game designer Akshay Ghag said his work has included developing gameplay systems, suggesting new features, creating levels, analyzing player behavior, and discussing ideas with other designers.",
    where: 'Game Design, game projects',
  },
  {
    id: 'GAME02', topic: 'games', type: 'interview', source: 'ghag',
    title: 'Will players like it?',
    text: 'Akshay Ghag explained that game designers have to consider whether their systems are entertaining, what competing games are doing successfully, and how players will receive their ideas.',
    where: 'Market Research, The Pitch Meeting',
  },
  {
    id: 'GAME03', topic: 'games', type: 'quote', source: 'ghag',
    title: '"Products which make money"',
    text: 'Game designer Akshay Ghag described one of his first challenges as learning to "view games as products which make money, not just for fun and free."',
    where: 'The Pitch Meeting, games made to sell',
  },
  {
    id: 'GAME04', topic: 'games', type: 'interview', source: 'ghag',
    title: 'Spreadsheets and pitches',
    text: "Akshay Ghag's experiences show that game design can involve working in spreadsheets, collaborating with other designers, receiving criticism, and pitching ideas to managers.",
    where: 'Game internships, presentations',
  },
  {
    id: 'GAME05', topic: 'games', type: 'quote', source: 'ghag',
    title: '"An ungodly number of hours"',
    text: 'Describing the pressure of professional deadlines, game designer Akshay Ghag recalled spending "an ungodly number of hours" working to avoid falling behind.',
    where: 'The Deadline, overtime',
  },

  // ------------------------------------------------------------ Gaming and wellbeing
  {
    id: 'WELL01', topic: 'wellbeing', type: 'research', source: 'iacovides',
    title: 'A study of 95 people',
    text: 'In their 2019 study, Ioanna Iacovides and Elisa D. Mekler surveyed 95 people about the role games played during difficult or stressful periods of their lives. Participants described several ways games helped them cope.',
    where: 'Rest and recreation',
  },
  {
    id: 'WELL02', topic: 'wellbeing', type: 'research', source: 'iacovides',
    title: 'Relief from stress',
    text: 'Iacovides and Mekler found that games could provide relief from stress and help people deal with their emotions during difficult life experiences.',
    where: 'Playing video games, stress',
  },
  {
    id: 'WELL03', topic: 'wellbeing', type: 'research', source: 'iacovides',
    title: 'Connection and growth',
    text: 'The same study found that games could also create social connections and encourage personal growth during difficult periods.',
    where: 'Gaming nights, social activities',
  },
  {
    id: 'WELL04', topic: 'wellbeing', type: 'quote', source: 'iacovides',
    title: '"Much needed respite"',
    text: 'Iacovides and Mekler describe how games can act as a "much needed respite" during difficult experiences: a chance to step away from everyday pressures for a while.',
    where: 'Burnout, resting at home',
  },

  // ------------------------------------------------------------ Virtual reality
  {
    id: 'VR01', topic: 'vr', type: 'research', source: 'pallavicini',
    title: 'Feeling present',
    text: "Federica Pallavicini and Alessandro Pepe explain that virtual reality can surround the player's vision and create a stronger sense of immersion, making the player feel physically present inside the digital world.",
    where: 'Virtual Reality Development, VR projects',
  },
  {
    id: 'VR02', topic: 'vr', type: 'research', source: 'pallavicini',
    title: 'The body as the controller',
    text: "Pallavicini and Pepe explain that in virtual reality, the player's own body can become part of the interface.",
    where: 'VR activities, creative projects',
  },
  {
    id: 'VR03', topic: 'vr', type: 'didYouKnow', source: 'narrative',
    title: 'Full dive VR is fiction',
    text: 'Full dive virtual reality, as in Ready Player One or Sword Art Online, would connect the brain directly to a game. It is a hypothetical technology from science fiction and does not exist yet.',
    where: 'The game development ending, advanced VR',
  },
];
