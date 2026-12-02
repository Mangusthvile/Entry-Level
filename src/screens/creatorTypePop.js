/*
  The personality type pop-up (Version 1.4, layout "Sheet", picked from three:
  the others were "Radar", a six-sided chart, and "Dossier", a watch-like dial).

  The picture on the left; on the right the type's name and code, what it is
  like, what it adds to the starting attributes (everyone also has Knowledge 1,
  and the interest adds 1) as a row of number boxes, and its starting skills
  with their general effects. Never its hidden condition or event odds (design
  document). "Choose" picks the type; "Keep looking", Escape or a click outside
  closes it (src/screens/creator.js). Styles: .tp1 in src/styles/creator.css.
*/

import { icon } from '../ui/icons.js';
import { data, byId } from '../data/index.js';
import { typeAttributes, typeSkills } from '../ui/creatorModel.js';

// "+2", or "–" for an attribute the personality doesn't add to.
const plus = (n) => (n ? `+${n}` : '–');

export function typePopup(code) {
  const t = data.personalityTypes.find((x) => x.code === code);
  const group = byId(data.personalityGroups, t.group);
  return `
    <div class="cr__shade" data-peek-shade>
      <div class="tp1 cr__pop cr__pop--${t.group}" role="dialog" aria-modal="true" aria-label="${t.title}">
        <div class="cr__pop-art"><img src="/assets/types/${t.code}.webp" alt="${t.title} character" width="260" height="260" /></div>
        <div class="tp1__text">
          <span class="cr__pop-group">${group.name} · ${t.code}</span>
          <h3 class="cr__pop-title">${t.title}</h3>
          <p class="cr__pop-tag">${t.description}</p>
          <p class="cr__pop-about">${t.about}</p>
          <h4 class="cr__sub">what this personality adds</h4>
          <ul class="tp1__attrs">
            ${typeAttributes(t).map((a) => `
              <li class="${a.value ? 'is-on' : ''}">${icon(a.key)}<b>${plus(a.value)}</b><span>${a.label}</span></li>`).join('')}
          </ul>
          <h4 class="cr__sub">starting skills</h4>
          <ul class="tp1__skills">
            ${typeSkills(t).map((k) => `
              <li><span class="tp1__badge">${icon(k.icon)}</span><span class="tp1__skill-text"><b>${k.name}</b> ${k.general.join(' ')}</span></li>`).join('')}
          </ul>
          <div class="cr__pop-buttons">
            <button class="btn btn--primary btn--lg" data-pick="type" data-value="${t.code}">Choose ${t.title}</button>
            <button class="btn btn--ghost" data-close-peek data-sound="back">Keep looking</button>
          </div>
        </div>
      </div>
    </div>`;
}
