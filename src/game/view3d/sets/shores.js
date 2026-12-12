/* The coast: beaches at sunset and at night, the headland and the open sea, the camp of tents on the sand, and the
   deck of the ship. The actors stand on dry sand at height 0; the beach runs down behind them into the sea, which
   reaches the horizon. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { smoothstep } from '../measure.js';
import { smoothNoise } from '../noise.js';
import { bake, mixColor, paintedMesh } from '../shapes.js';
import { makeTent } from './camp.js';
import { makeGround, patchwork } from './ground.js';
import { ball, lightFaces, lowerMountains, makeFlag, post, tube } from './parts.js';
import { addSea } from './sea.js';
import { buildShipDeck, makeShip } from './ships.js';

const SEA_LEVEL = -1; // metres

const SANDS = {
  day: {
    dry: '#dcc290',
    dryShade: '#c8aa76',
    wet: '#a8916a',
    under: '#7f8a6e',
    rock: '#7a6a5e',
    top: '#6a7a48',
  },
  sunset: {
    dry: '#d6b088',
    dryShade: '#b88e6e',
    wet: '#8e7060',
    under: '#5e5a5e',
    rock: '#4a3640',
    top: '#3e3a3a',
  },
  night: {
    dry: '#7e7c84',
    dryShade: '#6a6874',
    wet: '#4e5062',
    under: '#2c3448',
    rock: '#262434',
    top: '#24302e',
  },
};

/* The height of a beach: flat where the actors stand, sloping into the sea behind them, with headlands, each
   [x, z, radius, height] in metres, rising out of the water. */
function beachHeight(headlands, seed) {
  return (x, z) => {
    const slope = Math.max(0, -z - 5) * 0.11;
    const dunes = smoothstep(9, 25, Math.abs(x)) * smoothNoise(x / 7, z / 7, seed) * 0.8;
    let height = Math.max(-6, -slope + dunes * smoothstep(-12, -4, z));
    for (const [hillX, hillZ, radius, rise] of headlands) {
      const distance = Math.hypot(x - hillX, (z - hillZ) * 1.25) / radius;
      if (distance > 1.5) continue;
      const lumps = 0.75 + smoothNoise(x / 9, z / 9, seed + 3) * 0.5;
      height = Math.max(height, -3 + rise * smoothstep(1.5, 0.1, distance) ** 1.4 * lumps);
    }
    return height;
  };
}

function beachColor(sand, seed) {
  return (x, z, height) => {
    if (height > 1.2) {
      return mixColor(
        sand.rock,
        sand.top,
        smoothstep(2, 10, height) * smoothNoise(x / 6, z / 6, seed),
      );
    }
    if (height < SEA_LEVEL - 0.25) return sand.under;
    if (height < SEA_LEVEL + 0.3) {
      return mixColor(
        sand.wet,
        sand.dryShade,
        smoothstep(SEA_LEVEL - 0.1, SEA_LEVEL + 0.3, height),
      );
    }
    return patchwork(x, z, sand.dry, sand.dryShade, 5, seed);
  };
}

/* A beach and the sea.
   sky, sunTurn   as for StageSet.outdoors (a sunTurn near -1.5 puts the sun over the sea, behind the actors)
   look           one of SANDS and SEAS: 'day', 'sunset' or 'night'
   headlands      see beachHeight;  faceLight [color, strength] when the light is behind the actors */
function coast(set, { sky, sunTurn, look, headlands = [], faceLight, seed = 5 }) {
  set.outdoors(sky, sunTurn === undefined ? {} : { sunTurn });
  lowerMountains(set);
  const heightAt = beachHeight(headlands, seed);
  set.add(makeGround({ heightAt, colorAt: beachColor(SANDS[look], seed), reach: 220 }));
  addSea(set, { look, level: SEA_LEVEL, heightAt });
  if (faceLight) lightFaces(set, ...faceLight);
  return heightAt;
}

// a broad, dark umbrella pine leaning over the beach, as in the painting of the night shore
function makePine(colors = { trunk: '#2a2026', crown: '#1c2428', crownLight: '#2c3836' }) {
  const parts = [
    {
      shape: tube(
        [
          [0, 0, 0],
          [0.4, 3, 0],
          [0.2, 6, 0.2],
          [0.9, 8.5, 0],
        ],
        0.32,
        10,
        7,
      ),
      color: colors.trunk,
    },
    {
      shape: tube(
        [
          [0.3, 5.5, 0],
          [2.4, 7.4, 0.5],
        ],
        0.14,
        4,
        5,
      ),
      color: colors.trunk,
    },
  ];
  const random = rng(6);
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const reach = 1.6 + random() * 1.4;
    parts.push({
      shape: ball(1.4, 9),
      color: i % 3 ? colors.crown : colors.crownLight,
      at: [0.9 + Math.cos(angle) * reach, 9 + random() * 0.9, Math.sin(angle) * reach],
      size: [1.4, 0.55, 1.3],
    });
  }
  return paintedMesh(bake(parts));
}

