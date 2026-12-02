/*
  The Game Dictionary's own text (Version 1.2; design document, Idea 2).

  The Dictionary has six sections (Facts since Version 1.10, built from facts.js). Two are written here (Rulebook and
  Terminology) and so are the tag definitions. The other two are built from the
  data the game really uses, so they can never disagree with it:
    Statistics  from stats.js (ATTRIBUTES, RESOURCES)
    Skills      from skills.js (every skill, with exact effects, also the ones
                the player hasn't found; that is the point of the Dictionary)
  Hidden conditions are explained as an idea (Terminology) but never listed.

  ALL DRAFT wording: rewrite freely. Keep entries short: every Dictionary page
  has to fit one screen without scrolling.
*/

export const SECTIONS = [
  { id: 'rulebook', name: 'Rulebook', icon: 'scroll-text', about: 'How the game works.' },
  { id: 'statistics', name: 'Statistics', icon: 'gauge', about: 'Attributes and resources.' },
  { id: 'skills', name: 'Skills', icon: 'sparkles', about: 'Every skill, with exact effects.' },
  { id: 'tags', name: 'Tags', icon: 'tag', about: 'The labels on skills.' },
  { id: 'terms', name: 'Terminology', icon: 'book-a', about: 'Words the game uses.' },
  { id: 'facts', name: 'Facts', icon: 'book-open-text', about: 'What the research found, with its sources.' }, // Version 1.10
];

