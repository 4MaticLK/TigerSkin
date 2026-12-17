/* What horses and deer have in common: a skeleton (body, neck, head and four jointed legs) built to each animal's
   measures, one skinned shape on it (rig.js), and the way it moves. They walk with the gaits of gaits.js: each foot is
   placed on the ground and the leg is bent to reach it, so the feet do not slide. Every animal faces along +x and
   stands at the origin.

   The measures of an animal, in metres. body, neck and head are tubes (tubeSheet in sheets.js) with a row [x, y, half
   height, half width] for each cut; neck and head are measured from the joints they turn on, neckAt and headAt. A leg
   is [x of its hip, height of its hip, half the gap between left and right, upper length, lower length]; its girth is
   its half depth at the top, above the knee, below the knee and at the fetlock. */
import * as THREE from 'three';
import { clamp, lerp } from '../engine/core.js';
import { disposeMaterials, makeFigureMaterials } from './figureMaterials.js';
import { footAt, gaitAt } from './gaits.js';
import { footInLeap, leapTilt } from './leaping.js';
import { bakeSkinned, makeBones, ramp, skinnedMeshes } from './rig.js';
import { mixColor } from './shapes.js';
import { paintBy, tubeSheet } from './sheets.js';

export const TOP_SPEED = 15; // metres per second: a full gallop
// the legs in the order of gaits.js
const LEGS = [
  { side: -1, isFore: false },
  { side: -1, isFore: true },
  { side: 1, isFore: false },
  { side: 1, isFore: true },
];

// the angle between two sides of a triangle, from the lengths of its sides (the law of cosines)
function cornerAngle(sideA, sideB, across) {
  return Math.acos(clamp((sideA ** 2 + sideB ** 2 - across ** 2) / (2 * sideA * sideB), -1, 1));
}

/* ---------- shapes ---------- */

// the bones every four-legged animal has, as makeBones takes them; more may be added for manes and tails
export function fourLeggedBones(measures) {
  const bones = {
    body: [null, 0, 0, 0],
    neck: ['body', ...measures.neckAt, 0],
    head: ['neck', ...measures.headAt, 0],
  };
  LEGS.forEach(({ side, isFore }, i) => {
    const [x, y, halfGap, upperLength, lowerLength] = isFore ? measures.foreLeg : measures.hindLeg;
    bones[`hip${i}`] = ['body', x, y, side * halfGap];
    bones[`knee${i}`] = [`hip${i}`, 0, -upperLength, 0];
    bones[`ankle${i}`] = [`knee${i}`, 0, -lowerLength, 0];
  });
  return bones;
}

// where the head's joint is while the shape is made, in metres
export function headPlace({ neckAt, headAt }) {
  return [neckAt[0] + headAt[0], neckAt[1] + headAt[1]];
}

/* The cuts of a leg from inside the body to the pastern, measured from its hip. A foreleg is a straight column with a
   knee; a hind leg has a heavy thigh and a hock that stands out behind. */
function legCuts(upper, lower, [top, above, below, fetlock], isFore) {
  const hock = isFore ? 0.008 : -0.02;
  const ankle = -upper - lower;
  return [
    [0, top * 1.5, top * 0.2, top * 0.12],
    [0, top * 1.05, top * 0.95, top * 0.52],
    [0, 0, top, top * 0.64],
    [
      isFore ? -0.005 : top * 0.1,
      -upper * 0.36,
      lerp(top, above, 0.42),
      lerp(top * 0.64, above, 0.4),
    ],
    [isFore ? 0 : top * 0.1, -upper * 0.68, above * 1.18, above * 0.98],
    [hock * 0.5, -upper + above * 0.9, above * 0.94, above * 0.82],
    [hock, -upper, above * 1.02, above * 0.84],
    [hock * 0.4, -upper - below * 1.5, below * 0.98, below * 0.84],
    [0, -upper - lower * 0.5, fetlock * 0.95, fetlock * 0.82],
    [-fetlock * 0.1, ankle + fetlock * 1.3, fetlock * 0.97, fetlock * 0.84],
    [-fetlock * 0.15, ankle, fetlock * 1.24, fetlock * 1.04],
    [fetlock * 0.45, ankle - fetlock * 1.5, fetlock * 0.94, fetlock * 0.92],
    [fetlock * 0.8, ankle - fetlock * 2.4, fetlock * 1.1, fetlock * 1.04],
  ];
}

