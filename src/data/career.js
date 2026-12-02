/*
  Career phase (PLAN.md section 8; design document "Career Preparation and Shops").
  Version 1.5 replaced the 2-action prep map with a city of 12 places.

  A ROUND is a preparation phase in the city, then a fight. The rounds are
  numbered at the top of the screen. Each round has some Time to spend at the
  places; buying things costs no Time.

  Money is in points of $100 (stats.js MONEY_UNIT). All names, lines and
  numbers are a first pass (DRAFT): balance is Version 1.11.
*/

export const PREP = {
  // Time to spend in each round (round 1 first). The design: "6 to 8, rising".
  timePerRound: [4, 4, 5, 5, 6],
  // Rent, paid every round when you leave for the fight (engine/resources.js
  // payRequired: family may cover it, by finances; nobody can = the run ends).
  rent: 3,
  // A paycheck at the start of every round once you have a job. You get the
  // job by beating this boss (The Job Hunt). Employer Recognition adds to it.
  paycheck: 5,
  employedAfter: 'jobHunt',
  // Most consumables you can carry at once. Equipment and utilities don't count.
  maxConsumables: 5,
  // Halfway through a round's Time the events arrive (engine/events.js cityEvents):
  // an emergency or consequence in any round, one from the pool from this round on.
  // (Round 1 was tried in Version 1.7: random events before The Job Hunt cost
  // the balanced build 7 points, mostly by losing Portfolio before its best fight.)
  eventsFromRound: 2,
  // An event tied to a place (when.places) is this many times as likely right after you did something there.
  placeEventOdds: 3,
};

