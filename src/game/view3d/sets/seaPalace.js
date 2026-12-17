/* The Chachnagir's palace by the sea, by night, seen from the paved court in front of it: four storeys stepping back,
   striped in green and red, some windows lit, a dark gate between two torches. To the right a low wall, and the moon
   over the water. A sentry is fought here. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { NOISE_SHADER } from '../noise.js';
import { bake, loft, mixColor } from '../shapes.js';
import { archFrame, archPanel } from './arches.js';
import { brazier, glow, wallTorch } from './lights.js';
import { paintStone, paintedTexture, surfacePlane } from './patterns.js';
import { roomMesh } from './roomPaint.js';
import { faceLight } from './staging.js';

const box = (width, height, depth) => new THREE.BoxGeometry(width, height, depth);

const FRONT_Z = -9; // the face of the lowest storey
const PALACE_X = -3.5;
const SHORE_X = 9; // the low wall; beyond it is the sea
const GOLD = '#c8a468';
const GREEN = '#3c6a4c';
const RED = '#8a3a34';

// the storeys from the ground up: width, height, how far the face stands back from the one below, number of windows
const STOREYS = [
  { width: 20, height: 3.6, back: 0, windows: 6 },
  { width: 16.5, height: 3, back: 1.6, windows: 7 },
  { width: 13, height: 2.7, back: 1.6, windows: 6 },
  { width: 9.5, height: 2.5, back: 1.6, windows: 5 },
];
const GATE = { x: 0, width: 2.2, spring: 1.9, kind: 'pointed' };

function palaceBySea(set) {
  set.giveRoom({ back: -3.4, camera: { back: -7.6 } });
  set.outdoors('night', { sunTurn: -0.92 });
  // the moon stands behind the fighters here, so torchlight from the court has to show their faces
  faceLight(set, { color: '#ffc890', strength: 1.3, from: [-5, 4, 9] });
  faceLight(set, { color: '#8ca4e0', strength: 0.6, from: [7, 6, 7] });
  const parts = [];
  const lights = [];
  let height = 0;
  let z = FRONT_Z;
  STOREYS.forEach((storey, i) => {
    z -= storey.back;
    parts.push(...storeyParts(storey, height, z, i));
    placeWindows(storey, height, z, i, parts, lights);
    height += storey.height;
  });
  parts.push(...gateParts(), ...courtWall(), ...flowerTubs());
  for (const [x, treeZ, tall] of CYPRESSES) parts.push(cypress(x, treeZ, tall));
  set.add(roomMesh(parts, { darkFrom: 7, darkTo: 14, dark: 0.75 }));
  set.scene.add(new THREE.Mesh(bake(lights), new THREE.MeshBasicMaterial({ vertexColors: true })));
  layCourt(set);
  set.add(moonlitSea(set), 0, -2.2, 0);
  lightCourt(set);
}

/* ---------- the palace ---------- */
// one storey: courses of green and red in turn, and a pale cornice
function storeyParts({ width, height }, bottom, z, storey) {
  const courses = Math.round(height / 0.45);
  const tall = height / courses;
  const depth = 7;
  const parts = [];
  for (let i = 0; i < courses; i++) {
    const color = (i + storey) % 2 ? mixColor(GREEN, '#101820', 0.1) : RED;
    const reach = i % 2 ? 0 : 0.05;
    parts.push({
      shape: box(width + reach * 2, tall, depth),
      color,
      at: [PALACE_X, bottom + (i + 0.5) * tall, z - depth / 2 + reach],
    });
  }
  const corniceAt = [PALACE_X, bottom + height, z - depth / 2 + 0.2];
  parts.push({ shape: box(width + 0.9, 0.24, depth + 0.5), color: GOLD, at: corniceAt });
  return parts;
}

// the windows of a storey: a gilt frame, and behind it lamplight or the dark
function placeWindows({ width, windows }, bottom, z, storey, parts, lights) {
  const random = rng(storey * 7 + 3);
  const step = (width - 1.6) / windows;
  for (let i = 0; i < windows; i++) {
    const x = PALACE_X + (i - (windows - 1) / 2) * step;
    const isOverGate = storey === 0 && Math.abs(x - PALACE_X) < 2;
    if (isOverGate) continue;
    const sill = bottom + 0.75;
    const opening = { x, width: 0.8, spring: sill + 0.9, sill, kind: 'pointed' };
    parts.push({ shape: archFrame(opening, 0.13, 0.16), color: GOLD, at: [0, 0, z] });
    const isLit = random() < 0.5;
    const color = isLit ? mixColor('#ffb85a', '#ffe0a0', random()) : '#0c0e1c';
    lights.push({ shape: archPanel(opening), color, at: [0, 0, z + 0.07] });
  }
}

function gateParts() {
  const at = [PALACE_X, 0, FRONT_Z + 0.06];
  const wide = { ...GATE, width: GATE.width + 0.7 };
  return [
    { shape: archPanel(wide), color: '#6a5a52', at },
    { shape: archPanel(GATE), color: '#0a0a14', at: [PALACE_X, 0, FRONT_Z + 0.1] },
    { shape: archFrame(GATE, 0.16, 0.26), color: GOLD, at },
    { shape: archFrame(wide, 0.12, 0.2), color: GREEN, at },
    { shape: box(4.2, 0.16, 1.4), color: '#9a90a0', at: [PALACE_X, 0.08, FRONT_Z + 0.7] },
    { shape: box(3.6, 0.16, 0.8), color: '#aaa0b0', at: [PALACE_X, 0.24, FRONT_Z + 0.4] },
  ];
}

