/*
  All game content in one place. Edit the files this imports, not this one.

  Use:  import { data, byId } from './data/index.js';
        byId(data.bosses, 'jobHunt')

  No browser code anywhere in src/data/: the Stage 4 simulator imports it from Node.
*/

import {
  STATS, ATTRIBUTES, RESOURCES, MAX_ENERGY, COUNTERS, STARTING_STATS, STARTING_COUNTERS,
  MONEY_UNIT,
} from './stats.js';
import {
  SCORE_LINES, RARE_SKILLS, SCORE_PAR_SECONDS, SCORE_MULTIPLIER, SCORE_MAX, ROUND_STARS, RATING_NAMES, HIGH_SCORES_KEPT,
} from './score.js';
import { INTERESTS, FINANCE_TIERS, PERSONALITY_GROUPS, PERSONALITY_TYPES } from './creator.js';
import {
  COLLEGE, CATEGORIES, DEPARTMENTS, DIFFICULTY, OUTCOMES, GRADES, ACTIVITIES, PROJECTS, PROJECT_POINTS, PROJECT_USERS_FROM, QUALITY_NAMES,
} from './college.js';
import { SKILLS, SKILL_GROUPS } from './skills.js';
import { ACTIONS, ACTION_TYPES } from './actions.js';
import { HIDDEN_CONDITIONS, TALLIES, HIDDEN_RULES } from './hidden.js';
import { DICTIONARY } from './dictionary.js';
import { PREP, PLACES, PREP_ACTIVITIES, PREP_DAYS, ITEMS, FIGHT } from './career.js';
import { SHARED_LADDER, BOSSES } from './bosses.js';
import { SCENES } from './scenes.js';
import { EVENT_TYPES, EVENT_TAGS, COLLEGE_EVENTS, ACTIVITY_EVENTS, CAREER_EVENTS, RECURRING_EVENTS } from './events.js';
import { DEFEAT_ENDINGS, COLLEGE_ENDINGS, CAREER_ENDINGS, FINAL_ENDINGS, ENDING_FACTS, WIN_FACTS, SALARY_JOKE, SALARY } from './endings.js';
import { SOURCES, FACTS, FACT_TYPES, TOPICS, PAPERS } from './facts.js';
import { CREDITS } from './credits.js';
import { TUTORIAL } from './tutorial.js';

export const data = {
  stats: STATS, // the six attributes, then money and energy
  attributes: ATTRIBUTES,
  resources: RESOURCES,
  maxEnergy: MAX_ENERGY,
  counters: COUNTERS,
  startingStats: STARTING_STATS,
  startingCounters: STARTING_COUNTERS,
  moneyUnit: MONEY_UNIT,
  // The High Score System (Version 1.8)
  score: {
    lines: SCORE_LINES,
    rareSkills: RARE_SKILLS,
    parSeconds: SCORE_PAR_SECONDS,
    multiplier: SCORE_MULTIPLIER,
    max: SCORE_MAX,
    roundStars: ROUND_STARS,
    ratingNames: RATING_NAMES,
    highScoresKept: HIGH_SCORES_KEPT,
  },

  interests: INTERESTS,
  financeTiers: FINANCE_TIERS,
  personalityGroups: PERSONALITY_GROUPS,
  personalityTypes: PERSONALITY_TYPES,

  college: COLLEGE,
  categories: CATEGORIES, // the seven kinds of activity (Version 1.3)
  departments: DEPARTMENTS, // the four groups of classes
  difficulty: DIFFICULTY, // which die each difficulty rolls
  outcomes: OUTCOMES, // Failure to Excellent
  grades: GRADES, // class grades, the GPA and standing
  activities: ACTIVITIES,
  projects: PROJECTS, // what a finished project is (an Inventory object)
  projectPoints: PROJECT_POINTS,
  projectUsersFrom: PROJECT_USERS_FROM,
  qualityNames: QUALITY_NAMES,

  skills: SKILLS, // Version 1.2: they replaced the 8 abilities
  skillGroups: SKILL_GROUPS, // Version 1.9
  actions: ACTIONS, // Version 1.6: what you can do in a fight, from skills and basics
  actionTypes: ACTION_TYPES,
  hiddenConditions: HIDDEN_CONDITIONS,
  tallies: TALLIES, // what the hidden conditions count (Version 1.7)
  hiddenRules: HIDDEN_RULES,
  dictionary: DICTIONARY, // the Game Dictionary's own text (rulebook, tags, terms)

  prep: PREP, // rounds: Time, rent, paycheck (Version 1.5)
  places: PLACES, // the city's 12 places
  prepActivities: PREP_ACTIVITIES, // what you can do at them
  prepDays: PREP_DAYS, // one line per boss for the top of the city
  items: ITEMS, // consumables, equipment, utilities
  fight: FIGHT,

  sharedLadder: SHARED_LADDER,
  bosses: BOSSES,
  scenes: SCENES, // how each fight looks and talks (keyed by boss id)

  collegeEvents: COLLEGE_EVENTS, // end-of-year events
  activityEvents: ACTIVITY_EVENTS, // events inside an activity
  careerEvents: CAREER_EVENTS,
  recurringEvents: RECURRING_EVENTS, // rent, payday, debt, family help (Version 1.7)
  eventTypes: EVENT_TYPES,
  eventTags: EVENT_TAGS,

  defeatEndings: DEFEAT_ENDINGS,
  collegeEndings: COLLEGE_ENDINGS, // failing out of college (Version 1.3)
  careerEndings: CAREER_ENDINGS, // rent nobody could pay (Version 1.5)
  finalEndings: FINAL_ENDINGS,
  endingFacts: ENDING_FACTS,
  winFacts: WIN_FACTS,
  salaryJoke: SALARY_JOKE,
  salary: SALARY,

  sources: SOURCES,
  facts: FACTS,
  factTypes: FACT_TYPES,
  factTopics: TOPICS,
  papers: PAPERS,

  credits: CREDITS,
  tutorial: TUTORIAL, // the Credits screen (Stage 8)
};

// Find one entry in a list by its id. Throws if it isn't there, so typos show up fast.
export function byId(list, id) {
  const found = list.find((item) => item.id === id);
  if (!found) throw new Error(`No entry with id "${id}".`);
  return found;
}
