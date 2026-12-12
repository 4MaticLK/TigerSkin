/* Treasure and arms: chests, coins, heaps of gold with jewels in them, and suits of armour on their stands. Each maker
   returns a model (or parts for bake, where its name says so) standing on y = 0, facing the camera. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { bake, limb, paintedMesh } from '../shapes.js';

const GOLD = '#d9a441';
const DARK_GOLD = '#9a6e28';
const WOOD = '#6a4a30';

// a chest with a rounded lid and iron bands; `isOpen` props the lid up and shows the gold inside
export function chest({
  width = 1.0,
  color = '#2a6a4a',
  band = '#c8a040',
  isOpen = false,
  seed = 1,
} = {}) {
  const depth = width * 0.6;
  const parts = [
    { shape: new THREE.BoxGeometry(width, 0.5, depth), color, at: [0, 0.25, 0] },
    {
      shape: new THREE.BoxGeometry(0.16, 0.14, 0.04),
      color: band,
      at: [0, 0.42, depth / 2 + 0.01],
    },
  ];
  const lid = new THREE.CylinderGeometry(depth / 2, depth / 2, width, 12, 1, false, 0, Math.PI);
  for (const bandX of [-0.38, 0, 0.38]) {
    parts.push({
      shape: new THREE.BoxGeometry(0.06, 0.51, depth + 0.02),
      color: band,
      at: [bandX * width, 0.25, 0],
    });
  }
  if (isOpen) {
    parts.push({
      shape: lid,
      color,
      at: [0, 0.5 + depth / 2, -depth / 2],
      turn: [-Math.PI / 2 - 0.3, 0, Math.PI / 2],
      size: 1,
    });
    parts.push(...coinParts(0, 0.5, 0, width * 0.45, 30, seed));
  } else {
    parts.push({ shape: lid, color, at: [0, 0.5, 0], turn: [Math.PI / 2, 0, Math.PI / 2] });
  }
  return paintedMesh(bake(parts));
}

// a low heap of coins: `count` coins strewn over a mound `radius` wide
export function coinParts(x, y, z, radius, count, seed = 1) {
  const random = rng(seed);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const angle = random() * TAU;
    const reach = Math.sqrt(random()) * radius;
    const lift = (1 - reach / radius) * radius * 0.35;
    parts.push({
      shape: new THREE.CylinderGeometry(0.045, 0.045, 0.012, 8),
      color: random() < 0.3 ? DARK_GOLD : '#f0c050',
      at: [x + Math.cos(angle) * reach, y + lift + 0.01, z + Math.sin(angle) * reach * 0.8],
      turn: [random() - 0.5, 0, random() - 0.5],
    });
  }
  return parts;
}

/* A heap of gold `radius` wide: a lumpy mound of gold, coins over it, and some jewels (`gems` colours) */
export function goldHeap({
  radius = 1.2,
  gems = ['#d83a4a', '#3a8ad8', '#3ac86a', '#f2f2f2'],
  seed = 3,
  color = '#e2b040',
} = {}) {
  const random = rng(seed);
  const mound = new THREE.SphereGeometry(radius, 16, 8, 0, TAU, 0, Math.PI / 2);
  const points = mound.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const lift = 1 + (random() - 0.5) * 0.12;
    points.setY(i, points.getY(i) * 0.5 * lift);
  }
  mound.computeVertexNormals();
  const parts = [{ shape: mound, color }];
  parts.push(...coinParts(0, 0, 0, radius * 1.15, 60, seed));
  for (let i = 0; i < 14; i++) {
    const angle = random() * TAU;
    const reach = Math.sqrt(random()) * radius * 0.85;
    const lift = Math.sqrt(Math.max(0, 1 - (reach / radius) ** 2)) * radius * 0.5;
    parts.push({
      shape: new THREE.OctahedronGeometry(0.06 + random() * 0.04, 0),
      color: gems[i % gems.length],
      at: [Math.cos(angle) * reach, lift + 0.03, Math.sin(angle) * reach],
      turn: [random(), random(), 0],
    });
  }
  return paintedMesh(bake(parts));
}

/* A stand of armour: a coat of mail on a cross, a pointed helmet, a round shield leaning at its foot, a spear. */
export function armourStand({ metal = '#a8a8a0', cloth = '#8a2a2a' } = {}) {
  const coat = [
    [0, 0.06, 0.12],
    [0.08, 0.14, 0.24],
    [0.4, 0.13, 0.21],
    [0.75, 0.16, 0.28],
    [0.95, 0.18, 0.32],
  ];
  const helmet = [
    [0, 0],
    [0.15, 0],
    [0.16, 0.08],
    [0.13, 0.18],
    [0.06, 0.28],
    [0.01, 0.4],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  const parts = [
    { shape: new THREE.CylinderGeometry(0.03, 0.03, 1.7, 5), color: WOOD, at: [0, 0.85, 0] },
    { shape: new THREE.BoxGeometry(0.7, 0.05, 0.05), color: WOOD, at: [0, 1.5, 0] },
    { shape: new THREE.CylinderGeometry(0.2, 0.22, 0.06, 8), color: WOOD, at: [0, 0.03, 0] },
    { shape: limb(coat, 10), color: metal, at: [0, 1.55, 0] },
    { shape: new THREE.BoxGeometry(0.5, 0.08, 0.3), color: cloth, at: [0, 1.0, 0] },
    { shape: new THREE.LatheGeometry(helmet, 12), color: metal, at: [0, 1.62, 0] },
    {
      shape: new THREE.CylinderGeometry(0.36, 0.36, 0.05, 16),
      color: cloth,
      at: [0.45, 0.38, 0.25],
      turn: [1.3, 0, 0.2],
    },
    {
      shape: new THREE.CylinderGeometry(0.1, 0.1, 0.07, 10),
      color: GOLD,
      at: [0.45, 0.4, 0.28],
      turn: [1.3, 0, 0.2],
    },
    {
      shape: new THREE.CylinderGeometry(0.015, 0.015, 2.4, 4),
      color: WOOD,
      at: [-0.4, 1.15, -0.1],
      turn: [0, 0, 0.12],
    },
    {
      shape: new THREE.ConeGeometry(0.04, 0.22, 4),
      color: metal,
      at: [-0.54, 2.4, -0.1],
      turn: [0, 0, 0.12],
    },
  ];
  return paintedMesh(bake(parts));
}
