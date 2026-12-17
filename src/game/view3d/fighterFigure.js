/* The 3D figure of a fighter (makeFighter in fighter.js): the one moving figure behind duels, scenes, mini-games and
   portraits. The engine goes on deciding where the fighter stands and which pose he is in; this only shows it. */
import * as THREE from 'three';
import { clamp, lerp } from '../engine/core.js';
import { BEAST_ALIAS, BEAST_POSE, POSES, poseFor } from '../engine/fighter.js';
import { BeastFigure } from './beastFigure.js';
import { angleBetween, easeRate, pixelsFromStage, stageX } from './measure.js';
import { Person } from './people.js';
import {
  DEPTH_KEYS,
  HAND_PLACES,
  POSE_DEPTH,
  idleHands,
  moodFor,
  talkingHands,
} from './poses3d.js';

const NO_HANDS = {};
const POSE_NAMES = new Map(); // an entry of POSES -> its name, filled in when first needed
// how quickly a pose is taken, the same as animate() in fighter.js
const POSE_RATES = {
  strike: 42,
  windup: 14,
  block: 30,
  dodge: 30,
  kneel: 5,
  down: 5,
  talk: 5,
  stand: 5,
};
const TURN_RATES = { scene: 9, duel: 20 }; // how quickly he turns the way he faces; in a duel the engine turns him
const PROWL_TURN = 1.15; // radians: the most a great cat turns its side to its foe as it circles
const LOOKS_DOWN = ['kneel', 'down', 'grief', 'broken']; // states in which he looks at nobody

function poseName(fighter) {
  if (!POSE_NAMES.size) {
    for (const [name, pose] of Object.entries(POSES)) POSE_NAMES.set(pose, name);
  }
  return POSE_NAMES.get(poseFor(fighter)) || 'stand';
}

export class FighterFigure {
  /* isArmed   blade drawn and in the hand (duels); otherwise it hangs at the side (scenes)
     turnOut   how far the figure turns from its line of facing toward the camera, in radians */
  constructor(fighter, { isArmed = false, turnOut = 0 } = {}) {
    this.fighter = fighter;
    this.look = fighter.look;
    this.turnOut = turnOut;
    this.isArmed = isArmed;
    this.isBeast = !!this.look.beast;
    this.model = this.isBeast
      ? new BeastFigure(this.look)
      : new Person(this.look, { armed: isArmed });
    this.root = new THREE.Group();
    this.root.userData.figure = this; // so that the figures of a scene can find and look at each other
    this.root.add(this.model.root);
    this.heading = this.wantedHeading();
    this.depth = { ...POSE_DEPTH[poseName(fighter)] };
    this.beastPose = null;
    this.lastPlace = { x: stageX(fighter.x), z: fighter.depth || 0 }; // metres
    this.speed = 0; // metres per second along the way it faces
    this.aside = 0; // and to its right
    this.tip = new THREE.Vector3(); // the tip of the blade, in the scene, in metres
    this.hand = new THREE.Vector3(); // the hand that holds it
  }

  // a figure is built again when the fighter changes clothes
  stillFits(fighter) {
    return this.look === fighter.look;
  }

  // in a duel the fighter has a heading; in a scene he faces left or right
  wantedHeading() {
    const { heading, facing } = this.fighter;
    if (heading === null) return facing > 0 ? this.turnOut : Math.PI - this.turnOut;
    return this.isBeast ? heading + this.prowlTurn() : heading;
  }

  // a great cat does not step sideways: it turns the way it circles, its eyes on its foe
  prowlTurn() {
    const { state, walking, vx, vz, heading } = this.fighter;
    if (state !== 'idle' || !walking) return 0;
    const turn = angleBetween(heading, Math.atan2(vz, vx));
    const isGivingWay = Math.abs(turn) > 2.2;
    return isGivingWay ? 0 : clamp(turn, -PROWL_TURN, PROWL_TURN);
  }

