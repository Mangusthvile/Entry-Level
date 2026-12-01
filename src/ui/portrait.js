/*
  The player's portrait (Stage 9): a small pixel-art face built from layers.

  The parts and the way they stack come from lyime's "Pixel Portrait Creator"
  (lyime.itch.io). `npm run portraits` unpacks them into
  public/assets/portrait/parts.json; this file loads that and draws with it.
  If the file is missing (the script wasn't run), nothing breaks: the game
  shows a plain person icon in the frame instead.

  How a portrait is drawn (the same rules as the maker):
    - 16 layers, back to front: backdrop, back hair, body, nose, ... extras.
    - Each layer's part has up to four 64 x 64 pictures, drawn in this order:
        colour   tinted with the part's colour
        line     the outline
        skin     one picture per skin tone, tinted with the skin tint
        overlay  drawn as it is
      (For eyes, the line goes first.)
    - A part can be nudged by whole pixels (x, y).

  Use:
    await loadPortraits();                 // once, at start (main.js)
    avatarHtml(state.character.avatar)     // the portrait in its round frame
    drawLook(canvas.getContext('2d'), look)   // 64 x 64, for the picker
    The picker's helpers: layerOptions, setPart, setColour, setSkinTone, nudge,
    randomLook, sampleLooks.
*/

import { icon } from './icons.js';
import { AVATAR_LAYERS, AVATAR_PALETTES, FRAME_COLOURS, HAIR_LAYERS, STARTER_AVATAR } from '../data/avatars.js';

const SIZE = 64; // every part is 64 x 64 pixels
const BIG = 4; // portraits are handed out 4x bigger (256 px), so they stay sharp at any size

let parts = null; // parts.json, once loaded
let pics = {}; // picture name -> decoded image
let loading = null;
const whenReady = [];

// Load the parts. Returns true if portraits are available.
export function loadPortraits() {
  loading ??= (async () => {
    try {
      const res = await fetch('/assets/portrait/parts.json');
      const json = await res.json(); // throws if the file is missing
      const entries = await Promise.all(
        Object.entries(json.img).map(async ([name, src]) => {
          const im = new Image();
          im.src = src;
          await im.decode();
          return [name, im];
        }),
      );
      pics = Object.fromEntries(entries);
      parts = json;
      whenReady.forEach((fn) => fn());
      return true;
    } catch {
      return false; // no parts.json: the game shows the person icon
    }
  })();
  return loading;
}

export const portraitsReady = () => parts !== null;

// Call fn once portraits are loaded (right away if they already are).
export function onPortraitsReady(fn) {
  if (parts) fn();
  else whenReady.push(fn);
}

// ---------------------------------------------------------------- drawing

// A small hidden canvas for tinting one picture at a time.
let scratch = null;
function tinted(pic, colour) {
  scratch ??= Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const x = scratch.getContext('2d');
  x.globalCompositeOperation = 'copy'; // replace what was there
  x.drawImage(pic, 0, 0);
  x.globalCompositeOperation = 'multiply'; // tint: white becomes the colour, black stays black
  x.fillStyle = colour;
  x.fillRect(0, 0, SIZE, SIZE);
  x.globalCompositeOperation = 'destination-in'; // cut it back to the picture's shape
  x.drawImage(pic, 0, 0);
  return scratch;
}

const isTint = (c) => c && c.toLowerCase() !== '#ffffff';

// Draw a look on a 64 x 64 canvas.
export function drawLook(ctx, look) {
  ctx.clearRect(0, 0, SIZE, SIZE);
  if (!parts || !look) return;
  for (const slot of parts.slots) {
    const p = look.parts[slot.id];
    const o = p && parts.options[p.id];
    if (!o) continue;
    const layers = [
      [o.c, p.color],
      [o.l, null],
      [o.skin?.[look.skinTone], p.skin],
      [o.o, null],
    ];
    if (o.lineUnder) layers.unshift(layers.splice(1, 1)[0]);
    for (const [name, colour] of layers) {
      const pic = name && pics[name];
      if (pic) ctx.drawImage(isTint(colour) ? tinted(pic, colour) : pic, p.x ?? 0, p.y ?? 0);
    }
  }
}

// The look as a picture (a PNG "data:" address, 256 x 256). Remembered, so
// asking again for the same look is free.
const urls = new Map();
export function lookUrl(look) {
  const key = JSON.stringify([look.skinTone, look.parts]);
  if (!urls.has(key)) {
    if (urls.size > 300) urls.clear();
    const small = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
    drawLook(small.getContext('2d'), look);
    const big = Object.assign(document.createElement('canvas'), { width: SIZE * BIG, height: SIZE * BIG });
    const b = big.getContext('2d');
    b.imageSmoothingEnabled = false; // keep the pixels square
    b.drawImage(small, 0, 0, SIZE * BIG, SIZE * BIG);
    urls.set(key, big.toDataURL('image/png'));
  }
  return urls.get(key);
}

