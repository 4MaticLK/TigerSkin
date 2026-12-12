/* The shape of a great cat: lion, panther or leopard, from a LOOK with `beast`. Its fields: beast, fur, furDark, belly,
   mane and maneLight (a lion), spots (a panther or leopard). It is one skinned shape (rig.js), in metres, facing +x.
   The head is in catHead.js. */
import * as THREE from 'three';
import { mixColor } from './shapes.js';
import {
  CAT_BONE_NAMES,
  CAT_JOINTS,
  FORELEG,
  HEAD_AT,
  HINDLEG,
  LEG_GAP,
  SIDES,
  TAIL_JOINTS,
} from './catBones.js';
import { catHeadParts } from './catHead.js';
import { bakeSkinned, ramp } from './rig.js';
import { paintBy, roundSheet, tubeSheet } from './sheets.js';

const TAU = Math.PI * 2;
const ball = (columns, rows) => new THREE.SphereGeometry(1, columns, rows);

/* ---------- fur ---------- */

// the colour of the coat: pale underneath, darker along the back
function coatColor(look, y, bottom, top) {
  const height = top - bottom;
  const belly = mixColor(look.belly, look.fur, ramp(bottom, bottom + height * 0.3, y));
  return mixColor(belly, look.furDark, ramp(bottom + height * 0.72, top, y) * 0.6);
}

// rosettes on a spotted cat, short combed hair on a lion; place says where a point lies on the skin
function coatWeave(look, place) {
  if (look.spots) return { kind: 'rosettes', color: look.spots, place };
  const comb = (x, y, z) => place(x, y, z).reverse();
  return { kind: 'strands', color: mixColor(look.fur, look.furDark, 0.3), place: comb };
}

/* ---------- body ---------- */
// from the root of the tail to behind the ears: [x, y, half height, half width]
const BODY = [
  [-0.7, 0.86, 0.02, 0.02],
  [-0.665, 0.85, 0.1, 0.085],
  [-0.56, 0.81, 0.175, 0.15],
  [-0.4, 0.79, 0.2, 0.172],
  [-0.2, 0.795, 0.172, 0.152],
  [0, 0.78, 0.182, 0.16],
  [0.2, 0.77, 0.212, 0.175],
  [0.36, 0.785, 0.222, 0.178],
  [0.48, 0.85, 0.19, 0.152],
  [0.59, 0.935, 0.145, 0.118],
  [0.7, 1.01, 0.115, 0.1],
  [0.77, 1.045, 0.08, 0.08],
];

function bodyShares(x) {
  const { pelvis, spine, chest, neck } = CAT_JOINTS;
  const overSpine = ramp(pelvis[0] + 0.12, spine[0] + 0.1, x);
  const overChest = ramp(spine[0] + 0.06, chest[0] + 0.02, x);
  const overNeck = ramp(chest[0] + 0.14, neck[0] + 0.08, x);
  const overHead = ramp(neck[0] + 0.12, HEAD_AT[0], x);
  return {
    pelvis: 1 - overSpine,
    spine: overSpine * (1 - overChest),
    chest: overSpine * overChest * (1 - overNeck),
    neck: overNeck * (1 - overHead),
    head: overHead,
  };
}

function bodyPart(look) {
  const shape = paintBy(tubeSheet(BODY, 34, 26), (x, y) => {
    const lift = Math.max(0, x - 0.36) * 0.75; // the throat rises toward the head
    return coatColor(look, y, 0.58 + lift, 1.0 + lift);
  });
  const around = (x, y, z) => [x, Math.atan2(z, y - 0.78) * 0.19];
  return { shape, weigh: bodyShares, weave: coatWeave(look, around) };
}

/* ---------- legs ---------- */
// each row of these is [x, y, half of it front to back, half of it side to side]
const FORELEG_CUTS = [
  [0.36, 0.9, 0.03, 0.02],
  [0.375, 0.84, 0.115, 0.05],
  [0.375, 0.7, 0.125, 0.072],
  [0.345, 0.55, 0.088, 0.064],
  [0.335, 0.42, 0.068, 0.054],
  [0.37, 0.26, 0.053, 0.045],
  [0.395, 0.13, 0.045, 0.042],
  [0.4, 0.07, 0.046, 0.044],
];
const HINDLEG_CUTS = [
  [-0.46, 0.94, 0.03, 0.02],
  [-0.45, 0.87, 0.13, 0.055],
  [-0.43, 0.73, 0.165, 0.085],
  [-0.39, 0.58, 0.125, 0.078],
  [-0.385, 0.46, 0.084, 0.06],
  [-0.5, 0.345, 0.052, 0.042],
  [-0.588, 0.265, 0.046, 0.036],
  [-0.565, 0.15, 0.038, 0.036],
  [-0.535, 0.06, 0.04, 0.04],
];

