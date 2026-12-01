/*
  The avatar picker: page 2 of the character creator, "What do you look like?"
  (Stage 9, PLAN.md section 5).

  You build a small pixel-art portrait from layers (skin, eyes, hair, clothes,
  extras, backdrop), colour them, and pick the colour of its round frame.
  The parts are lyime's Pixel Portrait Creator (src/ui/portrait.js draws them).

  Layout ("Workbench", picked in stage 9 over "Dials" and "Faces first"):
  the portrait on the left; on the right, tabs and a grid of thumbnails, then
  the layer's colours, then the author's 16 ready-made faces to start from.

  The creator (src/screens/creator.js) owns the page. It calls:
    avatarPage(d, av)            the page's HTML
    paintAvatar(root, d, av)     after the HTML is on screen: draw the little canvases
    avatarClick(el, d, av)       a button was clicked; true = it was ours, redraw
    avatarColourDrag(e, d, av)   the "any colour" box is being dragged
  d.avatar is the look being edited (see src/data/avatars.js).
  av is what the page remembers: { group, layer } (the open tab and layer).
*/

import { icon } from '../ui/icons.js';
import { AVATAR_LAYERS, AVATAR_GROUPS, AVATAR_PALETTES, FRAME_COLOURS } from '../data/avatars.js';
import {
  portraitsReady, drawLook, avatarHtml, layerOptions, canBeEmpty, canColour, colourOf,
  setPart, setColour, nudge, randomLook, sampleLooks,
} from '../ui/portrait.js';

export const newAvatarUi = () => ({ group: 'face', layer: 'body' });

const layerInfo = (id) => AVATAR_LAYERS.find((l) => l.id === id);
const sameLook = (a, b) => JSON.stringify([a.skinTone, a.parts]) === JSON.stringify([b.skinTone, b.parts]);
const copy = (x) => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------- the page

export function avatarPage(d, av) {
  if (!portraitsReady()) {
    return `
      <h2 class="cr__q">What do you look like?</h2>
      <div class="av__missing">
        ${avatarHtml(null, 'avatar--xl')}
        <p>The portrait parts aren't installed on this computer, so you get a plain icon.</p>
        <p class="cr__hint">To install them: put <code>PixelPortraitCreator.pck</code> in <code>assets-src/PixelPortraitCreator/</code>, run <code>npm run portraits</code>, and reload.</p>
        <div class="av__line"><span class="av__label">frame</span>${frameSwatches(d)}</div>
      </div>
      <button class="btn btn--primary btn--lg cr__go" data-go="2">Continue</button>`;
  }

  return `
    <h2 class="cr__q">What do you look like?</h2>
    <div class="av">
      <div class="av__side">
        <span class="avatar av__preview" style="--h:256px; --frame:${d.avatar.frame}">
          <canvas data-av-preview width="256" height="256"></canvas>
        </span>
        <div class="av__line"><span class="av__label">frame</span>${frameSwatches(d)}</div>
        <button class="btn" data-av-random>${icon('dices')} Surprise me</button>
      </div>
      <div class="av__main">
        ${bench(d, av)}
        <div class="av__line"><span class="av__label">or start from</span>${sampleStrip(d)}</div>
      </div>
    </div>
    <button class="btn btn--primary btn--lg cr__go" data-go="2">Continue</button>`;
}

// ---------------------------------------------------------------- its pieces

const frameSwatches = (d) => `
  <span class="av__swatches">
    ${FRAME_COLOURS.map((c) => `<button class="av__sw ${d.avatar.frame === c ? 'is-on' : ''}" style="--c:${c}" data-av-frame="${c}" aria-label="Frame colour ${c}"></button>`).join('')}
  </span>`;

// The colours for one layer, plus a box for any colour at all.
function colourSwatches(d, layerId) {
  const info = layerInfo(layerId);
  if (!info.palette || !canColour(d.avatar, layerId)) {
    return `<span class="av__none">${d.avatar.parts[layerId] ? 'This one has no colour to change.' : 'Empty.'}</span>`;
  }
  const now = colourOf(d.avatar, layerId).toLowerCase();
  return `
    <span class="av__swatches">
      ${AVATAR_PALETTES[info.palette].map((c) => `
        <button class="av__sw ${now === c ? 'is-on' : ''} ${c === '#ffffff' ? 'av__sw--plain' : ''}" style="--c:${c}" data-av-colour="${c}"
                aria-label="${c === '#ffffff' ? 'No tint' : `Colour ${c}`}" ${c === '#ffffff' ? 'data-tip="As drawn (no tint)"' : ''}></button>`).join('')}
      <label class="av__sw av__sw--any" data-tip="Any colour">${icon('pipette')}<input type="color" data-av-any value="${now}" aria-label="Any colour" /></label>
    </span>`;
}

