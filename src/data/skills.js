/*
  Skills (Version 1.2; design document "Skill and Tag System").

  A skill is something good your character has earned: a capability, a habit, a
  relationship, an accomplishment. Skills never hurt you. Anything bad that
  builds up is a hidden condition instead (hidden.js).

  They replaced the 8 fixed abilities. The rules that hand them out, take them
  away and give them back are in src/engine/skills.js.

  Every skill has:
    id, name, icon   icon is a Lucide name (src/ui/icons.js)
    description      what the skill represents (Skills app and Dictionary)
    type             'passive'      always working
                     'conditional'  gives you an extra choice when the moment is
                                    right, once per Round
    tags             classification  what kind of skill it is
                     function        what it does or affects
                     association     what feeds it
                     scaling         'static' | 'attribute' | 'accomplishment'
                     (definitions: dictionary.js TAGS)
    general          short points for the Skills app on the watch. No numbers,
                     no requirements: the player discovers those.
    exact            the exact effects, for the Game Dictionary
    scaling          how it grows, in words (Dictionary)
    acquisition      text      how you earn it, in words (Dictionary)
                     hint      the same in a few plain words, for the "why" card
                               ("an internship")
                     and ONE rule the engine checks:
                     start     everyone has it from the start
                     finance   the finance tier that starts with it
                     personality  true: the personality types that list it in
                               `skills` start with it (data/creator.js)
                     requires  minimum values, e.g. { projects: 1 } or { gpa: 3.5 }
                               (stats, counters, gpa, classesPassed: engine/values.js)
                     did       things done in college, e.g. { rest: 3 }: an activity
                               id, or 'work' / 'rest' (years you did it), or
                               'outreach' (engine/skills.js timesDid)
                     at        'graduation': requires is only checked on graduation day
                     manual    handed out by a rule somewhere else: an event reply,
                               a fight result, or a college activity done well
                               (`award` in data/college.js)
    college          true = it adds +1 to the roll of every college activity that
                     lists it (`skills` in data/college.js)
    loss             null (can't be lost), or { text, note }: text is the rule (Dictionary),
                     note is what the watch says when it happens
    limits           any restriction, in words
    battle           what it does in a fight (engine/battle.js), or null
                     actions  ids of the battle actions it gives you (data/actions.js;
                              Version 1.6: the actions and their power live there)
                     effect   a constant effect, e.g. { damageBonusPct: 15 }
                     text     the whole thing in one line
    eventOdds        optional (Version 1.7): { tag: x } events with that tag are x times as likely
    effect           what it does outside fights (read by the engine that owns
                     the rule: career.js, college.js)
    facts            fact ids shown with it (facts.js)
*/

