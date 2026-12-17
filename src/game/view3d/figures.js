/* The figures of a 3D region: one model for each person, horse, deer or great cat in World, kept in step with its
   entry there. World moves them in map pixels; a figure only follows, and works out its own pace from how far its
   entity moved. People may lie down (npc.pose 'lie': sleepers, the fallen), weep on a stone (npc.weeping), carry a
   torch on their rounds (npc.patrol), or ride (npc.mounted, with no rider when npc.riderless). */
import * as THREE from 'three';
import { lerp } from '../engine/core.js';
import { Deer, Horse } from './animals.js';
import { Script } from '../engine/script.js';
import { BeastFigure } from './beastFigure.js';
import { climbHeight, leapHeight, leapOfOther } from './leaping.js';
import { angleBetween, easeRate, toMetres } from './measure.js';
import { Person } from './people.js';
import { makeSeatStone } from './props/camp.js';
import { SURGE } from './riding.js';
import { makeTears, makeTorch } from './carried.js';

const REIN_COLOR = '#3a2014';
const LYING_LIFT = 0.16; // metres from the ground to the back of someone lying down

// the right figure for someone in World
export function makeFigure(entity, isDeer) {
  if (isDeer) return new DeerFigure(entity);
  if (entity.look && entity.look.beast) return new CatFigure(entity);
  return new PersonFigure(entity);
}

/* ---------- what every figure does ---------- */
class Figure {
  constructor() {
    this.root = new THREE.Group();
    this.speed = 0; // metres per second, measured from how far the entity moved
    this.veer = 0; // how fast it is turning to the right, in radians per second
    this.lastX = 0;
    this.lastY = 0;
    this.lastHeading = 0;
    this.clearness = 1;
  }

  // follow the entity's place and heading, and work out how fast it is going
  follow(entity, stage, dt) {
    const moved = toMetres(Math.hypot(entity.x - this.lastX, entity.y - this.lastY));
    const measured = dt > 0 ? Math.min(moved / dt, SURGE) : 0;
    this.speed = lerp(this.speed, measured, easeRate(7, dt));
    this.veer = dt > 0 ? angleBetween(this.lastHeading, entity.ang) / dt : 0;
    this.lastX = entity.x;
    this.lastY = entity.y;
    this.lastHeading = entity.ang;
    const height = stage.land.heightAt(entity.x, entity.y);
    this.root.position.set(toMetres(entity.x), height, toMetres(entity.y));
    this.root.rotation.y = -entity.ang;
    this.show((entity.alpha ?? 1) * this.clearShare(entity, stage, dt));
  }

  // dissolve the figure; share is 0 (gone) to 1
  show(share) {
    this.root.visible = share > 0.02;
    this.model.materials.setFade(share);
  }

  // someone who comes between the camera and the hero turns half clear, so the hero can always be seen
  clearShare(entity, stage, dt) {
    const isInTheWay =
      entity !== stage.hero && !Script.active && stage.view.isBeforeHero(this.root.position);
    this.clearness = lerp(this.clearness, isInTheWay ? 0.25 : 1, easeRate(8, dt));
    return this.clearness;
  }

  remove(scene) {
    scene.remove(this.root);
    this.model.dispose();
  }
}

class DeerFigure extends Figure {
  constructor(deer) {
    super();
    this.model = new Deer({ antlers: deer.antlers });
    this.root = this.model.root;
  }

  stillFits() {
    return true;
  }

  update(deer, stage, isHero, dt) {
    this.follow(deer, stage, dt);
    const isAlarmed = deer.flee > 0;
    this.model.alertness = lerp(this.model.alertness, isAlarmed ? 1 : 0, easeRate(5, dt));
    this.model.pose(this.speed, stage.time.value, dt);
  }
}

// a lion or panther in its lair, or one of the hunt's cats; it lies on its side once it is dead (pose 'lie')
class CatFigure extends Figure {
  constructor(entity) {
    super();
    this.look = entity.look;
    this.model = new BeastFigure(entity.look);
    this.root = this.model.root;
  }

  stillFits(entity) {
    return this.look === entity.look;
  }

  update(entity, stage, isHero, dt) {
    this.follow(entity, stage, dt);
    this.model.prowl(this.speed, stage.time.value, dt, entity.pose === 'lie');
  }
}

/* ---------- people ---------- */
class PersonFigure extends Figure {
  constructor(entity) {
    super();
    this.look = entity.look;
    this.isMounted = !!entity.mounted;
    this.isWeeping = !!entity.weeping;
    this.isLying = entity.pose === 'lie';
    this.hasTorch = !!entity.patrol;
    if (this.isMounted) this.makeHorse(entity);
    else this.makeWalker();
  }

  makeHorse(entity) {
    const look = this.look;
    const coat = entity.horse || look.horse || '#7a5030';
    this.model = new Horse(coat, { cloth: look.sash || look.trim, trim: '#d9a441' });
    this.root = this.model.root;
    if (!entity.riderless) this.addRider(look);
  }

