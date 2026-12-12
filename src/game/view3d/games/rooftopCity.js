/* The place of the rooftop chase in 3D: the houses whose flat roofs make the course, the street below them, the city
   of domes and minarets behind, and the sea beyond. Everything is built once from the course of rooftops.js.

   The course is measured in pixels: x along the run, and y the top of a roof on the screen (smaller is higher). Here a
   metre is ROOF_PIXELS_PER_METRE pixels, so the runner, 120 pixels tall to the rules, is a grown man of 1.7 m. The run
   goes along +x at z = 0; the street is at the depth where the rules say a runner has fallen into an alley. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { bake, mixColor, paintedMesh } from '../shapes.js';

export const ROOF_PIXELS_PER_METRE = 72;
const LOWEST_ROOF_Y = 560; // the lowest roof of the course (rooftops.js keeps every roof between 440 and 560)
const FALL_DEPTH = 260; // pixels below the lowest roof: as in rooftops.js
export const STREET_HEIGHT = -FALL_DEPTH / ROOF_PIXELS_PER_METRE;
const HOUSE_BACK = -5.6; // metres: the back and front walls of the houses of the course
const HOUSE_FRONT = 1.7;

const WALLS = ['#e2bf98', '#d9b08c', '#e6c8a4', '#d4a886', '#ddc0a0'];
const ROOF_TOP = '#cfae84';
const TRIM = '#c8902e';
const WINDOW = '#4a3424';
const AWNINGS = [
  ['#c84a3a', '#f2e6d0'],
  ['#2f6a6a', '#f2e6d0'],
  ['#d9a441', '#7a3a2a'],
];
const RUGS = ['#a83a2a', '#2f5a7a', '#c8963e', '#5a3a6a', '#2f6a5a'];
const DOMES = ['#3f8a8a', '#e3c060', '#f0e4cc', '#5aa0a0'];

// pixels of the course to metres
export const courseX = pixelX => pixelX / ROOF_PIXELS_PER_METRE;
export const courseHeight = pixelY => (LOWEST_ROOF_Y - pixelY) / ROOF_PIXELS_PER_METRE;

/* ---------- the houses of the course ---------- */

// all the houses under the roofs of the course, baked into one model
export function makeCourseHouses(roofs) {
  const random = rng(77);
  const parts = [];
  roofs.forEach((roof, i) => {
    parts.push(...houseParts(roof, i, random));
  });
  return paintedMesh(bake(parts));
}

function houseParts(roof, index, random) {
  const left = courseX(roof.x);
  const right = courseX(roof.x + roof.w);
  const top = courseHeight(roof.y);
  const width = right - left;
  const middle = (left + right) / 2;
  const wall = WALLS[index % WALLS.length];
  const tall = top - STREET_HEIGHT;
  const deep = HOUSE_FRONT - HOUSE_BACK;
  const depthMiddle = (HOUSE_FRONT + HOUSE_BACK) / 2;
  const box = (sizeX, sizeY, sizeZ) => new THREE.BoxGeometry(sizeX, sizeY, sizeZ);
  const parts = [
    // the walls, a little in from the roof's edge, so the roof shows as a slab
    {
      shape: box(width - 0.12, tall, deep - 0.12),
      color: wall,
      at: [middle, STREET_HEIGHT + tall / 2, depthMiddle],
    },
    // the roof: its top is exactly where the rules put the runner's feet
    { shape: box(width, 0.14, deep), color: ROOF_TOP, at: [middle, top - 0.07, depthMiddle] },
    // the gold band under the roof's front edge, as on the painted houses
    {
      shape: box(width + 0.04, 0.12, 0.06),
      color: TRIM,
      at: [middle, top - 0.18, HOUSE_FRONT + 0.01],
    },
    // a low parapet along the front, and a higher one along the back
    { shape: box(width, 0.18, 0.16), color: wall, at: [middle, top + 0.09, HOUSE_FRONT - 0.08] },
    { shape: box(width, 0.62, 0.2), color: wall, at: [middle, top + 0.31, HOUSE_BACK + 0.1] },
  ];
  parts.push(...frontWindows(left, right, top, random));
  if (random() < 0.6) parts.push(...awning(left + 0.8 + random() * (width - 2.4), top, random));
  if (width > 7 || index % 3 === 1) {
    parts.push(...stairHut(left + width * (0.3 + random() * 0.4), top, wall, random));
  }
  if (random() < 0.55) {
    parts.push(...rugsOnParapet(left + 0.6 + random() * (width - 2.4), top, random));
  }
  return parts;
}

