/* A great cat of the fights and the lairs: lion, panther and leopard (a LOOK with `beast`). Its shape is in cats.js;
   here it stands, prowls, rears up, strikes and lies dead. The paws are put where they belong first, and the legs are
   then bent to reach them, so a paw on the ground stays where it is. */
import * as THREE from 'three';
import { lerp } from '../engine/core.js';
import { BACK, CAT_BONES, CAT_JOINTS, FORELEG, HINDLEG, SIDES } from './catBones.js';
import { catShapes } from './cats.js';
import { disposeMaterials, makeFigureMaterials } from './figureMaterials.js';
import { easeRate } from './measure.js';
import { angleOf, bendTo, between, lengthOf, minus, plus, turned } from './planar.js';
import { makeBones, ramp, skinnedMeshes } from './rig.js';

const SIZES = { lion: 1, panther: 0.92, leopard: 0.88 }; // a lion stands 1 m high at the shoulder
// the numbers of a pose, see takePose
const STANDING = {
  lunge: 0,
  rear: 0,
  crouch: 0,
  paw: 0,
  lie: 0,
  head: 1,
  high: 1,
  wind: 0,
  roar: 0,
  look: 0,
};
const HEAD_SIZES = { lion: 1.22, panther: 1.2, leopard: 1.16 }; // a big head makes a cat look like one
const PROWL_CROUCH = 0.35;
const LYING_HEIGHT = 0.19; // of the middle of the body when it lies on its side
// where in the step each leg starts, at a walk and at a run
const STEPS = {
  walk: { hindL: 0, foreL: 0.25, hindR: 0.5, foreR: 0.75 },
  run: { hindL: 0, hindR: 0.12, foreR: 0.5, foreL: 0.62 },
};
// where the striking paw goes, in metres from the ground under the place where the cat stands
const CLAWS = {
  high: { wind: [0.62, 1.72], strike: [1.1, 1.4] },
  low: { wind: [0.05, 0.36], strike: [1.12, 0.42] },
};

export class BeastFigure {
  constructor(look) {
    this.look = look;
    this.root = new THREE.Group();
    this.roll = new THREE.Group(); // turns the whole body over onto its side, about the middle of the body
    this.root.add(this.roll);
    this.size = SIZES[look.beast] || 1;
    this.roll.scale.setScalar(this.size);
    this.materials = makeFigureMaterials();
    this.bindShape();
    this.claw = new THREE.Object3D(); // the tips of the striking claws
    this.claw.position.set(0.13, -0.05, 0);
    this.bones.pawR.add(this.claw);
    this.shoulder = this.bones.shoulderR; // where that leg begins
    this.seed = Math.random() * 10;
    this.step = 0; // counts strides
    this.clawAt = null;
    this.speed = 0;
  }

  // the shape was made standing on the ground, but its bones are measured from the middle of the body
  bindShape() {
    const { bones, list, top } = makeBones(CAT_BONES);
    const holder = new THREE.Group();
    holder.position.y = -BACK;
    this.roll.add(holder, ...top);
    this.root.updateMatrixWorld(true);
    const { skeleton } = skinnedMeshes(holder, catShapes(this.look), list, this.materials);
    this.bones = bones;
    bones.head.scale.setScalar(HEAD_SIZES[this.look.beast] || 1.15);
    this.skeleton = skeleton;
  }

  fade(alpha) {
    this.materials.setFade(alpha);
  }

  flash(strength) {
    this.materials.setFlash(strength);
  }

  // out in the country: standing, walking or running at a speed in metres per second, or lying dead
  prowl(speed, time, dt, isLying = false) {
    const isMoving = ramp(0.1, 0.8, speed);
    const haste = ramp(1, 4, speed);
    const pose = {
      ...STANDING,
      crouch: isLying ? 0 : PROWL_CROUCH * isMoving * (1 - haste * 0.6),
      head: isLying ? 1 : 1 - isMoving * 0.55,
      lie: isLying ? 1 : 0,
    };
    this.takePose(pose, time, dt, speed);
  }

  /* pose: the numbers of BEAST_POSE in fighter.js, and more, each from 0 to 1:
       head  held up (a high guard) or down        high  the claws go for the head (1) or for the legs (0)
       wind  the paw is drawn back for a blow      roar  how far the mouth is open
     and look, how far the head is turned to the left, in radians */
  takePose(pose, time, dt, speed = 0) {
    this.speed = lerp(this.speed, speed, easeRate(10, dt));
    this.step += (this.speed * dt) / (this.strideLength() * this.size);
    const full = { ...STANDING, ...pose };
    this.placeBody(full, time);
    this.placeHead(full, time);
    for (const side of SIDES) {
      this.placeForeleg(full, side, dt);
      this.placeHindleg(full, side);
    }
    this.waveTail(full, time);
  }

  strideLength() {
    return lerp(0.85, 2.6, ramp(0.6, 5.5, Math.abs(this.speed)));
  }

