/* The camera of a 3D region. It takes one of four shots:
     ride   behind the rider, dropping lower and wider as the horse speeds up
     walk   closer and lower, behind a hero on foot; by night it stands higher and farther back, because the player has
            to read the guards' sight and the lamp light on the ground around him
     talk   from the side, with the hero and the person spoken to both in the picture
     focus  past the hero's shoulder, toward a place the story wants seen (World.focus), or someone there
   Each shot says where the camera would like to stand and look; changing shots glides from one to the other. The
   camera keeps out of houses, tents and cliffs: a new shot is turned to the side with the most room, the ride and walk
   shots swing aside when a wall is close behind the hero, and then the camera comes nearer until nothing solid
   stands between it and whoever it looks at. */
import * as THREE from 'three';
import { clamp, lerp } from '../engine/core.js';
import { angleBetween, easeRate, smoothstep, toMetres, toPixels } from './measure.js';
import { GALLOP, SURGE } from './riding.js';

const SECONDS_BETWEEN_SHOTS = 1.3;
const CLEARANCE = 0.9; // metres the camera keeps above the ground
const ROOM = 6; // map pixels the camera keeps from a wall
const BALCONY_ROOM = 20; // and once it is farther from the hero than HEAD_ROOM, where it stands as high as the balconies
const HEAD_ROOM = 2.5; // metres
const NEAREST = 1.5; // metres: the camera comes no closer than this to whoever it looks at
const GO_BACK = 2; // an easing rate: how calmly the camera stands back again once a wall is passed
const SWINGS = [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25]; // radians it may swing aside from behind the hero
const LEANS = [0, 0.45, -0.45, 0.9, -0.9]; // radians a talk or focus shot may be turned from where it is best

export class FollowCamera {
  constructor(land, width, height) {
    this.land = land;
    this.isNight = !!land.spec.pal.night;
    this.camera = new THREE.PerspectiveCamera(55, width / height, 0.2, 2000);
    this.heading = 0; // the way behind the hero, trailing his own heading, in map radians
    this.heroAt = { x: 0, z: 0 }; // where the hero stands in the scene, in metres
    this.swing = 0; // how far the camera has swung aside from there, to have room
    this.reach = 1; // the share of its distance the camera stands back, after keeping clear of walls
    this.shot = null; // the kind of shot now, with whom or what: 'ride', 'talk:rostevan', 'focus:1780,630'
    this.side = 1; // which side of a conversation the camera stands on
    this.lean = 0; // how far this talk or focus shot is turned, in radians
    this.glide = 1; // 0 as a new shot begins, 1 when the camera has arrived
    this.from = { position: new THREE.Vector3(), target: new THREE.Vector3(), view: 55 };
    this.now = { position: new THREE.Vector3(), target: new THREE.Vector3(), view: 55 };
  }

  // the way the camera looks behind the hero, in map radians: what W means to a walker
  get looking() {
    return this.heading + this.swing;
  }

  // stand behind the hero at once, with no glide
  snap(player) {
    this.heading = player.ang;
    this.swing = 0;
    this.shot = null; // swingAside then goes to the roomiest side at once
    this.reach = 1;
  }

  /* Move the camera on. motion is the hero's ride (riding.js) or walk (walking.js), with isWalking true for a walk;
     scene says what the story wants: { focus: {x, y} or null, subject: the npc to frame there or null, partner: an npc
     or null }; isBlocked(x, y, radius) says whether anything stands at a map point; isSolid(x, y, radius) whether a
     house, tent or cliff does. */
  update(player, motion, scene, isBlocked, isSolid, dt) {
    this.isBlocked = isBlocked;
    this.isSolid = isSolid;
    this.heroAt = { x: toMetres(player.x), z: toMetres(player.y) };
    this.followHeading(player, motion, dt);
    const wanted = this.wantedShot(player, motion, scene, dt);
    this.keepClear(wanted, dt);
    this.seeOverHills(wanted);
    this.glide = Math.min(1, this.glide + dt / SECONDS_BETWEEN_SHOTS);
    const share = smoothstep(0, 1, this.glide);
    this.now.position.lerpVectors(this.from.position, wanted.position, share);
    this.now.target.lerpVectors(this.from.target, wanted.target, share);
    this.now.view = lerp(this.from.view, wanted.view, share);
    this.place();
  }

