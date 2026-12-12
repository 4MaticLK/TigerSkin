/* Heads and faces, seen from close by in the scenes of talk and the portraits: skull and hair, eyes with lids and
   lashes, brows, nose, lips, ears, beards and moustaches. Simple painted features, not realism, but men and women, old
   and young are told apart. Parts are measured from the middle of the head (FACE in personBones.js), the face toward
   +x, and ride on three bones: the head, the jaw (it drops a little while someone talks) and the eyes (squeezed flat to
   blink). */
import * as THREE from 'three';
import { INK } from '../engine/core.js';
import { lightness, limb, loft, mixColor } from './shapes.js';
import { ramp } from './rig.js';
import { paintBy, roundSheet } from './sheets.js';

const EYE_WHITE = '#f2eadc';
const IRIS = '#2a1a10';
const ball = (radius, across = 10, around = 7) => new THREE.SphereGeometry(radius, across, around);
const unitBall = (across = 8, around = 6) => ball(1, across, around);

// what kind of face a costume has, from its fields: { isWoman, isOld, brow, lips }
export function faceKind(look) {
  const isWoman = !!look.dress;
  const isOld = lightness(look.hair) > 0.62;
  return {
    isWoman,
    isOld,
    brow: isOld ? '#b8b0a4' : mixColor(look.hair, '#000000', 0.2),
    lips: isWoman ? mixColor(look.skin, '#b0283a', 0.55) : mixColor(look.skin, '#8a3a2a', 0.38),
  };
}

/* Everything of the head but the hat: parts in face measures, with their bones. */
export function faceParts(look) {
  const kind = faceKind(look);
  return [
    ...skullParts(look, kind),
    ...eyeParts(kind),
    ...noseAndMouthParts(look, kind),
    ...earParts(look),
    ...beardParts(look, kind),
    ...(look.mask ? maskParts(look) : []),
  ];
}

/* ---------- skull, hair and jaw ----------
   The head is one smooth shape, given as cuts across it from the crown to under the chin. A cut is [height, how far it
   reaches forward, how far back, half its width], in metres from the middle of the head. */
const CUTS = [
  [0.126, 0.004, 0.004, 0.004],
  [0.12, 0.036, 0.05, 0.042],
  [0.1, 0.069, 0.082, 0.067],
  [0.066, 0.092, 0.104, 0.084],
  [0.032, 0.0985, 0.109, 0.0885], // the brow
  [0.012, 0.0935, 0.107, 0.0885], // the eyes
  [-0.01, 0.0945, 0.101, 0.0875],
  [-0.034, 0.0965, 0.09, 0.084],
  [-0.052, 0.0965, 0.076, 0.079], // the mouth
  [-0.072, 0.0915, 0.06, 0.0695],
  [-0.09, 0.0925, 0.044, 0.056], // the chin
  [-0.105, 0.079, 0.03, 0.038],
  [-0.111, 0.045, 0.02, 0.022],
  [-0.112, 0.004, 0.004, 0.004],
];

// the cut at a height, between the two nearest in the table
function cutAt(height) {
  let lower = 1;
  while (lower < CUTS.length - 1 && CUTS[lower][0] > height) lower++;
  const above = CUTS[lower - 1];
  const below = CUTS[lower];
  const share = Math.max(0, Math.min(1, (above[0] - height) / (above[0] - below[0])));
  return above.map((value, i) => value + (below[i] - value) * share);
}

/* A point on the head: angle is 0 at the front, positive to the right. swell moves it out from the skin, in metres.
   jaw is how broad the lower face is, 1 for the table as it is. */
function headPoint(height, angle, jaw, swell = 0) {
  const [, forward, back, width] = cutAt(height);
  const low = ramp(-0.02, -0.07, height);
  const facing = Math.cos(angle);
  // the face is flatter than the back of the head
  const x = facing > 0 ? forward * facing ** 0.82 : back * facing;
  return [
    x + facing * swell,
    height + (height / 0.12) * swell,
    Math.sin(angle) * (width * (1 + (jaw - 1) * low) + swell),
  ];
}

// how broad the jaw is: women's faces are narrow, and no two faces are quite the same
function jawOf(look, kind) {
  const chance = (parseInt(look.cloth.slice(3, 7), 16) % 100) / 100;
  return (kind.isWoman ? 0.86 : 0.98) + chance * 0.1;
}

// where the hair ends, as an angle from the front, at each height; hair covers everything behind it
function hairLine(height, kind) {
  const overBrow = ramp(0.084, 0.03, height) * 1.12;
  const temple = ramp(0.03, kind.isWoman ? -0.01 : -0.045, height) * 0.5;
  return overBrow + temple + ramp(-0.03, -0.07, height) * 0.6;
}

