/*
  First-time tutorial notes on the watch (Version 1.11; design document,
  "Smartwatch Tutorial Notifications"). The design's 16 moments, in its order.

  Each note shows once: the first time its moment comes (src/ui/tutorial.js
  remembers the ones you have read, between visits too). The Settings app can
  turn them off, or on again (which shows every note again).

    id      the moment, as the screens call it: tip('college')
    title   the note's heading
    text    one or two short sentences. Only what you need right now.
    page    the Rulebook page with the rest (the note's "Rulebook" button opens it)

  ALL DRAFT wording: rewrite freely, but keep each note short.
*/

export const TUTORIAL = [
  {
    id: 'creator',
    title: 'Making your character',
    text: 'Your personality sets your starting attributes and two skills. Your finances are the difficulty: less money means bills to work for. Your interest picks the last challenge.',
    page: 'personality',
  },
  {
    id: 'college',
    title: 'Four years of college',
    text: 'Each year has 8 Time, one per month. Take at least one class a year. Bills are paid when the year ends.',
    page: 'college',
  },
  {
    id: 'activity',
    title: 'Picking an activity',
    text: 'Click a place on campus, then an activity. Each row shows its Time, Money, Energy and the die it rolls. Point at a row for what it needs and gives.',
    page: 'college',
  },
  {
    id: 'dice',
    title: 'Dice',
    text: 'Harder activities roll bigger dice (d6 to d20). Your attributes and skills add a bonus. The higher the roll, the more you get.',
    page: 'dice',
  },
  {
    id: 'class',
    title: 'Grades and GPA',
    text: 'A class grade comes from its roll. Your GPA is the average of every grade; keep it at 2.0 or more to graduate.',
    page: 'gpa',
  },
  {
    id: 'skill',
    title: 'You earned a skill',
    text: 'Skills are yours for good and only ever help. Click your watch, then Skills, to read what each one does.',
    page: 'skills',
  },
  {
    id: 'event',
    title: 'Events',
    text: 'Messages arrive on your watch. Your reply is your choice, and what it changes shows after you choose. Some replies need a skill.',
    page: 'watch',
  },
  {
    id: 'junior',
    title: 'Internships are open',
    text: 'From Junior year the Career Center has internships: 3 Time each, with requirements. Real experience counts in the challenges.',
    page: 'college',
  },
  {
    id: 'graduation',
    title: 'Graduation',
    text: 'Your GPA sets your standing, and a low one follows you into the job hunt. From here on, you prepare in the city, then face a challenge.',
    page: 'gpa',
  },
  {
    id: 'prep',
    title: 'The city',
    text: 'Each Round you have a few Time to spend. Click a building to go in: activities use Time, shopping doesn\'t. Leave for the challenge when you are ready.',
    page: 'prep',
  },
  {
    id: 'shop',
    title: 'Shops',
    text: 'Buy things with Money; it takes no Time. Food and drink are used up, equipment works while you own it. Your watch\'s Inventory holds them.',
    page: 'prep',
  },
  {
    id: 'rent',
    title: 'Rent',
    text: 'Rent ($300) is paid every Round as you leave for the challenge. If you can\'t pay and nobody can help, the run ends.',
    page: 'money',
  },
  {
    id: 'battle',
    title: 'A challenge',
    text: 'It plays by itself: your actions come from your skills and fill the meter, their attacks cost Energy. Reach 0 Energy and you lose. Click an item in your bag to use it.',
    page: 'challenge',
  },
  {
    id: 'victory',
    title: 'Stars',
    text: 'Stars come from the whole Round: what you did in the city and how the challenge went. You get some Energy back, then the next Round begins.',
    page: 'challenge',
  },
  {
    id: 'paycheck',
    title: 'Payday',
    text: 'You have a job now: a paycheck arrives at the start of every Round. Rent still comes out as you leave.',
    page: 'prep',
  },
  {
    id: 'ending',
    title: 'Your Score',
    text: 'Everything you did added to your Score. After beating all five, it decides your ending. Your best runs go into the High Scores.',
    page: 'challenge',
  },
];
