/*
  The Game Dictionary as its own screen (Version 1.2), opened from the title
  screen. In a run, the watch's Dictionary app shows it one page at a time
  beside the watch (Version 1.7, src/ui/watchApps.js).
*/

import { showScreen } from '../ui/router.js';
import { mountDictionary } from '../ui/dictionaryView.js';

export const dictionaryScreen = {
  bg: 'title',
  watch: false,
  render: (root) => mountDictionary(root, { onClose: () => showScreen('title'), closeLabel: 'Title screen' }),
};
