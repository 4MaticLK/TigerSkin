/* The horse: its measures, its colours, mane and tail, and the saddle and bridle of a horse that is ridden. How it moves
   is in fourLegged.js; here its mane streams and its tail swings. */
import * as THREE from 'three';
import { clamp, lerp } from '../engine/core.js';
import {
  FourLegged,
  TOP_SPEED,
  eyeAndEarParts,
  fourLeggedBones,
  headPlace,
  keepShapes,
  trunkParts,
} from './fourLegged.js';
import { ramp } from './rig.js';
import { joint, lightness, loft, mixColor } from './shapes.js';
import { flatSheet, paintBy, tubeSheet } from './sheets.js';

const MEASURES = {
  body: [
    [-0.93, 1.27, 0.04, 0.03],
    [-0.89, 1.25, 0.17, 0.13],
    [-0.76, 1.215, 0.29, 0.225],
    [-0.56, 1.195, 0.345, 0.28],
    [-0.34, 1.165, 0.325, 0.28],
    [-0.08, 1.125, 0.325, 0.288],
    [0.18, 1.115, 0.34, 0.288],
    [0.4, 1.145, 0.36, 0.262],
    [0.58, 1.175, 0.345, 0.225],
    [0.74, 1.17, 0.275, 0.185],
    [0.86, 1.15, 0.17, 0.13],
    [0.905, 1.145, 0.04, 0.04],
  ],
  bellyLine: { low: 0.8, high: 0.98 },
  neckAt: [0.56, 1.26],
  neckBlend: [-0.12, 0.22],
  neck: [
    [-0.25, -0.2, 0.06, 0.05],
    [-0.14, -0.1, 0.27, 0.165],
    [0.06, 0.13, 0.262, 0.135],
    [0.22, 0.35, 0.21, 0.108],
    [0.345, 0.55, 0.165, 0.092],
    [0.43, 0.69, 0.13, 0.082],
    [0.475, 0.76, 0.085, 0.066],
    [0.495, 0.79, 0.01, 0.01],
  ],
  headAt: [0.45, 0.72],
  headTilt: -0.95, // how far the nose points down, in radians
  head: [
    [-0.13, 0, 0.02, 0.02],
    [-0.1, 0, 0.085, 0.06],
    [-0.02, -0.005, 0.13, 0.086],
    [0.1, -0.025, 0.15, 0.093], // the cheek
    [0.2, -0.02, 0.13, 0.083],
    [0.31, 0, 0.1, 0.067],
    [0.42, 0.005, 0.08, 0.057],
    [0.52, 0, 0.077, 0.062], // the nostrils
    [0.59, -0.008, 0.065, 0.056],
    [0.625, -0.014, 0.036, 0.034],
    [0.635, -0.014, 0.003, 0.003],
  ],
  eye: [0.11, 0.05, 0.083, 0.026],
  ear: { at: [-0.045, 0.105, 0.048], height: 0.17, width: 0.036 },
  foreLeg: [0.5, 1.02, 0.15, 0.46, 0.41],
  hindLeg: [-0.56, 1.08, 0.15, 0.5, 0.47],
  foreGirth: [0.135, 0.062, 0.048, 0.038],
  hindGirth: [0.2, 0.07, 0.056, 0.041],
  hoofHeight: 0.17,
  tailAt: [-0.88, 1.36],
};

/* ---------- mane and tail ---------- */
const LOCKS = 9; // the mane swings in this many pieces along the neck
const CREST = { from: [-0.17, 0.2], to: [0.36, 0.83] }; // the line it grows from, from the joint of the neck
const TAIL_LINKS = [0.2, 0.24, 0.26, 0.3]; // the lengths of the links the tail swings in

function horseBones() {
  const bones = fourLeggedBones(MEASURES);
  for (let i = 0; i < LOCKS; i++) {
    const along = i / (LOCKS - 1);
    const x = lerp(CREST.from[0], CREST.to[0], along);
    const y = lerp(CREST.from[1], CREST.to[1], along);
    bones[`lock${i}`] = ['neck', x, y, 0.015];
  }
  TAIL_LINKS.forEach((length, i) => {
    bones[`tail${i}`] = i
      ? [`tail${i - 1}`, 0, -TAIL_LINKS[i - 1], 0]
      : ['body', ...MEASURES.tailAt, 0];
  });
  return bones;
}
const BONES = horseBones();

