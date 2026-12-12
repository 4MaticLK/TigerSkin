/* A person in the 3D view: a figure dressed by dress.js on the bones of personBones.js, and the ways it moves
   (walking, riding, grieving, taking a fighter's pose). Everyone faces along +x and stands at the origin, about 1.75 m
   tall. */
import * as THREE from 'three';
import { clamp, lerp } from '../engine/core.js';
import { personShapes } from './dress.js';
import { hangCape } from './drapes.js';
import { FaceMotion, MOODS } from './faceMotion.js';
import { disposeMaterials, makeFigureMaterials } from './figureMaterials.js';
import {
  FOREARM,
  HAND,
  HIP,
  HIP_GAP,
  PERSON_BONES,
  SHIN,
  SIDES,
  THIGH,
  UPPER_ARM,
  sideName,
} from './personBones.js';
import { flatDepth, idleHands } from './poses3d.js';
import { reachTo } from './reach.js';
import { makeBones, ramp, skinnedMeshes } from './rig.js';
import { joint } from './shapes.js';
import { ANKLE, standOn, stepAt, strideAt } from './steps.js';

const TOP_SPEED = 15; // metres per second: a horse at full gallop
const ARM = [UPPER_ARM, FOREARM + HAND];
const ARM_NAMES = ['left', 'right']; // in the order of SIDES
const KNEEL_HEIGHT = THIGH + 0.058; // of the hip joints, with one knee on the ground
const NO_HANDS = {};
const GRIEVING_HANDS = {
  right: { at: [0.185, 0.52, 0.055], roll: -1.3, nod: 0 },
  left: { at: [0.185, 0.525, -0.055], roll: 1.3, nod: 0 },
};

// used again and again while figures move, so that nothing has to be made anew every frame
const wantedPlace = new THREE.Vector3();
const handTarget = new THREE.Vector3();
const elbowSide = new THREE.Vector3();

// a number that stays with a costume, so that the same person always stands the same way
function seedOf(look) {
  const letters = `${look.cloth}${look.trim}${look.hair}`;
  let seed = 7;
  for (const letter of letters) seed = (seed * 31 + letter.charCodeAt(0)) % 9973;
  return seed;
}

export class Person {
  /* look    an entry of LOOK
     riding  true for someone in the saddle
     sitting true for someone sitting on a stone
     bow     true to carry a bow and quiver
     armed   true to hold the blade in the right hand, drawn */
  constructor(look, { riding = false, sitting = false, bow = false, armed = false } = {}) {
    this.look = look;
    this.riding = riding;
    this.isSwordDrawn = armed && !look.noSword;
    this.seed = seedOf(look);
    this.root = new THREE.Group();
    const { bones, list, top } = makeBones(PERSON_BONES);
    this.bones = bones;
    this.root.add(...top);
    const shapes = personShapes(look, { riding, sitting, bow, armed });
    this.materials = makeFigureMaterials();
    this.meshes = skinnedMeshes(this.root, shapes, list, this.materials);
    this.nameJoints(shapes.bladeLength);
    this.face = new FaceMotion(bones);
    this.phase = Math.random(); // how far through a stride, counted in strides
    this.lastTime = null;
    this.gaze = { turn: 0, nod: 0 }; // where the head would look, from straight ahead: right is negative
    this.holds = SIDES.map(() => ({ share: 0, at: new THREE.Vector3(), roll: 0, nod: 0 }));
    this.trailing = 0; // how far the skirt swings behind the movement, in radians
  }

