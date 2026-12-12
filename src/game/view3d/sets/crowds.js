/* People who only fill a place: townsfolk at the stalls, the crowd round a tilt yard, soldiers on a wall. Each is a
   simple painted shape drawn many times over, so a hundred of them cost about as much as one actor. They stand behind
   the stage, never on it. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { LIGHT_STEPS, bake } from '../shapes.js';
import { ball, box, post, turned } from './parts.js';

const ROBES = [
  '#b8443a',
  '#2f6f74',
  '#d9a441',
  '#6a4a7a',
  '#4a6a3a',
  '#c8764a',
  '#e6d8b8',
  '#34507a',
];

const WHITE = new THREE.Color('#ffffff');

// the robe is white here; each person tints it
function robeShape() {
  return bake([
    {
      shape: turned(
        [
          [0.3, 0.02],
          [0.24, 0.5],
          [0.17, 0.95],
          [0.23, 1.32],
          [0.12, 1.46],
          [0, 1.47],
        ],
        9,
      ),
    },
    { shape: post(0.07, 0.06, 0.6, 6), at: [0.26, 1.08, 0.04], turn: [0.15, 0, 0.25] },
    { shape: post(0.07, 0.06, 0.6, 6), at: [-0.26, 1.08, 0.04], turn: [0.15, 0, -0.25] },
  ]);
}

// head, turban, belt and hands, in their own colours
function headShape() {
  return bake([
    { shape: ball(0.125, 9), color: '#c8916a', at: [0, 1.6, 0], size: [1, 1.15, 1] },
    { shape: ball(0.16, 9), color: '#f0e6d0', at: [0, 1.72, -0.01], size: [1, 0.6, 1] },
    { shape: box(0.16, 0.07, 0.05), color: '#3a241a', at: [0, 1.53, 0.1] },
    { shape: post(0.19, 0.19, 0.07, 9), color: '#5a3020', at: [0, 0.96, 0] },
    { shape: ball(0.055, 6), color: '#c8916a', at: [0.34, 0.8, 0.09] },
    { shape: ball(0.055, 6), color: '#c8916a', at: [-0.34, 0.8, 0.09] },
  ]);
}

/* people: a list of { x, y, z, turn, color }, turn 0 faces the camera. cheer is how high they hop, in metres (0 for
   people who only stand and shift their weight). */
export function makeCrowd(people, { cheer = 0, seed = 1 } = {}) {
  const random = rng(seed);
  const material = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: LIGHT_STEPS });
  const robes = new THREE.InstancedMesh(robeShape(), material, people.length);
  const heads = new THREE.InstancedMesh(headShape(), material, people.length);
  const figures = people.map(person => ({
    ...person,
    beat: random() * 6,
    size: 0.92 + random() * 0.14,
    color: person.color || ROBES[Math.floor(random() * ROBES.length)],
  }));
  const tint = new THREE.Color();
  figures.forEach((figure, i) => robes.setColorAt(i, tint.set(figure.color)));
  const place = new THREE.Object3D();
  const stand = time => {
    figures.forEach((figure, i) => {
      const hop = Math.max(0, Math.sin(time * 4 + figure.beat)) * cheer;
      place.position.set(figure.x, (figure.y || 0) + hop, figure.z);
      place.rotation.set(0, (figure.turn || 0) + Math.sin(time * 0.6 + figure.beat) * 0.15, 0);
      place.scale.setScalar(figure.size);
      place.updateMatrix();
      robes.setMatrixAt(i, place.matrix);
      heads.setMatrixAt(i, place.matrix);
    });
    robes.instanceMatrix.needsUpdate = true;
    heads.instanceMatrix.needsUpdate = true;
  };
  stand(0);
  const crowd = new THREE.Group();
  crowd.add(robes, heads);
  for (const mesh of [robes, heads]) {
    mesh.castShadow = true;
    mesh.frustumCulled = false;
  }
  crowd.userData.update = stand;
  return crowd;
}