// arched windows in rows along the front wall, a little proud of it
function frontWindows(left, right, top, random) {
  const parts = [];
  const rows = [top - 0.95, top - 2.45].filter(height => height > STREET_HEIGHT + 0.8);
  const spacing = 1.5;
  const count = Math.floor((right - left - 0.8) / spacing);
  const start = (left + right) / 2 - ((count - 1) * spacing) / 2;
  for (const height of rows) {
    for (let i = 0; i < count; i++) {
      if (random() < 0.2) continue;
      const x = start + i * spacing;
      parts.push({
        shape: new THREE.BoxGeometry(0.4, 0.6, 0.06),
        color: WINDOW,
        at: [x, height - 0.1, HOUSE_FRONT],
      });
      parts.push({
        shape: new THREE.CircleGeometry(0.2, 10, 0, Math.PI),
        color: WINDOW,
        at: [x, height + 0.2, HOUSE_FRONT + 0.031],
      });
    }
  }
  return parts;
}

// a striped awning over a window of the front wall
function awning(x, top, random) {
  const [stripe, between] = AWNINGS[Math.floor(random() * AWNINGS.length)];
  const parts = [];
  const stripes = 7;
  const width = 1.4;
  for (let i = 0; i < stripes; i++) {
    parts.push({
      shape: new THREE.BoxGeometry(width / stripes, 0.04, 0.75),
      color: i % 2 ? between : stripe,
      at: [x - width / 2 + (i + 0.5) * (width / stripes), top - 0.55, HOUSE_FRONT + 0.34],
      turn: [0.42, 0, 0],
    });
  }
  return parts;
}

