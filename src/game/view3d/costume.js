/* The coat or gown of a person, built from a costume (an entry of LOOK in fighter.js) so that everyone keeps the cloth,
   sash, skirt, spots, mail and colours they have in the painted version: the body of the coat bends at the waist, its
   skirt hangs over the legs (see drape in rig.js). Parts are skinned parts (rig.js) in the bind pose of personBones.js,
   facing +x. */
import * as THREE from 'three';
import { HIP } from './personBones.js';
import { ramp } from './rig.js';
import { limb, loft, mixColor } from './shapes.js';
import { flatSheet, paintBy, roundSheet } from './sheets.js';

const WAIST = HIP + 0.08; // where the skirt hangs from
const NO_FLOOR = -99; // for riders, whose feet hang free

export const ball = (radius, sides = 10) => {
  return new THREE.SphereGeometry(radius, sides, Math.ceil(sides * 0.7));
};

/* ---------- the cloth ---------- */
// how far it is around the chest and the skirt, in metres: whole numbers of each pattern, so that it meets behind
const AROUND = {
  rosettes: [0.99, 1.32],
  mail: [0.95, 1.254],
  quilt: [0.975, 1.275],
  brocade: [0.945, 1.26],
};

// what a costume's cloth is woven or made of: { kind, color }, or null for plain cloth
function clothOf(look) {
  const dark = mixColor(look.cloth, '#14100e', 0.55);
  if (look.spots) return { kind: 'rosettes', color: look.spots };
  if (look.mail) return { kind: 'mail', color: dark };
  if (look.quilt) return { kind: 'quilt', color: dark };
  const isRich =
    look.crown || look.coat >= 0.85 || (look.dress && (look.longHair || look.embroidery));
  if (isRich) return { kind: 'brocade', color: mixColor(look.cloth, look.trim, 0.62) };
  return null;
}

// the pattern laid around the body, by the direction from its middle
function wovenAround(look, isSkirt) {
  const cloth = clothOf(look);
  if (!cloth) return null;
  const around = AROUND[cloth.kind][isSkirt ? 1 : 0];
  const place = (x, y, z) => {
    const share = Math.atan2(z, x) / (Math.PI * 2);
    return [share * around, HIP + 0.6 - y];
  };
  return { ...cloth, place };
}

// the chest bends over the hips at the waist
export const chestOverHips = (x, y) => {
  const share = ramp(HIP - 0.04, HIP + 0.16, y);
  return { chest: share, hips: 1 - share };
};

/* ---------- the body of the coat ---------- */
// half depth and half width of the body at heights above the hips
const MAN_BODY = [
  [-0.06, 0, 0.115, 0.16],
  [0.06, 0, 0.108, 0.148],
  [0.14, 0.002, 0.107, 0.148],
  [0.24, 0.006, 0.119, 0.166],
  [0.36, 0.01, 0.126, 0.186],
  [0.43, 0.004, 0.115, 0.188],
  [0.475, -0.004, 0.096, 0.172],
  [0.505, -0.006, 0.078, 0.128],
  [0.535, -0.006, 0.058, 0.07],
];
const WOMAN_BODY = [
  [-0.06, 0, 0.112, 0.152],
  [0.06, 0, 0.096, 0.126],
  [0.14, 0.002, 0.093, 0.118],
  [0.24, 0.008, 0.107, 0.136],
  [0.34, 0.02, 0.126, 0.152],
  [0.42, 0.006, 0.104, 0.162],
  [0.47, -0.002, 0.084, 0.148],
  [0.5, -0.004, 0.066, 0.108],
  [0.533, -0.006, 0.05, 0.06],
];

// the rows of a table of the body, the chest and shoulders made broader by look.broad (1 for an ordinary man)
export function bodyOf(look) {
  if (look.dress) return WOMAN_BODY;
  const broad = look.broad || 1;
  return MAN_BODY.map(([up, x, depth, width]) => {
    const share = ramp(0.1, 0.3, up) * ramp(0.52, 0.47, up);
    const grown = 1 + (broad - 1) * share;
    return [up, x, depth * (1 + (grown - 1) * 0.5), width * grown];
  });
}

