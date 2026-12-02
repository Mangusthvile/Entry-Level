/*
  Game settings (Version 1.2): the few things the Settings app on the watch can
  change. They are saved in the browser (localStorage), like the mute button, so
  they are still there next visit. The run itself is never saved.

    getSetting('volume')            'quiet' | 'normal' | 'loud'
    setSetting('fightSpeed', 2)     1 | 2   the speed a fight starts at
    onSettingChange(fn)             fn(key, value) after any change
*/

const KEY = 'entryLevel.settings';

export const SETTINGS = [
  {
    key: 'volume',
    label: 'Volume',
    about: 'How loud the sound effects are.',
    options: [{ value: 'quiet', label: 'Quiet' }, { value: 'normal', label: 'Normal' }, { value: 'loud', label: 'Loud' }],
    fallback: 'normal',
  },
  {
    key: 'fightSpeed',
    label: 'Challenge speed',
    about: 'The speed every challenge starts at. You can still change it during one.',
    options: [{ value: 1, label: '1x' }, { value: 2, label: '2x' }],
    fallback: 1,
  },
  {
    // Version 1.11: the first-time notes on the watch (src/ui/tutorial.js).
    key: 'tips',
    label: 'Tutorial notes',
    about: 'Short notes the first time something new comes up. Turning them on again shows every one again.',
    options: [{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }],
    fallback: 'on',
  },
];

const listeners = new Set();
let values = read();

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
}

export function getSetting(key) {
  const def = SETTINGS.find((s) => s.key === key);
  const v = values[key];
  return def.options.some((o) => o.value === v) ? v : def.fallback;
}

export function setSetting(key, value) {
  values = { ...values, [key]: value };
  try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* private window: just don't remember */ }
  for (const fn of listeners) fn(key, value);
}

export function onSettingChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
