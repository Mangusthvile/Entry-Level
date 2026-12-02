/*
  The city as a 3D model (Version 1.5; started from the 3D campus tried in
  Version 1.3, which is in git history before Version 1.5). Drawn with CSS 3D transforms: no images
  and no library. Drag to turn it any way you like, all the way round and
  underneath; scroll (or + and -) to zoom.

  How it works, in plain words:
    - The "world" is an element turned by three numbers: yaw (round and round),
      pitch (tipping forwards and back) and zoom. They live in CSS variables, so
      turning only changes three numbers, never the HTML.
    - The plane is a street grid: blocks (pavement) with roads between them.
    - Each building is a box of five faces (a roof and four walls) standing on
      a block. The 12 places and the boss's tower are coloured; the rest of the
      city is plain buildings of different heights around them.
    - Each name plate is turned back by the same angles the other way, so it
      always faces you ("billboard"), and keeps its size when you zoom.
    - The camera is remembered between redraws, so the view doesn't jump back.

  Three looks to compare (the user picks one in review):
    1 day     grey roads in daylight; a name plate and a pin over each place
    2 night   dark streets, lit windows; a neon sign over each place
    3 model   an architect's white model; numbered markers and a key down the side

  Use:
    root.innerHTML = cityHtml({ look: 1, places, hq });
    bindCity(root);   // after drawing: drag, zoom and the buttons
  Every place (its building and its label) carries data-place="<id>"; the boss's
  tower carries data-place="hq". A drag never counts as a click.
*/

import { icon } from './icons.js';
import { escapeHtml } from './format.js';

const h = escapeHtml;

// The camera, kept between redraws.
const cam = { yaw: -18, pitch: 56, zoom: 0.62 };
const START = { ...cam };

// The street grid: 6 blocks across, 4 down, roads between them.
const GRID = { cols: 6, rows: 4, block: 180, road: 44 };
const PLANE = { w: GRID.cols * GRID.block + (GRID.cols + 1) * GRID.road, h: GRID.rows * GRID.block + (GRID.rows + 1) * GRID.road };
const blockCentre = (i, j) => ({
  x: -PLANE.w / 2 + GRID.road + GRID.block / 2 + i * (GRID.block + GRID.road),
  y: -PLANE.h / 2 + GRID.road + GRID.block / 2 + j * (GRID.block + GRID.road),
});

// Which block each place stands on, and its building (w x d, h tall).
// Taller than wide, like a city block.
export const SITES = {
  library: { block: [0, 0], w: 104, d: 92, h: 150 },
  coworking: { block: [2, 0], w: 84, d: 84, h: 250 },
  careerCenter: { block: [3, 0], w: 80, d: 80, h: 200 },
  hq: { block: [5, 0], w: 96, d: 96, h: 360 },
  studio: { block: [0, 1], w: 92, d: 86, h: 120 },
  cafe: { block: [2, 1], w: 78, d: 78, h: 115 },
  electronics: { block: [4, 1], w: 92, d: 80, h: 130 },
  community: { block: [0, 2], w: 110, d: 90, h: 110 },
  restaurant: { block: [1, 2], w: 80, d: 76, h: 100 },
  gym: { block: [4, 2], w: 104, d: 90, h: 125 },
  agency: { block: [5, 2], w: 76, d: 76, h: 190 },
  apartment: { block: [1, 3], w: 82, d: 82, h: 230 },
  store: { block: [2, 3], w: 86, d: 74, h: 80 },
};
const PARKS = [[1, 0], [2, 2]]; // [2, 2] keeps the low Café in view from the start

// Small seeded random numbers, so the city looks the same every time.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The plain buildings: two or three on every block, around the place if there is one.
function fillers() {
  const r = seeded(15);
  const taken = new Set(Object.values(SITES).map((s) => s.block.join(',')));
  const parks = new Set(PARKS.map((p) => p.join(',')));
  const out = [];
  for (let j = 0; j < GRID.rows; j++) {
    for (let i = 0; i < GRID.cols; i++) {
      const key = `${i},${j}`;
      if (parks.has(key)) continue;
      const c = blockCentre(i, j);
      const half = GRID.block / 2;
      // With a place in the middle: small ones in two corners. Without: three or four.
      const corners = taken.has(key)
        ? [[-1, -1], [1, 1]]
        : [[-1, -1], [1, -1], [-1, 1], [1, 1]].filter(() => r() < 0.85);
      for (const [sx, sy] of corners) {
        const w = taken.has(key) ? 34 + r() * 10 : 56 + r() * 26;
        const d = taken.has(key) ? 34 + r() * 10 : 56 + r() * 26;
        const hgt = taken.has(key) ? 50 + r() * 70 : 70 + r() * 230;
        out.push({ x: c.x + sx * (half - w / 2 - 8), y: c.y + sy * (half - d / 2 - 8), w, d, h: Math.round(hgt), shade: r() });
      }
    }
  }
  return out;
}
const FILLERS = fillers();
const TREES = (() => {
  const r = seeded(4);
  return PARKS.flatMap(([i, j]) => {
    const c = blockCentre(i, j);
    return Array.from({ length: 7 }, () => ({ x: c.x + (r() - 0.5) * 140, y: c.y + (r() - 0.5) * 140 }));
  });
})();

