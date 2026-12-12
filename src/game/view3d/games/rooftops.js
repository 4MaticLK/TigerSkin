/* The rooftop chase (makeRooftops in chapter5/rooftops.js) in 3D. The rules run the course in pixels, seen from the
   side; this shows it from behind the runner and above, to one side, looking ahead along the run, so the gaps, jars,
   washing and the thief are seen in good time. It has a place of its own (rooftopCity.js), built from the course. */
import * as THREE from 'three';
import { clamp } from '../../engine/core.js';
import { FighterFigure } from '../fighterFigure.js';
import { easeRate } from '../measure.js';
import { drawPicture, forgetScene } from '../renderer.js';
import { StageSet } from '../sets/stageSet.js';
import { DrawClock, pixelOf, standIn } from './common.js';
import {
  courseHeight,
  courseX,
  makeCityBeyond,
  makeCourseHouses,
  makeQuay,
  makeSea,
  makeStreet,
} from './rooftopCity.js';
import { makeDoves, makeRoofThing } from './rooftopThings.js';

/* The camera: this far from the point it looks at, turned this far from the side view toward the back of the runner,
   and this high above it. It looks at a point LOOK_AHEAD metres in front of him. */
const CAMERA_DISTANCE = 9;
const CAMERA_TURN = THREE.MathUtils.degToRad(42);
const CAMERA_LIFT = 4;
const LOOK_AHEAD = 4.2;
const VIEW = 50; // degrees from the top of the picture to the bottom
const MOST_SHARDS = 60;

/* Feet first under the washing, leaning back (joint angles as in fighter.js), his head just below the cloth. The rules
   kneel him instead, which is low enough to pass but looks like a stop. */
const SLIDE_POSE = {
  lean: -1.0,
  fT: 1.5,
  fS: 1.42,
  bT: 1.35,
  bS: -1.2,
  sU: 1.5,
  sF: 1.8,
  sw: 1.8,
  oU: -1.1,
  oF: -0.6,
};

let shown = null; // the view on screen; the one before it is forgotten when a new chase begins

export class RooftopsView {
  // game: the game of makeRooftops; hero and thief: their fighters
  constructor(game, hero, thief) {
    if (shown) shown.forget();
    shown = this;
    this.game = game;
    this.hero = hero;
    this.thief = thief;
    this.clock = new DrawClock();
    this.camera = new THREE.PerspectiveCamera(VIEW, 1280 / 720, 0.1, 2500);
    this.focus = null; // the point the camera follows, eased
    this.set = this.buildPlace(game.course);
    this.heroFigure = this.addFigure(hero);
    this.thiefFigure = this.addFigure(thief);
    this.shards = this.makeShards();
  }

  buildPlace(course) {
    const set = new StageSet();
    set.outdoors('sea', { sunTurn: 2.5 });
    const { roofs } = course;
    const from = courseX(roofs[0].x);
    const to = courseX(course.end);
    set.add(makeSea(from, to));
    set.add(makeStreet(from, to));
    set.add(makeCityBeyond(from, to));
    set.add(makeQuay(courseX(roofs.at(-1).x + roofs.at(-1).w)));
    set.add(makeCourseHouses(roofs));
    this.things = [];
    for (const roof of roofs) {
      for (const thing of roof.things) {
        const made = makeRoofThing(thing, roof);
        this.things.push(made);
        set.add(made.model, made.model.position.x, made.model.position.y, 0);
      }
    }
    this.doves = roofs
      .filter((roof, i) => i % 2 === 1)
      .map((roof, i) => set.add(makeDoves(roof, i)));
    return set;
  }

  addFigure(fighter) {
    const figure = new FighterFigure(standIn(fighter, {}));
    this.set.scene.add(figure.root);
    return figure;
  }

  makeShards() {
    const geometry = new THREE.BoxGeometry(0.07, 0.05, 0.06);
    const material = new THREE.MeshToonMaterial({ color: '#b85a3a' });
    const shards = new THREE.InstancedMesh(geometry, material, MOST_SHARDS);
    shards.frustumCulled = false;
    this.set.scene.add(shards);
    return shards;
  }

  /* ---------- every picture ---------- */
  draw() {
    const dt = this.clock.tick();
    const { game, set } = this;
    const runner = game.runner;
    for (const made of this.things) {
      made.whole.visible = !made.thing.hit;
      made.broken.visible = made.thing.hit;
    }
    this.placeFigure(this.heroFigure, runner.x, runner.y, dt);
    this.heroFigure.root.visible = runner.climbT <= 0 || Math.sin(game.t * 20) > -0.3;
    this.placeFigure(this.thiefFigure, game.thiefX, this.thief.groundY ?? runner.y, dt);
    this.placeShards();
    this.aim(dt);
    for (const doves of this.doves) doves.userData.fly(set.time.value, dt, courseX(runner.x));
    set.middle.set(courseX(runner.x) + 4, this.focus.y, 0);
    set.update(dt, this.camera);
    drawPicture(set.scene, this.camera);
  }

  // a figure at a place of the course: x along it and y its feet on the screen, both in pixels
  placeFigure(figure, pixelX, pixelY, dt) {
    const { fighter } = figure; // a stand-in, so its pose can differ from the rules'
    const own = Object.getPrototypeOf(fighter).pose;
    fighter.pose = fighter.state === 'kneel' ? SLIDE_POSE : own;
    figure.update(this.set.time.value, dt);
    figure.root.position.set(courseX(pixelX), courseHeight(pixelY), 0);
    figure.root.scale.setScalar(1);
  }

  placeShards() {
    const place = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const shards = this.game.shards.slice(0, MOST_SHARDS);
    shards.forEach((shard, i) => {
      turn.setFromEuler(new THREE.Euler(shard.t * 9, shard.t * 7 + i, 0));
      const where = new THREE.Vector3(courseX(shard.x), courseHeight(shard.y), ((i % 5) - 2) * 0.1);
      place.compose(where, turn, new THREE.Vector3(1, 1, 1));
      this.shards.setMatrixAt(i, place);
    });
    this.shards.count = shards.length;
    this.shards.instanceMatrix.needsUpdate = true;
  }

  /* The camera follows the runner along the run at once, but follows the roofs up and down slowly, and not his jumps,
     so the course does not bob. */
  aim(dt) {
    const runner = this.game.runner;
    const x = courseX(runner.x) + LOOK_AHEAD;
    const roofHeight = courseHeight(
      runner.air || runner.climbT > 0 ? (this.lastGround ?? runner.y) : runner.y,
    );
    if (!runner.air && runner.climbT <= 0) this.lastGround = runner.y;
    const wanted = new THREE.Vector3(x, roofHeight, 0);
    if (!this.focus) this.focus = wanted.clone();
    this.focus.x = x;
    this.focus.y += (wanted.y - this.focus.y) * easeRate(2.5, dt);
    const camera = this.camera;
    camera.position.set(
      this.focus.x - Math.sin(CAMERA_TURN) * CAMERA_DISTANCE,
      this.focus.y + CAMERA_LIFT,
      Math.cos(CAMERA_TURN) * CAMERA_DISTANCE,
    );
    camera.lookAt(this.focus.x, this.focus.y, -1);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  // where the thief is on the screen, in pixels across, so the painted words can say when he is out of sight
  thiefScreenX() {
    const thief = this.thiefFigure.root.position.clone();
    thief.y += 0.9;
    const seen = pixelOf(this.camera, thief);
    return seen.behind ? -9999 : clamp(seen.x, -9999, 9999);
  }

  forget() {
    this.heroFigure.dispose();
    this.thiefFigure.dispose();
    forgetScene(this.set.scene);
  }
}
