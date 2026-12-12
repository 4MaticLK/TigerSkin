/* The tower room in the fortress of Kajeti where Nestan is held: a many-sided cell of cold blue stone, nearly bare. One
   barred window, high to the right, lets in the moon, which lies on the floor with the shadow of the bars in it. To the
   left a candle on a stone shelf, and straw to sleep on. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { archFrame, archReveal, archedWall } from './arches.js';
import { candle, dust, lightShaft } from './lights.js';
import { paintStone, paintedTexture } from './patterns.js';
import { patternedWall, roomMesh } from './roomPaint.js';
import { roomShell } from './roomParts.js';
import { faceLight } from './staging.js';
import { panorama } from './views.js';

const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);
const cylinder = (top, bottom, height, sides = 8) =>
  new THREE.CylinderGeometry(top, bottom, height, sides);

const IRON = '#2c2a2e';
const RADIUS = 7.4; // metres from the middle of the room to its walls
const MIDDLE_Z = 1.4;
const SIDES = 16;
const HEIGHT = 6.2;
const WINDOW = { x: 0, width: 1.25, spring: 2.9, sill: 1.9, kind: 'round' };
const WINDOW_SIDE = 2; // how many sides to the right of the back wall
const STONE = { color: '#7a809a', mortar: '#2c2e40', rows: 6, across: 2, seed: 12 };

// where a side of the room stands, counted to the right from the back wall: its middle, and how it is turned
function sideAt(side) {
  const angle = -Math.PI / 2 + (side / SIDES) * TAU;
  return {
    x: Math.cos(angle) * RADIUS,
    z: Math.sin(angle) * RADIUS + MIDDLE_Z,
    turn: -angle - Math.PI / 2,
  };
}

function towerCell(set) {
  set.indoors({
    air: '#0a0c16',
    skylight: '#7c8cc0',
    groundlight: '#3a3440',
    strength: 0.85,
    key: { color: '#b8ccff', strength: 2.4, from: [10.5, 12, -13.5] },
  });
  faceLight(set, { color: '#ffc48c', strength: 0.95, from: [-6, 3, 8] });
  stoneSides(set);
  const parts = [
    ...barredWindow(sideAt(WINDOW_SIDE)),
    ...candleShelf(),
    ...chains(),
    ...strawBed(-4.6, -1.9),
    ...jugAndBowl(-2.9, -3.3),
    { shape: cylinder(0.24, 0.2, 0.42, 10), color: '#5a3a26', at: [2.1, 0.21, -3.1] },
  ];
  for (const z of [-3, 0, 3]) {
    parts.push({ shape: box(15, 0.34, 0.34), color: '#3a2a24', at: [0, 5.2, z] });
  }
  set.add(roomMesh(parts, { darkFrom: 2.2, darkTo: 5.5, dark: 0.35 }));
  set.add(candle(0.2), -3.85, 1.38, -4.35);

  const slabs = paintStone({ ...STONE, color: '#5c6078', rows: 4, across: 3, seed: 3 });
  const roof = paintStone({ ...STONE, color: '#2c2420', mortar: '#140e0c' });
  roomShell(set, {
    size: { left: -8, right: 8, back: -6.6, front: 9 },
    floor: paintedTexture(512, 512, slabs, { repeat: [3, 3] }),
    ceiling: paintedTexture(64, 64, roof, { repeat: [6, 6] }),
    ceilingHeight: HEIGHT,
  });
  set.scene.add(panorama('night'));
  set.lamp(-3.7, 1.9, -3.5, { strength: 12, reach: 9, flicker: 0.16 });
  const { x, z } = sideAt(WINDOW_SIDE);
  const moonlight = { width: 1.4, color: '#b8ccff', strength: 0.34 };
  set.add(lightShaft([x, 3.2, z], [1.0, 0, -0.6], moonlight));
  set.add(dust([2, 1.7, -2.8], [2.4, 3, 3], { count: 60, color: '#d0dcff' }));
}

// the walls; the sides behind the camera are left out
function stoneSides(set) {
  const half = RADIUS * Math.tan(Math.PI / SIDES) + 0.05;
  const stone = paintedTexture(256, 256, paintStone(STONE));
  const paint = { darkFrom: 1.5, darkTo: 5.5, dark: 0.35 };
  for (let side = -6; side <= 6; side++) {
    const { x, z, turn } = sideAt(side);
    const shape = archedWall({
      left: -half,
      right: half,
      height: HEIGHT,
      thickness: 0.8,
      openings: side === WINDOW_SIDE ? [WINDOW] : [],
    });
    set.add(patternedWall(shape, stone, 2.9, paint), x, 0, z, turn);
  }
}

function barredWindow({ x, z, turn }) {
  const at = [x, 0, z];
  const facing = [0, turn, 0];
  const parts = [
    { shape: archFrame(WINDOW, 0.24, 0.12), color: '#9aa0b8', at, turn: facing },
    { shape: archReveal(WINDOW, 0.8), color: '#8088a8', at, turn: facing },
  ];
  const inWall = -0.4; // the bars stand in the middle of the wall's thickness
  for (const along of [-0.36, 0, 0.36]) {
    const barX = x + Math.cos(turn) * along + Math.sin(turn) * inWall;
    const barZ = z - Math.sin(turn) * along + Math.cos(turn) * inWall;
    parts.push({ shape: cylinder(0.035, 0.035, 1.9, 6), color: IRON, at: [barX, 2.7, barZ] });
  }
  return parts;
}

function candleShelf() {
  const turn = [0, 0.7, 0];
  const bracket = box(0.2, 0.3, 0.36);
  return [
    { shape: box(1.5, 0.14, 0.5), color: '#8a90a8', at: [-3.9, 1.3, -4.5], turn },
    { shape: bracket, color: '#6a7088', at: [-4.3, 1.1, -4.2], turn },
    { shape: bracket, color: '#6a7088', at: [-3.5, 1.1, -4.85], turn },
  ];
}

// two chains on the back wall, with a ring at the end of each
function chains() {
  const parts = [];
  const link = new THREE.TorusGeometry(0.065, 0.018, 5, 10);
  const ring = new THREE.TorusGeometry(0.1, 0.025, 5, 12);
  const plate = cylinder(0.1, 0.1, 0.06, 8);
  for (const x of [-0.9, 0.5]) {
    parts.push({ shape: plate, color: IRON, at: [x, 2.1, -5.95], turn: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 9; i++) {
      const turn = [0, i % 2 ? Math.PI / 2 : 0, 0];
      parts.push({ shape: link, color: IRON, at: [x, 2 - i * 0.1, -5.88], turn });
    }
    parts.push({ shape: ring, color: IRON, at: [x, 1.05, -5.88] });
  }
  return parts;
}

// a low heap of straw with loose stalks, and an old blanket over it
function strawBed(x, z) {
  const random = rng(31);
  const heap = new THREE.SphereGeometry(1, 14, 6, 0, TAU, 0, Math.PI / 2);
  const stalk = box(0.5, 0.015, 0.02);
  const turn = [0, 0.4, 0];
  const parts = [
    { shape: heap, color: '#a08a50', at: [x, 0, z], size: [1.3, 0.28, 0.8], turn },
    { shape: heap, color: '#5a4458', at: [x - 0.5, 0.06, z], size: [0.75, 0.3, 0.66], turn },
  ];
  for (let i = 0; i < 70; i++) {
    const angle = random() * TAU;
    const reach = Math.sqrt(random());
    parts.push({
      shape: stalk,
      color: random() < 0.5 ? '#c8b06a' : '#8a743e',
      at: [
        x + Math.cos(angle) * reach * 1.35,
        0.03 + (1 - reach) * 0.28,
        z + Math.sin(angle) * reach * 0.85,
      ],
      turn: [0, random() * 3, (random() - 0.5) * 0.5],
    });
  }
  return parts;
}

function jugAndBowl(x, z) {
  return [
    { shape: cylinder(0.1, 0.17, 0.3, 10), color: '#9a5a3a', at: [x, 0.15, z] },
    { shape: cylinder(0.12, 0.08, 0.1, 10), color: '#9a5a3a', at: [x, 0.35, z] },
    { shape: cylinder(0.16, 0.12, 0.05, 10), color: '#7a6a58', at: [x + 0.5, 0.03, z + 0.15] },
  ];
}

export const KAJETI_TOWER_SETS = { kajetiTower: towerCell };