function legParts(measures, colors, i) {
  const { side, isFore } = LEGS[i];
  const [x, y, halfGap, upper, lower] = isFore ? measures.foreLeg : measures.hindLeg;
  const girth = isFore ? measures.foreGirth : measures.hindGirth;
  const { coat, lowerLeg, hoof } = colors;
  const fetlock = girth[3];
  const place = [x, y, side * halfGap];
  const ankle = -upper - lower;
  const shape = paintBy(tubeSheet(legCuts(upper, lower, girth, isFore), 26, 12), (atX, atY) => {
    return mixColor(coat, lowerLeg, ramp(-upper * 0.62, -upper * 1.15, atY));
  });
  const weigh = (atX, atY) => {
    const fromHip = atY - y;
    const inBody = ramp(girth[0] * 0.2, girth[0] * 1.3, fromHip) * 0.75;
    const shin = ramp(-upper + girth[1], -upper - girth[1], fromHip);
    const foot = ramp(ankle + fetlock, ankle - fetlock * 0.8, fromHip);
    return {
      body: inBody,
      [`hip${i}`]: (1 - inBody) * (1 - shin),
      [`knee${i}`]: shin * (1 - foot),
      [`ankle${i}`]: foot,
    };
  };
  const ground = -measures.hoofHeight;
  const hoofCuts = [
    [fetlock * 0.75, ground * 0.45, fetlock * 0.9, fetlock * 0.8],
    [fetlock * 0.8, ground * 0.5, fetlock * 1.28, fetlock * 1.2],
    [fetlock * 1.1, ground * 0.75, fetlock * 1.5, fetlock * 1.4],
    [fetlock * 1.35, ground * 0.98, fetlock * 1.75, fetlock * 1.58],
    [fetlock * 1.35, ground, fetlock * 0.1, fetlock * 0.1],
  ];
  return [
    { shape, at: place, weigh },
    {
      shape: tubeSheet(hoofCuts, 10, 12),
      color: hoof,
      at: [place[0], place[1] + ankle, place[2]],
      bone: `ankle${i}`,
    },
  ];
}

// body, neck and legs of a coat that is paler or darker under the belly
export function trunkParts(measures, colors) {
  const { coat, belly } = colors;
  const [neckX, neckY] = measures.neckAt;
  const body = paintBy(tubeSheet(measures.body, 36, 24), (x, y) => {
    const { low, high } = measures.bellyLine;
    return mixColor(belly, coat, ramp(low, high, y));
  });
  const neck = tubeSheet(measures.neck, 20, 18);
  const neckShares = (x, y) => {
    const along = (x - neckX) * 0.55 + (y - neckY) * 0.83;
    const share = ramp(measures.neckBlend[0], measures.neckBlend[1], along);
    return { body: 1 - share, neck: share };
  };
  return [
    { shape: body, bone: 'body' },
    { shape: neck, color: coat, at: [neckX, neckY, 0], weigh: neckShares },
    ...LEGS.flatMap((leg, i) => legParts(measures, colors, i)),
  ];
}

const onBothSides = makeParts => [-1, 1].flatMap(makeParts);

// eyes with a heavy lid, and cupped ears; placed from the animal's measures, from the joint of the head
export function eyeAndEarParts(measures, colors) {
  const [x, y, z, radius] = measures.eye;
  const { at, height, width } = measures.ear;
  const eye = { shape: new THREE.SphereGeometry(1, 10, 8), ink: false };
  return onBothSides(side => [
    { ...eye, color: '#140c08', at: [x, y, side * z], size: [radius * 1.2, radius, radius * 0.7] },
    {
      ...eye,
      color: '#ffffff',
      at: [x + radius * 0.3, y + radius * 0.4, side * (z + radius * 0.56)],
      size: radius * 0.2,
    },
    {
      ...eye,
      color: mixColor(colors.coat, '#1a100a', 0.3),
      at: [x - radius * 0.1, y + radius * 0.62, side * (z - radius * 0.08)],
      size: [radius * 1.7, radius * 0.6, radius],
      turn: [side * 0.35, 0, -0.15],
    },
    ...earParts(at, height, width, side, colors),
  ]);
}

// a leaf that stands up, hollow toward the front
function earParts([x, y, z], height, width, side, { coat }) {
  const cuts = share => [
    [0, 0, width * 0.5 * share, width * 0.62 * share],
    [0, height * 0.35, width * 0.5 * share, width * share],
    [0, height * 0.7, width * 0.34 * share, width * 0.72 * share],
    [0, height, width * 0.05, width * 0.05],
  ];
  const turn = [side * 0.22, 0, 0.42];
  return [
    { shape: tubeSheet(cuts(1), 8, 10), color: coat, at: [x, y, side * z], turn },
    {
      shape: tubeSheet(cuts(0.72), 8, 8),
      color: mixColor(coat, '#1a100a', 0.55),
      at: [x + width * 0.22, y + height * 0.06, side * z],
      turn,
      ink: false,
    },
  ];
}