  // the joints others use: things may be hung on them
  nameJoints(bladeLength) {
    const { bones } = this;
    this.hips = bones.hips;
    this.chest = bones.chest;
    this.head = bones.head;
    this.arms = SIDES.map(side => ({
      shoulder: bones['shoulder' + sideName(side)],
      elbow: bones['elbow' + sideName(side)],
      palm: bones['palm' + sideName(side)],
      side,
    }));
    this.legs = SIDES.map(side => ({
      hip: bones['hip' + sideName(side)],
      knee: bones['knee' + sideName(side)],
      foot: bones['foot' + sideName(side)],
      side,
    }));
    this.cape = this.look.cape || this.look.longHair || this.look.hat === 'veil';
    if (!this.isSwordDrawn) return;
    this.bladeTip = joint(0, -bladeLength);
    bones.bladeR.add(this.bladeTip);
  }

  // seconds since this figure last moved
  passed(time) {
    const dt = this.lastTime === null ? 1 : clamp(time - this.lastTime, 0, 0.1);
    this.lastTime = time;
    return dt;
  }

  /* ---------- arms ---------- */
  /* An arm swung in the plane the person faces, as angles from straight down; chestLean and chestTurn are taken back
     out, so the arm goes where the angles say however the body is bent. yaw turns that plane, out lifts the arm
     sideways. */
  swingArm(i, { upper, fore, yaw = 0, out = 0.1 }, chestLean = 0, chestTurn = 0) {
    const { shoulder, elbow, palm, side } = this.arms[i];
    shoulder.rotation.set(side * -out, yaw - chestTurn, upper + chestLean, 'YXZ');
    elbow.rotation.set(0, 0, fore - upper);
    palm.rotation.set(0, 0, 0);
  }

  /* Hands that go to a place (HAND_PLACES in poses3d.js): each one eases there from wherever its arm hangs, and back
     when it is no longer wanted. */
  placeHands(hands, dt, rate = 6) {
    const share = 1 - Math.exp(-dt * rate);
    this.arms.forEach((arm, i) => {
      const hold = this.holds[i];
      const wanted = hands[ARM_NAMES[i]];
      if (wanted) {
        const follow = hold.share < 0.03 ? 1 : share;
        hold.at.lerp(wantedPlace.set(...wanted.at), follow);
        hold.roll = lerp(hold.roll, wanted.roll, follow);
        hold.nod = lerp(hold.nod, wanted.nod, follow);
      }
      hold.share = lerp(hold.share, wanted ? 1 : 0, share);
      if (hold.share > 0.01) this.reachHand(arm, hold);
    });
  }

  reachHand({ shoulder, elbow, palm, side }, { at, roll, nod, share }) {
    handTarget.copy(at).sub(shoulder.position);
    elbowSide.set(-0.45, -0.75, side * 0.75);
    reachTo({
      upper: shoulder,
      lower: elbow,
      lengths: ARM,
      target: handTarget,
      toward: elbowSide,
      bend: 1,
      share,
    });
    palm.rotation.set(0, roll * share, nod * share);
  }

  // the left hand closes on the hilt below the right one
  gripWithBoth(share) {
    if (share < 0.02) return;
    const [left, right] = this.arms;
    const { bladeR } = this.bones;
    handTarget.set(0, 0.085, 0);
    for (const part of [bladeR, right.palm, right.elbow, right.shoulder]) {
      part.updateMatrix();
      handTarget.applyMatrix4(part.matrix);
    }
    this.reachHand(left, { at: wantedPlace.copy(handTarget), roll: 0.4, nod: 0, share });
  }

  /* The sword turned in the hand to its own angle; the wrist gives part of the way. A blade that hangs down is held a
     little higher when its point would go into the ground. */
  turnBlade(angle, foreAngle) {
    if (!this.isSwordDrawn) return;
    const [, { shoulder, elbow, palm }] = this.arms;
    handTarget.set(0, 0, 0);
    for (const part of [palm, elbow, shoulder, this.chest, this.hips]) {
      part.updateMatrix();
      handTarget.applyMatrix4(part.matrix);
    }
    const steepest = Math.acos(clamp((handTarget.y - 0.04) / -this.bladeTip.position.y, 0, 1));
    const held = Math.abs(angle) < steepest ? Math.sign(angle || 1) * steepest : angle;
    const bend = held - foreAngle;
    const wrist = clamp(bend - 0.75, -0.65, 0.5);
    this.arms[1].palm.rotation.set(0, 0, wrist);
    this.bones.bladeR.rotation.z = bend - wrist;
  }

