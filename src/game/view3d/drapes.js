/* Cloth and hair that hang from the shoulders: capes, veils, long hair and braids. They are sheets (sheets.js) carried by three
   bones that hang one below the other (cape1 to cape3 in personBones.js), and hangCape moves those bones: they swing
   with the wind and the body, and keep clear of the back and of a leg that is drawn behind. */
import * as THREE from 'three';
import { clamp, lerp } from '../engine/core.js';
import { hangingFront, gownReach } from './costume.js';
import { BIND, FACE_CENTRE, HIP, SHOULDER } from './personBones.js';
import { ramp } from './rig.js';
import { mixColor } from './shapes.js';
import { flatSheet, paintBy } from './sheets.js';

const SHOULDERS = HIP + SHOULDER;
const CHAIN = ['cape1', 'cape2', 'cape3'];

// which of the three hanging bones carries a point, by its height
export function hangingShares(y) {
  const toSecond = ramp(BIND.cape2[1] + 0.07, BIND.cape2[1] - 0.07, y);
  const toThird = ramp(BIND.cape3[1] + 0.07, BIND.cape3[1] - 0.07, y);
  return { cape1: 1 - toSecond, cape2: toSecond * (1 - toThird), cape3: toThird };
}

/* ---------- the cape ---------- */
// it lies around the shoulders, is clasped at the front, and widens toward the hem in deep folds
export function capeParts(look) {
  if (!look.cape) return [];
  const bottom = 0.3;
  const top = SHOULDERS + 0.078;
  const placeAt = (down, across) => {
    const side = across * 2 - 1; // -1 the left edge, 1 the right
    const y = lerp(top, bottom, down);
    const onShoulders = ramp(0.22, 0, down);
    // around the neck at the top, over the shoulders, then a wide curve behind the back
    const reach = lerp(0.62, 0.95, onShoulders) * Math.PI;
    const angle = Math.PI - side * reach * lerp(1, 0.78, ramp(0.1, 0.5, down));
    const wide = lerp(0.085, 0.246, ramp(0, 0.14, down)) + 0.11 * ramp(0.15, 1, down);
    const deep = lerp(0.08, 0.158, ramp(0, 0.1, down)) + 0.04 * ramp(0.1, 1, down);
    const fold = Math.cos(side * Math.PI * 5) * 0.024 * ramp(0.12, 0.8, down);
    return [
      -0.012 - 0.03 * ramp(0.2, 1, down) + Math.cos(angle) * (deep + fold),
      y + Math.abs(side) ** 3 * 0.03 * down,
      Math.sin(angle) * (wide + fold),
    ];
  };
  const cloth = look.cape;
  const lining = mixColor(cloth, '#1c120c', 0.35);
  const isFur = look.spots && look.cape === look.cloth;
  const shape = flatSheet(placeAt, 10, 30, 0.01);
  const weigh = (x, y) => {
    const free = ramp(SHOULDERS + 0.01, SHOULDERS - 0.12, y);
    const shares = hangingShares(y);
    shares.cape1 *= free;
    return { chest: 1 - free, ...shares };
  };
  const edge = (x, y) => (y - bottom) / 0.035;
  const part = { shape, color: cloth, weigh, border: { color: look.trim, distance: edge } };
  if (isFur) {
    part.weave = {
      kind: 'rosettes',
      color: look.spots,
      place: (x, y, z) => [z * 1.1 + 2, y],
    };
  } else {
    paintBy(shape, (x, y, z) => (Math.sin(z * 34) < -0.45 && y < SHOULDERS - 0.1 ? lining : cloth));
  }
  const clasp = {
    shape: flatClasp(),
    color: '#e3b85a',
    at: [0.074, SHOULDERS + 0.04, 0],
    bone: 'chest',
  };
  return [part, clasp];
}

const flatClasp = () =>
  flatSheet((down, across) => [0.01, 0.018 - down * 0.036, across * 0.07 - 0.035], 1, 2, 0.012);

/* ---------- veils and long hair ---------- */
/* Both fall from the crown of the head, over the shoulders and down the back. The head carries them down to the neck,
   the hanging bones below. */
function fallingWeigh(x, y) {
  const toBack = ramp(FACE_CENTRE[1] - 0.07, SHOULDERS - 0.02, y);
  const shares = hangingShares(y);
  shares.cape1 *= toBack;
  return { head: 1 - toBack, ...shares };
}

// riding is true in the saddle, where a long veil (look.veilHem) is only as long as an ordinary one
export function veilParts(look, { riding = false } = {}) {
  const parts = [];
  if (look.hat === 'veil') parts.push(veil(look, riding));
  if (look.longHair) parts.push(...hairFall(look));
  return parts;
}

