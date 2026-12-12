/* Rich houses by day: the vizier Sograt's study in Arabia, and Patman's house above the harbour of Gulansharo, which is
   also seen by night. */
import * as THREE from 'three';
import { mixColor } from '../shapes.js';
import { archFrame, archPanel, arcade, archedWall, latticeFor, wallParts } from './arches.js';
import {
  bolsterParts,
  carpet,
  couch,
  curtain,
  cushionParts,
  ewerParts,
  foldingScreen,
  fruitParts,
  lowTable,
  shelfParts,
  writingDesk,
} from './furniture.js';
import { candle, dust } from './lights.js';
import {
  paintBoards,
  paintFlowerNet,
  paintSlabs,
  paintStainedGlass,
  paintStarTiles,
  paintedTexture,
} from './patterns.js';
import { patternedWall, roomMesh } from './roomPaint.js';
import { bandParts, columnParts, corniceParts, roomShell } from './roomParts.js';
import {
  dado,
  faceLight,
  hangLamps,
  shaftsThrough,
  sideWallParts,
  windowsBehind,
} from './staging.js';
import { openView } from './views.js';

const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);

/* ---------- the vizier's study ----------
   A low, warm room of ochre plaster and dark wood: a wall of niches full of books to the right, a wide lattice window
   with a divan under it to the left, a writing desk. The sun comes through a window behind the audience and lays the
   pattern of its lattice over the floor and the books. */
function vizierStudy(set) {
  const back = -4.8;
  const side = 9.5;
  const height = 4.6;
  const colors = {
    wall: '#d9b878',
    frame: '#7a4a28',
    reveal: '#a8763c',
    niche: '#7c5230',
    wood: '#6a4026',
    olive: '#6c7038',
  };
  const sun = [-10, 10, 13];
  set.indoors({
    air: '#2a1c10',
    skylight: '#ffe9c0',
    groundlight: '#6a4a2a',
    strength: 1.35,
    key: { color: '#ffdc98', strength: 2.6, from: sun },
  });
  windowsBehind(set, sun, [
    { x: -3.4, width: 2.6, spring: 2.9, sill: -0.8, kind: 'pointed' },
    { x: 0.3, width: 2.6, spring: 2.9, sill: -0.8, kind: 'pointed' },
    { x: 4, width: 2.6, spring: 2.9, sill: -0.8, kind: 'pointed' },
  ]);
  faceLight(set, { color: '#ffe0b0', strength: 1.0, from: [4, 5, 9] });

  const bay = { x: -3.6, width: 4.2, spring: 2.9, sill: 0.95, kind: 'square' };
  const shelves = [];
  for (const sill of [0.9, 2.2]) {
    for (const x of [1.2, 2.8, 4.4, 6]) {
      shelves.push({ x, width: 1.15, spring: sill + 0.7, sill, kind: 'keel' });
    }
  }
  const parts = wallParts({
    wall: { left: -side, right: side, height, thickness: 0.5 },
    openings: [bay, ...shelves],
    colors,
    at: [0, 0, back],
    band: 0.09,
  });
  shelves.forEach((shelf, i) => {
    parts.push({ shape: archPanel(shelf), color: colors.niche, at: [0, 0, back - 0.45] });
    if (i % 3 === 1) parts.push(...ewerParts(shelf.x, shelf.sill, back - 0.2, '#3a8a8a', 0.55));
    else parts.push(...shelfParts(shelf.x, shelf.sill + 0.02, back - 0.22, 1.1, i + 2));
  });
  parts.push({ shape: latticeFor(bay, 0.2, 0.04), color: colors.wood, at: [0, 0, back - 0.15] });
  for (const x of [-5, -3.6, -2.2]) {
    parts.push({ shape: box(0.1, 2, 0.14), color: colors.wood, at: [x, 1.9, back - 0.1] });
  }
  parts.push(
    ...bandParts({
      left: -side,
      right: side,
      y: 3.75,
      z: back,
      height: 0.36,
      reach: 0.06,
      color: colors.olive,
    }),
  );
  parts.push(
    ...bandParts({
      left: -side,
      right: side,
      y: 0.75,
      z: back,
      height: 0.08,
      reach: 0.1,
      color: colors.wood,
    }),
  );
  for (const wallSide of [-1, 1]) {
    const niches = arcade({ count: 3, pitch: 3, width: 1.5, spring: 2.1, sill: 0.8, kind: 'keel' });
    parts.push(
      ...sideWallParts({ side: wallSide, wallX: side, from: back, to: 8, height, niches, colors }),
    );
  }
  for (let x = -9; x <= 9; x += 1.5) {
    parts.push({ shape: box(0.24, 0.3, 13), color: colors.wood, at: [x, height - 0.15, 1.6] });
  }
  parts.push(
    ...divanParts(-3.6, back + 0.6, 4.6, colors.olive, [
      '#a83a2c',
      '#2a6a6a',
      '#d89a3a',
      '#a83a2c',
    ]),
  );
  set.add(roomMesh(parts, { darkFrom: 2.4, darkTo: 5, dark: 0.55 }));

  const desk = writingDesk({ wood: colors.wood });
  set.add(desk, 4.6, 0, -2.7, -0.2);
  set.add(roomMesh(cushionParts(0, 0, '#a83a2c', { size: 0.8 })), 4.8, 0, -3.5);
  set.add(candle(0.2), 5.3, 0, -2.5);
  set.add(
    lowTable({
      wood: colors.wood,
      top: [...ewerParts(-0.15, 0, 0), ...fruitParts(0.15, 0, 0.08, 4)],
    }),
    -4,
    0,
    -2.6,
  );
  const floor = paintedTexture(512, 512, paintBoards({ wood: '#9a6a3e' }), { repeat: [4, 3] });
  const ceiling = paintedTexture(256, 256, paintBoards({ wood: '#5a3a22' }), { repeat: [4, 3] });
  roomShell(set, {
    size: { left: -side, right: side, back, front: 9 },
    floor,
    ceiling,
    ceilingHeight: height,
  });
  const rugColors = {
    field: '#6c7038',
    border: '#7a2a20',
    medallion: '#c8923a',
    accent: '#e8c878',
    pale: '#efe0b4',
  };
  set.add(carpet(8, 3.4, rugColors, 6), 0.1, 0, 0);
  openView(set, 'arabia', { from: back - 0.6 });
  shaftsThrough(set, [-4.4, -2.8], {
    top: 2.9,
    wall: back,
    reach: 2.6,
    color: '#ffe6a8',
    strength: 0.2,
    width: 1.5,
  });
}

