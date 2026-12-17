/* What people wear on their heads (look.hat in LOOK: turban, panther, helm, cap, kalpak, scarf, veil), and crowns, circlets,
   plumes and a lady's head-wrap; pearls across the brow are in jewels.js.
   Parts are measured from the middle of the head like faces.js and ride on the head bone; cloth that falls to the
   shoulders (a veil, the mail of a helm) is marked `hangs`, so it bends from the head to the chest. */
import * as THREE from 'three';
import { limb, loft, mixColor } from './shapes.js';
import { frontletParts } from './jewels.js';
import { roundSheet } from './sheets.js';

const GOLD = '#e3b85a';
const RUBY = '#c43a3a';
const ball = (radius, across = 14, around = 10) => new THREE.SphereGeometry(radius, across, around);

export function hatParts(look) {
  const parts = HATS[look.hat] ? HATS[look.hat](look) : [];
  if (look.plume) parts.push(...plumeParts(look));
  if (look.crown) parts.push(...crownParts(look));
  if (look.circlet) parts.push(...circletParts(look));
  if (look.headWrap) parts.push(...headWrapParts(look));
  if (look.pearls) parts.push(...frontletParts(look));
  return parts;
}

// a band around the head: radius, thickness and height in metres, lean in radians (forward and to the side)
function headBand(radius, thickness, height, color, lean = 0, roll = 0) {
  return {
    shape: new THREE.TorusGeometry(radius, thickness, 7, 20),
    color,
    at: [-0.008, height, 0],
    turn: [Math.PI / 2 + roll, lean, 0],
  };
}