function veil(look, riding) {
  const cloth = look.veil || '#f6f0e4';
  const [faceX, faceY] = FACE_CENTRE;
  const waistLength = look.longHair ? 0.72 : 0.78; // metres above the ground: an ordinary veil ends at the waist
  const bottom = look.veilHem && !riding ? look.veilHem : waistLength;
  const crown = faceY + 0.135;
  const placeAt = (down, across) => {
    const side = across * 2 - 1;
    // the first third goes over the skull, as rings that widen from the crown; the rest falls
    if (down < 0.34) {
      const round = (down / 0.34) * 1.62; // radians down from the crown
      const open = lerp(1, 0.66, ramp(0.35, 1.35, round)) * Math.PI;
      const angle = Math.PI - side * open;
      const ring = Math.sin(round);
      return [
        faceX - 0.014 + Math.cos(angle) * ring * 0.128,
        faceY + 0.008 + Math.cos(round) * 0.13,
        Math.sin(angle) * ring * 0.116,
      ];
    }
    const fall = (down - 0.34) / 0.66;
    const y = lerp(faceY, bottom, fall);
    const atNeck = ramp(0.0, 0.14, fall);
    const atShoulders = ramp(0.16, 0.34, fall);
    const open = lerp(0.66, lerp(0.6, 0.5, atShoulders), atNeck) * Math.PI;
    const wide = lerp(lerp(0.116, 0.112, atNeck), 0.205, atShoulders) + 0.02 * fall;
    const deep = lerp(lerp(0.128, 0.12, atNeck), 0.135, atShoulders) + 0.04 * ramp(0.4, 1, fall);
    const angle = Math.PI - side * open;
    const fold = Math.cos(side * Math.PI * 5) * 0.014 * ramp(0.25, 0.7, fall);
    // a veil longer than the waist falls over the gown, so it widens as the skirt does
    const gown = y < waistLength ? gownReach(look, y) : { deep: 0, wide: 0 };
    const clearDeep = Math.max(deep, gown.deep + 0.03);
    const clearWide = Math.max(wide, gown.wide + 0.03);
    return [
      lerp(faceX - 0.014, -0.02, atNeck) + Math.cos(angle) * (clearDeep + fold),
      y,
      Math.sin(angle) * (clearWide + fold),
    ];
  };
  const shadow = mixColor(cloth, '#5a4a44', 0.22);
  const shape = paintBy(flatSheet(placeAt, 20, 26, 0.007), (x, y, z) => {
    return Math.sin(z * 46 + 1.4) < -0.5 && y < SHOULDERS && y < crown ? shadow : cloth;
  });
  const border = { color: look.trim, distance: (x, y) => (y - bottom) / 0.03 };
  return { shape, weigh: fallingWeigh, border };
}

// hair down the back to the waist, and a long tress in front of each shoulder
function hairFall(look) {
  const { hair } = look;
  const [faceX, faceY] = FACE_CENTRE;
  const bottom = look.hat === 'veil' ? 0.98 : 0.88;
  const light = mixColor(hair, '#b08060', 0.3);
  const weave = {
    kind: 'strands',
    color: light,
    place: (x, y, z) => [Math.atan2(z, x + 0.1) * 0.12, y],
  };
  const back = flatSheet(
    (down, across) => {
      const side = across * 2 - 1;
      // it starts as a cap on the crown of the head
      const round = Math.min(1, down / 0.2) * 1.5;
      const y =
        down < 0.2 ? faceY + Math.cos(round) * 0.128 : lerp(faceY, bottom, (down - 0.2) / 0.8);
      const atShoulders = ramp(0.36, 0.55, down);
      const onCrown = down < 0.2 ? Math.sin(round) : 1;
      const angle = Math.PI - side * lerp(0.6, 0.42, atShoulders) * Math.PI;
      const wide = onCrown * (lerp(0.1, 0.155, atShoulders) - 0.07 * ramp(0.7, 1, down));
      const deep = onCrown * (lerp(0.115, 0.142, atShoulders) + 0.015 * ramp(0.6, 1, down));
      return [
        lerp(faceX - 0.02, -0.005, ramp(0.25, 0.5, down)) + Math.cos(angle) * deep,
        y,
        Math.sin(angle) * wide,
      ];
    },
    15,
    14,
    0.016,
  );
  // under a veil only the tresses show
  const parts =
    look.hat === 'veil' ? [] : [{ shape: back, color: hair, weigh: fallingWeigh, weave }];
  for (const side of [-1, 1]) {
    if (look.braids) parts.push(...braid(look, side));
    else parts.push(tress(look, side, weave));
  }
  return parts;
}