  /* The shot for this moment: { position, target, view } and `anchor`, the point that must never be hidden. */
  wantedShot(player, motion, scene, dt) {
    if (scene.focus) {
      const { subject, focus } = scene;
      const isNew = this.changeShot(`focus:${focus.x},${focus.y}`);
      if (isNew && subject) this.subjectStart = { x: subject.x, y: subject.y };
      const makeShot = lean =>
        subject ? this.subjectShot(player, subject, lean) : this.focusShot(player, focus, lean);
      if (isNew) this.lean = this.roomiestLean(makeShot);
      return makeShot(this.lean);
    }
    if (scene.partner) {
      const isNew = this.changeShot(`talk:${scene.partner.id}`);
      if (isNew) this.chooseSide(player, scene.partner);
      return this.talkShot(player, scene.partner, this.side, this.lean);
    }
    const isSnapped = this.shot === null;
    this.changeShot(motion.isWalking ? 'walk' : 'ride');
    const makeShot = looking =>
      motion.isWalking ? this.walkShot(player, looking) : this.rideShot(player, motion, looking);
    this.swingAside(makeShot, isSnapped ? Infinity : dt);
    return makeShot(this.looking);
  }

  followHeading(player, motion, dt) {
    const turn = angleBetween(this.heading, player.ang + (motion.steer || 0) * 0.22);
    if (motion.isWalking) {
      /* The camera turns after a walker most when he goes across the picture, and not at all when he comes straight
         toward it, so S walks him toward the camera without it swinging round him. */
      const share = clamp(motion.speed / 2, 0, 1);
      const across = Math.sin(clamp(Math.abs(turn), 0, Math.PI));
      this.heading += Math.sign(turn) * across * share * 1.15 * dt;
      return;
    }
    this.heading += turn * easeRate(3.2, dt);
  }

  // remember where the last shot stood, to glide from there; true when the shot is new
  changeShot(shot) {
    if (shot === this.shot) return false;
    const isFirst = this.shot === null;
    this.shot = shot;
    this.reach = 1;
    this.glide = isFirst ? 1 : 0;
    this.from.position.copy(this.now.position);
    this.from.target.copy(this.now.target);
    this.from.view = this.now.view;
    return true;
  }

  // does someone at this point in the scene stand between the camera and the hero, or right before the lens?
  isBeforeHero(point) {
    const { position } = this.camera;
    const hero = this.heroAt;
    const toHero = { x: hero.x - position.x, z: hero.z - position.z };
    const length = Math.hypot(toHero.x, toHero.z) || 1;
    const dx = point.x - position.x;
    const dz = point.z - position.z;
    const along = (dx * toHero.x + dz * toHero.z) / length;
    const aside = Math.abs(dx * toHero.z - dz * toHero.x) / length;
    return along > -1.5 && along < length - 1.2 && aside < 1.3;
  }

  /* ---------- room for the camera ---------- */
  // the share of the way from `anchor` to `position` (points in the scene) that no house, tent or cliff cuts off
  clearShare(anchor, position) {
    const length = Math.hypot(position.x - anchor.x, position.z - anchor.z);
    const steps = Math.ceil(length / 0.4);
    for (let i = 1; i <= steps; i++) {
      const share = i / steps;
      const x = toPixels(lerp(anchor.x, position.x, share));
      const y = toPixels(lerp(anchor.z, position.z, share));
      const room = share * length > HEAD_ROOM ? BALCONY_ROOM : ROOM;
      if (this.isSolid(x, y, room)) return (i - 1) / steps;
    }
    return 1;
  }