  /* ---------- cloth ---------- */
  // wind is 0 for hanging cloth, 1 for cloth flying straight back
  waveCape(wind, time, { lean = 0, behind = 0 } = {}) {
    if (!this.cape) return;
    const clear = this.riding ? 0.3 : 0.1; // the skirt, or the horse's back, under the cape
    hangCape(this.bones, { wind, time, lean, behind, clear });
  }

  // the skirt trails behind a moving body and swings from side to side with the steps
  swingSkirt(speed, dt) {
    const behind = clamp(speed * 0.05, -0.18, 0.18);
    this.trailing = lerp(this.trailing, behind, 1 - Math.exp(-dt * 5));
    const across = Math.sin(this.phase * Math.PI * 2) * 0.04 * clamp(Math.abs(speed), 0, 1);
    this.bones.skirt.rotation.set(across, 0, -this.trailing);
  }

  /* ---------- steps ---------- */
  // a gown allows only short steps
  stepSpeed(speed) {
    return Math.abs(speed) * (this.look.dress ? 0.8 : 1);
  }

  advance(speed, dt) {
    this.phase += (speed / strideAt(this.stepSpeed(speed))) * dt;
  }

  // the feet of a stance, with the steps of a walk laid over them by `moving` (0 to 1)
  stepFeet(stance, speed, moving) {
    return stance.map((foot, i) => {
      const step = stepAt(this.phase, i, this.stepSpeed(speed));
      return {
        ...foot,
        x: lerp(foot.x, step.forward, moving),
        y: foot.y + step.up * moving,
        pitch: lerp(foot.pitch, step.pitch, moving),
        toeOut: lerp(foot.toeOut, 0.08, moving),
      };
    });
  }

  turnHead(lean, bodyTurn, nod = 0) {
    const turn = clamp(this.gaze.turn - bodyTurn, -1.1, 1.1);
    this.head.rotation.set(0, turn, lean * 0.75 - nod - this.gaze.nod, 'YXZ');
  }

  /* ---------- ways of moving ---------- */
  // on foot: speed in metres per second, 0 to stand
  walk(speed, time, dt) {
    const haste = ramp(1.6, 4.5, speed); // 0 a walk, 1 a run
    const moving = clamp(speed / 0.5, 0, 1);
    this.passed(time);
    this.advance(speed, dt);
    const shift = Math.sin(time * 0.31 + this.seed) * (1 - moving); // the weight goes from leg to leg
    const breath = Math.sin(time * 1.5 + this.seed) * 0.012;
    const swing = Math.cos(this.phase * Math.PI * 2); // 1 when the left foot lands
    const turn = swing * 0.1 * moving;
    const stance = this.legs.map(({ side }) => ({
      x: side * 0.045,
      y: ANKLE,
      z: side * (HIP_GAP + 0.025) - shift * 0.012,
      pitch: 0,
      toeOut: 0.24,
    }));
    const bounce = haste * moving * 0.05 * Math.abs(Math.sin(this.phase * Math.PI * 2));
    standOn(this.hips, this.legs, this.stepFeet(stance, speed, moving), {
      height: HIP - 0.012 * moving - haste * 0.07 + bounce,
      turn,
      hipHeight: HIP,
    });
    const lean = 0.02 + haste * 0.2 * moving + breath;
    this.chest.rotation.set(shift * 0.03, -turn * 1.9, -lean, 'YXZ');
    this.swingBothArms(swing, haste, moving, { lean, turn });
    this.placeHands(moving < 0.3 ? idleHands(this.look, this.seed) : NO_HANDS, dt, 5);
    this.turnHead(lean, -turn * 0.9);
    this.swingSkirt(speed, dt);
    const behind = lerp(0.1, 0.5, haste) * moving;
    this.waveCape(haste * 0.5 + moving * 0.08, time, { lean, behind });
    this.face.update(time, dt);
  }

