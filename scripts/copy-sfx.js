/*
  npm run sfx
  Copies the game's sounds from the JDSherbert pack (in assets-src/, not in git)
  into public/assets/sfx/, with simple names.

  Why a script instead of committing the files: JDSherbert's terms let the
  sounds ship inside the game, but forbid sharing the raw files, and this
  repository is public. So public/assets/sfx/*.mp3 is in .gitignore, and every
  computer runs this once after unpacking assets-src/.

  To swap a sound: change its number below, run `npm run sfx`, reload the game.
  The pack's file names are "JDSherbert - Ultimate UI SFX Pack - <Type> - <n>.mp3".
  How loud each one plays is set in src/ui/sound.js.
*/

import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const PICKS = {
  hover: ['Cursor', 3],         // pointing at a button: the shortest, quietest tick
  click: ['Select', 4],         // clicking a button or picking an option
  back: ['Cancel', 1],          // Back, Cancel, Close, Keep looking
  error: ['Error', 5],          // not enough time, money or actions
  open: ['Popup Open', 3],      // an event, a pop-up or the "why" card appears
  close: ['Popup Close', 4],    // it closes
  swipe: ['Swipe', 2],          // the screen changes
  hit1: ['Select', 3],          // your hits: short, sharp, three to rotate
  hit2: ['Select', 5],
  hit3: ['Select', 10],
  bossHit1: ['Cancel', 9],      // the boss's hits: low, two to rotate
  bossHit2: ['Cancel', 4],
  win: ['Popup Open', 2],       // fight won: the brightest Popup Open
  lose: ['Error', 2],           // fight lost or stalled: the lowest Error
  tick: ['Cursor', 7],          // the Score counting up on the ending (Version 1.8)
  highScore: ['Popup Open', 5], // a new high score (Version 1.8), played with win just after
  notify: ['Popup Open', 4],    // a tutorial note on the watch (Version 1.11): the one Popup Open not used yet
};

const PACK = 'JDSherbert - Ultimate UI SFX Pack (FULL)';
const OUT = 'public/assets/sfx';

// The pack sits in assets-src/ inside one or two folders of its own name.
function findMp3Folder() {
  for (const p of [join('assets-src', PACK, PACK, 'Mono', 'mp3'), join('assets-src', PACK, 'Mono', 'mp3')]) {
    if (existsSync(p)) return p;
  }
  return null;
}

const src = findMp3Folder();
if (!src) {
  console.error(`Can't find the JDSherbert pack. Unpack it into assets-src/ so this folder exists:
  assets-src/${PACK}/.../Mono/mp3/
The game still runs without it, just silently.`);
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const have = new Set(readdirSync(src));
let n = 0;
for (const [name, [type, num]] of Object.entries(PICKS)) {
  const file = `JDSherbert - Ultimate UI SFX Pack - ${type} - ${num}.mp3`;
  if (!have.has(file)) {
    console.error(`Missing in the pack: ${file}`);
    process.exit(1);
  }
  copyFileSync(join(src, file), join(OUT, `${name}.mp3`));
  n++;
}
console.log(`Copied ${n} sounds into ${OUT}/ (left out of git on purpose: see the top of this file).`);
