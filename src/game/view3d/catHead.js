/* The head of a great cat (cats.js): skull, eyes, jaws with their teeth, ears, and a panther's freckles. Everything is
   measured from the middle of the head, in metres, facing +x. */
import * as THREE from 'three';
import { mixColor } from './shapes.js';
import { HEAD_AT, SIDES } from './catBones.js';
import { ramp } from './rig.js';
import { paintBy, tubeSheet } from './sheets.js';

const ball = (columns, rows) => new THREE.SphereGeometry(1, columns, rows);
const onHead = (x, y, z) => [HEAD_AT[0] + x, HEAD_AT[1] + y, z];
// the jaw is measured from its hinge
const JAW_HINGE = onHead(0.04, -0.045, 0);
const onJaw = (x, y, z) => [JAW_HINGE[0] + x, JAW_HINGE[1] + y, z];

// from the back of the skull to the nose: [x, y, half height, half width]
const SKULL = [
  [-0.13, 0, 0.01, 0.01],
  [-0.115, 0.004, 0.066, 0.066],
  [-0.06, 0.01, 0.104, 0.104],
  [0, 0.012, 0.112, 0.114],
  [0.052, 0.012, 0.1, 0.104],
  [0.092, 0.002, 0.077, 0.08],
  [0.128, -0.012, 0.056, 0.061],
  [0.165, -0.019, 0.047, 0.054],
  [0.192, -0.02, 0.038, 0.044],
  [0.207, -0.018, 0.02, 0.026],
  [0.21, -0.017, 0.002, 0.002],
];
const JAW = [
  [-0.03, 0, 0.004, 0.004],
  [-0.015, -0.014, 0.036, 0.062],
  [0.05, -0.026, 0.026, 0.05],
  [0.11, -0.026, 0.024, 0.038],
  [0.138, -0.022, 0.016, 0.024],
  [0.145, -0.02, 0.002, 0.002],
];

// pale round the mouth, on the cheeks and over the eyes; darker down the bridge of the nose
function skullPart(look) {
  const shape = paintBy(tubeSheet(SKULL, 24, 22), (x, y, z) => {
    const aside = Math.abs(z);
    const muzzle = ramp(0.1, 0.14, x) * (1 - ramp(0.018, 0.034, y));
    const brow = ramp(0.05, 0.08, x) * ramp(0.05, 0.065, y) * (1 - ramp(0.03, 0.05, aside));
    const cheek = 1 - ramp(-0.07, -0.02, y);
    const pale = Math.max(muzzle, brow * 0.6, cheek * 0.8);
    const bridge = ramp(0.06, 0.12, x) * (1 - ramp(0.014, 0.024, aside)) * ramp(0.02, 0.03, y);
    return mixColor(mixColor(look.fur, look.belly, pale), look.furDark, bridge * 0.5);
  });
  return { shape, at: onHead(0, 0, 0), bone: 'head' };
}

// small solid spots on a panther's brow and cheeks, where rosettes would be too big: [x, y, z, size]
const FACE_SPOTS = [
  [0.07, 0.085, 0.028, 0.011],
  [0.045, 0.103, 0.05, 0.011],
  [0.035, 0.118, 0.018, 0.011],
  [0.0, 0.117, 0.048, 0.011],
  [0.03, 0.075, 0.087, 0.011],
  [0.05, -0.02, 0.098, 0.011],
  [0.02, 0.0, 0.112, 0.011],
  [0.015, -0.045, 0.099, 0.011],
  [0.145, -0.02, 0.0565, 0.0045],
  [0.16, -0.032, 0.052, 0.0045],
  [0.163, -0.008, 0.052, 0.0045],
];

function faceSpots(look) {
  if (!look.spots) return [];
  return FACE_SPOTS.flatMap(([x, y, z, size]) => {
    return SIDES.map(side => ({
      shape: ball(6, 5),
      color: look.spots,
      at: onHead(x, y, z * side),
      size: [size, size * 0.8, size * 0.8],
      bone: 'head',
      ink: false,
    }));
  });
}

