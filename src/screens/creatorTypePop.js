/*
  The personality type pop-up (Version 1.4), in three numbered versions to
  compare. A switcher at the top middle of the creator picks one. When the user
  picks, the other two and the switcher are deleted.

  Every version shows what the design document asks for, and nothing else:
  the type's name and code, its picture, what it is like, what it adds to the
  starting attributes (everyone also has Knowledge 1, and the interest adds 1)
  and its starting skills with their general effects. Never its
  hidden condition or event odds.

    1  Sheet    the picture on the left; on the right the text, the six
                attributes as a row of numbers, the skills as rows.
    2  Radar    the title across the top; the picture, the skills as cards,
                and the attributes as a six-sided chart, in three columns.
    3  Dossier  a round portrait like the watch's, the attributes on a dial
                laid out like the watch's stats, the skills as big tiles (mono).
*/

import { icon } from '../ui/icons.js';
import { data, byId } from '../data/index.js';
import { typeAttributes, typeSkills } from '../ui/creatorModel.js';

export const POP_VERSIONS = [
  { id: 1, name: 'Sheet' },
  { id: 2, name: 'Radar' },
  { id: 3, name: 'Dossier' },
];

const art = (t, size) => `<img src="/assets/types/${t.code}.webp" alt="${t.title} character" width="${size}" height="${size}" />`;

// "+2", or "–" for an attribute the personality doesn't add to.
const plus = (n) => (n ? `+${n}` : '–');
const ADDS = 'what this personality adds';

const buttons = (t) => `
  <div class="cr__pop-buttons">
    <button class="btn btn--primary btn--lg" data-pick="type" data-value="${t.code}">Choose ${t.title}</button>
    <button class="btn btn--ghost" data-close-peek data-sound="back">Keep looking</button>
  </div>`;

const head = (t) => {
  const group = byId(data.personalityGroups, t.group);
  return `
    <span class="cr__pop-group">${group.name} · ${t.code}</span>
    <h3 class="cr__pop-title">${t.title}</h3>
    <p class="cr__pop-tag">${t.description}</p>`;
};

// ---------------------------------------------------------------- 1 Sheet
function sheet(t) {
  return `
    <div class="tp1 cr__pop cr__pop--${t.group}" role="dialog" aria-modal="true" aria-label="${t.title}">
      <div class="cr__pop-art">${art(t, 260)}</div>
      <div class="tp1__text">
        ${head(t)}
        <p class="cr__pop-about">${t.about}</p>
        <h4 class="cr__sub">${ADDS}</h4>
        <ul class="tp1__attrs">
          ${typeAttributes(t).map((a) => `
            <li class="${a.value ? 'is-on' : ''}">${icon(a.key)}<b>${plus(a.value)}</b><span>${a.label}</span></li>`).join('')}
        </ul>
        <h4 class="cr__sub">starting skills</h4>
        <ul class="tp1__skills">
          ${typeSkills(t).map((k) => `
            <li><span class="tp1__badge">${icon(k.icon)}</span><span><b>${k.name}</b> ${k.general.join(' ')}</span></li>`).join('')}
        </ul>
        ${buttons(t)}
      </div>
    </div>`;
}

// ---------------------------------------------------------------- 2 Radar
// A six-sided chart of the six attributes (0 to 2), drawn in SVG.
function radar(t) {
  const attrs = typeAttributes(t);
  const R = 74;
  const C = 110;
  const max = 2;
  const at = (i, r) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / attrs.length;
    return [C + r * Math.cos(a), C + r * Math.sin(a)];
  };
  const ring = (r) => attrs.map((_, i) => at(i, r).join(',')).join(' ');
  const shape = attrs.map((a, i) => at(i, Math.max(0.12, a.value / max) * R).join(',')).join(' ');
  const labels = attrs.map((a, i) => {
    const [x, y] = at(i, R + 22);
    return `<text x="${x}" y="${y}" class="${a.value ? 'is-on' : ''}">${a.label}${a.value ? ` +${a.value}` : ''}</text>`;
  }).join('');
  return `
    <svg class="tp2__radar" viewBox="0 0 220 220" role="img" aria-label="What this personality adds to your attributes">
      <polygon points="${ring(R)}" class="tp2__grid" />
      <polygon points="${ring(R / 2)}" class="tp2__grid" />
      ${attrs.map((_, i) => `<line x1="${C}" y1="${C}" x2="${at(i, R)[0]}" y2="${at(i, R)[1]}" class="tp2__grid" />`).join('')}
      <polygon points="${shape}" class="tp2__shape" />
      ${labels}
    </svg>`;
}

