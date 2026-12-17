/* Open country: the places of the duels on the road (THEMES in paint.js), and the plains, reed beds and camps of the
   story. Each is wide, open land: the actors stand on a worn track, the middle ground is clear, trees and reeds keep
   to the sides and the back, and the mountains of the sky close the horizon. */
import { rng } from '../../engine/core.js';
import { TREE_COLORS, REED_COLORS, makeGrove, makeReedBed } from './plants.js';
import { lightFaces } from './parts.js';
import { openLand } from './openLand.js';
import { makeRiders } from './crowds.js';
import { makeTentRow, makeCampfire, makeBannerLine, makeTent } from './camp.js';

/* The colours of the land of each place, as `landscape` in stageSet.js wants them. */
const LANDS = {
  green: {
    grass: ['#6f8a45', '#7f9a50', '#5c7a3a'],
    light: '#b8c470',
    dark: '#3e5a2a',
    path: '#c9b184',
    pathDark: '#8a7448',
    water: '#4f8a98',
    waterLight: '#9cc8c4',
    bank: '#7a6a48',
    tree: ['#5c7a3a', '#7f9a50', '#6a8a44'],
    trunk: '#5a3f28',
    flowers: ['#d8465a', '#f2e6c8', '#e0a63a'],
  },
  dry: {
    grass: ['#a8955a', '#b8a468', '#8f7f48'],
    light: '#d8c68a',
    dark: '#6a5a34',
    path: '#d8c094',
    pathDark: '#9a8058',
    water: '#5f8a90',
    waterLight: '#a8c8c0',
    bank: '#8a7a58',
    tree: ['#5a6a3a', '#6f7f44', '#7a8a4a'],
    trunk: '#5a4430',
  },
  dusk: {
    grass: ['#5a5a3a', '#6a6440', '#4a4a34'],
    light: '#a8865a',
    dark: '#2e2a24',
    path: '#a88a68',
    pathDark: '#6a5040',
    water: '#4a4a6a',
    waterLight: '#a8789a',
    bank: '#5a4a3a',
    tree: ['#3a4434', '#4a5038', '#56583c'],
    trunk: '#3a2820',
    flowers: ['#c84a4a', '#e8b878'],
  },
  night: {
    grass: ['#3a4a44', '#44564c', '#34423c'],
    light: '#6a7c7a',
    dark: '#1e2628',
    path: '#7a7a78',
    pathDark: '#4a4a50',
    water: '#2a3a5a',
    waterLight: '#6a7aa8',
    bank: '#3a3a40',
    tree: ['#263830', '#2e443a', '#385044'],
    trunk: '#2a2420',
  },
  india: {
    grass: ['#6f9a48', '#86aa52', '#5c8a3c'],
    light: '#c8cc74',
    dark: '#3a5a2a',
    path: '#d4a874',
    pathDark: '#a07048',
    water: '#4f8a98',
    waterLight: '#9cc8c4',
    bank: '#8a6a48',
    tree: ['#4a7a3a', '#6a9a48', '#5a8a40'],
    trunk: '#5a3f28',
    flowers: ['#e86a3a', '#f2d24a', '#e84a6a'],
  },
  // trodden, sandy earth before a southern city, with green only in patches
  indiaRoad: {
    grass: ['#b88a58', '#c49a66', '#a8804e'],
    light: '#dcb880',
    dark: '#7a5a34',
    path: '#d8b484',
    pathDark: '#a07850',
    water: '#4f8a98',
    waterLight: '#9cc8c4',
    bank: '#8a6a48',
    tree: ['#4a7a3a', '#6a9a48', '#5a8a40'],
    trunk: '#5a3f28',
  },
  steppe: {
    grass: ['#b0a060', '#c0ae6c', '#988a50'],
    light: '#e0cc8a',
    dark: '#7a6a3e',
    path: '#d8c49a',
    pathDark: '#a08a60',
    water: '#5f8a90',
    waterLight: '#a8c8c0',
    bank: '#8a7a58',
    tree: ['#6a7444', '#7a844a', '#8a944e'],
    trunk: '#5a4430',
  },
  reeds: {
    grass: ['#8a8a4a', '#9a9a54', '#767a40'],
    light: '#c8c07a',
    dark: '#4e5430',
    path: '#c8b088',
    pathDark: '#8a7450',
    water: '#4f7a80',
    waterLight: '#9cc0b8',
    bank: '#6a6440',
    tree: ['#5a6a3a', '#6a7a40', '#7a8a48'],
    trunk: '#5a4430',
  },
};

