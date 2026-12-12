/* Shared parts of the mini-games in 3D: a clock for drawing, the way between screen pixels and the scene, a soft glow,
   and small things more than one game uses (a bale of silk, a clay jar). */
import * as THREE from 'three';
import { H, W } from '../../engine/core.js';
import { easeRate } from '../measure.js';
import { bake, paintedMesh } from '../shapes.js';

const LONGEST_STEP = 1 / 20; // seconds: a picture after a long pause moves the place on by no more than this

/* The games move on in update(dt) and are drawn in render(), which is given no time. The 3D view keeps its own clock,
   so grass, water and waving cloth move as fast as the picture is drawn. */
export class DrawClock {
  constructor() {
    this.last = 0;
  }

  // seconds since the last picture, at most LONGEST_STEP
  tick() {
    const now = performance.now() / 1000;
    const dt = this.last ? Math.min(LONGEST_STEP, now - this.last) : 1 / 60;
    this.last = now;
    return Math.max(0, dt);
  }
}

/* The point of the scene that is seen at a screen pixel, `depth` metres in front of the camera (measured along the
   way it looks, not along the ray). The camera's matrices must be up to date. */
export function pointAtPixel(camera, screenX, screenY, depth) {
  const point = new THREE.Vector3((screenX / W) * 2 - 1, 1 - (screenY / H) * 2, 0.5);
  point.unproject(camera);
  const ray = point.sub(camera.position).normalize();
  const forward = camera.getWorldDirection(new THREE.Vector3());
  return camera.position.clone().addScaledVector(ray, depth / ray.dot(forward));
}

// where a point of the scene is on the screen, in pixels; behind is true for a point behind the camera
export function pixelOf(camera, point) {
  const projected = point.clone().project(camera);
  return {
    x: (projected.x * 0.5 + 0.5) * W,
    y: (0.5 - projected.y * 0.5) * H,
    behind: projected.z > 1,
  };
}

/* ---------- a soft glow (a glint of iron, a flash) ---------- */
let glowTexture = null;
function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const paint = canvas.getContext('2d');
  const gradient = paint.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  paint.fillStyle = gradient;
  paint.fillRect(0, 0, size, size);
  glowTexture = new THREE.CanvasTexture(canvas);
  return glowTexture;
}

// a glow that always faces the camera; set its scale for its size in metres and material.opacity for its strength
export function makeGlow(color) {
  const material = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  return new THREE.Sprite(material);
}

/* ---------- small things ---------- */

// a bale of silk wrapped in sacking and roped twice, about 0.55 m long, standing on its base at `at`, turned by `turn`
export function baleParts(at = [0, 0, 0], turn = 0) {
  const box = new THREE.BoxGeometry(0.56, 0.4, 0.42, 2, 2, 2);
  roundBox(box, 0.045);
  const rope = new THREE.TorusGeometry(0.215, 0.018, 4, 14);
  const local = [
    { shape: box, color: '#c8a878', at: [0, 0.2, 0] },
    { shape: rope, color: '#6a4a2a', at: [-0.13, 0.2, 0], turn: [0, Math.PI / 2, 0] },
    { shape: rope, color: '#6a4a2a', at: [0.13, 0.2, 0], turn: [0, Math.PI / 2, 0] },
    { shape: new THREE.CircleGeometry(0.06, 8), color: '#c84a3a', at: [0, 0.2, 0.213] },
  ];
  return local.map(part => placePart(part, at, turn));
}

// a part of a model moved to `at` and turned by `turn` radians around the upright axis
export function placePart(part, at, turn) {
  const [x, y, z] = part.at || [0, 0, 0];
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const partTurn = part.turn || [0, 0, 0];
  return {
    ...part,
    at: [at[0] + x * cos + z * sin, at[1] + y, at[2] - x * sin + z * cos],
    turn: [partTurn[0], partTurn[1] + turn, partTurn[2]],
  };
}

// one bale as a model of its own, its middle at the origin (so it can tumble through the air)
export function makeBale() {
  const model = paintedMesh(bake(baleParts([0, -0.2, 0])));
  return model;
}

// pull the corners of a box in, so it looks soft (a bale, a cushion); `amount` in metres
function roundBox(geometry, amount) {
  const positions = geometry.attributes.position;
  geometry.computeBoundingBox();
  const half = geometry.boundingBox.max;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const corner = (Math.abs(x) / half.x) * (Math.abs(y) / half.y) * (Math.abs(z) / half.z);
    const pull = 1 - (corner * amount) / Math.max(half.x, half.y, half.z);
    positions.setXYZ(i, x * pull, y * pull, z * pull);
  }
  geometry.computeVertexNormals();
}

// a clay jar `height` metres tall standing at the origin: a round belly, a neck and a lip
export function jarShape(height) {
  const profile = [
    [0, 0],
    [0.22, 0.02],
    [0.34, 0.18],
    [0.38, 0.42],
    [0.32, 0.66],
    [0.16, 0.8],
    [0.12, 0.9],
    [0.17, 0.97],
    [0.14, 1],
  ].map(([radius, up]) => new THREE.Vector2(radius * height * 0.62, up * height));
  return new THREE.LatheGeometry(profile, 12);
}

/* A fighter of the rules shown elsewhere or otherwise than the rules have him: it has all his fields, live, except the
   ones in `changes`. The rules never see it. */
export function standIn(fighter, changes) {
  return Object.assign(Object.create(fighter), changes);
}

// a swarm of small tumbling bits (chips of wood, broken clay), at most `most` of them; see `scatter` to place them
export class Bits {
  constructor(size, color, most) {
    const material = new THREE.MeshToonMaterial({ color });
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(...size), material, most);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.most = most;
  }

  // places: a list of { x, y, z, t }, in metres, with t the seconds each bit has been flying
  scatter(places) {
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Euler();
    const shown = places.slice(0, this.most);
    shown.forEach(({ x, y, z, t }, i) => {
      turn.set(t * 9 + i, t * 7 + i * 2, t * 5);
      matrix.makeRotationFromEuler(turn);
      matrix.setPosition(x, y, z);
      this.mesh.setMatrixAt(i, matrix);
    });
    this.mesh.count = shown.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ease a pose (joint angles, as POSES in fighter.js) toward another; rate as in easeRate
export function easePose(pose, wanted, rate, dt) {
  const share = easeRate(rate, dt);
  for (const key in wanted) {
    if (pose[key] === undefined) pose[key] = wanted[key];
    pose[key] += (wanted[key] - pose[key]) * share;
  }
}
