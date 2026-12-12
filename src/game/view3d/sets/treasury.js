/* The treasury of the devis, under their cave: a low vault of rough stone with heavy ribs, its arches opening on more
   vaults in the dark. Gold, pearls and jewels lie in heaps, chests stand open, and three suits of armour wait to the
   right. Torches on the piers give the light, and the gold throws it back. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { arcade, archPanel, archedWall } from './arches.js';
import { ewerParts } from './furniture.js';
import { armourStand, chest, goldHeap } from './treasure.js';
import { dust, glow, wallTorch } from './lights.js';
import { paintStone, paintedTexture } from './patterns.js';
import { patternedWall, roomMesh } from './roomPaint.js';
import { columnParts, roomShell } from './roomParts.js';
import { faceLight } from './staging.js';

const BACK = -5.6;
const SIDE = 11;
const HEIGHT = 5.6;
const STONE = { color: '#8a7460', mortar: '#3a2c24', rows: 5, across: 3 };
const PIERS = [-7.2, -2.4, 2.4, 7.2];
const DIM = { darkFrom: 1.6, darkTo: 5.2, dark: 0.4 }; // the paint of everything here, see roomMaterial

function devisTreasury(set) {
  set.indoors({
    air: '#140c08',
    skylight: '#a88a68',
    groundlight: '#6a4a20',
    strength: 0.95,
    key: { color: '#ffc478', strength: 1.5, from: [-7, 8, 8] },
  });
  faceLight(set, { color: '#ffd090', strength: 0.75, from: [6, 4, 8] });
  const openings = arcade({ count: 5, pitch: 4.8, width: 3, spring: 1.9, kind: 'round' });
  stoneWalls(set, openings);
  const parts = [];
  for (const opening of openings) {
    // the dark at the end of the vaults behind
    const panel = archPanel({ ...opening, width: 3.6 });
    parts.push({ shape: panel, color: '#1c120c', at: [0, 0, BACK - 2.4] });
  }
  const pier = { z: BACK + 0.5, height: 2.6, radius: 0.42, manner: 'georgian' };
  for (const x of PIERS) {
    parts.push(...columnParts({ x, ...pier, color: '#9a846c', trim: '#7a6450' }), ...vaultRib(x));
  }
  parts.push(
    ...pearlHeap(-0.6, -3.7, 0.75),
    ...pearlHeap(7.6, -2.6, 0.6),
    ...ewerParts(-5.6, 0, -2.1, '#e0b040', 0.7),
    ...ewerParts(1.5, 0, -2.6, '#c8d0d4', 0.55),
    ...leaningSwords(-7.2, BACK + 1.05),
  );
  set.add(roomMesh(parts, DIM));
  heapTheGold(set);
  placeChestsAndArmour(set);

  const floor = paintStone({ ...STONE, color: '#6e5a48', rows: 4, across: 4, seed: 8 });
  const ceiling = paintStone({ ...STONE, color: '#5a4638' });
  roomShell(set, {
    size: { left: -SIDE, right: SIDE, back: BACK, front: 8 },
    floor: paintedTexture(512, 512, floor, { repeat: [5, 4] }),
    ceiling: paintedTexture(256, 256, ceiling, { repeat: [7, 5] }),
    ceilingHeight: HEIGHT,
  });
  PIERS.forEach((x, i) => {
    set.add(wallTorch(i * 1.9), x, 2.0, BACK + 0.95);
    const strength = Math.abs(x) < 3 ? 14 : 12;
    set.lamp(x, 2.6, -3.6, { color: '#ffa04a', strength, reach: 8.5, flicker: 0.2 });
  });
  set.add(dust([0, 1.6, -2], [14, 3, 4], { count: 90, color: '#ffd890' }));
}

function stoneWalls(set, openings) {
  const stone = paintedTexture(512, 512, paintStone(STONE));
  const back = archedWall({
    left: -SIDE,
    right: SIDE,
    height: HEIGHT,
    thickness: 0.9,
    openings,
  });
  set.add(patternedWall(back, stone, 2.4, DIM), 0, 0, BACK);
  const niches = arcade({ count: 2, pitch: 4.8, width: 2.6, spring: 1.8, kind: 'round' });
  for (const side of [-1, 1]) {
    const size = { left: -6.8, right: 6.8, height: HEIGHT, thickness: 0.8 };
    const wall = patternedWall(archedWall({ ...size, openings: niches }), stone.clone(), 2.4, DIM);
    set.add(wall, side * SIDE, 0, 1.2, (side * -Math.PI) / 2);
  }
}

// a heavy rib of stones across the vault, from the pier at x toward the camera and up to the ceiling
function vaultRib(x) {
  const parts = [];
  const stone = new THREE.BoxGeometry(0.6, 0.5, 0.9);
  for (let i = 0; i < 9; i++) {
    const climb = (i / 9) * Math.PI * 0.5;
    parts.push({
      shape: stone,
      color: i % 2 ? '#8a745e' : '#776350',
      at: [x, 2.6 + Math.sin(climb) * 2.8, BACK + 0.5 + (1 - Math.cos(climb)) * 4.5],
      turn: [-climb * 0.6, 0, 0],
    });
  }
  return parts;
}

/* ---------- treasure ----------
   All of it lies behind the actors or far to the sides. */
