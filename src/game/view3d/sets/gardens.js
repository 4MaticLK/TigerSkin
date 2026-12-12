/* Gardens: Nestan's garden in India by day and at dusk, Patman's garden on the quay of Gulansharo, and the terrace from
   which Patman saw the boat come in. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { mixColor, bake, paintedMesh } from '../shapes.js';
import {
  balustradeParts,
  domeParts,
  houseParts,
  minaretParts,
  pavilionParts,
} from './buildings.js';
import { makeFloor, makeGround } from './ground.js';
import { ball, box, glowingMesh, lightFaces, lowerMountains, post, tube, turned } from './parts.js';
import { TREE_COLORS, makeGrove } from './plants.js';
import { addSea } from './sea.js';
import { makeShip } from './ships.js';

const STAR_TILES = {
  day: { colors: ['#d2b988', '#c8ae7c'], joint: '#a88a5c', star: '#7fb0a8', heart: '#c8563f' },
  dusk: { colors: ['#c09a80', '#b48e78'], joint: '#70504a', star: '#6a7f88', heart: '#a0483c' },
};
const QUAY_STONES = {
  day: { colors: ['#c9b184', '#c2a97a', '#d0bb90', '#bba274'], joint: '#a68c62' },
  dusk: { colors: ['#b48c78', '#aa826e', '#bc9682', '#a07a68'], joint: '#6a4a44' },
};
const BLOSSOMS = ['#d8465a', '#f4e6ea', '#e88aa4', '#e0a63a', '#c84a8a'];

/* ---------- pieces ---------- */
// round bushes covered with blossoms; places are [x, z, size] in metres
function makeFlowerBushes(places, isDusk) {
  const random = rng(31);
  const green = isDusk ? TREE_COLORS.bushDusk : TREE_COLORS.bush;
  const parts = [];
  for (const [x, z, size] of places) {
    parts.push({
      shape: ball(0.6 * size, 10),
      color: green.crown,
      at: [x, 0.45 * size, z],
      size: [1.15, 0.9, 1],
    });
    parts.push({
      shape: ball(0.4 * size, 8),
      color: green.crownLight,
      at: [x + 0.15 * size, 0.75 * size, z + 0.1],
    });
    for (let i = 0; i < 26; i++) {
      const around = random() * Math.PI * 2;
      const up = random() * 0.95;
      const ring = Math.sqrt(1 - up * up) * 0.66 * size;
      const color = BLOSSOMS[Math.floor(random() * BLOSSOMS.length)];
      const at = [
        x + Math.cos(around) * ring * 1.12,
        (0.45 + up * 0.62) * size,
        z + Math.sin(around) * ring,
      ];
      parts.push({
        shape: ball(0.07 * size, 5),
        color: isDusk ? mixColor(color, '#6a4050', 0.35) : color,
        at,
      });
    }
  }
  return paintedMesh(bake(parts));
}

// a basin of stone with a smaller bowl above it; the rose-water jumps from the top
function makeFountain(stone) {
  const fountain = new THREE.Group();
  const rim = turned(
    [
      [0, 0],
      [1.5, 0],
      [1.6, 0.1],
      [1.5, 0.5],
      [1.62, 0.6],
      [1.4, 0.62],
      [1.35, 0.3],
      [0, 0.3],
    ],
    16,
  );
  const bowl = turned(
    [
      [0.14, 0],
      [0.1, 0.7],
      [0.2, 0.85],
      [0.62, 1.05],
      [0.66, 1.14],
      [0.5, 1.08],
      [0, 1],
    ],
    14,
  );
  fountain.add(
    paintedMesh(
      bake([
        { shape: rim, color: stone },
        { shape: bowl, color: stone, at: [0, 0.3, 0] },
      ]),
    ),
  );
  const water = [
    { shape: post(1.38, 1.38, 0.04, 20), color: '#e0a8b4', at: [0, 0.5, 0] },
    { shape: post(0.52, 0.52, 0.04, 14), color: '#f0c4cc', at: [0, 1.4, 0] },
  ];
  fountain.add(glowingMesh(water));
  let nextDrops = 0;
  fountain.userData.update = (time, dt, puffs) => {
    nextDrops -= dt;
    if (nextDrops > 0) return;
    nextDrops = 0.07;
    const around = Math.random() * Math.PI * 2;
    const { x, y, z } = fountain.position;
    puffs.add({
      at: [x, y + 1.45, z],
      speed: [Math.cos(around) * 0.75, 2.6, Math.sin(around) * 0.75],
      life: 0.85,
      size: 0.1,
      growth: 0.05,
      color: '#ffeef0',
      strength: 0.7,
      weight: 6,
    });
  };
  return fountain;
}

