/*
  The boss ladder as a list: number + name for each of the five bosses.
  Used by the character creator and the college placeholder. Stage 6 can reuse it.

  Use:
    bossList(['jobHunt', 'techInterview', 'legacyCodebase', 'deadline', 'pitchMeeting'])

  An entry can also be a list of boss ids, for a slot that isn't decided yet
  (boss 5 before you pick an interest). It shows as "A or B".
*/

import { data, byId } from '../data/index.js';
import { icon } from './icons.js';

export function bossList(slots, { undecidedNote = '' } = {}) {
  return `
    <ol class="boss-list">
      ${slots
        .map((slot, i) => {
          const undecided = Array.isArray(slot);
          const name = undecided
            ? slot.map((id) => byId(data.bosses, id).name).join(' <span class="faint">or</span> ')
            : byId(data.bosses, slot).name;
          const last = i === slots.length - 1;
          return `
            <li class="boss-list__item ${last ? 'is-final' : ''}">
              <span class="boss-list__num">${i + 1}</span>
              <span class="boss-list__name">${name}
                ${undecided && undecidedNote ? `<span class="boss-list__note">${undecidedNote}</span>` : ''}
              </span>
              ${last ? `<span class="boss-list__icon">${icon('boss')}</span>` : ''}
            </li>`;
        })
        .join('')}
    </ol>
  `;
}
