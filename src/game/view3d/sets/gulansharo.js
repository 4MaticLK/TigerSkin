/* Gulansharo, the city of merchants by the sea: its bazaar by day and at dusk, the tilt yard with its crowd, and the
   flat roofs over which Avtandil chases the thief. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { bake, mixColor, paintedMesh } from '../shapes.js';
import { domeParts, houseParts, minaretParts } from './buildings.js';
import { makeCrowd } from './crowds.js';
import { makeFloor, makeGround, patchwork } from './ground.js';
import {
  archSlab,
  ball,
  box,
  glowingMesh,
  lightFaces,
  lowerMountains,
  makeFlag,
  post,
  turned,
} from './parts.js';
import { TREE_COLORS, makeGrove } from './plants.js';
import { addSea } from './sea.js';

const GOODS = ['#c8443a', '#e0a63a', '#7a9a44', '#8a4a7a', '#e87a3a', '#f0dca0'];

const PAINTS = {
  day: {
    walls: ['#e2cfae', '#d8bc94', '#e6c8a8', '#d4c4a4'],
    trim: '#c8963c',
    dome: '#d8c8a0',
    stones: { colors: ['#cdb488', '#c4ab7e', '#d4be94', '#bca376'], joint: '#947a52' },
  },
  dusk: {
    walls: ['#a87a78', '#9a6c72', '#b08478', '#8e6670'],
    trim: '#c08848',
    dome: '#7a5068',
    stones: { colors: ['#a07c74', '#96726c', '#aa867c', '#8c6a66'], joint: '#5e4444' },
  },
};

/* ---------- the bazaar ---------- */
// a striped awning sloping from the wall at z down toward the street
function awningParts(x, z, width, height, color) {
  const parts = [];
  const strips = Math.round(width / 0.42);
  const strip = width / strips;
  for (let i = 0; i < strips; i++) {
    const paint = i % 2 ? '#f0e4cc' : color;
    const across = x - width / 2 + (i + 0.5) * strip;
    parts.push({
      shape: box(strip, 0.05, 1.7),
      color: paint,
      at: [across, height - 0.3, z + 0.8],
      turn: [0.36, 0, 0],
    });
    parts.push({
      shape: box(strip, 0.26, 0.04),
      color: paint,
      at: [across, height - 0.72, z + 1.6],
    });
  }
  for (const side of [-1, 1]) {
    parts.push({
      shape: post(0.04, 0.05, height - 0.6, 6),
      color: '#6a4a30',
      at: [x + (side * width) / 2, (height - 0.6) / 2, z + 1.55],
    });
  }
  return parts;
}

// a counter heaped with fruit, spices and bolts of cloth
function stallParts(x, z, width, random) {
  const parts = [
    { shape: box(width, 0.8, 0.8), color: '#7a5234', at: [x, 0.4, z] },
    { shape: box(width + 0.1, 0.08, 0.95), color: '#9a6e48', at: [x, 0.84, z] },
  ];
  const heaps = Math.round(width / 0.62);
  for (let i = 0; i < heaps; i++) {
    const heapX = x - width / 2 + ((i + 0.5) * width) / heaps;
    const color = GOODS[Math.floor(random() * GOODS.length)];
    if (random() < 0.3) {
      for (let roll = 0; roll < 3; roll++) {
        const at = [
          heapX,
          0.97 + (roll === 2 ? 0.15 : 0),
          z + (roll === 2 ? 0 : (roll - 0.5) * 0.24),
        ];
        parts.push({
          shape: post(0.1, 0.1, 0.5, 8),
          color: GOODS[(i + roll) % GOODS.length],
          at,
          turn: [0, 0, Math.PI / 2],
        });
      }
      continue;
    }
    parts.push({ shape: post(0.26, 0.2, 0.14, 9), color: '#b08a58', at: [heapX, 0.95, z] });
    for (let k = 0; k < 8; k++) {
      const angle = k * 2.4;
      const reach = k === 7 ? 0 : 0.14;
      parts.push({
        shape: ball(0.09, 6),
        color,
        at: [
          heapX + Math.cos(angle) * reach,
          1.06 + (k > 4 ? 0.1 : 0),
          z + Math.sin(angle) * reach,
        ],
      });
    }
  }
  return parts;
}

