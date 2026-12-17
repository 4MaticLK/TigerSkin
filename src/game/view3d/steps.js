/* How people stand on their feet: the legs are bent so that the feet are where they belong (paces.js says where that
   is while walking) and the hips where the body carries them. */
import * as THREE from 'three';
import { HIP_GAP, SHIN, THIGH } from './personBones.js';
import { reachTo } from './reach.js';

export const ANKLE = 0.07; // height of the ankle when the foot is flat on the ground, in metres
const LEG = THIGH + SHIN - 0.004; // a little short of straight

const joints = [new THREE.Vector3(), new THREE.Vector3()]; // the two hip joints, from the middle of the hips
const pelvisBack = new THREE.Quaternion();
const target = new THREE.Vector3();
const toward = new THREE.Vector3();
const shinTurn = new THREE.Quaternion();
const footTurn = new THREE.Quaternion();
const footAngles = new THREE.Euler(0, 0, 0, 'YXZ');

// how high the middle of the hips can be without pulling a foot off the ground; never higher than wanted
function highestHips(feet, aside, wanted) {
  return joints.reduce((height, joint, i) => {
    if (feet[i].isInAir) return height;
    const span = Math.hypot(feet[i].x - joint.x, feet[i].z - joint.z - aside);
    const reach = Math.sqrt(LEG * LEG - Math.min(LEG - 0.05, span) ** 2);
    return Math.min(height, feet[i].y + reach - joint.y);
  }, wanted);
}

/* Stand on two feet: hips is the hips joint, legs the two of Person, feet their places, in the order of legs:
     x, y, z   the ankle, in metres, measured on the ground under the figure
     pitch     the toe down (negative) or up; toeOut: the toe turned outward
     isInAir   true for a foot that is being swung forward
   The rest says how the hips are held:
     height     how high the hip joints would like to be; they come lower when a foot is far away
     aside      how far they are moved to the right, in metres
     turn       their yaw (to the left) and roll (the right hip down), in radians
     hipHeight  how high the hip joints are when the hips joint is at 0 */
export function standOn(hips, legs, feet, { height, aside = 0, turn = 0, roll = 0, hipHeight }) {
  hips.rotation.set(roll, turn, 0, 'YXZ');
  joints.forEach((joint, i) => {
    joint.set(0, 0, legs[i].side * HIP_GAP).applyQuaternion(hips.quaternion);
  });
  const middle = highestHips(feet, aside, height);
  // the hips joint itself is on the ground, hipHeight below the middle of the hips
  hips.position.set(0, -hipHeight, 0).applyQuaternion(hips.quaternion);
  hips.position.y += middle;
  hips.position.z += aside;
  pelvisBack.copy(hips.quaternion).invert();
  legs.forEach((leg, i) => {
    const joint = joints[i];
    target.set(feet[i].x - joint.x, feet[i].y - middle - joint.y, feet[i].z - joint.z - aside);
    bendLeg(leg, feet[i], hips.quaternion);
  });
}

// bend one leg so that the ankle comes to target (from the hip joint), the knee over the toe and the foot as it lies
function bendLeg({ hip, knee, foot, side }, place, pelvis) {
  const toeTurn = -side * place.toeOut;
  footAngles.set(0, toeTurn, 0);
  toward
    .set(1, 0, side * 0.12)
    .applyEuler(footAngles)
    .applyQuaternion(pelvisBack);
  target.applyQuaternion(pelvisBack);
  reachTo({ upper: hip, lower: knee, lengths: [THIGH, SHIN], target, toward, bend: -1 });
  shinTurn.copy(pelvis).multiply(hip.quaternion).multiply(knee.quaternion);
  footAngles.set(0, toeTurn, place.pitch);
  footTurn.setFromEuler(footAngles);
  foot.quaternion.copy(shinTurn.invert().multiply(footTurn));
}
