/* Arms, hands and legs of a person, as skinned parts (rig.js): each limb is one sleeve or trouser leg that bends at the
   elbow or knee. A hand that holds a weapon is a fist around the grip; any other hand hangs open and relaxed. Boots
   have the turned-up toes of the manuscript. Measures in metres, placed in the bind pose of personBones.js. */
import * as THREE from 'three';
import { BIND, FOREARM, HAND, SHIN, SOLE, THIGH, UPPER_ARM, sideName } from './personBones.js';
import { blendDown } from './rig.js';
import { limb, loft, mixColor } from './shapes.js';

const ball = (radius, across = 8, around = 6) => new THREE.SphereGeometry(radius, across, around);

/* Strips of cloth wound round a forearm or a shin (look.wraps): a sleeve a little wider than the limb. rings are those
   of limb(), and top is where the limb's joint is. */
const TURN_OF_CLOTH = 0.034; // metres from one turn to the next
function woundCloth(color, rings, top, weigh) {
  return {
    shape: limb(rings, 10),
    color,
    at: top,
    weigh,
    weave: {
      kind: 'wraps',
      color: mixColor(color, '#3a2416', 0.6),
      place: (x, y, z) => [x * 4, y / TURN_OF_CLOTH + (z - top[2]) * 5],
    },
  };
}

/* ---------- arms ---------- */
// a bare arm, strong in the shoulder and the forearm, as limb() takes it
function bareArm(skin, wrist) {
  const hollow = mixColor(skin, '#5a2a1a', 0.14);
  return [
    [-0.014, 0.018, 0.016, skin],
    [-0.005, 0.042, 0.036, skin],
    [0.018, 0.062, 0.055, skin],
    [0.065, 0.068, 0.062, skin],
    [0.12, 0.058, 0.053, hollow],
    [0.18, 0.059, 0.053, skin],
    [UPPER_ARM - 0.02, 0.046, 0.043, hollow],
    [UPPER_ARM + 0.05, 0.051, 0.048, skin],
    [UPPER_ARM + 0.11, 0.049, 0.046, skin],
    [wrist - 0.04, 0.034, 0.031, skin],
    [wrist - 0.004, 0.028, 0.026, skin],
    [wrist + 0.01, 0.026, 0.022, skin],
  ];
}

export function armParts(look, side, { isGripping = false } = {}) {
  const { cloth, trim, skin } = look;
  const clothDark = look.clothDark || mixColor(cloth, '#000000', 0.3);
  const name = sideName(side);
  const [x, y, z] = BIND['shoulder' + name];
  const wrist = UPPER_ARM + FOREARM;
  const sleeved = [
    [-0.014, 0.018, 0.016, cloth],
    [-0.005, 0.04, 0.034, cloth],
    [0.018, 0.057, 0.05, cloth],
    [0.055, 0.062, 0.057, cloth],
    [0.15, 0.056, 0.052, cloth],
    [UPPER_ARM, 0.05, 0.047, mixColor(cloth, clothDark, 0.5)],
    [UPPER_ARM + 0.12, 0.047, 0.045, cloth],
    [wrist - 0.06, 0.041, 0.04, cloth],
    [wrist - 0.045, 0.047, 0.046, trim],
    [wrist - 0.008, 0.046, 0.045, trim],
    [wrist - 0.004, 0.028, 0.026, skin],
    [wrist + 0.01, 0.026, 0.022, skin],
  ];
  const sleeve = limb(look.bareArms ? bareArm(skin, wrist) : sleeved, look.bareArms ? 12 : 10);
  const elbowY = y - UPPER_ARM;
  const wristY = y - wrist;
  const bendsAtElbow = blendDown('elbow' + name, 'shoulder' + name, elbowY - 0.05, elbowY + 0.05);
  const parts = [
    {
      shape: sleeve,
      at: [x, y, z],
      weigh: (px, py, pz) => {
        if (py < wristY + 0.012) return { ['palm' + name]: 1 };
        return bendsAtElbow(px, py, pz);
      },
      weave: mailSleeve(look, [x, z]),
    },
  ];
  if (look.bareArms && look.wraps) {
    const wound = [
      [UPPER_ARM + 0.07, 0.054, 0.051],
      [UPPER_ARM + 0.12, 0.053, 0.05],
      [wrist - 0.05, 0.041, 0.038],
      [wrist - 0.006, 0.036, 0.033],
    ];
    parts.push(woundCloth(look.wraps, wound, [x, y, z], () => ({ ['elbow' + name]: 1 })));
  }
  const hand = isGripping ? fistParts(skin, side) : openHandParts(skin, side);
  const palm = BIND['palm' + name];
  for (const part of hand) {
    const [atX, atY, atZ] = part.at || [0, 0, 0];
    parts.push({ ...part, at: [palm[0] + atX, palm[1] + atY, palm[2] + atZ], bone: 'palm' + name });
  }
  return parts;
}

// a mail shirt has mail sleeves to the wrist, as the hauberks of the time did; around the arm from its own middle
function mailSleeve(look, [middleX, middleZ]) {
  if (!look.mail || look.bareArms) return null;
  return {
    kind: 'mail',
    color: mixColor(look.cloth, '#14100e', 0.55),
    place: (x, y, z) => [Math.atan2(z - middleZ, x - middleX) * 0.052, y],
  };
}

/* A relaxed hand hanging from the wrist, palm toward the body: fingers together and a little curled, the thumb in
   front. Around the middle of the hand. */
