/* The camera of a duel. It stands behind the hero's shoulder, about 30 degrees round from the side view, so the fight
   has depth but the foe's guard (high or low) and the line of his wind-up still read at a glance. It keeps both fighters
   whole in the picture, comes in as they close and goes out as they part, and breathes a little.

   Its moments: a crane down onto the fighters under the title; a push-in and a slight turn on a parry or a broken
   guard (while the game runs slowly); a low close shot when the foe kneels and you choose; a close shot of the hero
   when he falls; a jolt on every hit. It never cuts during play, and the hero stays on the left: if he rolls past the
   foe, the camera swings round to his new side.

   The camera is described by a rig: what it looks at, from how far, how far round and how high. Each part eases on
   its own, so a change of moment is a smooth move and never a cut. All lengths in metres, angles in radians. */
import * as THREE from 'three';
import { clamp, lerp } from '../../engine/core.js';
import { easeRate, smoothstep, stageX } from '../measure.js';

// the limits every set allows (the comment at the top of sets/stageSet.js); a set may narrow them with cameraLimits
const LIMITS = { nearest: 3, farthest: 11, lowest: 0.5, highest: 4, turn: 0.6, side: 6.6 };

const VIEW = 34; // degrees from the top to the bottom of the picture
const HALF_WIDTH_SEEN = Math.tan(THREE.MathUtils.degToRad(VIEW / 2)) * (16 / 9); // per metre away
const FIGHT_TURN = 0.52; // about 30 degrees round from the side view, toward the hero's back
const ROOM_AROUND = 1.9; // metres kept free beyond each fighter: his body and his reach
const INTRO_SECONDS = 2.4; // as long as the title in duel.js

// how quickly each part of the rig eases toward what is wanted (about 1 slow to 8 fast)
const RATES = {
  fight: { aim: 3, distance: 1.6, turn: 1.3, height: 1.6 },
  moment: { aim: 6, distance: 5, turn: 3, height: 4 },
  close: { aim: 1.4, distance: 0.9, turn: 0.9, height: 0.9 },
};

export class DuelCamera {
  constructor(stageCamera, limits = {}) {
    this.stageCamera = stageCamera;
    this.limits = { ...LIMITS, ...limits };
    this.rig = null; // { aimX, aimHeight, distance, turn, height }
    this.time = 0; // real seconds since the duel began, for the breathing and the jolt
    this.side = 1; // 1 while the hero is left of the foe, -1 after he has rolled past
    this.push = 0; // 0 to 1: how far into a push-in (parry, broken guard)
    this.pushHold = 0; // real seconds the push-in still holds
    this.pushAt = { x: 0, height: 1.2 }; // where the blades met
    this.lastFoeState = null;
  }

  /* state is what duel.js hands the DuelView (scene, sceneT, player, foe, slowT, shake, endInfo); realDt is unslowed */
  update(state, realDt) {
    this.time += realDt;
    const { player, foe } = state;
    const heroX = stageX(player.x);
    const foeX = stageX(foe.x);
    const isOver = state.scene === 'end'; // then the camera stays on its side, even if a spared foe walks past
    if (Math.abs(foeX - heroX) > 0.3 && !isOver) this.side = Math.sign(foeX - heroX);
    this.notePushIn(state, heroX, foeX, realDt);
    const { wanted, rates } = this.wantedRig(state, heroX, foeX);
    this.easeRig(wanted, rates, realDt);
    this.stageCamera.take(this.shotFromRig(state.shake), realDt, { isCut: true });
  }

  /* ---------- what the camera wants, moment by moment ---------- */

  wantedRig(state, heroX, foeX) {
    const { scene, sceneT, player, foe, endInfo } = state;
    const fight = this.fightRig(heroX, foeX, foe);
    if (scene === 'intro') return { wanted: this.introRig(fight, sceneT), rates: null };
    if (player.state === 'down') {
      return { wanted: this.fallenRig(heroX, sceneT, scene), rates: RATES.close };
    }
    if (foe.state === 'kneel' || (endInfo && endInfo.result === 'win')) {
      return { wanted: this.kneelRig(heroX, foeX, foe, state), rates: RATES.close };
    }
    if (this.push > 0) return { wanted: this.pushedRig(fight), rates: RATES.moment };
    return { wanted: fight, rates: RATES.fight };
  }

  // both fighters whole in the picture, a little more room on the foe's side, which is farther from the camera
  fightRig(heroX, foeX, foe) {
    const span = Math.abs(foeX - heroX);
    const turn = FIGHT_TURN * this.side;
    const seenWidth = span * Math.cos(FIGHT_TURN) + ROOM_AROUND * 2 * Math.max(1, foe.scale);
    const distance = clamp(seenWidth / 2 / HALF_WIDTH_SEEN, 6.5, 10);
    return {
      aimX: lerp(heroX, foeX, lerp(0.56, 0.45, smoothstep(2, 7, span))), // far apart, the near hero needs the room
      aimHeight: 1.47 * Math.max(1, foe.scale * 0.95), // low enough in the picture for a blade raised high
      distance,
      turn,
      height: 2.1 + distance * 0.06,
    };
  }

