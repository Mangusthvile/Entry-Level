/*
  One place to read "a number about the player" by name (Version 1.3).
  Requirements everywhere use these names: activities (needs), skills
  (requires), events (when.needs).

    a stat        knowledge, charisma, ..., money, energy, maxEnergy
    a counter     projects, clubs, internships, users, friends, aiShortcuts, aiLessons
    worked out    gpa            the average of every class grade (0 before the first class)
                  classesPassed  how many classes you have passed

  No browser code, and no imports from the other rule files, so any of them can use it.
*/

export const COMPUTED = {
  gpa: { label: 'GPA', value: (s) => gpa(s) },
  classesPassed: { label: 'Classes passed', value: (s) => (s.college?.classes ?? []).filter((c) => c.passed).length },
};

// The average of every class grade, failed classes included. null before the first class.
export function gpaOrNull(s) {
  const list = s.college?.classes ?? [];
  if (list.length === 0) return null;
  return list.reduce((sum, c) => sum + c.grade, 0) / list.length;
}

export function gpa(s) {
  return gpaOrNull(s) ?? 0;
}

export function valueOf(s, key) {
  if (key in COMPUTED) return COMPUTED[key].value(s);
  return key in s.counters ? s.counters[key] : s.stats[key];
}

// Which requirements are not met yet: [{ key, have, need }].
export function missing(s, needs) {
  return Object.entries(needs ?? {})
    .filter(([key, need]) => valueOf(s, key) < need)
    .map(([key, need]) => ({ key, have: valueOf(s, key), need }));
}