const HATS = {
  // cloth wound in fat, crossing turns over a dome, with a jewel at the front where a feather is pinned
  turban(look) {
    const cloth = look.turban || '#f2ead8';
    const fold = mixColor(cloth, '#6a5a44', 0.22);
    const shadow = mixColor(cloth, '#6a5a44', 0.4);
    return [
      { shape: ball(0.118), color: fold, at: [-0.012, 0.085, 0], size: [1.05, 0.9, 1.04] },
      headBand(0.104, 0.04, 0.062, cloth, 0.1, 0.04),
      headBand(0.1, 0.038, 0.1, fold, -0.16, -0.05),
      headBand(0.088, 0.036, 0.138, cloth, 0.14, 0.06),
      headBand(0.06, 0.034, 0.17, fold, -0.1, 0),
      { shape: ball(0.035), color: shadow, at: [-0.02, 0.2, 0], size: [1.2, 0.7, 1.2] },
      { shape: ball(0.018, 8, 6), color: GOLD, at: [0.128, 0.095, 0], size: [0.6, 1.2, 1] },
      { shape: ball(0.011, 8, 6), color: RUBY, at: [0.137, 0.095, 0], ink: false },
    ];
  },
  // the round cap of panther skin: cream fur with black rosettes over a band of dark fur
  panther(look) {
    const { fur, furDark, spots } = look.pelt || {
      fur: look.cloth,
      furDark: look.clothDark,
      spots: look.spots || '#2a1a0c',
    };
    const dome = { centre: [-0.014, 0.085, 0], radii: [0.124, 0.098, 0.124] };
    return [
      {
        // only the upper half: the rest would cover the brow
        shape: new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        color: fur,
        at: dome.centre,
        size: dome.radii,
        weave: {
          kind: 'rosettes',
          color: spots,
          place: (x, y, z) => [Math.atan2(z, x) * 0.126, y],
        },
      },
      {
        ...headBand(0.114, 0.027, 0.083, furDark, 0.1),
        weave: {
          kind: 'strands',
          color: mixColor(furDark, '#2a1a0c', 0.6),
          place: (x, y, z) => [Math.atan2(z, x) * 0.12, y],
        },
      },
    ];
  },
  /* a pointed steel helm of four riveted plates, with a gilt band, a bar down over the nose, and mail hanging over the
     neck and shoulders */
  helm(look) {
    const steel = look.helmCol || '#9aa2a8';
    // only the upper half of a ball, down to the gilt band: the rest would cover the eyes
    const dome = new THREE.SphereGeometry(0.124, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.53);
    // mail hangs all round except before the face
    const opening = Math.PI * 0.7;
    const aventail = new THREE.CylinderGeometry(
      0.112,
      0.15,
      0.17,
      18,
      3,
      true,
      (Math.PI + opening) / 2,
      Math.PI * 2 - opening,
    );
    return [
      { shape: dome, color: steel, at: [-0.008, 0.045, 0], size: [1, 0.95, 1] },
      { shape: new THREE.ConeGeometry(0.085, 0.17, 14), color: steel, at: [-0.012, 0.2, 0] },
      { shape: ball(0.012, 6, 4), color: GOLD, at: [-0.012, 0.29, 0] },
      headBand(0.122, 0.013, 0.04, GOLD),
      ...helmRibs(steel),
      ...rivets(0.128, 0.04, 14),
      {
        shape: new THREE.BoxGeometry(0.008, 0.075, 0.016),
        color: steel,
        at: [0.124, 0.004, 0],
        turn: [0, 0, 0.12],
      },
      {
        shape: aventail,
        color: mixColor(steel, '#3a3d42', 0.4),
        at: [-0.01, -0.045, 0],
        hangs: true,
        weave: {
          kind: 'mail',
          color: '#1c1e22',
          place: (x, y, z) => [Math.atan2(z, x) * 0.121, y],
        },
      },
    ];
  },
  // a round felt cap with a band of fur
  cap(look) {
    const cloth = look.capCol || look.clothDark;
    const dark = mixColor(cloth, '#140e0a', 0.45);
    const band = limb(
      [
        [0, 0.118, 0.118],
        [0.008, 0.127, 0.127],
        [0.042, 0.127, 0.127],
        [0.05, 0.116, 0.116],
      ],
      20,
    );
    return [
      { shape: ball(1, 18, 12), color: cloth, at: [-0.012, 0.075, 0], size: [0.122, 0.1, 0.118] },
      {
        shape: band,
        color: dark,
        at: [-0.01, 0.093, 0],
        turn: [0, 0, -0.06],
        weave: {
          kind: 'strands',
          color: mixColor(dark, '#c0a080', 0.3),
          place: (x, y, z) => [Math.atan2(z, x) * 0.12, y],
        },
      },
      { shape: ball(0.013, 8, 6), color: dark, at: [-0.014, 0.177, 0] },
    ];
  },
  /* the tall felt hat of the steppe riders, its tip bent back, over a turned-up brim of fur (look.capCol is the felt,
     look.fur the brim) */
  kalpak(look) {
    const felt = look.capCol || '#e6dcc4';
    const shade = mixColor(felt, '#5a4a3a', 0.25);
    const fur = look.fur || '#5a3a22';
    const crown = loft(
      [
        [-0.012, 0.05, 0.124, 0.122, shade],
        [-0.016, 0.14, 0.108, 0.104, felt],
        [-0.028, 0.23, 0.078, 0.074, felt],
        [-0.048, 0.3, 0.042, 0.04, felt],
        [-0.075, 0.335, 0.012, 0.012, shade],
      ],
      16,
    );
    return [
      { shape: crown },
      {
        ...headBand(0.13, 0.032, 0.06, fur, 0.08),
        size: [1, 1, 1.35],
        weave: {
          kind: 'strands',
          color: mixColor(fur, '#c0a080', 0.35),
          place: (x, y, z) => [Math.atan2(z, x) * 0.13, y],
        },
      },
    ];
  },
  // a cloth wound over the head and knotted at the back, its end hanging down
  scarf(look) {
    const cloth = look.scarf || look.trim;
    const dark = mixColor(cloth, '#000000', 0.18);
    const tail = limb(
      [
        [0, 0.03, 0.05, dark],
        [0.14, 0.022, 0.055, cloth],
        [0.26, 0.01, 0.03, dark],
      ],
      8,
    );
    return [
      { shape: ball(0.124), color: cloth, at: [-0.016, 0.034, 0], size: [0.98, 1.02, 1.02] },
      headBand(0.112, 0.024, 0.05, dark, 0.22),
      { shape: ball(0.03, 8, 6), color: dark, at: [-0.125, 0.02, 0] },
      { shape: tail, at: [-0.13, 0.01, 0], turn: [0, 0, -0.25], hangs: true },
    ];
  },
  // the veil itself falls from the crown to the waist: drapes.js makes it
  veil: () => [],
};

/* The edges of the helm's four plates: a strip of darker steel from the band up the dome and along the cone to its
   point, in front, behind and at each side. The cone rises from 0.115 to 0.285 above the middle of the head. */
const CONE_LEAN = Math.atan(0.085 / 0.17); // radians: the slope of the cone's side from upright

function helmRibs(steel) {
  const dark = mixColor(steel, '#2a2c30', 0.45);
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const across = [Math.cos(angle), Math.sin(angle)];
    // up the cone, leaning in toward its point (the tilt is made about z, then turned round to its side)
    parts.push({
      shape: new THREE.BoxGeometry(0.008, 0.18, 0.016),
      color: dark,
      at: [-0.012 + across[0] * 0.047, 0.195, across[1] * 0.047],
      turn: [0, -angle, CONE_LEAN],
    });
    // and over the dome below it, which is a ball of 0.124 round 0.045 above the middle of the head
    parts.push({
      shape: new THREE.BoxGeometry(0.008, 0.07, 0.016),
      color: dark,
      at: [-0.008 + across[0] * 0.119, 0.082, across[1] * 0.119],
      turn: [0, -angle, 0.33],
    });
  }
  return parts;
}

