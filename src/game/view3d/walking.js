/* How the hero walks in a 3D region when he is on foot. The keys point the way relative to the camera: W away from
   it, S toward it, A and D to the sides. He turns quickly toward that way and walks on, easing in and out of his
   stride, and slides along whatever is in his way. Shift makes him creep (slower; at night the guards see him less).
   Why he walks at 4.5 metres a second, and creeps at 2.5, is explained in pace.js. */
import { clamp, lerp } from '../engine/core.js';
import { angleBetween, easeRate, toMetres, toPixels } from './measure.js';
import { stepAround } from './riding.js';

const MAP_WALK = 125; // map pixels a second, as in World.moveOnMap
const MAP_CREEP = 70;
export const FOOT_SCALE = 0.36; // the share of the map's speeds that everyone on foot keeps in 3D
/* The share in a region with guards on their rounds (spec.watched). Creeping past guards at 0.36 took nearly three
   times as long as on the flat map, so there everyone (the guards too, so the risk of each second is the same) goes
   this much faster. */
export const WATCHED_FOOT_SCALE = 0.5;
const WALKING = toMetres(MAP_WALK); // metres a second at a share of 1; updateWalk multiplies by the region's share
const CREEPING = toMetres(MAP_CREEP);

const SPEED_UP = 14; // metres per second per second
const SLOW_DOWN = 18;
const TURN_RATE = 11; // how quickly he turns toward the way the keys point (an easing rate, per second)
const BODY_RADIUS = 18; // map pixels kept clear around him, as on the top-down map

export function makeWalk() {
  return {
    speed: 0, // metres per second
    heading: 0, // the way the keys point, in map radians
    crouch: 0, // 0 upright, 1 bent low to creep; eased
  };
}

// what the keys ask for: forward and aside are -1, 0 or 1
export function readSteps(down) {
  const forward = (down['w'] || down['arrowup'] ? 1 : 0) - (down['s'] || down['arrowdown'] ? 1 : 0);
  const aside =
    (down['d'] || down['arrowright'] ? 1 : 0) - (down['a'] || down['arrowleft'] ? 1 : 0);
  return { forward, aside, creep: !!down['shift'] };
}

export const STAND_STILL = { forward: 0, aside: 0, creep: false };

/* Move the walker on by dt seconds. `player` has the map position x, y (pixels) and the heading ang (radians);
   cameraHeading is the way the camera looks, in map radians; isBlocked(x, y, radius) says whether something stands
   at a map point; footScale is the share of the map's speeds kept on foot in this region (FOOT_SCALE or
   WATCHED_FOOT_SCALE). */
export function updateWalk(walk, player, steps, cameraHeading, isBlocked, footScale, dt) {
  const isAsked = steps.forward !== 0 || steps.aside !== 0;
  let goal = 0;
  if (isAsked) {
    // away from the camera is cameraHeading; its right-hand side is a quarter turn clockwise on the map
    walk.heading = cameraHeading + Math.atan2(steps.aside, steps.forward);
    player.ang += angleBetween(player.ang, walk.heading) * easeRate(TURN_RATE, dt);
    goal = (steps.creep ? CREEPING : WALKING) * footScale;
    // he does not stride off while still turning round
    const facing = Math.cos(angleBetween(player.ang, walk.heading));
    goal *= clamp(facing * 1.4, 0.15, 1);
  }
  walk.crouch = lerp(walk.crouch, steps.creep ? 1 : 0, easeRate(8, dt));
  const step = (goal > walk.speed ? SPEED_UP : SLOW_DOWN) * dt;
  walk.speed += clamp(goal - walk.speed, -step, step);
  stepOn(walk, player, isBlocked, dt);
  player.moving = walk.speed > 0.3;
}

function stepOn(walk, player, isBlocked, dt) {
  const step = toPixels(walk.speed) * dt;
  if (step === 0) return;
  const turn = stepAround(player, player.ang, step, BODY_RADIUS, isBlocked);
  if (turn === null) walk.speed *= 0.5;
}
