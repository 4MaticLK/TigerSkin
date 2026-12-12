/* Avtandil's own room in Arabia, by night, where he writes his will before he rides away. */
import * as THREE from 'three';
import { archPanel, arcade, wallParts } from './arches.js';
import { carpet, couch, shelfParts } from './furniture.js';
import { armourStand, chest } from './treasure.js';
import { candle, dust, lightShaft } from './lights.js';
import { paintBoards, paintedTexture } from './patterns.js';
import { roomMesh } from './roomPaint.js';
import { roomShell } from './roomParts.js';
import { faceLight, hangLamps, sideWallParts } from './staging.js';
import { openView } from './views.js';

const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);
const cylinder = (top, bottom, height, sides = 8) =>
  new THREE.CylinderGeometry(top, bottom, height, sides);

/* ---------- Avtandil's room ----------
   A knight's room, small and plain: rough plaster over stone, dark timbers, one narrow window with the moon in it. To
   the left the table where he writes his will by candlelight; behind him his arms; to the right his bed and a chest. */
export function avtandilRoom(set) {
  const back = -3.9;
  const side = 8;
  const height = 4;
  const colors = {
    wall: '#b08a68',
    frame: '#6a5444',
    reveal: '#8a7060',
    niche: '#4a382e',
    wood: '#5a3822',
  };
  set.indoors({
    air: '#120a0a',
    skylight: '#7a6a88',
    groundlight: '#4a3024',
    strength: 0.75,
    key: { color: '#a8bcf8', strength: 1.5, from: [8, 9, -13] },
  });
  faceLight(set, { color: '#ffc080', strength: 1.15, from: [-7, 3, 8] });
  const window = { x: 1.7, width: 1.1, spring: 2.5, sill: 1.35, kind: 'horseshoe' };
  const door = { x: -6.6, width: 1.3, spring: 2.0, kind: 'round' };
  const parts = wallParts({
    wall: { left: -side, right: side, height, thickness: 0.7 },
    openings: [window, door],
    colors,
    at: [0, 0, back],
  });
  parts.push({ shape: archPanel(door), color: colors.wood, at: [0, 0, back - 0.3] });
  for (const bandY of [0.5, 1.7]) {
    parts.push({ shape: box(1.2, 0.08, 0.06), color: '#2a2220', at: [door.x, bandY, back - 0.26] });
  }
  for (const barX of [-0.2, 0.2]) {
    parts.push({
      shape: cylinder(0.02, 0.02, 2, 5),
      color: '#2a2220',
      at: [1.7 + barX, 2.2, back - 0.35],
    });
  }
  for (const wallSide of [-1, 1]) {
    const niches = arcade({
      count: 2,
      pitch: 3.4,
      width: 1.2,
      spring: 1.9,
      sill: 0.9,
      kind: 'round',
    });
    parts.push(
      ...sideWallParts({ side: wallSide, wallX: side, from: back, to: 7, height, niches, colors }),
    );
  }
  for (const x of [-7.8, -4.6, -0.6, 3.4, 7.8]) {
    parts.push({
      shape: box(0.26, height, 0.2),
      color: colors.wood,
      at: [x, height / 2, back + 0.08],
    });
    parts.push({ shape: box(0.26, 0.3, 11), color: colors.wood, at: [x, height - 0.15, 1.4] });
  }
  parts.push({ shape: box(16, 0.26, 0.24), color: colors.wood, at: [0, 3.5, back + 0.1] });
  parts.push(...hangingArms(-2.5, 2.2, back + 0.12));
  parts.push(...writingTable(-4.5, -1.9, colors.wood));
  parts.push(...shelfParts(5.6, 2.1, back + 0.2, 2, 8));
  set.add(roomMesh(parts, { darkFrom: 1.8, darkTo: 4.2, dark: 0.45 }));

  set.add(candle(0.26), -4.9, 0.8, -1.95);
  set.add(candle(0.16, 2), -3.75, 0.8, -2.15);
  set.add(
    couch({ width: 2.4, depth: 1.1, wood: colors.wood, cloth: '#7a3a2a', cushions: ['#d8c8a0'] }),
    5.4,
    0,
    -3,
  );
  set.add(chest({ width: 1.0, color: '#6a4426', band: '#8a8a84' }), 2.9, 0, -3.2, -0.1);
  set.add(armourStand({ metal: '#a8acb0', cloth: '#b8862c' }), 0.4, 0, -3.1, 0.2);
  const floor = paintedTexture(512, 512, paintBoards({ wood: '#7a5436' }), { repeat: [4, 3] });
  const ceiling = paintedTexture(256, 256, paintBoards({ wood: '#4a3020' }), { repeat: [4, 3] });
  roomShell(set, {
    size: { left: -side, right: side, back, front: 8 },
    floor,
    ceiling,
    ceilingHeight: height,
  });
  const rugColors = {
    field: '#8a3a26',
    border: '#2e3a4a',
    medallion: '#c89a44',
    accent: '#e0b068',
    pale: '#e8d8b0',
  };
  set.add(carpet(6.4, 2.8, rugColors, 5), -0.2, 0, 0.2);
  openView(set, 'night', { from: back - 0.8, trees: 10 });
  set.lamp(-4.4, 1.7, -1.3, { strength: 11, reach: 9, flicker: 0.16 });
  set.lamp(4.6, 2.6, -1.2, { strength: 5, reach: 7 });
  hangLamps(set, [[4.6, -1.7]], { ceiling: height, drop: 1.5, glass: '#ffb050', size: 0.7 });
  set.add(
    lightShaft([1.7, 2.9, back], [0.2, 0, back + 4.2], {
      width: 1.1,
      color: '#b8c8ff',
      strength: 0.2,
    }),
  );
  set.add(dust([0.8, 1.5, -2], [2.4, 2.8, 3], { count: 40, color: '#c8d4ff' }));
}

