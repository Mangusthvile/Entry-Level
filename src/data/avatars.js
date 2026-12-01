/*
  The avatar picker's words and colours (Stage 9, PLAN.md section 5).

  The portrait PARTS are not here: they come from lyime's Pixel Portrait
  Creator and are unpacked by `npm run portraits` into
  public/assets/portrait/parts.json (not in git). This file only says how the
  game names and groups the portrait's layers, which colours it offers, and
  what the portrait looks like before you change anything.

  An avatar ("look") is:
    {
      skinTone: '1',                 // '1' to '4'
      frame: '#8b96a3',              // the round frame's colour
      parts: {                       // one entry per layer that isn't empty
        basehair: { id: 'BaseHair/Slick', color: '#6b4a3a', x: 0, y: 1 },
        ...
      },
    }
  id is the part ("<pack folder>/<name>"), color tints the part, x and y nudge
  it by whole pixels.
*/

// The portrait's 16 layers, in the order the picker lists them.
//   id       the layer's name in parts.json
//   label    what the picker calls it
//   group    which tab it is under
//   palette  which colours below it offers (none = it can't be coloured)
export const AVATAR_LAYERS = [
  { id: 'body', label: 'Skin', group: 'face', palette: 'skin' },
  { id: 'eyes', label: 'Eyes', group: 'face', palette: 'eyes' },
  { id: 'eyebrows', label: 'Eyebrows', group: 'face' },
  { id: 'nose', label: 'Nose', group: 'face' },
  { id: 'mouth', label: 'Mouth', group: 'face', palette: 'lips' },
  { id: 'ears', label: 'Ears', group: 'face' },
  { id: 'basehair', label: 'Hair', group: 'hair', palette: 'hair' },
  { id: 'bangs', label: 'Fringe', group: 'hair', palette: 'hair' },
  { id: 'backhair', label: 'Back hair', group: 'hair', palette: 'hair' },
  { id: 'inner', label: 'Shirt', group: 'clothes', palette: 'clothes' },
  { id: 'outer', label: 'Jacket', group: 'clothes', palette: 'clothes' },
  { id: 'access1', label: 'Extra 1', group: 'extras', palette: 'clothes' },
  { id: 'access2', label: 'Extra 2', group: 'extras', palette: 'clothes' },
  { id: 'misc', label: 'Marks', group: 'extras' },
  { id: 'makeup', label: 'Blush', group: 'extras', palette: 'lips' },
  { id: 'bg', label: 'Backdrop', group: 'backdrop', palette: 'backdrop' },
];

export const AVATAR_GROUPS = [
  { id: 'face', label: 'Face' },
  { id: 'hair', label: 'Hair' },
  { id: 'clothes', label: 'Clothes' },
  { id: 'extras', label: 'Extras' },
  { id: 'backdrop', label: 'Backdrop' },
];

// Layers that share a colour until you change one: a new hair part starts in
// the colour of the hair you already have.
export const HAIR_LAYERS = ['basehair', 'bangs', 'backhair'];

// Colours the picker offers. '#ffffff' means "as drawn" (no tint).
export const AVATAR_PALETTES = {
  // A tint on top of the four skin tones, for the shades in between.
  skin: ['#ffffff', '#fff1e0', '#f3d9c4', '#e2c1a4', '#cfa98c', '#b98f74'],
  hair: ['#2b2330', '#4a3328', '#6b4a3a', '#8c5a3c', '#b5763f', '#d9a34f', '#e8cf8a', '#f0ead8', '#9aa0a8', '#c0483c', '#e87aa4', '#8a63d2', '#4f8fe0', '#3fb0a0', '#5c9a4a'],
  eyes: ['#4a3328', '#7a5230', '#b5763f', '#5c9a4a', '#3fb0a0', '#4f8fe0', '#6b7a99', '#8a63d2', '#c0483c', '#ffd48c'],
  lips: ['#ffffff', '#f0a0a0', '#e06a78', '#c0483c', '#a03050', '#d98a5a', '#8a63d2'],
  clothes: ['#f0ead8', '#9aa0a8', '#4a4f5c', '#2b2330', '#c0483c', '#e08a4a', '#e3b341', '#5c9a4a', '#3fb0a0', '#58a6ff', '#3d5a9a', '#8a63d2', '#e87aa4', '#7d5d5d', '#e0c2ae'],
  backdrop: ['#1f2630', '#3d4654', '#cec3bd', '#abc4b2', '#9db8d9', '#58a6ff', '#b48eff', '#f2b8c6', '#ffcf8c', '#e3b341', '#ff8f6b', '#e6edf3'],
};

// The round frame's colours. Coral and green are left out on purpose:
// coral is the boss's colour and green is Energy.
export const FRAME_COLOURS = ['#8b96a3', '#e6edf3', '#58a6ff', '#39d0c8', '#b48eff', '#ff7eb6', '#e3b341', '#3d4654'];

// The portrait everyone starts with (the picker's first page of choices).
// The parts are the maker's own starting character; the colours are ours.
export const STARTER_AVATAR = {
  skinTone: '1',
  frame: '#8b96a3',
  parts: {
    bg: { id: 'Bg/Solid', color: '#9db8d9' },
    body: { id: 'Body/1' },
    nose: { id: 'Nose/Atriangle' },
    eyes: { id: 'Eyes/Mid', color: '#7a5230' },
    basehair: { id: 'BaseHair/Slick', color: '#6b4a3a' },
    ears: { id: 'Ears/Human' },
    bangs: { id: 'Bangs/Fringe', color: '#6b4a3a' },
    mouth: { id: 'Mouth/Smile' },
    inner: { id: 'Inner/Crew', color: '#f0ead8' },
    outer: { id: 'Outer/Jacket', color: '#3d5a9a' },
    eyebrows: { id: 'Eyebrows/Raised' },
  },
};