// the striped tents of a camp on the sand, each with its pennant on a pole beside it
function seaCampTents(set, heightAt) {
  const tents = [
    [-8.5, -8, '#2c5aa0'],
    [5.5, -9.5, '#c42a2a'],
    [14, -7, '#2e7a4a'],
  ];
  for (const [x, z, color] of tents) {
    set.add(makeTent({ colors: [color], door: Math.PI / 2 }), x, heightAt(x, z), z, 0);
  }
  const poles = [];
  for (const [x, z, color] of [
    [-13, -6, '#e8b830'],
    [-2.5, -10, '#2c5aa0'],
    [1.5, -11, '#e8b830'],
    [10, -10, '#c42a2a'],
  ]) {
    poles.push({ shape: post(0.04, 0.05, 3.4, 5), color: '#5a3a24', at: [x, 1.7, z] });
    const flag = makeFlag(color, 0.9, 0.5);
    set.add(flag, x, 3.1, z);
  }
  set.add(paintedMesh(bake(poles)));
  // the golden carpet spread on the sand
  const carpet = paintedMesh(
    bake([
      { shape: new THREE.BoxGeometry(4.6, 0.03, 2.6), color: '#c89a2a', at: [0, 0.015, -2.2] },
      { shape: new THREE.BoxGeometry(4.2, 0.035, 2.2), color: '#e0b840', at: [0, 0.02, -2.2] },
      { shape: new THREE.BoxGeometry(3.2, 0.04, 1.2), color: '#a8322a', at: [0, 0.025, -2.2] },
    ]),
  );
  carpet.castShadow = false;
  set.add(carpet);
}

export const SHORE_SETS = {
  // the shore at sunset: a dark headland on the left, an island far off, the sun going down over the water
  shore(set) {
    coast(set, {
      sky: 'dusk',
      sunTurn: -1.45,
      look: 'sunset',
      headlands: [
        [-60, -48, 32, 16],
        [80, -230, 40, 9],
      ],
      faceLight: ['#ffc8a0', 1.7],
    });
  },
  // the duel by the sea, when no other backdrop is named
  sea(set) {
    coast(set, {
      sky: 'dusk',
      sunTurn: -1.6,
      look: 'sunset',
      seed: 9,
      headlands: [[70, -60, 36, 12]],
      faceLight: ['#ffc8a0', 1.7],
    });
  },
  // the beach by night, the moon over the sea and a pine against it
  shoreNight(set) {
    coast(set, {
      sky: 'night',
      sunTurn: -1.3,
      look: 'night',
      seed: 7,
      headlands: [[90, -200, 40, 8]],
    });
    lightFaces(set, '#b0c0f0', 1.5);
    set.add(makePine(), -8.6, 0, -7.5);
  },
  seaCliff(set) {
    coast(set, {
      sky: 'dusk',
      sunTurn: -1.5,
      look: 'sunset',
      seed: 3,
      headlands: [
        [-34, -26, 22, 18],
        [70, -210, 40, 9],
      ],
      faceLight: ['#ffc8a0', 1.7],
    });
  },
  // the same headland, with a boat far out on the water
  seaBoat(set) {
    SHORE_SETS.seaCliff(set);
    set.add(makeShip({ length: 9, seed: 4 }), 38, SEA_LEVEL, -120, -0.3);
  },
  // nothing but the sea, a ship under sail and a far coast
  seaOpen(set) {
    set.outdoors('sea');
    lowerMountains(set);
    addSea(set, { look: 'day', level: SEA_LEVEL, near: 40 });
    set.add(makeShip({ length: 16, sails: 2, seed: 2 }), 14, SEA_LEVEL, -60, 0.5);
  },
  // the camp by the sea: striped tents, pennants, and a golden carpet on the sand
  seaCamp(set) {
    const heightAt = coast(set, {
      sky: 'sea',
      look: 'day',
      seed: 11,
      headlands: [[-90, -160, 40, 10]],
    });
    seaCampTents(set, heightAt);
    set.add(makeShip({ length: 12, seed: 6 }), -30, SEA_LEVEL, -60, 0.2);
  },
  shipDeck(set) {
    buildShipDeck(set);
  },
};
