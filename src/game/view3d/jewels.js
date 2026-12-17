/* Nestan-Darejan's pearls (look.pearls in LOOK: the colour of the pearls): a string of pearls across the brow, over her
   veil, with a drop hanging from every other one, and two long strings on her breast, the longer one with a gold pendant.
   Tinatin wears a gold circlet and ermine instead (hats.js, mantle.js), so the two princesses are told apart at a
   glance. Patman's pearls (look.longPearls) are her own: one long string to the waist and a girdle of pearls round it.
   Everything is placed in the bind pose of personBones.js, facing +x. */
import * as THREE from 'three';
import { clamp, lerp } from '../engine/core.js';
import { hangingFront } from './costume.js';
import { HIP } from './personBones.js';

const GOLD = '#e3b85a';
const PEARL_RADIUS = 0.0055; // metres; pearls are drawn without the ink line, which would hide a ball this small
const pearl = (radius = PEARL_RADIUS) => new THREE.SphereGeometry(radius, 6, 4);

/* ---------- across the brow ---------- */
// measured from the middle of the head like hats.js, which adds them
const FRONTLET_RADIUS = 0.13; // metres round the middle of the head, over the veil
const FRONTLET_HEIGHT = 0.07; // metres above the middle of the head, at the sides
const FRONTLET_TILT = 0.15; // radians: how much lower it lies across the brow than at the sides
const FRONTLET_PEARLS = 15; // from one temple to the other

export function frontletParts(look) {
  if (!look.pearls) return [];
  const parts = [];
  for (let i = 0; i < FRONTLET_PEARLS; i++) {
    const angle = lerp(-0.56, 0.56, i / (FRONTLET_PEARLS - 1)) * Math.PI; // 0 at the front
    const x = -0.008 + Math.cos(angle) * FRONTLET_RADIUS;
    const y = FRONTLET_HEIGHT - Math.tan(FRONTLET_TILT) * Math.max(0, x);
    const z = Math.sin(angle) * FRONTLET_RADIUS * 0.93;
    parts.push({ shape: pearl(), color: look.pearls, ink: false, at: [x, y, z] });
    const isMiddle = i === (FRONTLET_PEARLS - 1) / 2;
    if (i % 2 === 1 && Math.abs(angle) < Math.PI * 0.4) {
      parts.push({
        shape: pearl(0.0045),
        color: look.pearls,
        ink: false,
        at: [x + 0.002, y - 0.014, z],
      });
    }
    if (isMiddle) {
      // a gold drop on the brow, set with a pearl
      parts.push({
        shape: pearl(0.011),
        color: GOLD,
        at: [x + 0.004, y - 0.016, z],
        size: [0.6, 1.3, 1],
      });
      parts.push({
        shape: pearl(0.006),
        color: look.pearls,
        ink: false,
        at: [x + 0.004, y - 0.036, z],
      });
    }
  }
  return parts;
}

/* ---------- on the breast ---------- */
const NECK_UP = 0.515; // metres above the hips where the strings go round the neck
const NECK_SIDE = 0.058; // metres to each side of the middle there
const STRINGS = [
  { lowest: 0.36, pendant: false }, // metres above the hips: over the top of the bust
  { lowest: 0.17, pendant: true }, // to above the waist, with a gold pendant
];
const LONG_STRING = { lowest: 0.135, pendant: true }; // Patman's: down to the girdle
const GIRDLE_UP = 0.1; // metres above the hips: the middle of the belt (costume.js)
const GIRDLE_REACH = [0.112, 0.146]; // metres from the middle of the body: half its depth and width there, over the belt

export function necklaceParts(look) {
  if (look.pearls) {
    const parts = [];
    for (const string of STRINGS) parts.push(...pearlString(look, look.pearls, string));
    return parts;
  }
  if (look.longPearls) {
    return [...pearlString(look, look.longPearls, LONG_STRING), ...girdleParts(look.longPearls)];
  }
  return [];
}

// a ring of pearls round the waist, two strings close together
function girdleParts(color) {
  const parts = [];
  const [depth, width] = GIRDLE_REACH;
  const count = Math.round((Math.PI * (depth + width)) / (PEARL_RADIUS * 2.1));
  for (const offset of [-0.007, 0.007]) {
    for (let i = 0; i < count; i++) {
      const angle = ((i + (offset > 0 ? 0.5 : 0)) / count) * Math.PI * 2;
      parts.push({
        shape: pearl(),
        color,
        ink: false,
        at: [Math.cos(angle) * depth, HIP + GIRDLE_UP + offset, Math.sin(angle) * width],
        bone: 'chest',
      });
    }
  }
  return parts;
}

// pearls about a pearl apart along a U from one side of the neck to the other, lying on the body or hanging from it
function pearlString(look, color, { lowest, pendant }) {
  const pointAt = share => {
    const side = share * 2 - 1; // -1 at the left of the neck, 1 at the right
    const up = lerp(lowest, NECK_UP, Math.abs(side) ** 1.7);
    const z = side * NECK_SIDE * lerp(1, 0.75, clamp(1 - Math.abs(side), 0, 1));
    return [hangingFront(look, up, z) + PEARL_RADIUS, HIP + up, z];
  };
  const parts = [];
  const steps = 200;
  let last = pointAt(0);
  parts.push(placedPearl(color, last));
  for (let i = 1; i <= steps; i++) {
    const point = pointAt(i / steps);
    if (distance(point, last) < PEARL_RADIUS * 2.1) continue;
    parts.push(placedPearl(color, point));
    last = point;
  }
  if (pendant) {
    const [x, y, z] = pointAt(0.5);
    parts.push({
      shape: pearl(0.017),
      color: GOLD,
      at: [x + 0.004, y - 0.022, z],
      size: [0.5, 1.4, 1],
      bone: 'chest',
    });
    parts.push({
      shape: pearl(0.008),
      color,
      ink: false,
      at: [x + 0.008, y - 0.05, z],
      bone: 'chest',
    });
  }
  return parts;
}

const placedPearl = (color, at) => ({
  shape: pearl(),
  color,
  ink: false,
  at,
  bone: 'chest',
});
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
