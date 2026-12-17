/* The secret passage into the fortress of Kajeti. A torch-lit tunnel, cut in the rock, runs across the stage; behind the
   fighters a vaulted stair climbs away from them to the fortress door. Later the door is broken down: then its pieces
   lie on the steps, and the light of the burning fortress falls down the stair. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { mixColor } from '../shapes.js';
import { archFrame, archPanel, archReveal, archedWall } from './arches.js';
import { dust, glow, lightShaft, wallTorch } from './lights.js';
import { paintStone, paintedTexture } from './patterns.js';
import { patternedWall, roomMesh } from './roomPaint.js';
import { roomShell } from './roomParts.js';
import { faceLight } from './staging.js';

const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);

const IRON = '#2c2a2e';
const WOOD = '#5a3a26';
const ROCK = { color: '#84707a', mortar: '#34282e', rows: 5, across: 3, seed: 14 };
const DIM = { darkFrom: 2, darkTo: 6, dark: 0.4 }; // the paint of everything here, see roomMaterial

const TUNNEL_HALF = 15; // metres of tunnel to each side of the stage
const STAIR_WIDTH = 6.4;
const STAIR_Z = -4.2; // the foot of the stair, and the face of the tunnel's back wall
const FRONT_Z = 9; // the wall on the other side of the tunnel, behind the camera of a scene
const STEPS = 13;
const RISE = 0.19;
const TREAD = 0.72;
const LANDING = STEPS * RISE; // the height of the door's sill
const DOOR_Z = STAIR_Z - STEPS * TREAD - 1.8;
const MOUTH = { x: 0, width: STAIR_WIDTH, spring: 2.6, kind: 'pointed' };
const DOOR = { x: 0, width: 2.3, spring: 1.8, kind: 'round' };

function passage(set, isBroken) {
  const camera = { left: -10.6, right: 10.6, back: -3.6, front: FRONT_Z - 0.6 };
  set.giveRoom({ back: -2.4, front: 4.4, camera });
  set.indoors({
    air: '#120c12',
    skylight: '#9a88a8',
    groundlight: '#5a3a30',
    strength: 0.95,
    key: { color: '#ffc080', strength: 1.5, from: [-7, 9, 9] },
  });
  faceLight(set, { color: '#ffcc98', strength: 0.75, from: [6, 4, 9] });
  rockWalls(set);
  const parts = [
    ...stairParts(),
    ...mouthStones(),
    ...looseRocks(),
    { shape: archFrame(DOOR, 0.28, 0.16), color: '#b89ac0', at: [0, LANDING, DOOR_Z] },
    ...(isBroken ? brokenDoorParts() : closedDoorParts()),
  ];
  for (let i = 0; i < 4; i++) parts.push(...vaultRib(STAIR_Z - 1 - i * 2.7, i * 0.55));
  set.add(roomMesh(parts, DIM));
  if (isBroken) lightThroughDoor(set);

  const ground = paintStone({ ...ROCK, color: '#6a5a60', rows: 4, across: 4, seed: 6 });
  roomShell(set, {
    size: { left: -TUNNEL_HALF, right: TUNNEL_HALF, back: STAIR_Z - 0.5, front: FRONT_Z },
    floor: paintedTexture(512, 512, ground, { repeat: [7, 4] }),
    frontWall: {
      pattern: paintedTexture(512, 512, paintStone({ ...ROCK, color: '#5c4c54' })),
      every: 2.6,
      height: 8,
    },
  });
  lightTorches(set, isBroken);
}

// the back wall of the tunnel, the two walls of the stair, and the purple wall of the fortress at its top
function rockWalls(set) {
  const rock = paintedTexture(512, 512, paintStone(ROCK));
  const front = archedWall({
    left: -TUNNEL_HALF,
    right: TUNNEL_HALF,
    height: 8,
    thickness: 0.9,
    openings: [MOUTH],
  });
  set.add(patternedWall(front, rock, 2.6, DIM), 0, 0, STAIR_Z);
  const length = STEPS * TREAD + 3;
  for (const side of [-1, 1]) {
    const shape = archedWall({
      left: -length / 2,
      right: length / 2,
      height: 9,
      thickness: 0.5,
    });
    const wall = patternedWall(shape, rock, 2.6, DIM);
    const x = side * (STAIR_WIDTH / 2 + 0.05);
    set.add(wall, x, 0, STAIR_Z - length / 2 - 0.4, (side * -Math.PI) / 2);
    // the tunnel bends away at both ends
    const end = archedWall({ left: -4, right: 8, height: 8, thickness: 0.5 });
    const bend = patternedWall(end, rock, 2.6, DIM);
    set.add(bend, side * 11.5, 0, side < 0 ? 4 : 0, (side * -Math.PI) / 2);
  }
  const fortress = paintStone({ color: '#8a6a9a', mortar: '#3a2a48', rows: 5, across: 3 });
  const gate = archedWall({ left: -4, right: 4, height: 7, thickness: 0.6, openings: [DOOR] });
  const gatePaint = { darkFrom: 4, darkTo: 9, dark: 0.5 };
  const gateWall = patternedWall(gate, paintedTexture(256, 256, fortress), 2, gatePaint);
  set.add(gateWall, 0, LANDING, DOOR_Z);
}

/* ---------- the stair ---------- */
function stairParts() {
  const parts = [];
  for (let step = 0; step < STEPS; step++) {
    const top = RISE * (step + 1);
    const z = STAIR_Z - (step + 0.5) * TREAD;
    const color = mixColor('#84747c', '#4a3a44', step % 2 ? 0.3 : 0.05);
    parts.push({ shape: box(STAIR_WIDTH, RISE, TREAD), color, at: [0, top - RISE / 2, z] });
    // the worn, paler edge of the step
    const edgeAt = [0, top, z + TREAD / 2];
    parts.push({ shape: box(STAIR_WIDTH, 0.035, 0.07), color: '#b0a0a4', at: edgeAt });
  }
  const landingAt = [0, LANDING - 0.1, DOOR_Z - 0.2];
  parts.push({ shape: box(STAIR_WIDTH, 0.2, 4), color: '#74646c', at: landingAt });
  return parts;
}

