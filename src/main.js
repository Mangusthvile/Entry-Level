/*
  Entry point. Loads the fonts and styles, registers every screen, and opens the title.
  To add a screen: create it in src/screens/, import it here, registerScreen it.
*/

// Fonts (free, from npm): Inter for reading text, JetBrains Mono for headings and numbers.
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
// Fredoka: the rounder font of the character creator (and later the fight screen).
import '@fontsource-variable/fredoka';

import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/layout.css';
import './styles/creator.css';
import './styles/watch.css';
import './styles/college.css';
import './styles/fight.css';
import './styles/career.css';
import './styles/credits.css';
import './styles/avatar.css';
import './styles/apps.css';
import './styles/dictionary.css';
import './styles/showcase.css';
import './styles/side.css';
import './styles/score.css';

import { registerScreen, showScreen } from './ui/router.js';
import { initSound } from './ui/sound.js';
import { initMute } from './ui/muteButton.js';
import { loadPortraits } from './ui/portrait.js';
import { titleScreen } from './screens/title.js';
import { creatorScreen } from './screens/creator.js';
import { collegeScreen } from './screens/college.js';
import { graduationScreen } from './screens/graduation.js';
import { uiKitScreen } from './screens/uiKit.js';
import { dataViewerScreen } from './screens/dataViewer.js';
import { fightScreen } from './screens/fight.js';
import { prepScreen } from './screens/prep.js';
import { endingScreen } from './screens/ending.js';
import { creditsScreen } from './screens/credits.js';
import { dictionaryScreen } from './screens/dictionary.js';
import { showcaseScreen } from './screens/showcase.js';
import { highScoresScreen } from './screens/highScores.js';
import { loadHighScores } from './ui/highScores.js';
import { initWatchApps } from './ui/watchApps.js';

registerScreen('title', titleScreen);
registerScreen('creator', creatorScreen);
registerScreen('college', collegeScreen);
registerScreen('graduation', graduationScreen);
registerScreen('uiKit', uiKitScreen);
registerScreen('dataViewer', dataViewerScreen);
registerScreen('fight', fightScreen);
registerScreen('prep', prepScreen);
registerScreen('ending', endingScreen);
registerScreen('credits', creditsScreen);
registerScreen('dictionary', dictionaryScreen);
registerScreen('showcase', showcaseScreen); // screen choices waiting for a pick (Version 1.7)
registerScreen('highScores', highScoresScreen); // the saved High Scores (Version 1.8)

initSound();
initMute(); // the M key
initWatchApps(); // a click on the watch opens its apps
loadPortraits(); // the portrait parts (a person icon shows until, or unless, they load)
loadHighScores(); // the High Scores from saves/high-scores.json (Version 1.8)
showScreen('title');

// Dev mode (jump to any phase, drag things around): only with ?dev at the end of the address.
if (new URLSearchParams(window.location.search).has('dev')) import('./dev/devMode.js');
