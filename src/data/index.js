/*
  All game content in one place. Edit the files this imports, not this one.

  Use:  import { data, byId } from './data/index.js';
        byId(data.bosses, 'jobHunt')

  No browser code anywhere in src/data/: the Stage 4 simulator imports it from Node.
*/

import {
  STATS, ATTRIBUTES, RESOURCES, MAX_ENERGY, COUNTERS, STARTING_STATS, STARTING_COUNTERS,
  ATTRIBUTE_BATTLE, MONEY_UNIT,
} from './stats.js';
import { SCORE_LINES } from './score.js';
import { INTERESTS, FINANCE_TIERS, PERSONALITY_AXES, PERSONALITY_GROUPS, PERSONALITY_TYPES } from './creator.js';
import { COLLEGE, DICE, ACTIVITIES, INTERNSHIP } from './college.js';
import { SKILLS } from './skills.js';
import { HIDDEN_CONDITIONS } from './hidden.js';
import { DICTIONARY } from './dictionary.js';
import { PREP, PREP_ACTIONS, PREP_MAP, SHOP, ITEMS, FIGHT } from './career.js';
import { SHARED_LADDER, BOSSES } from './bosses.js';
import { SCENES } from './scenes.js';
import { COLLEGE_EVENTS, CAREER_EVENTS } from './events.js';
import { DEFEAT_ENDINGS, FINAL_ENDINGS, ENDING_FACTS, SALARY_JOKE, SALARY } from './endings.js';
import { SOURCES, FACTS } from './facts.js';
import { CREDITS } from './credits.js';

export const data = {
  stats: STATS, // the six attributes, then money and energy
  attributes: ATTRIBUTES,
  resources: RESOURCES,
  maxEnergy: MAX_ENERGY,
  counters: COUNTERS,
  startingStats: STARTING_STATS,
  startingCounters: STARTING_COUNTERS,
  attributeBattle: ATTRIBUTE_BATTLE, // TEMPORARY until Version 1.6
  moneyUnit: MONEY_UNIT,
  scoreLines: SCORE_LINES,

  interests: INTERESTS,
  financeTiers: FINANCE_TIERS,
  personalityAxes: PERSONALITY_AXES,
  personalityGroups: PERSONALITY_GROUPS,
  personalityTypes: PERSONALITY_TYPES,

  college: COLLEGE,
  dice: DICE,
  activities: ACTIVITIES,
  internship: INTERNSHIP,

  skills: SKILLS, // Version 1.2: they replaced the 8 abilities
  hiddenConditions: HIDDEN_CONDITIONS,
  dictionary: DICTIONARY, // the Game Dictionary's own text (rulebook, tags, terms)

  prep: PREP,
  prepActions: PREP_ACTIONS,
  prepMap: PREP_MAP,
  shop: SHOP,
  items: ITEMS,
  fight: FIGHT,

  sharedLadder: SHARED_LADDER,
  bosses: BOSSES,
  scenes: SCENES, // how each fight looks and talks (keyed by boss id)

  collegeEvents: COLLEGE_EVENTS,
  careerEvents: CAREER_EVENTS,

  defeatEndings: DEFEAT_ENDINGS,
  finalEndings: FINAL_ENDINGS,
  endingFacts: ENDING_FACTS,
  salaryJoke: SALARY_JOKE,
  salary: SALARY,

  sources: SOURCES,
  facts: FACTS,

  credits: CREDITS, // the Credits screen (Stage 8)
};

// Find one entry in a list by its id. Throws if it isn't there, so typos show up fast.
export function byId(list, id) {
  const found = list.find((item) => item.id === id);
  if (!found) throw new Error(`No entry with id "${id}".`);
  return found;
}
