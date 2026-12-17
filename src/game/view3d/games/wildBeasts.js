/* The quarry of the archery that the deer of animals.js runs with: a wild goat, a hare and an eagle. Each faces +x
   and stands (or flies) at the origin, and has pose(speed, time, dt) like the deer: speed in metres per second. */
import * as THREE from 'three';
import {
  FourLegged,
  eyeAndEarParts,
  fourLeggedBones,
  headPlace,
  keepShapes,
  trunkParts,
} from '../fourLegged.js';
import { bake, clothMaterial, joint, limb, paintedMesh } from '../shapes.js';
import { tubeSheet } from '../sheets.js';

/* ---------- the wild goat ----------
   Built on the skeleton of fourLegged.js like the deer, a little shorter in the leg and deeper in the body, with
   swept-back horns and a beard. The measures are explained at the top of fourLegged.js. */
const GOAT_MEASURES = {
  body: [
    [-0.58, 0.74, 0.01, 0.01],
    [-0.55, 0.74, 0.09, 0.07],
    [-0.48, 0.74, 0.17, 0.13],
    [-0.34, 0.72, 0.22, 0.17],
    [-0.08, 0.71, 0.22, 0.18],
    [0.16, 0.71, 0.23, 0.18],
    [0.32, 0.73, 0.21, 0.15],
    [0.44, 0.75, 0.14, 0.1],
    [0.5, 0.76, 0.05, 0.04],
    [0.52, 0.76, 0.01, 0.01],
  ],
  bellyLine: { low: 0.53, high: 0.63 },
  neckAt: [0.34, 0.8],
  neckBlend: [-0.07, 0.1],
  neck: [
    [-0.12, -0.12, 0.03, 0.02],
    [-0.06, -0.06, 0.15, 0.1],
    [0.05, 0.1, 0.12, 0.08],
    [0.12, 0.24, 0.09, 0.065],
    [0.145, 0.3, 0.01, 0.01],
  ],
  headAt: [0.14, 0.27],
  headTilt: -0.7,
  head: [
    [-0.07, 0.01, 0.01, 0.01],
    [-0.05, 0.01, 0.05, 0.045],
    [0.01, 0.01, 0.085, 0.065],
    [0.09, 0, 0.08, 0.06],
    [0.18, -0.01, 0.055, 0.045],
    [0.24, -0.015, 0.03, 0.028],
    [0.255, -0.015, 0.003, 0.003],
  ],
  eye: [0.06, 0.035, 0.056, 0.016],
  ear: { at: [-0.03, 0.05, 0.06], height: 0.12, width: 0.03 },
  foreLeg: [0.28, 0.66, 0.09, 0.3, 0.28],
  hindLeg: [-0.36, 0.7, 0.09, 0.33, 0.33],
  foreGirth: [0.07, 0.036, 0.028, 0.022],
  hindGirth: [0.11, 0.042, 0.032, 0.024],
  hoofHeight: 0.09,
};
const GOAT_BONES = fourLeggedBones(GOAT_MEASURES);
const GOAT_COLORS = { coat: '#8a7462', belly: '#d8c8b0', lowerLeg: '#5e5248', hoof: '#2a2018' };
const GOAT_DARK = '#4e4036'; // the stripe along its back, and its tail
const GOAT_HORN = '#3a3028'; // its horns and beard

// a horn sweeps up from the brow and back over the neck, thinner toward its tip; measured from the joint of the head
const HORN = [
  [0.01, 0.06, 0.028, 0.022],
  [-0.01, 0.18, 0.025, 0.02],
  [-0.08, 0.28, 0.021, 0.016],
  [-0.18, 0.33, 0.015, 0.012],
  [-0.28, 0.31, 0.009, 0.008],
  [-0.33, 0.27, 0.002, 0.002],
];

// the dark stripe along the back, which stands a little out of the body, and the short tail
function goatMarkParts() {
  const stripe = GOAT_MEASURES.body.map(([x, y, halfHeight, halfWidth]) => {
    return [x, y + halfHeight * 0.4, halfHeight * 0.64, halfWidth * 0.4];
  });
  const tail = new THREE.ConeGeometry(0.04, 0.12, 6);
  return [
    { shape: tubeSheet(stripe, 24, 10), color: GOAT_DARK, bone: 'body', ink: false },
    { shape: tail, color: GOAT_DARK, at: [-0.57, 0.8, 0], turn: [0, 0, 0.85], bone: 'body' },
  ];
}

