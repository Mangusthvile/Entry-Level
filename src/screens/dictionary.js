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
  // params: { back: 'showcase', section: 'facts' } (Version 1.10: the Showcase opens the Facts)
  render: (root, params = {}) => mountDictionary(root, {
    onClose: () => showScreen(params.back ?? 'title'),
    closeLabel: params.back === 'showcase' ? 'Showcase' : 'Title screen',
    start: params.section ? { section: params.section } : {},
  }),
};
