/* Small things of the open field that only the story or Field puts on a map: a beast's den, a bale of silk drifted
   ashore (Chapter 5), and the trees that have fallen across the roads. Sizes in metres, standing on y = 0 at their own
   spot. */
import * as THREE from 'three';
import { rng } from '../engine/core.js';
import { toMetres } from './measure.js';
import { rockShape } from './props/camp.js';
import { bake, limb, loft, mixColor, paintedMesh } from './shapes.js';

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

/* ---------- fallen trees ---------- */
const WEATHERED = '#9a8a78'; // bark that has lain in the sun
const BROKEN_WOOD = '#cfa977';
const ROOT_EARTH = '#4e3c2a';

/* A tree fallen across the road, as engine/fallenTrees.js lays it: a trunk with stumps of branches, and its roots torn
   up with their earth. It lies along its own x axis, roots first, and follows the slope of the land. */
export function makeFallenTree(tree, trunkColor, land) {
  const length = toMetres(tree.length);
  const random = rng(Math.round(tree.x * 7 + tree.y));
  const bark = mixColor(trunkColor, WEATHERED, 0.45);
  const parts = [
    { shape: trunkShape(length, bark, random) },
    ...rootParts(length, bark, random),
    ...branchParts(length, bark, random),
  ];
  const model = paintedMesh(bake(parts));
  const heightAtEnd = end =>
    land.heightAt(
      tree.x + (Math.cos(tree.ang) * tree.length * end) / 2,
      tree.y + (Math.sin(tree.ang) * tree.length * end) / 2,
    );
  const slope = Math.atan2(heightAtEnd(1) - heightAtEnd(-1), length);
  model.rotation.set(0, -tree.ang, slope, 'YZX');
  return model;
}

// thick at the roots and thinner toward the top, where it has snapped; a little crooked all the way
function trunkShape(length, bark, random) {
  const rings = [];
  const cuts = 7;
  for (let i = 0; i <= cuts; i++) {
    const share = i / cuts;
    const radius = 0.34 - share * 0.13 + random() * 0.02;
    const x = (share - 0.5) * length;
    const y = radius * 0.85 + random() * 0.04;
    rings.push([x, y, radius, radius, mixColor(bark, '#2a1c12', random() * 0.35)]);
  }
  const [endX, endY] = rings.at(-1);
  rings.push([endX + 0.22, endY + 0.05, 0.07, 0.1, BROKEN_WOOD]);
  return loft(rings, 9);
}

// a plate of earth standing on edge, with the torn roots reaching out of it
function rootParts(length, bark, random) {
  const x = -length / 2;
  const parts = [
    { shape: rockShape(length * 10), color: ROOT_EARTH, at: [x, 0.36, 0], size: [0.26, 0.62, 0.6] },
  ];
  const roots = 8;
  for (let i = 0; i < roots; i++) {
    const angle = (i / roots) * Math.PI * 2 + random() * 0.5;
    const reach = 0.5 + random() * 0.35;
    const root = limb([
      [0, 0.08, 0.08, bark],
      [reach * 0.6, 0.05, 0.05, bark],
      [reach, 0.012, 0.012, bark],
    ]);
    parts.push({ shape: root, at: [x - 0.08, 0.4, 0], turn: [angle, 0, -0.5 - random() * 0.4] });
  }
  return parts;
}

// what is left of the branches: short stumps to the sides and up
function branchParts(length, bark, random) {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const reach = 0.35 + random() * 0.5;
    const stump = limb([
      [0, 0.07, 0.07, bark],
      [reach, 0.035, 0.035, bark],
      [reach + 0.06, 0.012, 0.012, BROKEN_WOOD],
    ]);
    const side = i % 2 ? 1 : -1;
    parts.push({
      shape: stump,
      at: [(random() * 0.75 - 0.25) * length, 0.3, 0],
      turn: [side * (1.5 + random() * 1.1), 0, 0.5 + random() * 0.3],
    });
  }
  return parts;
}