  update(time, dt) {
    const { fighter, root } = this;
    root.position.set(stageX(fighter.x), 0, fighter.depth || 0);
    this.measureSteps(dt);
    root.scale.setScalar(fighter.scale);
    this.model.fade(fighter.alpha);
    this.model.flash(clamp(fighter.flash * 3, 0, 0.6));
    const turnRate = fighter.heading === null ? TURN_RATES.scene : TURN_RATES.duel;
    this.heading += angleBetween(this.heading, this.wantedHeading()) * easeRate(turnRate, dt);
    root.rotation.y = -this.heading;
    if (this.isBeast) this.poseBeast(time, dt);
    else this.posePerson(time, dt);
    this.reportPlaces();
  }

  // only steps count: a lunge or a leap carries the feet through the air
  measureSteps(dt) {
    const { fighter, root, lastPlace } = this;
    const movedX = (root.position.x - lastPlace.x) / (fighter.scale || 1);
    const movedZ = (root.position.z - lastPlace.z) / (fighter.scale || 1);
    this.lastPlace = { x: root.position.x, z: root.position.z };
    const isStepping = fighter.walking && dt > 0 && Math.hypot(movedX, movedZ) < 0.3;
    const perSecond = isStepping ? 1 / dt : 0;
    // in a scene he is turned out toward the camera, but he walks along the line and is shown walking straight on
    const heading = fighter.heading === null ? this.headingOnLine() : this.heading;
    const ahead = movedX * Math.cos(heading) + movedZ * Math.sin(heading);
    const aside = movedZ * Math.cos(heading) - movedX * Math.sin(heading);
    const share = easeRate(12, dt);
    this.speed = lerp(this.speed, ahead * perSecond, share);
    this.aside = lerp(this.aside, aside * perSecond, share);
  }

  headingOnLine() {
    return this.fighter.facing > 0 ? 0 : Math.PI;
  }

  // how many strides it has made, for whoever wants to know when a foot comes down
  stridesDone() {
    return this.isBeast ? this.model.step : this.model.phase;
  }

  posePerson(time, dt) {
    const { fighter, depth } = this;
    const wanted = POSE_DEPTH[poseName(fighter)];
    const share = easeRate(POSE_RATES[fighter.state] || 14, dt);
    for (const key of DEPTH_KEYS) depth[key] = lerp(depth[key], wanted[key], share);
    const pose = { ...fighter.pose };
    const isDown = fighter.state === 'kneel' || fighter.state === 'down';
    if (!isDown) pose.lean += Math.sin(fighter.clock * 2.1) * 0.012;
    this.lookAtOthers(dt);
    this.model.takePose(pose, time, {
      depth: this.withIdleLife(depth),
      hands: this.wantedHands(),
      speed: this.speed,
      aside: this.aside,
      mood: moodFor(fighter),
      isTalking: fighter.state === 'talk',
    });
  }

  isAtEase() {
    const { state } = this.fighter;
    return !this.isArmed && (state === 'stand' || state === 'talk');
  }

  // in a scene the weight goes slowly from one leg to the other, so a group never stands like dolls
  withIdleLife(depth) {
    if (!this.isAtEase()) return depth;
    const { state, clock } = this.fighter;
    const { seed } = this.model;
    const shift = Math.sin(clock * 0.4 + seed);
    const isTalking = state === 'talk';
    return {
      ...depth,
      hipTurn: depth.hipTurn + shift * 0.06,
      chestTurn: depth.chestTurn + Math.sin(clock * (isTalking ? 0.9 : 0.27) + seed) * 0.1,
      chestRoll: depth.chestRoll + shift * 0.035,
      headNod: depth.headNod + (isTalking ? Math.sin(clock * 2.3 + seed) * 0.05 : 0),
    };
  }

  wantedHands() {
    const { state, clock } = this.fighter;
    if (HAND_PLACES[state]) return HAND_PLACES[state];
    if (!this.isAtEase() || Math.abs(this.speed) > 0.25) return NO_HANDS;
    const { seed } = this.model;
    const resting = idleHands(this.look, seed);
    return state === 'talk' ? talkingHands(clock, seed, resting) : resting;
  }

