/*
  npm run items
  Copies the item pictures for the watch's Inventory from Clockwork Raven's
  pixel-art icon packs (in assets-src/, not in git) into public/assets/items/,
  with simple names.

  Why a script instead of committing the files: like the sounds and the
  portrait parts, the raw icons are not ours to share, and this repository is
  public. So public/assets/items/ is in .gitignore, and every computer runs this
  once after unpacking assets-src/. Without the pictures the Inventory shows
  the plain outline icons instead.

  The rule (from the user, Version 1.2): a real, physical thing gets a Raven
  picture; something symbolic, including an action (Day Off, Mentor Call,
  Portfolio), keeps its outline symbol.

  To swap a picture: change its pack or file below, run `npm run items`, reload.
*/

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Where each pack keeps its separate 32 x 32 pictures (the first folder that exists).
const PACKS = {
  // Premium - Raven Fantasy Icons: one big sheet, 16 to a row, files numbered
  // from 1: "b" + (row x 16 + column + 1).
  fantasy: [
    ['Premium - Raven Fantasy Icons', 'Premium - Raven Fantasy Icons', 'Separated Files', '32x32'],
    ['Premium - Raven Fantasy Icons', 'Separated Files', '32x32'],
  ],
  // Raven Fantasy - Pixel Art RPG Icons - Pets and Animals: files 1.png to 96.png.
  animals: [['Raven Fantasy - Pixel Art RPG Icons - Pets and Animals', 'Original', '32']],
};

const PICKS = {
  coffee: ['fantasy', 'b2225.png'], // row 139, column 0: a mug of coffee
  rubberDuck: ['animals', '28.png'], // a yellow duck
  // dayOff, mentorCall: symbolic (an action, not a thing), so they keep their outline symbols.
};

const OUT = 'public/assets/items';

function folder(pack) {
  return PACKS[pack].map((parts) => join('assets-src', ...parts)).find(existsSync) ?? null;
}

mkdirSync(OUT, { recursive: true });
let copied = 0;
for (const [name, [pack, file]] of Object.entries(PICKS)) {
  const dir = folder(pack);
  if (!dir || !existsSync(join(dir, file))) {
    console.error(`Skipped ${name}: can't find ${file} from the "${pack}" pack in assets-src/. It will use its outline icon.`);
    continue;
  }
  copyFileSync(join(dir, file), join(OUT, `${name}.png`));
  copied++;
}
console.log(`Copied ${copied} of ${Object.keys(PICKS).length} item pictures into ${OUT}/ (left out of git on purpose: see the top of this file).`);
