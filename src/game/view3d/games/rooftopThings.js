/* What stands on the roofs of the chase, in 3D: the jars to jump and the washing lines to slide under, each whole or
   (once the runner has gone through it) broken, and the doves that rise as he comes. Sizes follow the rules in
   rooftops.js: jars 44 pixels high, washing from 62 to 150 pixels above the roof (see rooftopCity.js for pixels). */
import * as THREE from 'three';
import { bake, clothMaterial, paintedMesh } from '../shapes.js';
import { jarShape } from './common.js';
import { ROOF_PIXELS_PER_METRE, courseHeight, courseX } from './rooftopCity.js';

const JAR_HEIGHT = 44 / ROOF_PIXELS_PER_METRE;
const LINE_LOW = 62 / ROOF_PIXELS_PER_METRE;
const LINE_HIGH = 150 / ROOF_PIXELS_PER_METRE;
const POST_HEIGHT = LINE_HIGH + 0.14;
const LINE_REACH = 1.25; // metres to each side of the run that a washing line is strung across
const CLOTHS = ['#c84a3a', '#efe0c8', '#2f6a6a', '#e3b85a', '#7a4a8a', '#f4ecdc'];
const JARS = [
  // [pixels along the run from the middle of the group, size, metres across the run]
  [-16, 1, -0.12],
  [12, 0.85, 0.16],
  [32, 0.7, -0.05],
];

/* One thing on a roof as a model: { model, thing, whole, broken }, whole and broken being shown by turns. thing is { kind, x, w, hit } from the course. */
export function makeRoofThing(thing, roof) {
  const model = new THREE.Group();
  model.position.set(courseX(thing.x), courseHeight(roof.y), 0);
  const made = thing.kind === 'jars' ? makeJars() : makeWashing(thing.w);
  model.add(made.whole, made.broken);
  if (made.always) model.add(made.always);
  made.broken.visible = false;
  return { model, thing, ...made };
}

function makeJars() {
  const whole = [];
  const broken = [];
  for (const [pixels, size, across] of JARS) {
    const x = pixels / ROOF_PIXELS_PER_METRE;
    whole.push({ shape: jarShape(JAR_HEIGHT * size), color: '#b85a3a', at: [x, 0, across] });
    whole.push({
      shape: new THREE.TorusGeometry(JAR_HEIGHT * size * 0.11, 0.015, 4, 10),
      color: '#8a3e26',
      at: [x, JAR_HEIGHT * size * 0.97, across],
      turn: [Math.PI / 2, 0, 0],
    });
    // what is left standing of a broken jar: its foot, and two pieces lying by it
    broken.push({
      shape: new THREE.CylinderGeometry(0.1 * size, 0.08 * size, 0.08, 10, 1, true),
      color: '#b85a3a',
      at: [x, 0.04, across],
    });
    broken.push({
      shape: new THREE.BoxGeometry(0.12, 0.03, 0.08),
      color: '#9a4a2e',
      at: [x + 0.16, 0.015, across + 0.1],
      turn: [0, 0.7, 0],
    });
    broken.push({
      shape: new THREE.BoxGeometry(0.1, 0.03, 0.07),
      color: '#b85a3a',
      at: [x + 0.3, 0.015, across - 0.12],
      turn: [0, -0.4, 0],
    });
  }
  return { whole: paintedMesh(bake(whole)), broken: paintedMesh(bake(broken)) };
}

/* A line strung along the run, over its middle, from a frame at each end (two posts and a bar across, standing clear
   to the sides), with cloths hanging from it between LINE_HIGH and LINE_LOW: a runner who does not slide goes through
   them. Torn down, the cloths lie in a heap. widthPixels is the thing's w in the rules. */
function makeWashing(widthPixels) {
  const half = widthPixels / ROOF_PIXELS_PER_METRE / 2 + 0.33;
  const frame = [];
  for (const x of [-half, half]) {
    for (const across of [-LINE_REACH, LINE_REACH]) {
      frame.push({
        shape: new THREE.CylinderGeometry(0.04, 0.05, POST_HEIGHT, 6),
        color: '#5a3e26',
        at: [x, POST_HEIGHT / 2, across],
      });
    }
    frame.push({
      shape: new THREE.CylinderGeometry(0.03, 0.03, LINE_REACH * 2, 5),
      color: '#5a3e26',
      at: [x, POST_HEIGHT - 0.03, 0],
      turn: [Math.PI / 2, 0, 0],
    });
  }
  frame.push({
    shape: new THREE.CylinderGeometry(0.008, 0.008, half * 2, 4),
    color: '#efe2c4',
    at: [0, LINE_HIGH, 0],
    turn: [0, 0, Math.PI / 2],
  });
  const posts = paintedMesh(bake(frame));
  const cloths = new THREE.Group();
  const count = 4;
  const room = (half * 2 - 0.3) / count;
  for (let k = 0; k < count; k++) {
    const x = -half + 0.15 + room * (k + 0.5);
    cloths.add(makeCloth(x, room - 0.08, CLOTHS[k % CLOTHS.length], k));
  }
  const heap = paintedMesh(
    bake([
      {
        shape: new THREE.BoxGeometry(0.7, 0.06, 0.5),
        color: '#c84a3a',
        at: [0.1, 0.03, 0.1],
        turn: [0, 0.3, 0],
      },
      {
        shape: new THREE.BoxGeometry(0.6, 0.05, 0.4),
        color: '#efe0c8',
        at: [-0.2, 0.07, -0.1],
        turn: [0, -0.5, 0],
      },
      {
        shape: new THREE.BoxGeometry(0.5, 0.05, 0.4),
        color: '#2f6a6a',
        at: [0.3, 0.05, -0.3],
        turn: [0, 1.1, 0],
      },
    ]),
  );
  // the frames stay up when the washing is torn down
  return { whole: cloths, broken: heap, always: posts };
}

