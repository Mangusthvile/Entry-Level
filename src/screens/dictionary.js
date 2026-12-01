/*
  The Game Dictionary as its own screen (Version 1.2), opened from the title
  screen. The watch's Dictionary app shows the same thing over the game
  (openDictionary in src/ui/dictionaryView.js).
*/

import { showScreen } from '../ui/router.js';
import { mountDictionary } from '../ui/dictionaryView.js';

export const dictionaryScreen = {
  bg: 'title',
  watch: false,
  render: (root) => mountDictionary(root, { onClose: () => showScreen('title'), closeLabel: 'Title screen' }),
};