// Arrows that move the layer's part one pixel at a time (the maker's WASD keys).
const nudgePad = (d, layerId) => {
  const off = !d.avatar.parts[layerId] || layerId === 'bg' || layerId === 'body';
  const b = (dx, dy, name, label) => `<button class="av__nudge" data-av-nudge="${dx},${dy}" ${off ? 'disabled' : ''} aria-label="Move ${label}">${icon(name)}</button>`;
  return `<span class="av__pad" data-tip="Move this part a pixel at a time">${b(-1, 0, 'arrow-left', 'left')}${b(0, -1, 'arrow-up', 'up')}${b(0, 1, 'arrow-down', 'down')}${b(1, 0, 'arrow-right', 'right')}</span>`;
};

// The 16 ready-made faces, small.
const sampleStrip = (d) => `
  <span class="av__samples">
    ${sampleLooks().map((s, i) => `
      <button class="av__sample ${sameLook(s.look, d.avatar) ? 'is-on' : ''}" data-av-sample="${i}" data-tip="${s.name}" aria-label="Start from ${s.name}">
        <canvas data-av-face="${i}" width="256" height="256"></canvas>
      </button>`).join('')}
  </span>`;

// Tabs, then a grid of thumbnails for the chosen layer, then its colours.
function bench(d, av) {
  const layers = AVATAR_LAYERS.filter((l) => l.group === av.group);
  const current = d.avatar.parts[av.layer]?.id ?? '';
  return `
    <div class="av__bench">
      <div class="av__tabs">
        ${AVATAR_GROUPS.map((g) => `<button class="av__tab ${av.group === g.id ? 'is-on' : ''}" data-av-group="${g.id}">${g.label}</button>`).join('')}
      </div>
      <div class="av__layers">
        ${layers.map((l) => `<button class="av__layer ${av.layer === l.id ? 'is-on' : ''}" data-av-layer="${l.id}">${l.label}</button>`).join('')}
      </div>
      <div class="av__opts">
        ${canBeEmpty(av.layer) ? `<button class="av__opt av__opt--none ${current === '' ? 'is-on' : ''}" data-av-part="" data-tip="None">${icon('ban')}</button>` : ''}
        ${layerOptions(av.layer).map((o) => `
          <button class="av__opt ${current === o.id ? 'is-on' : ''}" data-av-part="${o.id}" data-tip="${layerInfo(av.layer).label}: ${av.layer === 'body' ? `tone ${o.name}` : o.name}">
            <canvas data-av-thumb="${o.id}" width="64" height="64"></canvas>
          </button>`).join('')}
      </div>
      <div class="av__line av__line--foot">
        <span class="av__label">${av.layer === 'body' ? 'skin tint' : 'colour'}</span>
        ${colourSwatches(d, av.layer)}
        ${nudgePad(d, av.layer)}
      </div>
    </div>`;
}

// ---------------------------------------------------------------- drawing the canvases

// Call after the page's HTML is on screen (and while a colour is being dragged).
export function paintAvatar(root, d, av) {
  if (!portraitsReady()) return;
  root.querySelectorAll('[data-av-preview]').forEach((c) => put(c, d.avatar));
  // Each thumbnail is your portrait with that one part swapped in.
  root.querySelectorAll('[data-av-thumb]').forEach((c) => put(c, setPart(copy(d.avatar), av.layer, c.dataset.avThumb)));
  const samples = sampleLooks();
  root.querySelectorAll('[data-av-face]').forEach((c) => put(c, samples[Number(c.dataset.avFace)].look));
}

// Draw a look on a canvas. A portrait is 64 x 64; a bigger canvas (256) gets
// it enlarged with square pixels, so the page can show it at any size and it
// still looks sharp.
let small = null;
function put(canvas, look) {
  const ctx = canvas.getContext('2d');
  if (canvas.width === 64) return drawLook(ctx, look);
  small ??= Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  drawLook(small.getContext('2d'), look);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
}

// ---------------------------------------------------------------- clicks

// Returns true if the click was one of the picker's (the creator then redraws).
export function avatarClick(el, d, av) {
  const ds = el.dataset;
  const look = d.avatar;
  const take = (other) => { d.avatar = { ...copy(other), frame: look.frame }; }; // a whole new face, same frame

  if (ds.avGroup) {
    av.group = ds.avGroup;
    av.layer = AVATAR_LAYERS.find((l) => l.group === av.group).id;
  } else if (ds.avLayer) {
    av.layer = ds.avLayer;
  } else if (ds.avPart !== undefined) {
    setPart(look, av.layer, ds.avPart || null);
  } else if (ds.avColour) {
    setColour(look, av.layer, ds.avColour);
  } else if (ds.avFrame) {
    look.frame = ds.avFrame;
  } else if (ds.avNudge) {
    const [dx, dy] = ds.avNudge.split(',').map(Number);
    nudge(look, av.layer, dx, dy);
  } else if (ds.avRandom !== undefined) {
    take(randomLook());
  } else if (ds.avSample !== undefined) {
    take(sampleLooks()[Number(ds.avSample)].look);
  } else {
    return false;
  }
  return true;
}

// The "any colour" box: called on every movement inside the browser's colour
// picker. Only repaints the canvases (redrawing the page would close the picker).
export function avatarColourDrag(e, d, av) {
  if (!e.target.matches('[data-av-any]')) return false;
  setColour(d.avatar, av.layer, e.target.value);
  return true;
}