/* ---------- riders ---------- */
const COATS = ['#6a4a30', '#8a6038', '#3a2c24', '#c8b8a0', '#7a3e28'];

// a saddled horse standing side on, its head toward +x; white, so that each coat can tint it
function horseShape() {
  return bake([
    { shape: ball(0.34, 9), at: [0, 1.15, 0], size: [2, 1, 0.95] },
    { shape: post(0.15, 0.27, 0.8, 7), at: [0.78, 1.5, 0], turn: [0, 0, -0.85] },
    { shape: ball(0.15, 7), at: [1.2, 1.66, 0], size: [2, 0.95, 0.8], turn: [0, 0, -0.9] },
    { shape: post(0.05, 0.07, 1, 6), at: [0.5, 0.5, 0.17] },
    { shape: post(0.05, 0.07, 1, 6), at: [0.58, 0.5, -0.17] },
    { shape: post(0.05, 0.07, 1, 6), at: [-0.5, 0.5, 0.17] },
    { shape: post(0.05, 0.07, 1, 6), at: [-0.58, 0.5, -0.17] },
    { shape: post(0.09, 0.03, 0.8, 6), at: [-0.74, 0.95, 0], turn: [0, 0, -0.2] },
  ]);
}

// the man in the saddle: robe, head and turban, a bow on his back
function riderShape() {
  return bake([
    { shape: post(0.17, 0.27, 0.85, 8), color: '#f4ecdc', at: [0, 1.78, 0] },
    { shape: ball(0.125, 8), color: '#c8916a', at: [0, 2.36, 0], size: [1, 1.15, 1] },
    { shape: ball(0.16, 8), color: '#f0e6d0', at: [0, 2.48, 0], size: [1, 0.6, 1] },
    { shape: box(0.6, 0.06, 0.72), color: '#a03a2c', at: [0, 1.45, 0] },
    { shape: post(0.07, 0.07, 0.75, 6), color: '#5a3020', at: [0.05, 1.15, 0.33] },
    { shape: post(0.07, 0.07, 0.75, 6), color: '#5a3020', at: [0.05, 1.15, -0.33] },
    { shape: post(0.02, 0.02, 1.2, 4), color: '#3a241a', at: [-0.2, 1.9, 0.1], turn: [0, 0, 0.5] },
  ]);
}

/* riders: a list of { x, y, z, turn }, turn 0 faces right. They sit still but for a small shift of the horse: a ring of
   hunters far off. */
export function makeRiders(riders, { seed = 1 } = {}) {
  const random = rng(seed);
  const material = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: LIGHT_STEPS });
  const horses = new THREE.InstancedMesh(horseShape(), material, riders.length);
  const men = new THREE.InstancedMesh(riderShape(), material, riders.length);
  const tint = new THREE.Color();
  riders.forEach((rider, i) => {
    horses.setColorAt(i, tint.set(COATS[Math.floor(random() * COATS.length)]));
    men.setColorAt(i, tint.set(ROBES[Math.floor(random() * ROBES.length)]).lerp(WHITE, 0.35));
  });
  const beats = riders.map(() => random() * 6);
  const place = new THREE.Object3D();
  const stand = time => {
    riders.forEach((rider, i) => {
      const shift = Math.sin(time * 0.7 + beats[i]);
      place.position.set(rider.x + shift * 0.06, rider.y || 0, rider.z);
      place.rotation.set(0, (rider.turn || 0) + shift * 0.08, 0);
      place.updateMatrix();
      horses.setMatrixAt(i, place.matrix);
      men.setMatrixAt(i, place.matrix);
    });
    horses.instanceMatrix.needsUpdate = true;
    men.instanceMatrix.needsUpdate = true;
  };
  stand(0);
  const troop = new THREE.Group();
  troop.add(horses, men);
  for (const mesh of [horses, men]) {
    mesh.castShadow = true;
    mesh.frustumCulled = false;
  }
  troop.userData.update = stand;
  return troop;
}