/* Both sides of the street that the market is: a row of houses behind the stage, and one at each end that turns
   toward it. Nothing stands nearer than z = -3.4. */
function bazaarParts(paint, glow, isDusk) {
  const random = rng(27);
  const parts = [];
  const houses = [
    [-16.5, 5.4, 6.4],
    [-10.9, 5.2, 4.6],
    [-5.3, 5.6, 5.6],
    [0.6, 5.2, 4.4],
    [6.2, 5.4, 6.2],
    [11.9, 5.4, 5],
    [17.6, 5.4, 6.6],
  ];
  houses.forEach(([x, width, height], i) => {
    const place = [x, 0, -8.6 - (i % 2) * 0.5];
    const color = paint.walls[i % paint.walls.length];
    const house = { width, height, depth: 5, color, trim: paint.trim, windows: 3 };
    parts.push(...houseParts(place, { ...house, isLit: isDusk, glow }));
    if (i % 2) return;
    const front = place[2] + 2.55;
    parts.push(...awningParts(x, front, width - 1, 2.9, i % 4 ? '#c8443a' : '#c98a2c'));
    parts.push(...stallParts(x, front + 1.3, width - 1.5, random));
  });
  for (const side of [-1, 1]) {
    for (let row = 0; row < 4; row++) {
      const shape = bake(
        houseParts([0, 0, 0], {
          width: 5.6,
          height: 4.6 + ((row * 7) % 3),
          depth: 5,
          color: paint.walls[(row + 2) % 4],
          trim: paint.trim,
          windows: 3,
        }),
      );
      parts.push({ shape, at: [side * 21, 0, -3 + row * 6], turn: [0, side * -Math.PI * 0.5, 0] });
    }
  }
  // roofs and domes further into the city
  for (let i = 0; i < 13; i++) {
    const x = -42 + i * 7;
    const height = 6 + random() * 4;
    const z = -19 - random() * 9;
    parts.push({
      shape: box(6, height, 6),
      color: mixColor(paint.walls[i % 4], paint.dome, 0.5),
      at: [x, height / 2, z],
    });
    if (i % 3 === 1) {
      parts.push(...domeParts([x, height, z], 2.5, paint.dome, { drumColor: paint.walls[0] }));
    }
  }
  parts.push(
    ...minaretParts([10, 0, -22], {
      height: 15,
      color: paint.walls[0],
      trim: paint.trim,
      top: paint.dome,
    }),
  );
  return parts;
}

// lamps hung across the street at dusk
function hangLamps(set) {
  const glow = [];
  const parts = [];
  for (const [x, y, z] of [
    [-8.1, 2.6, -5.3],
    [-2.3, 2.7, -5.4],
    [3.2, 2.6, -5.3],
    [9, 2.7, -5.4],
  ]) {
    glow.push({ shape: ball(0.17, 8), color: '#ffd084', at: [x, y, z] });
    parts.push({ shape: post(0.04, 0.12, 0.12, 6), color: '#3a2620', at: [x, y + 0.2, z] });
    parts.push({
      shape: post(0.03, 0.03, 0.9, 4),
      color: '#3a2620',
      at: [x, y + 0.25, z - 0.45],
      turn: [Math.PI / 2, 0, 0],
    });
  }
  set.add(glowingMesh(glow));
  set.add(paintedMesh(bake(parts)));
  set.lamp(-2.3, 2.6, -4.6, { strength: 26, reach: 11 });
  set.lamp(6, 2.6, -4.6, { strength: 26, reach: 11 });
}

