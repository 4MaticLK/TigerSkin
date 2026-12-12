/* The corsairs' ship of the ram game: a black hull with a red band and an eye at the prow, shields along its rail, a dark
   sail, and the long beam shod with an iron plough that runs out from under the prow. The prow points along -x and
   stands at the origin; heights are from the water. */
import * as THREE from 'three';
import { bake, paintedMesh } from '../shapes.js';
import { Hull, makeBellySail } from './hulls.js';

const WOOD = { wood: '#4a3026', dark: '#1e1412', band: '#9a2a20', deck: '#7a5a3c' };
const SHIELDS = ['#8a2a22', '#2a4a5a', '#b8862e'];
const IRON = '#565c68';
const IRON_LIGHT = '#7e8794';
const BEAM_WOOD = '#8a6038';

export const corsairHull = new Hull({
  length: 14,
  beam: 4.4,
  side: 3.3,
  prowRise: 1.5,
  sternRise: 1.4,
  draft: 0.9,
  bulwark: 0.75,
});

export function makeCorsairShip() {
  const ship = new THREE.Group();
  ship.add(corsairHull.makeModel(WOOD));
  ship.add(paintedMesh(bake([...stemParts(), ...shieldParts(), ...mastParts()])));
  const sail = makeBellySail({
    width: 6.4,
    height: 4.6,
    belly: 1.1,
    color: '#5a2420',
    second: '#34201f',
    stripe: 3,
  });
  sail.position.set(5.6, 9.6, 0);
  sail.rotation.y = -Math.PI / 2 - 0.25;
  ship.add(sail);
  return ship;
}

// the stem post with a carved beast's head, and the painted eyes
function stemParts() {
  const top = corsairHull.railHeight(0);
  const parts = [
    {
      shape: new THREE.BoxGeometry(0.22, 2.6, 0.2),
      color: '#2a1a16',
      at: [-0.05, top - 0.9, 0],
      turn: [0, 0, 0.16],
    },
    {
      shape: new THREE.SphereGeometry(0.3, 10, 7),
      color: '#9a2a20',
      at: [-0.4, top + 0.42, 0],
      size: [1.5, 0.9, 0.8],
    },
    {
      shape: new THREE.ConeGeometry(0.2, 0.6, 7),
      color: '#b8862e',
      at: [-0.88, top + 0.34, 0],
      turn: [0, 0, 1.7],
    },
    {
      shape: new THREE.ConeGeometry(0.09, 0.5, 5),
      color: '#b8862e',
      at: [-0.1, top + 0.8, 0.12],
      turn: [0.2, 0, -0.7],
    },
    {
      shape: new THREE.ConeGeometry(0.09, 0.5, 5),
      color: '#b8862e',
      at: [-0.1, top + 0.8, -0.12],
      turn: [-0.2, 0, -0.7],
    },
  ];
  for (const side of [-1, 1]) {
    const along = 0.1;
    const x = along * corsairHull.measures.length;
    const z = side * corsairHull.halfBeam(along) * 0.92;
    const turn = [0, side > 0 ? -0.75 : Math.PI + 0.75, 0];
    const y = corsairHull.railHeight(along) - 1.15;
    for (const [radius, color, proud] of [
      [0.34, '#f0e4c8', 0.04],
      [0.2, '#c8862e', 0.12],
      [0.1, '#140c08', 0.18],
    ]) {
      const at = [x - 0.68 * proud, y, z + side * 0.73 * proud]; // out along the curve of the bow
      parts.push({
        shape: new THREE.SphereGeometry(radius, 12, 8),
        color,
        at,
        turn,
        size: [1, 0.8, 0.35],
      });
    }
  }
  return parts;
}

function shieldParts() {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const along = 0.26 + i * 0.075;
    for (const side of [-1, 1]) {
      const x = along * corsairHull.measures.length;
      const y = corsairHull.railHeight(along) - 0.2;
      const z = side * (corsairHull.halfBeam(along) + 0.06);
      const disc = new THREE.CylinderGeometry(0.4, 0.4, 0.08, 14);
      parts.push({ shape: disc, color: SHIELDS[i % 3], at: [x, y, z], turn: [Math.PI / 2, 0, 0] });
      parts.push({
        shape: new THREE.SphereGeometry(0.12, 8, 6),
        color: '#c8a050',
        at: [x, y, z + side * 0.06],
      });
    }
  }
  return parts;
}