// each eye from the outside in: [color, x, y, z, size, bone]; x and y from between the eyes
const EYE_LAYERS = [
  ['#1c120c', -0.008, 0, 0.0615, [0.017, 0.0245, 0.033], 'head'],
  ['#f3c84a', 0.0005, 0, 0.0635, [0.0145, 0.0175, 0.0225], 'eyes'],
  ['#120c08', 0.0115, 0, 0.0665, [0.006, 0.0105, 0.0085], 'eyes'],
  ['#ffffff', 0.0155, 0.0055, 0.0625, [0.0035, 0.0035, 0.0035], 'eyes'],
];

function eyeParts(look) {
  return SIDES.flatMap(side => {
    const parts = EYE_LAYERS.map(([color, x, y, z, size, bone]) => ({
      shape: ball(10, 7),
      color,
      at: onHead(0.105 + x, 0.035 + y, z * side),
      size,
      turn: [0, side * -0.42, 0],
      bone,
      ink: false,
    }));
    parts.push({
      shape: ball(10, 7),
      color: mixColor(look.furDark, '#20140a', 0.25), // a heavy brow makes the stare
      at: onHead(0.1, 0.0615, side * 0.06),
      size: [0.024, 0.008, 0.031],
      turn: [side * 0.32, side * -0.42, -0.2],
      bone: 'head',
      ink: false,
    });
    return parts;
  });
}

const TOOTH = { color: '#f8f0dc', ink: false };

function teeth() {
  return SIDES.flatMap(side => [
    {
      ...TOOTH,
      shape: new THREE.ConeGeometry(0.008, 0.05, 6),
      at: onHead(0.172, -0.07, side * 0.03),
      turn: [Math.PI, 0, 0],
      bone: 'head',
    },
    {
      ...TOOTH,
      shape: new THREE.ConeGeometry(0.007, 0.036, 6),
      at: onJaw(0.118, 0.008, side * 0.021),
      bone: 'jaw',
    },
  ]);
}

function mouthParts(look) {
  const jaw = paintBy(tubeSheet(JAW, 10, 14), (x, y) => {
    return mixColor('#6a1f1a', look.belly, ramp(0, -0.012, y));
  });
  const soft = { shape: ball(12, 8), ink: false };
  return [
    { shape: jaw, at: onJaw(0, 0, 0), bone: 'jaw' },
    // the tongue, the roof of the mouth, the nose and the chin
    {
      ...soft,
      color: '#c2564e',
      at: onJaw(0.06, -0.002, 0),
      size: [0.06, 0.008, 0.026],
      bone: 'jaw',
    },
    {
      ...soft,
      color: '#54181a',
      at: onHead(0.08, -0.052, 0),
      size: [0.085, 0.02, 0.05],
      bone: 'head',
    },
    {
      ...soft,
      color: '#8a4a42',
      at: onHead(0.2, 0.004, 0),
      size: [0.016, 0.014, 0.024],
      bone: 'head',
    },
    {
      ...soft,
      color: look.belly,
      at: onJaw(0.125, -0.032, 0),
      size: [0.02, 0.02, 0.024],
      bone: 'jaw',
    },
    ...teeth(),
  ];
}

function earParts(look) {
  const size = look.mane ? 1 : 1.08;
  return SIDES.flatMap(side => {
    const turn = [side * 0.5, 0, 0.12];
    return [
      {
        shape: ball(12, 8),
        color: look.mane ? look.furDark : look.fur,
        at: onHead(-0.035, 0.108, side * 0.082),
        turn,
        size: [0.018, 0.045 * size, 0.04 * size],
        bone: 'head',
      },
      {
        shape: ball(10, 6),
        color: mixColor(look.belly, '#7a4a3a', 0.35),
        at: onHead(-0.024, 0.106, side * 0.082),
        turn,
        size: [0.012, 0.033 * size, 0.029 * size],
        bone: 'head',
        ink: false,
      },
    ];
  });
}

export function catHeadParts(look) {
  return [
    skullPart(look),
    ...faceSpots(look),
    ...eyeParts(look),
    ...mouthParts(look),
    ...earParts(look),
  ];
}
