/* Bending a limb of two parts (an arm or a leg) so that its end comes to a given point: a hand to a hilt or the face, a
   foot to its place on the ground. */
import * as THREE from 'three';
import { clamp } from '../engine/core.js';

const toTarget = new THREE.Vector3();
const bendSide = new THREE.Vector3();
const limbLine = new THREE.Vector3();
const limbSide = new THREE.Vector3();
const third = new THREE.Vector3();
const restFrame = new THREE.Matrix4();
const wantedFrame = new THREE.Matrix4();
const turned = new THREE.Quaternion();
const bentBefore = new THREE.Quaternion();

/* upper and lower are the joints (shoulder and elbow, or hip and knee); in their rest pose both parts hang straight
   down. target and toward are measured from the upper joint, in the space of its parent; toward is the direction the
   elbow or knee points to. bend is 1 for a joint that folds forward (an elbow), -1 for one that folds back (a knee).
   share blends from the pose the limb already has (0) to the reach (1). */
export function reachTo({ upper, lower, lengths, target, toward, bend, share = 1 }) {
  const [upperLength, lowerLength] = lengths;
  const longest = upperLength + lowerLength - 0.003;
  const shortest = Math.abs(upperLength - lowerLength) + 0.02;
  const distance = clamp(target.length(), shortest, longest);
  const squares = distance ** 2 - upperLength ** 2 - lowerLength ** 2;
  const fold = Math.acos(clamp(squares / (2 * upperLength * lowerLength), -1, 1)) * bend;
  // where the end and the middle joint are while the upper part hangs straight down
  limbLine.set(Math.sin(fold) * lowerLength, -upperLength - Math.cos(fold) * lowerLength, 0);
  limbLine.normalize();
  limbSide.set(0, -upperLength, 0).addScaledVector(limbLine, upperLength * limbLine.y);
  if (limbSide.lengthSq() < 1e-8) limbSide.set(bend, 0, 0);
  limbSide.normalize();
  third.crossVectors(limbLine, limbSide);
  restFrame.makeBasis(limbLine, limbSide, third);
  toTarget.copy(target).normalize();
  bendSide.copy(toward).addScaledVector(toTarget, -toward.dot(toTarget));
  if (bendSide.lengthSq() < 1e-8) bendSide.set(0, 0, 1);
  bendSide.normalize();
  third.crossVectors(toTarget, bendSide);
  wantedFrame.makeBasis(toTarget, bendSide, third);
  wantedFrame.multiply(restFrame.transpose());
  turned.setFromRotationMatrix(wantedFrame);
  bentBefore.copy(upper.quaternion);
  upper.quaternion.copy(bentBefore.slerp(turned, share));
  lower.rotation.z += (fold - lower.rotation.z) * share;
}
