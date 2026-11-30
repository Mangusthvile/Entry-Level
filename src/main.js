/*
  Entry point. Loads the styles, registers every screen, and opens the title.
  To add a screen: create it in src/screens/, import it here, registerScreen it.
*/

import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/layout.css';

import { registerScreen, showScreen } from './ui/router.js';
import { titleScreen } from './screens/title.js';
import { newRunScreen } from './screens/newRun.js';
import { uiKitScreen } from './screens/uiKit.js';

registerScreen('title', titleScreen);
registerScreen('newRun', newRunScreen);
registerScreen('uiKit', uiKitScreen);

showScreen('title');