// a seat along a wall: a long box with a mattress, a bolster at the back and cushions; x is its middle
function divanParts(x, z, width, cloth, cushionColors) {
  const parts = [
    { shape: box(width, 0.36, 1.0), color: mixColor(cloth, '#1a0e08', 0.45), at: [x, 0.18, z] },
    { shape: box(width - 0.06, 0.14, 0.98), color: cloth, at: [x, 0.43, z] },
    ...bolsterParts(x, 0.66, z - 0.32, width - 0.4, mixColor(cloth, '#000000', 0.2)),
  ];
  cushionColors.forEach((color, i) => {
    const cushionX = x + ((i + 0.5) / cushionColors.length - 0.5) * width;
    parts.push(...cushionParts(cushionX, z - 0.05, color, { size: 0.62, y: 0.5, turn: i }));
  });
  return parts;
}

/* ---------- Patman's house ----------
   The house of the richest merchant of the sea kingdom: walls of rose plaster painted with a net of flowers, a wide
   arch onto a balcony over the harbour between two windows of coloured glass, a couch, a table of fruit, silk from
   every country. By night the same room has the moon on the water, lit lamps and a warmer, closer light. */
const BY_DAY = {
  ground: '#e6c8b0',
  net: '#c88a6a',
  flower: '#b8485a',
  view: 'gulan',
  air: '#3a2620',
  skylight: '#fff0dc',
  groundlight: '#8a5a4a',
  strength: 1.75,
  key: { color: '#ffeccc', strength: 2.0, from: [-8, 11, 11] },
  glass: 1,
};
const BY_NIGHT = {
  ground: '#b88478',
  net: '#8a5450',
  flower: '#a03a52',
  view: 'seaNight',
  air: '#140c18',
  skylight: '#8a7ab0',
  groundlight: '#4a2a34',
  strength: 0.85,
  key: { color: '#a8bcf4', strength: 0.9, from: [2, 7, -13] },
  glass: 0.3,
};