// hair, combed the way it falls
function hairWeave(color, place) {
  const isPale = lightness(color) > 0.5;
  return { kind: 'strands', color: mixColor(color, isPale ? '#8a7a66' : '#8a6a4a', 0.35), place };
}

/* The mane is one thick sheet that grows along the crest, falls over to the right side and ends in uneven points. */
function manePart(color) {
  const placeAt = (down, across) => {
    const x = lerp(CREST.from[0], CREST.to[0], across);
    const y = lerp(CREST.from[1], CREST.to[1], across);
    const tooth = Math.abs(((across * 9) % 1) - 0.5) * 2;
    const length = 0.34 - tooth * 0.09 * ramp(0.4, 1, down) + Math.sin(across * 17) * 0.03;
    const over = ramp(0, 0.2, down);
    return [
      x + 0.015 * Math.sin(across * 40) * down,
      y + 0.028 * Math.sin(Math.min(1, down * 4) * Math.PI) - length * down,
      lerp(-0.05, 0.028, over) + Math.cos(across * 9 * Math.PI * 2) * 0.012 * down,
    ];
  };
  const [neckX, neckY] = MEASURES.neckAt;
  const weigh = x => {
    const across = clamp((x - neckX - CREST.from[0]) / (CREST.to[0] - CREST.from[0]), 0, 1);
    const place = across * (LOCKS - 1);
    const first = Math.min(LOCKS - 2, Math.floor(place));
    return { [`lock${first}`]: 1 - (place - first), [`lock${first + 1}`]: place - first };
  };
  return {
    shape: flatSheet(placeAt, 7, 44, 0.022),
    color,
    at: [neckX, neckY, 0],
    weigh,
    weave: hairWeave(color, (x, y) => [x, y]),
  };
}

function tailPart(color) {
  const cuts = [
    [0.03, 0.04, 0.02, 0.02],
    [0, 0, 0.05, 0.05],
    [-0.01, -0.2, 0.07, 0.062],
    [-0.01, -0.46, 0.092, 0.08],
    [0, -0.72, 0.085, 0.074],
    [0.01, -0.93, 0.05, 0.044],
    [0.02, -1.05, 0.004, 0.004],
  ];
  const [tailX, tailY] = MEASURES.tailAt;
  const weigh = (x, y) => {
    const shares = {};
    let start = tailY;
    let rest = 1;
    TAIL_LINKS.forEach((length, i) => {
      start -= length;
      const passed = i < TAIL_LINKS.length - 1 ? ramp(start + 0.08, start - 0.08, y) : 0;
      shares[`tail${i}`] = rest * (1 - passed);
      rest *= passed;
    });
    return shares;
  };
  return {
    shape: tubeSheet(cuts, 22, 12),
    color,
    at: [tailX, tailY, 0],
    weigh,
    weave: hairWeave(color, (x, y, z) => [Math.atan2(z, x - tailX) * 0.06, y]),
  };
}

/* ---------- colours ---------- */
// a horse's other colours follow from its coat: dark legs and mane on a bay, pale ones on a grey
function horseColors(coat) {
  const isPale = lightness(coat) > 0.6;
  return {
    coat,
    belly: mixColor(coat, isPale ? '#b8a894' : '#1a100a', 0.22),
    lowerLeg: mixColor(coat, isPale ? '#8a8078' : '#140d09', isPale ? 0.35 : 0.8),
    mane: mixColor(coat, isPale ? '#fffaf0' : '#120b08', isPale ? 0.5 : 0.88),
    muzzle: mixColor(coat, '#1c1310', 0.6),
    hoof: isPale ? '#6a5c4e' : '#2a1e16',
    blaze: isPale ? coat : '#f0e6d6', // the white mark down the face of a dark horse
  };
}

/* ---------- head ---------- */
// parts measured from the joint of the head, carried by it
function onHead(parts) {
  const [headX, headY] = headPlace(MEASURES);
  return parts.map(part => {
    const [x, y, z] = part.at || [0, 0, 0];
    return { ...part, at: [headX + x, headY + y, z], bone: 'head' };
  });
}