function bazaar(set, isDusk) {
  set.giveRoom({ back: -2.4, camera: { back: -3.4 } }); // the stalls and their buyers stand behind
  set.outdoors(isDusk ? 'dusk' : 'day', isDusk ? { sunTurn: -2 } : {});
  lowerMountains(set, 0.4);
  const paint = PAINTS[isDusk ? 'dusk' : 'day'];
  set.add(makeGround({ heightAt: () => -0.06, colorAt: () => paint.stones.colors[0] }));
  set.add(makeFloor('flagstones', paint.stones, { from: [-24, -14], to: [24, 26], size: 8 }));
  const glow = [];
  set.add(paintedMesh(bake(bazaarParts(paint, glow, isDusk))));
  if (glow.length) set.add(glowingMesh(glow));
  // sellers behind their counters, and buyers before them
  const people = [
    { x: -5.9, z: -5.6, turn: 0.2 },
    { x: 5.2, z: -5.6, turn: -0.2 },
    { x: 7, z: -5.6, turn: 0.1 },
    { x: -7.6, z: -4.2, turn: 2.6 },
    { x: 8.3, z: -3.9, turn: -2.5 },
    { x: 0.7, z: -5.2, turn: 0.6 },
    { x: 1.5, z: -5.3, turn: -0.9 },
    { x: -11.4, z: -4.4, turn: 1.2 },
    { x: -10.6, z: -4.6, turn: -1.2 },
    { x: 12.4, z: -4.6, turn: 0.4 },
    { x: -16.2, z: -5.3, turn: 0 },
    { x: 15, z: -3, turn: -1 },
  ];
  set.add(makeCrowd(isDusk ? people.filter((person, i) => i % 2) : people, { seed: 8 }));
  if (!isDusk) return;
  hangLamps(set);
  lightFaces(set, '#ffc4a0', 1.7);
}

/* ---------- the tilt yard ---------- */
function tiltStandParts() {
  const parts = [];
  for (let step = 0; step < 4; step++) {
    parts.push({
      shape: box(64, 0.9 + step * 0.75, 1.2),
      color: step % 2 ? '#a87a52' : '#98693f',
      at: [0, (0.9 + step * 0.75) / 2, -9.6 - step * 1.2],
    });
  }
  parts.push({ shape: box(64, 5.4, 0.4), color: '#c8a878', at: [0, 2.7, -14.6] });
  // the rail between the crowd and the yard, hung with cloths
  parts.push({ shape: box(64, 0.12, 0.14), color: '#f0e6d0', at: [0, 1, -7.4] });
  for (let x = -31; x <= 31; x += 2) {
    parts.push({ shape: post(0.06, 0.08, 1, 6), color: '#f0e6d0', at: [x, 0.5, -7.4] });
  }
  for (let i = 0; i < 16; i++) {
    const color = ['#c8443a', '#2f6f74', '#d9a441'][i % 3];
    parts.push({ shape: box(1.7, 0.62, 0.05), color, at: [-30 + i * 4, 0.66, -7.32] });
    parts.push({ shape: box(1.7, 0.08, 0.06), color: '#f0dca0', at: [-30 + i * 4, 0.36, -7.31] });
  }
  return parts;
}

// the governor's box over the middle of the stand: a striped canopy on gilded posts
function canopyParts() {
  const parts = [{ shape: box(7, 0.2, 3), color: '#7a3030', at: [0, 2.6, -11.6] }];
  for (const x of [-3.3, 3.3]) {
    for (const z of [-10.3, -13]) {
      parts.push({ shape: post(0.08, 0.1, 5.4, 8), color: '#d9a441', at: [x, 2.7, z] });
    }
  }
  for (let i = 0; i < 14; i++) {
    parts.push({
      shape: box(0.5, 0.1, 3.2),
      color: i % 2 ? '#f0e4cc' : '#b8342e',
      at: [-3.25 + i * 0.5, 5.4, -11.6],
      turn: [0.08, 0, 0],
    });
    parts.push({
      shape: box(0.5, 0.42, 0.06),
      color: i % 2 ? '#f0e4cc' : '#b8342e',
      at: [-3.25 + i * 0.5, 5.1, -10],
    });
  }
  return parts;
}