// Where a place's building stands.
export function siteOf(id) {
  const s = SITES[id];
  const c = blockCentre(...s.block);
  return { ...s, x: c.x, y: c.y };
}

const box = (b, { colour, cls = '', place = '', shade = 0 }) => `
  <span class="cy-box ${cls}" ${place ? `data-place="${place}"` : ''} style="--w:${b.w}px; --d:${b.d}px; --h:${b.h}px; --c:${colour}; --shade:${shade.toFixed(2)}; left:${b.x - b.w / 2}px; top:${b.y - b.d / 2}px">
    <i class="cy-f cy-top"></i><i class="cy-f cy-n"></i><i class="cy-f cy-s"></i><i class="cy-f cy-w"></i><i class="cy-f cy-e"></i>
  </span>`;

/*
  The label over a place, by look:
    1  a name plate (name, what it builds) and a pin
    2  a neon sign: the icon and the name, glowing in the place's colour
    3  a numbered marker (the key down the side names it)
*/
function label(look, p, n, b) {
  const pos = `--x:${b.x}px; --y:${b.y}px; --z:${b.h + 8}px; --c:${p.colour}`;
  const cls = `cy-label cy-label--${look} ${p.on ? 'is-on' : ''} ${p.kind === 'hq' ? 'is-hq' : ''}`;
  const aria = `aria-label="${h(p.name)}${p.sub ? `: ${h(p.sub)}` : ''}"`;
  if (look === 2) {
    return `<button class="${cls}" data-place="${p.id}" style="${pos}" ${aria}>
      <span class="cy-neon">${icon(p.icon)}<b>${h(p.name)}</b></span></button>`;
  }
  if (look === 3) {
    return `<button class="${cls}" data-place="${p.id}" style="${pos}" ${aria}>
      <span class="cy-num">${p.kind === 'hq' ? icon('swords') : n}</span></button>`;
  }
  return `<button class="${cls}" data-place="${p.id}" style="${pos}" ${aria}>
    <span class="cy-plate"><b>${h(p.name)}</b>${p.sub ? `<small>${h(p.sub)}</small>` : ''}</span>
    <span class="cy-pin">${icon(p.icon)}</span></button>`;
}