function tress(look, side, weave) {
  const [faceX, faceY] = FACE_CENTRE;
  const length = look.dress ? 0.46 : 0.3;
  const shape = flatSheet(
    (down, across) => {
      const around = (across - 0.5) * 2;
      const thin = lerp(0.02, 0.017, down) * (1 - 0.75 * ramp(0.85, 1, down));
      const y = faceY + 0.03 - down * length;
      // from the temple, behind the cheek, forward over the collarbone
      const x = faceX + lerp(0.035, 0.1, ramp(0.35, 0.75, down)) - 0.012 * ramp(0, 0.2, down);
      const z = side * lerp(0.088, 0.085, down);
      return [x + around * thin * 0.9, y, z + side * (1 - around * around) * thin];
    },
    9,
    4,
    0.012,
  );
  const weigh = (x, y) => {
    const toChest = ramp(faceY - 0.1, SHOULDERS, y);
    return { head: 1 - toChest, chest: toChest };
  };
  return { shape, color: look.hair, weigh, weave };
}

/* A long braid in front of each shoulder, down to the hips, plaited in three and tied at the end with a gold band and a
   tassel (look.braids in LOOK is the colour of the ties). It lies on the chest, over the bust, as a braid would. */
const BRAID_LENGTH = 0.68; // metres from the temple to the tie
const BRAID_RADIUS = 0.019; // metres: half the width of the braid at the top

function braid(look, side) {
  const [faceX, faceY] = FACE_CENTRE;
  const top = faceY + 0.03;
  const z = side * 0.082; // metres to the side of the middle: in front of the shoulder
  // where the middle of the braid lies at a share of its length: behind the cheek, then over the collarbone and chest
  const middleAt = down => {
    const y = top - down * BRAID_LENGTH;
    const byFace = faceX + lerp(0.035, 0.1, ramp(0.25, 0.5, down)) - 0.012 * ramp(0, 0.2, down);
    const up = clamp(y - HIP, 0, 0.53); // metres above the hips, within the table of the body
    const onChest = Math.max(byFace, hangingFront(look, up, z) + BRAID_RADIUS);
    return [lerp(byFace, onChest, ramp(0.3, 0.45, down)), y];
  };
  const thickAt = down => BRAID_RADIUS * lerp(1, 0.62, down);
  const shape = flatSheet(
    (down, across) => {
      const around = (across - 0.5) * 2;
      const [x, y] = middleAt(down);
      const thick = thickAt(down);
      return [x + around * thick, y, z + side * (1 - around * around) * thick];
    },
    24,
    6,
    0.012,
  );
  const weigh = (x, y) => {
    const toChest = ramp(faceY - 0.1, SHOULDERS, y);
    return { head: 1 - toChest, chest: toChest };
  };
  // u: across the braid from its middle, v: down it; both in metres
  const place = (x, y) => [x - middleAt(clamp((top - y) / BRAID_LENGTH, 0, 1))[0], y];
  const plait = { kind: 'plait', color: mixColor(look.hair, '#b08060', 0.35), place };
  const [endX, endY] = middleAt(1);
  const tie = look.braids;
  return [
    { shape, color: look.hair, weigh, weave: plait },
    {
      shape: new THREE.CylinderGeometry(0.013, 0.013, 0.022, 10),
      color: tie,
      at: [endX, endY, z],
      bone: 'chest',
    },
    {
      shape: new THREE.ConeGeometry(0.016, 0.07, 8),
      color: look.hair,
      at: [endX, endY - 0.045, z],
      turn: [Math.PI, 0, 0],
      bone: 'chest',
      weave: { kind: 'strands', color: mixColor(look.hair, '#b08060', 0.3), place },
    },
  ];
}

/* ---------- how they hang ----------
   Turns the three bones. wind is 0 for still air, 1 for cloth flying straight back; lean is how far the chest leans
   forward, in radians; behind is how far the hindmost thigh is drawn back, in radians. */
export function hangCape(bones, { wind, time, lean, behind, clear }) {
  const lift = wind * 1.25;
  const ripple = i => Math.sin(time * (2 + wind * 8) - i * 1.5) * (0.018 + wind * 0.09);
  // angles from hanging straight down, backward; the cloth never goes through the back or the skirt
  const upper = Math.max(lift + 0.03, lean + 0.04) + ripple(0) * 0.5;
  const middle = Math.max(lift * 1.05, clear + Math.max(0, behind) * 0.55) + ripple(1);
  const lower = Math.max(lift * 0.95, clear * 0.6 + Math.max(0, behind) * 0.8) + ripple(2) * 1.4;
  let above = -lean; // the turn of the bone each one hangs on
  [upper, middle, lower].forEach((angle, i) => {
    const turn = -clamp(angle, -0.5, 1.75);
    bones[CHAIN[i]].rotation.z = turn - above;
    above = turn;
  });
}