/* ---------- the court ---------- */
const CYPRESSES = [
  // [x, z, height in metres]
  [7.6, -8.4, 6.5],
  [-15, -6.5, 7.5],
  [-13.6, -9.5, 6],
  [8.4, -11.5, 5],
];

function cypress(x, z, tall) {
  const tree = loft(
    [
      [0, 0, 0.12, 0.12, '#4a3626'],
      [0, 0.5, 0.14, 0.14, '#4a3626'],
      [0, 0.55, 0.6, 0.6, '#1e3a34'],
      [0, tall * 0.4, 0.75, 0.75, '#28483c'],
      [0, tall * 0.75, 0.45, 0.45, '#28483c'],
      [0, tall, 0.03, 0.03, '#345a48'],
    ],
    9,
  );
  return { shape: tree, at: [x, 0, z] };
}

// the low wall above the sea: along the right side of the court, then away behind it
function courtWall() {
  const parts = [];
  const pale = '#8a86a0';
  parts.push({ shape: box(0.5, 0.9, 30), color: pale, at: [SHORE_X, 0.45, -5] });
  parts.push({ shape: box(0.7, 0.14, 30), color: '#a8a4bc', at: [SHORE_X, 0.95, -5] });
  for (let z = -18; z <= 8; z += 3.2) {
    parts.push({ shape: box(0.8, 1.2, 0.8), color: pale, at: [SHORE_X, 0.6, z] });
    const ball = new THREE.SphereGeometry(0.3, 10, 7);
    parts.push({ shape: ball, color: '#a8a4bc', at: [SHORE_X, 1.45, z] });
  }
  return parts;
}

function flowerTubs() {
  const parts = [];
  const tub = new THREE.CylinderGeometry(0.42, 0.3, 0.6, 10);
  const bush = new THREE.IcosahedronGeometry(0.55, 1);
  const bloom = new THREE.SphereGeometry(0.08, 6, 5);
  for (const x of [-10.5, -7.4, 0.4, 3.4]) {
    parts.push({ shape: tub, color: '#8a5a48', at: [x, 0.3, FRONT_Z + 0.9] });
    parts.push({ shape: bush, color: '#2c4a3a', at: [x, 0.95, FRONT_Z + 0.9] });
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4;
      const at = [
        x + Math.cos(angle) * 0.5,
        0.8 + i * 0.09,
        FRONT_Z + 0.9 + Math.abs(Math.sin(angle)) * 0.45,
      ];
      parts.push({ shape: bloom, color: '#c88aa8', at });
    }
  }
  return parts;
}

function layCourt(set) {
  const look = { color: '#7a7490', mortar: '#3c3a54', rows: 4, across: 4, seed: 21 };
  const paving = paintedTexture(512, 512, paintStone(look), { repeat: [6, 6] });
  const court = surfacePlane(39, 36, paving);
  court.rotation.x = -Math.PI / 2;
  court.position.set(SHORE_X - 19.5, 0, -6);
  set.scene.add(court);
}

/* ---------- the sea ----------
   A wide sheet below the court, with bands of darker and lighter water and a path of moonlight on it. */
function moonlitSea(set) {
  const moon = set.sky.sunDirection;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: set.time,
      moonward: { value: new THREE.Vector2(moon.x, moon.z).normalize() },
    },
    vertexShader: `
      varying vec3 place;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        place = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec2 moonward;
      varying vec3 place;
      ${NOISE_SHADER}
      void main() {
        vec2 fromEye = place.xz - cameraPosition.xz;
        float away = length(fromEye);
        // ripples lie across the line of sight and grow with the distance, so the far water does not shimmer
        float size = 1.0 + away * 0.03;
        vec2 ripple = place.xz * vec2(0.35, 1.5) / size;
        float swell = smoothRandom(ripple * 0.5 + vec2(time * 0.12, 0.0));
        float crest = smoothRandom(ripple * 1.7 + vec2(-time * 0.2, time * 0.35));
        vec3 color = mix(vec3(0.012, 0.028, 0.085), vec3(0.04, 0.085, 0.2), step(0.5, swell));
        color = mix(color, vec3(0.1, 0.17, 0.33), smoothstep(40.0, 260.0, away));
        float path = smoothstep(0.965, 0.999, dot(fromEye / away, moonward));
        float glint = step(0.86 - path * 0.42, crest);
        color = mix(color, vec3(0.75, 0.82, 0.95), glint * (0.12 + path * 0.8));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), material);
  sea.rotation.x = -Math.PI / 2;
  return sea;
}

/* ---------- light ---------- */
function lightCourt(set) {
  for (const side of [-1, 1]) {
    set.add(wallTorch(side + 2), PALACE_X + side * 2, 2.1, FRONT_Z + 0.05);
  }
  set.add(brazier(3), -7.8, 0, -3.4);
  set.add(brazier(5), 5.6, 0, -4.2);
  const firelight = { color: '#ff9c4c', strength: 14, reach: 9, flicker: 0.2 };
  set.lamp(PALACE_X, 2.7, FRONT_Z + 1.6, { ...firelight, reach: 10 });
  set.lamp(-7.8, 1.7, -2.8, firelight);
  set.lamp(5.6, 1.7, -3.6, firelight);
  set.add(glow('#ffb45a', 10, 0.12), PALACE_X, 5.5, FRONT_Z + 1);
}

export const SEA_PALACE_SETS = { seaPalace: palaceBySea };
