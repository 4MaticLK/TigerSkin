/* How a four-legged animal moves its feet at each speed. The riding uses this for the beat of the hooves, and the
   horse and deer models use it to place every foot. */
import { clamp, lerp } from '../engine/core.js';

/* speed    metres per second at which this gait is fully itself; speeds in between blend two gaits
   stride   metres covered while every leg steps once
   ground   the share of a stride a foot spends on the ground
   lift     how high a foot is raised, in metres
   bounce   how far the body rises and falls, in metres
   rock     how far the body tips forward and back, in radians
   twoBeat  1 when the body bounces twice in a stride (a trot), 0 when once (a canter)
   beats    when each foot lands, as a share of the stride: hind left, fore left, hind right, fore right */
const GAITS = [
  {
    name: 'stand',
    speed: 0,
    stride: 1.5,
    ground: 0.66,
    lift: 0,
    bounce: 0,
    rock: 0,
    twoBeat: 1,
    beats: [0, 0.25, 0.5, -0.25],
  },
  {
    name: 'walk',
    speed: 1.8,
    stride: 1.8,
    ground: 0.62,
    lift: 0.12,
    bounce: 0.015,
    rock: 0.01,
    twoBeat: 1,
    beats: [0, 0.25, 0.5, -0.25],
  },
  {
    name: 'trot',
    speed: 4.2,
    stride: 2.7,
    ground: 0.42,
    lift: 0.2,
    bounce: 0.05,
    rock: 0.01,
    twoBeat: 1,
    beats: [0, 0.5, 0.5, 0],
  },
  {
    name: 'canter',
    speed: 8.5,
    stride: 4.2,
    ground: 0.3,
    lift: 0.26,
    bounce: 0.08,
    rock: 0.07,
    twoBeat: 0,
    beats: [-0.2, 0.1, 0.5, -0.2],
  },
  {
    name: 'gallop',
    speed: 15,
    stride: 6.2,
    ground: 0.21,
    lift: 0.34,
    bounce: 0.1,
    rock: 0.1,
    twoBeat: 0,
    beats: [-0.38, 0.02, 0.5, -0.1],
  },
  {
    name: 'surge', // a spurred horse
    speed: 20,
    stride: 7.4,
    ground: 0.18,
    lift: 0.38,
    bounce: 0.11,
    rock: 0.12,
    twoBeat: 0,
    beats: [-0.4, 0.02, 0.5, -0.08],
  },
];

// the gait for a speed in metres per second, blended between the two nearest in the table
export function gaitAt(speed) {
  const pace = clamp(Math.abs(speed), 0, GAITS.at(-1).speed);
  let upper = 1;
  while (GAITS[upper].speed < pace) upper++;
  const from = GAITS[upper - 1];
  const to = GAITS[upper];
  const share = (pace - from.speed) / (to.speed - from.speed);
  const blend = key => lerp(from[key], to[key], share);
  return {
    stride: blend('stride'),
    ground: blend('ground'),
    lift: blend('lift'),
    bounce: blend('bounce'),
    rock: blend('rock'),
    twoBeat: blend('twoBeat'),
    beats: from.beats.map((beat, i) => lerp(beat, to.beats[i], share)),
  };
}

const fraction = value => value - Math.floor(value);

// where in its own step a foot is: 0 as it lands, up to 1 as it lands again
export const footPhase = (gait, leg, phase) => fraction(phase - gait.beats[leg]);

/* Where a foot is, from its hip: { forward, up } in metres, and how far through its swing in the air (0 on the ground) */
export function footAt(gait, leg, phase) {
  const step = footPhase(gait, leg, phase);
  const reach = gait.stride * gait.ground;
  if (step < gait.ground) {
    return { forward: reach * (0.5 - step / gait.ground), up: 0, swing: 0 };
  }
  const swing = (step - gait.ground) / (1 - gait.ground);
  const eased = swing * swing * (3 - 2 * swing);
  return { forward: reach * (eased - 0.5), up: gait.lift * Math.sin(swing * Math.PI), swing };
}

// the legs (0 to 3) whose feet came down while the stride moved from one phase to the next
export function footfalls(gait, phaseBefore, phaseAfter) {
  return [0, 1, 2, 3].filter(leg => {
    const before = Math.floor(phaseBefore - gait.beats[leg]);
    const after = Math.floor(phaseAfter - gait.beats[leg]);
    return after > before;
  });
}
