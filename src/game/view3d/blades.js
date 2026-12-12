/* Weapons in the hand. Each hangs straight down from the palm at (0, 0, 0): the pommel just above it, the tip
   furthest down, the edge forward (+x). */
import * as THREE from 'three';
import { HIP } from './personBones.js';
import { bake, limb, loft } from './shapes.js';

const GOLD = '#e3b85a';
const GRIP = '#2a1a12';

const ball = (radius, sides) => {
  return new THREE.SphereGeometry(radius, sides, Math.ceil(sides * 0.7));
};

/* The weapon a LOOK carries: { parts for bake(), length from the palm to the tip in metres }. The lengths are those of
   drawFighter in fighter.js, so a blow reaches as far as it looks. */
export function bladeInHand(look) {
  if (look.mace) return { parts: [...hilt(look), ...maceParts()], length: 0.8 };
  const length = look.wood ? 0.92 : 1.04;
  const steel = look.blade || '#d8dde2';
  const width = 0.022 * (look.bladeW || 1);
  const bow = look.straight || look.wood ? 0 : 0.11; // how far the curve of a sabre swings back
  const rings = [];
  const steps = 9;
  for (let i = 0; i <= steps; i++) {
    const along = i / steps;
    const narrowing = along < 0.85 ? 1 : (1 - along) / 0.15;
    rings.push([0.05 + along * (length - 0.05), width * Math.max(0.12, narrowing), 0.006, steel]);
  }
  const blade = limb(rings, 4);
  const points = blade.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const along = Math.max(0, -points.getY(i) / length);
    points.setX(i, points.getX(i) + Math.sin(along * Math.PI) * bow - along * along * bow * 0.6);
  }
  blade.computeVertexNormals();
  return { parts: [...hilt(look), { shape: blade }], length };
}

function hilt(look) {
  const metal = look.hilt || GOLD;
  return [
    { shape: new THREE.CylinderGeometry(0.015, 0.017, 0.15, 6), color: GRIP, at: [0, -0.01, 0] },
    { shape: ball(0.022, 6), color: metal, at: [0, 0.075, 0] },
    { shape: new THREE.BoxGeometry(0.15, 0.022, 0.03), color: metal, at: [0, -0.07, 0] },
  ];
}

function maceParts() {
  const parts = [
    {
      shape: new THREE.CylinderGeometry(0.014, 0.018, 0.62, 6),
      color: '#4a3222',
      at: [0, -0.4, 0],
    },
    { shape: ball(0.07, 8), color: '#6a6e74', at: [0, -0.74, 0] },
  ];
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * Math.PI * 2;
    parts.push({
      shape: new THREE.BoxGeometry(0.02, 0.13, 0.06),
      color: '#8a8e94',
      at: [Math.sin(turn) * 0.075, -0.74, Math.cos(turn) * 0.075],
      turn: [0, turn, 0],
    });
  }
  return parts;
}

/* ---------- worn at the side and on the back (skinned parts of a person, rig.js) ---------- */
// the curved sabre in its sheath at the left hip; when the blade is drawn only the empty sheath is left
export function sabreParts(look, isDrawn) {
  const sheath = loft(
    [
      [0.16, 0.06, 0.02, 0.012],
      [0, 0, 0.026, 0.014],
      [-0.3, -0.16, 0.024, 0.013],
      [-0.58, -0.22, 0.02, 0.011],
      [-0.74, -0.2, 0.008, 0.006],
    ],
    6,
  );
  const side = -0.2;
  const parts = [
    {
      shape: sheath,
      color: look.wood ? '#8a5a2b' : '#3a2016',
      at: [0.06, HIP + 0.03, side],
      bone: 'hips',
    },
    {
      shape: ball(0.016, 6),
      color: GOLD,
      at: [-0.68, HIP - 0.17, side],
      bone: 'hips',
    },
  ];
  if (isDrawn) return parts;
  const metal = look.hilt || GOLD;
  parts.push(
    {
      shape: new THREE.BoxGeometry(0.02, 0.12, 0.03),
      color: metal,
      at: [0.215, HIP + 0.1, side],
      turn: [0, 0, 0.35],
      bone: 'hips',
    },
    {
      shape: new THREE.CylinderGeometry(0.014, 0.016, 0.13, 6),
      color: '#2a1a12',
      at: [0.275, HIP + 0.135, side],
      turn: [0, 0, -1.2],
      bone: 'hips',
    },
    { shape: ball(0.02, 6), color: metal, at: [0.34, HIP + 0.16, side], bone: 'hips' },
  );
  return parts;
}

// a quiver of arrows and a bow across the back, for the hunt
export function bowParts() {
  const bow = loft(
    [
      [0.09, 0.56, 0.008, 0.008],
      [-0.02, 0.46, 0.013, 0.013],
      [-0.09, 0.24, 0.017, 0.015],
      [-0.03, 0, 0.02, 0.017],
      [-0.09, -0.24, 0.017, 0.015],
      [-0.02, -0.46, 0.013, 0.013],
      [0.09, -0.56, 0.008, 0.008],
    ],
    6,
  );
  return [
    { shape: quiverShape(), at: [-0.185, HIP + 0.3, 0.07], turn: [-0.5, 0, 0.12], bone: 'chest' },
    {
      shape: bow,
      color: '#5a2e18',
      at: [-0.2, HIP + 0.26, -0.05],
      turn: [0.55, 0, 0],
      bone: 'chest',
    },
  ];
}

function quiverShape() {
  const parts = [
    { shape: new THREE.CylinderGeometry(0.075, 0.05, 0.5, 9), color: '#7a2a1e' },
    { shape: new THREE.CylinderGeometry(0.079, 0.079, 0.05, 9), color: GOLD, at: [0, 0.23, 0] },
    { shape: new THREE.CylinderGeometry(0.056, 0.056, 0.04, 9), color: GOLD, at: [0, -0.23, 0] },
  ];
  for (let i = 0; i < 6; i++) {
    const x = ((i % 3) - 1) * 0.03;
    const z = (i < 3 ? -1 : 1) * 0.022;
    const shaft = new THREE.CylinderGeometry(0.005, 0.005, 0.2, 4);
    const feathers = new THREE.BoxGeometry(0.03, 0.07, 0.006);
    parts.push({ shape: shaft, color: '#c8a878', at: [x, 0.3, z] });
    parts.push({ shape: feathers, color: i % 2 ? '#f4ead8' : '#a83228', at: [x, 0.38, z] });
  }
  return bake(parts);
}
