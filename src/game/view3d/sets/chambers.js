/* Rooms by night: the princess's chamber in India, Avtandil's own room in Arabia, and the Chachnagir's bedroom above the
   sea, where a duel is fought. The moon comes in from behind, lamps and candles light the people. */
import * as THREE from 'three';
import { avtandilRoom } from './avtandilRoom.js';
import { bake, clothMaterial, mixColor } from '../shapes.js';
import { archFrame, arcade, archReveal, archedWall, latticeFor } from './arches.js';
import {
  canopyBed,
  carpet,
  curtain,
  cushionParts,
  ewerParts,
  foldingScreen,
  fruitParts,
  lowTable,
} from './furniture.js';
import { brazier, candle, dust, lightShaft } from './lights.js';
import { paintBoards, paintFlowerNet, paintSlabs, paintedTexture } from './patterns.js';
import { patternedWall, roomMesh } from './roomPaint.js';
import { bandParts, columnParts, corniceParts, roomShell } from './roomParts.js';
import { faceLight, hangLamps, sideWallParts } from './staging.js';
import { openView } from './views.js';

const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);
const cylinder = (top, bottom, height, sides = 8) =>
  new THREE.CylinderGeometry(top, bottom, height, sides);

/* ---------- the princess's chamber ----------
   India by night: walls of deep blue painted with a golden net of flowers, a canopied bed, and in the middle a bay of
   three lobed arches, its lower half closed with pierced marble, through which the moon lays a pattern on the floor. */