// low clipped hedges with gaps, between the paved court and the lawn
function hedgeParts(color) {
  const parts = [];
  for (const [x, width] of [
    [-16, 13],
    [-4.6, 6],
    [11.5, 8],
    [22, 10],
  ]) {
    parts.push({ shape: box(width, 0.7, 0.8), color, at: [x, 0.35, -9] });
    parts.push({
      shape: box(width - 0.1, 0.12, 0.7),
      color: mixColor(color, '#b8c070', 0.3),
      at: [x, 0.74, -9],
    });
  }
  return parts;
}

function benchParts(x, z, color) {
  return [
    { shape: box(1.9, 0.12, 0.5), color, at: [x, 0.46, z] },
    { shape: box(0.22, 0.42, 0.42), color, at: [x - 0.7, 0.21, z] },
    { shape: box(0.22, 0.42, 0.42), color, at: [x + 0.7, 0.21, z] },
  ];
}

// the domed houses and minarets of a garden city, far behind the trees
function gardenCityParts(color, dome) {
  const parts = [];
  for (const [x, z, radius, height] of [
    [-26, -60, 5, 7],
    [-15, -64, 3.2, 5],
    [8, -78, 6, 8],
    [34, -70, 4, 6],
  ]) {
    parts.push({
      shape: box(radius * 2.6, height, radius * 2.2),
      color,
      at: [x, height / 2 - 1, z],
    });
    parts.push(...domeParts([x, height - 1, z], radius, dome, { drumColor: color }));
  }
  parts.push(...minaretParts([-34, -1, -62], { height: 16, color, trim: '#d9b070', top: dome }));
  parts.push(...minaretParts([17, -1, -80], { height: 18, color, trim: '#d9b070', top: dome }));
  return parts;
}

/* ---------- Nestan's garden ---------- */
function nestanGarden(set, isDusk) {
  set.outdoors(isDusk ? 'dusk' : 'india', isDusk ? { sunTurn: -2 } : {});
  const look = isDusk ? 'dusk' : 'day';
  const lawn = isDusk ? ['#4e5a3c', '#5c6444'] : ['#6f9a48', '#86aa52'];
  set.add(
    makeGround({
      heightAt: (x, z) => -0.05 + Math.max(0, -z - 45) * 0.02,
      colorAt: (x, z) => (Math.sin(x * 0.3) * Math.sin(z * 0.4) > 0 ? lawn[0] : lawn[1]),
    }),
  );
  set.add(makeFloor('stars', STAR_TILES[look], { from: [-24, -8], to: [24, 24], size: 8 }));
  const stone = isDusk ? '#d8b09c' : '#f2e8d2';
  const parts = [
    ...pavilionParts([4.1, 0, -4.7], {
      radius: 2.5,
      height: 3.3,
      stone,
      dome: isDusk ? '#a84a48' : '#cf5a50',
    }),
    ...hedgeParts(isDusk ? '#34443a' : '#3f6a34'),
    ...gardenCityParts(isDusk ? '#8a5a68' : '#d8c49c', isDusk ? '#6a4460' : '#d8c8a8'),
    ...benchParts(-1.2, -6.8, stone),
  ];
  set.add(paintedMesh(bake(parts)));
  set.add(makeFountain(stone), -4.6, 0, -5.6);
  set.add(
    makeFlowerBushes(
      [
        [-8, -5.5, 1.2],
        [-7, -7, 1],
        [0.6, -7.4, 1],
        [8.4, -5.6, 1.2],
        [9.6, -4.6, 0.9],
        [-11, -4, 1],
      ],
      isDusk,
    ),
  );
  const palmColors = isDusk ? TREE_COLORS.palmDusk : TREE_COLORS.palm;
  const palms = [
    [-9.5, -11, 1],
    [-2.2, -13, 0.95],
    [0.4, -15, 1.15],
    [11, -12, 1.1],
    [15, -8, 0.9],
    [-17, -10, 1.2],
  ];
  set.add(makeGrove(set.time, 'palm', palmColors, palms));
  const cypressColors = isDusk ? TREE_COLORS.cypressDusk : TREE_COLORS.cypress;
  const cypresses = [
    [-13, -17, 1],
    [-7, -20, 1.1],
    [7, -19, 1],
    [9.4, -21, 1.15],
    [18, -20, 1],
    [-22, -22, 1.2],
    [25, -24, 1.1],
  ];
  set.add(makeGrove(set.time, 'cypress', cypressColors, cypresses));
  if (!isDusk) return;
  lightFaces(set, '#ffc4a0', 1.8);
  // the lamp that hangs under the dome
  set.add(glowingMesh([{ shape: ball(0.16, 8), color: '#ffd890', at: [4.1, 3.1, -4.7] }]));
  set.lamp(4.1, 2.9, -4.2, { strength: 22, reach: 10 });
}