function skullParts(look, kind) {
  const { skin, hair } = look;
  const jaw = jawOf(look, kind);
  const cheek = mixColor(skin, '#d0503c', kind.isWoman ? 0.26 : 0.13);
  const under = mixColor(skin, '#5a2a1a', 0.16);
  const rows = CUTS.length - 1;
  const steps = 2; // rows of corners for each cut
  const placeAt = (down, across) => {
    const row = down * rows;
    const upper = CUTS[Math.floor(row)][0];
    const lower = CUTS[Math.min(rows, Math.floor(row) + 1)][0];
    const height = upper + (lower - upper) * (row - Math.floor(row));
    return headPoint(height, Math.PI * (1 + across * 2), jaw);
  };
  const skull = paintBy(roundSheet(placeAt, rows * steps, 28), (x, y, z) => {
    if (y < -0.1) return under;
    const fromCheek = Math.hypot(y + 0.03, (Math.abs(z) - 0.058) * 0.9);
    return x > 0.03 ? mixColor(cheek, skin, ramp(0.006, 0.032, fromCheek)) : skin;
  });
  const jawShares = (x, y) => {
    const share = ramp(-0.045, -0.075, y) * ramp(0, 0.04, x);
    return { head: 1 - share, jaw: share };
  };
  const hairTop = 0.126;
  const hairCap = roundSheet(
    (down, across) => {
      const height = hairTop - 0.2 * down ** 0.8;
      const open = hairLine(height, kind);
      const side = across * 2 - 1;
      return headPoint(height, Math.PI + side * (Math.PI - open), 1, 0.008);
    },
    12,
    26,
  );
  const light = mixColor(hair, '#a08468', kind.isOld ? 0.5 : 0.2);
  return [
    { shape: skull, weigh: jawShares, faceWeigh: true },
    {
      shape: hairCap,
      color: hair,
      bone: 'head',
      weave: { kind: 'strands', color: light, place: (x, y, z) => [Math.atan2(z, x) * 0.1, y] },
    },
  ];
}

/* ---------- eyes and brows ---------- */
function eyeParts(kind) {
  const parts = [];
  const lash = kind.isWoman ? 0.0042 : 0.003;
  const size = kind.isWoman ? 1.1 : 1;
  for (const side of [-1, 1]) {
    const z = side * 0.034;
    const outward = side * 0.5; // the eyes follow the curve of the face
    parts.push({
      shape: unitBall(10, 7),
      color: EYE_WHITE,
      at: [0.0, -0.0075, z],
      size: [0.007, 0.0112 * size, 0.0185 * size],
      turn: [0, outward, 0],
      bone: 'eyes',
      ink: false,
      onEyes: true,
    });
    parts.push({
      shape: unitBall(8, 6),
      color: IRIS,
      at: [0.0055, -0.0078, z - side * 0.001],
      size: [0.0035, 0.0098 * size, 0.0092 * size],
      bone: 'irises',
      ink: false,
      onEyes: true,
    });
    // the line of the upper lid and lashes: it stays when the eye shuts
    parts.push({
      shape: unitBall(8, 5),
      color: INK,
      at: [0.0925, 0.0215, z],
      size: [0.0035, lash, 0.0205 * size],
      turn: [side * -0.12, outward, 0],
      bone: 'head',
      ink: false,
    });
    if (kind.isWoman) {
      parts.push({
        shape: unitBall(6, 4),
        color: INK,
        at: [0.083, 0.0238, z + side * 0.021],
        size: [0.003, 0.0022, 0.007],
        turn: [side * -0.6, outward, 0],
        bone: 'head',
        ink: false,
      });
    }
    // the brow: an arch, lower and heavier on a man, raised on the old
    parts.push({
      shape: unitBall(8, 5),
      color: kind.brow,
      at: [0.0935, kind.isOld ? 0.047 : 0.0445, z + side * 0.003],
      size: [0.005, kind.isWoman ? 0.0034 : 0.0058, 0.022],
      turn: [side * -0.18, outward + side * 0.08, 0],
      bone: side < 0 ? 'browL' : 'browR',
      ink: false,
    });
  }
  return parts;
}