  // each arm goes with the other foot
  swingBothArms(swing, haste, moving, { lean, turn }) {
    this.arms.forEach(({ side }, i) => {
      const upper = 0.03 + swing * side * lerp(0.4, 0.75, haste) * moving;
      const bend = lerp(0.2, 1.25, haste * moving) + Math.max(0, upper) * 0.3;
      this.swingArm(i, { upper, fore: upper + bend }, lean * 0.6, -turn);
    });
  }

  /* In the saddle, with the person's own origin at the seat. cycle is how far the horse is through its stride, in
     radians; steer is -1 (left) to 1 (right). */
  ride(speed, time, cycle, steer = 0) {
    const dt = this.passed(time);
    const pace = clamp(speed / TOP_SPEED, 0, 1);
    const moving = clamp(speed / 2, 0, 1);
    const beat = Math.sin(cycle + 2.4) * moving;
    // sitting deep at a walk, up in the stirrups and forward at a gallop
    this.hips.position.set(0, -HIP + 0.1 + pace * 0.07 + beat * 0.03, 0);
    const bend = lerp(0.03, -0.62, pace) + beat * lerp(0.03, 0.06, pace);
    this.chest.rotation.set(steer * 0.12, -steer * 0.1, bend);
    this.head.rotation.set(0, -steer * 0.35, lerp(0, 0.5, pace) - beat * 0.04);
    for (const { hip, knee, foot, side } of this.legs) {
      hip.rotation.set(side * -0.62, 0, lerp(0.95, 1.12, pace), 'YXZ');
      knee.rotation.set(side * 0.5, 0, lerp(-1.05, -1.55, pace));
      foot.rotation.set(0, side * 0.25, lerp(0.2, 0.45, pace)); // heels down in the stirrups
    }
    const give = Math.sin(cycle + 2.2) * 0.12 * moving; // the hands follow the horse's head
    for (const { shoulder, elbow, side } of this.arms) {
      shoulder.rotation.set(side * 0.02, side * 0.12, lerp(0.35, 0.95, pace) + give, 'YXZ');
      elbow.rotation.z = lerp(1.15, 0.75, pace) - give;
    }
    this.waveCape(0.1 + pace * 0.85, time, { lean: -bend });
    this.face.update(time, dt);
  }

  /* Take a fighter's pose (POSES in fighter.js). Its angles are measured from straight down, in the plane the fighter
     faces; f and s are the right leg and arm, b and o the left ones. The rest is optional:
       depth  what the pose looks like in depth (POSE_DEPTH in poses3d.js)
       hands  where the hands go (HAND_PLACES)
       speed  metres per second he is walking, backward if negative
       mood, isTalking   for the face */
  takePose(
    pose,
    time,
    { depth = flatDepth(), hands = NO_HANDS, speed = 0, mood = MOODS.calm, isTalking = false } = {},
  ) {
    const dt = this.passed(time);
    const { lean } = pose;
    this.advance(speed, dt);
    const moving = clamp(Math.abs(speed) / 0.4, 0, 1) * (1 - depth.kneel);
    const swing = Math.cos(this.phase * Math.PI * 2) * moving;
    this.standInPose(pose, depth, { speed, moving, swing });
    const chestTurn = depth.chestTurn - swing * 0.08;
    this.chest.rotation.set(depth.chestRoll, chestTurn - this.hips.rotation.y, -lean, 'YXZ');
    const freeSwing = swing * 0.28 * (1 - depth.grip);
    const swordSwing = this.isSwordDrawn ? freeSwing * 0.2 : freeSwing;
    const swordTurn = swordSwing - depth.swordBack;
    const swordArm = { upper: pose.sU + swordTurn, fore: pose.sF + swordTurn };
    const offArm = { upper: pose.oU - freeSwing, fore: pose.oF - freeSwing };
    const inPlane = [lean, chestTurn];
    this.swingArm(1, { ...swordArm, yaw: depth.swordYaw, out: depth.swordOut }, ...inPlane);
    this.swingArm(0, { ...offArm, yaw: depth.offYaw, out: depth.offOut }, ...inPlane);
    this.turnBlade(pose.sw - depth.swordBack, pose.sF - depth.swordBack);
    if (this.isSwordDrawn) this.gripWithBoth(depth.grip);
    this.placeHands(hands, dt);
    this.turnHead(lean, chestTurn, depth.headNod);
    this.swingSkirt(speed, dt);
    const behind = Math.max(0, -Math.min(pose.fT, pose.bT)) * (1 - depth.kneel);
    this.waveCape(0.06 + Math.abs(speed) * 0.06, time, { lean, behind });
    this.face.update(time, dt, { mood, isTalking });
  }