  makeWalker() {
    this.model = new Person(this.look, { sitting: this.isWeeping });
    if (this.isLying) {
      // the body lies on its back with its head behind the place it stands for; the root still turns it
      this.root = new THREE.Group();
      this.model.root.rotation.z = Math.PI / 2;
      this.model.root.position.set(0.85, LYING_LIFT, 0);
      this.root.add(this.model.root);
    } else {
      this.root = this.model.root;
    }
    if (this.isWeeping) {
      this.root.add(makeSeatStone());
      this.tears = makeTears();
      this.root.add(this.tears);
    }
    if (this.hasTorch) {
      this.torch = makeTorch();
      this.root.add(this.torch);
    }
  }

  addRider(look) {
    this.rider = new Person(look, { riding: true, bow: !look.dress });
    this.model.seat.add(this.rider.root);
    const rein = new THREE.CylinderGeometry(0.008, 0.008, 1, 5);
    rein.rotateZ(Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({ color: REIN_COLOR });
    this.reins = this.rider.arms.map(() => {
      const mesh = new THREE.Mesh(rein, material);
      this.root.add(mesh);
      return mesh;
    });
  }

  show(share) {
    super.show(share);
    if (this.rider) this.rider.materials.setFade(share);
  }

  remove(scene) {
    super.remove(scene);
    if (!this.rider) return;
    this.rider.dispose();
    const [rein] = this.reins; // both reins share one shape and one material
    rein.geometry.dispose();
    rein.material.dispose();
  }

  stillFits(entity) {
    return (
      this.look === entity.look &&
      this.isMounted === !!entity.mounted &&
      this.isWeeping === !!entity.weeping &&
      this.isLying === (entity.pose === 'lie') &&
      this.hasTorch === !!entity.patrol
    );
  }

  update(entity, stage, isHero, dt) {
    this.follow(entity, stage, dt);
    const time = stage.time.value;
    if (this.isMounted) {
      this.updateRider(entity, stage, isHero, dt);
      return;
    }
    this.root.position.y += climbHeight(entity, stage.fallenTrees);
    if (this.isWeeping) {
      this.model.grieve(time);
      this.tears.userData.update(time);
    } else if (this.isLying) {
      this.model.walk(0, time, dt);
    } else {
      const crouch = isHero ? stage.walk.crouch : 0;
      this.model.walk(this.speed, time, dt, { crouch, veer: this.veer });
    }
    if (this.torch) this.holdTorch(time);
  }

  updateRider(entity, stage, isHero, dt) {
    const time = stage.time.value;
    const grade = stage.land.gradeAt(entity.x, entity.y, entity.ang);
    /* Only the hero's horse has a ride that says how it moves, under him or waiting for him (steed.js). All others are
       led: the story moves them, and they step by how far they were moved. So is his own when a scene moves it. */
    const ownRide = isHero ? stage.ride : entity.ride;
    const isLed = !ownRide || (Math.abs(ownRide.speed) < 0.2 && this.speed > 0.3);
    const leap = isLed ? leapOfOther(entity, stage.fallenTrees, this.speed) : null;
    const led = { lean: 0, climb: Math.atan(grade), phase: null, steer: 0, leap };
    const ride = isLed ? led : ownRide;
    if (ride.leap !== null) this.root.position.y += leapHeight(ride.leap);
    const speed = isLed ? this.speed : ownRide.speed;
    this.model.pose(speed, time, dt, ride);
    if (!this.rider) return;
    this.rider.ride(speed, time, this.model.phase * Math.PI * 2, ride.steer);
    this.holdReins();
  }

  // the right arm is raised a little to hold the torch out before him; the torch itself stays upright
  holdTorch(time) {
    const arm = this.model.arms[1];
    arm.shoulder.rotation.set(0.15, 0, 0.55 + Math.sin(time * 1.7) * 0.03);
    arm.elbow.rotation.z = 0.95;
    this.root.updateMatrixWorld(true);
    const hand = new THREE.Vector3().setFromMatrixPosition(arm.palm.matrixWorld);
    this.torch.position.copy(this.root.worldToLocal(hand));
    this.torch.userData.update(time);
  }

  // stretch each rein from the horse's bit to the rider's hand
  holdReins() {
    this.root.updateMatrixWorld(true);
    const toRoot = this.root.matrixWorld.clone().invert();
    const bit = new THREE.Vector3().setFromMatrixPosition(this.model.bit.matrixWorld);
    bit.applyMatrix4(toRoot);
    this.rider.arms.forEach((arm, i) => {
      const hand = new THREE.Vector3().setFromMatrixPosition(arm.palm.matrixWorld);
      hand.applyMatrix4(toRoot);
      const start = bit.clone();
      start.z += arm.side * 0.08;
      const rein = this.reins[i];
      rein.position.copy(start).lerp(hand, 0.5);
      rein.scale.x = start.distanceTo(hand);
      const along = hand.sub(start).normalize();
      rein.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), along);
    });
  }
}