// the little house over the stairs, at the back of a roof, sometimes with a dome of its own
function stairHut(x, top, wall, random) {
  const parts = [
    {
      shape: new THREE.BoxGeometry(1.5, 2.1, 1.6),
      color: mixColor(wall, '#c8a880', 0.25),
      at: [x, top + 1.05, HOUSE_BACK + 1.2],
    },
    {
      shape: new THREE.BoxGeometry(1.62, 0.1, 1.72),
      color: TRIM,
      at: [x, top + 2.12, HOUSE_BACK + 1.2],
    },
    {
      shape: new THREE.BoxGeometry(0.6, 1.3, 0.06),
      color: WINDOW,
      at: [x, top + 0.65, HOUSE_BACK + 2.01],
    },
    {
      shape: new THREE.CircleGeometry(0.3, 10, 0, Math.PI),
      color: WINDOW,
      at: [x, top + 1.3, HOUSE_BACK + 2.04],
    },
  ];
  if (random() < 0.5) {
    parts.push({
      shape: new THREE.SphereGeometry(0.72, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      color: DOMES[Math.floor(random() * DOMES.length)],
      at: [x, top + 2.15, HOUSE_BACK + 1.2],
    });
  }
  return parts;
}

// rugs and cloths hung over the back parapet to air
function rugsOnParapet(x, top, random) {
  const parts = [];
  const count = 1 + Math.floor(random() * 3);
  for (let i = 0; i < count; i++) {
    parts.push({
      shape: new THREE.BoxGeometry(0.9, 1.1, 0.03),
      color: RUGS[Math.floor(random() * RUGS.length)],
      at: [x + i * 1.05, top + 0.1, HOUSE_BACK + 0.22],
    });
  }
  return parts;
}

/* ---------- the street, the city behind, the sea ---------- */

// the street under the roofs and in front of them, from the start of the course to its end
export function makeStreet(from, to) {
  const length = to - from + 60;
  const ground = new THREE.PlaneGeometry(length, 40, 1, 1);
  ground.rotateX(-Math.PI / 2);
  const parts = [{ shape: ground, color: '#9a7a58', at: [(from + to) / 2, STREET_HEIGHT, 4] }];
  const model = paintedMesh(bake(parts));
  model.castShadow = false;
  return model;
}

/* The city behind the course: rows of houses, domes and minarets between the course and the sea, and a harbour wall.
   from and to are the x of the course's start and end, in metres. */
export function makeCityBeyond(from, to) {
  const random = rng(5);
  const parts = [];
  for (const row of [
    { depth: -14, height: [2.5, 6] },
    { depth: -24, height: [4, 9] },
    { depth: -36, height: [5, 11] },
  ]) {
    for (let x = from - 30; x < to + 10;) {
      const width = 5 + random() * 6;
      const tall = row.height[0] + random() * (row.height[1] - row.height[0]);
      parts.push(...farHouse(x + width / 2, row.depth + (random() - 0.5) * 3, width, tall, random));
      x += width + random() * 1.5;
    }
  }
  for (let x = from; x < to; x += 22 + random() * 18) {
    parts.push(...minaret(x, -30 - random() * 10, 16 + random() * 8));
  }
  const model = paintedMesh(bake(parts));
  model.castShadow = false;
  return model;
}

function farHouse(x, depth, width, tall, random) {
  const color = mixColor(WALLS[Math.floor(random() * WALLS.length)], '#d8c8b0', 0.35);
  const parts = [
    {
      shape: new THREE.BoxGeometry(width, tall, 5),
      color,
      at: [x, STREET_HEIGHT + tall / 2, depth],
    },
    {
      shape: new THREE.BoxGeometry(width + 0.1, 0.16, 5.1),
      color: TRIM,
      at: [x, STREET_HEIGHT + tall, depth],
    },
  ];
  if (random() < 0.35) {
    const radius = Math.min(width, 5) * 0.4;
    parts.push({
      shape: new THREE.SphereGeometry(radius, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      color: DOMES[Math.floor(random() * DOMES.length)],
      at: [x, STREET_HEIGHT + tall, depth],
      size: [1, 1.25, 1],
    });
  }
  return parts;
}

function minaret(x, depth, tall) {
  const base = STREET_HEIGHT;
  return [
    {
      shape: new THREE.CylinderGeometry(0.75, 0.95, tall, 10),
      color: '#f0e2c8',
      at: [x, base + tall / 2, depth],
    },
    {
      shape: new THREE.CylinderGeometry(1.25, 1.0, 0.5, 12),
      color: '#3f8a8a',
      at: [x, base + tall * 0.78, depth],
    },
    {
      shape: new THREE.CylinderGeometry(0.6, 0.7, tall * 0.18, 10),
      color: '#f0e2c8',
      at: [x, base + tall + tall * 0.09, depth],
    },
    {
      shape: new THREE.ConeGeometry(0.75, 2.2, 10),
      color: '#e3c060',
      at: [x, base + tall * 1.18 + 1.1, depth],
    },
  ];
}

/* The sea: behind the city, and ahead of the course's last roof, over the quay. Its colour deepens away from the
   shore. */
export function makeSea(from, to) {
  const geometry = new THREE.PlaneGeometry(1600, 1600, 24, 24);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < positions.count; i++) {
    const distance = Math.hypot(positions.getX(i) * 0.4, positions.getZ(i) + 800);
    color.set(mixColor('#5aa0b4', '#2f5f86', Math.min(1, distance / 700)));
    colors.set([color.r, color.g, color.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const model = paintedMesh(
    bake([{ shape: geometry, at: [(from + to) / 2, STREET_HEIGHT - 1.2, -800] }]),
  );
  model.castShadow = false;
  model.receiveShadow = false;
  return model;
}

// the quay past the last roof, where the thief means to drop down among the porters
export function makeQuay(end) {
  const parts = [
    {
      shape: new THREE.BoxGeometry(40, 1.2, 60),
      color: '#c8b08a',
      at: [end + 20, STREET_HEIGHT - 0.6, -10],
    },
  ];
  for (let i = 0; i < 6; i++) {
    parts.push({
      shape: new THREE.CylinderGeometry(0.25, 0.3, 0.7, 8),
      color: '#5a3e26',
      at: [end + 4 + i * 5, STREET_HEIGHT + 0.35, 6],
    });
  }
  const model = paintedMesh(bake(parts));
  return model;
}
