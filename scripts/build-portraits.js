/*
  npm run portraits
  Unpacks the portrait parts from lyime's Pixel Portrait Creator (in assets-src/,
  not in git) into ONE file the game reads: public/assets/portrait/parts.json.

  Why a script instead of committing the art: the free licence allows the
  portraits in non-commercial projects with credit, but forbids sharing the
  software or its assets, and this repository is public. So parts.json is in
  .gitignore, and every computer runs this once (like `npm run sfx`). Without
  it the game shows a plain person icon instead of a portrait.

  What it needs:  assets-src/PixelPortraitCreator/PixelPortraitCreator.pck
  (the .pck is inside PixelPortraitCreator.zip, next to the .exe. The .exe is
  not needed and is never run.)

  What is in parts.json:
    options   every part: its name and its pictures (colour layer, line layer,
              overlay, and a skin layer per skin tone)
    slots     which parts fit which layer of the portrait, and whether a layer
              may be empty
    samples   the 16 portraits the author saved, as starting points
    img       the pictures themselves (64 x 64, kept exactly as the author
              made them), packed into the file as text

  The .pck is a Godot game engine "pack". This script only READS it: it finds
  the files inside, un-squashes them, and copies out names and pictures.
  The game's own drawing code is in src/ui/portrait.js.
*/

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { zstdDecompressSync } from 'node:zlib';

const PCK = 'assets-src/PixelPortraitCreator/PixelPortraitCreator.pck';
const OUT_DIR = 'public/assets/portrait';
const OUT = `${OUT_DIR}/parts.json`;

if (!existsSync(PCK)) {
  console.error(`Can't find the portrait pack. Put the .pck from PixelPortraitCreator.zip here:
  ${PCK}
The game still works without it (it shows a person icon instead of a portrait).`);
  process.exit(1);
}
if (typeof zstdDecompressSync !== 'function') {
  console.error('This script needs Node 22.15 or newer (for zstd). Run `node -v` to check.');
  process.exit(1);
}

// The portrait's layers, from back to front, and the pack folder each one
// picks its parts from. (Order read from the maker's CharacterBuilder scene.)
// canBeEmpty: the maker offers a "clear" choice for these.
const SLOTS = [
  { id: 'bg', folder: 'Bg', canBeEmpty: false },
  { id: 'backhair', folder: 'BackHair', canBeEmpty: true },
  { id: 'body', folder: 'Body', canBeEmpty: false },
  { id: 'nose', folder: 'Nose', canBeEmpty: true },
  { id: 'makeup', folder: 'Makeup', canBeEmpty: true },
  { id: 'eyes', folder: 'Eyes', canBeEmpty: false },
  { id: 'basehair', folder: 'BaseHair', canBeEmpty: true },
  { id: 'ears', folder: 'Ears', canBeEmpty: false },
  { id: 'bangs', folder: 'Bangs', canBeEmpty: true },
  { id: 'mouth', folder: 'Mouth', canBeEmpty: false },
  { id: 'misc', folder: 'Misc', canBeEmpty: true },
  { id: 'inner', folder: 'Inner', canBeEmpty: true },
  { id: 'outer', folder: 'Outer', canBeEmpty: true },
  { id: 'eyebrows', folder: 'Eyebrows', canBeEmpty: false },
  { id: 'access1', folder: 'Access', canBeEmpty: true },
  { id: 'access2', folder: 'Access', canBeEmpty: true },
];

// ---------------------------------------------------------------- 1. the pack's list of files

const pck = readFileSync(PCK);
if (pck.subarray(0, 4).toString() !== 'GDPC') throw new Error('Not a Godot pack file.');
const fileBase = Number(pck.readBigUInt64LE(0x18));
const files = new Map(); // 'Resource/Eyes/Big.tres.remap' -> its bytes
{
  let p = Number(pck.readBigUInt64LE(0x20)); // where the list starts
  const count = pck.readUInt32LE(p);
  p += 4;
  for (let i = 0; i < count; i++) {
    const len = pck.readUInt32LE(p);
    const name = pck.subarray(p + 4, p + 4 + len).toString('utf8').replace(/\0+$/, '');
    p += 4 + len;
    const at = Number(pck.readBigUInt64LE(p)) + fileBase;
    const size = Number(pck.readBigUInt64LE(p + 8));
    p += 8 + 8 + 16 + 4; // offset, size, checksum, flags
    files.set(name, pck.subarray(at, at + size));
  }
}

