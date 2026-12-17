/* How people walk and run: a table of paces from a stroll to a full run, and where the feet, hips, shoulders and arms
   are at each moment of a stride. The numbers follow how real people move, so that the body falls into each step and
   rises out of it again.

   A stride is two steps. It begins (0) as the left foot lands and ends (1) as the left foot lands again; the right foot
   does the same half a stride later. Feet are measured from under the middle of the hips, in metres. */
import { clamp, lerp } from '../engine/core.js';
import { ramp } from './rig.js';

/* speed      metres per second at which this pace is fully itself; speeds in between blend two paces
   stride     metres covered in one stride
   ground     the share of a stride that a foot is on the ground: over half in a walk, where both feet are down between
              two steps; less in a run, where both are in the air
   lead       how far ahead of the hips a foot lands
   heel       how far the toe points up as the heel lands, in radians
   push       how far the toe points down as it leaves the ground (negative)
   swing      the foot's way through the air at four moments between two landings: [forward, up, pitch], up from where
              the ankle is in a standing foot, pitch as in heel and push
   height     of the hip joints above the ground
   bob        how far the hips rise above that and sink below it, twice in a stride
   lowAt      when they are lowest after the left foot lands: at once in a walk, which then rises over the straight leg;
              later in a run, which lands on a leg that gives
   sway       how far the hips move over the foot that stands, overAt when they are farthest to the left
   drop       how far the hip of the swinging leg sinks, in radians
   twist      how far that hip swings forward with its leg, in radians
   shoulders  how far the shoulders turn against the hips, in radians
   lean       how far the body leans forward, in radians
   arms       { rest, swing, bend, give }: where the upper arms hang and how far they swing from there, how far the
              elbows are bent and how much they open and close with the swing, all in radians
   apart      from the middle to each foot */
const UPRIGHT = [
  {
    speed: 0,
    stride: 0.7,
    ground: 0.7,
    lead: 0.2,
    heel: 0.08,
    push: -0.5,
    swing: [
      [-0.2, 0.05, -0.5],
      [-0.09, 0.05, -0.28],
      [0.05, 0.025, -0.06],
      [0.15, 0.015, 0.04],
    ],
    height: 0.9,
    bob: 0.004,
    lowAt: 0.07,
    sway: 0.02,
    overAt: 0.33,
    drop: 0.03,
    twist: 0.03,
    shoulders: 0.03,
    lean: 0.02,
    arms: { rest: 0.03, swing: 0.05, bend: 0.2, give: 0.02 },
    apart: 0.08,
  },
  {
    speed: 0.8, // a stroll
    stride: 1.02,
    ground: 0.66,
    lead: 0.26,
    heel: 0.22,
    push: -0.8,
    swing: [
      [-0.25, 0.1, -0.86],
      [-0.12, 0.07, -0.42],
      [0.05, 0.02, -0.09],
      [0.19, 0.01, 0.11],
    ],
    height: 0.888,
    bob: 0.011,
    lowAt: 0.07,
    sway: 0.026,
    overAt: 0.32,
    drop: 0.055,
    twist: 0.06,
    shoulders: 0.05,
    lean: 0.02,
    arms: { rest: 0.01, swing: 0.2, bend: 0.22, give: 0.08 },
    apart: 0.065,
  },
  {
    speed: 1.4, // an easy walk
    stride: 1.42,
    ground: 0.62,
    lead: 0.345,
    heel: 0.33,
    push: -0.95,
    swing: [
      [-0.333, 0.13, -1],
      [-0.163, 0.08, -0.48],
      [0.06, 0.022, -0.1],
      [0.247, 0.014, 0.16],
    ],
    height: 0.873,
    bob: 0.018,
    lowAt: 0.06,
    sway: 0.024,
    overAt: 0.31,
    drop: 0.07,
    twist: 0.09,
    shoulders: 0.08,
    lean: 0.035,
    arms: { rest: -0.02, swing: 0.36, bend: 0.28, give: 0.15 },
    apart: 0.06,
  },
  {
    speed: 2.1, // a brisk walk
    stride: 1.78,
    ground: 0.57,
    lead: 0.375,
    heel: 0.36,
    push: -1.05,
    swing: [
      [-0.4, 0.165, -1.15],
      [-0.2, 0.11, -0.62],
      [0.07, 0.03, -0.13],
      [0.29, 0.02, 0.18],
    ],
    height: 0.866,
    bob: 0.021,
    lowAt: 0.06,
    sway: 0.02,
    overAt: 0.3,
    drop: 0.075,
    twist: 0.13,
    shoulders: 0.12,
    lean: 0.07,
    arms: { rest: -0.05, swing: 0.5, bend: 0.5, give: 0.22 },
    apart: 0.055,
  },
  {
    speed: 3, // a jog
    stride: 2.2,
    ground: 0.4,
    lead: 0.27,
    heel: 0.12,
    push: -1,
    swing: [
      [-0.45, 0.2, -1.35],
      [-0.26, 0.2, -1.15],
      [0, 0.1, -0.55],
      [0.22, 0.035, -0.05],
    ],
    height: 0.86,
    bob: 0.024,
    lowAt: 0.16,
    sway: 0.012,
    overAt: 0.2,
    drop: 0.07,
    twist: 0.1,
    shoulders: 0.14,
    lean: 0.1,
    arms: { rest: -0.18, swing: 0.4, bend: 1.15, give: 0.16 },
    apart: 0.05,
  },
  {
    speed: 4.5, // a run
    stride: 3.05,
    ground: 0.3,
    lead: 0.275,
    heel: 0.1,
    push: -1.1,
    swing: [
      [-0.48, 0.21, -1.45],
      [-0.32, 0.23, -1.3],
      [-0.03, 0.13, -0.7],
      [0.23, 0.065, -0.1],
    ],
    height: 0.855,
    bob: 0.028,
    lowAt: 0.15,
    sway: 0.01,
    overAt: 0.18,
    drop: 0.08,
    twist: 0.13,
    shoulders: 0.2,
    lean: 0.14,
    arms: { rest: -0.22, swing: 0.5, bend: 1.35, give: 0.16 },
    apart: 0.045,
  },
  {
    speed: 7.5, // as fast as he can
    stride: 4.1,
    ground: 0.245,
    lead: 0.3,
    heel: 0.04,
    push: -1.15,
    swing: [
      [-0.52, 0.33, -1.6],
      [-0.24, 0.39, -1.5],
      [0.12, 0.26, -0.8],
      [0.3, 0.14, -0.1],
    ],
    height: 0.855,
    bob: 0.03,
    lowAt: 0.12,
    sway: 0.008,
    overAt: 0.14,
    drop: 0.08,
    twist: 0.16,
    shoulders: 0.26,
    lean: 0.2,
    arms: { rest: -0.15, swing: 0.8, bend: 1.5, give: 0.3 },
    apart: 0.04,
  },
];