  // ease round the hero to where there is room behind him (at once if dt is Infinity); straight behind is best, and a small swing next
  swingAside(makeShot, dt) {
    const shareAt = swing => {
      const { anchor, position } = makeShot(this.heading + swing);
      return this.clearShare(anchor, position);
    };
    let best = 0;
    let bestScore = -Infinity;
    for (const swing of SWINGS) {
      const isOnThisSide = swing * this.swing > 0 ? 0.08 : 0; // do not change sides for nothing
      const score = Math.min(shareAt(swing), 0.9) - Math.abs(swing) * 0.22 + isOnThisSide;
      if (score > bestScore) {
        bestScore = score;
        best = swing;
      }
      if (swing === 0 && score >= 0.9) break;
    }
    this.swing = lerp(this.swing, best, easeRate(1.8, dt));
  }

  // how far a talk or focus shot should be turned so that the most of it is clear
  roomiestLean(makeShot) {
    const scoreOf = lean => {
      const { anchor, position } = makeShot(lean);
      return this.clearShare(anchor, position) - Math.abs(lean) * 0.2;
    };
    return LEANS.reduce((best, lean) => (scoreOf(lean) > scoreOf(best) ? lean : best), 0);
  }

  /* Come in toward the anchor when something solid is in between: at once, so the camera is never seen inside a wall,
     and back out slowly, so it does not shake along a row of houses. The nearer it is, the higher it stands, to
     look down past the hero instead of into his back. */
  keepClear(shot, dt) {
    const { anchor, position, target } = shot;
    const clear = this.clearShare(anchor, position);
    if (clear < this.reach) this.reach = clear;
    else this.reach = lerp(this.reach, clear, easeRate(GO_BACK, dt));
    if (this.reach > 0.999) return;
    const length = anchor.distanceTo(position);
    const share = clamp(Math.max(this.reach, NEAREST / length), 0, 1);
    const near = 1 - share;
    position.lerpVectors(anchor, position, share);
    position.y += near * near * 1.6;
    target.lerp(anchor, near * 0.7);
  }

  // rise until the ground between the camera and its anchor no longer hides it
  seeOverHills({ anchor, position }) {
    for (const share of [0.25, 0.5, 0.75]) {
      const x = toPixels(lerp(anchor.x, position.x, share));
      const y = toPixels(lerp(anchor.z, position.z, share));
      const needed = this.land.heightAt(x, y) + 0.5;
      const height = lerp(anchor.y, position.y, share);
      if (height < needed) position.y += (needed - height) / share;
    }
  }

  place() {
    const { position, target, view } = this.now;
    const ground = this.land.heightAt(toPixels(position.x), toPixels(position.z));
    position.y = Math.max(position.y, ground + CLEARANCE);
    this.camera.position.copy(position);
    this.camera.lookAt(target);
    if (this.camera.fov !== view) {
      this.camera.fov = view;
      this.camera.updateProjectionMatrix();
    }
    this.camera.updateMatrixWorld();
  }

  /* ---------- the shots ---------- */
  // a point in the scene: metres along and to the side of a map position, and above the ground there
  pointFrom(mapPoint, angle, along, aside, height) {
    const x = toMetres(mapPoint.x) + Math.cos(angle) * along - Math.sin(angle) * aside;
    const z = toMetres(mapPoint.y) + Math.sin(angle) * along + Math.cos(angle) * aside;
    const ground = this.land.heightAt(mapPoint.x, mapPoint.y);
    return new THREE.Vector3(x, ground + height, z);
  }

  rideShot(player, ride, looking) {
    const pace = clamp(ride.speed / GALLOP, 0, 1);
    const surge = clamp((ride.speed - GALLOP) / (SURGE - GALLOP), 0, 1); // the picture widens when he spurs
    const behind = lerp(6.4, 8.2, pace);
    return {
      anchor: this.pointFrom(player, looking, 0, 0, 2.2),
      position: this.pointFrom(player, looking, -behind, 0, lerp(3.2, 2.75, pace)),
      target: this.pointFrom(player, looking, lerp(5, 8, pace), 0, lerp(1.75, 1.7, pace)),
      view: lerp(54, 69, pace * pace) + surge * 7,
    };
  }

