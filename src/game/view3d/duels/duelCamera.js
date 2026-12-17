/* The camera of a duel. It stands behind the hero's shoulder, so far round that the foe is seen past him with his guard
   and his wind-up in plain view, and it swings round with the two as they circle. It keeps both whole in the picture,
   comes in as they close and goes out as they part, and breathes a little.

   Its moments: a crane down onto the fighters under the title; a push-in and a slight turn on a parry or a broken
   guard (while the game runs slowly); a low close shot when the foe kneels and you choose; a close shot of the hero
   when he falls; a jolt on every hit. It never cuts during play. Over which shoulder it looks may change: when he rolls
   past the foe, or where a wall leaves no room behind one, it takes the nearer way round to the other.

   The camera is described by a rig: what it looks at, from how far, from which side and how high. Each part eases on
   its own, so a change of moment is a smooth move and never a cut. All lengths in metres, angles in radians; a bearing
   is the direction from the point it looks at to the camera, measured like a heading (duelGround.js). */
import * as THREE from 'three';
import { TAU, clamp, lerp } from '../../engine/core.js';
import { angleBetween, easeRate, smoothstep, stageX } from '../measure.js';

const VIEW = 34; // degrees from the top to the bottom of the picture
const TIGHT_VIEW = 24; // degrees more where there is no room to go back
const HALF_WIDTH_SEEN = Math.tan(THREE.MathUtils.degToRad(VIEW / 2)) * (16 / 9); // per metre away
/* How far round from the side view, toward the hero's back: the nearer the two are to each other, the more from the
   side, or he would hide the foe */
const TURN = { near: 0.46, far: 0.95 };
const BEAST_TURN = { near: 0.16, far: 0.9 }; // a great cat's head is low, and soon hidden behind him
const LEAST_TURN = -0.2; // with a wall at the hero's back it comes round to his side, this far at most
const KNEEL_TURN = -0.3; // from the foe's side
const ROOM_AROUND = 1.9; // metres kept free beyond each fighter: his body and his reach
const INTRO_SECONDS = 2.4; // as long as the title in duel.js
const LOWEST = 0.5;
const FASTEST_SWING = 4.2; // radians a second
// what a change of shoulder, and a way that is all wall, count for beside the radians the camera has to swing
const COSTS = { otherShoulder: 0.8, wall: 14 };
const OVER_THE_EDGE = 0.4; // metres it may go out of its room for a moment, rather than jump

// how quickly each part of the rig eases toward what is wanted (about 1 slow to 8 fast)
const RATES = {
  fight: { aim: 5, distance: 1.8, bearing: 8, height: 1.6 },
  roll: { aim: 5, distance: 1.8, bearing: 1, height: 1.6 }, // it waits to see where he comes up
  moment: { aim: 6, distance: 5, bearing: 5, height: 4 },
  close: { aim: 1.4, distance: 0.9, bearing: 0.9, height: 0.9 },
};

export class DuelCamera {
  // room: how far out the camera may go, { left, right, back, front, top } (StageSet.fightRoom.camera)
  constructor(stageCamera, room) {
    this.stageCamera = stageCamera;
    this.room = room;
    this.rig = null; // { aimX, aimZ, aimHeight, distance, bearing, height }
    this.time = 0; // real seconds since the duel began, for the breathing and the jolt
    this.line = null; // the line between the two, see lineOfFight
    this.shoulder = 1; // the hero's shoulder it looks over: 1 the right one, -1 the left
    this.share = 1; // how much of its distance there is room for
    this.push = 0; // 0 to 1: how far into a push-in (parry, broken guard)
    this.pushHold = 0; // real seconds the push-in still holds
    this.lastFoeState = null;
  }

  /* state is what duel.js hands the DuelView (scene, sceneT, player, foe, slowT, shake, endInfo); realDt is unslowed */
  update(state, realDt) {
    this.time += realDt;
    this.line = this.lineOfFight(state);
    this.notePushIn(state, realDt);
    const { wanted, rates } = this.wantedRig(state);
    this.easeRig(wanted, rates, realDt);
    this.easeShare(realDt);
    this.stageCamera.take(this.shotFromRig(state.shake), realDt, { isCut: true });
  }

  /* where the two are, the heading from the hero to the foe and the metres between them. Once the fight is over the
     heading stays, so that the camera does not follow a spared foe round as he walks away */
  lineOfFight({ player, foe, scene }) {
    const hero = { x: stageX(player.x), z: player.z / 100 };
    const other = { x: stageX(foe.x), z: foe.z / 100 };
    const span = Math.hypot(other.x - hero.x, other.z - hero.z);
    const isKept = this.line && (scene === 'end' || span < 0.3);
    const heading = isKept ? this.line.heading : Math.atan2(other.z - hero.z, other.x - hero.x);
    return { hero, foe: other, span, heading };
  }

  // a point on the line between the two: 0 at the hero, 1 at the foe
  alongLine(share) {
    const { hero, foe } = this.line;
    return { aimX: lerp(hero.x, foe.x, share), aimZ: lerp(hero.z, foe.z, share) };
  }