function headParts(colors) {
  const { coat, mane, muzzle, blaze } = colors;
  const skull = paintBy(tubeSheet(MEASURES.head, 30, 20), (x, y, z) => {
    const skin = mixColor(coat, muzzle, ramp(0.28, 0.5, x));
    const width = 0.02 * ramp(0.02, 0.1, x) * (1 - ramp(0.36, 0.5, x));
    const isBlaze = y > 0.03 && Math.abs(z) < width;
    return isBlaze ? blaze : skin;
  });
  const forelock = {
    shape: tubeSheet(
      [
        [-0.09, 0.13, 0.02, 0.03],
        [-0.02, 0.155, 0.032, 0.045],
        [0.07, 0.15, 0.02, 0.036],
        [0.17, 0.125, 0.003, 0.004],
      ],
      8,
      8,
    ),
    color: mane,
    weave: hairWeave(mane, (x, y, z) => [z, x]),
  };
  const dark = { shape: new THREE.SphereGeometry(1, 8, 6), color: '#140c0a', ink: false };
  const nose = [-1, 1].flatMap(side => [
    { ...dark, at: [0.575, 0.018, side * 0.047], size: [0.02, 0.013, 0.012], turn: [0, 0, 0.7] },
    {
      ...dark,
      at: [0.55, -0.05, side * 0.04],
      size: [0.06, 0.004, 0.016],
      turn: [0, side * 0.2, 0.1],
    },
  ]);
  return [{ shape: skull }, ...eyeAndEarParts(MEASURES, colors), forelock, ...nose];
}

/* ---------- saddle and bridle ---------- */
const LEATHER = '#5a3420';
const GOLD = '#d9a441';

// a rich cloth that lies over the back and hangs down both sides, with a border of the trim colour
function saddleCloth(cloth, trim) {
  const from = -0.4;
  const to = 0.24;
  const hem = 0.99;
  const placeAt = (down, across) => {
    const x = lerp(from, to, down);
    const angle = lerp(-1.95, 1.95, across);
    const swing = 0.035 + 0.012 * Math.cos(down * Math.PI * 6) * Math.abs(angle) * 0.4;
    const y = 1.135 + Math.cos(angle) * (0.335 + swing);
    return [x, Math.max(hem, y), Math.sin(Math.max(-1.6, Math.min(1.6, angle))) * (0.292 + swing)];
  };
  const toEdge = (x, y) => Math.min(x - from, to - x, y - hem) / 0.035;
  return {
    shape: flatSheet(placeAt, 10, 24, 0.012),
    color: cloth,
    bone: 'body',
    weave: { kind: 'brocade', color: trim, place: (x, y, z) => [x, y + Math.abs(z) * 0.4] },
    border: { color: trim, distance: toEdge },
  };
}

// the strap that holds the saddle, all round the body
function girthStrap() {
  return {
    shape: new THREE.TorusGeometry(1, 0.05, 5, 26),
    color: LEATHER,
    at: [0.3, 1.13, 0],
    turn: [0, Math.PI / 2, 0],
    size: [0.288, 0.362, 0.35],
    bone: 'body',
  };
}

// how far out the skin of the body is at a point of its side
function bodySide(x, y) {
  const next = Math.max(
    1,
    MEASURES.body.findIndex(cut => cut[0] >= x),
  );
  const before = MEASURES.body[next - 1];
  const after = MEASURES.body[next];
  const share = (x - before[0]) / (after[0] - before[0]);
  const [, middle, high, wide] = before.map((value, i) => lerp(value, after[i], share));
  return wide * Math.sqrt(Math.max(0, 1 - ((y - middle) / high) ** 2));
}

// the strap from the girth round the front of the chest, which keeps the saddle from sliding back
function breastStrap() {
  const placeAt = (down, across) => {
    const side = across * 2 - 1;
    const back = Math.abs(side) ** 1.5;
    const x = lerp(0.9, 0.3, back);
    const y = 1.15 + back * 0.1 - down * 0.042;
    return [x + 0.014 * (1 - back), y, Math.sign(side) * (bodySide(x, y) + 0.012)];
  };
  return { shape: flatSheet(placeAt, 1, 36, 0.012), color: LEATHER, bone: 'body' };
}

function tackParts(cloth, trim) {
  const saddle = loft(
    [
      [-0.34, 1.53, 0.035, 0.1],
      [-0.28, 1.5, 0.055, 0.17],
      [-0.12, 1.475, 0.05, 0.175],
      [0.04, 1.475, 0.05, 0.16],
      [0.14, 1.5, 0.055, 0.12],
      [0.2, 1.57, 0.045, 0.06],
      [0.22, 1.6, 0.03, 0.035],
    ],
    14,
  );
  const tassels = [-1, 1].map(side => ({
    shape: new THREE.ConeGeometry(0.026, 0.12, 7),
    color: trim,
    at: [0.83, 1.05, side * 0.14],
    bone: 'body',
  }));
  return [
    saddleCloth(cloth, trim),
    { shape: saddle, color: LEATHER, bone: 'body' },
    girthStrap(),
    breastStrap(),
    {
      shape: new THREE.SphereGeometry(0.04, 10, 8),
      color: GOLD,
      at: [0.885, 1.13, 0],
      bone: 'body',
    },
    ...tassels,
  ];
}