// creeping, bent low: the same walk on knees that never straighten, so that head and shoulders glide
const LOW = [
  {
    speed: 0,
    stride: 0.8,
    ground: 0.66,
    lead: 0.24,
    heel: 0.02,
    push: -0.5,
    swing: [
      [-0.22, 0.05, -0.55],
      [-0.1, 0.06, -0.3],
      [0.05, 0.05, -0.08],
      [0.18, 0.025, 0],
    ],
    height: 0.76,
    bob: 0.003,
    lowAt: 0.1,
    sway: 0.025,
    overAt: 0.3,
    drop: 0.02,
    twist: 0.05,
    shoulders: 0.04,
    lean: 0.4,
    arms: { rest: 0.22, swing: 0.08, bend: 0.75, give: 0.04 },
    apart: 0.085,
  },
  {
    speed: 2.5,
    stride: 1.95,
    ground: 0.54,
    lead: 0.42,
    heel: 0.12,
    push: -0.95,
    swing: [
      [-0.42, 0.14, -0.98],
      [-0.2, 0.13, -0.6],
      [0.08, 0.08, -0.18],
      [0.33, 0.035, 0.08],
    ],
    height: 0.765,
    bob: 0.008,
    lowAt: 0.1,
    sway: 0.02,
    overAt: 0.28,
    drop: 0.04,
    twist: 0.14,
    shoulders: 0.12,
    lean: 0.42,
    arms: { rest: 0.12, swing: 0.3, bend: 0.8, give: 0.1 },
    apart: 0.07,
  },
];

// numbers, and lists and tables of numbers, part of the way from one to the other
function blend(from, to, share) {
  if (typeof from === 'number') return lerp(from, to, share);
  if (Array.isArray(from)) return from.map((value, i) => blend(value, to[i], share));
  const result = {};
  for (const key of Object.keys(from)) result[key] = blend(from[key], to[key], share);
  return result;
}

function paceFrom(table, speed) {
  const pace = clamp(speed, 0, table.at(-1).speed);
  let upper = 1;
  while (table[upper].speed < pace) upper++;
  const from = table[upper - 1];
  const to = table[upper];
  return blend(from, to, (pace - from.speed) / (to.speed - from.speed));
}

// the pace at a speed in metres per second; crouch is 0 for upright, 1 for creeping
export function paceAt(speed, crouch = 0) {
  if (crouch < 0.02) return paceFrom(UPRIGHT, speed);
  if (crouch > 0.98) return paceFrom(LOW, speed);
  return blend(paceFrom(UPRIGHT, speed), paceFrom(LOW, speed), crouch);
}

/* ---------- the feet ---------- */
/* The sole rolls over the ground from heel to toe. Points of it are measured from the ankle of a standing foot, in
   metres. From the ball of the foot on, the sole of a boot curls up to the toe in a part of a circle. */