function goatHeadParts() {
  const parts = [
    { shape: tubeSheet(GOAT_MEASURES.head, 18, 12), color: GOAT_COLORS.coat },
    ...eyeAndEarParts(GOAT_MEASURES, GOAT_COLORS),
    // the beard
    {
      shape: new THREE.ConeGeometry(0.025, 0.11, 5),
      color: GOAT_HORN,
      at: [0.17, -0.09, 0],
      turn: [0, 0, Math.PI],
    },
  ];
  for (const side of [-1, 1]) {
    parts.push({
      shape: tubeSheet(HORN, 14, 8),
      color: GOAT_HORN,
      at: [0, 0, side * 0.035],
      turn: [side * 0.15, 0, 0],
    });
  }
  const [headX, headY] = headPlace(GOAT_MEASURES);
  return parts.map(part => {
    const [x, y, z] = part.at || [0, 0, 0];
    return { ...part, at: [headX + x, headY + y, z], bone: 'head' };
  });
}

const goatShapes = keepShapes(
  () => [...trunkParts(GOAT_MEASURES, GOAT_COLORS), ...goatMarkParts(), ...goatHeadParts()],
  Object.keys(GOAT_BONES),
);

export class Goat extends FourLegged {
  constructor() {
    super(GOAT_MEASURES, GOAT_BONES, goatShapes());
  }
}

/* ---------- the hare ----------
   Too small for the gaits of the big animals: it bounds, both hind feet together, and its body arcs with each bound. */
const HARE_COAT = '#a88a60';
const HARE_BOUND = 1.3; // metres covered by each bound

export class Hare {
  constructor() {
    this.root = new THREE.Group();
    this.body = joint(0, 0.2);
    this.root.add(this.body);
    this.phase = Math.random();
    this.body.add(paintedMesh(bake(hareBodyParts())));
    this.hindLegs = this.makeLeg(-0.13, 0.03, 0.2, 0.05);
    this.foreLegs = this.makeLeg(0.12, -0.02, 0.15, 0.025);
  }

  // a pair of legs, swung together from a hip at (x, y) on the body
  makeLeg(x, y, length, girth) {
    const hip = joint(x, y);
    const shape = limb([
      [-girth, girth * 0.8, girth, HARE_COAT],
      [length * 0.5, girth, girth * 1.1, HARE_COAT],
      [length, girth * 0.55, girth * 0.6, '#7a6040'],
    ]);
    for (const side of [-1, 1]) {
      const leg = paintedMesh(bake([{ shape, at: [0, 0, side * 0.06] }]));
      hip.add(leg);
    }
    this.body.add(hip);
    return hip;
  }

  pose(speed, time, dt) {
    this.phase += (speed / HARE_BOUND) * dt;
    const cycle = (this.phase % 1) * Math.PI * 2;
    const moving = Math.min(1, speed / 2);
    this.body.position.y = 0.2 + Math.max(0, Math.sin(cycle)) * 0.12 * moving;
    this.body.rotation.z = Math.cos(cycle) * 0.22 * moving;
    this.hindLegs.rotation.z = (0.6 - Math.cos(cycle) * 1.1) * moving + 0.5;
    this.foreLegs.rotation.z = (Math.cos(cycle) * 0.9 - 0.2) * moving;
  }

  dispose() {
    this.root.traverse(part => {
      if (part.geometry) part.geometry.dispose();
    });
  }
}

function hareBodyParts() {
  const parts = [
    { shape: new THREE.SphereGeometry(0.13, 12, 8), color: HARE_COAT, size: [1.45, 0.9, 0.85] },
    {
      shape: new THREE.SphereGeometry(0.11, 10, 6),
      color: '#e6d6b8',
      at: [0.02, -0.05, 0],
      size: [1.2, 0.6, 0.8],
    },
    {
      shape: new THREE.SphereGeometry(0.075, 10, 8),
      color: HARE_COAT,
      at: [0.2, 0.08, 0],
      size: [1.2, 0.95, 0.85],
    },
    { shape: new THREE.SphereGeometry(0.045, 8, 6), color: '#f4ecdc', at: [-0.2, 0.05, 0] },
  ];
  for (const side of [-1, 1]) {
    parts.push({
      shape: new THREE.SphereGeometry(0.014, 6, 4),
      color: '#140c08',
      at: [0.25, 0.11, side * 0.045],
    });
    parts.push({
      shape: new THREE.SphereGeometry(0.03, 8, 6),
      color: '#8a6a44',
      at: [0.15, 0.22, side * 0.035],
      turn: [side * 0.2, 0, 0.45],
      size: [0.8, 3.6, 0.4],
    });
  }
  return parts;
}