// one cloth `width` metres wide hung over the line, swaying in the wind off the sea
function makeCloth(x, width, color, index) {
  const height = LINE_HIGH - LINE_LOW - 0.04;
  const geometry = new THREE.PlaneGeometry(width, height, 1, 3);
  geometry.translate(0, -height / 2, 0);
  const paint = new THREE.Color(color);
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([paint.r, paint.g, paint.b], i);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const cloth = new THREE.Mesh(geometry, clothMaterial);
  cloth.castShadow = true;
  cloth.position.set(x, LINE_HIGH, 0);
  cloth.userData.update = time => {
    cloth.rotation.x = Math.sin(time * 2.3 + index * 1.7) * 0.14 - 0.08;
  };
  return cloth;
}

/* ---------- doves ---------- */
const DOVE_COUNT = 3; // on each roof that has them

// a dove, about 30 cm across the wings, facing +x; its wings are its children 1 and 2
function makeDove() {
  const dove = new THREE.Group();
  const body = paintedMesh(
    bake([
      { shape: new THREE.SphereGeometry(0.07, 8, 6), color: '#e8e4dc', size: [1.6, 0.9, 0.9] },
      { shape: new THREE.SphereGeometry(0.045, 8, 6), color: '#e8e4dc', at: [0.1, 0.05, 0] },
      {
        shape: new THREE.ConeGeometry(0.015, 0.04, 5),
        color: '#d08a4a',
        at: [0.15, 0.05, 0],
        turn: [0, 0, -Math.PI / 2],
      },
      { shape: new THREE.BoxGeometry(0.1, 0.015, 0.07), color: '#cfc8bc', at: [-0.12, 0.01, 0] },
    ]),
  );
  dove.add(body);
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(
      paintWing(new THREE.PlaneGeometry(0.1, 0.16).translate(0, 0, 0).rotateX(Math.PI / 2)),
      clothMaterial,
    );
    wing.geometry.translate(0, 0, side * 0.08);
    wing.userData.side = side;
    dove.add(wing);
  }
  return dove;
}

function paintWing(geometry) {
  const colors = new Float32Array(geometry.attributes.position.count * 3).fill(0.85);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

/* A few doves sitting on the back parapet of a roof. When the runner comes within a few metres they rise and fly off
   over the city. Returns a group; its userData.update(time, dt, runnerX) moves them. */
export function makeDoves(roof, seed) {
  const group = new THREE.Group();
  const top = courseHeight(roof.y);
  const doves = [];
  for (let i = 0; i < DOVE_COUNT; i++) {
    const dove = makeDove();
    const x = courseX(roof.x + roof.w * (0.35 + 0.12 * i)) + (seed % 3) * 0.3;
    dove.position.set(x, top + 0.62, -5.45);
    dove.rotation.y = (i % 2 ? 0.6 : -0.4) + seed;
    group.add(dove);
    doves.push({ dove, flying: 0, startX: x, beat: i * 1.3 + seed });
  }
  group.userData.fly = (time, dt, runnerX) => {
    for (const bird of doves) moveDove(bird, time, dt, runnerX);
  };
  return group;
}

function moveDove(bird, time, dt, runnerX) {
  const { dove } = bird;
  if (!bird.flying && runnerX > bird.startX - 6) bird.flying = 0.001;
  const flap = bird.flying ? Math.sin(time * 26 + bird.beat) * 0.9 : -0.1;
  for (const wing of dove.children.slice(1)) wing.rotation.x = wing.userData.side * flap;
  if (!bird.flying) return;
  bird.flying += dt;
  dove.rotation.y = 0.9 + bird.beat * 0.1;
  dove.position.x += dt * 3.5;
  dove.position.y += dt * (2.2 + bird.flying);
  dove.position.z -= dt * 4;
  dove.visible = bird.flying < 6;
}