  // the bearing of a place behind a shoulder, `turn` round from the side view (negative: from the foe's side)
  bearingOver(turn, shoulder = this.shoulder) {
    return this.line.heading + shoulder * (Math.PI / 2 + turn);
  }

  /* ---------- what the camera wants, moment by moment ---------- */

  wantedRig(state) {
    const { scene, sceneT, player, foe, endInfo } = state;
    if (player.state === 'down') {
      return { wanted: this.fallenRig(sceneT, scene), rates: RATES.close };
    }
    if (foe.state === 'kneel' || (endInfo && endInfo.result === 'win')) {
      return { wanted: this.kneelRig(foe, state), rates: RATES.close };
    }
    const isRolling = player.state === 'dodge' && player.dodge.way !== 'back';
    const fight = this.fightRig(foe, isRolling);
    if (scene === 'intro') return { wanted: this.introRig(fight, sceneT), rates: null };
    if (this.push > 0) return { wanted: this.pushedRig(fight), rates: RATES.moment };
    return { wanted: fight, rates: isRolling ? RATES.roll : RATES.fight };
  }

  // both fighters whole in the picture
  fightRig(foe, isRolling) {
    const { span } = this.line;
    const turns = foe.look.beast ? BEAST_TURN : TURN;
    const turn = lerp(turns.near, turns.far, smoothstep(1.4, 4.5, span));
    const seenWidth = span * Math.cos(turn) + ROOM_AROUND * 2 * Math.max(1, foe.scale);
    const distance = clamp(seenWidth / 2 / HALF_WIDTH_SEEN + span * 0.35, 5.6, 10);
    const aim = this.alongLine(lerp(0.52, 0.42, smoothstep(2, 7, span))); // far apart, the near hero needs the room
    if (!isRolling) this.chooseShoulder(aim, turn, distance);
    return {
      ...aim,
      aimHeight: 1.4 * Math.max(1, foe.scale * 0.95), // low enough in the picture for a blade raised high
      distance,
      bearing: this.bearingWithRoom(aim, turn, distance, this.shoulder),
      height: 2.2 + distance * 0.07,
    };
  }

  // the bearing over a shoulder, brought round toward the side until no wall is in the way
  bearingWithRoom(aim, turn, distance, shoulder) {
    let least = turn;
    while (least > LEAST_TURN) {
      const bearing = this.bearingOver(least, shoulder);
      if (this.shareOfRoom(aim, bearing, distance) > 0.9) return bearing;
      least -= 0.05;
    }
    return this.bearingOver(turn, shoulder);
  }

  /* The shoulder it already looks over, unless the way to the other is much shorter (he has rolled past the foe) or a
     wall stands behind this one and not behind that. */
  chooseShoulder(aim, turn, distance) {
    if (!this.rig) return;
    const costOf = shoulder => {
      const bearing = this.bearingWithRoom(aim, turn, distance, shoulder);
      const swing = this.swingTo(bearing, aim, distance);
      const change = shoulder === this.shoulder ? 0 : COSTS.otherShoulder;
      return this.costOfSwing(swing, aim, distance) + change;
    };
    if (costOf(-this.shoulder) < costOf(this.shoulder)) this.shoulder *= -1;
  }

  // how far it has to swing to a bearing, in radians: the short way round, unless a wall stands there
  swingTo(bearing, aim, distance) {
    const short = angleBetween(this.rig.bearing, bearing);
    if (Math.abs(short) < 1) return short;
    const long = short - Math.sign(short) * TAU;
    const costOf = swing => this.costOfSwing(swing, aim, distance);
    return costOf(long) < costOf(short) ? long : short;
  }

  costOfSwing(swing, aim, distance) {
    let leastRoom = 1;
    for (const part of [0.25, 0.5, 0.75, 1]) {
      const bearing = this.rig.bearing + swing * part;
      leastRoom = Math.min(leastRoom, this.shareOfRoom(aim, bearing, distance));
    }
    return Math.abs(swing) + (1 - leastRoom) * COSTS.wall;
  }

  /* under the title: from high, far and nearly square to the side, down and round onto the fight. It aims low at first,
     so the fighters stand above the title, which is written across the bottom of the picture. */
  introRig(fight, sceneT) {
    const share = smoothstep(0, 1, sceneT / INTRO_SECONDS);
    return {
      ...fight,
      aimHeight: lerp(0.35, fight.aimHeight, share),
      distance: lerp(10.5, fight.distance, share),
      bearing: lerp(this.bearingOver(0.08), fight.bearing, share),
      height: lerp(3.6, fight.height, share),
    };
  }

  // in on the blades, turned a little further round to the side
  pushedRig(fight) {
    const push = this.push * 0.7;
    const blades = this.alongLine(0.5);
    return {
      aimX: lerp(fight.aimX, blades.aimX, push),
      aimZ: lerp(fight.aimZ, blades.aimZ, push),
      aimHeight: lerp(fight.aimHeight, 1.3, push),
      distance: fight.distance * (1 - 0.17 * this.push),
      bearing: fight.bearing - 0.12 * this.shoulder * this.push,
      height: lerp(fight.height, 1.75, push),
    };
  }