/* ---------- the eagle ----------
   Two wings beat from the shoulders: each wing is a flat painted outline, its tip lagging a little behind the beat. */
const EAGLE_BROWN = '#4a3020';
const EAGLE_DARK = '#2e1c12';

export class Eagle {
  constructor() {
    this.root = new THREE.Group();
    this.root.add(paintedMesh(bake(eagleBodyParts())));
    this.wings = [-1, 1].map(side => this.makeWing(side));
  }

  makeWing(side) {
    const shoulder = joint(0.05, 0.03, side * 0.08);
    const inner = wingMesh(side, [
      [0, 0],
      [0.18, 0.02],
      [0.2, 0.5],
      [-0.08, 0.52],
      [-0.2, 0.06],
    ]);
    shoulder.add(inner);
    const elbow = joint(0, 0, side * 0.5);
    const outer = wingMesh(side, [
      [0.2, 0],
      [0.14, 0.3],
      [0.02, 0.5],
      [-0.14, 0.52],
      [-0.22, 0.42],
      [-0.08, 0],
    ]);
    elbow.add(outer);
    shoulder.add(elbow);
    this.root.add(shoulder);
    return { shoulder, elbow, side };
  }

  // flap: 0 glides, 1 beats hard; time in seconds
  pose(speed, time, dt, { flap = 1, folded = 0 } = {}) {
    const beat = Math.sin(time * 7);
    for (const wing of this.wings) {
      const lift = (beat * 0.6 * flap + 0.1) * (1 - folded) - folded * 1.1;
      wing.shoulder.rotation.x = -wing.side * lift;
      wing.elbow.rotation.x =
        -wing.side * (Math.sin(time * 7 - 0.6) * 0.35 * flap * (1 - folded) - folded * 0.8);
    }
  }

  dispose() {
    this.root.traverse(part => {
      if (part.geometry) part.geometry.dispose();
    });
  }
}

// a flat wing in the plane of the wings (x forward, z out to the side), its outline given as [x, out] points
function wingMesh(side, outline) {
  const shape = new THREE.Shape(outline.map(([x, out]) => new THREE.Vector2(x, out)));
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(Math.PI / 2);
  if (side < 0) geometry.scale(1, 1, -1);
  const colors = [];
  const positions = geometry.attributes.position;
  const dark = new THREE.Color(EAGLE_DARK);
  const brown = new THREE.Color(EAGLE_BROWN);
  for (let i = 0; i < positions.count; i++) {
    const color = Math.abs(positions.getZ(i)) > 0.35 ? dark : brown;
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const wing = new THREE.Mesh(geometry, clothMaterial);
  wing.castShadow = true;
  return wing;
}

function eagleBodyParts() {
  return [
    { shape: new THREE.SphereGeometry(0.12, 12, 8), color: EAGLE_BROWN, size: [2.2, 0.85, 0.9] },
    { shape: new THREE.SphereGeometry(0.075, 10, 8), color: '#c8963e', at: [0.27, 0.04, 0] },
    {
      shape: new THREE.ConeGeometry(0.03, 0.09, 6),
      color: '#e8c040',
      at: [0.35, 0.02, 0],
      turn: [0, 0, -1.9],
    },
    {
      shape: new THREE.ConeGeometry(0.13, 0.3, 4),
      color: EAGLE_DARK,
      at: [-0.36, 0, 0],
      turn: [0, 0, Math.PI / 2],
      size: [1, 1, 0.3],
    },
    { shape: new THREE.SphereGeometry(0.012, 6, 4), color: '#140c08', at: [0.31, 0.07, 0.05] },
    { shape: new THREE.SphereGeometry(0.012, 6, 4), color: '#140c08', at: [0.31, 0.07, -0.05] },
  ];
}
