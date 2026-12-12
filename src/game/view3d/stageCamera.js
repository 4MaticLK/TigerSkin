/* The camera of the stage, for scenes and duels. A shot says where to stand, what to look at and how wide:
   { position: Vector3, target: Vector3, view: degrees from the top to the bottom of the picture }. */
import * as THREE from 'three';
import { GROUND, H, W, clamp } from '../engine/core.js';
import { STAGE_PIXELS_PER_METRE, easeRate } from './measure.js';

const ASPECT = W / H;

/* The shot that matches the painted stage: a point (x, height, 0) is seen exactly at its stage pixel, so anything still
   painted flat over the picture lines up with it. */
export function flatShot() {
  const distance = 8;
  const height = (GROUND - H / 2) / STAGE_PIXELS_PER_METRE;
  const tall = H / STAGE_PIXELS_PER_METRE;
  return {
    position: new THREE.Vector3(0, height, distance),
    target: new THREE.Vector3(0, height, 0),
    view: THREE.MathUtils.radToDeg(2 * Math.atan(tall / 2 / distance)),
  };
}

/* A shot of a group of people, for talk: everyone in the picture, heads in its upper third (the dialogue box covers
   the bottom). places are the x of each person in metres; speaker is the x of whoever talks, or null. The camera moves
   a little toward the listener, so the speaker's face is turned to it. */
export function groupShot(places, speaker, time) {
  const left = places.length ? Math.min(...places) : -3;
  const right = places.length ? Math.max(...places) : 3;
  const middle = (left + right) / 2;
  const span = right - left;
  const view = 34;
  const seenPerMetre = 2 * Math.tan(THREE.MathUtils.degToRad(view / 2)) * ASPECT;
  const distance = clamp((span + 2.1) / seenPerMetre, 5, 10);
  const toSpeaker = speaker === null ? 0 : clamp((speaker - middle) / 2, -1, 1);
  const turn = -toSpeaker * 0.36 + Math.sin(time * 0.13) * 0.03;
  const targetX = middle + toSpeaker * Math.min(0.5, span * 0.12);
  const x = targetX + Math.sin(turn) * distance;
  return {
    position: new THREE.Vector3(x, 1.75, Math.cos(turn) * distance),
    target: new THREE.Vector3(targetX, 0.86, 0),
    view,
  };
}

/* The shot of the title screen: from low down, so that the two who stand there have their heads below the title and the
   sky is behind the words. */
export function titleShot(time) {
  const turn = Math.sin(time * 0.1) * 0.05;
  const distance = 6.8;
  return {
    position: new THREE.Vector3(Math.sin(turn) * distance, 1, Math.cos(turn) * distance),
    target: new THREE.Vector3(0, 1.62, 0),
    view: 34,
  };
}

export class StageCamera {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(40, ASPECT, 0.1, 3000);
    this.position = new THREE.Vector3();
    this.target = new THREE.Vector3();
    this.hasShot = false;
  }

  // ease toward a shot; the first one, and one with isCut, is taken at once. rate: how quickly, about 1 slow to 8 fast
  take(shot, dt, { rate = 1.6, isCut = false } = {}) {
    const share = this.hasShot && !isCut ? easeRate(rate, dt) : 1;
    this.hasShot = true;
    this.position.lerp(shot.position, share);
    this.target.lerp(shot.target, share);
    const { camera } = this;
    camera.fov += (shot.view - camera.fov) * share;
    camera.position.copy(this.position);
    camera.lookAt(this.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
}