function princessChamber(set) {
  const back = -5;
  const side = 9.5;
  const height = 5.2;
  const colors = {
    wall: '#4a4a86',
    frame: '#e0b860',
    reveal: '#c8a8c0',
    niche: '#2a2a58',
    marble: '#e8dcea',
    rose: '#b85a80',
  };
  set.indoors({
    air: '#100e24',
    skylight: '#8c8ad0',
    groundlight: '#4a3050',
    strength: 0.95,
    key: { color: '#b4c8ff', strength: 1.7, from: [3, 9, -15] },
  });
  faceLight(set, { color: '#ffcf9c', strength: 1.1 });
  const bay = [-1.9, 0.6, 3.1].map(x => ({ x, width: 2.0, spring: 2.5, kind: 'lobed' }));
  const net = {
    ground: colors.wall,
    net: '#c09a58',
    flower: '#d88aa8',
    heart: '#f0d890',
    leaf: '#5a8a8a',
  };
  const wallShape = archedWall({ left: -side, right: side, height, thickness: 0.4, openings: bay });
  set.add(
    patternedWall(wallShape, paintedTexture(256, 256, paintFlowerNet(net)), 1.1, { dark: 0.5 }),
    0,
    0,
    back,
  );

  const parts = [];
  for (const arch of bay) {
    parts.push({ shape: archFrame(arch, 0.12), color: colors.frame, at: [0, 0, back] });
    parts.push({ shape: archReveal(arch, 0.4), color: colors.reveal, at: [0, 0, back] });
    const screen = { x: arch.x, width: 1.96, spring: 1.15, kind: 'square' };
    parts.push({
      shape: latticeFor(screen, 0.19, 0.045),
      color: colors.marble,
      at: [0, 0, back - 0.2],
    });
    parts.push({
      shape: box(1.98, 0.09, 0.14),
      color: colors.marble,
      at: [arch.x, 1.18, back - 0.2],
    });
  }
  for (const x of [-3.15, -0.65, 1.85, 4.35]) {
    parts.push(
      ...columnParts({
        x,
        z: back + 0.25,
        height: 3.1,
        radius: 0.12,
        manner: 'indian',
        color: colors.marble,
        trim: colors.frame,
      }),
    );
  }
  parts.push({
    shape: box(8.4, 0.09, 0.9),
    color: colors.rose,
    at: [0.6, 3.95, back + 0.4],
    turn: [0.22, 0, 0],
  });
  parts.push(
    ...bandParts({
      left: -side,
      right: side,
      y: 0.35,
      z: back,
      height: 0.7,
      reach: 0.05,
      color: colors.marble,
    }),
  );
  parts.push(
    ...bandParts({
      left: -side,
      right: side,
      y: 4.5,
      z: back,
      height: 0.22,
      reach: 0.12,
      color: colors.frame,
    }),
  );
  for (const wallSide of [-1, 1]) {
    const niches = arcade({
      count: 3,
      pitch: 3,
      width: 1.5,
      spring: 2.2,
      sill: 0.8,
      kind: 'lobed',
    });
    parts.push(
      ...sideWallParts({ side: wallSide, wallX: side, from: back, to: 8, height, niches, colors }),
    );
  }
  set.add(roomMesh(parts, { dark: 0.5 }));

  set.add(
    canopyBed({ width: 2.7, depth: 1.7, wood: '#6a3a4a', cloth: '#7a2a5a', curtain: '#e0a8c0' }),
    -5.4,
    0,
    -3.4,
    0.15,
  );
  set.add(brazier(1), 5.6, 0, -3.4);
  set.add(mirrorTable(colors), 7.2, 0, -3.6, -0.4);
  set.add(
    roomMesh([...cushionParts(-0.5, 0, colors.rose), ...cushionParts(0.4, 0.25, '#3a8a8a')]),
    3,
    0,
    -3.5,
  );
  set.add(
    curtain({ width: 1.8, height: 3.7, color: '#d8a0c4', folds: 6, drawn: 0.55, sway: 0.16 }),
    -2.7,
    0,
    back + 0.7,
  );
  set.add(
    curtain({
      width: 1.8,
      height: 3.7,
      color: '#d8a0c4',
      folds: 6,
      drawn: 0.55,
      sway: 0.16,
      beat: 2,
    }),
    4.4,
    0,
    back + 0.7,
  );

  const slabs = paintSlabs({ colorA: '#d8ccdc', colorB: '#a894b8', joint: '#5a4a70', slabs: 2 });
  const floor = paintedTexture(256, 256, slabs, { repeat: [8, 6] });
  const ceiling = paintedTexture(256, 256, paintFlowerNet({ ...net, ground: '#34265a' }), {
    repeat: [9, 7],
  });
  roomShell(set, {
    size: { left: -side, right: side, back, front: 9 },
    floor,
    ceiling,
    ceilingHeight: height,
  });
  const rugColors = {
    field: '#7a2a56',
    border: '#2a2a60',
    medallion: '#d8a050',
    accent: '#e8a0bc',
    pale: '#f0dcd0',
  };
  set.add(carpet(8.4, 3.4, rugColors, 14), 0, 0, 0.1);
  openView(set, 'night', { from: back - 0.5, trees: 18 });
  hangLamps(
    set,
    [
      [-3, -2.2],
      [3.8, -2.4],
    ],
    { ceiling: height, drop: 2.1, glass: '#ffb868', size: 0.85 },
  );
  set.lamp(-3, 2.9, -1.6, { strength: 8, reach: 8 });
  set.lamp(3.8, 2.8, -1.8, { strength: 8, reach: 8 });
  set.lamp(5.6, 1.4, -2.9, { color: '#ff9a4a', strength: 5, reach: 5, flicker: 0.2 });
  for (const arch of bay) {
    const shaft = { width: 1.5, color: '#b8c8ff', strength: 0.16 };
    set.add(lightShaft([arch.x, 3.2, back], [arch.x - 0.7, 0, back + 4], shaft));
  }
  set.add(dust([0.4, 1.7, -2.8], [6, 3, 3], { count: 70, color: '#c8d4ff' }));
}

