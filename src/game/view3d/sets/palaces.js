/* The great halls of day, where kings hold court: King Rostevan's hall in Arabia (gold and crimson, arches onto a
   garden), King Parsadan's in India (green and gold, lobed arches, lattice screens), Pridon's by the sea (white and grey
   stone, horseshoe arches) and the court of the king of the seas at Gulansharo (an open court round a pool).
   The houses of the vizier and of Patman are in houses.js. */
import * as THREE from 'three';
import { arcade, wallParts } from './arches.js';
import { carpet, cushionParts, ewerParts, throne } from './furniture.js';
import {
  paintCoffers,
  paintLattice,
  paintSlabs,
  paintStarTiles,
  paintedTexture,
  surfaceMaterial,
} from './patterns.js';
import { roomMesh } from './roomPaint.js';
import { bandParts, columnParts, corniceParts, daisParts, roomShell } from './roomParts.js';
import { dado, hangLamps, shaftsThrough, sideWallParts, turnedPart } from './staging.js';
import { openView } from './views.js';

/* ---------- King Rostevan's hall, Arabia ----------
   A long hall: five tall pointed arches in the back wall open on a garden of cypresses and orange trees; slim
   Persian columns stand before the piers; the throne on a dais to the right; a crimson carpet across the stage;
   gilded coffers above. The warm light of the garden comes in through the arches. */
function rostevanHall(set) {
  const colors = {
    wall: '#e3c48e',
    frame: '#d9a441',
    reveal: '#a83a2c',
    column: '#efe0c0',
    trim: '#c8962e',
    crimson: '#8e2222',
  };
  set.indoors({
    air: '#3a2418',
    skylight: '#ffe8c0',
    groundlight: '#6a3a24',
    strength: 1.7,
    key: { color: '#ffe0ac', strength: 2.2, from: [-7, 12, 10] },
  });
  const back = -6.5;
  const arches = arcade({ count: 5, pitch: 3.8, width: 2.5, spring: 3.6, kind: 'pointed' });
  const parts = wallParts({
    wall: { left: -13, right: 13, height: 8.5, thickness: 0.6 },
    openings: arches,
    colors,
    at: [0, 0, back],
  });
  parts.push(
    ...corniceParts({
      left: -13,
      right: 13,
      y: 7.4,
      z: back,
      colors: ['#d9a441', '#a83a2c', '#efe0c0'],
    }),
  );
  parts.push(
    ...bandParts({
      left: -13,
      right: 13,
      y: 6.2,
      z: back,
      height: 0.5,
      reach: 0.05,
      color: colors.crimson,
    }),
  );
  for (const pier of [-1.9, 1.9, -5.7, 5.7, -9.5, 9.5]) {
    parts.push(
      ...columnParts({
        x: pier,
        z: back + 0.55,
        height: 5.4,
        radius: 0.2,
        manner: 'persian',
        color: colors.column,
        trim: colors.trim,
      }),
    );
  }
  // the side walls: blind arches in crimson
  for (const side of [-1, 1]) {
    const niches = arcade({
      count: 4,
      pitch: 3.8,
      width: 2.0,
      spring: 3.2,
      kind: 'pointed',
      sill: 0.9,
    });
    parts.push(
      ...sideWallParts({ side, wallX: 13, from: back, to: 12, height: 8.5, niches, colors }),
    );
    const cornice = corniceParts({
      left: back,
      right: 12,
      y: 7.4,
      z: 0,
      colors: ['#d9a441', '#a83a2c'],
    });
    parts.push(...cornice.map(part => turnedPart(part, side)));
  }
  // the dais and the throne, to the right of the middle, behind the king's place
  parts.push(
    ...daisParts({
      x: 3.6,
      z: -3.9,
      width: 3.4,
      depth: 2.4,
      steps: 2,
      rise: 0.18,
      color: colors.crimson,
      edge: '#d9a441',
    }),
  );
  parts.push(...cushionParts(2.4, -3.0, '#2a6a6a', { y: 0.36 }));
  parts.push(...cushionParts(4.8, -3.0, '#e0a040', { y: 0.36 }));
  parts.push(...ewerParts(5.0, 0.36, -4.6));
  set.add(roomMesh(parts));
  set.add(throne({ wood: '#7a2a24', cloth: '#b8323a' }), 3.6, 0.36, -4.3);
  // floor, ceiling and carpet
  const floor = paintedTexture(
    512,
    512,
    paintSlabs({ colorA: '#e8d6b4', colorB: '#c8a27c', joint: '#8a6a4a' }),
    {
      repeat: [6.5, 5],
    },
  );
  const ceiling = paintedTexture(
    512,
    512,
    paintCoffers({ frame: '#6a2a1c', panel: '#a83a2c', gilt: '#e8b84a' }),
    {
      repeat: [6, 5],
    },
  );
  roomShell(set, {
    size: { left: -13, right: 13, back, front: 12 },
    floor,
    ceiling,
    ceilingHeight: 8.5,
  });
  const rug = carpet(11, 4.2, {
    field: '#9a1e22',
    border: '#2a2a5a',
    medallion: '#1e3a6a',
    accent: '#e0b048',
    pale: '#f0dcb0',
  });
  set.add(rug, -0.5, 0, 0.2);
  dado(set, {
    left: -13,
    right: 13,
    z: back + 0.01,
    height: 0.9,
    tiles: paintedTexture(
      256,
      256,
      paintStarTiles({ ground: '#1e5a6a', star: '#e8d6a8', dot: '#a83a2c' }),
    ),
  });
  // the garden outside, and its light
  openView(set, 'arabia', { from: back - 0.6 });
  hangLamps(
    set,
    [-3.8, 0, 3.8].map(x => [x, -3.2]),
    { ceiling: 8.5, drop: 3.6, glass: '#ffb050' },
  );
  set.lamp(-3.8, 4.4, -2.8, { color: '#ffb860', strength: 6, reach: 9 });
  set.lamp(3.6, 3.2, -2.2, { color: '#ffc070', strength: 7, reach: 9 });
  shaftsThrough(set, [-7.6, -3.8, 0, 3.8, 7.6], {
    top: 5.2,
    wall: back,
    reach: 5,
    color: '#ffe0a0',
  });
}