  // where a paw is in its step: [forward, up], measured from where it stands
  stepOf(leg) {
    const pace = Math.abs(this.speed);
    const moving = ramp(0.02, 0.35, pace);
    const haste = ramp(1.8, 4.2, pace);
    const onGround = lerp(0.64, 0.34, haste); // share of a stride that a paw is down
    const reach = this.strideLength() * onGround;
    const place = this.step + lerp(STEPS.walk[leg], STEPS.run[leg], haste);
    const share = place - Math.floor(place);
    if (share < onGround) return [reach * (0.5 - share / onGround) * moving, 0];
    const swing = (share - onGround) / (1 - onGround);
    const eased = swing * swing * (3 - 2 * swing);
    const lift = Math.sin(swing * Math.PI) * lerp(0.09, 0.24, haste);
    return [reach * (eased - 0.5) * moving, lift * moving];
  }

  /* The trunk. Rearing lifts the chest over the hind legs; a blow at the legs comes from flat against the ground, so
     high and low can be told apart from any side. */
  placeBody(pose, time) {
    const { roll, size } = this;
    const { lunge, rear, crouch, lie, high, wind, paw } = pose;
    const isUp = 1 - lie;
    const haste = ramp(1.8, 4.2, Math.abs(this.speed));
    const bound = Math.sin(this.step * Math.PI * 2 + 0.9) * haste;
    const low = (1 - high) * paw;
    const leap = lunge * high * paw;
    const breath = Math.sin(time * 2.4 + this.seed) * 0.006;
    const sink = crouch * 0.17 + low * 0.14 + rear * high * 0.06;
    this.height = BACK - sink + breath + bound * 0.05 + leap * 0.12;
    roll.position.y = lerp(this.height, LYING_HEIGHT, lie) * size;
    roll.rotation.x = -lie * Math.PI * 0.5;
    this.forward = (lunge * 0.42 - rear * 0.16 - wind * (1 - high) * 0.12) * isUp;
    roll.position.x = this.forward * size;
    const lift = rear * lerp(0.1, 0.62, high) - lunge * 0.05 + leap * 0.34 - low * wind * 0.12;
    const tilt = (lift + bound * 0.11) * isUp;
    const arch = (low * 0.16 + crouch * 0.05 + bound * 0.16) * isUp;
    this.bendBack(tilt - arch, tilt, tilt + arch * 0.6);
    this.swayBack(haste);
  }

  // the angles of the three parts of the back, each from level
  bendBack(pelvis, spine, chest) {
    const { bones } = this;
    this.angles = { pelvis, spine, chest };
    bones.pelvis.rotation.z = pelvis;
    bones.spine.rotation.z = spine - pelvis;
    bones.chest.rotation.z = chest - spine;
  }

  // the back sways a little from side to side as it walks
  swayBack(haste) {
    const { bones } = this;
    const sway =
      Math.sin(this.step * Math.PI * 2) * ramp(0.1, 1, Math.abs(this.speed)) * (1 - haste);
    bones.pelvis.rotation.y = sway * 0.09;
    bones.chest.rotation.y = -sway * 0.14;
  }

  // where a point of the trunk is now, in the upright plane of the body, from the ground under its middle
  trunkPoint(partName, point) {
    const { pelvis, spine, chest } = CAT_JOINTS;
    const { angles } = this;
    const pelvisAt = plus(pelvis, [0, this.height - BACK]);
    if (partName === 'pelvis') return plus(pelvisAt, turned(minus(point, pelvis), angles.pelvis));
    const spineAt = plus(pelvisAt, turned(minus(spine, pelvis), angles.pelvis));
    const chestAt = plus(spineAt, turned(minus(chest, spine), angles.spine));
    return plus(chestAt, turned(minus(point, chest), angles.chest));
  }

  placeHead(pose, time) {
    const { bones, angles } = this;
    const { head, lie, roar, wind, high, paw, look } = pose;
    const isUp = 1 - lie;
    const breathing = Math.sin(time * 2.4 + this.seed + 0.6) * 0.02;
    const raised = lerp(-0.62, 0.12, head) + roar * 0.12 + breathing;
    // the neck carries the head high or low, and the head itself stays level, looking ahead
    const neck = lerp(-0.15, raised - angles.chest * 0.55, isUp);
    const level = -neck - angles.chest * 0.9 + roar * lerp(0.08, 0.2, wind);
    const glance = Math.sin(time * 0.5 + this.seed) * 0.16 * isUp * (1 - Math.max(roar, paw));
    bones.neck.rotation.set(0, look * 0.5, neck);
    const nod = lerp(0.1, level, isUp);
    bones.head.rotation.set(wind * roar * (high - 0.5) * 0.24, glance + look * 0.5, nod);
    bones.jaw.rotation.z = -(roar * 0.62 + lie * 0.16);
    const isShut = (time * 0.31 + this.seed) % 1 < 0.035 || lie > 0.6;
    bones.eyes.scale.y = isShut ? 0.12 : 1;
  }