/* ---------- nose, lips ---------- */
function noseAndMouthParts(look, kind) {
  const { skin } = look;
  const nostril = mixColor(skin, '#000000', 0.15);
  const length = kind.isOld ? 1.12 : kind.isWoman ? 0.86 : 1;
  const nose = loft(
    [
      [0.088, 0.03, 0.005, 0.0075, skin],
      [0.099, 0.006, 0.008 * length, 0.0095, skin],
      [0.088 + 0.025 * length, -0.019, 0.0105 * length, 0.0125, skin],
      [0.083 + 0.024 * length, -0.031, 0.007, 0.012, nostril],
    ],
    8,
  );
  return [
    { shape: nose, bone: 'head' },
    // the dark of the mouth, seen when the lips part
    {
      shape: unitBall(8, 5),
      color: '#3a1410',
      at: [0.0875, -0.0525, 0],
      size: [0.01, 0.006, 0.014],
      bone: 'head',
      ink: false,
    },
    {
      shape: unitBall(10, 6),
      color: kind.lips,
      at: [0.0945, -0.0475, 0],
      size: [0.0055, 0.0042, kind.isWoman ? 0.0145 : 0.016],
      bone: 'head',
      ink: false,
    },
    {
      shape: unitBall(10, 6),
      color: kind.lips,
      at: [0.0925, -0.056, 0],
      size: [0.0058, 0.0052, kind.isWoman ? 0.0125 : 0.014],
      bone: 'jaw',
      ink: false,
    },
    {
      shape: unitBall(8, 4),
      color: mixColor(kind.lips, '#000000', 0.55),
      at: [0.0965, -0.0515, 0],
      size: [0.003, 0.0012, kind.isWoman ? 0.014 : 0.0165],
      bone: 'head',
      ink: false,
    },
  ];
}

function earParts(look) {
  const ear = mixColor(look.skin, '#a04030', 0.12);
  const inside = mixColor(look.skin, '#000000', 0.35);
  return [-1, 1].flatMap(side => [
    {
      shape: ball(1, 8, 6),
      color: ear,
      at: [-0.004, -0.004, side * 0.087],
      size: [0.017, 0.029, 0.008],
      turn: [0, side * -0.35, 0.12],
      bone: 'head',
    },
    {
      shape: ball(1, 6, 4),
      color: inside,
      at: [-0.002, -0.006, side * 0.093],
      size: [0.008, 0.016, 0.004],
      turn: [0, side * -0.35, 0.12],
      bone: 'head',
      ink: false,
    },
  ]);
}

/* ---------- beards and moustaches ---------- */
const CHIN = -0.095; // below this height the beard hangs free

/* A beard grows from before the ears along the jaw to under the lip, lies on the skin as far as the chin, and from there
   falls to a point. length is how far it falls, in metres. */
function beardShape(jaw, length) {
  const tip = CHIN - length;
  const placeAt = (down, across) => {
    const angle = Math.PI * (across * 2 - 1);
    const aside = Math.abs(angle);
    const top = -0.066 + 0.06 * ramp(0.35, 1.25, aside) - 0.06 * ramp(1.5, 1.9, aside);
    const y = top + (tip - top) * down;
    const thickness = 0.012 * ramp(0, 0.14, down) + 0.001;
    if (y > CHIN) return headPoint(y, angle, jaw, thickness);
    const fallen = (CHIN - y) / length;
    const [x, , z] = headPoint(CHIN, angle, jaw, 0.013);
    const locks = 1 + Math.cos(angle * 6) * 0.07 * fallen;
    const width = (1 - fallen) ** 0.6 * locks;
    return [0.05 + fallen * 0.025 + (x - 0.05) * width, y, z * width];
  };
  return roundSheet(placeAt, 18, 26);
}

function beardParts(look, kind) {
  const hair = look.hair;
  const parts = [];
  if (look.beard) {
    parts.push({
      shape: beardShape(jawOf(look, kind), kind.isOld ? 0.2 : 0.1), // an old king's beard falls to the chest
      color: hair,
      weigh: (x, y) => {
        const share = ramp(-0.03, -0.07, y);
        return { head: 1 - share, jaw: share };
      },
      faceWeigh: true,
      weave: {
        kind: 'strands',
        color: mixColor(hair, kind.isOld ? '#8a8072' : '#a08468', 0.3),
        place: (x, y, z) => [Math.atan2(z, x) * 0.09, y],
      },
    });
  }
  if (look.moustache || look.beard) {
    for (const side of [-1, 1]) {
      parts.push({
        shape: unitBall(8, 5),
        color: hair,
        at: [0.1, -0.041, side * 0.014],
        size: [0.007, 0.0065, 0.019],
        turn: [side * 0.45, side * -0.15, 0],
        bone: 'head',
      });
      parts.push({
        shape: limb(
          [
            [0, 0.005, 0.005, hair],
            [0.022, 0.004, 0.004, hair],
            [0.03, 0.0015, 0.0015, hair],
          ],
          5,
        ),
        at: [0.092, -0.046, side * 0.03],
        turn: [side * 0.3, 0, -0.25],
        bone: 'head',
      });
    }
  }
  return parts;
}

// the bandit's scarf pulled over the nose and mouth
function maskParts(look) {
  const cloth = look.scarf || '#5a3a28';
  return [
    {
      shape: ball(0.1, 14, 10),
      color: cloth,
      at: [0.012, -0.05, 0],
      size: [1.04, 0.62, 0.98],
      weigh: (x, y) => (y < -0.05 ? { jaw: 0.6, head: 0.4 } : { head: 1 }),
      faceWeigh: true,
    },
  ];
}