  // the hips and legs of a flat pose: its feet on the ground, or a knee
  standInPose(pose, depth, { speed, moving, swing }) {
    const footOf = (thigh, shin, side, out, toeOut, kneel) => {
      const heelUp = clamp(-shin - 0.3, 0, 0.6) * (1 - kneel); // a foot far behind stands on its toes
      return {
        x: Math.sin(thigh) * THIGH + Math.sin(shin) * SHIN,
        y: ANKLE + heelUp * 0.13,
        z: side * (HIP_GAP + out),
        pitch: lerp(-heelUp * 1.1, -2.75, kneel),
        toeOut: toeOut * (1 - kneel),
      };
    };
    const feet = [
      footOf(pose.bT, pose.bS, -1, depth.leftOut, depth.leftToe, depth.kneel),
      footOf(pose.fT, pose.fS, 1, depth.rightOut, depth.rightToe, 0),
    ];
    const reach = (thigh, shin) => Math.cos(thigh) * THIGH + Math.cos(shin) * SHIN;
    const standing = ANKLE + Math.max(reach(pose.fT, pose.fS), reach(pose.bT, pose.bS));
    const height = lerp(standing - depth.crouch, KNEEL_HEIGHT, depth.kneel);
    standOn(this.hips, this.legs, this.stepFeet(feet, speed, moving), {
      height: Math.min(height, HIP),
      turn: depth.hipTurn + swing * 0.08,
      hipHeight: HIP,
    });
  }

  // sitting on a stone, bent over, face in the hands
  grieve(time) {
    const dt = this.passed(time);
    const sob = Math.max(0, Math.sin(time * 0.9)) * Math.sin(time * 7) * 0.025;
    const lean = 0.5 - sob;
    this.hips.position.set(-0.1, -HIP + 0.58, 0);
    this.chest.rotation.z = -lean;
    this.head.rotation.z = -0.3 + sob;
    for (const { hip, knee, foot, side } of this.legs) {
      hip.rotation.set(side * -0.14, 0, 1.42);
      knee.rotation.z = -1.5;
      foot.rotation.z = 0.08;
    }
    this.placeHands(GRIEVING_HANDS, dt);
    this.waveCape(0, time, { lean });
    this.face.update(time, dt, { mood: MOODS.grief });
  }

  /* ---------- how the whole figure is shown ---------- */
  // alpha from 0 (gone) to 1; in between it dissolves
  fade(alpha) {
    this.materials.setFade(alpha);
    this.root.visible = alpha > 0.02;
    this.meshes.paint.castShadow = alpha > 0.5;
  }

  // strength 0 to 1: the white of a blow that lands
  flash(strength) {
    this.materials.setFlash(strength);
  }

  // the shapes are shared by everyone in the same costume (dress.js keeps them); the rest is this figure's own
  dispose() {
    this.meshes.skeleton.dispose();
    disposeMaterials(this.materials);
  }
}
