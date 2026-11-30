/*
  Game state. Stage 0 placeholder: only the visible stats, so the top bar has
  something to show. Stage 1 replaces this with the full state object
  (character, hidden counters, year, boss, items...). Nothing is saved
  between sessions.
*/

export function startingStats() {
  // PLAN.md section 6. Money uses the "Getting by" tier until Stage 2 adds the picker.
  return {
    skill: 1,
    portfolio: 0,
    network: 0,
    grades: 1,
    energy: 60,
    maxEnergy: 60,
    money: 3,
  };
}

export const state = {
  stats: startingStats(),
};

export function resetState() {
  state.stats = startingStats();
}