function tiltYard(set) {
  set.giveRoom({ camera: { back: -6.8 } }); // the rail before the crowd
  set.outdoors('day');
  lowerMountains(set, 0.4);
  const colorAt = (x, z) => patchwork(x, z, '#c8a46c', '#b8925c', 4, 5);
  set.add(makeGround({ heightAt: () => 0, colorAt, reach: 120 }));
  const parts = [...tiltStandParts(), ...canopyParts()];
  const paint = PAINTS.day;
  for (const [x, radius] of [
    [-24, 5],
    [-9, 3.4],
    [13, 4.2],
    [29, 5.4],
  ]) {
    parts.push({ shape: box(radius * 2.6, 8, 6), color: paint.walls[1], at: [x, 4, -32] });
    parts.push(...domeParts([x, 8, -32], radius, paint.dome, { drumColor: paint.walls[0] }));
  }
  parts.push(
    ...minaretParts([21, 0, -30], {
      height: 17,
      color: paint.walls[0],
      trim: paint.trim,
      top: paint.dome,
    }),
  );
  for (let i = 0; i < 9; i++) {
    const x = -28 + i * 7;
    parts.push({ shape: post(0.06, 0.08, 7.5, 6), color: '#6a4a30', at: [x, 3.75, -14.2] });
    set.add(makeFlag(i % 2 ? '#2f6f74' : '#d8543a', 1.9, 1, 0.8), x, 6.9, -14.2);
  }
  set.add(paintedMesh(bake(parts)));
  const random = rng(15);
  const people = [];
  for (let step = 0; step < 4; step++) {
    for (let x = -29; x <= 29; x += 0.95) {
      if (step > 1 && Math.abs(x) < 3.6) continue; // under the canopy only a few sit
      if (random() < 0.16) continue;
      people.push({
        x: x + random() * 0.4,
        y: 0.9 + step * 0.75,
        z: -9.5 - step * 1.2,
        turn: -x * 0.02,
      });
    }
  }
  for (const x of [-1.6, 0, 1.6]) {
    people.push({ x, y: 2.7, z: -11.2, color: x ? '#34507a' : '#b8342e' });
  }
  set.add(makeCrowd(people, { cheer: 0.14, seed: 3 }));
}

/* ---------- the roofs ---------- */
// flat roofs at many heights below and around, falling away to the harbour
function roofscapeParts({ nearest = -5 } = {}) {
  const random = rng(52);
  const paint = PAINTS.day;
  const parts = [];
  for (let row = 0; row < 8; row++) {
    const z = nearest - 4 - row * 8;
    const reach = 26 + row * 9;
    for (let x = -reach; x < reach; x += 7.4) {
      if (random() < 0.12) continue; // a courtyard
      const width = 5 + random() * 2.4;
      const roof = -1.6 - row * 0.75 + random() * 1.9;
      const place = [x + random() * 1.5, roof - 8, z - random() * 2];
      const color = paint.walls[Math.floor(random() * 4)];
      const house = { width, height: 8, depth: 6, color, trim: mixColor(color, paint.trim, 0.5) };
      parts.push(...houseParts(place, { ...house, windows: 2, door: false }));
      // the top of the box is the roof: a paler skin on it, and sometimes a dome or a little room
      parts.push({
        shape: box(width - 0.4, 0.05, 5.5),
        color: mixColor(color, '#f4e6c8', 0.45),
        at: [place[0], roof + 0.1, place[2]],
      });
      const roll = random();
      if (roll < 0.2) {
        parts.push(...domeParts([place[0], roof, place[2]], 1.9, paint.dome, { drumColor: color }));
      } else if (roll < 0.4) {
        parts.push({
          shape: box(1.9, 1.8, 1.9),
          color,
          at: [place[0] + 1, roof + 0.9, place[2] - 1],
        });
      }
    }
  }
  for (const [x, z, height] of [
    [-19, -34, 15],
    [9, -42, 17],
    [33, -50, 18],
  ]) {
    parts.push(
      ...minaretParts([x, -6, z], {
        height,
        color: paint.walls[0],
        trim: paint.trim,
        top: paint.dome,
      }),
    );
  }
  for (const [x, z, radius] of [
    [-34, -52, 6],
    [-4, -58, 7.5],
    [24, -60, 5.5],
  ]) {
    parts.push({ shape: box(radius * 2.5, 12, radius * 2), color: paint.walls[2], at: [x, -4, z] });
    parts.push(...domeParts([x, 2, z], radius, paint.dome, { drumColor: paint.walls[0] }));
  }
  return parts;
}

