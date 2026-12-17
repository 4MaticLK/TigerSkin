/* Dev tool: a person's walk, filmed like an old motion study: one stride cut into frames, side by side, to judge how the
   legs, arms and cloth move (view3d/people.js and paces.js). Marks on the ground move with the walker, so a foot that
   slides is easy to see. In the console of the dev server's page:
     const film = await import('/tools/walkfilm.js')
     film.show({ look: 'avtandil', rows: [{ speed: 1.4 }, { speed: 4.5 }] })        one row of frames for each speed
     film.show({ look: 'tinatin', rows: [{ speed: 1.2, from: 'front' }] })          from 'side' (default), 'front', 'back'
     film.show({ look: 'avtandil', rows: [{ speed: 4.5, bones: true }] })           only the skeleton
     film.show({ look: 'avtandil', rows: [{ speed: 4.5 }], frames: 5 })             fewer and larger frames (default 10)
     film.show({ look: 'avtandil', rows: [{ speed: -2.3, pose: 'guardHigh' }] })    steps in a fighter's pose
     film.show({ look: 'avtandil', rows: [{ speed: 0, aside: 1.9, pose: 'guardHigh', from: 'front' }] })    or sideways
     film.measure('avtandil', 4.5)      numbers: how far the feet slide, how much hips and head go up and down
     film.close() */
import * as THREE from 'three';
import { LOOK, POSES } from '/src/game/engine/fighter.js';
import { Person } from '/src/game/view3d/people.js';
import { paceAt } from '/src/game/view3d/paces.js';
import { POSE_DEPTH } from '/src/game/view3d/poses3d.js';

const FRAME_TIME = 1 / 60;
const WIDTH = 1500; // of the whole film, in pixels
const FRAME_SHAPE = 1.57; // height of a frame for each pixel of its width
const VIEW_HEIGHT = 2.15; // metres of the world in a row
const MARK_GAP = 0.5; // metres between the marks on the ground

let canvas = null;
let renderer = null;

function makeScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b9c0a4');
  scene.add(new THREE.HemisphereLight('#fff4e0', '#8a7a5a', 2));
  const sun = new THREE.DirectionalLight('#fff0d0', 2.2);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.02, 3),
    new THREE.MeshBasicMaterial({ color: '#8f8a66' }),
  );
  ground.position.y = -0.011;
  scene.add(ground);
  const marks = new THREE.Group();
  for (let i = -8; i <= 8; i++) {
    const mark = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.004, 3),
      new THREE.MeshBasicMaterial({ color: '#4a4632' }),
    );
    mark.position.x = i * MARK_GAP;
    marks.add(mark);
  }
  scene.add(marks);
  return { scene, marks };
}

function placeCamera(from) {
  const half = VIEW_HEIGHT / 2;
  const wide = half / FRAME_SHAPE;
  const camera = new THREE.OrthographicCamera(-wide, wide, half, -half, 0.1, 20);
  const places = { side: [0, 1, 6], front: [6, 1, 0], back: [-6, 1, 0], corner: [-4, 2.2, 3] };
  camera.position.set(...places[from]);
  camera.lookAt(0, half - 0.12, 0);
  return camera;
}

// a walker who has gone on at this speed long enough to have found his step
function makeWalker(lookName, speed, bearing = {}) {
  const person = new Person(LOOK[lookName], { armed: !!bearing.pose && bearing.pose !== 'stand' });
  const walker = { person, bearing, time: 10, gone: 0 };
  for (let i = 0; i < 180; i++) stepOn(walker, speed);
  return walker;
}

function stepOn(walker, speed) {
  walker.time += FRAME_TIME;
  walker.gone += speed * FRAME_TIME;
  const { person, time, bearing } = walker;
  if (bearing.pose) {
    const { pose, aside } = bearing;
    person.takePose(POSES[pose], time, { depth: POSE_DEPTH[pose], speed, aside });
  } else {
    person.walk(speed, time, FRAME_TIME, bearing);
  }
}

