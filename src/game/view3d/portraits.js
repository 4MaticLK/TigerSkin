/* Small pictures of people over the game: the speaker beside his words, and the hero on the gear screen. They use the
   same figures as the scenes, in a little studio of their own with a warm lamp, and are drawn on top of whatever the
   caller has painted behind them. */
import * as THREE from 'three';
import { FighterFigure } from './fighterFigure.js';
import { drawSmallPicture } from './renderer.js';

const STEP = 1 / 60; // the caller draws once a frame
const MOST_KEPT = 12; // figures of speakers kept ready
const BUST_TURN = 0.92; // radians that a speaker turns from his line of facing toward the viewer
const WELCOME_TURN = 0.75; // the hero on the gear screen starts half turned to the viewer
const TURNS_PER_SECOND = 0.07;

/* Where the camera looks (metres above the ground, and ahead of the figure) and how much it sees (metres). The feather
   of a turban and the points of a crown must fit in. */
const BUST = { up: 1.61, ahead: 0.02, high: 0.7, distance: 2.6 };
const TALL_HAT_BUST = { up: 1.67, ahead: 0.01, high: 0.82, distance: 2.8 };
const BEAST_BUST = { up: 0.98, ahead: 0.72, high: 0.95, distance: 3 };
const FULL_LENGTH = { up: 1.06, ahead: 0, high: 2.7, distance: 6 };

let studio = null; // { scene, camera, lamp }, made when first needed
let time = 0;

/* The lights are of the same kinds as those of a stage set (stageSet.js), and there is the same kind of fog, too far
   away to be seen: so the figures' shaders are the very ones already in use, and nobody waits for new ones. */
function openStudio() {
  if (studio) return studio;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#3a2418', 50, 100);
  scene.add(new THREE.HemisphereLight('#ffe9cf', '#7a4a34', 1.5));
  const lamp = new THREE.DirectionalLight('#ffd9a0', 2.6);
  lamp.position.set(2.2, 3.6, 3.2);
  lamp.target.position.set(0, 1.1, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(512, 512);
  lamp.shadow.normalBias = 0.02;
  Object.assign(lamp.shadow.camera, {
    left: -1.4,
    right: 1.4,
    top: 1.4,
    bottom: -1.4,
    near: 0.5,
    far: 9,
  });
  scene.add(lamp, lamp.target);
  studio = { scene, camera: new THREE.PerspectiveCamera(20, 1, 0.5, 20) };
  return studio;
}

function takePicture(figure, view, [x, y, width, height]) {
  const { scene, camera } = openStudio();
  const { root } = figure;
  root.position.set(0, 0, 0); // a figure stands where its fighter is on the stage; here it stands in the studio
  const aheadX = Math.cos(root.rotation.y) * view.ahead;
  const aheadZ = -Math.sin(root.rotation.y) * view.ahead;
  camera.aspect = width / height;
  camera.fov = THREE.MathUtils.radToDeg(Math.atan(view.high / 2 / view.distance) * 2);
  camera.position.set(aheadX, view.up + 0.06, aheadZ + view.distance);
  camera.lookAt(aheadX, view.up, aheadZ);
  camera.updateProjectionMatrix();
  scene.add(root);
  drawSmallPicture(scene, camera, x, y, width, height);
  scene.remove(root);
}

/* ---------- the speaker ---------- */
const speakers = new Map(); // fighter -> FighterFigure, the last one shown at the end

function speakerFigure(fighter) {
  let figure = speakers.get(fighter);
  if (figure && !figure.stillFits(fighter)) {
    figure.dispose();
    figure = null;
  }
  if (!figure) figure = new FighterFigure(fighter, { turnOut: BUST_TURN });
  speakers.delete(fighter);
  speakers.set(fighter, figure);
  if (speakers.size > MOST_KEPT) {
    const [longestAgo, oldFigure] = speakers.entries().next().value;
    oldFigure.dispose();
    speakers.delete(longestAgo);
  }
  return figure;
}

function bustView(look) {
  if (look.beast) return BEAST_BUST;
  return look.plume || look.hat === 'helm' ? TALL_HAT_BUST : BUST;
}

// head and shoulders of a fighter in a rectangle of the game canvas; he speaks while his state is 'talk'
export function drawBust(fighter, x, y, width, height) {
  time += STEP;
  const figure = speakerFigure(fighter);
  figure.update(time, STEP);
  takePicture(figure, bustView(fighter.look), [x, y, width, height]);
}

/* ---------- the hero on the gear screen ---------- */
let fitting = null; // { lookText, figure }: the hero in what he tries on

/* A whole figure, slowly turning, sword in hand. The gear screen makes a new look each frame, so the clothes are compared
   by what is in them. */
export function drawFullLength(fighter, x, y, width, height) {
  time += STEP;
  const lookText = JSON.stringify(fighter.look);
  if (!fitting || fitting.lookText !== lookText) {
    const turnOut = fitting ? fitting.figure.turnOut : WELCOME_TURN;
    if (fitting) fitting.figure.dispose();
    fitting = { lookText, figure: new FighterFigure(fighter, { isArmed: true, turnOut }) };
  }
  const { figure } = fitting;
  figure.turnOut += TURNS_PER_SECOND * STEP * Math.PI * 2;
  figure.update(time, STEP);
  takePicture(figure, FULL_LENGTH, [x, y, width, height]);
}