// big rough stones around the mouth of the stair, no two alike
function mouthStones() {
  const random = rng(5);
  const ring = archFrame(MOUTH, 0.4, 0.14);
  const parts = [{ shape: ring, color: '#6a5a64', at: [0, 0, STAIR_Z] }];
  const stone = box(1, 0.54, 0.34);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      parts.push({
        shape: stone,
        color: mixColor('#94828a', '#4a3a44', random() * 0.4),
        at: [side * (STAIR_WIDTH / 2 + 0.35), 0.27 + i * 0.55, STAIR_Z + 0.12],
        size: [0.75 + random() * 0.3, 1, 1],
        turn: [0, (random() - 0.5) * 0.12, 0],
      });
    }
  }
  return parts;
}

// one rib of the vault over the stair, at z, `lift` metres higher than the mouth
function vaultRib(z, lift) {
  const rib = { x: 0, width: STAIR_WIDTH - 0.3, spring: 2.6 + lift, kind: 'pointed' };
  return [
    { shape: archFrame(rib, 0.5, 0.45), color: '#75636c', at: [0, 0, z] },
    { shape: archReveal(rib, 2.7), color: '#57474f', at: [0, 0, z] },
  ];
}

// loose rock along the foot of the tunnel's back wall
function looseRocks() {
  const random = rng(19);
  const parts = [];
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const size = 0.16 + random() * 0.34;
    parts.push({
      shape: new THREE.DodecahedronGeometry(size, 0),
      color: mixColor('#84747c', '#3a2c34', random() * 0.6),
      at: [side * (4.3 + random() * 7), size * 0.4, STAIR_Z + 0.4 + random() * 0.7],
      turn: [random() * 3, random() * 3, 0],
    });
  }
  return parts;
}

/* ---------- the door ---------- */
function closedDoorParts() {
  const z = DOOR_Z - 0.2;
  const parts = [{ shape: archPanel(DOOR), color: '#3a2418', at: [0, LANDING, z] }];
  const board = box(0.3, 2.5, 0.06);
  const band = box(2.2, 0.16, 0.06);
  const nail = new THREE.SphereGeometry(0.06, 6, 5);
  for (const x of [-0.85, -0.5, -0.17, 0.17, 0.5, 0.85]) {
    parts.push({ shape: board, color: WOOD, at: [x, LANDING + 1.25, z + 0.04] });
  }
  for (const height of [0.45, 1.3, 2.1]) {
    parts.push({ shape: band, color: IRON, at: [0, LANDING + height, z + 0.09] });
    for (const x of [-0.8, -0.3, 0.3, 0.8]) {
      parts.push({ shape: nail, color: '#6a6670', at: [x, LANDING + height, z + 0.13] });
    }
  }
  return parts;
}

