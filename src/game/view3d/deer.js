/* The deer of the open country: a slender animal with a spotted back, a white tail and, on a stag, antlers. How it moves
   is in fourLegged.js; here it lowers its head to graze when nothing alarms it. */
import * as THREE from 'three';
import { lerp } from '../engine/core.js';
import {
  FourLegged,
  eyeAndEarParts,
  fourLeggedBones,
  headPlace,
  keepShapes,
  trunkParts,
} from './fourLegged.js';
import { ramp } from './rig.js';
import { mixColor } from './shapes.js';
import { paintBy, tubeSheet } from './sheets.js';

const MEASURES = {
  body: [
    [-0.61, 0.86, 0.02, 0.02],
    [-0.57, 0.85, 0.11, 0.08],
    [-0.46, 0.83, 0.18, 0.135],
    [-0.32, 0.81, 0.195, 0.155],
    [-0.1, 0.79, 0.185, 0.155],
    [0.12, 0.78, 0.205, 0.16],
    [0.3, 0.8, 0.205, 0.142],
    [0.43, 0.815, 0.155, 0.11],
    [0.51, 0.82, 0.08, 0.065],
    [0.54, 0.82, 0.01, 0.01],
  ],
  bellyLine: { low: 0.64, high: 0.74 },
  neckAt: [0.36, 0.88],
  neckBlend: [-0.07, 0.12],
  neck: [
    [-0.12, -0.13, 0.03, 0.02],
    [-0.06, -0.06, 0.145, 0.09],
    [0.06, 0.12, 0.112, 0.07],
    [0.15, 0.28, 0.082, 0.056],
    [0.21, 0.41, 0.066, 0.05],
    [0.235, 0.46, 0.01, 0.01],
  ],
  headAt: [0.21, 0.44],
  headTilt: -0.55,
  head: [
    [-0.08, 0.01, 0.01, 0.01],
    [-0.06, 0.01, 0.048, 0.042],
    [0, 0.012, 0.078, 0.06],
    [0.07, 0.002, 0.08, 0.06],
    [0.16, -0.008, 0.055, 0.042],
    [0.24, -0.012, 0.04, 0.033],
    [0.285, -0.014, 0.03, 0.027],
    [0.305, -0.014, 0.003, 0.003],
  ],
  eye: [0.065, 0.03, 0.054, 0.019],
  ear: { at: [-0.025, 0.06, 0.05], height: 0.17, width: 0.04 },
  foreLeg: [0.3, 0.74, 0.085, 0.33, 0.32],
  hindLeg: [-0.38, 0.79, 0.085, 0.37, 0.37],
  foreGirth: [0.075, 0.033, 0.026, 0.02],
  hindGirth: [0.12, 0.04, 0.03, 0.022],
  hoofHeight: 0.1,
};
const BONES = fourLeggedBones(MEASURES);
const COLORS = { coat: '#a8703e', belly: '#e2c8a2', lowerLeg: '#7a4e2c', hoof: '#2a1a12' };

function headParts(hasAntlers) {
  const skull = paintBy(tubeSheet(MEASURES.head, 20, 14), (x, y) => {
    const isNose = x > 0.265 && y > -0.03;
    const pale = ramp(-0.02, -0.045, y) * 0.8;
    return isNose ? '#2a1a12' : mixColor(COLORS.coat, COLORS.belly, pale);
  });
  const parts = [{ shape: skull }, ...eyeAndEarParts(MEASURES, COLORS)];
  if (hasAntlers) parts.push(...antlerParts());
  const [headX, headY] = headPlace(MEASURES);
  return parts.map(part => {
    const [x, y, z] = part.at || [0, 0, 0];
    return { ...part, at: [headX + x, headY + y, z], bone: 'head' };
  });
}

// the white tail, and pale spots along the back
function markParts() {
  const tail = [
    [-0.57, 0.95, 0.02, 0.02],
    [-0.63, 0.92, 0.035, 0.045],
    [-0.67, 0.82, 0.03, 0.042],
    [-0.68, 0.75, 0.003, 0.003],
  ];
  const parts = [{ shape: tubeSheet(tail, 10, 10), color: '#f4ead8', bone: 'body' }];
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1;
    const around = 0.42 + (i % 3) * 0.3;
    parts.push({
      shape: new THREE.SphereGeometry(1, 6, 4),
      color: '#f0dcb8',
      at: [-0.44 + i * 0.034, 0.795 + Math.cos(around) * 0.188, side * Math.sin(around) * 0.152],
      size: [0.022, 0.012, 0.018],
      turn: [side * around, 0, 0],
      bone: 'body',
      ink: false,
    });
  }
  return parts;
}

// an antler lies in one plane, leaning outward: a beam that curves back and up, and three points that rise from it
const ANTLER = [
  [
    [-0.02, 0.06, 0.017, 0.017],
    [-0.08, 0.17, 0.014, 0.014],
    [-0.17, 0.32, 0.013, 0.013],
    [-0.17, 0.46, 0.011, 0.011],
    [-0.09, 0.6, 0.003, 0.003],
  ],
  [
    [-0.05, 0.12, 0.011, 0.011],
    [0.04, 0.17, 0.009, 0.009],
    [0.07, 0.25, 0.002, 0.002],
  ],
  [
    [-0.14, 0.27, 0.011, 0.011],
    [-0.05, 0.33, 0.009, 0.009],
    [-0.02, 0.43, 0.002, 0.002],
  ],
  [
    [-0.17, 0.42, 0.01, 0.01],
    [-0.23, 0.5, 0.008, 0.008],
    [-0.22, 0.6, 0.002, 0.002],
  ],
];

function antlerParts() {
  return [-1, 1].flatMap(side => {
    return ANTLER.map(cuts => ({
      shape: tubeSheet(cuts, 8, 6),
      color: '#d8c4a0',
      at: [0, 0, side * 0.015],
      turn: [side * 0.48, 0, 0],
    }));
  });
}

const deerShapes = keepShapes(
  hasAntlers => [...trunkParts(MEASURES, COLORS), ...markParts(), ...headParts(hasAntlers)],
  Object.keys(BONES),
);

export class Deer extends FourLegged {
  constructor({ antlers }) {
    super(MEASURES, BONES, deerShapes(!!antlers));
    this.grazeStart = Math.random() * 20; // each deer lowers its head at its own time
    this.grazing = 0; // 0 head up, 1 nose in the grass
  }

  moveNeckAndHead(speed, time, cycle) {
    super.moveNeckAndHead(speed, time, cycle);
    const isCalm = speed < 0.3 && this.alertness < 0.3;
    const wantsGrass = isCalm && Math.sin(time * 0.35 + this.grazeStart) > -0.2;
    this.grazing = lerp(this.grazing, wantsGrass ? 1 : 0, 0.04);
    this.neck.rotation.z -= this.grazing * 1.9;
    this.head.rotation.z += this.grazing * 0.65;
  }
}