  /* Turn the head to whoever is speaking, or else to whoever stands nearest in front, and up or down to their eyes. */
  lookAtOthers(dt) {
    const { gaze } = this.model;
    const other = LOOKS_DOWN.includes(this.fighter.state) ? null : this.findPartner();
    let turn = 0;
    let nod = 0;
    if (other) {
      const dx = other.root.position.x - this.root.position.x;
      const dz = other.root.position.z - this.root.position.z;
      turn = angleBetween(Math.atan2(dz, dx), this.heading);
      nod = Math.atan2(this.eyeHeight() - other.eyeHeight(), Math.hypot(dx, dz));
    }
    const share = easeRate(4, dt);
    gaze.turn = lerp(gaze.turn, clamp(turn, -1.1, 1.1), share);
    gaze.nod = lerp(gaze.nod, clamp(nod, -0.4, 0.5), share);
  }

  findPartner() {
    if (!this.root.parent) return null;
    let best = null;
    let bestScore = Infinity;
    for (const { userData } of this.root.parent.children) {
      const other = userData.figure;
      if (!other || other === this || other.fighter.alpha < 0.5) continue;
      const apart = (other.fighter.x - this.fighter.x) * this.fighter.facing;
      const isBehind = apart < 0 ? 600 : 0;
      const isSpeaking = other.fighter.state === 'talk' ? -500 : 0;
      const score = Math.abs(apart) + isBehind + isSpeaking;
      if (score >= bestScore) continue;
      best = other;
      bestScore = score;
    }
    return best;
  }

  eyeHeight() {
    if (this.isBeast) return 0.9;
    return (1.66 + this.model.hips.position.y) * this.fighter.scale;
  }

  poseBeast(time, dt) {
    const { fighter } = this;
    const state = BEAST_ALIAS[fighter.state] || fighter.state;
    const line = fighter.atk ? fighter.atk.line : fighter.line;
    const wanted = { ...(BEAST_POSE[state] || BEAST_POSE.idle) };
    wanted.head = fighter.guard === 'low' ? 0 : 1; // the line it guards shows in how it holds its head
    wanted.high = line === 'low' ? 0 : 1; // where the claws go
    wanted.wind = state === 'windup' ? 1 : 0; // the paw drawn back for the blow
    wanted.roar = state === 'windup' || state === 'strike' ? 1 : 0;
    // the head stays on the foe while the body is turned aside
    wanted.look = fighter.heading === null ? 0 : angleBetween(fighter.heading, this.heading);
    if (!this.beastPose) this.beastPose = { ...wanted };
    const speeds = { strike: 30, windup: 9, kneel: 4 };
    const share = easeRate(speeds[state] || 12, dt);
    for (const key in wanted) {
      this.beastPose[key] = lerp(this.beastPose[key], wanted[key], share);
    }
    this.model.takePose(this.beastPose, time, dt, this.speed);
  }

  /* The engine places sparks, trails and glints by where the blade and the head are on its flat stage, so tell it, in
     stage pixels, as drawFighter does. */
  reportPlaces() {
    const { fighter, model, root } = this;
    root.updateMatrixWorld(true);
    if (this.isBeast) {
      model.claw.getWorldPosition(this.tip);
      model.shoulder.getWorldPosition(this.hand);
    } else {
      const palm = model.arms[1].palm;
      palm.getWorldPosition(this.hand);
      (model.bladeTip || palm).getWorldPosition(this.tip);
    }
    fighter.tipW = pixelsFromStage(this.tip.x, this.tip.y);
    fighter.handW = pixelsFromStage(this.hand.x, this.hand.y);
    const headHeight = this.isBeast ? 1.1 : 1.64 + clamp(model.hips.position.y, -0.8, 0);
    fighter.headY = pixelsFromStage(0, headHeight * fighter.scale).y;
    this.keepTrail();
  }

  keepTrail() {
    const { fighter } = this;
    if (fighter.state !== 'strike') {
      if (fighter.trail.length) fighter.trail.splice(0, 2);
      return;
    }
    const { tipW, handW } = fighter;
    fighter.trail.push({ x: tipW.x, y: tipW.y, hx: handW.x, hy: handW.y });
    if (fighter.trail.length > 8) fighter.trail.shift();
  }

  dispose() {
    this.model.dispose();
  }
}
