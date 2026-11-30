/*
  Entry point. Loads the fonts and styles, registers every screen, and opens the title.
  To add a screen: create it in src/screens/, import it here, registerScreen it.
*/

// Fonts (free, from npm): Inter for reading text, JetBrains Mono for headings and numbers.
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';

import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/layout.css';

import { registerScreen, showScreen } from './ui/router.js';
import { titleScreen } from './screens/title.js';
import { newRunScreen } from './screens/newRun.js';
import { uiKitScreen } from './screens/uiKit.js';
import { dataViewerScreen } from './screens/dataViewer.js';

registerScreen('title', titleScreen);
registerScreen('newRun', newRunScreen);
registerScreen('uiKit', uiKitScreen);
registerScreen('dataViewer', dataViewerScreen);

showScreen('title');