export const SKILLS = [
  // ------------------------------------------------ the 8 old abilities, rebuilt
  {
    id: 'programming',
    name: 'Programming',
    icon: 'code-xml',
    description: 'You can write working code. Everything else in this career is built on it.',
    type: 'passive',
    tags: { classification: ['Technical'], function: ['Offensive'], association: ['Knowledge'], scaling: 'attribute' },
    general: ['Gives you your basic action in every challenge.', 'Gets stronger as your Knowledge grows.'],
    exact: ['Battle Action "Write Code": 3 + 1.2 x Knowledge, every turn.', 'It is the action you take whenever nothing stronger is ready.', 'Technical: The Technical Interview, The Legacy Codebase and The Production Outage count it x1.25; The Pitch Meeting x0.75.', 'In college: +1 to the roll of programming classes and projects.'],
    scaling: 'Attribute: Knowledge.',
    acquisition: { start: true, text: 'Everyone starts with it.', hint: 'everyone has it' },
    loss: null,
    limits: 'None.',
    battle: {
      actions: ['writeCode'],
      text: 'Write Code: your basic action. 3 + 1.2 x Knowledge.',
    },
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    icon: 'presentation',
    description: 'Finished work you can show people. Proof beats promises.',
    type: 'passive',
    tags: { classification: ['Creative', 'Technical'], function: ['Offensive'], association: ['Projects', 'Creativity'], scaling: 'accomplishment' },
    general: ['Adds an action that shows off your projects.', 'Grows with every project you finish.', 'Counts most when someone wants to see your work, least in an emergency.'],
    exact: [
      'Battle Action "Show Portfolio": 4 + 1.6 x Portfolio strength + 0.5 x Creativity.',
      'Every finished project adds to its strength: 1 to 6, more for a harder project and a better result.',
      'Ready every third turn. Used when nothing else ready adds more.',
      'Presentation: The Job Hunt and The Pitch Meeting count it x1.5, The Technical Interview x1.25, The Deadline x0.75, The Legacy Codebase and The Production Outage x0.5.',
    ],
    scaling: 'Accomplishment: finished projects. Creativity adds a little.',
    acquisition: { requires: { projects: 1 }, text: 'Finish your first project.', hint: 'finishing a project' },
    loss: { text: 'Lost if your computer dies and you never recover the files. Finishing another project brings it back.', note: 'Your project files died with the laptop.' },
    limits: 'Every third turn at most.',
    battle: {
      actions: ['showPortfolio'],
      text: 'Show Portfolio: every third turn. 4 + 1.6 x Projects + 0.5 x Creativity.',
    },
  },
  {
    id: 'teamwork',
    eventOdds: { team: 1.5 }, // Version 1.7: events with these tags are likelier (data/events.js)
    name: 'Teamwork',
    icon: 'users',
    description: 'You know how to work with other people, so other people work with you.',
    type: 'passive',
    tags: { classification: ['Social'], function: ['Offensive', 'Defensive'], association: ['Charisma', 'Clubs'], scaling: 'attribute' },
    general: ['A teammate works beside you in every challenge.', 'They do more as your Charisma grows.', 'Problems that need two people hurt less.'],
    exact: [
      'A Teammate acts on their own timer (every 3.2 s): 2 + 0.8 x Charisma.',
      'Merge Conflict costs half as much Energy.',
      'The Deadline counts the Teammate x1.5.',
    ],
    scaling: 'Attribute: Charisma.',
    acquisition: { requires: { clubs: 2 }, text: 'Take part in clubs twice (any club, any year).', hint: 'joining clubs' },
    loss: null,
    limits: "The Teammate's actions are not yours: they don't count toward Show Portfolio or User Feedback.",
    battle: {
      actions: ['teammate'],
      text: 'Teammate: an ally acts on their own timer. 2 + 0.8 x Charisma.',
    },
    facts: ['onetTeamwork'],
  },
  {
    id: 'professionalReferral',
    eventOdds: { recruiter: 1.5 }, // Version 1.7: events with these tags are likelier (data/events.js)
    name: 'Professional Referral',
    icon: 'handshake',
    description: 'Someone inside is willing to say your name out loud.',
    type: 'passive',
    tags: { classification: ['Social', 'Professional'], function: ['Opportunity'], association: ['Charisma'], scaling: 'static' },
    general: ['Getting hired takes less.', 'Helps most at the very start of your career.'],
    exact: ['The Job Hunt and The Technical Interview start with a meter 25% shorter.'],
    scaling: 'Static.',
    acquisition: { requires: { charisma: 6 }, text: 'Reach Charisma 6.', hint: 'knowing enough people (Charisma)' },
    loss: null,
    limits: 'Only the first two challenges.',
    battle: {
      effect: { kind: 'bossHealth', bossHealthPct: -25, bosses: ['jobHunt', 'techInterview'] },
      text: 'The first two challenges start with a meter 25% shorter.',
    },
  },
  {
    id: 'realExperience',
    name: 'Real Experience',
    icon: 'briefcase',
    description: 'You have done this for real, with real stakes, for a real boss.',
    type: 'passive',
    tags: { classification: ['Professional'], function: ['Offensive', 'Defensive'], association: ['Internships'], scaling: 'static' },
    general: ['Everything your side does counts for more.', 'You start every challenge strong.', '"Experience required" stops being a problem.'],
    exact: [
      '+15% to everything your side adds.',
      'Your first attack in each challenge counts double.',
      '"Entry Level, 3 Years Experience Required" costs half as much Energy.',
    ],
    scaling: 'Static.',
    acquisition: { requires: { internships: 1 }, text: 'Complete an internship.', hint: 'an internship' },
    loss: null,
    limits: 'None.',
    battle: {
      effect: { kind: 'passive', firstActionMultiplier: 2, damageBonusPct: 15 },
      text: 'First action each challenge counts double. +15% always.',
    },
  },
  {
    id: 'userFeedback',
    name: 'User Feedback',
    icon: 'messages-square',
    description: 'Real people use something you made, and they tell you what is wrong with it.',
    type: 'passive',
    tags: { classification: ['Creative', 'Professional'], function: ['Offensive'], association: ['Users'], scaling: 'accomplishment' },
    general: ['Your work gets better the longer a challenge goes on.', 'People who make things for real users are harder to stump.'],
    exact: ['Each action of yours adds +1 to the ones after it, up to +8.', '"Is It Fun?" costs half as much Energy.'],
    scaling: 'Accomplishment: grows during each challenge.',
    acquisition: { requires: { users: 1 }, text: 'Finish a project with a Good or Excellent result (it finds real users), or fix a user\'s bug in an event.', hint: 'a project good enough that people use it' },
    loss: null,
    limits: 'Starts again from +0 in every challenge.',
    battle: {
      effect: { kind: 'passive', damagePerAction: 1, cap: 8 },
      text: 'Each of your actions adds +1 to the next ones (up to +8).',
    },
    facts: ['ryanUserBase'],
  },
  {
    id: 'fundamentals',
    name: 'Fundamentals',
    icon: 'book-open',
    description: 'You know why it works, not just that it works.',
    type: 'passive',
    tags: { classification: ['Academic', 'Technical'], function: ['Defensive'], association: ['Classes'], scaling: 'static' },
    general: ['Technical questions shake you less.'],
    exact: ['Technical attacks cost 25% less Energy (Whiteboard Problem, Undocumented Function, "What\'s the Root Cause?").'],
    scaling: 'Static.',
    acquisition: { requires: { classesPassed: 5 }, text: 'Pass five classes.', hint: 'keeping up with your classes' },
    loss: null,
    limits: 'Technical attacks only.',
    battle: {
      effect: { kind: 'passive', technicalDamageTakenPct: -25 },
      text: 'Technical attacks cost 25% less Energy.',
    },
  },
  {
    id: 'aiLiteracy',
    name: 'AI Literacy',
    icon: 'bot',
    description: 'You know what AI is good for (the boring parts) and what it is not (the thinking).',
    type: 'passive',
    tags: { classification: ['Technical'], function: ['Offensive'], association: ['AI use'], scaling: 'accomplishment' },
    general: ['AI handles your boilerplate, so every action goes a little further.', 'The more you have worked with AI, the more it does.', 'Only as long as you can explain what it wrote.'],
    exact: [
      '+2 on every action of yours for each time you have used AI (shortcuts and lessons alike), up to +8.',
      'With the hidden condition AI Dependency, "Explain Your Code" and "What\'s the Root Cause?" switch it off for the rest of that challenge.',
    ],
    scaling: 'Accomplishment: times you have used AI.',
    acquisition: {
      requires: { aiShortcuts: 1 },
      text: 'Use AI to learn something (an event reply), or let AI do your work for the first time.',
      hint: 'using AI to learn, not to skip the work',
    },
    loss: null,
    limits: 'Can be switched off during a challenge if you lean on AI too much.',
    battle: {
      effect: { kind: 'passive', damagePerUse: 2, cap: 8 },
      text: '+2 on every action for each time you have used AI (up to +8).',
    },
    facts: ['ryanAi'],
  },

  // ------------------------------------------------ money
  {
    id: 'financialFreedom',
    eventOdds: { money: 0.5 }, // Version 1.7: events with these tags are likelier (data/events.js)
    name: 'Financial Freedom',
    icon: 'gem',
    description: 'Money has never been the thing that decided what you could do.',
    type: 'passive',
    tags: { classification: ['Financial'], function: ['Economy'], association: ['Finances'], scaling: 'static' },
    general: ['Money arrives without you asking.', 'A bill can never end your run.'],
    exact: ['+$200 at the start of every Round.', 'Family always covers a required payment you cannot make.'],
    scaling: 'Static.',
    acquisition: { finance: 'onePercent', text: 'Choose the 1% financial background.', hint: 'being born into it' },
    loss: null,
    limits: 'None.',
    battle: null,
    effect: { moneyPerRound: 2 },
  },
  {
    id: 'borrowMoney',
    name: 'Borrow Money',
    icon: 'hand-coins',
    description: 'A friend who would lend you money, and trusts you to pay it back.',
    type: 'conditional',
    tags: { classification: ['Financial', 'Social'], function: ['Economy'], association: ['Charisma'], scaling: 'attribute' },
    general: ['When you are short for the rent or the bills, a friend offers a loan.', 'The better you are with people, the more they will lend.', 'Friends remember who paid them back.'],
    exact: [
      'When you leave for a challenge and cannot pay the rent, a friend offers $200, plus $100 for every 3 Charisma (at most $500). Once per Round.',
      'You pay it back at the start of the next Round, after your paycheck arrives.',
      'In college: offered when the end-of-year bills are due and you are short, once a year. It comes due when the next year starts.',
      'While you owe, you carry the hidden condition Outstanding Debt and cannot borrow again.',
    ],
    scaling: 'Attribute: Charisma.',
    acquisition: { requires: { friends: 1, charisma: 3 }, text: 'Make a friend (Hang Out, Dinner, a Party, a Study Group or a Gaming Night) and reach Charisma 3.', hint: 'making friends' },
    loss: { text: 'Lost if you cannot repay in full when it is due. Making a new friend brings it back.', note: "You couldn't pay your friend back in full." },
    limits: 'Only when a payment is due and you are short. Once per Round. Not while you still owe.',
    battle: null,
    effect: { base: 2, perCharisma: 3, max: 5 },
  },
  {
    id: 'sideHustle',
    name: 'Side Hustle',
    icon: 'badge-dollar-sign',
    description: 'You always know a way to turn a free evening into rent money.',
    type: 'conditional',
    tags: { classification: ['Financial', 'Professional'], function: ['Economy'], association: ['Discipline'], scaling: 'attribute' },
    general: ['When you are preparing, you can pick up paid work.', 'The more disciplined you are, the more it pays.'],
    exact: ['Once per Round, at the Employment Agency: spend 2 Time for $200, plus $100 for every 2 Discipline (at most $600).'],
    scaling: 'Attribute: Discipline.',
    acquisition: { did: { work: 2 }, text: 'Work a job in two different years of college.', hint: 'working through college' },
    loss: null,
    limits: 'Once per Round. Uses 2 Time.',
    battle: null,
    effect: { base: 2, perDiscipline: 2, max: 6 },
  },
  {
    id: 'bargaining',
    name: 'Bargaining',
    icon: 'tags',
    description: 'You have stood behind a counter. You know what things really cost.',
    type: 'passive',
    tags: { classification: ['Financial', 'Social'], function: ['Economy'], association: ['Charisma'], scaling: 'static' },
    general: ['Expensive things cost you a little less.'],
    exact: ['Shop items that cost $300 or more cost $100 less.'],
    scaling: 'Static.',
    acquisition: { requires: { charisma: 5 }, did: { work: 1 }, text: 'Work a job for a year and reach Charisma 5.', hint: 'working with customers' },
    loss: null,
    limits: 'Shop items only.',
    battle: null,
    effect: { discount: 1, onCostAtLeast: 3 },
  },

  // ------------------------------------------------ people, habits, accomplishments
  {
    id: 'networking',
    eventOdds: { professional: 1.5, recruiter: 1.5 }, // Version 1.7: events with these tags are likelier (data/events.js)
    name: 'Networking',
    icon: 'mail',
    description: 'You write to strangers, and some of them write back.',
    type: 'passive',
    tags: { classification: ['Social', 'Professional'], function: ['Opportunity'], association: ['Charisma'], scaling: 'static' },
    general: ['Internships and professional events go a little better.'],
    exact: ['+1 to the roll of every internship and of the Networking Event.'],
    scaling: 'Static.',
    acquisition: { did: { outreach: 2 }, text: 'Go to a Career Fair or a Networking Event twice, without it going badly.', hint: 'reaching out to people' },
    loss: null,
    limits: 'College only.',
    battle: null,
    college: true,
    facts: ['ryanReachOut'],
  },
  {
    id: 'healthyRoutine',
    eventOdds: { burnout: 0.5 }, // Version 1.7: events with these tags are likelier (data/events.js)
    name: 'Healthy Routine',
    icon: 'bed',
    description: 'You learned early that rest is part of the work.',
    type: 'passive',
    tags: { classification: ['Wellbeing'], function: ['Recovery'], association: ['Energy'], scaling: 'static' },
    general: ['You recover more between challenges.'],
    exact: ['After a win you get back 45% of your max Energy instead of 40%.'],
    scaling: 'Static.',
    acquisition: { did: { rest: 3 }, text: 'Rest in three different years of college.', hint: 'resting regularly in college' },
    loss: null,
    limits: 'None.',
    battle: null,
    effect: { afterWinRestorePct: 5 },
    facts: ['iacovidesRelief'],
  },
  {
    id: 'academicHonors',
    name: 'Academic Honors',
    icon: 'award',
    description: 'You graduated near the top of your class, and it says so on the paper.',
    type: 'passive',
    tags: { classification: ['Academic', 'Professional'], function: ['Opportunity'], association: ['GPA'], scaling: 'static' },
    general: ['Your degree opens the first door a little wider.'],
    exact: ['The Job Hunt starts with a meter 10% shorter.'],
    scaling: 'Static.',
    acquisition: { requires: { gpa: 3.5 }, at: 'graduation', text: 'Graduate with a GPA of 3.5 or more (Academic Excellence).', hint: 'graduating with top marks' },
    loss: null,
    limits: 'The Job Hunt only.',
    battle: {
      effect: { kind: 'bossHealth', bossHealthPct: -10, bosses: ['jobHunt'] },
      text: 'The Job Hunt starts with a meter 10% shorter.',
    },
    facts: ['blsDegree'],
  },
  {
    id: 'employerRecognition',
    name: 'Employer Recognition',
    icon: 'trophy',
    description: 'You did so well that someone with a budget noticed.',
    type: 'passive',
    tags: { classification: ['Professional'], function: ['Economy'], association: ['Challenges'], scaling: 'static' },
    general: ['Your paychecks are a little bigger.'],
    exact: ['Every paycheck after it is $100 bigger.'],
    scaling: 'Static.',
    acquisition: { manual: true, text: 'Finish a challenge with 3 stars.', hint: 'finishing a challenge with Energy to spare' },
    loss: null,
    limits: 'None.',
    battle: null,
    effect: { paycheckBonus: 1 },
  },

  // ------------------------------------------------ earned by doing a class well (Version 1.3)
  {
    id: 'publicSpeaking',
    name: 'Public Speaking',
    icon: 'mic',
    description: 'You can stand in front of a room and say what you mean.',
    type: 'passive',
    tags: { classification: ['Social', 'Academic'], function: ['Opportunity'], association: ['Charisma'], scaling: 'static' },
    general: ['Anything where you have to talk to a room goes a little better.', 'Adds an action where you explain your work to the room.'],
    exact: ['Battle Action "Present": 3 + 1.2 x Charisma, every third turn (presentation).', 'In college: +1 to the roll of Debate Club, Entrepreneurship Club, Student Government, a Party, a Career Fair, a Networking Event and the Independent Startup.'],
    scaling: 'Attribute: Charisma.',
    acquisition: { manual: true, text: 'Get a Good or Excellent result (a B or better) in Public Speaking.', hint: 'doing well in a speaking class' },
    loss: null,
    limits: 'Every third turn at most.',
    battle: {
      actions: ['present'],
      text: 'Present: every third turn. 3 + 1.2 x Charisma.',
    },
    college: true,
  },
  {
    id: 'gameDesign',
    name: 'Game Design',
    icon: 'dices',
    description: 'You know why a game is fun, which is harder than knowing that it is.',
    type: 'passive',
    tags: { classification: ['Creative', 'Academic'], function: ['Opportunity'], association: ['Creativity'], scaling: 'static' },
    general: ['Anything to do with making games goes a little better.', 'Your ideas land better in a challenge.'],
    exact: ['"Pitch an Idea" adds 30% more.', 'In college: +1 to the roll of the Small Video Game, the Multiplayer Game, the Game Development Club and both game internships.'],
    scaling: 'Static.',
    acquisition: { manual: true, text: 'Get a Good or Excellent result (a B or better) in Game Design.', hint: 'doing well in a game design class' },
    loss: null,
    limits: 'None.',
    battle: {
      effect: { kind: 'passive', actionBonusPct: 30, action: 'pitchIdea' },
      text: 'Pitch an Idea adds 30% more.',
    },
    college: true,
    facts: ['ghagProducts'],
  },

  // ------------------------------------------------ personality (Version 1.4)
  // Starting skills: each personality type (data/creator.js) starts with two.
  // effect.college (engine/college.js):
  //   twice       roll two dice, keep the better, on these: an activity id,
  //               'cat:<category>', or 'classes:<difficulty>'
  //   firstTime   +1 to the roll of an activity you have never done before
  //   energySaved { cat, amount }: activities in that category cost less Energy
  //   restBonus   Rest activities give this much more Energy
  //   jobPay      jobs (Employment) pay this much more (in $100)
  //   plus + on   +plus to the roll of these (same targets as twice)
  // effect.ignoreEventDownsides: the bad side of an event's reply does nothing.
  {
    id: 'analyticalMind',
    name: 'Analytical Mind',
    icon: 'brain-circuit',
    description: "You take a hard problem apart until it is a few easy ones.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Academic"], function: ["Opportunity"], association: ["Knowledge"], scaling: 'static' },
    general: ["Demanding classes go better for you."],
    exact: ["In college: roll two dice in Moderate, Hard and Very Hard classes and keep the better."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Moderate, Hard and Very Hard classes only.",
    battle: null,
    effect: { college: { twice: ['classes:moderate', 'classes:hard', 'classes:veryHard'] } },
  },
  {
    id: 'attentionToDetail',
    name: 'Attention to Detail',
    icon: 'scan-search',
    description: "You read the instructions. All of them.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Academic"], function: ["Opportunity"], association: ["Discipline"], scaling: 'static' },
    general: ["Introductory classes go better for you."],
    exact: ["In college: roll two dice in Easy classes and keep the better."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Easy classes only.",
    battle: null,
    effect: { college: { twice: ['classes:easy'] } },
  },
  {
    id: 'curiosity',
    name: 'Curiosity',
    icon: 'telescope',
    description: "You build things just to find out how they work.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Creative"], function: ["Opportunity"], association: ["Projects"], scaling: 'static' },
    general: ["Your own projects go better."],
    exact: ["In college: roll two dice on every Project and keep the better."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Projects only.",
    battle: null,
    effect: { college: { twice: ['cat:projects'] } },
  },
  {
    id: 'leadership',
    name: 'Leadership',
    icon: 'crown',
    description: "When a group stalls, you are the one who says \"OK, here is the plan.\"",
    type: 'passive',
    tags: { classification: ["Behavioral", "Social"], function: ["Opportunity"], association: ["Clubs"], scaling: 'static' },
    general: ["Clubs go better for you."],
    exact: ["In college: roll two dice in every Club and keep the better."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Clubs only.",
    battle: null,
    effect: { college: { twice: ['cat:clubs'] } },
  },
  {
    id: 'emotionalIntelligence',
    eventOdds: { help: 1.5 }, // Version 1.7: events with these tags are likelier (data/events.js)
    name: 'Emotional Intelligence',
    icon: 'heart-handshake',
    description: "You notice how people feel, and what to say next.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Social"], function: ["Opportunity"], association: ["Charisma"], scaling: 'static' },
    general: ["Time with people goes better, and so does working beside them."],
    exact: ["In college: roll two dice in every Socialize activity that is rolled, every Club and every Internship, and keep the better."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Socialize, Clubs and Internships only.",
    battle: null,
    effect: { college: { twice: ['cat:socialize', 'cat:clubs', 'cat:internships'] } },
  },
  {
    id: 'quickLearner',
    name: 'Quick Learner',
    icon: 'zap',
    description: "New things are less scary to you than old things are boring.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Academic"], function: ["Opportunity"], association: ["Adaptability"], scaling: 'static' },
    general: ["Anything new you try outside class goes a little better."],
    exact: ["In college: +1 to the roll of any activity outside Classes the first time you do it."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "First time only, for each activity. Not classes.",
    battle: null,
    effect: { college: { firstTime: 1 } },
  },
  {
    id: 'focus',
    name: 'Focus',
    icon: 'focus',
    description: "You can sit through a two-hour lecture and still take notes at the end.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Academic", "Wellbeing"], function: ["Recovery"], association: ["Discipline"], scaling: 'static' },
    general: ["Classes wear you out less."],
    exact: ["In college: every class costs 2 less Energy."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Classes only.",
    battle: null,
    effect: { college: { energySaved: { cat: 'classes', amount: 2 } } },
  },
  {
    id: 'stressManagement',
    eventOdds: { burnout: 0.5 }, // Version 1.7: events with these tags are likelier (data/events.js)
    name: 'Stress Management',
    icon: 'leaf',
    description: "You know how to switch off, and you do it before you have to.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Wellbeing"], function: ["Recovery"], association: ["Energy"], scaling: 'static' },
    general: ["Rest does you more good.", "You bounce back faster after a challenge."],
    exact: ["In college: every Rest activity gives 4 more Energy.", "After a win you get back 10% more of your max Energy (stacks with Healthy Routine)."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "None.",
    battle: null,
    effect: { college: { restBonus: 4 }, afterWinRestorePct: 10 },
    facts: ["iacovidesRelief"],
  },
  {
    id: 'negotiation',
    name: 'Negotiation',
    icon: 'scale',
    description: "You ask for more. Sometimes you get it.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Financial"], function: ["Economy"], association: ["Charisma"], scaling: 'static' },
    general: ["Your jobs pay a little more."],
    exact: ["In college: every job in Employment pays $100 more (a job that paid nothing still pays nothing)."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Jobs only.",
    battle: null,
    effect: { college: { jobPay: 1 } },
  },
  {
    id: 'resilience',
    name: 'Resilience',
    icon: 'shield',
    description: "Bad news bounces off you. Mostly.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Wellbeing"], function: ["Defensive"], association: ["Adaptability"], scaling: 'static' },
    general: ["Setbacks in events cost you nothing."],
    exact: ["The negative side of an event reply (a cost in Money, Energy or an attribute) does not happen. The good side still does."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Events only.",
    battle: null,
    effect: { ignoreEventDownsides: true },
  },
  {
    id: 'strategicThinking',
    name: 'Strategic Thinking',
    icon: 'compass',
    description: "You see the second move before you make the first.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Technical"], function: ["Offensive"], association: ["Knowledge"], scaling: 'static' },
    general: ["Technical challenges go better."],
    exact: ["+8% to everything your side adds in The Technical Interview and The Legacy Codebase."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Those two challenges only.",
    battle: {
      effect: { kind: 'passive', damageBonusPct: 8, bosses: ['techInterview', 'legacyCodebase'] },
      text: "+8% in The Technical Interview and The Legacy Codebase.",
    },
  },
  {
    id: 'timeManagement',
    name: 'Time Management',
    icon: 'calendar-clock',
    description: "You start early. You finish early. People find it suspicious.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Professional"], function: ["Defensive"], association: ["Discipline"], scaling: 'static' },
    general: ["Deadlines hurt you less."],
    exact: ["The Deadline's attacks cost 25% less Energy."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "The Deadline only.",
    battle: {
      effect: { kind: 'passive', damageTakenPct: -25, bosses: ['deadline'] },
      text: "The Deadline's attacks cost 25% less Energy.",
    },
  },
  {
    id: 'activeListening',
    name: 'Active Listening',
    icon: 'ear',
    description: "You let people finish their sentence, so they keep working with you.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Social"], function: ["Offensive"], association: ["Charisma"], scaling: 'static' },
    general: ["Your teammate does more with you."],
    exact: ["If you have a Teammate (the Teamwork skill), it adds 25% more."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Needs the Teamwork skill to matter.",
    battle: {
      effect: { kind: 'passive', teammateDamagePct: 25 },
      text: "Your Teammate adds 25% more.",
    },
  },
  {
    id: 'creativeProblemSolving',
    name: 'Creative Problem Solving',
    icon: 'puzzle',
    description: "When the obvious answer is wrong, you have three others.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Creative"], function: ["Offensive"], association: ["Creativity"], scaling: 'static' },
    general: ["Your own projects go a little better.", "Your finished work impresses people more."],
    exact: ["In college: +1 to the roll of every Project.", "If you have the Portfolio skill, Show Portfolio adds 25% more."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Needs the Portfolio skill to matter.",
    battle: {
      effect: { kind: 'passive', actionBonusPct: 25, action: 'showPortfolio' },
      text: "Show Portfolio adds 25% more.",
    },
    effect: { college: { plus: 1, on: ['cat:projects'] } },
  },
  {
    id: 'composure',
    name: 'Composure',
    icon: 'anchor',
    description: "The worse it gets, the calmer you look.",
    type: 'passive',
    tags: { classification: ["Behavioral", "Wellbeing"], function: ["Offensive"], association: ["Adaptability"], scaling: 'static' },
    general: ["You do your best work when things look worst."],
    exact: ["+20% to everything your side adds while your Energy is under 30% of your max."],
    scaling: 'Static.',
    acquisition: { personality: true, text: 'Some personalities start with it.', hint: 'your personality' },
    loss: null,
    limits: "Only while your Energy is low.",
    battle: {
      effect: { kind: 'passive', lowEnergyBonusPct: 20, belowPct: 30 },
      text: "+20% while your Energy is under 30%.",
    },
  },
];