/* ---------- King Parsadan's hall, India ----------
   A hall of audience open on a garden: the back is a colonnade of slender bracketed columns carrying lobed arches, with
   a long water channel running away through the garden beyond. Above the arches a band of pierced lattice lets in a
   speckled light. The throne stands on a platform under a gilt canopy with a little dome. Green, ivory and gold. */
function parsadanHall(set) {
  const colors = {
    wall: '#e6e4c8',
    frame: '#c8a040',
    reveal: '#3e7a4a',
    niche: '#2f6a46',
    column: '#f0ecd8',
    trim: '#c8a040',
    green: '#2f6a46',
  };
  set.indoors({
    air: '#1e2a1c',
    skylight: '#f4f6dc',
    groundlight: '#3a5a34',
    strength: 1.8,
    key: { color: '#fff4d6', strength: 2.0, from: [8, 13, 9] },
  });
  const back = -7;
  const arches = arcade({ count: 7, pitch: 2.8, width: 2.3, spring: 3.0, kind: 'lobed' });
  const windows = arcade({
    count: 8,
    pitch: 2.8,
    width: 1.8,
    spring: 6.85,
    sill: 5.25,
    kind: 'square',
  });
  const parts = wallParts({
    wall: { left: -12, right: 12, height: 8, thickness: 0.4 },
    openings: [...arches, ...windows],
    colors,
    at: [0, 0, back],
    band: 0.12,
  });
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 2.8;
    parts.push(
      ...columnParts({
        x,
        z: back + 0.3,
        height: 4.1,
        radius: 0.16,
        manner: 'indian',
        color: colors.column,
        trim: colors.trim,
      }),
    );
  }
  // the lattice band over the arches: its windows are cut through, a lattice panel is set in each (below)
  parts.push(
    ...bandParts({
      left: -12,
      right: 12,
      y: 4.95,
      z: back,
      height: 0.3,
      reach: 0.12,
      color: colors.green,
    }),
  );
  parts.push(
    ...bandParts({
      left: -12,
      right: 12,
      y: 7.2,
      z: back,
      height: 0.24,
      reach: 0.18,
      color: colors.frame,
    }),
  );
  // a chhajja: the deep sloping eave of Indian halls, carried on the brackets of the columns
  parts.push({
    shape: new THREE.BoxGeometry(24, 0.1, 1.0),
    color: colors.green,
    at: [0, 4.6, back + 0.5],
    turn: [0.18, 0, 0],
  });
  for (const side of [-1, 1]) {
    const niches = arcade({
      count: 4,
      pitch: 3.6,
      width: 1.8,
      spring: 2.6,
      kind: 'lobed',
      sill: 0.6,
    });
    parts.push(
      ...sideWallParts({ side, wallX: 12, from: back, to: 12, height: 8, niches, colors }),
    );
  }
  parts.push(...throneCanopy(-2.6 + 5.2, -4.4, colors));
  set.add(roomMesh(parts));
  set.add(
    throne({ wood: '#2f6a46', cloth: '#e8d8a0', gold: '#d9a441', backKind: 'lobed' }),
    2.6,
    0.5,
    -4.6,
  );
  latticeBand(set, back);
  const floor = paintedTexture(
    512,
    512,
    paintSlabs({ colorA: '#efeadc', colorB: '#cfd8be', joint: '#7a8a6a', slabs: 2 }),
    {
      repeat: [6, 5],
    },
  );
  const ceiling = paintedTexture(
    512,
    512,
    paintCoffers({ frame: '#24503a', panel: '#3e7a4a', gilt: '#e0b84a', coffers: 2 }),
    {
      repeat: [6, 5],
    },
  );
  roomShell(set, {
    size: { left: -12, right: 12, back, front: 12 },
    floor,
    ceiling,
    ceilingHeight: 8,
  });
  const rug = carpet(
    9,
    3.6,
    {
      field: '#e8dcb8',
      border: '#2f6a46',
      medallion: '#b8402a',
      accent: '#3e7a4a',
      pale: '#f6eed8',
    },
    4,
  );
  set.add(rug, -0.6, 0, 0.1);
  waterChannel(set, back);
  openView(set, 'india', { from: back - 0.4 });
  hangLamps(
    set,
    [
      [-4.2, -3.6],
      [0, -3.6],
      [5, -1.5],
    ],
    { ceiling: 8, drop: 3.8, glass: '#c8f0a0', size: 0.9 },
  );
  set.lamp(-1, 4, -2.5, { color: '#fff0c0', strength: 5, reach: 10, flicker: 0.04 });
  shaftsThrough(set, [-5.6, 0, 5.6], {
    top: 6.2,
    wall: back,
    reach: 5.5,
    color: '#f8ffd8',
    strength: 0.12,
    width: 2.2,
  });
}