  walkShot(player, looking) {
    const anchor = this.pointFrom(player, looking, 0, 0, 1.5);
    if (this.isNight) {
      return {
        anchor,
        position: this.pointFrom(player, looking, -7, 0, 5.6),
        target: this.pointFrom(player, looking, 4.5, 0, 0.6),
        view: 58,
      };
    }
    return {
      anchor,
      position: this.pointFrom(player, looking, -4.8, 0, 2.6),
      target: this.pointFrom(player, looking, 3, 0, 1.35),
      view: 54,
    };
  }

  // both speakers stand in the upper part of the picture, above the dialogue box
  talkShot(player, partner, side, lean) {
    const { middle, angle, gap } = this.between(player, partner);
    const away = 4.4 + gap * 0.75;
    const turned = angle + lean;
    return {
      anchor: this.pointFrom(middle, turned, 0, 0, 1.4),
      position: this.pointFrom(middle, turned, -gap * 0.32, side * away, 2.3),
      target: this.pointFrom(middle, turned, 0, 0, 0.85),
      view: 46,
    };
  }

  between(player, partner) {
    const middle = { x: (player.x + partner.x) / 2, y: (player.y + partner.y) / 2 };
    const angle = Math.atan2(partner.y - player.y, partner.x - player.x);
    const gap = toMetres(Math.hypot(partner.x - player.x, partner.y - player.y));
    return { middle, angle, gap };
  }

  /* The side of a conversation, and the turn of the shot, with the most room: no wall or tent in the way, no tree or
     bystander in front, and if there is a choice, the side the camera is already on. */
  chooseSide(player, partner) {
    let bestScore = -Infinity;
    for (const side of [1, -1]) {
      for (const lean of LEANS) {
        const { anchor, position } = this.talkShot(player, partner, side, lean);
        const isBehindSomething = [1, 0.75, 0.5].some(share => {
          const x = toPixels(lerp(anchor.x, position.x, share));
          const y = toPixels(lerp(anchor.z, position.z, share));
          return this.isBlocked(x, y, 4);
        });
        const travel = this.now.position.distanceTo(position);
        const score =
          this.clearShare(anchor, position) * 2 -
          (isBehindSomething ? 0.8 : 0) -
          Math.abs(lean) * 0.3 -
          Math.min(travel, 20) * 0.02;
        if (score <= bestScore) continue;
        bestScore = score;
        this.side = side;
        this.lean = lean;
      }
    }
  }

  /* A long lens on one person, from the rider's side and a little to the left, so that whoever walks up to them from
     the rider's side is in the picture too. The camera stays where it is and turns to follow them, and rises to look
     over the hills as they go farther away. */
  subjectShot(player, subject, lean) {
    const start = this.subjectStart;
    const gone = toMetres(Math.hypot(subject.x - start.x, subject.y - start.y));
    const angle = Math.atan2(start.y - player.y, start.x - player.x) + lean;
    return {
      anchor: this.pointFrom(start, angle, 0, 0, 1.4),
      position: this.pointFrom(start, angle, -10.5, -4.6, 1.9 + gone * 0.2),
      target: this.pointFrom(subject, angle, 0, 0, 0.7),
      view: 31,
    };
  }

  // a long lens, from behind the rider and a little above
  focusShot(player, focus, lean) {
    const angle = Math.atan2(focus.y - player.y, focus.x - player.x) + lean;
    const distance = toMetres(Math.hypot(focus.x - player.x, focus.y - player.y));
    const back = clamp(distance - 3, 7, 12);
    return {
      anchor: this.pointFrom(focus, angle, 0, 0, 1.4),
      position: this.pointFrom(focus, angle, -back, 2.2, 3.4),
      target: this.pointFrom(focus, angle, 5, 0, 0.4),
      view: 34,
    };
  }
}