// the middle, half depth and half width of the body at a height above the hips, between two rows of its table
function bodyAt(body, up) {
  const above = Math.min(
    body.length - 1,
    Math.max(
      1,
      body.findIndex(row => row[0] >= up),
    ),
  );
  const [lowUp, lowX, lowDepth, lowWidth] = body[above - 1];
  const [highUp, highX, highDepth, highWidth] = body[above];
  const share = (up - lowUp) / (highUp - lowUp);
  return {
    middle: lowX + (highX - lowX) * share,
    depth: lowDepth + (highDepth - lowDepth) * share,
    width: lowWidth + (highWidth - lowWidth) * share,
  };
}

// how far forward (x, in metres) the front of the body is at a height above the hips and z to the side
function frontAt(body, up, z) {
  const { middle, depth, width } = bodyAt(body, up);
  const round = Math.sqrt(Math.max(0, 1 - (z / width) ** 2));
  return middle + depth * round;
}

/* Where a string or a braid hanging down the front of a look lies at a height above the hips and z to the side: on the
   body, or, below the bust, hanging straight down from it. In metres forward. */
export function hangingFront(look, up, z) {
  const body = bodyOf(look);
  const top = body[body.length - 1][0];
  let front = frontAt(body, Math.min(up, top), z);
  for (let above = up; above < top; above += 0.01) front = Math.max(front, frontAt(body, above, z));
  return front;
}

/* How far out a standing gown reaches at a height y above the ground, with its folds: { deep } behind, { wide } to each
   side, in metres. A long veil falls over it (drapes.js). */
export function gownReach(look, y) {
  const { length, spread } = skirtShape(look, false);
  const down = Math.min(1, Math.max(0, (WAIST - y) / length));
  const flare = spread * (0.25 * down + 0.75 * down * down) + 0.06 * ramp(0, 0.2, down);
  const folds = 0.02;
  return { deep: 0.1 + flare + folds, wide: 0.135 + flare + folds };
}

// from the waist to the neck: chest, shoulders, collar, the bordered opening and the sash
export function torsoParts(look) {
  const { cloth, trim } = look;
  const clothDark = look.clothDark || mixColor(cloth, '#000000', 0.3);
  const body = bodyOf(look);
  const coat = loft(
    body.map(([up, x, depth, width]) => [x, HIP + up, depth, width, up < 0 ? clothDark : cloth]),
    18,
  );
  // the coat laps over a little to the right of the middle; an embroidered coat has a broad band of gold down it
  const opening = look.embroidery ? 0.042 : look.dress ? 0.018 : 0.022;
  const frontEdge = (x, y, z) => (x > 0 ? Math.abs(z) / opening : 9);
  // embroidery also runs round the shoulders, as a yoke below the collar
  const yoke = y => (HIP + 0.505 - y) / 0.05;
  const distance = look.embroidery ? (x, y, z) => Math.min(frontEdge(x, y, z), yoke(y)) : frontEdge;
  const parts = [
    {
      shape: coat,
      weigh: chestOverHips,
      weave: wovenAround(look, false),
      border: { color: trim, distance },
    },
    neckPart(look),
    ...(look.bareArms ? [openNeck(look, body)] : collarParts(look)),
    ...sashParts(look),
  ];
  for (const side of [-1, 1]) {
    parts.push({
      shape: ball(0.066, 12),
      color: cloth,
      at: [-0.002, HIP + 0.424, side * (look.dress ? 0.146 : 0.166)],
      size: [0.95, 0.84, 1],
      bone: 'chest',
      weave: look.embroidery ? embroideredShoulder(look) : wovenAround(look, false),
    });
  }
  if (!look.dress && !look.bareArms) parts.push(...frogging(trim));
  return parts;
}