// a worn track across the stage, in map pixels from its middle (10 to the metre)
const TRACK = [
  [-900, 30],
  [-300, 8],
  [0, 4],
  [300, 10],
  [900, -40],
];

/* Trees in loose clumps behind and beside the stage, never between it and the camera, and never in the clear ground
   just behind the actors. In map pixels. */
function scatterClumps(seed, count, { nearest = 160, sideClear = 260 } = {}) {
  const random = rng(seed);
  const trees = [];
  for (let clump = 0; clump < count; clump++) {
    const side = random() < 0.5 ? -1 : 1;
    const isBeside = random() < 0.45;
    const x = isBeside ? side * (sideClear + random() * 500) : (random() - 0.5) * 1800;
    const y = isBeside ? -random() * 300 + 60 : -nearest - 80 - random() * 500;
    const members = 1 + Math.floor(random() * 4);
    for (let i = 0; i < members; i++) {
      trees.push({
        x: x + (random() - 0.5) * 90,
        y: y + (random() - 0.5) * 60,
        r: 24 + random() * 22,
      });
    }
  }
  return trees;
}

// cypresses or poplars standing in a few rows far behind, as in the painted themes
function farCypresses(seed, count) {
  const random = rng(seed);
  const places = [];
  for (let i = 0; i < count; i++) {
    const x = (random() - 0.5) * 140;
    const z = -40 - random() * 50;
    places.push([x, z, 1 + random() * 0.6]);
  }
  return places;
}

/* Open land around the stage.
   land     one of LANDS     sky   one of SKIES        trees   clumps of trees (a number) or a list in map pixels
   cypress  how many dark cypresses stand far off       sunTurn see StageSet.outdoors; faceLight a fill [color, strength] */
export function openCountry(
  set,
  {
    land,
    sky,
    seed = 11,
    trees = 10,
    cypress = 0,
    hills = 3,
    sunTurn,
    faceLight,
    paths = [TRACK],
    extra = {},
  },
) {
  set.outdoors(sky, sunTurn === undefined ? {} : { sunTurn });
  const treeList = typeof trees === 'number' ? scatterClumps(seed, trees) : trees;
  const ground = openLand(
    set,
    { seed, pal: LANDS[land], paths, trees: treeList, ...extra },
    { hills },
  );
  const heightAt = (x, z) => ground.heightAt(x * 10, z * 10);
  if (cypress) {
    set.add(
      makeGrove(set.time, 'cypress', TREE_COLORS.cypress, farCypresses(seed, cypress), heightAt),
    );
  }
  if (faceLight) lightFaces(set, ...faceLight);
  return heightAt;
}

// the clearing between the reeds: the fighters stay out of them, and the camera too, or they would hide the fight
const AMONG_REEDS = { back: -3, camera: { left: -8.5, right: 8.5, back: -4.6 } };

// reeds along the back of the stage and down both sides, leaving the stage and the camera's side open
function reedsAround(set, heightAt, colors, { count = 900, back = -5, seed = 7 } = {}) {
  const keepClear = (x, z) => z > back && Math.abs(x) < 9;
  const area = { left: -45, right: 45, back: -32, front: 6 };
  set.add(makeReedBed(set.time, colors, area, { count, seed, heightAt, keepClear }));
}

/* Pridon's hunters, spread along the far side of their ring in twos and threes, facing the game inside it. */
function huntersInARing(heightAt) {
  const random = rng(671);
  const hunters = [];
  for (let angle = -1.05; angle < 1.05; angle += 0.045 + random() * 0.05) {
    const distance = 44 + random() * 9;
    const x = Math.sin(angle) * distance * 1.25;
    const z = -Math.cos(angle) * distance + 4;
    const isLookingRight = x < 0;
    const turn = (isLookingRight ? 0 : Math.PI) + (random() - 0.5) * 0.9;
    hunters.push({ x, y: heightAt(x, z), z, turn });
  }
  return hunters;
}