/* ---------- the animal ---------- */
export class FourLegged {
  /* bones is a table as fourLeggedBones makes it; shapes are what bakeSkinned made on those bones. The shapes are shared
     by all animals that look alike. */
  constructor(measures, boneTable, shapes) {
    this.measures = measures;
    this.root = new THREE.Group(); // stands on the ground, turned to where the animal faces
    const { bones, list, top } = makeBones(boneTable);
    this.bones = bones;
    this.root.add(...top);
    this.materials = makeFigureMaterials();
    this.skeleton = skinnedMeshes(this.root, shapes, list, this.materials).skeleton;
    this.body = bones.body; // rises, falls and rocks with the gait
    this.neck = bones.neck;
    this.head = bones.head;
    this.head.rotation.z = measures.headTilt;
    this.legs = LEGS.map(({ isFore }, i) => {
      const [x, y, , upperLength, lowerLength] = isFore ? measures.foreLeg : measures.hindLeg;
      return {
        isFore,
        hip: bones[`hip${i}`],
        knee: bones[`knee${i}`],
        ankle: bones[`ankle${i}`],
        x,
        y,
        upperLength,
        lowerLength,
        bend: isFore ? 1 : -1, // a foreleg's knee bends forward, a hind leg's hock bends back
      };
    });
    this.phase = Math.random(); // how far through its stride it is, counted in whole strides
    this.alertness = 0; // 0 relaxed, 1 head up
  }

  /* Move the skeleton on by dt seconds. speed is in metres per second.
     lean    rolls the animal into a turn, in radians
     climb   the slope of the ground along its body, in radians
     phase   how far it is through its stride. The rider's horse passes its own, so that the hoofbeats heard are the
             ones seen; other animals leave it out and it is worked out from their speed.
     leap    how far it is through a leap, 0 to 1, or null on the ground (see leaping.js) */
  pose(speed, time, dt, { lean = 0, climb = 0, phase = null, leap = null } = {}) {
    const gait = gaitAt(speed);
    if (phase === null) this.phase += (speed / gait.stride) * dt;
    else this.phase = phase;
    const cycle = this.phase * Math.PI * 2;
    const height = gait.bounce * lerp(Math.sin(cycle + 0.6), Math.cos(cycle * 2), gait.twoBeat);
    const rock = gait.rock * Math.cos(cycle + 0.4);
    this.body.position.y = height;
    this.body.rotation.z = rock;
    const tilt = leap === null ? 0 : leapTilt(leap);
    this.root.rotation.set(lean, this.root.rotation.y, climb + tilt, 'YZX');
    const stepping = clamp(Math.abs(speed) / 0.9, 0, 1); // the feet settle under the body as it stops
    this.legs.forEach((leg, i) => {
      const step = footAt(gait, i, this.phase);
      const foot = leap === null ? step : footInLeap(step, leg.isFore, leap);
      this.placeFoot(leg, foot, stepping, height, rock);
    });
    this.moveNeckAndHead(speed, time, cycle);
  }

  // bend one leg so that its foot comes to the place the gait asks for
  placeFoot(leg, foot, stepping, bodyHeight, bodyRock) {
    const { upperLength, lowerLength, bend } = leg;
    // where the ankle must be, seen from the hip
    const forward = foot.forward * stepping;
    const hipHeight = leg.y + bodyHeight + bodyRock * leg.x;
    const down = hipHeight - this.measures.hoofHeight - foot.up * stepping;
    const longest = upperLength + lowerLength - 0.004;
    const distance = clamp(Math.hypot(forward, down), 0.3, longest);
    const direction = Math.atan2(forward, down);
    const hipAngle = cornerAngle(upperLength, distance, lowerLength);
    const kneeAngle = Math.PI - cornerAngle(upperLength, lowerLength, distance);
    leg.hip.rotation.z = direction + bend * hipAngle - bodyRock;
    leg.knee.rotation.z = -bend * kneeAngle;
    // the hoof is flat on the ground, folded back in the air
    const folded = -1.3 * Math.sin(foot.swing * Math.PI) * stepping;
    leg.ankle.rotation.z = -(leg.hip.rotation.z + leg.knee.rotation.z) - bodyRock + folded;
  }

  moveNeckAndHead(speed, time, cycle) {
    const pace = clamp(speed / TOP_SPEED, 0, 1);
    const idle = (1 - clamp(speed / 2, 0, 1)) * Math.sin(time * 0.7) * 0.05;
    const nod = Math.sin(cycle + 2.2) * lerp(0.05, 0.1, pace) * clamp(speed / 1.5, 0, 1);
    const lifted = this.alertness * 0.2;
    this.neck.rotation.z = lerp(0.04, -0.34, pace) + idle + nod + lifted;
    this.head.rotation.z =
      this.measures.headTilt + lerp(0, 0.42, pace) - nod * 0.5 - idle - lifted * 0.5;
  }

  dispose() {
    disposeMaterials(this.materials);
    this.skeleton.dispose();
  }
}

/* Shapes that are made once and then shared: returns a function of the same arguments as make, which keeps what it made
   for each of them. */
export function keepShapes(make, boneNames) {
  const kept = new Map();
  return (...options) => {
    const key = JSON.stringify(options);
    if (!kept.has(key)) kept.set(key, bakeSkinned(make(...options), boneNames));
    return kept.get(key);
  };
}