function patmanHouse(set, look) {
  const isNight = look === BY_NIGHT;
  const back = -5.4;
  const side = 11;
  const height = 5.4;
  const colors = { frame: '#2a7a78', gold: '#d9a441', wood: '#6a3a2c', tile: '#1f6a74' };
  set.indoors(look);
  const balcony = { x: 0.6, width: 4.4, spring: 2.5, kind: 'keel' };
  const windows = [-4.8, 6].map(x => ({ x, width: 2.6, spring: 2.3, sill: 0.9, kind: 'keel' }));
  const openings = [balcony, ...windows];
  const net = {
    ground: look.ground,
    net: look.net,
    flower: look.flower,
    heart: '#e8c060',
    leaf: '#5a7a4a',
  };
  const wallShape = archedWall({ left: -side, right: side, height, thickness: 0.5, openings });
  const wall = patternedWall(wallShape, paintedTexture(256, 256, paintFlowerNet(net)), 1.3, {
    dark: 0.6,
  });
  set.add(wall, 0, 0, back);
  const parts = [];
  for (const opening of openings) {
    parts.push({ shape: archFrame(opening, 0.2), color: colors.frame, at: [0, 0, back] });
  }
  for (const x of [-1.75, 2.95]) {
    parts.push(
      ...columnParts({
        x,
        z: back + 0.35,
        height: 3,
        radius: 0.13,
        manner: 'arab',
        color: '#f2e6d0',
        trim: colors.gold,
      }),
    );
  }
  parts.push(
    ...corniceParts({
      left: -side,
      right: side,
      y: height - 0.6,
      z: back,
      rows: 2,
      colors: [colors.gold, colors.frame],
    }),
  );
  const plaster = {
    wall: look.ground,
    frame: colors.frame,
    reveal: look.net,
    niche: mixColor(look.net, '#000000', 0.35),
  };
  for (const wallSide of [-1, 1]) {
    const niches = arcade({
      count: 3,
      pitch: 3.4,
      width: 1.5,
      spring: 2.1,
      sill: 0.9,
      kind: 'keel',
    });
    parts.push(
      ...sideWallParts({
        side: wallSide,
        wallX: side,
        from: back,
        to: 8,
        height,
        niches,
        colors: plaster,
      }),
    );
  }
  parts.push(...balconyRail(balcony, back - 2, colors));
  parts.push(...silkBales(8.2, -3.8));
  set.add(roomMesh(parts, { dark: 0.6 }));
  stainedWindows(set, windows, back, look.glass);

  set.add(couch({ width: 3.2, cloth: '#8e2b4a', wood: colors.wood }), -4.4, 0, -3.2, 0.12);
  const feast = [
    ...fruitParts(-0.2, 0, 0, 3),
    ...fruitParts(0.22, 0, 0.12, 8),
    ...ewerParts(0.1, 0, -0.25, '#d9a441', 0.42),
  ];
  set.add(lowTable({ radius: 0.6, wood: colors.wood, top: feast }), -2.1, 0, -2.5);
  set.add(
    foldingScreen({ panels: 4, frame: colors.wood, lattice: '#b8804a' }),
    5.4,
    0,
    -3.9,
    -0.15,
  );
  set.add(
    curtain({ width: 1.5, height: 3.9, color: '#c8607a', folds: 5, drawn: 0.5, sway: 0.1 }),
    -1.5,
    0,
    back + 0.75,
  );
  set.add(
    curtain({
      width: 1.5,
      height: 3.9,
      color: '#c8607a',
      folds: 5,
      drawn: 0.5,
      sway: 0.1,
      beat: 2,
    }),
    3.6,
    0,
    back + 0.75,
  );

  const slabs = paintSlabs({ colorA: '#f0e0cc', colorB: '#c89a84', joint: '#8a6050' });
  const floor = paintedTexture(512, 512, slabs, { repeat: [6, 4] });
  const ceiling = paintedTexture(256, 256, paintBoards({ wood: '#7a4a34' }), { repeat: [5, 4] });
  roomShell(set, {
    size: { left: -side, right: side, back, front: 9 },
    floor,
    ceiling,
    ceilingHeight: height,
  });
  const rugColors = {
    field: '#1f5a6a',
    border: '#8e2b4a',
    medallion: '#e0a040',
    accent: '#e8889a',
    pale: '#f2e2c4',
  };
  set.add(carpet(9, 3.6, rugColors, 12), 0, 0, 0.1);
  const tiles = paintStarTiles({
    ground: '#f0e2cc',
    star: colors.tile,
    line: '#c89a5a',
    dot: '#b8485a',
  });
  for (const [left, right] of [
    [-side, -1.8],
    [3, side],
  ]) {
    dado(set, {
      left,
      right,
      z: back + 0.015,
      height: 0.75,
      tiles: paintedTexture(128, 128, tiles),
    });
  }
  openView(set, look.view, { from: back - 0.5, to: back - 2.2, isPaved: true, trees: 0 });
  if (isNight) lightPatmanByNight(set, height);
  else lightPatmanByDay(set, back, height);
}