function foreShares(name) {
  const elbowUp = FORELEG.elbow[1];
  return (x, y) => {
    const lower = 1 - ramp(elbowUp - 0.06, elbowUp + 0.06, y);
    const foot = 1 - ramp(0.06, 0.13, y);
    const carried = ramp(0.74, 0.9, y) * 0.5; // the shoulder blade moves half with the chest
    return {
      chest: carried,
      [`shoulder${name}`]: (1 - lower) * (1 - carried),
      [`elbow${name}`]: lower * (1 - foot),
      [`paw${name}`]: foot,
    };
  };
}

function hindShares(name) {
  const { knee, hock } = HINDLEG;
  return (x, y) => {
    const shin = 1 - ramp(knee[1] - 0.07, knee[1] + 0.07, y);
    const heel = 1 - ramp(hock[1] - 0.035, hock[1] + 0.035, y);
    const foot = 1 - ramp(0.05, 0.11, y);
    const carried = ramp(0.76, 0.92, y) * 0.6;
    return {
      pelvis: carried,
      [`hip${name}`]: (1 - shin) * (1 - carried),
      [`knee${name}`]: shin * (1 - heel),
      [`hock${name}`]: heel * (1 - foot),
      [`hindPaw${name}`]: foot,
    };
  };
}

// the middle of a leg at a height, front to back
function legMiddle(cuts, height) {
  const below = cuts.find(cut => cut[1] <= height) || cuts[cuts.length - 1];
  const above = cuts[Math.max(0, cuts.indexOf(below) - 1)];
  const share = ramp(below[1], above[1] + 0.001, height);
  return below[0] + (above[0] - below[0]) * share;
}

function legPart(look, cuts, side, weigh) {
  const middle = side * LEG_GAP;
  const shape = paintBy(tubeSheet(cuts, 22, 14, middle), (x, y) => {
    return mixColor(look.fur, look.belly, (1 - ramp(0.1, 0.5, y)) * 0.45);
  });
  const skin = (x, y, z) => [y + side * 0.4, Math.atan2(z - middle, x - legMiddle(cuts, y)) * 0.06];
  return { shape, weigh, weave: coatWeave(look, skin) };
}

// a broad soft foot with four toes; the claws are out
function pawParts(look, [x], side, bone, size) {
  const pale = mixColor(look.fur, look.belly, 0.5);
  const z = side * LEG_GAP;
  const pad = [0.075 * size, 0.045, 0.058 * size];
  const parts = [
    { shape: ball(12, 8), color: pale, at: [x + 0.028 * size, 0.045, z], size: pad, bone },
  ];
  for (let toe = 0; toe < 4; toe++) {
    const spread = (toe - 1.5) * 0.028 * size;
    const front = x + (0.092 - Math.abs(toe - 1.5) * 0.011) * size;
    parts.push({
      shape: ball(8, 6),
      color: pale,
      at: [front, 0.032, z + spread],
      size: [0.032 * size, 0.029, 0.018 * size],
      bone,
    });
    parts.push({
      shape: new THREE.ConeGeometry(0.0065, 0.042, 5),
      color: '#f2ead6',
      at: [front + 0.037 * size, 0.024, z + spread],
      turn: [0, 0, -Math.PI / 2 - 0.5],
      bone,
      ink: false,
    });
  }
  return parts;
}

/* ---------- tail ---------- */
function tailShares(x) {
  const shares = {};
  let rest = 1;
  for (let i = 3; i > 0; i--) {
    const past = ramp(TAIL_JOINTS[i][0] + 0.07, TAIL_JOINTS[i][0] - 0.07, x);
    shares[`tail${i}`] = rest * past;
    rest *= 1 - past;
  }
  const inBody = ramp(-0.72, -0.64, x) * rest;
  shares.pelvis = inBody;
  shares.tail0 = rest - inBody;
  return shares;
}

const TUFT = [
  [-1.2, 0.365, 0.02, 0.02],
  [-1.27, 0.34, 0.052, 0.048],
  [-1.34, 0.325, 0.05, 0.045],
  [-1.43, 0.32, 0.003, 0.003],
];