// Godot stores "X" as a small note ("X.import" or "X.remap") that points to the real file.
function follow(path, note) {
  const text = files.get(`${path}.${note}`)?.toString('utf8');
  const real = text?.match(/path="res:\/\/([^"]+)"/)?.[1];
  return real ? files.get(real) : null;
}

// ---------------------------------------------------------------- 2. pictures

const img = {}; // short name -> 'data:image/webp;base64,...'
// 'res://Assets/Sprites/eyes/big/bigC.png' -> 'eyes/big/bigC' (and remember the picture)
function picture(ref) {
  if (!ref?.ext) return undefined;
  const path = ref.ext.replace('res://', '');
  const key = path.replace(/^Assets\/(Sprites\/)?/, '').replace(/\.png$/, '');
  if (!img[key]) {
    const packed = follow(path, 'import');
    const start = packed ? packed.indexOf('RIFF') : -1; // the WebP picture sits inside Godot's wrapper
    if (start < 0) throw new Error(`No picture for ${path}`);
    img[key] = `data:image/webp;base64,${packed.subarray(start).toString('base64')}`;
  }
  return key;
}

// ---------------------------------------------------------------- 3. Godot "resource" files (parts and saves)

// Some are squashed in blocks ("RSCC"); un-squash them first.
function unsquash(b) {
  if (b.subarray(0, 4).toString() !== 'RSCC') return b;
  const blockSize = b.readUInt32LE(8);
  const blocks = Math.ceil(b.readUInt32LE(12) / blockSize);
  let p = 16 + 4 * blocks;
  const parts = [];
  for (let i = 0; i < blocks; i++) {
    const size = b.readUInt32LE(16 + 4 * i);
    parts.push(zstdDecompressSync(b.subarray(p, p + size)));
    p += size;
  }
  return Buffer.concat(parts);
}

// Read one resource file into plain objects: a list of { props } (the last one is the main one).
function readResource(path) {
  const packed = follow(path, 'remap');
  if (!packed) throw new Error(`Not in the pack: ${path}`);
  const b = unsquash(packed);
  if (b.subarray(0, 4).toString() !== 'RSRC') throw new Error(`Not a resource: ${path}`);
  let p = 20; // skip the header's first numbers
  const u32 = () => { const v = b.readUInt32LE(p); p += 4; return v; };
  const i32 = () => { const v = b.readInt32LE(p); p += 4; return v; };
  const f32 = () => { const v = b.readFloatLE(p); p += 4; return v; };
  const u64 = () => { const v = Number(b.readBigUInt64LE(p)); p += 8; return v; };
  const str = () => { const n = u32(); const s = b.subarray(p, p + n).toString('utf8').replace(/\0+$/, ''); p += n; return s; };

  u32(); // format version
  str(); // type
  u64();
  const flags = u32();
  u64();
  if (flags & 8) str();
  p += 4 * 11;
  const names = Array.from({ length: u32() }, str);
  const outside = Array.from({ length: u32() }, () => { str(); const ext = str(); if (flags & 2) u64(); return { ext }; });
  const inside = Array.from({ length: u32() }, () => { str(); return u64(); });

  function value() {
    const kind = u32();
    switch (kind) {
      case 1: return null;
      case 2: return u32() !== 0;
      case 3: return i32();
      case 4: return f32();
      case 5: case 44: return str();
      case 10: return { x: f32(), y: f32() }; // a position
      case 20: return { rgba: [f32(), f32(), f32(), f32()] }; // a colour
      case 24: { // a link to another file, or to another object in this file
        const how = u32();
        if (how === 0) return null;
        if (how === 1) { str(); return { ext: str() }; }
        if (how === 2) return { inside: u32() };
        return outside[u32()];
      }
      case 26: { const n = u32() & 0x7fffffff; const d = {}; for (let i = 0; i < n; i++) { const k = value(); d[k] = value(); } return d; }
      case 30: return Array.from({ length: u32() & 0x7fffffff }, value);
      default: throw new Error(`Unknown value kind ${kind} in ${path}`);
    }
  }

  return inside.map((at) => {
    p = at;
    str();
    const props = {};
    const count = u32();
    for (let i = 0; i < count; i++) { const name = names[u32()]; props[name] = value(); }
    return props;
  });
}