// a round shield over two crossed swords, on the wall at (x, y)
function hangingArms(x, y, z) {
  const parts = [];
  for (const lean of [-1, 1]) {
    const turn = [0, 0, lean * 0.8];
    const along = (distance, rise) => [
      x - Math.sin(lean * 0.8) * distance,
      y + Math.cos(0.8) * distance + rise,
      z,
    ];
    parts.push({ shape: box(0.07, 1.7, 0.02), color: '#c8ccd0', at: along(0.1, 0), turn });
    parts.push({ shape: box(0.34, 0.06, 0.05), color: '#d9a441', at: along(-0.76, 0), turn });
    parts.push({
      shape: cylinder(0.03, 0.03, 0.24, 6),
      color: '#5a2a1a',
      at: along(-0.9, 0),
      turn,
    });
  }
  const facing = [Math.PI / 2, 0, 0];
  parts.push({
    shape: cylinder(0.5, 0.5, 0.08, 20),
    color: '#d9a441',
    at: [x, y, z + 0.08],
    turn: facing,
  });
  parts.push({
    shape: cylinder(0.44, 0.44, 0.1, 20),
    color: '#8e2b22',
    at: [x, y, z + 0.09],
    turn: facing,
  });
  parts.push({
    shape: cylinder(0.06, 0.16, 0.14, 12),
    color: '#d9a441',
    at: [x, y, z + 0.16],
    turn: facing,
  });
  return parts;
}

// the table with his will on it: a long written sheet, a pen in its pot, a stool
function writingTable(x, z, wood) {
  const parts = [
    { shape: box(1.9, 0.08, 0.8), color: wood, at: [x, 0.76, z] },
    {
      shape: box(0.9, 0.012, 0.42),
      color: '#f2e6c6',
      at: [x + 0.1, 0.81, z + 0.1],
      turn: [0, 0.1, 0],
    },
    {
      shape: cylinder(0.035, 0.035, 0.46, 8),
      color: '#e0d0a8',
      at: [x + 0.55, 0.83, z + 0.06],
      turn: [1.57, 0, 0.1],
    },
    { shape: cylinder(0.05, 0.06, 0.09, 8), color: '#1e1e2e', at: [x + 0.8, 0.84, z - 0.05] },
    {
      shape: cylinder(0.005, 0.012, 0.34, 4),
      color: '#f2f2ea',
      at: [x + 0.84, 1.0, z - 0.05],
      turn: [0, 0, -0.3],
    },
    { shape: cylinder(0.26, 0.26, 0.07, 12), color: wood, at: [x + 0.2, 0.46, z - 0.75] },
  ];
  for (let line = 0; line < 4; line++) {
    parts.push({
      shape: box(0.66, 0.004, 0.02),
      color: '#4a3020',
      at: [x + 0.06, 0.82, z - 0.02 + line * 0.08],
      turn: [0, 0.1, 0],
    });
  }
  for (const legX of [-0.85, 0.85]) {
    for (const legZ of [-0.3, 0.3]) {
      parts.push({ shape: box(0.09, 0.74, 0.09), color: wood, at: [x + legX, 0.37, z + legZ] });
    }
  }
  for (const legX of [0.05, 0.35]) {
    parts.push({
      shape: cylinder(0.03, 0.04, 0.44, 6),
      color: wood,
      at: [x + legX, 0.22, z - 0.75],
    });
  }
  return parts;
}
