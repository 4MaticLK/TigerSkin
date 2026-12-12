/* How people move their feet, and how their legs are bent to stand where the feet are. A foot on the ground stays
   where it is while the body passes over it, so nobody slides. */
import * as THREE from 'three';
import { clamp, lerp } from '../engine/core.js';
import { HIP_GAP, SHIN, THIGH } from './personBones.js';
import { reachTo } from './reach.js';
import { ramp } from './rig.js';

export const ANKLE = 0.07; // height of the ankle when the foot is flat on the ground, in metres
const LEG = THIGH + SHIN - 0.004; // a little short of straight
const UP = new THREE.Vector3(0, 1, 0);

// the length in metres of one stride (both feet) at a speed in metres per second
export const strideAt = speed => clamp(0.72 + speed * 0.5, 0.72, 2.9);

/* Where a foot is in its step. phase counts strides; leg is 0 (left) or 1 (right). Returns { forward, up } in metres
   from under the hip, and pitch, how far the toe points down (negative) or up, in radians. */
export function stepAt(phase, leg, speed) {
  const haste = ramp(1.6, 4.5, speed);
  const onGround = lerp(0.62, 0.38, haste); // share of a stride that a foot is down
  const reach = strideAt(speed) * onGround;
  const place = phase + leg * 0.5;
  const step = place - Math.floor(place);
  if (step < onGround) {
    const passed = step / onGround;
    const heelUp = ramp(0.62, 1, passed);
    const landing = 1 - ramp(0, 0.16, passed);
    return {
      forward: reach * (0.5 - passed),
      up: heelUp * 0.075,
      pitch: landing * 0.25 - heelUp * 0.68,
    };
  }
  const swing = (step - onGround) / (1 - onGround);
  const eased = swing * swing * (3 - 2 * swing);
  const lift = lerp(0.07, 0.26, haste);
  return {
    forward: reach * (eased - 0.5),
    up: 0.075 * (1 - ramp(0, 0.4, swing)) + lift * Math.sin(swing * Math.PI),
    pitch: lerp(-0.68, 0.25, ramp(0, 0.9, swing)),
  };
}

const target = new THREE.Vector3();
const toward = new THREE.Vector3();
const shinTurn = new THREE.Quaternion();
const footTurn = new THREE.Quaternion();
const footAngles = new THREE.Euler(0, 0, 0, 'YXZ');

/* Stand on two feet: hips is the hips joint, legs the two of Person, feet their places, in the order of legs:
     x, y, z   the ankle, in metres, measured on the ground under the figure
     pitch     the toe down (negative) or up; toeOut: the toe turned outward
   height is how high the hip joints would like to be; they come lower when a foot is far away. turn is the yaw of the
   hips, hipHeight how high the hip joints are when the hips joint is at 0. */
export function standOn(hips, legs, feet, { height, turn, hipHeight }) {
  let lowest = height;
  legs.forEach(({ side }, i) => {
    const dx = feet[i].x - Math.sin(turn) * side * HIP_GAP;
    const dz = feet[i].z - Math.cos(turn) * side * HIP_GAP;
    const span = Math.min(LEG - 0.05, Math.hypot(dx, dz));
    lowest = Math.min(lowest, feet[i].y + Math.sqrt(LEG * LEG - span * span));
  });
  hips.position.set(0, lowest - hipHeight, 0);
  hips.rotation.set(0, turn, 0);
  legs.forEach(({ hip, knee, foot, side }, i) => {
    const place = feet[i];
    const jointX = Math.sin(turn) * side * HIP_GAP;
    const jointZ = Math.cos(turn) * side * HIP_GAP;
    target.set(place.x - jointX, place.y - lowest, place.z - jointZ).applyAxisAngle(UP, -turn);
    const toeTurn = -side * place.toeOut;
    toward.set(1, 0, side * 0.12).applyAxisAngle(UP, toeTurn - turn);
    reachTo({ upper: hip, lower: knee, lengths: [THIGH, SHIN], target, toward, bend: -1 });
    shinTurn.setFromAxisAngle(UP, turn).multiply(hip.quaternion).multiply(knee.quaternion);
    footAngles.set(0, toeTurn, place.pitch);
    footTurn.setFromEuler(footAngles);
    foot.quaternion.copy(shinTurn.invert().multiply(footTurn));
  });
}
