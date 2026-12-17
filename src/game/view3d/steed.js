/* The hero's horse while he is not riding it (3D only). H gets him off; the horse then waits where he left it. H again
   gets him back on if it is near, and whistles for it if it is not: it comes at a gallop, and stops beside him.

   While he is on foot the horse is one of World's people (npc 'steed', mounted and riderless) and has a ride of its own
   (npc.ride, see makeRide in riding.js). When he gets on, its ride becomes the hero's.

   He has no horse with him in the places he enters on foot (spec.onFoot), such as the towns by night. Everywhere else
   the story's scenes take him to be on horseback, so he is put back on his horse before each of them. */
import { sfx } from '../engine/core.js';
import { isFallenTreeAhead } from './leaping.js';
import { angleBetween, toMetres, toPixels } from './measure.js';
import { GALLOP, LOOSE_REINS, makeRide, reinsToward, updateRide } from './riding.js';

const BESIDE = 13; // map pixels from the middle of the horse to where the hero stands when he gets off
const NEAR = 42; // map pixels within which he can get on
const ROOM = 6; // map pixels that others keep clear of the horse
const FARTHEST_RUN = 60; // metres: from farther away it would take too long to come
const LONGEST_WAIT = 9; // seconds; then something is in its way
const COMES_FROM = [34, 26, 18]; // metres from the hero where it is put down, out of sight, to come from there
const COMES_FROM_ANGLES = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]; // radians from straight behind the camera
const TREE_AHEAD = 3.2; // metres: how near to a fallen tree it leaps over it
const HOOVES_HEARD = 35; // metres

