/*
  Stats and hidden counters (PLAN.md section 6).

  Data only: no browser code in this folder. The Stage 4 simulator imports
  these files from Node.
*/

// The six visible stats, in the order the top bar shows them.
// "energy" is the health bar; "maxEnergy" is its cap (not shown as its own stat).
export const STATS = [
  { key: 'skill', label: 'Skill', tip: 'Technical ability. Powers Write Code.' },
  { key: 'portfolio', label: 'Portfolio', tip: 'Projects you can show. Powers Show Portfolio.' },
  { key: 'network', label: 'Network', tip: 'People who know you. Powers your Teammate and Referral.' },
  { key: 'grades', label: 'Grades', tip: 'Coursework. Unlocks Fundamentals.' },
  { key: 'money', label: 'Money', tip: 'Pays for internships and shop items.' },
  { key: 'energy', label: 'Energy', tip: 'Your health bar. You lose a fight when it hits 0.' },
];

// Extra key that effects can change. Shown as "Max Energy".
export const MAX_ENERGY = { key: 'maxEnergy', label: 'Max Energy' };

// Hidden counters. The player never sees these as numbers in the stat bar,
// but they unlock abilities and change some boss attacks.
export const COUNTERS = [
  { key: 'internships', label: 'Internships done', short: 'Internships' },
  { key: 'clubs', label: 'Clubs joined', short: 'Clubs' },
  { key: 'users', label: 'Users (shipped projects)', short: 'Users' },
  { key: 'aiShortcuts', label: 'AI shortcuts taken', short: 'AI shortcuts' },
];

// Starting values before the creator adds interest and finance bonuses.
// Money comes from the finance tier (creator.js). Energy starts full.
export const STARTING_STATS = {
  skill: 1,
  portfolio: 0,
  network: 0,
  grades: 1,
  maxEnergy: 60,
};
