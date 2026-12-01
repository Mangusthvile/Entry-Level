/*
  Named builds for the simulator (npm run sim -- --build balanced).

  A build is a four-year college plan for the autoplayer (src/engine/collegeAuto.js):
  one list per year of things to try, in order. Each run plays college through
  the real rules with real dice, so 2000 runs are 2000 slightly different
  characters. Something that can't be taken when its turn comes (not enough
  Time or money, a requirement not met yet) is skipped, and the simulator
  counts how often that happened.

  A plan entry is an exact activity id ('personalWebsite') or one of the
  autoplayer's words, which pick for you:
    'class'       the next class you can take, in catalogue order
                  (2 Time if easy or moderate, 3 if hard, 4 if very hard)
    'project'     the hardest project you can start    (2 to 5 Time)
    'internship'  the best internship you qualify for  (3 Time, years 3 and 4)
    'club'        a club, a new one when it can        (1 or 2 Time)
    'job'         the shortest job that covers what the bills still need (a
                  1-Time job once they are covered); if no job covers it,
                  the one that pays most for its Time  (1 to 3 Time)
    'rest'        the rest that gives most Energy      (1 Time)
    'friend'      something that makes a friend        (1 Time)
    'outreach'    a career fair or networking event    (1 Time)
  A word only picks something that fits in the Time that is left.

  There are 8 Time a year. Without being asked, the autoplayer also:
    - takes jobs until the year's bills are covered, before anything else (so
      leave it some Time: 2 or 3 a year for Poor, about 1 for Middle Class
      in the years the money from family doesn't cover it)
    - rests first when it hasn't the Energy for the next thing
    - takes a class before the year ends, because one is required
    - won't spend money the bills need when family can't help any more
  So put what matters most first: the end of a list is what gets skipped
  when a job took the Time.

  Build fields:
    about      one line the simulator prints
    character  { interest, finance, type } to use instead of DEFAULT_CHARACTER
    plans      four plan lists (year 1 to 4), or 'random': every year, every
               activity in a new random order, taken while it can be
    reply      how college events are answered:
                 'random'  any reply that can be chosen (the default)
                 'first'   the first reply that can be chosen
                 'ai'      the reply that lets AI do it (its effect has
                           aiShortcuts) whenever there is one, else random

  These are simulator settings, not game content, so they live here and not in
  src/data/. Add your own: copy one and change it.
*/

export const DEFAULT_CHARACTER = { interest: 'games', finance: 'middleClass', type: 'INTJ' };

export const BUILDS = {
  classesOnly: {
    about: 'A degree alone: two or three classes a year, some rest, a job. No projects, clubs or internships. Should lose to boss 1 (PLAN.md section 13).',
    plans: [
      ['class', 'class', 'class', 'rest', 'job'],
      ['class', 'class', 'class', 'rest', 'job'],
      ['class', 'class', 'class', 'rest', 'job'],
      ['class', 'class', 'class', 'rest', 'job'],
    ],
  },
  balanced: {
    about: 'Some classes, a project or two, a club or two, one internship, some rest. Target: beats all five about 70% of the time.',
    plans: [
      ['class', 'class', 'personalWebsite', 'club', 'rest'],
      ['class', 'project', 'club', 'rest'],
      ['class', 'internship', 'project', 'rest'],
      ['class', 'project', 'club', 'rest'],
    ],
  },
  portfolio: {
    about: 'Builds projects every year, with one internship.',
    plans: [
      ['class', 'personalWebsite', 'smallGame', 'rest'],
      ['class', 'project', 'project', 'rest'],
      ['class', 'internship', 'project', 'rest'],
      ['class', 'project', 'project', 'rest'],
    ],
  },
  wellPlanned: {
    about: 'Two internships, good projects early, two clubs, classes, and rest every year. Target: often the best ending, but not every time.',
    plans: [
      ['class', 'personalWebsite', 'smallGame', 'rest'],
      ['class', 'project', 'rest', 'club'],
      ['class', 'internship', 'rest', 'club', 'project'],
      ['class', 'internship', 'rest', 'class'],
    ],
  },
  aiHeavy: {
    about: 'Classes, a job, rest and few projects, and lets AI do it whenever an event offers. Target: gets through boss 1, usually dies at boss 2.',
    reply: 'ai',
    plans: [
      ['class', 'class', 'rest', 'job'],
      ['class', 'class', 'rest', 'personalWebsite', 'job'],
      ['class', 'class', 'rest', 'automationTool', 'job'],
      ['class', 'class', 'rest', 'job'],
    ],
  },
  networker: {
    about: 'Clubs, friends, career fairs and networking events, then an internship.',
    plans: [
      ['class', 'club', 'club', 'friend', 'outreach', 'rest', 'outreach'],
      ['class', 'club', 'club', 'friend', 'outreach', 'rest', 'outreach'],
      ['class', 'internship', 'club', 'outreach', 'rest'],
      ['class', 'club', 'outreach', 'rest', 'friend', 'project'],
    ],
  },
  poorBalanced: {
    about: 'A careful plan on the Poor tier, where 2 or 3 Time a year go to a job for the bills: free projects, clubs, one internship, sleep. Target: winnable with planning.',
    character: { finance: 'poor' },
    plans: [
      ['class', 'personalWebsite', 'club', 'sleep'],
      ['class', 'mobileApp', 'club', 'sleep'],
      ['class', 'internship', 'sleep'],
      ['class', 'aiChatbot', 'club', 'sleep'],
    ],
  },
  random: {
    about: 'Random activities every year until Time runs out, like the random runs in npm run check. A baseline.',
    plans: 'random',
  },
};

// A plan for the 'random' build: every activity id, in a new random order. The
// autoplayer takes each one it can, so the year fills up with random things.
export function randomPlan(activityIds, rng) {
  const list = [...activityIds];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