function openHandParts(skin, side) {
  const inward = -side;
  const back = mixColor(skin, '#000000', 0.06);
  const palm = loft(
    [
      [0, HAND + 0.004, 0.026, 0.02, skin],
      [0.002, 0, 0.037, 0.019, skin],
      [0.004, -0.026, 0.039, 0.017, back],
    ],
    8,
  );
  const fingers = loft(
    [
      [0.004, -0.024, 0.037, 0.014, back],
      [0.0, -0.05, 0.034, 0.013, skin],
      [-0.006, -0.068, 0.028, 0.011, skin],
      [-0.012, -0.078, 0.016, 0.008, skin],
    ],
    8,
  );
  const thumb = limb(
    [
      [0, 0.012, 0.012, skin],
      [0.04, 0.01, 0.01, skin],
      [0.052, 0.005, 0.005, skin],
    ],
    6,
  );
  return [
    { shape: palm },
    { shape: fingers, turn: [inward * 0.32, 0, 0], at: [0, 0, inward * 0.004] },
    { shape: thumb, at: [0.03, 0.012, inward * 0.012], turn: [inward * 0.35, 0, 0.42] },
  ];
}

/* A fist closed around a grip that runs down through the middle of the hand: knuckles forward, thumb wrapped over
   the fingers. */
function fistParts(skin, side) {
  const inward = -side;
  const knuckle = mixColor(skin, '#000000', 0.08);
  const body = loft(
    [
      [0, 0.05, 0.026, 0.024, skin],
      [0.004, 0.03, 0.04, 0.032, skin],
      [0.006, -0.02, 0.043, 0.034, skin],
      [0.004, -0.04, 0.034, 0.028, knuckle],
      [0.002, -0.046, 0.02, 0.018, knuckle],
    ],
    10,
  );
  const parts = [{ shape: body }];
  for (let i = 0; i < 4; i++) {
    parts.push({
      shape: ball(0.013, 6, 4),
      color: knuckle,
      at: [0.038, 0.02 - i * 0.017, side * 0.012],
      size: [1, 0.9, 1.1],
    });
  }
  parts.push({
    shape: limb(
      [
        [0, 0.013, 0.013, skin],
        [0.05, 0.011, 0.011, skin],
      ],
      6,
    ),
    at: [0.0, 0.03, inward * 0.03],
    turn: [0, 0, 1.15],
  });
  return parts;
}

/* ---------- legs ---------- */
// a wide trouser leg tucked into a tall boot, and the boot's foot with its toe turned up
export function legParts(look, side) {
  const { leg } = look;
  const legDark = look.legDark || mixColor(leg, '#000000', 0.3);
  const boots = look.boots || legDark;
  const bootTop = mixColor(boots, '#000000', 0.25);
  const name = sideName(side);
  const [x, y, z] = BIND['hip' + name];
  const trouser = limb(
    [
      [0.02, 0.05, 0.045, leg],
      [0.09, 0.084, 0.072, leg],
      [0.24, 0.088, 0.08, leg],
      [THIGH - 0.02, 0.07, 0.066, legDark],
      [THIGH + 0.04, 0.066, 0.064, legDark],
      [THIGH + 0.06, 0.062, 0.06, bootTop],
      [THIGH + 0.09, 0.058, 0.056, boots],
      [THIGH + SHIN * 0.5, 0.053, 0.05, boots],
      [THIGH + SHIN * 0.88, 0.043, 0.041, boots],
      [THIGH + SHIN + 0.02, 0.042, 0.04, boots],
    ],
    10,
  );
  const kneeY = y - THIGH;
  const parts = [
    {
      shape: trouser,
      at: [x, y, z],
      weigh: blendDown('knee' + name, 'hip' + name, kneeY - 0.05, kneeY + 0.06),
    },
  ];
  if (look.wraps) {
    const wound = [
      [THIGH + 0.05, 0.068, 0.066],
      [THIGH + 0.12, 0.066, 0.063],
      [THIGH + SHIN * 0.5, 0.061, 0.057],
      [THIGH + SHIN * 0.86, 0.049, 0.047],
      [THIGH + SHIN - 0.01, 0.047, 0.045],
    ];
    parts.push(woundCloth(look.wraps, wound, [x, y, z], () => ({ ['knee' + name]: 1 })));
  }
  parts.push({
    shape: look.wraps ? softShoe(boots) : bootFoot(boots),
    at: [x, y - THIGH - SHIN, z],
    bone: 'foot' + name,
  });
  return parts;
}

// from the ankle forward: heel, instep, a narrowing toe that curls up at its point
function bootFoot(boots) {
  const sole = mixColor(boots, '#000000', 0.45);
  return loft(
    [
      [-0.055, -0.03, 0.038, 0.04, sole],
      [-0.03, -0.035, 0.046, 0.044, boots],
      [0.04, -0.045, 0.034, 0.045, boots],
      [0.12, -0.05, 0.026, 0.037, boots],
      [0.18, -0.046, 0.018, 0.024, boots],
      [0.215, -0.03, 0.011, 0.013, boots],
      [0.232, -0.004, 0.006, 0.007, boots],
      [0.236, 0.012, 0.003, 0.003, boots],
    ],
    8,
  );
}

// a plain shoe of soft hide, with no turned-up toe
function softShoe(hide) {
  const sole = mixColor(hide, '#000000', 0.45);
  return loft(
    [
      [-0.055, -0.03, 0.038, 0.04, sole],
      [-0.03, -0.035, 0.046, 0.044, hide],
      [0.04, -0.045, 0.034, 0.047, hide],
      [0.12, -0.053, 0.025, 0.043, hide],
      [0.17, -0.056, 0.019, 0.033, hide],
      [0.198, -0.06, 0.01, 0.016, hide],
      [0.203, -0.061, 0.003, 0.004, hide],
    ],
    8,
  );
}

// how far below the ankle the sole is, for standing on the ground
export const FOOT_DEPTH = SOLE;