function heapTheGold(set) {
  const heaps = [
    // [x, z, radius] in metres
    [-4.6, -3.6, 1.5],
    [2.5, -3.9, 1.25],
    [5.3, -4.4, 1.0],
    [-8.6, -1.6, 1.6],
    [9.2, -0.4, 1.4],
    [0, -7, 1.2],
    [-4.8, -7, 1.3],
    [4.8, -7, 1.3],
  ];
  heaps.forEach(([x, z, radius], i) => {
    set.add(goldHeap({ radius, seed: i + 3 }), x, 0, z, i);
    set.add(glow('#ffc850', radius * 2.6, 0.2), x, radius * 0.4, z + 0.4);
    set.add(glint(radius, i), x, 0, z + radius * 0.45);
  });
}

function placeChestsAndArmour(set) {
  const chests = [
    [{ width: 1.3, color: '#1f6a4c', isOpen: true, seed: 4 }, 0.9, -3.6, 0.15],
    [{ width: 1.0, color: '#8e2b32', isOpen: true, seed: 9 }, -2.7, -2.9, 0.4],
    [{ width: 1.1, color: '#2a4a7a' }, -6.6, -3.6, 0.5],
    [{ width: 0.9, color: '#6a4426', band: '#a8a8a0' }, 4.1, -2.7, -0.4],
  ];
  for (const [look, x, z, turn] of chests) set.add(chest(look), x, 0, z, turn);
  // the suits nothing can dent: for Tariel, Avtandil and Pridon
  const suits = [
    [{ metal: '#b8c0c8', cloth: '#8e2b22' }, 5.6],
    [{ metal: '#d0b070', cloth: '#1f5a6a' }, 6.8],
    [{ metal: '#a8b0b8', cloth: '#6a2c50' }, 8.0],
  ];
  for (const [look, x] of suits) set.add(armourStand(look), x, 0, -3.2, -0.25);
}

// a star of light that blinks now here, now there on a heap of gold
function glint(radius, seed) {
  const place = new THREE.Group();
  const spark = glow('#fff6d0', 0.3, 0);
  place.add(spark);
  const random = rng(seed + 40);
  let moment = -1; // the blink the spark was last moved for
  place.userData.update = time => {
    const beat = time * 0.9 + seed * 0.37;
    if (Math.floor(beat) !== moment) {
      moment = Math.floor(beat);
      const across = (random() - 0.5) * radius * 1.3;
      spark.position.set(across, radius * 0.5 * Math.sqrt(1 - (across / radius) ** 2), 0);
    }
    spark.material.opacity = Math.sin((beat % 1) * Math.PI) ** 6;
  };
  return place;
}

// pearls as big as playing balls
function pearlHeap(x, z, radius) {
  const random = rng(Math.round(x * 10) + 90);
  const pearl = new THREE.SphereGeometry(1, 8, 6);
  const colors = ['#f4eee4', '#e8dce0', '#dce4ea'];
  const parts = [];
  for (let i = 0; i < 46; i++) {
    const angle = random() * TAU;
    const reach = Math.sqrt(random()) * radius;
    const size = 0.07 + random() * 0.06;
    const lift = (1 - reach / radius) * radius * 0.6;
    const at = [x + Math.cos(angle) * reach, size + lift, z + Math.sin(angle) * reach];
    parts.push({ shape: pearl, color: colors[i % 3], size, at });
  }
  return parts;
}

// swords leaning on the foot of a pier at x
function leaningSwords(x, z) {
  const blade = new THREE.BoxGeometry(0.06, 1.2, 0.02);
  const guard = new THREE.BoxGeometry(0.26, 0.05, 0.05);
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const lean = -0.3 + i * 0.16;
    const bladeX = x + 1 + i * 0.3;
    const guardAt = [bladeX - Math.sin(lean) * 0.5, 0.62 + Math.cos(lean) * 0.5, z];
    parts.push({ shape: blade, color: '#c8ccd0', at: [bladeX, 0.62, z], turn: [-0.2, 0, lean] });
    parts.push({ shape: guard, color: '#d9a441', at: guardAt, turn: [0, 0, lean] });
  }
  return parts;
}

export const TREASURY_SETS = { treasury: devisTreasury };