const SOLE = -0.07; // the height of the sole
const HEEL_AT = -0.045;
const BALL_AT = 0.11;
const CURL = 0.19; // the radius of that circle
const CURLED = 0.6; // radians: how far round it the toe ends

// the point of the sole that the foot stands on when it is tipped by pitch, and where on the ground that point lies
function standsOn(pitch) {
  if (pitch > 0) return { x: HEEL_AT, y: SOLE, ground: HEEL_AT };
  const round = Math.min(-pitch, CURLED);
  return {
    x: BALL_AT + CURL * Math.sin(round),
    y: SOLE + CURL * (1 - Math.cos(round)),
    ground: BALL_AT + CURL * round,
  };
}

// where the ankle is, from its place over a standing foot, when the foot is tipped by pitch
function rollOver(pitch) {
  const { x, y, ground } = standsOn(pitch);
  const cos = Math.cos(pitch);
  const sin = Math.sin(pitch);
  return { forward: ground - x * cos + y * sin, up: SOLE - x * sin - y * cos };
}

// a foot on the ground stays where it is, so from the hips it goes back as fast as the body goes forward
function footOnGround(pace, step) {
  const share = step / pace.ground;
  const landing = pace.heel * (1 - ramp(0, 0.2, share));
  const pushing = pace.push * Math.max(0, (share - 0.45) / 0.55) ** 1.7;
  const pitch = landing + pushing;
  const { forward, up } = rollOver(pitch);
  return [pace.lead - pace.stride * step + forward, up, pitch];
}

// a smooth curve through the two middle ones of four points; share is how far it is from the second to the third
function curveBetween([before, from, to, after], share) {
  const leaving = (to - before) / 2;
  const arriving = (after - from) / 2;
  const square = share * share;
  const cube = square * share;
  return (
    from * (2 * cube - 3 * square + 1) +
    leaving * (cube - 2 * square + share) +
    to * (3 * square - 2 * cube) +
    arriving * (cube - square)
  );
}

// through the air, along the points of pace.swing; how it left the ground and how it will land round off the ends
function footInAir(pace, step) {
  const { ground, swing } = pace;
  const between = (1 - ground) / (swing.length + 1); // the part of a stride from one point to the next
  const along = (step - ground) / between;
  const from = Math.min(swing.length, Math.floor(along));
  const pointAt = i => {
    if (i <= 0) return footOnGround(pace, ground + i * between);
    if (i > swing.length) return footOnGround(pace, (i - swing.length - 1) * between);
    return swing[i - 1];
  };
  const points = [from - 1, from, from + 1, from + 2].map(pointAt);
  return [0, 1, 2].map(axis => {
    return curveBetween(
      points.map(point => point[axis]),
      along - from,
    );
  });
}

/* Where a foot is in its step, leg being 0 (left) or 1 (right): forward and up in metres from where the ankle of a
   standing foot would be under the hips, its pitch, the toe pointing up, or down if negative, and whether it is in the
   air. */
export function footInStep(pace, phase, leg) {
  const place = phase + leg * 0.5;
  const step = place - Math.floor(place);
  const isInAir = step >= pace.ground;
  const [forward, up, pitch] = isInAir ? footInAir(pace, step) : footOnGround(pace, step);
  return { forward, up, pitch, isInAir };
}

/* ---------- the body ---------- */
const ARM_LAG = 0.03; // of a stride: the arms follow the legs a little late, the forearms later still
const FOREARM_LAG = 0.1;
const DROP_AT = 0.15; // of a stride: when the hip of the right leg has sunk the farthest
const NOD = 0.014; // radians: how far the body tips forward as it takes the weight of each step

// goes from 1 at the moment `at` to -1 half a stride later, and back
const once = (phase, at) => Math.cos((phase - at) * Math.PI * 2);
const twice = (phase, at) => Math.cos((phase - at) * Math.PI * 4);

/* How the body carries itself at a moment of the stride: height of the hip joints, how far the hips are aside (to the
   right), their roll (right hip down) and turn (to the left), and the turn and lean of the chest. */
export function bodyInStep(pace, phase) {
  return {
    height: pace.height - pace.bob * twice(phase, pace.lowAt),
    aside: -pace.sway * once(phase, pace.overAt),
    roll: pace.drop * once(phase, DROP_AT),
    turn: -pace.twist * once(phase, 0),
    chestTurn: pace.shoulders * once(phase, ARM_LAG),
    lean: pace.lean + NOD * twice(phase, pace.lowAt + 0.04),
  };
}

// each arm swings with the other foot: the angle of the upper arm from straight down and the bend of the elbow
export function armInStep(pace, phase, side) {
  const { rest, swing, bend, give } = pace.arms;
  return {
    upper: rest + side * swing * once(phase, ARM_LAG),
    bend: bend + side * give * once(phase, FOREARM_LAG),
  };
}