function tailParts(look) {
  const thickness = [0.046, 0.04, 0.034, 0.03, 0.026];
  const cuts = TAIL_JOINTS.map(([x, y], i) => [x, y, thickness[i], thickness[i]]);
  cuts.push([-1.33, 0.335, 0.004, 0.004]);
  const tipColor = look.spots || look.furDark;
  const shape = paintBy(tubeSheet(cuts, 24, 10), x => {
    return mixColor(look.fur, tipColor, 1 - ramp(-1.28, -1.16, x));
  });
  const along = (x, y, z) => [x * 1.15, z];
  const parts = [{ shape, weigh: tailShares, weave: coatWeave(look, along) }];
  if (look.mane) {
    const shapeOfTuft = tubeSheet(TUFT, 8, 9);
    parts.push({ shape: shapeOfTuft, color: look.mane, bone: 'tail3', weave: maneWeave(look) });
  }
  return parts;
}

/* ---------- mane ---------- */
function maneWeave(look) {
  return {
    kind: 'strands',
    color: look.maneLight || mixColor(look.mane, '#ffffff', 0.2),
    place: (x, y, z) => [Math.atan2(z, y - 0.98) * 0.16, x],
  };
}

/* The mane lies in four rings of locks, one over the other from the shoulders to the face. Each is a collar that stands
   out from the neck and ends in points. front, back: x of its front edge and of the points; inner, outer: the radius
   there; hanging: how much lower it hangs under the throat; bones: what carries the points and the front edge. */
const MANE_RINGS = [
  {
    front: 0.5,
    back: 0.17,
    y: 0.9,
    inner: 0.16,
    outer: 0.315,
    locks: 15,
    hanging: 0.1,
    bones: ['chest', 'chest'],
  },
  {
    front: 0.6,
    back: 0.3,
    y: 0.96,
    inner: 0.15,
    outer: 0.315,
    locks: 14,
    hanging: 0.13,
    bones: ['chest', 'neck'],
  },
  {
    front: 0.7,
    back: 0.45,
    y: 1.02,
    inner: 0.13,
    outer: 0.295,
    locks: 13,
    hanging: 0.14,
    bones: ['neck', 'neck'],
  },
  {
    front: 0.82,
    back: 0.62,
    y: 1.055,
    inner: 0.092,
    outer: 0.245,
    locks: 12,
    hanging: 0.12,
    bones: ['neck', 'head'],
  },
];

function maneRing({ front, back, y, inner, outer, locks, hanging }, turned) {
  return roundSheet(
    (down, across) => {
      const angle = across * TAU;
      // 0 in the middle of a lock, 1 between two
      const gap = Math.abs(((across * locks + turned) % 1) - 0.5) * 2;
      const under = Math.max(0, -Math.cos(angle));
      const length = down * (1 - gap * gap * 0.4 * ramp(0.35, 1, down));
      const swell = Math.sin(Math.min(1, length * 1.25) * Math.PI * 0.5);
      const groove = 1 - gap * 0.07 * Math.sin(down * Math.PI);
      const radius = (inner + (outer - inner) * swell + under * hanging * length) * groove;
      const x = front + (back - front) * length ** 1.25 + under * 0.1 * length;
      return [x, y + Math.cos(angle) * radius, -Math.sin(angle) * radius * 0.86];
    },
    9,
    locks * 4,
  );
}

function maneParts(look) {
  if (!look.mane) return [];
  const weave = maneWeave(look);
  return MANE_RINGS.map((ring, i) => {
    const color = mixColor(look.mane, look.maneLight || look.furDark, i / 3.2);
    const [behind, before] = ring.bones;
    const weigh = x => {
      const share = 0.4 + ramp(ring.back, ring.front, x) * 0.6;
      return behind === before ? { [before]: 1 } : { [behind]: 1 - share, [before]: share };
    };
    return { shape: maneRing(ring, i % 2 ? 0.5 : 0), color, weigh, weave };
  });
}

/* ---------- the whole cat ---------- */
const kept = new Map(); // look -> { paint, ink }: the few cats of the game are kept for good

export function catShapes(look) {
  if (kept.has(look)) return kept.get(look);
  const parts = [bodyPart(look), ...tailParts(look), ...catHeadParts(look), ...maneParts(look)];
  for (const side of SIDES) {
    const name = side < 0 ? 'L' : 'R';
    parts.push(legPart(look, FORELEG_CUTS, side, foreShares(name)));
    parts.push(legPart(look, HINDLEG_CUTS, side, hindShares(name)));
    parts.push(...pawParts(look, FORELEG.paw, side, `paw${name}`, 1.08));
    parts.push(...pawParts(look, HINDLEG.paw, side, `hindPaw${name}`, 0.95));
  }
  const shapes = bakeSkinned(parts, CAT_BONE_NAMES);
  kept.set(look, shapes);
  return shapes;
}