export function show({
  look = 'avtandil',
  rows = [{ speed: 1.4 }, { speed: 4.5 }],
  frames = 10,
} = {}) {
  close();
  canvas = document.createElement('canvas');
  const frameWidth = WIDTH / frames;
  const frameHeight = Math.round(frameWidth * FRAME_SHAPE);
  canvas.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:100vw';
  document.body.append(canvas);
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(1.5);
  renderer.setSize(WIDTH, frameHeight * rows.length, false);
  renderer.setScissorTest(true);
  rows.forEach((row, i) => {
    const bottom = (rows.length - i - 1) * frameHeight;
    filmRow({ look, ...row }, { frames, frameWidth, frameHeight, bottom });
  });
}

/* speed, crouch (0 to 1) and veer (radians per second) are those of Person.walk; pose is one of POSES, and aside his
   speed to the right while he keeps it */
function filmRow(row, { frames, frameWidth, frameHeight, bottom }) {
  const { look, speed, from = 'side', bones = false, crouch = 0, veer = 0, pose, aside = 0 } = row;
  const { scene, marks } = makeScene();
  const walker = makeWalker(look, speed, { crouch, veer, pose, aside });
  const { person } = walker;
  scene.add(person.root);
  if (bones) {
    scene.add(new THREE.SkeletonHelper(person.root));
    person.meshes.paint.visible = false;
    person.meshes.ink.visible = false;
  }
  const camera = placeCamera(from);
  const pace = Math.hypot(speed, aside);
  const seconds = pace ? paceAt(pace).stride / pace : 2;
  const steps = Math.max(1, Math.round(seconds / frames / FRAME_TIME));
  // begin as the left foot lands
  for (let i = 0; i < 200 && speed > 0 && person.phase % 1 > 0.04; i++) stepOn(walker, speed);
  for (let i = 0; i < frames; i++) {
    marks.position.x = -(walker.gone % MARK_GAP);
    renderer.setViewport(i * frameWidth, bottom, frameWidth, frameHeight);
    renderer.setScissor(i * frameWidth, bottom, frameWidth - 1, frameHeight - 1);
    renderer.render(scene, camera);
    for (let k = 0; k < steps; k++) stepOn(walker, speed);
  }
}

/* Follow the feet, hips and head through two strides. slide: the farthest a foot slips while it is down, in metres;
   bob: how much hips and head rise and fall; knees: the least and most they bend, in degrees. */
export function measure(lookName = 'avtandil', speed = 4.5) {
  const walker = makeWalker(lookName, speed);
  const { person } = walker;
  const place = new THREE.Vector3();
  const heights = { hips: [], head: [] };
  const knees = [];
  const downAt = [null, null]; // where on the ground each foot came down
  let slide = 0;
  const frames = Math.round((2 * paceAt(speed).stride) / speed / FRAME_TIME);
  for (let i = 0; i < frames; i++) {
    stepOn(walker, speed);
    person.root.updateMatrixWorld(true);
    heights.hips.push(person.hips.position.y);
    heights.head.push(person.head.getWorldPosition(place).y);
    person.legs.forEach(({ foot, knee }, leg) => {
      knees.push((-knee.rotation.z * 180) / Math.PI);
      // the ball of the foot is the part that stays down longest
      foot.localToWorld(place.set(0.1, -0.06, 0));
      if (place.y > 0.02) {
        downAt[leg] = null;
        return;
      }
      const onGround = place.x + walker.gone;
      if (downAt[leg] === null) downAt[leg] = onGround;
      slide = Math.max(slide, Math.abs(onGround - downAt[leg]));
    });
  }
  const range = list => +(Math.max(...list) - Math.min(...list)).toFixed(3);
  return {
    stepsPerMinute: Math.round((120 * speed) / paceAt(speed).stride),
    slide: +slide.toFixed(3),
    bob: { hips: range(heights.hips), head: range(heights.head) },
    knees: [Math.round(Math.min(...knees)), Math.round(Math.max(...knees))],
  };
}

export function close() {
  if (renderer) renderer.dispose();
  if (canvas) canvas.remove();
  renderer = null;
  canvas = null;
}
