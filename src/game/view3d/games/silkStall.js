/* The silk stall of the haggling game: a striped awning on four poles, a rack of rolled silk behind, and a counter with
   the bolts for sale, a brass balance and the money chest. The middle of the stall is at the origin, and it faces +z.
   It is 4.4 m wide; the counter stands between x = -0.8 and 0.8. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { bake, clothMaterial, mixColor, paintVertices, paintedMesh } from '../shapes.js';

export const COUNTER_TOP = 0.84; // metres
const COUNTER_Z = -0.45;
const HALF_WIDTH = 2.2;
const BACK = -2.3;
const FRONT = 0.35;
const WOOD = '#6a4428';
const WOOD_LIGHT = '#8a5a3a';
const GOLD = '#d9a441';
const SILKS = [
  '#c84a3a',
  '#2a5a8a',
  '#e3b85a',
  '#2f6a6a',
  '#7a4a8a',
  '#efe0c8',
  '#a83a5a',
  '#4a7a3a',
];
// the bolts on the counter that are for sale, in the order they are sold (the buyers ask for the blue, and the gold)
const FOR_SALE = ['#c84a3a', '#2a5a8a', '#e3b85a'];

const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);
const post = (radius, height) => new THREE.CylinderGeometry(radius, radius, height, 8);

// a roll of silk lying along z, with gold-threaded ends, as parts for bake()
export function silkRoll(color, at, { length = 0.62, radius = 0.1, turn = 0 } = {}) {
  const lying = [Math.PI / 2, turn, 0];
  return [
    { shape: new THREE.CylinderGeometry(radius, radius, length, 12), color, at, turn: lying },
    {
      shape: new THREE.CylinderGeometry(radius * 1.02, radius * 1.02, length * 0.86, 12),
      color: mixColor(color, '#fff2d8', 0.16),
      at,
      turn: lying,
    },
    {
      shape: new THREE.CylinderGeometry(0.022, 0.022, length + 0.1, 6),
      color: GOLD,
      at,
      turn: lying,
    },
  ];
}

// { model, bolts }: bolts are the rolls for sale, each a model of its own so that it can be carried off
export function makeSilkStall() {
  const model = new THREE.Group();
  const parts = [
    ...frameParts(),
    ...rackParts(),
    ...counterParts(),
    ...balanceParts(),
    ...chestParts(),
  ];
  model.add(paintedMesh(bake(parts)), makeAwning());
  for (const cloth of hangingSilks()) model.add(cloth);
  const bolts = FOR_SALE.map((color, i) => {
    const bolt = paintedMesh(bake(silkRoll(color, [0, 0, 0])));
    bolt.position.set(-0.42 + i * 0.27, COUNTER_TOP + 0.1, COUNTER_Z);
    model.add(bolt);
    return bolt;
  });
  return { model, bolts };
}

function frameParts() {
  const parts = [];
  for (const x of [-HALF_WIDTH, HALF_WIDTH]) {
    parts.push({ shape: post(0.05, 3.1), color: WOOD, at: [x, 1.55, BACK] });
    parts.push({ shape: post(0.05, 2.75), color: WOOD, at: [x, 1.37, FRONT] });
  }
  parts.push({ shape: box(HALF_WIDTH * 2 + 0.2, 0.08, 0.08), color: WOOD, at: [0, 3.06, BACK] });
  parts.push({ shape: box(HALF_WIDTH * 2 + 0.2, 0.08, 0.08), color: WOOD, at: [0, 2.72, FRONT] });
  // a carpet under it all
  parts.push({ shape: box(4.7, 0.02, 3.1), color: '#8a2e26', at: [0, 0.012, -0.8] });
  parts.push({ shape: box(4.4, 0.022, 2.8), color: GOLD, at: [0, 0.014, -0.8] });
  parts.push({ shape: box(4.24, 0.024, 2.64), color: '#2f4a5a', at: [0, 0.016, -0.8] });
  for (let i = 0; i < 5; i++) {
    const diamond = {
      shape: box(0.5, 0.026, 0.5),
      at: [-1.7 + i * 0.85, 0.018, 0.1],
      turn: [0, Math.PI / 4, 0],
    };
    parts.push({ ...diamond, color: i % 2 ? '#d9a441' : '#b8483a' });
  }
  return parts;
}

// the rack behind: three shelves of rolls, their round ends toward the buyer
function rackParts() {
  const random = rng(19);
  const parts = [{ shape: box(3.9, 2.1, 0.06), color: '#4a2e1c', at: [0, 1.05, BACK + 0.1] }];
  for (const height of [0.12, 0.78, 1.44, 2.1]) {
    parts.push({ shape: box(3.95, 0.06, 0.6), color: WOOD, at: [0, height, BACK + 0.38] });
  }
  for (const x of [-1.97, -0.66, 0.66, 1.97]) {
    parts.push({ shape: box(0.07, 2.1, 0.6), color: WOOD, at: [x, 1.05, BACK + 0.38] });
  }
  for (const shelf of [0.15, 0.81, 1.47]) {
    for (let i = 0; i < 15; i++) {
      const bay = Math.floor(i / 5);
      const x = -1.75 + bay * 1.32 + (i % 5) * 0.215;
      const color = SILKS[Math.floor(random() * SILKS.length)];
      parts.push(...silkRoll(color, [x, shelf + 0.1, BACK + 0.4], { length: 0.56 }));
      if (i % 5 === 4 || random() < 0.3) continue;
      const above = SILKS[Math.floor(random() * SILKS.length)];
      parts.push(...silkRoll(above, [x + 0.107, shelf + 0.285, BACK + 0.4], { length: 0.5 }));
    }
  }
  return parts;
}

// a trestle with a cloth over its front, and two rolls half unrolled over the edge
function counterParts() {
  const parts = [
    { shape: box(1.7, 0.06, 0.8), color: WOOD_LIGHT, at: [0, COUNTER_TOP - 0.03, COUNTER_Z] },
    { shape: box(1.62, 0.74, 0.7), color: '#7a2a3a', at: [0, 0.4, COUNTER_Z] },
    { shape: box(1.64, 0.07, 0.72), color: GOLD, at: [0, 0.09, COUNTER_Z] },
  ];
  for (let i = 0; i < 6; i++) {
    parts.push({
      shape: box(0.16, 0.16, 0.03),
      color: GOLD,
      at: [-0.65 + i * 0.26, 0.5, COUNTER_Z + 0.355],
      turn: [0, 0, Math.PI / 4],
    });
  }
  // a length of red silk spilling over the front
  parts.push({
    shape: box(0.34, 0.015, 0.5),
    color: '#c84a3a',
    at: [-0.42, COUNTER_TOP + 0.012, -0.28],
  });
  parts.push({
    shape: box(0.34, 0.46, 0.02),
    color: '#c84a3a',
    at: [-0.42, COUNTER_TOP - 0.22, COUNTER_Z + 0.42],
  });
  parts.push({
    shape: box(0.35, 0.05, 0.025),
    color: GOLD,
    at: [-0.42, COUNTER_TOP - 0.42, COUNTER_Z + 0.42],
  });
  return parts;
}

// a small brass balance at the buyer's end of the counter
function balanceParts() {
  const x = 0.58;
  const brass = '#c8923a';
  const parts = [
    {
      shape: new THREE.CylinderGeometry(0.05, 0.08, 0.04, 10),
      color: brass,
      at: [x, COUNTER_TOP + 0.02, COUNTER_Z],
    },
    { shape: post(0.012, 0.36), color: brass, at: [x, COUNTER_TOP + 0.2, COUNTER_Z] },
    {
      shape: post(0.01, 0.38),
      color: brass,
      at: [x, COUNTER_TOP + 0.37, COUNTER_Z],
      turn: [0, 0.4, Math.PI / 2 + 0.1],
    },
  ];
  for (const side of [-1, 1]) {
    const at = [x + side * 0.17, COUNTER_TOP + 0.2 - side * 0.02, COUNTER_Z - side * 0.07];
    parts.push({
      shape: new THREE.ConeGeometry(0.07, 0.16, 8, 1, true),
      color: mixColor(brass, '#3a2418', 0.4),
      at,
    });
    parts.push({
      shape: new THREE.SphereGeometry(0.075, 10, 4),
      color: brass,
      at: [at[0], at[1] - 0.08, at[2]],
      size: [1, 0.25, 1],
    });
  }
  return parts;
}

// the money chest by the seller, open, with gold in it
function chestParts() {
  const at = [-1.15, 0, -1.2];
  const parts = [
    { shape: box(0.6, 0.36, 0.42), color: WOOD, at: [at[0], 0.2, at[2]] },
    {
      shape: box(0.6, 0.36, 0.05),
      color: WOOD,
      at: [at[0], 0.54, at[2] - 0.24],
      turn: [-0.25, 0, 0],
    },
    {
      shape: new THREE.SphereGeometry(0.25, 10, 6),
      color: GOLD,
      at: [at[0], 0.34, at[2]],
      size: [1, 0.4, 0.7],
    },
  ];
  for (const x of [-0.24, 0.24]) {
    parts.push({ shape: box(0.05, 0.38, 0.44), color: '#c8923a', at: [at[0] + x, 0.2, at[2]] });
  }
  return parts;
}

// the awning, striped red and cream, with a scalloped edge
function makeAwning() {
  const stripes = 11;
  const width = (HALF_WIDTH * 2 + 0.5) / stripes;
  const slope = Math.atan2(3.1 - 2.72, FRONT - BACK + 0.3);
  const parts = [];
  for (let i = 0; i < stripes; i++) {
    const x = (i - (stripes - 1) / 2) * width;
    const color = i % 2 ? '#f2e4cc' : '#b83a30';
    parts.push({
      shape: box(width, 0.03, 3.1),
      color,
      at: [x, 2.92, (BACK + FRONT) / 2 + 0.1],
      turn: [slope, 0, 0],
    });
    parts.push({ shape: box(width, 0.2, 0.03), color, at: [x, 2.6, FRONT + 0.42] });
    parts.push({
      shape: new THREE.CylinderGeometry(width / 2, width / 2, 0.03, 10),
      color,
      at: [x, 2.5, FRONT + 0.42],
      turn: [Math.PI / 2, 0, 0],
    });
  }
  return paintedMesh(bake(parts));
}

// lengths of silk hung from the back rail at each end of the stall; they stir in the air
function hangingSilks() {
  const places = [
    [-2.0, '#e3b85a', -0.6],
    [-2.02, '#a83a5a', -1.3],
    [2.0, '#2f6a6a', -0.7],
    [2.02, '#c84a3a', -1.4],
  ];
  return places.map(([x, color, z], index) => {
    const shape = new THREE.PlaneGeometry(0.55, 1.9, 4, 8);
    shape.rotateY(Math.PI / 2);
    shape.translate(0, -0.95, 0);
    const rest = shape.attributes.position.clone();
    const cloth = new THREE.Mesh(paintVertices(shape, color), clothMaterial);
    cloth.castShadow = true;
    cloth.position.set(x, 2.8, z);
    cloth.userData.update = time => {
      const points = shape.attributes.position;
      for (let i = 0; i < points.count; i++) {
        const down = -rest.getY(i) / 1.9;
        const fold = Math.sin(rest.getZ(i) * 14 + index) * 0.03;
        points.setX(i, fold + Math.sin(time * 1.3 + down * 2.5 + index * 2) * 0.06 * down);
      }
      points.needsUpdate = true;
      shape.computeVertexNormals();
    };
    return cloth;
  });
}