export const RULEBOOK = [
  {
    id: 'goal',
    name: 'The goal',
    text: [
      'Get through four years of college, then overcome five career challenges in a row.',
      'What you do in college decides what you bring to your career. A degree alone is not enough.',
      'Lose one challenge and the run ends. There is no retry: start again and choose differently.',
    ],
  },
  {
    id: 'personality',
    name: 'Personality',
    text: [
      'You pick one of 16 personality types. None is better than another: each starts you somewhere different.',
      'Your type adds 3 points to your starting attributes (everyone also starts with Knowledge 1, and your interest adds 1 more).',
      'It gives you two starting skills: habits and ways of thinking, such as Focus or Curiosity. Some help in college, some in the challenges, some in both.',
      'Every type also comes with a bad habit you are not shown. You can grow out of it by what you do in college, and then it is gone for good.',
      'Some events happen more often to some types than to others.',
    ],
  },
  {
    id: 'college',
    name: 'College',
    text: [
      'Four years, 8 Time each: one for every month from September to April. Pick a place on campus (Classes, Clubs, Projects, Internships, Socialize, Employment, Rest), then an activity from its list.',
      'Every activity shows its Time, Money, Energy, difficulty and what it needs. Each can be done once a year. Leftover Time is lost.',
      'You must take at least one class a year. A class takes 2 Time (3 for a hard one, 4 for the hardest), and until you take one you cannot spend the Time it needs.',
      'Internships open in Junior and Senior year. At 0 Energy you must Rest before anything demanding.',
      'About two events arrive at the end of each year, on your watch. Now and then one arrives inside an activity, before its roll.',
    ],
  },
  {
    id: 'dice',
    name: 'Dice and results',
    text: [
      'Harder activities roll bigger dice: Easy d6, Moderate d8, Hard d12, Very Hard d20.',
      'Your roll gets a bonus: a third of the average of the attributes the activity uses (rounded down), +1 for each skill that fits it.',
      'Some skills let you roll two dice and keep the better one (Curiosity on Projects, Leadership in Clubs...). Pointing at an activity names the skill.',
      'Roll plus bonus, as a share of the die, gives the result: Failure (under a quarter), Poor, Satisfactory (half), Good (three quarters), Excellent (the whole die or more).',
      'A Failure gives nothing. A Poor result gives half. An Excellent one gives +1 extra. Doing something without the Energy for it takes 2 off the roll.',
    ],
  },
  {
    id: 'gpa',
    name: 'Grades and GPA',
    text: [
      'A class grade is (roll + bonus) / the die x 4, rounded to the nearest 0.5. Under 1.0 fails the class; you can retake it another year.',
      'Your GPA is the average of every class grade, failed ones included.',
      'At graduation: 3.5 or more is Academic Excellence (honors), 3.0 Good Standing, 2.5 Satisfactory, 2.0 Poor Standing (it follows you into the job hunt).',
      'Under 2.0 is Academic Probation. Still under 2.0 after Senior year, and you do not graduate: the run ends.',
    ],
  },
  {
    id: 'bills',
    name: 'Bills and jobs',
    text: [
      'College costs money at the end of every year: $700 for Poor, $500 for Working Class, $300 for Middle Class, $200 for Upper Class and the 1%.',
      'Family sends money at the start of years 2 to 4: nothing for Poor and Working Class, $100 Middle Class, $300 Upper Class, $600 the 1%.',
      'Nobody is made to work. Jobs are in the Employment list: they pay Money and cost Time and Energy.',
      'A bill you cannot pay is covered by family if they still can (see Money). If not, the run ends.',
    ],
  },
  {
    id: 'rounds',
    name: 'Rounds',
    text: [
      'After graduation the game is played in Rounds. A Round is two phases: Preparation, then the Challenge.',
      'A new Round begins when you enter the next Preparation. Anything limited to "once per Round" covers both phases.',
      'College years are not Rounds.',
    ],
  },
  {
    id: 'prep',
    name: 'Preparation',
    text: [
      'A Round is a preparation and a challenge. Before each challenge you are in the city, with a few Time to spend (4 in the first Round, 6 in the last).',
      'Click a building to go in. Activities use Time and sometimes Energy or money; buying things in a shop uses no Time.',
      'Rest at your Apartment when Energy runs low. Rent ($300) is paid as you leave for the challenge; a paycheck ($500) arrives at the start of each Round once you have a job.',
      'You can carry 5 things to eat, drink or use. Equipment and utilities are kept and do not count.',
      'Some skills add a choice: a gig at the Employment Agency (Side Hustle), a pitch at the Career Center (Entrepreneurship), an extra ticket at the Coworking Space (Workplace Initiative); Borrow Money as an offer from a friend when the rent or the bills are due and you are short.',
      'From the second Round on, an event arrives halfway through your Time.',
    ],
  },
  {
    id: 'challenge',
    name: 'Challenges',
    text: [
      'A challenge plays by itself. Your bar fills every 2 seconds and you act; the other side acts every 4.',
      'Your actions fill the meter. Their actions cost you Energy. Fill the meter to win; reach 0 Energy and you lose.',
      'You never choose an action: each turn the one that adds most here is used (see Battle actions). Each challenge counts some kinds of action extra and some less.',
      'The other side picks each attack at random.',
      'Stars come from the round\'s Score: everything you earned since the round began (what you did in the city, the events) plus the challenge itself (winning, Energy left, how quickly). Each round has its own bar. 1 star is Satisfactory, 2 Great, 3 Exceptional.',
      'After a win you get 40% of your max Energy back (some skills give more) and the challenge\'s reward: money, or a point in an attribute. A 3-star win the first time earns Employer Recognition.',
    ],
  },
  {
    id: 'skills',
    name: 'Skills',
    text: [
      'Skills are good things you earn: capabilities, habits, relationships, accomplishments. They never hurt you. There are 84, in nine groups (Money, Study, Code, Making things, People, Career, Work habits, Wellbeing, Character).',
      'You are not told how to earn one until you have it. Your watch buzzes when you do. Most come from doing something well or doing it more than once, in college or in the city; some from a reply or a challenge.',
      'Passive skills always work. Conditional skills give you an extra choice, usually once per Round.',
      'Your personality starts you with two skills. Everything else is earned in college and the career.',
      'Skills you learned are yours for good. Skills that stand for a thing or a person can be lost, and earned back.',
    ],
  },
  {
    id: 'money',
    name: 'Money',
    text: [
      'Spending down to $0 is fine. Trouble only comes from a required payment you cannot make.',
      'Then family covers it, a limited number of times by your finances: Poor never, Working Class once, Middle Class twice, Upper Class three times, the 1% always.',
      'When that help is gone, the run ends.',
    ],
  },
  {
    id: 'watch',
    name: 'Your watch',
    text: [
      'Point at the watch to see your statistics. Click it to open its apps.',
      'It opens by itself when a number changes, and buzzes when you earn or lose a skill.',
      'Events arrive on it as messages. Your reply is your choice.',
      'The first time something new comes up, a short note appears beside it, with a link to the Rulebook page. The Settings app can turn these notes off, or on again to see them all again.',
    ],
  },
];