function neckPart(look) {
  const width = look.dress ? 0.86 : 1;
  return {
    shape: new THREE.CylinderGeometry(0.046 * width, 0.056 * width, 0.15, 12),
    color: mixColor(look.skin, '#5a2a1a', 0.12),
    at: [0.004, HIP + 0.565, 0],
    weigh: (x, y) => {
      const share = ramp(HIP + 0.55, HIP + 0.63, y);
      return { head: share, chest: 1 - share };
    },
  };
}

// a rough tunic has no collar: it is open in a point down to the breastbone
function openNeck(look, body) {
  const top = 0.53;
  const bottom = 0.33;
  const placeAt = (down, across) => {
    const up = top + (bottom - top) * down;
    const z = (0.5 - across) * 2 * (0.062 * (1 - down) ** 0.8 + 0.002);
    return [frontAt(body, up, z) + 0.006, HIP + up, z];
  };
  return {
    shape: flatSheet(placeAt, 8, 8, 0.004),
    color: mixColor(look.skin, '#5a2a1a', 0.08),
    bone: 'chest',
  };
}

// the round of the shoulder thick with gold flowers
function embroideredShoulder(look) {
  const place = (x, y, z) => [(x + z) * 1.6, y * 1.6];
  return { kind: 'brocade', color: look.embroidery, place };
}

// a standing collar; with the panther's skin a thick roll of its fur lies over the shoulders
function collarParts(look) {
  const collar = {
    shape: new THREE.TorusGeometry(look.dress ? 0.058 : 0.066, 0.018, 7, 18),
    color: look.trim,
    at: [0, HIP + 0.525, 0],
    turn: [Math.PI / 2, 0.14, 0],
    bone: 'chest',
  };
  if (!look.spots) return [collar];
  const fur = {
    shape: new THREE.TorusGeometry(0.093, 0.036, 9, 24),
    color: look.cloth,
    at: [-0.004, HIP + 0.505, 0],
    turn: [Math.PI / 2, 0.2, 0],
    size: [1, 1.25, 1],
    bone: 'chest',
    weave: {
      kind: 'strands',
      color: look.clothDark,
      place: (x, y, z) => [Math.atan2(z, x) * 0.1, Math.hypot(x, z)],
    },
  };
  return [collar, fur];
}

// four braided loops across the chest, each closed with a knot
function frogging(trim) {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const up = HIP + 0.23 + i * 0.062;
    const depth = 0.12 + Math.sin((i / 3) * 2.2) * 0.008;
    for (const side of [-1, 1]) {
      parts.push({
        shape: new THREE.BoxGeometry(0.006, 0.011, 0.05),
        color: trim,
        at: [depth, up, side * 0.045],
        turn: [0, side * 0.32, 0],
        bone: 'chest',
        ink: false,
      });
    }
    parts.push({ shape: ball(0.009, 6), color: trim, at: [depth + 0.008, up, 0], bone: 'chest' });
  }
  return parts;
}

// a broad sash wound around the waist, knotted at the side, its two ends falling over the skirt
function sashParts(look) {
  const color = look.sash || look.trim;
  const slim = look.sash ? 1 : 0.55; // without a sash there is only a narrow belt
  const size = look.dress ? 0.82 : 1;
  const middle = HIP + 0.1;
  const wrap = loft(
    [-0.052, -0.03, 0.005, 0.034, 0.052].map((up, i) => {
      const swell = [0, 0.01, 0.013, 0.01, 0][i];
      return [0.001, middle + up * slim, 0.112 * size + swell, 0.152 * size + swell];
    }),
    18,
  );
  const dark = mixColor(color, '#1c120c', 0.45);
  const parts = [
    {
      shape: wrap,
      color,
      weigh: chestOverHips,
      weave: {
        kind: 'wraps',
        color: dark,
        place: (x, y, z) => [z * 4, (y - middle) / 0.052 + z * 0.8],
      },
    },
  ];
  if (!look.sash) return parts;
  const knot = { x: 0.1, z: -0.085 };
  parts.push({
    shape: ball(0.026, 8),
    color,
    at: [knot.x + 0.012, middle, knot.z],
    size: [0.8, 1.1, 1],
    bone: 'hips',
  });
  for (const [length, lean] of [
    [0.34, 0.1],
    [0.27, -0.12],
  ]) {
    parts.push({
      shape: limb(
        [
          [0, 0.008, 0.014],
          [length * 0.5, 0.007, 0.026],
          [length, 0.006, 0.034],
        ],
        6,
      ),
      color: mixColor(color, '#1c120c', lean > 0 ? 0 : 0.14),
      at: [knot.x + 0.03, middle, knot.z],
      turn: [lean, 0.65, 0.12],
      weigh: (x, y) => {
        const share = ramp(middle, middle - 0.2, y);
        return { hips: 1 - share * 0.6, hipL: share * 0.6 };
      },
      weave: {
        kind: 'stripes',
        color: look.trim,
        place: (x, y) => [x, y - middle + length + 0.01],
      },
    });
  }
  return parts;
}