// round heads of rivets set in a ring: radius and height in metres from the middle of the head
function rivets(radius, height, count) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    parts.push({
      shape: ball(0.0055, 6, 4),
      color: '#d8c890',
      at: [-0.008 + Math.cos(angle) * radius, height, Math.sin(angle) * radius],
      ink: false,
    });
  }
  return parts;
}

// a feather pinned at the front of the hat, rising and curling back
function plumeParts(look) {
  const color = look.plume;
  const isTall = look.hat === 'turban' || look.hat === 'helm';
  const base = isTall ? [0.11, 0.12, 0] : [0.09, 0.13, 0];
  const feather = loft(
    [
      [0, 0, 0.01, 0.008],
      [-0.01, 0.08, 0.03, 0.01],
      [-0.04, 0.17, 0.034, 0.01],
      [-0.1, 0.25, 0.022, 0.008],
      [-0.17, 0.28, 0.006, 0.004],
    ],
    6,
  );
  return [
    { shape: feather, color, at: base },
    { shape: ball(0.016, 8, 6), color: RUBY, at: [base[0] + 0.012, base[1] - 0.01, 0] },
  ];
}

// a gold crown with points, each tipped with a pearl, and stones around the band
function crownParts(look) {
  const height = look.hat === 'veil' ? 0.115 : 0.1;
  const radius = look.hat === 'veil' ? 0.118 : 0.112;
  const points = 8;
  // a gold band whose upper edge rises into broad points
  const placeAt = (down, across) => {
    const angle = across * Math.PI * 2;
    const toPoint = Math.abs(((across * points + 0.5) % 1) - 0.5) * 2; // 0 at a point, 1 between two
    const high = 0.03 + 0.068 * (1 - toPoint) ** 1.25;
    const reach = radius + 0.004 + (1 - down) * 0.012;
    return [
      -0.012 + Math.cos(angle) * reach,
      height + high - (high + 0.025) * down,
      Math.sin(angle) * reach,
    ];
  };
  const parts = [{ shape: roundSheet(placeAt, 3, points * 6), color: GOLD }];
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const x = -0.012 + Math.cos(angle) * (radius + 0.016);
    const z = Math.sin(angle) * (radius + 0.016);
    parts.push({ shape: ball(0.009, 6, 4), color: '#f4ecd8', at: [x, height + 0.102, z] });
    parts.push({
      shape: ball(0.011, 6, 4),
      color: i % 2 ? RUBY : '#3a6ab0',
      at: [
        -0.012 + Math.cos(angle + 0.39) * (radius + 0.01),
        height,
        Math.sin(angle + 0.39) * (radius + 0.01),
      ],
      ink: false,
    });
  }
  return parts;
}

/* A thin gold band worn low across the brow and higher at the back, over the veil, with one stone at the front that
   hangs a pearl on the forehead: the crown of a young queen (look.circlet in LOOK is the colour of its stone). */
const CIRCLET_HEIGHT = 0.085; // metres above the middle of the head, halfway between brow and back
const CIRCLET_TILT = 0.24; // radians: how much lower the front sits than the back

function circletParts(look) {
  const radius = look.hat === 'veil' ? 0.122 : 0.116; // metres, around the middle of the head
  const band = headBand(radius, 0.0065, CIRCLET_HEIGHT, GOLD, CIRCLET_TILT); // a lean forward lowers the front
  const front = [-0.008 + radius + 0.004, CIRCLET_HEIGHT - Math.tan(CIRCLET_TILT) * radius, 0];
  return [
    band,
    { shape: ball(0.016, 10, 8), color: GOLD, at: front, size: [0.6, 1.1, 1] },
    {
      shape: ball(0.011, 8, 6),
      color: look.circlet,
      at: [front[0] + 0.006, front[1], 0],
      size: [0.7, 1.2, 1],
      ink: false,
    },
    { shape: ball(0.006, 6, 4), color: '#f4ecd8', at: [front[0] + 0.002, front[1] - 0.022, 0] },
  ];
}

/* A rich lady's head-dress (look.headWrap in LOOK, the colour of the cloth): a broad roll of silk wound twice round the
   head over her veil, pinned with gold at the front. Patman's, "a lover of fine head-dresses". */
function headWrapParts(look) {
  const cloth = look.headWrap;
  const fold = mixColor(cloth, '#6a3a44', 0.25);
  const brooch = [0.135, 0.085, 0];
  return [
    headBand(0.126, 0.03, 0.07, cloth, 0.2, 0.03),
    headBand(0.112, 0.03, 0.112, fold, -0.12, -0.04),
    { shape: ball(0.07), color: cloth, at: [-0.02, 0.135, 0], size: [1.2, 0.55, 1.15] },
    { shape: ball(0.016, 8, 6), color: GOLD, at: brooch, size: [0.6, 1.2, 1] },
    {
      shape: ball(0.009, 6, 4),
      color: '#f4ecd8',
      at: [brooch[0] + 0.006, brooch[1], 0],
      ink: false,
    },
  ];
}