function lightPatmanByDay(set, back, height) {
  faceLight(set, { color: '#fff0d8', strength: 0.7, from: [5, 4, 9] });
  shaftsThrough(set, [0.6], {
    top: 3.8,
    wall: back,
    reach: 4,
    color: '#fff0c8',
    strength: 0.14,
    width: 3,
  });
  hangLamps(
    set,
    [
      [-4, -2.4],
      [4.4, -2.4],
    ],
    { ceiling: height, drop: 2.2, glass: '#ffc890', size: 0.8 },
  );
}

function lightPatmanByNight(set, height) {
  faceLight(set, { color: '#ffc890', strength: 1.15, from: [-4, 3, 9] });
  hangLamps(
    set,
    [
      [-4.2, -2],
      [0.8, -2.6],
      [4.6, -2.2],
    ],
    { ceiling: height, drop: 2.2, glass: '#ffb050', size: 0.85 },
  );
  set.lamp(-4.2, 2.9, -1.4, { strength: 10, reach: 8 });
  set.lamp(0.8, 2.9, -1.6, { strength: 8, reach: 8 });
  set.lamp(4.6, 2.9, -1.5, { strength: 9, reach: 8 });
  set.add(candle(0.2, 2), -2.1, 0.42, -2.2);
  set.add(dust([0, 2, -1.5], [9, 3, 3], { count: 50, color: '#ffce90' }));
}

// sashes of coloured glass that glow with the light outside; brightness 1 by day, less by night
function stainedWindows(set, windows, back, brightness) {
  const panes = ['#d84a4a', '#e8b040', '#3a9a8a', '#3a6ac8', '#e8e0c0', '#c85a9a'];
  const dimmed = panes.map(color => mixColor('#0c0a18', color, brightness));
  const glass = paintedTexture(256, 256, paintStainedGlass({ panes: dimmed, lead: '#2a1810' }), {
    repeat: [0.45, 0.45],
  });
  for (const opening of windows) {
    const panel = new THREE.Mesh(
      archPanel(opening),
      new THREE.MeshBasicMaterial({ map: glass, fog: false }),
    );
    panel.position.z = back - 0.2;
    set.scene.add(panel);
  }
}

function balconyRail(balcony, z, { gold, frame }) {
  const parts = [{ shape: box(12, 0.12, 0.24), color: '#f2e6d0', at: [balcony.x, 0.95, z] }];
  for (let x = balcony.x - 6; x <= balcony.x + 6; x += 0.4) {
    parts.push({
      shape: new THREE.CylinderGeometry(0.05, 0.08, 0.9, 6),
      color: '#f2e6d0',
      at: [x, 0.45, z],
    });
  }
  for (const side of [-1, 1]) {
    const x = balcony.x + side * 1.7;
    parts.push({
      shape: new THREE.CylinderGeometry(0.28, 0.2, 0.45, 10),
      color: frame,
      at: [x, 0.22, z + 0.6],
    });
    parts.push({
      shape: new THREE.IcosahedronGeometry(0.5, 1),
      color: '#4a7a3a',
      at: [x, 0.95, z + 0.6],
    });
    for (let i = 0; i < 5; i++) {
      const angle = i * 2.4;
      const at = [
        x + Math.cos(angle) * 0.4,
        0.8 + i * 0.1,
        z + 0.6 + Math.abs(Math.sin(angle)) * 0.4,
      ];
      parts.push({
        shape: new THREE.SphereGeometry(0.07, 6, 5),
        color: i % 2 ? '#e8902a' : gold,
        at,
      });
    }
  }
  return parts;
}

// rolls of silk from every country, stacked against the wall
function silkBales(x, z) {
  const bales = [
    '#c8607a',
    '#2a7a78',
    '#e0a040',
    '#6a3a7a',
    '#e8dcc0',
    '#a83a2c',
    '#3a5a8a',
    '#d9a441',
    '#4a7a3a',
  ];
  return bales.map((color, i) => {
    const row = i < 4 ? 0 : i < 7 ? 1 : 2;
    const place = i - [0, 4, 7][row];
    const at = [x + (place - (3 - row) / 2) * 0.46, 0.22 + row * 0.38, z + (i % 3) * 0.06];
    return {
      shape: new THREE.CylinderGeometry(0.22, 0.22, 1.5, 10),
      color,
      at,
      turn: [Math.PI / 2, 0, 0],
    };
  });
}

export const HOUSE_SETS = {
  vizierHouse: vizierStudy,
  patmanHall: set => patmanHouse(set, BY_DAY),
  patmanNight: set => patmanHouse(set, BY_NIGHT),
};
