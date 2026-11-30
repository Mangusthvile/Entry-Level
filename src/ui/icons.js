/*
  Icons for the main game: Lucide outline icons (npm package "lucide-static",
  ISC licence). Each one is drawn in the colour of the text around it.

  Use:  icon('skill')  or  icon('skill', 'icon--lg')

  To add an icon: find its name at https://lucide.dev/icons, import the file
  below, and add it to ICONS. PLAN.md section 12 lists the picks for
  abilities, items and the rest.
*/

import skill from 'lucide-static/icons/cpu.svg?url';
import portfolio from 'lucide-static/icons/folder-git-2.svg?url';
import network from 'lucide-static/icons/share-2.svg?url';
import grades from 'lucide-static/icons/graduation-cap.svg?url';
import energy from 'lucide-static/icons/battery-medium.svg?url';
import money from 'lucide-static/icons/wallet.svg?url';

// Character creator (Stage 2). Keyed by the ids in src/data/creator.js.
import games from 'lucide-static/icons/gamepad-2.svg?url';
import software from 'lucide-static/icons/app-window.svg?url';
import poor from 'lucide-static/icons/piggy-bank.svg?url';
import workingClass from 'lucide-static/icons/briefcase.svg?url';
import middleClass from 'lucide-static/icons/house.svg?url';
import upperClass from 'lucide-static/icons/landmark.svg?url';
import onePercent from 'lucide-static/icons/gem.svg?url';
import user from 'lucide-static/icons/user.svg?url';
import boss from 'lucide-static/icons/swords.svg?url';
import time from 'lucide-static/icons/clock.svg?url';
import check from 'lucide-static/icons/check.svg?url';

const ICONS = {
  skill, portfolio, network, grades, energy, money,
  games, software, poor, workingClass, middleClass, upperClass, onePercent, user, boss, time, check,
};

export function icon(name, size = '') {
  if (!ICONS[name]) throw new Error(`No icon named "${name}". Add it in src/ui/icons.js.`);
  // &quot; because the icon addresses can contain single quotes.
  return `<i class="icon ${size}" style="--i: url(&quot;${ICONS[name]}&quot;)" aria-hidden="true"></i>`;
}