  /* low and close, from the foe's side: the hero stands over him on one side of the picture, his face to the camera,
     and the kneeling foe is near, low on the other, so neither hides the other */
  kneelRig(foe, state) {
    const { hero, foe: kneeling } = this.line;
    const choice = state.endInfo && state.endInfo.choice;
    const creep = state.scene === 'end' ? Math.min(1, state.sceneT / 6) : 0;
    const share = choice === 'spare' ? 0.6 * Math.min(1, 5 / Math.max(1, this.line.span)) : 0.6; // not far after him
    return {
      aimX: lerp(hero.x, kneeling.x, share),
      aimZ: lerp(hero.z, kneeling.z, share),
      aimHeight: 1.12 * foe.scale, // heads below the title, feet above the last line
      distance: lerp(5.2, 4.7, creep) * Math.max(1, foe.scale),
      bearing: this.bearingOver(KNEEL_TURN),
      height: choice === 'finish' ? 1.7 : 0.9,
    };
  }

  // the hero on one knee; the camera comes close, then rises slowly away from him
  fallenRig(sceneT, scene) {
    const { hero, heading } = this.line;
    const rise = scene === 'end' ? smoothstep(0, 5, sceneT) : 0;
    return {
      aimX: hero.x + Math.cos(heading) * 0.6,
      aimZ: hero.z + Math.sin(heading) * 0.6,
      aimHeight: 1.25, // both stand between the words at the top and those at the bottom
      distance: lerp(5.4, 6.6, rise),
      bearing: this.bearingOver(0.3),
      height: lerp(1.3, 2.9, rise),
    };
  }

  /* ---------- the push-in on a parry or a broken guard ---------- */

  notePushIn(state, realDt) {
    const { foe, slowT } = state;
    const isNew = foe.state !== this.lastFoeState && ['parried', 'broken'].includes(foe.state);
    this.lastFoeState = foe.state;
    if (isNew && state.scene === 'fight') this.pushHold = 0.35 + Math.max(0, slowT);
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
    for (const key of ['aimX', 'aimZ', 'aimHeight']) {
      rig[key] += (wanted[key] - rig[key]) * easeRate(rates.aim, realDt);
    }
    rig.distance += (wanted.distance - rig.distance) * easeRate(rates.distance, realDt);
    rig.height += (wanted.height - rig.height) * easeRate(rates.height, realDt);
    const swing = this.swingTo(wanted.bearing, rig, rig.distance) * easeRate(rates.bearing, realDt);
    rig.bearing += clamp(swing, -FASTEST_SWING * realDt, FASTEST_SWING * realDt);
  }

  // in quickly where a wall comes near, out again slowly
  easeShare(realDt) {
    const { rig } = this;
    const wanted = this.shareOfRoom(rig, rig.bearing, rig.distance);
    this.share += (wanted - this.share) * easeRate(wanted < this.share ? 10 : 3, realDt);
    const most = this.shareOfRoom(rig, rig.bearing, rig.distance, OVER_THE_EDGE);
    this.share = Math.min(this.share, most);
  }

  /* the share of `distance` the camera can go out along a bearing before it comes to the edge of its room, or `over`
     metres past it */
  shareOfRoom({ aimX, aimZ }, bearing, distance, over = 0) {
    const left = this.room.left - over;
    const right = this.room.right + over;
    const back = this.room.back - over;
    const front = this.room.front + over;
    const outX = Math.cos(bearing) * distance;
    const outZ = Math.sin(bearing) * distance;
    const shareX = outX > 0 ? (right - aimX) / outX : (left - aimX) / outX;
    const shareZ = outZ > 0 ? (front - aimZ) / outZ : (back - aimZ) / outZ;
    return clamp(Math.min(shareX, shareZ), 0, 1);
  }

  /* shake: the old painted shake, in pixels (up to about 14); it becomes a small jolt of the camera. Where a wall keeps
     the camera near, it looks from higher up and takes in more. */
  shotFromRig(shake = 0) {
    const { rig, room, time, share } = this;
    const away = rig.distance * share;
    const out = { x: Math.cos(rig.bearing), z: Math.sin(rig.bearing) };
    const breath = Math.sin(time * 0.9) * 0.06;
    const jolt = shake * 0.006;
    const joltAside = Math.sin(time * 61) * jolt;
    const joltUp = Math.sin(time * 47 + 2) * jolt;
    const height = rig.height + (1 - share) * 1.6 + Math.sin(time * 1.3 + 1) * 0.04;
    return {
      // (out.z, -out.x) points to the right in the picture
      position: new THREE.Vector3(
        rig.aimX + out.x * away + out.z * breath,
        clamp(height, LOWEST, room.top),
        rig.aimZ + out.z * away - out.x * breath,
      ),
      target: new THREE.Vector3(
        rig.aimX + out.z * joltAside,
        rig.aimHeight + joltUp,
        rig.aimZ - out.x * joltAside,
      ),
      view: VIEW + (1 - share) * TIGHT_VIEW,
    };
  }
}