  /* under the title: from high, far and nearly square to the side, down and round onto the fight. It aims low at first,
     so the fighters stand above the title, which is written across the bottom of the picture. */
  introRig(fight, sceneT) {
    const share = smoothstep(0, 1, sceneT / INTRO_SECONDS);
    return {
      aimX: fight.aimX,
      aimHeight: lerp(0.35, fight.aimHeight, share),
      distance: lerp(10.5, fight.distance, share),
      turn: lerp(0.08 * this.side, fight.turn, share),
      height: lerp(3.6, fight.height, share),
    };
  }

  // in on the blades, turned a little further round
  pushedRig(fight) {
    const push = this.push;
    return {
      aimX: lerp(fight.aimX, this.pushAt.x, push * 0.7),
      aimHeight: lerp(fight.aimHeight, this.pushAt.height, push * 0.6),
      distance: fight.distance * (1 - 0.17 * push),
      turn: fight.turn + 0.09 * this.side * push,
      height: lerp(fight.height, 1.75, push * 0.6),
    };
  }

  /* low and close, from the foe's side: the hero stands over him on the left of the picture, his face to the camera,
     and the kneeling foe is near, low on the right, so neither hides the other */
  kneelRig(heroX, foeX, foe, state) {
    const choice = state.endInfo && state.endInfo.choice;
    const creep = state.scene === 'end' ? Math.min(1, state.sceneT / 6) : 0;
    const followX = choice === 'spare' ? clamp(foeX, heroX - 5, heroX + 5) : foeX;
    return {
      aimX: lerp(heroX, followX, 0.6),
      aimHeight: 1.12 * foe.scale, // heads below the title, feet above the last line
      distance: lerp(5.2, 4.7, creep) * Math.max(1, foe.scale),
      turn: -0.3 * this.side,
      height: choice === 'finish' ? 1.7 : 0.9,
    };
  }

  // the hero on one knee; the camera comes close, then rises slowly away from him
  fallenRig(heroX, sceneT, scene) {
    const rise = scene === 'end' ? smoothstep(0, 5, sceneT) : 0;
    return {
      aimX: heroX + this.side * 0.6,
      aimHeight: 1.25, // both stand between the words at the top and those at the bottom
      distance: lerp(5.4, 6.6, rise),
      turn: 0.3 * this.side,
      height: lerp(1.3, 2.9, rise),
    };
  }

  /* ---------- the push-in on a parry or a broken guard ---------- */

  notePushIn(state, heroX, foeX, realDt) {
    const { foe, slowT } = state;
    const isNew = foe.state !== this.lastFoeState && ['parried', 'broken'].includes(foe.state);
    this.lastFoeState = foe.state;
    if (isNew && state.scene === 'fight') {
      this.pushHold = 0.35 + Math.max(0, slowT);
      this.pushAt = { x: lerp(heroX, foeX, 0.5), height: 1.3 };
    }
    this.pushHold = Math.max(0, this.pushHold - realDt);
    const wanted = this.pushHold > 0 ? 1 : 0;
    const rate = wanted ? 12 : 2.2; // in at once, out slowly
    this.push += (wanted - this.push) * easeRate(rate, realDt);
    if (this.push < 0.01) this.push = 0;
  }

  /* ---------- easing and the shot ---------- */

  easeRig(wanted, rates, realDt) {
    if (!this.rig || !rates) {
      this.rig = { ...wanted };
      return;
    }
    const rig = this.rig;
    rig.aimX += (wanted.aimX - rig.aimX) * easeRate(rates.aim, realDt);
    rig.aimHeight += (wanted.aimHeight - rig.aimHeight) * easeRate(rates.aim, realDt);
    rig.distance += (wanted.distance - rig.distance) * easeRate(rates.distance, realDt);
    rig.turn += (wanted.turn - rig.turn) * easeRate(rates.turn, realDt);
    rig.height += (wanted.height - rig.height) * easeRate(rates.height, realDt);
  }

  // shake: the old painted shake, in pixels (up to about 14); it becomes a small jolt of the camera
  shotFromRig(shake = 0) {
    const { rig, limits, time } = this;
    const turn = clamp(rig.turn, -limits.turn, limits.turn);
    const breathX = Math.sin(time * 0.9) * 0.06;
    const breathY = Math.sin(time * 1.3 + 1) * 0.04;
    const jolt = shake * 0.006;
    const joltX = Math.sin(time * 61) * jolt;
    const joltY = Math.sin(time * 47 + 2) * jolt;
    const target = new THREE.Vector3(rig.aimX + joltX, rig.aimHeight + joltY, 0);
    const across = clamp(Math.cos(turn) * rig.distance, limits.nearest, limits.farthest);
    const position = new THREE.Vector3(
      clamp(rig.aimX - Math.tan(turn) * across + breathX, -limits.side, limits.side),
      clamp(rig.height + breathY, limits.lowest, limits.highest),
      across,
    );
    return { position, target, view: VIEW };
  }
}