/* ---------- Patman's garden on the quay ---------- */
// the white city climbing a headland across the harbour, its walls hung with flowers
function headlandCityParts(isDusk) {
  const random = rng(12);
  const wall = isDusk ? '#8a5c6c' : '#e2d0b0';
  const dome = isDusk ? '#6a4864' : '#e6d4b0';
  const parts = [
    {
      shape: ball(1, 18),
      color: isDusk ? '#54384a' : '#b8a070',
      at: [-24, -3, -42],
      size: [19, 6, 9],
    },
  ];
  for (let i = 0; i < 22; i++) {
    const x = -40 + (i % 11) * 3.1 + random();
    const rise = Math.max(0, 1 - Math.abs(x + 24) / 18) * 4;
    const isFront = i < 11;
    const z = isFront ? -34 : -41;
    const foot = isFront ? -1 : rise * 0.8;
    const height = 3 + random() * 2.4 + (isFront ? 0 : 1.5);
    const place = [x, foot, z];
    const color = mixColor(wall, isDusk ? '#6a4458' : '#e0c8a0', random() * 0.5);
    parts.push(
      ...houseParts(place, {
        width: 2.8,
        height,
        depth: 3,
        color,
        trim: dome,
        windows: 2,
        door: false,
      }),
    );
    if (i % 4 === 1) {
      parts.push(...domeParts([x, foot + height, z], 1.5, dome, { drumColor: wall }));
    }
  }
  return parts;
}

function quayGarden(set, isDusk) {
  set.outdoors(isDusk ? 'dusk' : 'sea', isDusk ? { sunTurn: -1.3 } : {});
  lowerMountains(set);
  const look = isDusk ? 'dusk' : 'day';
  const stone = isDusk ? '#c49a88' : '#dccaa4';
  set.add(makeFloor('flagstones', QUAY_STONES[look], { from: [-40, -7], to: [40, 26], size: 9 }));
  addSea(set, { look: isDusk ? 'sunset' : 'day', level: -1.4, near: 2 });
  const parts = [
    { shape: box(80, 2, 0.5), color: mixColor(stone, '#6a5040', 0.25), at: [0, -0.98, -7] },
    { shape: box(80, 0.16, 0.7), color: stone, at: [0, 0.06, -7] },
    ...balustradeParts({ from: -40, to: -2.4, z: -6.8, color: stone }),
    ...balustradeParts({ from: 8.6, to: 40, z: -6.8, color: stone }),
    ...benchParts(-1.4, -5.6, stone),
    ...headlandCityParts(isDusk),
  ];
  // the posts and ropes that hold the ship to the quay
  for (const x of [-1.8, 8]) {
    parts.push({ shape: post(0.16, 0.2, 0.9, 8), color: '#5a3a24', at: [x, 0.45, -6.6] });
    const ropeEnd = [x < 0 ? 1.4 : 5.4, 0.7, -9.6];
    parts.push({
      shape: tube([[x, 0.7, -6.6], [(x + ropeEnd[0]) / 2, 0.2, -8.2], ropeEnd], 0.03, 6, 4),
      color: '#8a7050',
    });
  }
  set.add(paintedMesh(bake(parts)));
  set.add(makeShip({ length: 11, seed: 5 }), 3.6, -1, -11.5, 0.12);
  set.add(makeShip({ length: 13, sails: 2, seed: 8 }), 34, -1.4, -70, -0.4);
  const bushes = [
    [-4.6, -5.6, 1.2],
    [-6.4, -5.2, 1.35],
    [8.6, -5.4, 1.3],
    [10.2, -4.8, 1.1],
    [-10, -4.6, 1.2],
    [13, -5, 1.3],
  ];
  set.add(makeFlowerBushes(bushes, isDusk));
  const palms = [
    [-7.6, -6.2, 1],
    [-3.4, -6.3, 0.9],
    [9.4, -6.2, 1.05],
    [-13, -5.5, 1.1],
    [15, -5.5, 0.95],
  ];
  set.add(makeGrove(set.time, 'palm', isDusk ? TREE_COLORS.palmDusk : TREE_COLORS.palm, palms));
  if (isDusk) lightFaces(set, '#ffc4a0', 1.9);
}