// a raised platform under four gilt posts and a little dome, for the throne at (x, z)
function throneCanopy(x, z, colors) {
  const parts = daisParts({
    x,
    z,
    width: 3.0,
    depth: 2.4,
    steps: 2,
    rise: 0.25,
    color: colors.green,
    edge: colors.frame,
  });
  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) {
      parts.push(
        ...columnParts({
          x: x + sideX * 1.3,
          z: z + sideZ * 1.0,
          height: 3.4,
          radius: 0.08,
          manner: 'indian',
          color: colors.frame,
          trim: colors.green,
        }),
      );
    }
  }
  parts.push({ shape: new THREE.BoxGeometry(3.2, 0.2, 2.6), color: colors.frame, at: [x, 3.6, z] });
  parts.push({
    shape: new THREE.BoxGeometry(3.6, 0.08, 3.0),
    color: colors.green,
    at: [x, 3.74, z],
  });
  parts.push({
    shape: new THREE.SphereGeometry(1.0, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    color: '#f0ecd8',
    at: [x, 3.78, z],
    size: [1, 1.1, 0.9],
  });
  parts.push({ shape: new THREE.ConeGeometry(0.12, 0.6, 8), color: colors.frame, at: [x, 5.1, z] });
  return parts;
}

// windows of pierced stone above the arcade, and the speckled light they let in
function latticeBand(set, back) {
  const texture = paintedTexture(
    128,
    128,
    paintLattice({ color: '#e6e4c8', kind: 'diamond', holes: 5 }),
  );
  const material = surfaceMaterial(texture, { isSeeThrough: true });
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 2.8;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.6), material);
    panel.position.set(x, 6.05, back + 0.02);
    set.scene.add(panel);
  }
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 2.0),
    new THREE.MeshBasicMaterial({ color: '#f8f8e0', fog: false }),
  );
  wall.position.set(0, 6.05, back - 0.5);
  set.scene.add(wall);
}

// a narrow channel of water running away from the arcade through the garden, with jets along it
function waterChannel(set, back) {
  const parts = [
    { shape: new THREE.BoxGeometry(1.8, 0.2, 22), color: '#e6e4c8', at: [0, 0.05, back - 12] },
    { shape: new THREE.BoxGeometry(1.3, 0.21, 22), color: '#3f8aa0', at: [0, 0.06, back - 12] },
  ];
  for (let i = 0; i < 6; i++) {
    parts.push({
      shape: new THREE.ConeGeometry(0.06, 0.6, 5),
      color: '#cfeef0',
      at: [0, 0.45, back - 3 - i * 3.5],
    });
  }
  set.add(roomMesh(parts));
}

export const PALACE_SETS = {
  hall: rostevanHall,
  indiaHall: parsadanHall,
};
