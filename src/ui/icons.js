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

const ICONS = { skill, portfolio, network, grades, energy, money };

export function icon(name, size = '') {
  if (!ICONS[name]) throw new Error(`No icon named "${name}". Add it in src/ui/icons.js.`);
  // &quot; because the icon addresses can contain single quotes.
  return `<i class="icon ${size}" style="--i: url(&quot;${ICONS[name]}&quot;)" aria-hidden="true"></i>`;
}