export const Steed = {
  npc: null, // the horse in World, or null while the hero rides it
  isGettingOff: false, // has the hero reined in to get off?
  isCalled: false, // is it coming to his whistle?
  waited: 0, // seconds since he whistled

  // the hero has come into a region, where his horse is under him or out of the story
  reset() {
    this.npc = null;
    this.isGettingOff = false;
    this.isCalled = false;
  },
  // World has taken everyone off the map to put them there anew
  rejoin(world) {
    if (this.npc && !world.player.mounted) world.npcs.push(this.npc);
  },
  isNear(player) {
    return !!this.npc && Math.hypot(this.npc.x - player.x, this.npc.y - player.y) < NEAR;
  },

  /* ---------- every frame ---------- */
  // isAsked: was H pressed, with the hero free to act (control)?
  update(world, stage, isAsked, control, dt) {
    if (!world.player.mounted) {
      if (this.npc) this.updateLoose(world, stage, isAsked, control, dt);
      return;
    }
    if (this.npc) this.takeAway(world); // a scene has put him on horseback
    if (isAsked && !world.region.spec.onFoot) this.isGettingOff = true;
    if (!control) this.isGettingOff = false;
    const isStanding = Math.abs(stage.ride.speed) < 0.6 && stage.ride.leap === null;
    if (this.isGettingOff && isStanding) this.getOff(world, stage);
  },
  updateLoose(world, stage, isAsked, control, dt) {
    if (isAsked && this.isNear(world.player)) {
      this.getOn(world, stage);
      return;
    }
    if (isAsked) this.whistle(world, stage);
    this.move(world, stage, control, dt);
  },

  /* ---------- off and on ---------- */
  getOff(world, stage) {
    const { player } = world;
    const { x, y, ang } = player;
    this.npc = world.addNpc({
      id: 'steed',
      name: 'Your horse',
      look: player.look,
      x,
      y,
      ang,
      mounted: true,
      riderless: true,
      room: ROOM,
      ride: stage.ride,
    });
    this.isGettingOff = false;
    this.isCalled = false;
    player.mounted = false;
    player.vx = 0;
    player.vy = 0;
    // on its left side if he can, as riders do
    const sides = [-Math.PI / 2, Math.PI / 2, Math.PI];
    const isFree = side =>
      !world.blocked(
        x + Math.cos(ang + side) * BESIDE,
        y + Math.sin(ang + side) * BESIDE,
        6,
        this.npc,
      );
    const side = sides.find(isFree) ?? sides[0];
    player.x = x + Math.cos(ang + side) * BESIDE;
    player.y = y + Math.sin(ang + side) * BESIDE;
    stage.startWalking();
  },
  getOn(world, stage) {
    const { x, y, ang } = this.npc;
    Object.assign(world.player, { x, y, ang });
    this.mount(world, stage);
  },
  mount(world, stage) {
    stage.ride = this.npc.ride;
    stage.ride.speed = 0;
    world.player.mounted = true;
    this.takeAway(world);
  },
  // before a scene of the story: he is on horseback again, where he stands
  fetchForScene(world, stage) {
    if (this.npc && !world.player.mounted) this.mount(world, stage);
  },
  takeAway(world) {
    world.npcs = world.npcs.filter(npc => npc !== this.npc);
    this.reset();
  },

  /* ---------- the whistle ---------- */
  whistle(world, stage) {
    sfx('whistle');
    this.isCalled = true;
    this.waited = 0;
    const { player } = world;
    const distance = toMetres(Math.hypot(this.npc.x - player.x, this.npc.y - player.y));
    const isShut = !isWayClear(world, this.npc, player, this.npc);
    if (distance > FARTHEST_RUN || (isShut && !isInSight(stage, this.npc))) {
      this.bringNearer(world, stage);
    }
  },
  move(world, stage, control, dt) {
    const { npc } = this;
    const { player } = world;
    if (this.isCalled) this.waited += dt;
    if (this.waited > LONGEST_WAIT) this.bringNearer(world, stage);
    const isBlocked = (x, y, r, takesTrees) => world.blocked(x, y, r, npc, takesTrees);
    let reins = LOOSE_REINS;
    if (this.isCalled && control) {
      reins = reinsToward(npc.ride, npc, player);
      // it may have stood too near to a fallen tree to come to it at a canter
      reins.leap = reins.onward && isFallenTreeAhead(npc, TREE_AHEAD, isBlocked);
    }
    updateRide(npc.ride, npc, reins, stage.land, isBlocked, dt);
    npc.moving = npc.ride.speed > 0.3;
    if (this.isNear(player) && !npc.moving) this.isCalled = false;
    const distance = toMetres(Math.hypot(npc.x - player.x, npc.y - player.y));
    if (distance < HOOVES_HEARD) npc.ride.landed.forEach(leg => stage.landHoof(npc, npc.ride, leg));
  },
  /* Put the horse down out of sight, behind the camera, with nothing between it and the hero, so that it comes galloping
     from there. If there is no such place, it is simply beside him. */
  bringNearer(world, stage) {
    this.waited = 0;
    const { player } = world;
    const behind = stage.view.looking + Math.PI;
    const placesAt = distance =>
      COMES_FROM_ANGLES.map(angle => ({
        x: player.x + Math.cos(behind + angle) * distance,
        y: player.y + Math.sin(behind + angle) * distance,
      }));
    const isFree = place => isWayClear(world, place, player, this.npc);
    const farPlace = COMES_FROM.flatMap(metres => placesAt(toPixels(metres))).find(isFree);
    const besideHim = placesAt(NEAR - 8);
    const place = farPlace || besideHim.find(isFree) || besideHim[0];
    Object.assign(this.npc, place);
    this.npc.ang = Math.atan2(player.y - place.y, player.x - place.x);
    this.npc.ride = { ...makeRide(), strength: this.npc.ride.strength };
    this.npc.ride.speed = farPlace ? GALLOP * 0.8 : 0;
  },
};

// could a horse go straight from one map point to another? Fallen trees are no hindrance
function isWayClear(world, from, to, npc) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.ceil(length / 15);
  for (let i = 0; i < steps; i++) {
    const x = from.x + ((to.x - from.x) * i) / steps;
    const y = from.y + ((to.y - from.y) * i) / steps;
    if (world.blocked(x, y, 10, npc, true)) return false;
  }
  return true;
}

function isInSight(stage, npc) {
  const toHorse = Math.atan2(npc.y - stage.hero.y, npc.x - stage.hero.x);
  return Math.abs(angleBetween(stage.view.looking, toHorse)) < 0.9;
}