// straps over the head, a cheek strap on each side and the rings of the bit, measured from the joint of the head
function bridleParts() {
  const strap = (x, y, high, wide, lean) => ({
    shape: new THREE.TorusGeometry(1, 0.075, 5, 18),
    color: '#3a2014',
    at: [x, y, 0],
    turn: [0, Math.PI / 2, lean],
    size: [wide, high, 0.75 * high],
  });
  const sides = [-1, 1].flatMap(side => [
    {
      shape: new THREE.BoxGeometry(0.37, 0.018, 0.012),
      color: '#3a2014',
      at: [0.21, -0.01, side * 0.084],
      turn: [0, side * 0.085, 0.02],
    },
    { shape: new THREE.SphereGeometry(0.02, 8, 6), color: GOLD, at: [0.4, -0.012, side * 0.066] },
    { shape: new THREE.SphereGeometry(0.018, 8, 6), color: GOLD, at: [0.035, 0.03, side * 0.093] },
  ]);
  return [strap(0.4, 0.004, 0.09, 0.064, 0), strap(0.035, -0.012, 0.146, 0.094, 0.18), ...sides];
}

/* ---------- the horse ---------- */
function horseParts(coat, cloth, trim) {
  const colors = horseColors(coat);
  const parts = trunkParts(MEASURES, colors);
  parts.push(...onHead(headParts(colors)), manePart(colors.mane), tailPart(colors.mane));
  if (cloth) parts.push(...tackParts(cloth, trim), ...onHead(bridleParts()));
  return parts;
}
const horseShapes = keepShapes(horseParts, Object.keys(BONES));

export class Horse extends FourLegged {
  // coat is its colour; cloth and trim are the colours of the saddle cloth (leave cloth out for a bare horse)
  constructor(coat, { cloth = null, trim = '#d9a441' } = {}) {
    super(MEASURES, BONES, horseShapes(coat, cloth, trim));
    this.seat = joint(-0.06, 1.5); // where the rider sits
    this.body.add(this.seat);
    this.bit = joint(0.46, -0.05); // where the reins start
    this.head.add(this.bit);
    this.maneLocks = [];
    for (let i = 0; i < LOCKS; i++) {
      const lock = this.bones[`lock${i}`];
      lock.rotation.order = 'YXZ';
      this.maneLocks.push(lock);
    }
    this.tail = TAIL_LINKS.map((length, i) => this.bones[`tail${i}`]);
  }

  pose(speed, time, dt, options) {
    super.pose(speed, time, dt, options);
    const pace = clamp(speed / TOP_SPEED, 0, 1);
    const cycle = this.phase * Math.PI * 2;
    this.streamMane(pace, time, cycle);
    this.swingTail(pace, time, cycle);
  }

  // the mane hangs to one side at rest and streams back at speed
  streamMane(pace, time, cycle) {
    this.maneLocks.forEach((lock, i) => {
      const ripple = Math.sin(time * 9 - i * 0.8) * 0.16 * pace + Math.sin(time * 1.3 + i) * 0.04;
      const beat = Math.sin(cycle - i * 0.3) * 0.16 * pace;
      lock.rotation.x = lerp(-0.62, -0.28, pace) + ripple;
      lock.rotation.z = lerp(-0.35, -1.5, pace) + beat + ripple;
    });
  }

  swingTail(pace, time, cycle) {
    const swish = Math.sin(time * 1.6) * Math.max(0, Math.sin(time * 0.37)) * 0.5 * (1 - pace);
    this.tail.forEach((link, i) => {
      const lift = i === 0 ? lerp(-0.28, -1.15, pace) : lerp(0.07, 0.12, pace);
      link.rotation.z = lift + Math.sin(cycle - i * 0.9) * 0.13 * pace;
      link.rotation.x = swish * (0.5 + i * 0.25) + Math.sin(time * 7 - i) * 0.08 * pace;
    });
  }
}
