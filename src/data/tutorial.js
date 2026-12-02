/*
  The tutorial's words (Version 2.0). Short pop-ups, one step at a time, each
  beside the part of the screen it is about (src/ui/tutorial.js shows them).

  The rules for writing them (the user's, Version 2.0):
    - A lesson shows right BEFORE you do something, never after.
    - In the order you meet things in the game.
    - Only what you need to get through the game. No more.
    - Each step is one or two short sentences.

  A lesson shows once (the browser remembers; Settings can turn the tutorial
  off, or on again, which shows every lesson again).

    id      the moment, as the screens call it: tip('college')
    steps   shown one after another

  A step:
    text    what it says
    at      the part of the screen it points at (a CSS selector)
    side    where the pop-up sits: 'above', 'below', 'left' or 'right' of that
            part (it picks another side by itself if it doesn't fit there)
    ok      the button's word ('Okay' if left out); false = no button
    click   the step is done when you click this (a CSS selector, or true =
            the part it points at). The screen stays usable.
    free    true = the screen stays usable while the step is up
    ring    false = no frame around the part
    round   true = the frame is a circle (the watch)
    overWatch  true = it is about an event on the watch, and shows over it

  A step with only an "Okay" button dims the rest of the screen until you press it.
*/

export const TUTORIAL = [
  // ---------------------------------------------------------------- making your character (one per page)
  {
    id: 'creatorName',
    steps: [{
      at: '[data-page="name"] .cr__q',
      side: 'above',
      text: "Hey, are you new here? Good. Let's begin with character creation. Follow the instruction below and press Continue.",
      ok: false,
      click: '[data-page="name"] .cr__go',
      ring: false,
    }],
  },
  {
    id: 'creatorAvatar',
    steps: [{
      at: '[data-page="avatar"] .av__samples',
      side: 'below',
      text: "Take your time making your character, or start from one of these ready-made faces. Be careful: you can't change this later.",
      free: true,
    }],
  },
  {
    id: 'creatorInterest',
    steps: [{
      at: '[data-page="interest"] .cr__q',
      side: 'above',
      text: 'This decides the mode of the game: what you build, and who the final boss is.',
      free: true,
      click: '[data-page="interest"] .cr__card',
      ring: false,
    }],
  },
  {
    id: 'creatorFinance',
    steps: [{
      at: '[data-page="finance"] .cr__q',
      side: 'above',
      text: 'This is the difficulty. Less money means bigger bills, and more of your Time spent working to pay them.',
      free: true,
      click: '[data-page="finance"] .cr__card',
      ring: false,
    }],
  },
  {
    id: 'creatorType',
    steps: [{
      at: '[data-page="type"] .cr__q',
      side: 'above',
      text: 'Your personality is the foundation of your build: it sets your six starting attributes and gives you two skills. Click one to read about it.',
      free: true,
      click: '[data-page="type"] .cr__type',
      ring: false,
    }],
  },

  // ---------------------------------------------------------------- college
  {
    // The first time on campus.
    id: 'college',
    steps: [
      { at: '.cm-year', side: 'below', text: 'This is your year. You get 8 Time, one for each month, and everything you do uses some.' },
      { at: '.cm-pin[data-cat="classes"]', side: 'above', text: 'These pins are the places on campus. Click one to see what you can do there.' },
      { at: '.cm-top .you__slot', side: 'right', round: true, text: 'This is your watch. Point at it to see your stats; click it for your skills.' },
      { at: '[data-coach="bills"]', side: 'below', text: 'Your bills are paid when the year ends. Make sure you have the Money by then.' },
      {
        at: '.cm-list',
        side: 'left',
        text: 'Every year needs at least one class. Each row shows its Time, Money, Energy and the die it rolls. Pick a class now.',
        ok: false,
        click: '.cm-list .cm-row:not(.is-off)',
      },
    ],
  },
  {
    // After your first class (a GPA means nothing before it).
    id: 'gpa',
    steps: [{ at: '[data-coach="gpa"]', side: 'below', text: 'That class gave you a grade. Your GPA is the average of your grades: keep it at 2.0 or higher, or you cannot graduate.' }],
  },
  {
    // The first time every Time of the year is used.
    id: 'endYear',
    steps: [{
      at: '.cl-end [data-end-year]',
      side: 'left',
      text: 'You have used all your Time. Press this to end the year: your bills are paid, then the next year begins.',
      ok: false,
      click: '[data-end-year]',
    }],
  },
  {
    // Sophomore year: a year ahead, so there is time to get ready.
    id: 'internships',
    steps: [{ at: '.cm-pin[data-cat="internships"]', side: 'below', text: 'Internships open here next year. The good ones need high attributes, projects and a good GPA: start building toward one.' }],
  },
  {
    // The first event, as it arrives on the watch.
    id: 'event',
    steps: [{
      at: '#watch .watch__screen',
      side: 'left',
      text: 'A message! Pick a reply. What it changes shows after you choose.',
      ok: false,
      click: '.wev__reply',
      ring: false,
      overWatch: true,
    }],
  },

  // ---------------------------------------------------------------- the city
  {
    // The first Round in the city.
    id: 'prep',
    steps: [
      { at: '.pt__time', side: 'below', text: 'Welcome to the city. Each Round you get some Time to get ready, then you face a boss.' },
      { at: '[data-coach="rent"]', side: 'below', text: 'Rent is paid when you leave for the fight. Keep enough Money for it.' },
      { at: '.pt__go', side: 'below', text: 'When you are ready, this takes you to the fight.' },
      {
        at: '.cy-label[data-place]:not([data-place="hq"])',
        side: 'above',
        text: 'First, get ready. Each sign is a place: click one to go inside.',
        ok: false,
        click: '[data-place]',
      },
    ],
  },
  {
    // The first time inside a place.
    id: 'place',
    steps: [
      { at: '.pl-merch', side: 'right', text: 'Things you buy here cost Money, but no Time.' },
      { at: '.pl-acts', side: 'right', text: 'Activities use Time and roll a die, like in college. Click one to do it.' },
    ],
  },

  // ---------------------------------------------------------------- the fight
  {
    id: 'fight',
    steps: [
      { at: '.fs-meter', side: 'below', text: 'The fight plays by itself. Your actions fill this meter: fill it and you win.' },
      { at: '.fs-gauge--energy', side: 'above', text: 'Their attacks cost you Energy. At 0 Energy you lose.' },
      // Only if you brought something (an empty pocket has nothing to explain).
      { at: '.fs-items .fs-token[data-item]', side: 'above', text: 'These are the items from your bag. Click one during the fight to use it.' },
      { at: '.fs-start', side: 'below', text: 'Ready? Press Start.', ok: false, click: true },
    ],
  },
];