function radarPop(t) {
  return `
    <div class="tp2 cr__pop cr__pop--${t.group}" role="dialog" aria-modal="true" aria-label="${t.title}">
      <div class="tp2__top">${head(t)}</div>
      <div class="tp2__cols">
        <div class="tp2__art">${art(t, 200)}<p class="cr__pop-about">${t.about}</p></div>
        <div class="tp2__skills">
          <h4 class="cr__sub">starting skills</h4>
          ${typeSkills(t).map((k) => `
            <div class="tp2__card">
              <div class="tp2__card-head">${icon(k.icon)}<b>${k.name}</b></div>
              <ul>${k.general.map((g) => `<li>${g}</li>`).join('')}</ul>
            </div>`).join('')}
        </div>
        <div class="tp2__chart">
          <h4 class="cr__sub">${ADDS}</h4>
          ${radar(t)}
        </div>
      </div>
      ${buttons(t)}
    </div>`;
}

// ---------------------------------------------------------------- 3 Dossier
function dossier(t) {
  const attrs = typeAttributes(t);
  // The watch's own layout: two columns of three, each number above its name.
  const cols = [attrs.filter((_, i) => i % 2 === 0), attrs.filter((_, i) => i % 2 === 1)];
  return `
    <div class="tp3 cr__pop cr__pop--${t.group}" role="dialog" aria-modal="true" aria-label="${t.title}">
      <div class="tp3__top">
        <div class="tp3__face">${art(t, 150)}</div>
        <div class="tp3__who">${head(t)}<p class="cr__pop-about">${t.about}</p></div>
      </div>
      <div class="tp3__body">
        <div class="tp3__dial" aria-label="What this personality adds to your attributes">
          <span class="tp3__dial-title">ADDS</span>
          <div class="tp3__dial-cols">
            ${cols.map((col) => `<div>${col.map((a) => `<span class="${a.value ? 'is-on' : ''}"><b>${plus(a.value)}</b>${a.label}</span>`).join('')}</div>`).join('')}
          </div>
        </div>
        <div class="tp3__tiles">
          ${typeSkills(t).map((k) => `
            <div class="tp3__tile">
              <span class="tp3__tile-icon">${icon(k.icon, 'icon--lg')}</span>
              <b>${k.name}</b>
              <small>${k.general.join(' ')}</small>
            </div>`).join('')}
        </div>
      </div>
      ${buttons(t)}
    </div>`;
}

const RENDER = { 1: sheet, 2: radarPop, 3: dossier };

// The whole pop-up, darkened screen included.
export function typePopup(code, version) {
  const t = data.personalityTypes.find((x) => x.code === code);
  return `<div class="cr__shade" data-peek-shade>${RENDER[version](t)}</div>`;
}

// The switcher at the top middle: "Pop-up 1 Sheet · 2 Radar · 3 Dossier".
export function popSwitcher(version) {
  return `
    <div class="tp-switch" role="group" aria-label="Pop-up version">
      <span>Pop-up</span>
      ${POP_VERSIONS.map((v) => `<button class="${v.id === version ? 'is-on' : ''}" data-pop-version="${v.id}">${v.id} ${v.name}</button>`).join('')}
    </div>`;
}