/*
  look      1 | 2 | 3 (above)
  places    [{ id, name, sub, colour, icon, on, kind }]: the 12 places and the
            boss's tower (kind 'hq'), in the order of the key (look 3)
*/
export function cityHtml({ look = 1, places }) {
  const plain = look === 1 ? ['#c9c3b6', '#b8b2a6', '#d8d2c4', '#a9a49a'] : look === 2 ? ['#1b2230', '#202838', '#161c28', '#262f40'] : ['#f4f2ec', '#e9e6de', '#fbfaf6', '#dedbd2'];
  const roads = [];
  for (let i = 0; i <= GRID.cols; i++) roads.push(`<i class="cy-road cy-road--v" style="left:${-PLANE.w / 2 + i * (GRID.block + GRID.road)}px; top:${-PLANE.h / 2}px; width:${GRID.road}px; height:${PLANE.h}px"></i>`);
  for (let j = 0; j <= GRID.rows; j++) roads.push(`<i class="cy-road cy-road--h" style="left:${-PLANE.w / 2}px; top:${-PLANE.h / 2 + j * (GRID.block + GRID.road)}px; width:${PLANE.w}px; height:${GRID.road}px"></i>`);
  const parks = PARKS.map(([i, j]) => {
    const c = blockCentre(i, j);
    return `<i class="cy-park" style="left:${c.x - GRID.block / 2}px; top:${c.y - GRID.block / 2}px; width:${GRID.block}px; height:${GRID.block}px"></i>`;
  }).join('');
  const key = look === 3 ? `
    <ol class="cy-key">${places.map((p, i) => `
      <li><button data-place="${p.id}" class="${p.on ? 'is-on' : ''}" style="--c:${p.colour}"><span>${p.kind === 'hq' ? icon('swords') : i + 1}</span><b>${h(p.name)}</b><small>${h(p.sub ?? '')}</small></button></li>`).join('')}
    </ol>` : '';

  return `
    <div class="cy cy--${look}" data-cy style="--yaw:${cam.yaw}deg; --pitch:${cam.pitch}deg; --zoom:${cam.zoom}">
      <div class="cy-world">
        <div class="cy-plane" style="width:${PLANE.w}px; height:${PLANE.h}px; left:${-PLANE.w / 2}px; top:${-PLANE.h / 2}px"></div>
        ${roads.join('')}
        ${parks}
        ${TREES.map((t) => box({ ...t, w: 18, d: 18, h: 26 }, { colour: look === 3 ? '#cfd8c9' : look === 2 ? '#1f4a33' : '#4f8a52', cls: 'cy-tree' })).join('')}
        ${FILLERS.map((b) => box(b, { colour: plain[Math.floor(b.shade * plain.length)], cls: 'cy-plain', shade: b.shade })).join('')}
        ${places.map((p) => box(siteOf(p.id), { colour: p.colour, cls: `cy-place ${p.on ? 'is-on' : ''} ${p.kind === 'hq' ? 'is-hq' : ''}`, place: p.id })).join('')}
        ${places.map((p, i) => label(look, p, i + 1, siteOf(p.id))).join('')}
      </div>
      ${key}
      <div class="cy-tools">
        <button data-cy-zoom="1.2" data-tip-pos="below" data-tip="Zoom in (or scroll)">+</button>
        <button data-cy-zoom="0.83" data-tip-pos="below" data-tip="Zoom out (or scroll)">−</button>
        <button data-cy-reset data-tip-pos="below" data-tip="Back to the first view">${icon('restart')}</button>
      </div>
      <p class="cy-hint">Drag to turn · scroll to zoom · click a building</p>
    </div>`;
}

// Put the camera into the CSS variables.
function apply(el) {
  el.style.setProperty('--yaw', `${cam.yaw}deg`);
  el.style.setProperty('--pitch', `${cam.pitch}deg`);
  el.style.setProperty('--zoom', cam.zoom);
}

const clampZoom = (z) => Math.min(2.4, Math.max(0.3, z));

// Drag, zoom and the buttons. Call after every redraw.
export function bindCity(root) {
  const el = root.querySelector('[data-cy]');
  if (!el) return;
  let drag = null;
  let draggedAt = 0;
  // A drag is not a click: swallow the click that comes right after one.
  el.addEventListener('click', (c) => {
    if (performance.now() - draggedAt < 250) { c.stopPropagation(); c.preventDefault(); }
  }, true);

  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.cy-tools, .cy-key')) return;
    drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch, moved: false, id: e.pointerId };
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      try { el.setPointerCapture(e.pointerId); } catch { /* a pointer the browser doesn't know (a test) */ }
      el.classList.add('is-dragging');
    }
    // Left and right turns it round; up and down tips it, all the way over.
    cam.yaw = drag.yaw - dx * 0.4;
    cam.pitch = drag.pitch - dy * 0.4;
    apply(el);
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    el.classList.remove('is-dragging');
    if (drag.moved) draggedAt = performance.now();
    drag = null;
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.zoom = clampZoom(cam.zoom * Math.exp(-e.deltaY * 0.0012));
    apply(el);
  }, { passive: false });

  el.querySelector('.cy-tools').addEventListener('click', (e) => {
    e.stopPropagation();
    const z = e.target.closest('[data-cy-zoom]');
    if (z) cam.zoom = clampZoom(cam.zoom * Number(z.dataset.cyZoom));
    if (e.target.closest('[data-cy-reset]')) Object.assign(cam, START);
    apply(el);
  });

  // Look 3: pointing at a line of the key lights up its building.
  el.querySelector('.cy-key')?.addEventListener('pointerover', (e) => {
    const id = e.target.closest('[data-place]')?.dataset.place;
    el.querySelectorAll('.cy-place.is-hover').forEach((b) => b.classList.remove('is-hover'));
    if (id) el.querySelector(`.cy-place[data-place="${id}"]`)?.classList.add('is-hover');
  });
}