export const WILD_SETS = {
  // morning meadow under the mountains: the first duels
  dawn(set) {
    openCountry(set, { land: 'green', sky: 'dawn', seed: 11, trees: 14, cypress: 10, hills: 3 });
  },
  // a high, dusty road in full day
  road(set) {
    openCountry(set, { land: 'dry', sky: 'day', seed: 23, trees: 4, cypress: 14, hills: 5 });
  },
  // sunset: the sun low behind the fighters, a warm fill on their faces
  dusk(set) {
    openCountry(set, {
      land: 'dusk',
      sky: 'dusk',
      seed: 31,
      trees: 6,
      cypress: 12,
      hills: 4,
      sunTurn: -1.25,
      faceLight: ['#ffb27a', 1.6],
    });
  },
  // a moonlit night: the moon behind the camera lights the faces
  night(set) {
    openCountry(set, { land: 'night', sky: 'night', seed: 41, trees: 8, cypress: 10, hills: 4 });
    lightFaces(set, '#a8b8e8', 1.3);
  },
  india(set) {
    const heightAt = openCountry(set, {
      land: 'india',
      sky: 'india',
      seed: 53,
      trees: 6,
      cypress: 0,
      hills: 3,
    });
    const random = rng(5);
    const palms = [];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      palms.push([side * (9 + random() * 40), -6 - random() * 40, 0.8 + random() * 0.5]);
    }
    set.add(makeGrove(set.time, 'palm', TREE_COLORS.palm, palms, heightAt));
  },
  steppe(set) {
    openCountry(set, { land: 'steppe', sky: 'steppe', seed: 61, trees: 0, hills: 2 });
  },
  // where the king's men ring the game in: far lines of riders and banners on the plain
  huntRing(set) {
    const heightAt = openCountry(set, {
      land: 'steppe',
      sky: 'steppe',
      seed: 67,
      trees: 0,
      hills: 2,
    });
    set.add(
      makeBannerLine({
        from: [-70, -60],
        to: [70, -55],
        count: 26,
        heightAt,
        colors: ['#f2ead8', '#3a5aa8'],
      }),
    );
    set.add(makeRiders(huntersInARing(heightAt), { seed: 67 }));
  },
  reeds(set) {
    set.giveRoom(AMONG_REEDS);
    const heightAt = openCountry(set, {
      land: 'reeds',
      sky: 'steppe',
      seed: 71,
      trees: 3,
      hills: 2,
    });
    reedsAround(set, heightAt, REED_COLORS.summer);
  },
  // reeds late in the day, the sun low and red behind them
  reedsLate(set) {
    set.giveRoom(AMONG_REEDS);
    const heightAt = openCountry(set, {
      land: 'reeds',
      sky: 'dusk',
      seed: 73,
      trees: 3,
      cypress: 8,
      hills: 2,
      sunTurn: -1.4,
      faceLight: ['#ffc08a', 1.5],
    });
    reedsAround(set, heightAt, REED_COLORS.autumn, { seed: 9 });
  },
  // the army's camp at night: tents with lanterns, two fires lighting the faces
  campNight(set) {
    set.giveRoom({ back: -3.8 }); // a fire burns at the left
    const heightAt = openCountry(set, {
      land: 'night',
      sky: 'night',
      seed: 79,
      trees: 4,
      cypress: 6,
      hills: 2,
    });
    set.add(
      makeTentRow({ heightAt, from: -34, to: 34, depth: -17, seed: 3, isNight: true, spacing: 9 }),
    );
    set.add(makeCampfire(), -5.5, 0, -5);
    set.add(makeCampfire(), 8, 0, -9);
    lightFaces(set, '#ffb070', 0.6, [2, 3, 9]);
  },
  // the host gathered on a meadow: a royal tent, rows of banners and spears
  meadowHost(set) {
    const heightAt = openCountry(set, {
      land: 'dry',
      sky: 'day',
      seed: 83,
      trees: 4,
      cypress: 10,
      hills: 3,
    });
    set.add(
      makeTent({ colors: ['#e8b830', '#c8442c'], size: 1.2 }),
      -12,
      heightAt(-12, -15),
      -15,
      0.5,
    );
    set.add(
      makeBannerLine({
        from: [4, -14],
        to: [40, -22],
        count: 14,
        heightAt,
        colors: ['#c8302c', '#e8d8b0'],
      }),
    );
    set.add(
      makeBannerLine({
        from: [6, -19],
        to: [44, -28],
        count: 12,
        heightAt,
        colors: ['#c8302c', '#e8d8b0'],
      }),
    );
  },
};