const hex = (c) => `#${c.rgba.slice(0, 3).map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('')}`;
const isWhite = (c) => !c || hex(c) === '#ffffff';

// ---------------------------------------------------------------- 4. every part

const options = {}; // 'Eyes/Big' -> { name, c, l, o, skin, color }
const slots = SLOTS.map((s) => ({ ...s, options: [] }));
const EYES = 3; // the maker's own number for the eyes layer

for (const name of [...files.keys()].sort()) {
  const m = name.match(/^Resource\/([^/]+)\/(.+)\.tres\.remap$/);
  if (!m || !SLOTS.some((s) => s.folder === m[1])) continue;
  const id = `${m[1]}/${m[2]}`;
  const pr = readResource(`Resource/${id}.tres`).at(-1);
  const skin = pr.colorMap && Object.keys(pr.colorMap).length
    ? Object.fromEntries(Object.entries(pr.colorMap).map(([tone, ref]) => [tone, picture(ref)]))
    : undefined;
  options[id] = {
    name: pr.name,
    c: picture(pr.textureC), // the part you can colour
    l: picture(pr.textureL), // its outline
    o: picture(pr.textureO), // drawn on top, never coloured
    skin, // one picture per skin tone
    color: isWhite(pr.defaultColor) ? undefined : hex(pr.defaultColor), // the colour it starts with
    lineUnder: pr.optionType === EYES ? true : undefined, // eyes: the outline goes under the colour
  };
  for (const s of slots) if (s.folder === m[1]) s.options.push(id);
}
// Skin tones are named 1 to 4: keep them in that order.
for (const s of slots) s.options.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

// ---------------------------------------------------------------- 5. the author's 16 saved portraits

const samples = [];
for (const name of [...files.keys()].sort()) {
  const m = name.match(/^SaveFiles\/([^/]+)\/(.+)\.tres\.remap$/);
  if (!m) continue;
  const all = readResource(`SaveFiles/${m[1]}/${m[2]}.tres`);
  const main = all.at(-1);
  const look = { skinTone: all[main.body.inside].skinType || '1', parts: {} };
  for (const s of SLOTS) {
    const saved = main[s.id] ? all[main[s.id].inside] : null;
    const id = saved?.option?.ext?.match(/^res:\/\/Resource\/(.+)\.tres$/)?.[1];
    if (!id || !options[id]) continue; // empty layer
    const part = { id };
    if (!isWhite(saved.color)) part.color = hex(saved.color);
    if (!isWhite(saved.skinColor)) part.skin = hex(saved.skinColor);
    if (saved.position?.x) part.x = Math.round(saved.position.x);
    if (saved.position?.y) part.y = Math.round(saved.position.y);
    look.parts[s.id] = part;
  }
  samples.push({ name: m[2], look });
}

// ---------------------------------------------------------------- 6. write it

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT, JSON.stringify({ slots, options, samples, img }));

const kb = Math.round(readFileSync(OUT).length / 1024);
console.log(`Wrote ${OUT} (${kb} KB): ${Object.keys(options).length} parts, ${Object.keys(img).length} pictures, ${samples.length} sample portraits.`);
for (const s of slots) console.log(`  ${s.id.padEnd(9)} ${String(s.options.length).padStart(2)} parts`);
console.log('Reload the game to see portraits.');