/* ---------- Patman's terrace ---------- */
const TERRACE_RIGHT = 0.9; // metres: the paved terrace ends here, and the beach begins

function terraceParts() {
  const stone = '#f2dfc8';
  const parts = [
    { shape: box(30, 0.5, 11.1), color: '#b88a78', at: [TERRACE_RIGHT - 15, -0.27, -0.4] },
    { shape: box(12, 0.45, 5.4), color: stone, at: [-5, 5.1, -3.4] },
    { shape: box(12.4, 0.14, 5.8), color: '#c8963c', at: [-5, 5.38, -3.4] },
    {
      shape: new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      color: '#c05a58',
      at: [-5, 5.4, -3.4],
      size: [5.6, 1.7, 2.6],
    },
    ...balustradeParts({ from: -16, to: TERRACE_RIGHT, z: -5.6, color: stone }),
  ];
  for (const x of [-10.4, -5, 0.4]) {
    for (const z of [-5.6, -1.2]) {
      if (x === -5 && z === -1.2) continue; // it would stand right behind Patman
      parts.push({ shape: post(0.17, 0.21, 4.6, 12), color: stone, at: [x, 2.5, z] });
      parts.push({ shape: box(0.6, 0.24, 0.6), color: '#c8963c', at: [x, 4.8, z] });
      parts.push({ shape: box(0.56, 0.24, 0.56), color: stone, at: [x, 0.12, z] });
    }
  }
  return parts;
}

export const GARDEN_SETS = {
  garden(set) {
    nestanGarden(set, false);
  },
  gardenDusk(set) {
    nestanGarden(set, true);
  },
  gulanGarden(set) {
    quayGarden(set, false);
  },
  gulanGardenDusk(set) {
    quayGarden(set, true);
  },
  // a roofed terrace on the left, the beach on the right, and the sun setting over the sea between
  patmanTerrace(set) {
    set.outdoors('dusk', { sunTurn: -1.4 });
    lowerMountains(set);
    const heightAt = (x, z) => -0.03 - Math.max(0, -z - 3.4) * 0.17;
    const colorAt = (x, z, height) => (height < -0.75 ? '#8e7060' : '#d6b088');
    set.add(makeGround({ heightAt, colorAt }));
    set.add(
      makeFloor('flagstones', QUAY_STONES.dusk, {
        from: [-29, -6],
        to: [TERRACE_RIGHT, 5],
        size: 7,
      }),
    );
    addSea(set, { look: 'sunset', level: -0.85, heightAt });
    set.add(paintedMesh(bake(terraceParts())));
    set.add(
      makeFlowerBushes(
        [
          [-8.4, -4.8, 1.1],
          [-11.6, -4, 1.3],
        ],
        true,
      ),
    );
    set.add(
      makeGrove(set.time, 'palm', TREE_COLORS.palmDusk, [
        [10.5, -4.5, 1.1],
        [13.5, -6, 0.9],
      ]),
    );
    lightFaces(set, '#ffc8a4', 1.9);
  },
};
