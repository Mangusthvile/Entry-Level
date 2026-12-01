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
                     requires  minimum stats or counters, e.g. { projects: 1 }
                     did       college activities done, e.g. { rest: 3 }
                               ('work' counts Part-time Jobs and years with a locked job)
                     at        'graduation': requires is only checked on graduation day
                     manual    handed out by a rule somewhere else (an event
                               reply, a fight result)
    loss             null (can't be lost), or { text, note }: text is the rule (Dictionary),
                     note is what the watch says when it happens
    limits           any restriction, in words
    battle           what it does in a fight (engine/battle.js), or null
                     action   an action it gives you:
                              { name, kind: 'attack' | 'ally', damage: { base, per, stat, plus } }
                              damage = base + per x stat (+ plus)
                     effect   a constant effect, e.g. { damageBonusPct: 15 }
                     text     the whole thing in one line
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
    exact: ['Battle Action "Write Code": 3 + 1.2 x Knowledge.', 'It is the action you take whenever nothing stronger is ready.'],
    scaling: 'Attribute: Knowledge.',
    acquisition: { start: true, text: 'Everyone starts with it.', hint: 'everyone has it' },
    loss: null,
    limits: 'None.',
    battle: {
      action: { name: 'Write Code', kind: 'attack', damage: { base: 3, per: 1.2, stat: 'knowledge' } },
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
    general: ['Adds an action that shows off your projects.', 'Grows with every project you finish.', 'Counts most while you are trying to get hired.'],
    exact: [
      'Battle Action "Show Portfolio": 4 + 1.6 x Projects + 0.5 x Creativity.',
      'Used on every third action, when it would add more than Write Code.',
      'The Job Hunt and The Pitch Meeting count it x1.5.',
    ],
    scaling: 'Accomplishment: finished projects. Creativity adds a little.',
    acquisition: { requires: { projects: 1 }, text: 'Finish your first project.', hint: 'finishing a project' },
    loss: { text: 'Lost if your computer dies and you never recover the files. Finishing another project brings it back.', note: 'Your project files died with the laptop.' },
    limits: 'Every third action only.',
    battle: {
      action: { name: 'Show Portfolio', kind: 'attack', everyNthAction: 3, damage: { base: 4, per: 1.6, stat: 'projects', plus: { creativity: 0.5 } } },
      text: 'Show Portfolio: every third action. 4 + 1.6 x Projects + 0.5 x Creativity.',
    },
  },
  {
    id: 'teamwork',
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
    acquisition: { requires: { clubs: 2 }, text: 'Join clubs twice.', hint: 'joining clubs' },
    loss: null,
    limits: "The Teammate's actions are not yours: they don't count toward Show Portfolio or User Feedback.",
    battle: {
      action: { name: 'Teammate', kind: 'ally', damage: { base: 2, per: 0.8, stat: 'charisma' } },
      text: 'Teammate: an ally acts on their own timer. 2 + 0.8 x Charisma.',
    },
    facts: ['onetTeamwork'],
  },
  {
    id: 'professionalReferral',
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
      'Your first action in each challenge counts double.',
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
    acquisition: { requires: { users: 1 }, text: 'Get a real user for one of your projects.', hint: 'shipping a project to real users' },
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
    tags: { classification: ['Academic', 'Technical'], function: ['Defensive'], association: ['Coursework'], scaling: 'static' },
    general: ['Technical questions shake you less.'],
    exact: ['Technical attacks cost 25% less Energy (Whiteboard Problem, Undocumented Function, "What\'s the Root Cause?").'],
    scaling: 'Static.',
    acquisition: { requires: { grades: 6 }, text: 'Reach Coursework 6.', hint: 'keeping up with your classes' },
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
      text: 'Use AI to learn something (an event reply), or use AI for the first time.',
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
    general: ['When you are preparing, you can ask a friend for a loan.', 'The better you are with people, the more they will lend.', 'Friends remember who paid them back.'],
    exact: [
      'Once per Round, at the Café: borrow $200, plus $100 for every 3 Charisma (at most $500). It does not use a prep action.',
      'It comes straight back out of your paycheck after the next challenge.',
      'While you owe, you carry the hidden condition Outstanding Debt and cannot borrow again.',
    ],
    scaling: 'Attribute: Charisma.',
    acquisition: { requires: { clubs: 1, charisma: 3 }, text: 'Make a friend (join a club) and reach Charisma 3.', hint: 'making friends' },
    loss: { text: 'Lost if you cannot repay in full when it is due. Making a new friend (joining another club) brings it back.', note: "You couldn't pay your friend back in full." },
    limits: 'Once per Round. Not while you still owe.',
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
    exact: ['Once per Round, at your Apartment: spend one prep action for $200, plus $100 for every 2 Discipline (at most $600).'],
    scaling: 'Attribute: Discipline.',
    acquisition: { did: { work: 2 }, text: 'Work through two years of college (a Part-time Job, or the job your finances lock you into).', hint: 'working through college' },
    loss: null,
    limits: 'Once per Round. Uses a prep action.',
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
    name: 'Networking',
    icon: 'mail',
    description: 'You write to strangers, and some of them write back.',
    type: 'passive',
    tags: { classification: ['Social', 'Professional'], function: ['Opportunity'], association: ['Charisma'], scaling: 'static' },
    general: ['Internship offers come a little easier.'],
    exact: ['Counts as +1 toward internship offers (Projects + Charisma + 1).'],
    scaling: 'Static.',
    acquisition: { did: { reachOut: 2 }, text: 'Reach Out twice.', hint: 'reaching out to people' },
    loss: null,
    limits: 'College only.',
    battle: null,
    effect: { internshipScore: 1 },
    facts: ['ryanReachOut'],
  },
  {
    id: 'healthyRoutine',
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
    tags: { classification: ['Academic', 'Professional'], function: ['Opportunity'], association: ['Coursework'], scaling: 'static' },
    general: ['Your degree opens the first door a little wider.'],
    exact: ['The Job Hunt starts with a meter 10% shorter.'],
    scaling: 'Static.',
    acquisition: { requires: { grades: 9 }, at: 'graduation', text: 'Graduate with Coursework 9 or more.', hint: 'graduating with top marks' },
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
];