function mastParts() {
  const pole = (low, high, length) => new THREE.CylinderGeometry(high, low, length, 8);
  return [
    { shape: pole(0.17, 0.11, 8.6), color: '#3a2418', at: [5.6, 6.4, 0] },
    {
      shape: pole(0.09, 0.09, 7),
      color: '#3a2418',
      at: [5.6, 9.65, 0],
      turn: [Math.PI / 2, 0, 0.25],
    },
    {
      shape: new THREE.BoxGeometry(0.9, 0.45, 0.04),
      color: '#9a2a20',
      at: [6.05, 10.5, 0],
      turn: [0, 0.2, 0],
    },
    // the stays from the mast to the prow and the stern
    ...[
      [0.4, 4.6],
      [12.5, 3.9],
    ].map(([x, y]) => stay([5.6, 10.2], [x, y])),
  ];
}

// a rope between two points [x, y] in the middle of the ship
function stay(from, to) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  return {
    shape: new THREE.CylinderGeometry(0.025, 0.025, Math.hypot(dx, dy), 4),
    color: '#2a1c12',
    at: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0],
    turn: [0, 0, Math.atan2(dy, dx) + Math.PI / 2],
  };
}

/* The beam, its iron tip at the origin, the wood running back along +x from `from` to `to` metres. The whole beam has
   its iron on; when it breaks it is drawn as two pieces. */
export function makeBeam({ from, to, hasIron, isSnapped = false }) {
  const parts = [];
  const wood = new THREE.CylinderGeometry(0.2, 0.2, to - from, 10);
  parts.push({
    shape: wood,
    color: BEAM_WOOD,
    at: [(from + to) / 2, 0, 0],
    turn: [0, 0, Math.PI / 2],
  });
  for (let x = Math.ceil(from + 0.7); x < to; x += 1.3) {
    const band = new THREE.CylinderGeometry(0.225, 0.225, 0.12, 10);
    parts.push({ shape: band, color: IRON, at: [x, 0, 0], turn: [0, 0, Math.PI / 2] });
  }
  if (hasIron) parts.push(...ploughParts());
  if (isSnapped) parts.push(...snappedEnd(hasIron ? to : from, hasIron ? 1 : -1));
  return paintedMesh(bake(parts));
}

// the iron plough: a wedge with two spreading blades
function ploughParts() {
  const wedge = new THREE.ConeGeometry(0.34, 1, 4);
  const parts = [
    {
      shape: wedge,
      color: IRON_LIGHT,
      at: [0.5, 0, 0],
      turn: [0, 0, Math.PI / 2],
      size: [1.25, 1, 0.8],
    },
    {
      shape: new THREE.CylinderGeometry(0.27, 0.27, 0.5, 10),
      color: IRON,
      at: [1.15, 0, 0],
      turn: [0, 0, Math.PI / 2],
    },
  ];
  for (const side of [-1, 1]) {
    const blade = new THREE.ConeGeometry(0.2, 0.95, 4);
    parts.push({
      shape: blade,
      color: IRON,
      at: [0.82, 0, side * 0.32],
      turn: [0, side * 0.35, Math.PI / 2],
      size: [0.5, 1, 1],
    });
  }
  return parts;
}

// pale splinters standing out of a broken end at x; direction is the way they point
function snappedEnd(x, direction) {
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const around = i * 2.4;
    const length = 0.25 + (i % 3) * 0.17;
    parts.push({
      shape: new THREE.ConeGeometry(0.06, length, 4),
      color: i % 2 ? '#e8c890' : '#c89a5c',
      at: [x + (direction * length) / 2, Math.cos(around) * 0.12, Math.sin(around) * 0.12],
      turn: [0, 0, (-direction * Math.PI) / 2],
    });
  }
  return parts;
}
