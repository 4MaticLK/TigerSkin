/* The loose, uncut hair of a man who has lived for years in the wild (look.wildHair in LOOK): a thick fall to the
   shoulders that ends in points, and single locks over the brow and before the ears. Also the short, thick, wavy hair
   of a young lord who goes bareheaded at court (look.wavyHair). Parts are measured from the middle of the head like
   faces.js; what falls is marked `hangs`, so it bends from the head to the chest. */
import * as THREE from 'three';
import { ramp } from './rig.js';
import { limb, mixColor } from './shapes.js';
import { flatSheet } from './sheets.js';

const LONGEST = -0.2; // how low the hair reaches, from the middle of the head

// [angle from the front (0) to the back (PI), height, length, how far it stands out from the head, in radians]
const LOCKS = [
  [1.12, 0.03, 0.15, 0.16],
  [1.42, 0.02, 0.19, 0.22],
  [1.85, 0.0, 0.21, 0.3],
  [2.4, 0.0, 0.22, 0.34],
];
const BROW_LOCKS = [
  [0.5, 0.083, 0.3],
  [-0.42, 0.083, -0.4],
  [0.78, 0.08, 0.35],
  [-0.74, 0.08, -0.35],
  [-0.12, 0.085, -0.5],
];

export function wildHairParts(look) {
  if (!look.wildHair || look.hat === 'helm') return []; // a helmet's mail covers it
  const { hair } = look;
  const light = mixColor(hair, '#a08468', 0.22);
  const weave = {
    kind: 'strands',
    color: light,
    place: (x, y, z) => [Math.atan2(z, x) * 0.11, y],
  };
  const parts = [{ shape: fallShape(), color: hair, weave, hangs: true }];
  for (const [angle, height, length, out] of LOCKS) {
    for (const side of [-1, 1]) {
      parts.push({
        shape: lockShape(length, 0.021),
        color: hair,
        at: [Math.cos(angle) * 0.104 - 0.006, height, side * Math.sin(angle) * 0.098],
        turn: [-side * Math.sin(angle) * out, 0, Math.cos(angle) * out],
        weave,
        hangs: true,
      });
    }
  }
  for (const [angle, height, lean] of BROW_LOCKS) {
    parts.push({
      shape: lockShape(0.05, 0.011),
      color: hair,
      at: [Math.cos(angle) * 0.1, height, Math.sin(angle) * 0.09],
      turn: [lean, 0, 0.1],
    });
  }
  return parts;
}

// from the crown over the ears and the back of the head down to the shoulders, its lower edge in points
const CROWN_SHARE = 0.3; // the share of the sheet that lies over the top of the head
function fallShape() {
  const placeAt = (down, across) => {
    const side = across * 2 - 1;
    const angle = Math.PI - side * 0.6 * Math.PI;
    if (down < CROWN_SHARE) {
      const round = ((down / CROWN_SHARE) * Math.PI) / 2; // radians down from the crown
      const ring = Math.sin(round);
      return [
        -0.012 + Math.cos(angle) * 0.114 * ring,
        0.02 + Math.cos(round) * 0.118,
        Math.sin(angle) * 0.102 * ring,
      ];
    }
    const fall = (down - CROWN_SHARE) / (1 - CROWN_SHARE);
    const points = Math.abs(Math.sin(side * Math.PI * 3.5)) * 0.06;
    const y = 0.02 + (LONGEST + points - 0.02) * fall;
    const spread = 0.03 * ramp(0, 1, fall) + 0.008;
    const wave = Math.sin(fall * 7 + side * 4) * 0.007 * ramp(0, 0.7, fall);
    return [
      -0.012 + Math.cos(angle) * (0.106 + spread + wave),
      y,
      Math.sin(angle) * (0.094 + spread + wave),
    ];
  };
  return flatSheet(placeAt, 14, 30, 0.014);
}

function lockShape(length, thickness) {
  return limb(
    [
      [0, thickness * 0.5, thickness * 0.7],
      [length * 0.35, thickness * 0.75, thickness],
      [length * 0.75, thickness * 0.5, thickness * 0.6],
      [length, 0.001, 0.001],
    ],
    6,
  );
}

/* ---------- short wavy hair ---------- */
// [angle from the front (0) to the back (PI), height, length] of the curls that frame the head, on each side
const CURLS = [
  [1.3, 0.06, 0.05],
  [1.55, 0.055, 0.06],
  [1.8, 0.05, 0.065],
  [2.05, 0.045, 0.07],
  [2.3, 0.04, 0.075],
  [2.55, 0.035, 0.075],
  [2.8, 0.03, 0.075],
  [3.05, 0.03, 0.075],
];
// [angle from the front, height, lean]: the curls that fall over the brow
const FORELOCKS = [
  [0.2, 0.1, 0.5],
  [-0.15, 0.104, -0.45],
  [0.55, 0.095, 0.55],
];

export function wavyHairParts(look) {
  if (!look.wavyHair || look.hat) return [];
  const { hair } = look;
  const weave = {
    kind: 'strands',
    color: mixColor(hair, '#a08468', 0.25),
    place: (x, y, z) => [Math.atan2(z, x) * 0.11, y + Math.sin(Math.atan2(z, x) * 9) * 0.012],
  };
  /* the hair stands up thick over the crown: a dome tipped back, so that its edge lies high over the brow and low
     behind the ears */
  const crown = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const parts = [
    {
      shape: crown,
      color: hair,
      at: [-0.03, 0.06, 0],
      size: [0.125, 0.08, 0.118],
      turn: [0, 0, 0.32],
      weave,
    },
  ];
  for (const [angle, height, length] of CURLS) {
    for (const side of [-1, 1]) {
      parts.push({
        shape: curlShape(length, 0.019),
        color: hair,
        at: [Math.cos(angle) * 0.11 - 0.016, height, side * Math.sin(angle) * 0.106],
        // each curl stands a little out from the head, and turns forward at its end
        turn: [-side * Math.sin(angle) * 0.35, 0, Math.cos(angle) * 0.35 + 0.15],
        weave,
        hangs: true,
      });
    }
  }
  for (const [angle, height, lean] of FORELOCKS) {
    parts.push({
      shape: curlShape(0.045, 0.014),
      color: hair,
      at: [Math.cos(angle) * 0.098, height, Math.sin(angle) * 0.09],
      turn: [lean, 0, -0.5],
    });
  }
  return parts;
}

// a lock that swells and bends back on itself at its end, so the edge of the hair waves
function curlShape(length, thickness) {
  return limb(
    [
      [0, thickness * 0.55, thickness * 0.8],
      [length * 0.4, thickness * 0.8, thickness],
      [length * 0.75, thickness * 0.75, thickness * 0.85],
      [length, thickness * 0.3, thickness * 0.35],
    ],
    7,
  );
}