// where the boards of the broken door lie: [x, z, turn]. The stage itself is left clear for the actors
const FALLEN_BOARDS = [
  [-3.4, -2.7, 0.3],
  [-4.3, -3.1, -0.5],
  [2.7, -2.9, -0.35],
  [3.9, -2.4, 0.7],
  [0.5, -3.3, 1.3],
  [-1.6, -5.4, 0.4],
  [1.3, -7, -0.6],
];

// one leaf still hangs from its hinge; the rest has come down the stair
function brokenDoorParts() {
  const random = rng(44);
  const hanging = [0.1, 1.0, 0.16];
  const leafZ = DOOR_Z + 0.5;
  const parts = [
    { shape: box(0.9, 1.9, 0.1), color: WOOD, at: [-1.15, LANDING + 0.95, leafZ], turn: hanging },
    { shape: box(0.94, 0.14, 0.14), color: IRON, at: [-1.15, LANDING + 1.3, leafZ], turn: hanging },
  ];
  FALLEN_BOARDS.forEach(([x, z, turn], i) => {
    const stepsUp = Math.max(0, Math.ceil((STAIR_Z - z) / TREAD));
    const at = [x, stepsUp * RISE + 0.1 + (i % 2) * 0.08, z];
    const lie = [(random() - 0.5) * 0.3, turn, (random() - 0.5) * 0.2];
    const color = mixColor(WOOD, '#c89a68', random() * 0.4);
    parts.push({ shape: box(1.7, 0.09, 0.32), color, at, turn: lie });
    parts.push({ shape: box(0.12, 0.12, 0.35), color: IRON, at, turn: lie });
  });
  for (let i = 0; i < 40; i++) {
    const size = 0.05 + random() * 0.15;
    parts.push({
      shape: new THREE.TetrahedronGeometry(size),
      color: random() < 0.4 ? WOOD : '#8a7a84',
      at: [(random() - 0.5) * 9, size * 0.5, -2 - random() * 2],
      turn: [random() * 3, random() * 3, 0],
    });
  }
  return parts;
}

/* ---------- light ---------- */
function lightThroughDoor(set) {
  const brightness = new THREE.MeshBasicMaterial({ color: '#ff9a48', fog: false });
  const bright = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), brightness);
  set.add(bright, 0, LANDING + 1.6, DOOR_Z - 0.8);
  set.add(glow('#ff7a34', 9, 0.4), 0, LANDING + 1.5, DOOR_Z + 0.6);
  const shaft = { width: 3.4, color: '#ff9c5c', strength: 0.32 };
  set.add(lightShaft([0, LANDING + 2.4, DOOR_Z], [0, 0.6, -3], shaft));
  set.add(dust([0, 2, -5.5], [4, 3.4, 6], { count: 120, color: '#ffe0b0' }));
}

function lightTorches(set, isBroken) {
  [-9.5, -4.9, 4.9, 9.5].forEach((x, i) => set.add(wallTorch(i * 2.1), x, 2.1, STAIR_Z));
  // two more on the walls of the stair, facing each other
  for (const side of [-1, 1]) {
    const x = side * (STAIR_WIDTH / 2 - 0.2);
    set.add(wallTorch(side + 5), x, 3.1, -8.6, (side * -Math.PI) / 2);
  }
  const torchlight = { color: '#ff9c48', strength: 15, reach: 9, flicker: 0.2 };
  set.lamp(-4.9, 2.7, -3, torchlight);
  set.lamp(4.9, 2.7, -3, torchlight);
  if (isBroken) {
    set.lamp(0, 4.2, -11.5, { color: '#ffd090', strength: 34, reach: 14, flicker: 0.05 });
  } else {
    set.lamp(0, 3.6, -8.6, { ...torchlight, strength: 16 });
  }
}

export const KAJETI_PASSAGE_SETS = {
  kajetiPassage: set => passage(set, false),
  kajetiPassageBroken: set => passage(set, true),
};