// a low dressing table with a round mirror, and little flasks
function mirrorTable({ frame, rose }) {
  return roomMesh([
    { shape: box(1.2, 0.5, 0.5), color: '#6a3a4a', at: [0, 0.25, 0] },
    { shape: box(1.26, 0.05, 0.56), color: frame, at: [0, 0.52, 0] },
    {
      shape: cylinder(0.42, 0.42, 0.05, 20),
      color: frame,
      at: [0, 1.05, -0.12],
      turn: [1.42, 0, 0],
    },
    {
      shape: cylinder(0.36, 0.36, 0.06, 20),
      color: '#b8d0e8',
      at: [0, 1.05, -0.11],
      turn: [1.42, 0, 0],
    },
    ...ewerParts(-0.42, 0.54, 0, rose, 0.3),
    ...ewerParts(0.42, 0.54, 0.05, '#3a8a8a', 0.24),
  ]);
}

/* ---------- the Chachnagir's bedroom ----------
   Plum silk and dark wood high above the sea: the whole right half of the back wall is open on a balcony with the moon
   on the water, and the night wind moves the curtains. A disordered bed to the left, wine on a table. The middle of the
   floor is bare for the duel. */
function chachnagirRoom(set) {
  const camera = { left: -9.2, right: 9.2, back: -2.6, front: 7.4, top: 4.6 };
  set.giveRoom({ left: -6, right: 6, back: -1.6, front: 4.2, camera }); // clear of the bed and the table
  const back = -5.2;
  const side = 10;
  const height = 5.2;
  const colors = {
    wall: '#6a2c50',
    frame: '#c8923c',
    reveal: '#8a4a5a',
    niche: '#341428',
    wood: '#4a241c',
  };
  set.indoors({
    air: '#0e0816',
    skylight: '#7a74b4',
    groundlight: '#44243a',
    strength: 0.85,
    key: { color: '#b4ccff', strength: 2.0, from: [9, 9, -14] },
  });
  faceLight(set, { color: '#ffc48c', strength: 1.15 });
  const balcony = { x: 4, width: 4.4, spring: 2.4, kind: 'pointed' };
  const slit = { x: -1, width: 0.9, spring: 2.5, sill: 1.1, kind: 'pointed' };
  const silk = {
    ground: colors.wall,
    net: '#9a4a5c',
    flower: '#c8823c',
    heart: '#4a1a3a',
    leaf: '#8a3a56',
  };
  const wallShape = archedWall({
    left: -side,
    right: side,
    height,
    thickness: 0.6,
    openings: [balcony, slit],
  });
  set.add(
    patternedWall(wallShape, paintedTexture(256, 256, paintFlowerNet(silk)), 0.9, { dark: 0.5 }),
    0,
    0,
    back,
  );
  const parts = [];
  for (const opening of [balcony, slit]) {
    parts.push({ shape: archFrame(opening, 0.2), color: colors.frame, at: [0, 0, back] });
    parts.push({ shape: archReveal(opening, 0.6), color: colors.reveal, at: [0, 0, back] });
  }
  parts.push({ shape: latticeFor(slit, 0.18, 0.04), color: colors.wood, at: [0, 0, back - 0.3] });
  parts.push(
    ...corniceParts({
      left: -side,
      right: side,
      y: 4.5,
      z: back,
      rows: 3,
      cell: 0.4,
      colors: [colors.frame, colors.wood, colors.wall],
    }),
  );
  parts.push(
    ...bandParts({
      left: -side,
      right: 1.6,
      y: 0.45,
      z: back,
      height: 0.9,
      reach: 0.05,
      color: colors.wood,
    }),
  );
  parts.push(
    ...bandParts({
      left: 6.4,
      right: side,
      y: 0.45,
      z: back,
      height: 0.9,
      reach: 0.05,
      color: colors.wood,
    }),
  );
  for (const wallSide of [-1, 1]) {
    const niches = arcade({
      count: 3,
      pitch: 3.2,
      width: 1.4,
      spring: 2.2,
      sill: 0.8,
      kind: 'pointed',
    });
    parts.push(
      ...sideWallParts({ side: wallSide, wallX: side, from: back, to: 8, height, niches, colors }),
    );
  }
  parts.push({ shape: box(9, 0.14, 0.3), color: '#8a7a98', at: [4, 0.95, back - 2.4] });
  for (let x = 0; x <= 8; x += 0.5) {
    parts.push({
      shape: cylinder(0.05, 0.07, 0.9, 6),
      color: '#8a7a98',
      at: [x, 0.45, back - 2.4],
    });
  }
  set.add(roomMesh(parts, { dark: 0.45 }));

  set.add(
    canopyBed({ width: 3.2, depth: 1.9, wood: colors.wood, cloth: '#8a2438', curtain: '#8a3a6a' }),
    -5,
    0,
    -3.6,
    0.12,
  );
  set.add(fallenSheet(), -3.4, 0, -2.2);
  set.add(
    lowTable({
      radius: 0.5,
      wood: colors.wood,
      top: [...ewerParts(-0.15, 0, 0, '#c8923c', 0.45), ...fruitParts(0.2, 0, 0, 7)],
    }),
    -1.6,
    0,
    -3.5,
  );
  set.add(candle(0.2), -1.5, 0.42, -3.2);
  set.add(foldingScreen({ panels: 3, frame: colors.wood, lattice: '#8a5a34' }), 8.3, 0, -3.8, -0.3);
  const wind = { width: 2.2, height: 4.2, color: '#b8688c', folds: 7, drawn: 0.5, sway: 0.4 };
  set.add(curtain(wind), 2.7, 0, back + 0.7);
  set.add(curtain({ ...wind, beat: 1.5 }), 6.9, 0, back + 0.7);

  const slabs = paintSlabs({ colorA: '#b89ab0', colorB: '#6a4a66', joint: '#2a1830' });
  const floor = paintedTexture(512, 512, slabs, { repeat: [5, 4] });
  const ceiling = paintedTexture(256, 256, paintBoards({ wood: '#3a1c1c' }), { repeat: [5, 4] });
  roomShell(set, {
    size: { left: -side, right: side, back, front: 8 },
    floor,
    ceiling,
    ceilingHeight: height,
    frontWall: { pattern: paintedTexture(256, 256, paintFlowerNet(silk)), every: 0.9, height },
  });
  const rugColors = {
    field: '#5a1a30',
    border: '#241a3a',
    medallion: '#b87a34',
    accent: '#c85a5a',
    pale: '#e0c8a8',
  };
  set.add(carpet(8.6, 3.4, rugColors, 17), -0.4, 0, 0.1);
  openView(set, 'seaNight', { from: back - 0.6, to: back - 2.6, isPaved: true, trees: 0 });
  hangLamps(
    set,
    [
      [-3.6, -1.9],
      [1.2, -3],
    ],
    { ceiling: height, drop: 2.1, glass: '#ff9a4a', size: 0.9 },
  );
  set.lamp(-3.6, 2.9, -1.3, { color: '#ffa858', strength: 11, reach: 9 });
  set.lamp(1.2, 2.9, -2, { color: '#ffa858', strength: 7, reach: 8 });
  set.add(
    lightShaft([4, 3.6, back], [2, 0, back + 5], { width: 3.2, color: '#b8ccff', strength: 0.2 }),
  );
  set.add(dust([3, 1.8, -2.6], [4, 3.4, 4], { count: 70, color: '#c8d8ff' }));
}

// a sheet dragged from the bed when he jumped up, lying over the floor in folds
function fallenSheet() {
  const sheet = new THREE.PlaneGeometry(1.8, 1.1, 24, 14);
  sheet.rotateX(-Math.PI / 2);
  const points = sheet.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i);
    const z = points.getZ(i);
    const fold = Math.sin(x * 6 + z * 3) * 0.05 + Math.sin(z * 9 - x * 2) * 0.03;
    points.setXYZ(i, x + Math.sin(z * 3) * 0.18, 0.09 + fold, z + Math.sin(x * 2) * 0.12);
  }
  sheet.computeVertexNormals();
  const mesh = new THREE.Mesh(
    bake([{ shape: sheet, color: mixColor('#e8d8e0', '#8a3a6a', 0.25) }]),
    clothMaterial,
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export const CHAMBER_SETS = {
  chamber: princessChamber,
  avtChamber: avtandilRoom,
  chachChamber: chachnagirRoom,
};
