/*
  How each fight looks and talks (Stage 5). The fight is a metaphor: you
  aren't draining a boss's health, you are making progress on something.

  The rules don't change: underneath, it is still the boss's health from
  bosses.js. The screen shows it counted upward, as a meter that fills.

  Fields:
    picture    the scene on the board (public/assets/scenes/<picture>.webp): a
               pixel-art skyline from the Craftpix city pack, picked for the
               fight's mood. docs/design/fight-scenes.md lists which is which.
    opponent   who or what you face (shown in the top row: "vs the interviewer")
    meter      the name of the bar that fills ("Impression")
    stages     the meter's two halves, in order ("First impression", "Approval").
               The screen shows "First impression → Approval" over the scene.
    win        the line when the meter is full

  ALL WORDING IS DRAFT. Rewrite it in your own voice.
*/

export const SCENES = {
  jobHunt: {
    picture: 'jobHunt',
    opponent: 'The job board',
    meter: 'Job search',
    stages: ['Get noticed', 'Get the offer'],
    win: 'You got an offer.',
  },
  techInterview: {
    picture: 'techInterview',
    opponent: 'The interviewer',
    meter: 'Impression',
    stages: ['First impression', 'Approval'],
    win: 'They want you on the team.',
  },
  legacyCodebase: {
    picture: 'legacyCodebase',
    opponent: 'Ten years of old code',
    meter: 'Fixes',
    stages: ['Understand it', 'Fix it'],
    win: 'Your fix is merged.',
  },
  deadline: {
    picture: 'deadline',
    opponent: 'The deadline',
    meter: 'Project',
    stages: ['Completion', 'Refinement'],
    win: 'Shipped on time.',
  },
  pitchMeeting: {
    picture: 'pitchMeeting',
    opponent: 'The room',
    meter: 'Buy-in',
    stages: ['Interest', 'Green light'],
    win: 'Green light.',
  },
  productionOutage: {
    picture: 'productionOutage',
    opponent: 'The 3 AM call',
    meter: 'Recovery',
    stages: ['Find the cause', 'Restore service'],
    win: 'Service restored.',
  },
};