// the roof the actors stand on: a parapet behind them, jars, a stair hut, and washing on a line
function roofTopParts() {
  const wall = '#e6cdaa';
  const trim = '#c8963c';
  const parts = [
    { shape: box(26, 9, 0.4), color: wall, at: [0, -4.55, -4.2] },
    { shape: box(26, 0.7, 0.35), color: wall, at: [0, 0.35, -4.1] },
    { shape: box(26.2, 0.1, 0.5), color: trim, at: [0, 0.74, -4.1] },
    { shape: box(2.3, 2.5, 1.5), color: wall, at: [7.4, 1.25, -3.1] },
    { shape: box(2.6, 0.14, 1.8), color: trim, at: [7.4, 2.55, -3.1] },
    { shape: archSlab(1, 1.9, 0.1), color: '#4a2e22', at: [7.4, 0, -2.32] },
  ];
  const jar = turned(
    [
      [0.12, 0],
      [0.3, 0.25],
      [0.32, 0.45],
      [0.14, 0.72],
      [0.19, 0.82],
      [0, 0.8],
    ],
    12,
  );
  for (const [x, z, size, color] of [
    [-5.4, -3.4, 1, '#b8543a'],
    [-4.7, -3.5, 0.75, '#c8744a'],
    [-6.2, -3.5, 0.85, '#a8482f'],
    [2.6, -3.5, 0.8, '#b8543a'],
  ]) {
    parts.push({ shape: jar, color, at: [x, 0, z], size });
  }
  for (const x of [-12, -7.4]) {
    parts.push({ shape: post(0.05, 0.06, 2.2, 6), color: '#6a4a30', at: [x, 1.1, -3.6] });
  }
  parts.push({ shape: box(4.6, 0.02, 0.02), color: '#4a3a2a', at: [-9.7, 2.1, -3.6] });
  return parts;
}

// cloths drying on the line, stirred by the wind off the sea
function hangWashing(set) {
  ['#c8443a', '#f0e4cc', '#2f6f74'].forEach((color, i) => {
    const cloth = makeFlag(color, 1.3, 1.1, 0);
    cloth.rotation.z = -Math.PI / 2; // streams downward from the line
    const hanger = new THREE.Group();
    hanger.add(cloth);
    set.add(hanger, -11.2 + i * 1.4, 2.1, -3.6);
  });
}

function roofs(set, hasOwnRoof) {
  set.outdoors('sea');
  lowerMountains(set, 0.35);
  addSea(set, { look: 'day', level: -13, near: -60 });
  const colorAt = (x, z) => patchwork(x, z, '#c8ae80', '#b89a6c', 6, 5);
  const heightAt = (x, z) => -9 - Math.max(0, -z - 62) * 0.14;
  set.add(makeGround({ heightAt, colorAt, reach: 150 }));
  set.add(paintedMesh(bake(roofscapeParts())));
  const palms = [
    [-14, -13, 1.5],
    [5, -20, 1.6],
    [18, -14, 1.5],
    [-26, -27, 1.6],
    [28, -30, 1.6],
  ];
  set.add(makeGrove(set.time, 'palm', TREE_COLORS.palm, palms, () => -8.5));
  const plaster = { colors: ['#dcc4a0', '#d6bd98', '#e0caa8', '#d2b890'], joint: '#c0a47c' };
  set.add(makeFloor('flagstones', plaster, { from: [-13, -4.2], to: [13, 14], size: 10 }));
  if (hasOwnRoof) {
    set.add(paintedMesh(bake(roofTopParts())));
    hangWashing(set);
  } else {
    const edge = [
      { shape: box(26, 9, 0.4), color: '#e6cdaa', at: [0, -4.55, -4.2] },
      { shape: box(26.2, 0.16, 0.5), color: '#c8963c', at: [0, 0.04, -4.1] },
    ];
    set.add(paintedMesh(bake(edge)));
  }
}

export const GULANSHARO_SETS = {
  gulanBazaar(set) {
    bazaar(set, false);
  },
  gulanDusk(set) {
    bazaar(set, true);
  },
  gulanTilt(set) {
    tiltYard(set);
  },
  // the open roofs, for the chase
  gulanRoofs(set) {
    roofs(set, false);
  },
  // one roof, where the thief is caught
  gulanRoofTop(set) {
    roofs(set, true);
  },
};