/* ---------- the skirt ----------
   look.coat is how far down it reaches, 0 (just below the knee) to 1 (to the ankle); a gown reaches the ground. In the
   saddle it is shorter and spread over the horse's back. */
export function skirtShape(look, isRiding) {
  const reach = look.dress ? 1 : look.coat || 0;
  let hem = Math.max(0.07, 0.44 - reach * 0.44);
  if (look.dress) hem = 0.015;
  if (isRiding) hem = look.dress ? 0.3 : Math.max(hem, 0.52);
  return { hem, length: WAIST - hem, spread: isRiding ? 0.16 : 0.06 + reach * 0.12 };
}

export function skirtParts(look, { riding = false } = {}) {
  const { hem, length, spread } = skirtShape(look, riding);
  const { cloth, trim } = look;
  const waist = look.dress ? [0.1, 0.135] : [0.112, 0.155];
  const folds = look.dress ? 10 : 8;
  const placeAt = (down, across) => {
    const angle = Math.PI * (1 + across * 2); // from the middle of the back, round by the left, to the back again
    const flare =
      spread * (0.25 * down + 0.75 * down * down) +
      (look.dress ? 0.06 : 0.034) * ramp(0, 0.2, down);
    const front = look.dress
      ? 1
      : ramp(0.16, 0.5, Math.abs(Math.sin(angle / 2 - Math.PI / 2 + Math.PI / 2)));
    const fold = Math.cos(angle * folds) * 0.02 * ramp(0.05, 0.8, down) * front;
    // in the saddle the back of the coat lies on the horse
    const lift = riding && Math.cos(angle) < 0 ? -Math.cos(angle) * length * 0.45 * down : 0;
    return [
      -0.008 * down + Math.cos(angle) * (waist[0] + flare + fold),
      WAIST - length * down + lift,
      Math.sin(angle) * (waist[1] + flare + fold),
    ];
  };
  const isFold = angle => Math.cos(angle * folds) < -0.4;
  const shadow = mixColor(cloth, look.clothDark || '#000000', 0.75);
  const shape = paintBy(roundSheet(placeAt, 10, folds * 5), (x, y, z) => {
    return isFold(Math.atan2(z, x + 0.005)) && y < WAIST - 0.12 ? shadow : cloth;
  });
  const hemWidth = look.dress || look.embroidery ? 0.05 : 0.032;
  const frontWidth = look.embroidery ? 0.03 : 0.022;
  const distance = (x, y, z) => {
    const fromHem = (y - hem) / hemWidth;
    if (look.dress || x < 0) return fromHem;
    return Math.min(fromHem, Math.abs(z) / frontWidth);
  };
  const drape = { spread: look.dress ? 0.26 : 0.07, floor: riding ? NO_FLOOR : 0.012 };
  return [
    {
      shape,
      bone: 'hips',
      drape,
      weave: wovenAround(look, true),
      border: { color: trim, distance },
    },
  ];
}

export { HIP };