// The portrait in its round frame, as HTML (.avatar in src/styles/avatar.css).
// Its size is the CSS variable --h; extraClass can be a size class (.avatar--xl).
// Without parts.json (or without an avatar) it is a person icon in the frame.
export function avatarHtml(avatar, extraClass = '') {
  const frame = /^#[0-9a-f]{6}$/i.test(avatar?.frame ?? '') ? avatar.frame : STARTER_AVATAR.frame;
  const inside = avatar && parts
    ? `<img src="${lookUrl(avatar)}" alt="" draggable="false" />`
    : `<span class="avatar__none">${icon('user')}</span>`;
  return `<span class="avatar ${extraClass}" style="--frame:${frame}">${inside}</span>`;
}

// ---------------------------------------------------------------- the picker's helpers

const copy = (look) => JSON.parse(JSON.stringify(look));
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const starterLook = () => copy(STARTER_AVATAR);

// The parts that fit a layer: [{ id, name }]. Empty list until portraits load.
export function layerOptions(layerId) {
  const slot = parts?.slots.find((s) => s.id === layerId);
  return slot ? slot.options.map((id) => ({ id, name: parts.options[id].name })) : [];
}

// May this layer be left empty?
export const canBeEmpty = (layerId) => Boolean(parts?.slots.find((s) => s.id === layerId)?.canBeEmpty);

// Can this layer's current part be coloured? (Skin always can: that is the skin tint.)
export function canColour(look, layerId) {
  if (layerId === 'body') return true;
  const p = look.parts[layerId];
  return Boolean(p && parts?.options[p.id]?.c);
}

// The layer's colour right now ('#ffffff' = as drawn).
export function colourOf(look, layerId) {
  return (layerId === 'body' ? look.parts.body?.color : look.parts[layerId]?.color) ?? '#ffffff';
}

// Put a part on a layer (id null = leave the layer empty). Like the maker:
// the nudge resets, the colour stays, and a part with a colour of its own
// starts in it.
export function setPart(look, layerId, id) {
  if (!id) {
    delete look.parts[layerId];
    return look;
  }
  const before = look.parts[layerId];
  const part = { id };
  let colour = before?.color;
  if (!colour && HAIR_LAYERS.includes(layerId)) colour = HAIR_LAYERS.map((h) => look.parts[h]?.color).find(Boolean);
  if (!colour) colour = parts?.options[id]?.color;
  if (colour) part.color = colour;
  if (before?.skin) part.skin = before.skin;
  else if (isTint(look.parts.body?.color)) part.skin = look.parts.body.color;
  look.parts[layerId] = part;
  if (layerId === 'body') look.skinTone = parts?.options[id]?.name ?? look.skinTone; // the bodies are the four skin tones
  return look;
}

// Colour a layer. On Skin this is the skin tint, which also tints every
// layer's skin picture (eyelids, ears, nose...), as in the maker.
export function setColour(look, layerId, colour) {
  if (layerId === 'body') {
    for (const p of Object.values(look.parts)) {
      if (isTint(colour)) p.skin = colour;
      else delete p.skin;
    }
    if (look.parts.body) {
      if (isTint(colour)) look.parts.body.color = colour;
      else delete look.parts.body.color;
    }
  } else if (look.parts[layerId]) {
    look.parts[layerId].color = colour;
  }
  return look;
}

// Move a layer's part by whole pixels (the maker's WASD keys).
export function nudge(look, layerId, dx, dy) {
  const p = look.parts[layerId];
  if (!p) return look;
  const clamp = (v) => Math.max(-12, Math.min(12, v));
  p.x = clamp((p.x ?? 0) + dx);
  p.y = clamp((p.y ?? 0) + dy);
  return look;
}

// The author's saved portraits, as starting points: [{ name, look }].
export function sampleLooks() {
  return (parts?.samples ?? []).map((s) => ({ name: s.name, look: { ...copy(s.look), frame: STARTER_AVATAR.frame } }));
}

// A random portrait: a part for every layer (extras are usually empty), one
// hair colour, random colours from the game's palettes.
export function randomLook(frame = pick(FRAME_COLOURS)) {
  if (!parts) return starterLook();
  const look = { skinTone: '1', frame, parts: {} };
  const hair = pick(AVATAR_PALETTES.hair);
  const emptyChance = { access1: 0.6, access2: 0.85, misc: 0.75, makeup: 0.7, backhair: 0.5, outer: 0.4, bangs: 0.15, basehair: 0.05, nose: 0, inner: 0.05 };
  for (const layer of AVATAR_LAYERS) {
    const options = layerOptions(layer.id);
    if (!options.length) continue;
    if (canBeEmpty(layer.id) && Math.random() < (emptyChance[layer.id] ?? 0)) continue;
    const id = pick(options).id;
    const part = { id };
    if (parts.options[id].c && layer.palette && layer.id !== 'body') {
      part.color = HAIR_LAYERS.includes(layer.id) ? hair : pick(AVATAR_PALETTES[layer.palette].filter(isTint));
    }
    look.parts[layer.id] = part;
    if (layer.id === 'body') look.skinTone = parts.options[id].name;
  }
  return look;
}