// Tag definitions. `category` is one of the four in the design document.
export const TAGS = [
  { category: 'Classification', name: 'Technical', text: 'About building software: code, tools, systems.' },
  { category: 'Classification', name: 'Social', text: 'About other people: friends, teammates, contacts.' },
  { category: 'Classification', name: 'Academic', text: 'From classes and study.' },
  { category: 'Classification', name: 'Financial', text: 'About money: earning it, borrowing it, keeping it.' },
  { category: 'Classification', name: 'Creative', text: 'About making original things.' },
  { category: 'Classification', name: 'Professional', text: 'From real work, and how employers see you.' },
  { category: 'Classification', name: 'Behavioral', text: 'From who you are: habits and ways of thinking your personality starts with.' },
  { category: 'Classification', name: 'Wellbeing', text: 'About rest, health and staying able to work.' },
  { category: 'Function', name: 'Offensive', text: 'Fills the challenge meter faster.' },
  { category: 'Function', name: 'Defensive', text: 'Makes attacks cost you less Energy.' },
  { category: 'Function', name: 'Recovery', text: 'Gives Energy back.' },
  { category: 'Function', name: 'Economy', text: 'Earns or saves Money.' },
  { category: 'Function', name: 'Opportunity', text: 'Opens a door: an offer, a shorter meter, an extra choice.' },
  { category: 'Association', name: 'Association', text: 'What feeds the skill: an attribute (Knowledge, Charisma...) or something you did (Projects, Internships, Clubs...).' },
  { category: 'Scaling', name: 'Static', text: 'A fixed effect. It does not grow.' },
  { category: 'Scaling', name: 'Attribute', text: 'Grows with one of your attributes.' },
  { category: 'Scaling', name: 'Accomplishment', text: 'Grows with things you have done: projects finished, users reached.' },
];

export const TERMS = [
  { name: 'Attribute', text: 'One of six numbers for what you can do: Charisma, Knowledge, Experience, Discipline, Creativity, Adaptability. Never below 0.' },
  { name: 'Resource', text: 'Something you spend: Energy, Money and Time.' },
  { name: 'Round', text: 'One Preparation plus the Challenge after it.' },
  { name: 'Challenge', text: 'One of the five career hurdles (the Job Hunt, the Technical Interview...). It plays by itself.' },
  { name: 'Meter', text: 'What your actions fill during a challenge: Job search, Impression, Project... Full means you won.' },
  { name: 'Battle Action', text: 'Something your side does in a challenge, such as Write Code. Each comes from a skill, or is a basic action everyone has; attributes decide how strong it is.' },
  { name: 'Support action', text: 'A battle action that does not use your turn: Stay on Track (the next attack costs less) and Regroup (Energy back when you are low).' },
  { name: 'Fit', text: 'How much a challenge counts a kind of action: The Job Hunt counts presentation x1.5 and hands-on work x0.75.' },
  { name: 'Technical attack', text: 'An attack that tests what you understand. The Fundamentals skill softens these.' },
  { name: 'Passive skill', text: 'A skill that is always working.' },
  { name: 'Conditional skill', text: 'A skill that gives you an extra choice when the moment is right, usually once per Round.' },
  { name: 'Hidden Condition', text: 'Something bad that builds up from your choices or your circumstances, such as leaning on AI, never resting, or money trouble. You are never shown a list. You notice it in what happens: an event that comes because of it, a reply you cannot pick, a line in the log of a challenge. The "why" card and your final review name it. Change what you do and it goes away, but it can come back.' },
  { name: 'Event', text: 'A message on your watch. Some happen by chance; some come because of what you did (consequences), what you have earned (opportunities), or an emergency. Rent, payday and paying back a friend come every round. Your skills can add a reply.' },
  { name: 'Project', text: 'Finished work. Each one is an object in your Inventory with a quality (Rough, Solid, Good, Excellent). Together they power the Portfolio skill.' },
  { name: 'GPA', text: 'The average of your class grades, out of 4.0. It decides your standing at graduation.' },
  { name: 'Difficulty', text: 'How big a die an activity rolls: Easy d6, Moderate d8, Hard d12, Very Hard d20.' },
  { name: 'Academic Probation', text: 'A GPA under 2.0. Paid internships will not take you while it lasts, and you have until the end of Senior year to bring it up.' },
  { name: 'The "why" card', text: 'Shown after every challenge: what carried you, what hurt you, and what would have helped.' },
  { name: 'Stars', text: '1 to 3 per challenge won (Satisfactory, Great, Exceptional), from the round\'s Score.' },
  { name: 'Score', text: 'Points for nearly everything you do well (and minus points for some things that go wrong), from 000,000 to 999,999. It stays hidden until the end. Your finances multiply it at the end: Poor x1.5, Working Class x1.25, Middle Class x1, Upper Class x0.9, the 1% x0.85. After beating all five, it decides the ending: 600,000 or more is the best, 400,000 or more the middle one. Doing the same thing over and over stops counting after a while.' },
  { name: 'High Scores', text: 'The ten best runs, on the title screen and the ending, won or lost. They are kept in the saves folder inside the game\'s own folder, so they stay after an update or a restart. The run itself is not saved.' },
  { name: 'Personality', text: 'One of 16 types you pick at the start. It adds 3 points to your attributes, gives you two starting skills, and comes with a habit you can grow out of.' },
  { name: 'Finances', text: 'Your family background. It sets your starting Money, your bills, what family sends, and how often they can cover a bill.' },
];

export const DICTIONARY = { sections: SECTIONS, rulebook: RULEBOOK, tags: TAGS, terms: TERMS };
