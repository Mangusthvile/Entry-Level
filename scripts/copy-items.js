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
  picture; something symbolic, including an action (Mentor Call,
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
  // mentorCall: symbolic (a phone call, not a thing), so it keeps its outline symbol.

  // Version 1.5: the city's shops (data/career.js ITEMS).
  energyDrink: ['fantasy', 'b1801.png'], // row 112, column 8: a silver can
  pastry: ['fantasy', 'b2211.png'], // row 138, column 2: a croissant
  snackBar: ['fantasy', 'b2213.png'], // row 138, column 4: a cookie
  sandwich: ['fantasy', 'b2233.png'], // row 139, column 8: a sandwich
  cheapMeal: ['fantasy', 'b2187.png'], // row 136, column 10: a hot dog
  standardMeal: ['fantasy', 'b2222.png'], // row 138, column 13: a pizza
  premiumMeal: ['fantasy', 'b2235.png'], // row 139, column 10: a roast
  mechanicalKeyboard: ['fantasy', 'b1796.png'], // row 112, column 3: a computer with its keyboard
  headphones: ['fantasy', 'b1770.png'], // row 110, column 9: headphones
  drawingTablet: ['fantasy', 'b1799.png'], // row 112, column 6: a tablet
  backupDrive: ['fantasy', 'b1772.png'], // row 110, column 11: a drive
  sideProject: ['fantasy', 'b1813.png'], // row 113, column 4: a laptop
  prototype: ['fantasy', 'b1775.png'], // row 110, column 14: a boxy machine

  // Finished projects (Version 1.3; data/college.js PROJECTS). Rows 110 to 117 of
  // the sheet hold modern things: discs, phones, a computer, a chip, a card.
  personalWebsite: ['fantasy', 'b1802.png'], // row 112, column 9: a blue card with your details on it
  automationTool: ['fantasy', 'b2.png'], // row 0, column 1: a gear
  smallGame: ['fantasy', 'b1761.png'], // row 110, column 0: a game disc
  mobileApp: ['fantasy', 'b1765.png'], // row 110, column 4: a smartphone
  openSource: ['fantasy', 'b1773.png'], // row 110, column 12: a chip
  aiChatbot: ['fantasy', 'b1685.png'], // row 105, column 4: a crystal ball (it answers questions)
  multiplayerGame: ['fantasy', 'b1829.png'], // row 114, column 4: a red game disc
  fullStackApp: ['fantasy', 'b1762.png'], // row 110, column 1: a computer
  startup: ['fantasy', 'b173.png'], // row 10, column 12: a pile of coins
  capstoneProject: ['fantasy', 'b15.png'], // row 0, column 14: a trophy
  hackathonProject: ['fantasy', 'b1769.png'], // row 110, column 8: an energy drink
  friendsApp: ['fantasy', 'b1763.png'], // row 110, column 2: an old phone
  weeklyScript: ['fantasy', 'b8.png'], // row 0, column 7: a sheet of paper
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
