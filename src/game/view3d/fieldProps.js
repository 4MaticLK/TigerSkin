/* Small things of the open field that only the story or Field puts on a map: a beast's den, and a bale of silk drifted
   ashore (Chapter 5). Sizes in metres, standing on y = 0 at their own spot. */
import * as THREE from 'three';
import { rockShape } from './props/camp.js';
import { bake, paintedMesh } from './shapes.js';

const DEN_STONE = '#8a7c68';
const DEN_STONE_DARK = '#5e5446';
const BONE = '#e8dcc0';
const BALE_CLOTH = '#c8a878';
const BALE_ROPE = '#6a4a2a';
const BALE_SEAL = '#c84a3a';

// a lion's or panther's lair: a heap of boulders to lie up against, and old bones before it
export function makeDen(seed) {
  const stones = [
    [-2.2, 0.4, -1.2, 1.5, DEN_STONE],
    [-1.4, 0.2, 1.4, 1.1, DEN_STONE_DARK],
    [-3.1, 0.3, 0.4, 1.2, DEN_STONE_DARK],
    [-0.6, 0.1, -2.4, 0.8, DEN_STONE],
  ];
  const parts = stones.map(([x, y, z, size, color], i) => ({
    shape: rockShape(seed * 13 + i),
    color,
    at: [x, y, z],
    size,
  }));
  for (let i = 0; i < 3; i++) {
    const bone = new THREE.CylinderGeometry(0.035, 0.035, 0.5, 5);
    bone.rotateZ(Math.PI / 2);
    parts.push({
      shape: bone,
      color: BONE,
      at: [1.2 + i * 0.4, 0.04, -0.6 + i * 0.5],
      turn: [0, i * 1.3, 0],
    });
  }
  return paintedMesh(bake(parts));
}

// a bale of silk wrapped in sacking, tied with two ropes and sealed in red
export function makeBale() {
  const body = new THREE.BoxGeometry(1.2, 0.7, 0.9, 2, 2, 2);
  const parts = [{ shape: body, color: BALE_CLOTH, at: [0, 0.35, 0] }];
  for (const x of [-0.3, 0.3]) {
    parts.push({
      shape: new THREE.BoxGeometry(0.06, 0.72, 0.92),
      color: BALE_ROPE,
      at: [x, 0.35, 0],
    });
  }
  parts.push({
    shape: new THREE.CylinderGeometry(0.1, 0.1, 0.04, 10),
    color: BALE_SEAL,
    at: [0, 0.72, 0],
  });
  const bale = paintedMesh(bake(parts));
  bale.rotation.set(0.12, 0.3, -0.08); // half sunk in the sand, at a slant
  return bale;
}