  placeForeleg(pose, side, dt) {
    const name = side < 0 ? 'L' : 'R';
    const { shoulder, elbow, paw } = FORELEG;
    const { rear, lunge, lie, high } = pose;
    const isStriking = side > 0 ? pose.paw : 0;
    const start = this.trunkPoint('chest', shoulder);
    const [stepX, stepY] = this.stepOf(`fore${name}`);
    let foot = [paw[0] + stepX + lunge * 0.14, paw[1] + stepY];
    // reared up, the paws hang before the chest; dead, they lie stretched out
    foot = between(foot, plus(start, [0.24 + side * 0.06, -0.34]), rear * high);
    foot = between(foot, plus(start, [0.3 + side * 0.05, -0.52]), lie);
    if (side > 0) foot = between(foot, this.followClaw(pose, dt), isStriking);
    const directions = bendTo(start, foot, lengthOf(shoulder, elbow), lengthOf(elbow, paw), -1);
    const upperTurn = directions[0] - angleOf(shoulder, elbow);
    const lowerTurn = directions[1] - angleOf(elbow, paw);
    // a raised paw swings in toward the middle, in front of the foe
    const aside = lie * (side > 0 ? 0.42 : 0) + side * rear * high * 0.14 - isStriking * 0.1;
    const { bones } = this;
    bones[`shoulder${name}`].rotation.set(aside, 0, upperTurn - this.angles.chest);
    bones[`elbow${name}`].rotation.z = lowerTurn - upperTurn;
    // flat on the ground, bent down while it is lifted, spread forward in a blow
    const hanging = -Math.min(0.9, stepY * 5) - rear * high * 0.7 - lie * 0.5;
    bones[`paw${name}`].rotation.z =
      -lowerTurn + lerp(hanging, lerp(0.15, 0.5, pose.wind), isStriking);
  }

  // the claws sweep from where they were to where the blow goes; measured from the middle of the body as it lunges
  followClaw({ high, wind, paw }, dt) {
    const wayOf = moment => between(CLAWS.low[moment], CLAWS.high[moment], high);
    const wanted = between(wayOf('strike'), wayOf('wind'), wind);
    if (!this.clawAt || paw < 0.05) this.clawAt = wanted;
    else this.clawAt = between(this.clawAt, wanted, easeRate(wind > 0.5 ? 14 : 34, dt));
    return this.clawAt;
  }

  placeHindleg(pose, side) {
    const name = side < 0 ? 'L' : 'R';
    const { hip, knee, hock, paw } = HINDLEG;
    const { rear, lunge, lie, high } = pose;
    const start = this.trunkPoint('pelvis', hip);
    const [stepX, stepY] = this.stepOf(`hind${name}`);
    const apart = side * 0.05 * Math.abs(lunge);
    const onGround = [
      paw[0] + stepX - this.forward * 0.75 + rear * high * 0.2 - apart,
      paw[1] + stepY,
    ];
    const foot = between(onGround, plus(start, [-0.12 + side * 0.06, -0.62]), lie);
    const heelUp = Math.min(0.9, stepY * 3.5) + Math.max(0, lunge) * 0.45 + lie * 0.5;
    const hockAt = plus(foot, turned(minus(hock, paw), -heelUp));
    const directions = bendTo(start, hockAt, lengthOf(hip, knee), lengthOf(knee, hock), 1);
    const upperTurn = directions[0] - angleOf(hip, knee);
    const lowerTurn = directions[1] - angleOf(knee, hock);
    const { bones } = this;
    const aside = lie * (side > 0 ? 0.42 : 0); // the legs on top sink to the ground
    bones[`hip${name}`].rotation.set(aside, 0, upperTurn - this.angles.pelvis);
    bones[`knee${name}`].rotation.z = lowerTurn - upperTurn;
    bones[`hock${name}`].rotation.z = -heelUp - lowerTurn;
    bones[`hindPaw${name}`].rotation.z = heelUp * (1 - Math.min(1, stepY * 4));
  }

  // the tail hangs at ease, stands out behind at a run, lashes before a blow, and lies straight out when it is dead
  waveTail({ lie, wind, roar, rear }, time) {
    const haste = ramp(1, 4, Math.abs(this.speed));
    const anger = Math.max(wind, roar * 0.6);
    const pace = lerp(1.7, 5.5, anger);
    for (let i = 0; i < 4; i++) {
      const wave =
        Math.sin(time * pace - i * 0.9 + this.seed) * lerp(0.1 + i * 0.05, 0.2 + i * 0.07, anger);
      const drift = Math.sin(time * 0.8 + i + this.seed) * 0.05;
      const raised = haste * [0.25, 0.3, 0.2, 0][i] + anger * [0.35, 0.2, -0.1, -0.35][i];
      const bend = lerp(drift - raised, [-0.35, -0.2, 0.1, 0.3][i], lie);
      this.bones[`tail${i}`].rotation.set(0, wave * (1 - lie), bend);
    }
    this.bones.tail0.rotation.z -= this.angles.pelvis * 0.8 + rear * 0.1;
  }

  dispose() {
    disposeMaterials(this.materials);
    this.skeleton.dispose();
  }
}