/*
  The 12 places. Every attribute has at least one place where it grows.
    keeper     the person behind the counter: name, role, greeting, and a look
               made with the portrait maker (data/avatars.js shape)
    room       the interior picture, drawn in code (src/ui/placeParts.js):
               wall and floor colours, the sign over the counter, the props
    sells      item ids sold here (ITEMS below)
    builds     what it is mostly for (one word, for the city's name plates)
*/
const look = (o) => ({ skinTone: '1', frame: '#8b96a3', ...o });
export const PLACES = [
  {
    id: 'cafe', name: 'Café', icon: 'coffee', color: '#e3b341', builds: 'Charisma',
    about: 'Coffee, regulars, and people who know people.',
    keeper: { name: 'Maya', role: 'Barista', hello: "Hey! Grab a seat. Half the people in here are developers, you know.",
      look: look({ skinTone: '2', parts: { body: { id: 'Body/2' }, eyes: { id: 'Eyes/Happy Closed', color: '#7a5230' }, eyebrows: { id: 'Eyebrows/Calm' }, nose: { id: 'Nose/Button' }, mouth: { id: 'Mouth/Smiling' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Bob', color: '#4a3328' }, bangs: { id: 'Bangs/Straight', color: '#4a3328' }, inner: { id: 'Inner/Crew', color: '#f0ead8' }, outer: { id: 'Outer/Overall', color: '#7d5d5d' } } }) },
    room: { wall: '#c9a27a', floor: '#7a5537', counter: '#5a3a26', props: 'cups' },
    sells: ['coffee', 'pastry'],
  },
  {
    id: 'library', name: 'Library', icon: 'library', color: '#58a6ff', builds: 'Knowledge',
    about: 'Quiet tables, fast wifi, every book you need.',
    keeper: { name: 'Mr. Okafor', role: 'Librarian', hello: 'Shh. The programming books are on the third floor. So is the good chair.',
      look: look({ skinTone: '4', parts: { body: { id: 'Body/4' }, eyes: { id: 'Eyes/Calm', color: '#4a3328' }, eyebrows: { id: 'Eyebrows/Bushyneutral' }, nose: { id: 'Nose/Straight' }, mouth: { id: 'Mouth/Neutral' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Shavedn', color: '#2b2330' }, inner: { id: 'Inner/Tie', color: '#3d5a9a' }, outer: { id: 'Outer/Vsweater', color: '#5c9a4a' }, access1: { id: 'Access/Glass Round', color: '#4a4f5c' } } }) },
    room: { wall: '#8fa3b8', floor: '#5a4a3c', counter: '#4a3a2e', props: 'books' },
    sells: [],
  },
  {
    id: 'coworking', name: 'Coworking Space', icon: 'laptop', color: '#a78bfa', builds: 'Experience',
    about: 'Shared desks and people shipping real things.',
    keeper: { name: 'Dana', role: 'Community manager', hello: 'Hot desk is yours. Someone in the corner is launching an app today, say hi.',
      look: look({ skinTone: '1', parts: { body: { id: 'Body/1' }, eyes: { id: 'Eyes/Sly', color: '#5c9a4a' }, eyebrows: { id: 'Eyebrows/Raised' }, nose: { id: 'Nose/Tiny' }, mouth: { id: 'Mouth/Smirk' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Undercut', color: '#c0483c' }, bangs: { id: 'Bangs/Sweep', color: '#c0483c' }, inner: { id: 'Inner/Tank', color: '#2b2330' }, outer: { id: 'Outer/Hoodie', color: '#8a63d2' } } }) },
    room: { wall: '#b8b4c8', floor: '#4a4f5c', counter: '#3a3f4c', props: 'screens' },
    sells: [],
  },
  {
    id: 'gym', name: 'Gym', icon: 'dumbbell', color: '#ff7eb6', builds: 'Discipline',
    about: 'Showing up is most of it.',
    keeper: { name: 'Coach Rivera', role: 'Trainer', hello: 'Consistency beats intensity. Also, you sit too much. Everyone who codes does.',
      look: look({ skinTone: '3', parts: { body: { id: 'Body/3' }, eyes: { id: 'Eyes/Anger', color: '#4a3328' }, eyebrows: { id: 'Eyebrows/Bushy' }, nose: { id: 'Nose/Flat' }, mouth: { id: 'Mouth/Teef' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Locs', color: '#2b2330' }, backhair: { id: 'BackHair/Pony', color: '#2b2330' }, inner: { id: 'Inner/Tank', color: '#e87aa4' }, access1: { id: 'Access/Headband', color: '#f0ead8' } } }) },
    room: { wall: '#9aa0a8', floor: '#3a3f4c', counter: '#2b2330', props: 'weights' },
    sells: [],
  },
  {
    id: 'studio', name: 'Creative Studio', icon: 'palette', color: '#39c5bb', builds: 'Creativity',
    about: 'Sketches on every wall and a prototype on every table.',
    keeper: { name: 'Jun', role: 'Studio lead', hello: 'Bad ideas welcome. You have to get through them to reach the good ones.',
      look: look({ skinTone: '1', parts: { body: { id: 'Body/1' }, eyes: { id: 'Eyes/Big', color: '#3fb0a0' }, eyebrows: { id: 'Eyebrows/Calm' }, nose: { id: 'Nose/Button' }, mouth: { id: 'Mouth/Blep' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Wavy', color: '#8a63d2' }, bangs: { id: 'Bangs/Pixie', color: '#8a63d2' }, inner: { id: 'Inner/Turtleneck', color: '#e3b341' }, misc: { id: 'Misc/Freckles' } } }) },
    room: { wall: '#e0c2ae', floor: '#6b5a4c', counter: '#4a3a2e', props: 'easels' },
    sells: [],
  },
  {
    id: 'community', name: 'Community Center', icon: 'users', color: '#3fb950', builds: 'Adaptability',
    about: 'Something new on the board every week.',
    keeper: { name: 'Ms. Bell', role: 'Coordinator', hello: "We need one more for the team challenge. You don't need to know how. Nobody does.",
      look: look({ skinTone: '2', parts: { body: { id: 'Body/2' }, eyes: { id: 'Eyes/Gentle', color: '#7a5230' }, eyebrows: { id: 'Eyebrows/Sad' }, nose: { id: 'Nose/Straight' }, mouth: { id: 'Mouth/Smile' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Long', color: '#9aa0a8' }, backhair: { id: 'BackHair/Bun', color: '#9aa0a8' }, inner: { id: 'Inner/Ruffle', color: '#f0ead8' }, outer: { id: 'Outer/Cardigan', color: '#5c9a4a' }, misc: { id: 'Misc/Eyewrinkle' } } }) },
    room: { wall: '#abc4b2', floor: '#6b5a4c', counter: '#4a5a3e', props: 'board' },
    sells: [],
  },
  {
    id: 'apartment', name: 'Your Apartment', icon: 'house', color: '#7ee787', builds: 'Energy',
    about: 'Your bed, your games, your phone on silent. Free.',
    keeper: { name: 'Theo', role: 'Your roommate', hello: "Rent's due before your big day, by the way. Want to play something?",
      look: look({ skinTone: '1', parts: { body: { id: 'Body/1' }, eyes: { id: 'Eyes/Closed', color: '#4a3328' }, eyebrows: { id: 'Eyebrows/Straight' }, nose: { id: 'Nose/Bulb' }, mouth: { id: 'Mouth/Munch' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Meh', color: '#d9a34f' }, bangs: { id: 'Bangs/More', color: '#d9a34f' }, inner: { id: 'Inner/Crew', color: '#9aa0a8' }, outer: { id: 'Outer/Hoodie', color: '#3d5a9a' } } }) },
    room: { wall: '#9db8d9', floor: '#7a6a5a', counter: '#5a4a3c', props: 'couch' },
    sells: [],
  },
  {
    id: 'store', name: 'Convenience Store', icon: 'store', color: '#e08a4a', builds: 'Supplies',
    about: 'Open late. Sells everything a developer runs on.',
    keeper: { name: 'Sal', role: 'Owner', hello: 'Energy drinks are on the left. The duck? Trust me. Everyone ends up buying the duck.',
      look: look({ skinTone: '2', parts: { body: { id: 'Body/2' }, eyes: { id: 'Eyes/Slim', color: '#4a3328' }, eyebrows: { id: 'Eyebrows/Hat' }, nose: { id: 'Nose/Bulb' }, mouth: { id: 'Mouth/Smile' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Shavedn', color: '#4a3328' }, inner: { id: 'Inner/V', color: '#c0483c' }, outer: { id: 'Outer/Vest', color: '#e08a4a' } } }) },
    room: { wall: '#e6d9a8', floor: '#8a8070', counter: '#c0483c', props: 'shelves' },
    sells: ['coffee', 'energyDrink', 'snackBar', 'sandwich', 'rubberDuck'],
  },
  {
    id: 'electronics', name: 'Electronics Store', icon: 'cpu', color: '#79c0ff', builds: 'Equipment',
    about: 'Keyboards, drives, and repairs while you wait.',
    keeper: { name: 'Priya', role: 'Technician', hello: "Backed up your work lately? Don't answer. I can see it on your face.",
      look: look({ skinTone: '3', parts: { body: { id: 'Body/3' }, eyes: { id: 'Eyes/Mid', color: '#4a3328' }, eyebrows: { id: 'Eyebrows/Raised' }, nose: { id: 'Nose/Straight' }, mouth: { id: 'Mouth/Smirk' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Long', color: '#2b2330' }, bangs: { id: 'Bangs/Part', color: '#2b2330' }, inner: { id: 'Inner/Crew', color: '#2b2330' }, outer: { id: 'Outer/Jacket', color: '#58a6ff' }, access1: { id: 'Access/Glass Sq', color: '#2b2330' } } }) },
    room: { wall: '#4a5868', floor: '#2b3038', counter: '#1f2630', props: 'gadgets' },
    sells: ['mechanicalKeyboard', 'headphones', 'drawingTablet', 'backupDrive'],
  },
  {
    id: 'careerCenter', name: 'Career Center', icon: 'briefcase', color: '#d2a8ff', builds: 'Your career',
    about: 'Résumés, mock interviews and mentors.',
    keeper: { name: 'Ms. Alvarez', role: 'Career advisor', hello: "Let's make your résumé say what you actually did. Most of them don't.",
      look: look({ skinTone: '2', parts: { body: { id: 'Body/2' }, eyes: { id: 'Eyes/Gentle', color: '#4a3328' }, eyebrows: { id: 'Eyebrows/CalmBig' }, nose: { id: 'Nose/Straight' }, mouth: { id: 'Mouth/Smile' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Curl', color: '#4a3328' }, inner: { id: 'Inner/Scoop', color: '#f0ead8' }, outer: { id: 'Outer/Jacket', color: '#2b2330' }, access1: { id: 'Access/Pearle', color: '#f0ead8' } } }) },
    room: { wall: '#cec3bd', floor: '#5a5048', counter: '#3d4654', props: 'files' },
    sells: [],
  },
  {
    id: 'restaurant', name: 'Restaurant', icon: 'utensils', color: '#ff8f6b', builds: 'Energy, Charisma',
    about: 'A real meal, and somewhere to talk over one.',
    keeper: { name: 'Chef Rosa', role: 'Chef', hello: 'Sit, eat. Nobody writes good code hungry.',
      look: look({ skinTone: '1', parts: { body: { id: 'Body/1' }, eyes: { id: 'Eyes/Happy Closed', color: '#4a3328' }, eyebrows: { id: 'Eyebrows/Bushier' }, nose: { id: 'Nose/Bulb' }, mouth: { id: 'Mouth/Yum' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Coif', color: '#c0483c' }, inner: { id: 'Inner/Crew', color: '#f0ead8' }, outer: { id: 'Outer/Vest', color: '#f0ead8' }, misc: { id: 'Misc/Mole' } } }) },
    room: { wall: '#b0574a', floor: '#5a3a2e', counter: '#3a2620', props: 'plates' },
    sells: ['cheapMeal', 'standardMeal', 'premiumMeal'],
  },
  {
    id: 'agency', name: 'Employment Agency', icon: 'hand-coins', color: '#f2cc60', builds: 'Money',
    about: 'Short jobs, paid today.',
    keeper: { name: 'Mr. Grant', role: 'Recruiter', hello: "Need cash before rent? I've got gigs. Some are even about computers.",
      look: look({ skinTone: '4', parts: { body: { id: 'Body/4' }, eyes: { id: 'Eyes/Simple', color: '#4a3328' }, eyebrows: { id: 'Eyebrows/Straight' }, nose: { id: 'Nose/Flat' }, mouth: { id: 'Mouth/Smiling' }, ears: { id: 'Ears/Human' }, basehair: { id: 'BaseHair/Coif', color: '#9aa0a8' }, inner: { id: 'Inner/Tie', color: '#c0483c' }, outer: { id: 'Outer/Jacket', color: '#4a4f5c' } } }) },
    room: { wall: '#d9cfa8', floor: '#5a5048', counter: '#4a4f5c', props: 'files' },
    sells: [],
  },
];

/*
  What you can do at each place. An activity uses the college dice (data/college.js
  DIFFICULTY and OUTCOMES), so the attributes you built in college count here.
    place, name, icon     where it is and how it shows
    lead                  the message on the watch when you pick it (the keeper sends it)
    time                  Time it takes
    money                 money it costs (negative) or pays (positive)
    energy                Energy it costs (negative) or gives back (positive)
    energyPct             gives back this % of Max Energy (rest), instead of a roll
    difficulty, attrs     the roll, as in college (missing = no roll)
    skills                skills that each add +1 to the roll
    gain                  what a Satisfactory or Good result gives (first key = the main one)
    pay                   pay by result, as college jobs: { failure, poor, satisfactory, good, excellent }
    cat                   the college category it counts as, so the same skills fit
                          (Curiosity on projects, Negotiation on work...)
    makes                 a project type it can finish (data/college.js PROJECTS)
    gives                 an item it hands you (ITEMS)
    needs                 minimum values, as in college: { projects: 1 }
    employed              true = only once you have a job, false = only before
    onlyIfLost            only shown while you have lost this skill; doing it brings it back
    needsSkill            only shown if you have this skill (Version 1.9: Side Hustle,
                          Entrepreneurship, Workplace Initiative). Marked with the skill's icon.
    oncePerRound          true = once a Round (a conditional skill's choice)
    skillPay              money from this skill's effect.pay instead of `money`:
                          { base, per: { attribute: n }, max } = base + attribute / n (rounded down)
    award                 a skill handed out for a result this good or better:
                          { skill, atLeast } or a list of them (Version 1.9). Never shown.
    choices               replies that change it: { label, time, money, energy, rollBonus, effect }
                          (no choices = one reply, `go`)
*/
const at = (place) => (a) => ({ place, ...a });
const cafe = at('cafe');
const library = at('library');
const coworking = at('coworking');
const gym = at('gym');
const studio = at('studio');
const community = at('community');
const apartment = at('apartment');
const electronics = at('electronics');
const careerCenter = at('careerCenter');
const restaurant = at('restaurant');
const agency = at('agency');

export const PREP_ACTIVITIES = [
  // ------------------------------------------------ Café: Charisma, friends
  cafe({ id: 'chatRegulars', name: 'Chat with the regulars', icon: 'message-circle', time: 1, energy: -2, difficulty: 'easy', attrs: ['charisma'], gain: { charisma: 1 }, cat: 'socialize',
    lead: 'Two people at the corner table are arguing about tabs and spaces. Join in?', go: 'Pull up a chair' }),
  cafe({ id: 'newFriend', name: 'Coffee with someone new', icon: 'user-plus', time: 1, energy: -2, money: -1, difficulty: 'easy', attrs: ['charisma', 'adaptability'], gain: { charisma: 1, friends: 1 }, cat: 'socialize',
    lead: "Someone from your old building is in line. You never really talked. Buy them a coffee?", go: 'Buy two coffees' }),
  cafe({ id: 'coffeeChat', facts: ['INT06'], name: 'Coffee chat with a developer', icon: 'coffee', time: 2, energy: -4, money: -1, difficulty: 'moderate', attrs: ['charisma', 'experience'], skills: ['networking'], gain: { charisma: 1, experience: 1 }, cat: 'socialize', tags: ['outreach'],
    lead: 'A developer from a studio downtown said yes to a coffee. You have 30 minutes.',
    choices: [
      { label: 'Ask how they got hired' },
      { label: 'Ask them to look at your portfolio', rollBonus: 1, needs: { projects: 1 }, energy: -3 },
    ] }),
  cafe({ id: 'meetup', facts: ['TEAM02'], name: 'Networking meetup', icon: 'users', time: 2, energy: -6, difficulty: 'moderate', attrs: ['charisma', 'adaptability'], skills: ['networking'], gain: { charisma: 2 }, cat: 'socialize', tags: ['outreach'],
    lead: 'Forty name tags, one long table, and a speaker who is running late.',
    choices: [
      { label: 'Work the room', rollBonus: 1, energy: -3 },
      { label: 'Stay with people you know', effect: { friends: 1 } },
    ] }),

  // ------------------------------------------------ Library: Knowledge
  library({ id: 'readDocs', facts: ['PRO04'], name: 'Read technical documentation', icon: 'book-open', time: 1, energy: -3, difficulty: 'easy', attrs: ['knowledge'], gain: { knowledge: 1 },
    lead: 'The docs for the tool everyone uses. Nobody has read them. You could be the one.', go: 'Start reading' }),
  library({ id: 'studyFundamentals', facts: ['EDU02'], name: 'Study the fundamentals', icon: 'code-xml', time: 2, energy: -6, difficulty: 'moderate', attrs: ['knowledge', 'discipline'], skills: ['fundamentals'], gain: { knowledge: 2 },
    lead: 'Data structures, algorithms, the stuff interviews love. A quiet table is free.',
    choices: [
      { label: 'Work through it yourself' },
      { label: 'Have an AI tutor explain it', rollBonus: 1, effect: { aiLessons: 1 } },
    ] }),
  library({ id: 'learnLanguage', facts: ['PRO04', 'JOB05'], name: 'Learn a new language', icon: 'languages', time: 2, energy: -7, difficulty: 'hard', attrs: ['knowledge', 'adaptability'], gain: { knowledge: 2, adaptability: 1 },
    lead: 'A thick book on a language you have never used. Two days with it?', go: 'Open chapter one' }),

  // ------------------------------------------------ Coworking Space: Experience, projects
  coworking({ id: 'debugTogether', facts: ['DEV03', 'TEAM01'], name: 'Test and debug with others', icon: 'bug', time: 1, energy: -3, difficulty: 'easy', attrs: ['experience', 'knowledge'], gain: { experience: 1 },
    lead: "The table next to you can't find a bug. Four eyes beat two.", go: 'Pull up their code' }),
  coworking({ id: 'polishPortfolio', facts: ['JOB04'], name: 'Polish your portfolio', icon: 'presentation', time: 1, energy: -3, difficulty: 'easy', attrs: ['creativity', 'experience'], gain: { projects: 1 }, needs: { projects: 1 },
    lead: 'Screenshots, a short write-up, a link that works. Make your projects look finished.', go: 'Clean it up' }),
  coworking({ id: 'sideProject', facts: ['EDU05', 'PRO02'], name: 'Build a side project', icon: 'hammer', time: 3, energy: -8, difficulty: 'moderate', attrs: ['experience', 'creativity'], gain: { experience: 1 }, cat: 'projects', makes: 'sideProject',
    lead: 'A desk, a free afternoon, and an idea you keep coming back to.',
    choices: [
      { label: 'Write it yourself' },
      { label: 'Let an AI write most of it', rollBonus: 2, effect: { aiShortcuts: 1 } },
    ] }),
  coworking({ id: 'openSource', facts: ['DEV02'], name: 'Contribute to open source', icon: 'git-pull-request', time: 2, energy: -6, difficulty: 'hard', attrs: ['knowledge', 'experience'], gain: { experience: 2 }, cat: 'projects', makes: 'openSource',
    lead: 'A project you use has an issue labelled "good first issue". It has been open for a year.', go: 'Fork it' }),
  // Version 1.9: the Workplace Initiative skill's own activity (once you have a job).
  coworking({ id: 'extraTicket', name: 'Take on an extra ticket', icon: 'hand-helping', time: 1, money: 1, energy: -3, difficulty: 'easy', attrs: ['experience', 'discipline'], gain: { experience: 1 }, cat: 'employment', tags: ['work'], employed: true, needsSkill: 'workplaceInitiative', oncePerRound: true,
    lead: 'Your lead mentions a ticket nobody has picked up. "Only if you have time." You have an hour.', go: 'Pick it up' }),
  coworking({ id: 'userFeedback', facts: ['PRO02'], name: 'Gather feedback from users', icon: 'message-square-heart', time: 1, energy: -2, difficulty: 'easy', attrs: ['charisma', 'adaptability'], gain: { users: 1 }, needs: { projects: 2 },
    lead: 'Put your project in front of five strangers and watch them use it. Painful. Useful.', go: 'Hand them the laptop' }),

  // ------------------------------------------------ Gym: Discipline
  gym({ id: 'strength', name: 'Strength training', icon: 'dumbbell', time: 1, energy: -4, difficulty: 'easy', attrs: ['discipline'], gain: { discipline: 1 },
    lead: 'Squat rack is free. Coach is watching.', go: 'Lift' }),
  gym({ id: 'cardio', name: 'Cardio', icon: 'heart-pulse', time: 1, energy: -4, difficulty: 'easy', attrs: ['discipline'], gain: { maxEnergy: 3 },
    lead: 'Thirty minutes on the bike. You will feel it tomorrow, then you will feel better.', go: 'Get on the bike' }),
  gym({ id: 'fitnessClass', name: 'Fitness class', icon: 'users', time: 2, money: -1, energy: -7, difficulty: 'moderate', attrs: ['discipline', 'charisma'], gain: { discipline: 1, maxEnergy: 3 }, cat: 'socialize',
    lead: 'The 6 pm class. Same people every week. They will notice if you skip.', go: 'Sign in' }),
  gym({ id: 'meditate', name: 'Meditation', icon: 'flower', time: 1, energy: 6, difficulty: 'easy', attrs: ['discipline'], gain: { discipline: 1 }, cat: 'rest',
    lead: 'A quiet room upstairs. Ten minutes of breathing, no phone.', go: 'Sit down' }),

  // ------------------------------------------------ Creative Studio: Creativity
  studio({ id: 'brainstorm', name: 'Brainstorm ideas', icon: 'lightbulb', time: 1, energy: -2, difficulty: 'easy', attrs: ['creativity'], gain: { creativity: 1 },
    lead: 'A wall of sticky notes and a rule: no idea is too dumb today.', go: 'Grab a marker' }),
  studio({ id: 'designWorkshop', facts: ['GAME01'], name: 'Design workshop', icon: 'pen-tool', time: 2, money: -1, energy: -5, difficulty: 'moderate', attrs: ['creativity', 'adaptability'], skills: ['gameDesign'], gain: { creativity: 2 },
    lead: 'Today: design a game mechanic in an hour, with paper and dice. Then swap and play.',
    choices: [
      { label: 'Go for something strange', rollBonus: -1, effect: { adaptability: 1 } },
      { label: 'Keep it simple and polish it', rollBonus: 1 },
    ] }),
  studio({ id: 'prototype', facts: ['GAME02'], name: 'Build a prototype', icon: 'shapes', time: 3, energy: -8, difficulty: 'moderate', attrs: ['creativity', 'knowledge'], gain: { creativity: 1 }, cat: 'projects', makes: 'prototype',
    lead: 'Grey boxes, placeholder sounds, and the first time it is actually fun.', go: 'Start building' }),

  // ------------------------------------------------ Community Center: Adaptability
  community({ id: 'newHobby', name: 'Try a new hobby', icon: 'sparkles', time: 1, energy: -2, difficulty: 'easy', attrs: ['adaptability'], gain: { adaptability: 1 },
    lead: 'This week: pottery. You have never touched clay.', go: 'Get messy' }),
  community({ id: 'volunteer', name: 'Volunteer', icon: 'hand-heart', time: 2, energy: -5, difficulty: 'easy', attrs: ['adaptability', 'charisma'], gain: { adaptability: 1, friends: 1 }, cat: 'socialize',
    lead: 'The food bank needs a spreadsheet fixed and boxes moved. Mostly boxes.', go: 'Sign up' }),
  community({ id: 'improv', award: { skill: 'improvisation', atLeast: 'satisfactory' }, name: 'Improv night', icon: 'drama', time: 2, energy: -5, difficulty: 'moderate', attrs: ['adaptability', 'charisma'], gain: { adaptability: 2 },
    lead: '"Yes, and..." Everything you say on stage is a gift to the next person.',
    choices: [
      { label: 'Volunteer for the first scene', rollBonus: 1, energy: -2 },
      { label: 'Watch one round first' },
    ] }),

  // ------------------------------------------------ Your Apartment: Energy (always free)
  apartment({ id: 'sleep', name: 'Sleep in', icon: 'bed', time: 2, energyPct: 35, cat: 'rest',
    lead: 'No alarm. Blackout curtains. You earned this.', go: 'Sleep' }),
  apartment({ id: 'relax', facts: ['WELL04', 'WELL02'], name: 'Play video games', icon: 'gamepad-2', time: 1, energyPct: 15, cat: 'rest',
    lead: 'Theo set up the co-op game you both like. One level. Maybe two.', go: 'Pick up a controller' }),
  apartment({ id: 'cook', name: 'Cook a real meal', icon: 'cooking-pot', time: 1, energyPct: 10, difficulty: 'easy', attrs: ['discipline'], gain: { maxEnergy: 2 }, cat: 'rest',
    lead: 'Something with vegetables in it, for once.', go: 'Start chopping' }),
  apartment({ id: 'practiceAtHome', facts: ['EDU02'], name: 'Practice at home', icon: 'code-xml', time: 2, energy: -4, difficulty: 'easy', attrs: ['knowledge', 'discipline'], gain: { knowledge: 1 },
    lead: 'Your desk, your old practice problems, nobody watching.', go: 'Open the editor' }),

  // ------------------------------------------------ Electronics Store
  electronics({ id: 'fixPC', name: "Fix a neighbor's computer", icon: 'wrench', time: 1, energy: -3, difficulty: 'moderate', attrs: ['knowledge', 'adaptability'], gain: { experience: 1 }, pay: { failure: 0, poor: 1, satisfactory: 1, good: 2, excellent: 2 }, cat: 'employment',
    lead: 'Priya has a walk-in: "it makes a noise". She is swamped. Want the job?', go: 'Open the case' }),
  electronics({ id: 'recoverFiles', name: 'Recover your project files', icon: 'hard-drive', time: 1, money: -2, onlyIfLost: 'portfolio', needs: { projects: 1 },
    lead: 'Your old laptop drive might still have your projects on it. Priya can try.', go: 'Pay for recovery' }),

  // ------------------------------------------------ Career Center
  careerCenter({ id: 'resume', facts: ['JOB05'], award: { skill: 'resumeBuilding', atLeast: 'good' }, name: 'Improve your résumé', icon: 'file-text', time: 1, energy: -2, difficulty: 'easy', attrs: ['creativity', 'charisma'], gain: { charisma: 1 }, employed: false,
    lead: 'Ms. Alvarez reads it twice and asks what "various tasks" means.', go: 'Rewrite it together' }),
  careerCenter({ id: 'mockInterview', facts: ['AI03', 'JOB05'], award: { skill: 'interviewPreparation', atLeast: 'good' }, name: 'Practice an interview', icon: 'mic', time: 2, energy: -5, difficulty: 'moderate', attrs: ['knowledge', 'charisma'], gain: { knowledge: 1, charisma: 1 },
    lead: 'A practice interview with a whiteboard question at the end. Just like the real thing.',
    choices: [
      { label: 'Answer as you would for real' },
      { label: 'Record it and watch it back', time: 1, rollBonus: 2 },
    ] }),
  careerCenter({ id: 'mentorship', facts: ['INT06'], name: 'Book a mentor', icon: 'phone-call', time: 1, gives: 'mentorCall', needs: { charisma: 2 },
    lead: 'A senior developer will take one call from you, whenever you need it.', go: 'Book the call' }),
  // Version 1.9: the Entrepreneurship skill's own activity.
  careerCenter({ id: 'pitchFunding', facts: ['PRO03', 'GAME03'], name: 'Pitch for funding', icon: 'briefcase-business', time: 1, energy: -3, difficulty: 'moderate', attrs: ['charisma', 'creativity'], pay: { failure: 0, poor: 1, satisfactory: 2, good: 4, excellent: 5 }, gain: {}, needs: { projects: 1 }, needsSkill: 'entrepreneurship', oncePerRound: true,
    lead: 'A small fund for local makers meets on Thursdays. Five minutes, one project, one ask.', go: 'Make the pitch' }),
  careerCenter({ id: 'presentation', facts: ['GAME04'], name: 'Practice a presentation', icon: 'presentation', time: 1, energy: -3, difficulty: 'moderate', attrs: ['charisma', 'creativity'], gain: { charisma: 1, creativity: 1 }, employed: true,
    lead: 'Your team demo is next week. Run it here first, in front of strangers.', go: 'Start the slides' }),

  // ------------------------------------------------ Restaurant
  restaurant({ id: 'lunchFriend', name: 'Lunch with a friend', icon: 'utensils', time: 1, money: -1, energy: 8, difficulty: 'easy', attrs: ['charisma'], gain: { charisma: 1 }, cat: 'socialize', needs: { friends: 1 },
    lead: 'Your friend picked the place. They always pick the good place.', go: 'Order the special' }),
  restaurant({ id: 'teamDinner', facts: ['TEAM02'], name: 'Professional dinner', icon: 'wine', time: 2, money: -3, difficulty: 'moderate', attrs: ['charisma', 'experience'], gain: { charisma: 1, experience: 1 }, cat: 'socialize', employed: true,
    lead: "Your manager's table, with two people from another team. Which fork is it?", go: 'Sit down' }),

  // ------------------------------------------------ Employment Agency: Money
  agency({ id: 'delivery', name: 'Deliveries', icon: 'bike', time: 1, money: 1, energy: -4, cat: 'employment', tags: ['work'],
    lead: 'Six orders across town. The app says 40 minutes. The app is lying.', go: 'Take the bag' }),
  agency({ id: 'tempJob', facts: ['TEAM03'], name: 'Temp office work', icon: 'briefcase', time: 2, energy: -6, difficulty: 'easy', attrs: ['discipline'], pay: { failure: 1, poor: 2, satisfactory: 3, good: 3, excellent: 4 }, gain: {}, cat: 'employment', tags: ['work'],
    lead: 'Two days of data entry for a company that still uses fax machines.',
    choices: [
      { label: 'Do the hours' },
      { label: 'Stay late for overtime', time: 1, energy: -3, money: 1 },
    ] }),
  agency({ id: 'tutoring', name: 'Tutor a student', icon: 'graduation-cap', time: 2, energy: -4, difficulty: 'moderate', attrs: ['knowledge', 'charisma'], pay: { failure: 0, poor: 2, satisfactory: 3, good: 4, excellent: 5 }, gain: {}, cat: 'employment', tags: ['work'], needs: { knowledge: 4 },
    lead: 'A first-year is failing intro programming. Their parents are paying well.', go: 'Meet the student' }),
  // Version 1.9: Side Hustle's gig is an activity like the others (it was its own row and rule).
  agency({ id: 'sideHustle', name: 'Pick up a gig', icon: 'badge-dollar-sign', time: 2, needsSkill: 'sideHustle', oncePerRound: true, skillPay: 'sideHustle', cat: 'employment', tags: ['work'],
    lead: 'The gig app has three jobs near you tonight. They pay better if you show up on time.', go: 'Take the gigs' }),
  agency({ id: 'freelance', facts: ['DEV02'], name: 'Freelance development', icon: 'laptop', time: 3, energy: -8, difficulty: 'hard', attrs: ['knowledge', 'experience'], pay: { failure: 0, poor: 2, satisfactory: 4, good: 6, excellent: 7 }, gain: { experience: 1 }, cat: 'employment', tags: ['work'], needs: { knowledge: 6 },
    lead: 'A small business wants a booking page by Friday. They found you online.',
    choices: [
      { label: 'Take the job' },
      { label: 'Charge a rush fee', money: 1, rollBonus: -1 },
    ] }),
];


// The boss waits in a tower at the edge of the city. One line per boss for the
// top of the screen. ALL DRAFT.
export const PREP_DAYS = {
  jobHunt: 'Applications open on Monday',
  techInterview: 'The interview is tomorrow',
  legacyCodebase: 'Your first ticket is waiting',
  deadline: 'Launch is on Friday',
  pitchMeeting: 'The pitch is in the morning',
  productionOutage: 'You are on call tonight',
};

/*
  Items (design document "Item System"). They sit in the watch's Inventory.
    kind       'consumable' (used up), 'equipment' (kept, works while you own it),
               'utility' (kept, gives you a way out of a bad event)
    cost       in $100s. null = not sold (an activity hands it out)
    effect     what it does in a fight (consumables you click in the fight)
    prep       what it does when you use it in the city (from the Inventory or the bag)
    food       true = something to eat (the Meal Preparation skill makes it give more Energy)
    rollPlus   equipment: +1 to the rolls of a place's activities: { place, amount }
    fight      equipment: works by itself in a challenge (Version 1.6): those
               battle actions (data/actions.js) are pct% stronger
    art        the Raven picture (scripts/copy-items.js). Rule: real, physical
               things get a Raven picture; symbolic ones keep their outline symbol.
    text       what it does, in one line (the shop box, the Inventory, the fight)
*/
export const ITEMS = [
  // ------------------------------------------------ consumables you use in a fight
  { id: 'coffee', name: 'Coffee', kind: 'consumable', icon: 'coffee', art: 'coffee', cost: 1,
    effect: { chargeSpeedMultiplier: 2, actions: 3 }, text: 'In a fight: your next 3 actions charge twice as fast.' },
  // Was Day Off (a symbol) until Version 1.5: now a real thing you buy.
  { id: 'energyDrink', name: 'Energy Drink', kind: 'consumable', icon: 'battery-charging', art: 'energyDrink', cost: 3,
    effect: { energy: 10 }, prep: { energy: 10 }, text: 'Restore 10 Energy, in a fight or in the city.' },
  { id: 'rubberDuck', name: 'Rubber Duck', kind: 'consumable', icon: 'bird', art: 'rubberDuck', cost: 2,
    effect: { instantDamage: 40 }, text: 'In a fight: explain the problem to it and spot the answer. +40 at once.' },
  { id: 'mentorCall', name: 'Mentor Call', kind: 'consumable', icon: 'phone-call', cost: null,
    effect: { blockNextAttack: true }, text: "In a fight: block the boss's next attack. From the Career Center." },

  // ------------------------------------------------ consumables you use in the city
  { id: 'pastry', name: 'Croissant', kind: 'consumable', food: true, icon: 'croissant', art: 'pastry', cost: 1, prep: { energy: 6 }, text: 'Eat it in the city: Energy +6.' },
  { id: 'snackBar', name: 'Cookies', kind: 'consumable', food: true, icon: 'cookie', art: 'snackBar', cost: 1, prep: { energy: 5 }, text: 'Eat them in the city: Energy +5.' },
  { id: 'sandwich', name: 'Sandwich', kind: 'consumable', food: true, icon: 'sandwich', art: 'sandwich', cost: 2, prep: { energy: 12 }, text: 'Eat it in the city: Energy +12.' },
  { id: 'cheapMeal', name: 'Hot Dog', kind: 'consumable', food: true, icon: 'beef', art: 'cheapMeal', cost: 1, prep: { energy: 8 }, text: 'Eat it in the city: Energy +8.' },
  { id: 'standardMeal', name: 'Pizza', kind: 'consumable', food: true, icon: 'pizza', art: 'standardMeal', cost: 2, prep: { energy: 16 }, text: 'Eat it in the city: Energy +16.' },
  { id: 'premiumMeal', name: 'Roast Dinner', kind: 'consumable', food: true, icon: 'chef-hat', art: 'premiumMeal', cost: 4, prep: { energy: 26, maxEnergy: 1 }, text: 'Eat it in the city: Energy +26 and Max Energy +1.' },

  // ------------------------------------------------ equipment: kept, works while you own it
  { id: 'mechanicalKeyboard', name: 'Mechanical Keyboard', kind: 'equipment', icon: 'keyboard', art: 'mechanicalKeyboard', cost: 6,
    rollPlus: { place: 'coworking', amount: 1 }, fight: { actions: ['writeCode'], pct: 10 }, text: 'Equipment: +1 to every roll at the Coworking Space. In a challenge, Write Code adds 10% more.' },
  { id: 'headphones', name: 'Noise-Cancelling Headphones', kind: 'equipment', icon: 'headphones', art: 'headphones', cost: 5,
    rollPlus: { place: 'library', amount: 1 }, fight: { actions: ['stayOnTrack'], pct: 25 }, text: 'Equipment: +1 to every roll at the Library. In a challenge, Stay on Track blocks 25% more.' },
  { id: 'drawingTablet', name: 'Drawing Tablet', kind: 'equipment', icon: 'tablet', art: 'drawingTablet', cost: 5,
    rollPlus: { place: 'studio', amount: 1 }, fight: { actions: ['pitchIdea', 'showPortfolio'], pct: 10 }, text: 'Equipment: +1 to every roll at the Creative Studio. In a challenge, Pitch an Idea and Show Portfolio add 10% more.' },

  // ------------------------------------------------ utilities: a way out of a bad event
  { id: 'backupDrive', name: 'Backup Drive', kind: 'utility', icon: 'hard-drive', art: 'backupDrive', cost: 3,
    text: 'Utility: if a computer dies, your projects are safe on it.' },
];

export const FIGHT = {
  // Seconds between actions at 1x speed.
  playerInterval: 2.0,
  bossInterval: 4.0, // 2.6 before Stage 7: longer fights need fewer boss hits
  teammateInterval: 3.2,
  targetLengthSeconds: { min: 30, max: 45 },

  // A fight still going after this many seconds (at 1x) ends as "stalled" and
  // counts as a loss. Only weak builds against a healing boss should get here.
  stallSeconds: 180,

  // After a win: restore some Energy. Energy carries between fights.
  // (The paycheck moved to the start of each round in Version 1.5: PREP.paycheck.)
  afterWin: { energyRestorePct: 40 },

  // Stars come from the round's Score since Version 1.8 (data/score.js ROUND_STARS).
};
