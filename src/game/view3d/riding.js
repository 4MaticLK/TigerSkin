/* How the hero's horse is ridden in a 3D region. The horse has weight: it speeds up through its gaits, needs room to
   turn when it is fast, slows uphill and in water, leans into turns, bears away from trees by itself, and will not
   run into a river bank.

   Keys: W or up rides on, A and D (or left and right) steer, S or down reins in and then backs, Shift gallops. */
import { clamp, lerp } from '../engine/core.js';
import { footfalls, gaitAt } from './gaits.js';
import { easeRate, toPixels } from './measure.js';

// speeds in metres per second
export const CANTER = 8.5;
export const GALLOP = 15;
const BACKING = -1.4;
export const WADING = 3.6;

// how fast the speed changes, in metres per second per second
const SPUR_FROM_REST = 6;
const SPUR_AT_GALLOP = 2.8;
const REIN_IN = 12;
const COAST = 3.2; // with no key held, the horse slows by itself

// how fast it turns, in radians per second
const TURN_SLOW = 2.3;
const TURN_AT_GALLOP = 0.95;

const HORSE_RADIUS = 10; // map pixels kept clear around the horse's middle
const HIT_SPEED_KEPT = 0.25; // the share of its speed the horse keeps when it runs into something

export function makeRide() {
  return {
    speed: 0, // metres per second; negative when backing
    steer: 0, // -1 turning hard left, 1 hard right; eased toward the keys
    dodge: 0, // the side it turns to by itself to get past something: -1 left, 1 right, 0 when the way is clear
    lean: 0, // how far the horse leans into its turn, in radians
    climb: 0, // the slope of the ground under it, in radians
    phase: 0, // how far through its stride, counted in whole strides
    depth: 0, // how deep it stands in water, in metres
    landed: [], // the legs whose hooves came down this frame (see gaits.js)
  };
}

// what the keys ask for
export function readReins(down) {
  const left = down['a'] || down['arrowleft'] ? 1 : 0;
  const right = down['d'] || down['arrowright'] ? 1 : 0;
  return {
    onward: !!(down['w'] || down['arrowup']),
    reinIn: !!(down['s'] || down['arrowdown']),
    gallop: !!down['shift'],
    steer: right - left,
  };
}

// no hands on the reins: the horse comes to a stop (while a scene plays)
export const LOOSE_REINS = { onward: false, reinIn: true, gallop: false, steer: 0, mayBack: false };

/* Move the rider on by dt seconds. `player` has the map position x, y (pixels) and the heading ang (radians); `land`
   is the region's Land; `isBlocked(x, y, radius)` says whether something stands at a map point. */
export function updateRide(ride, player, reins, land, isBlocked, dt) {
  ride.depth = land.waterDepthAt(player.x, player.y);
  const grade = land.gradeAt(player.x, player.y, player.ang);
  ride.climb = lerp(ride.climb, Math.atan(grade), easeRate(8, dt));
  const isGoing = reins.onward || ride.speed > 3;
  const isShut = isGoing && lookAhead(ride, player, reins.steer, isBlocked);
  if (!isGoing) ride.dodge = 0;
  updateSpeed(ride, reins, grade, isShut, dt);
  updateHeading(ride, player, reins.steer, dt);
  moveOn(ride, player, isBlocked, dt);
  const before = ride.phase;
  ride.phase += (ride.speed / gaitAt(ride.speed).stride) * dt;
  ride.landed = ride.speed > 0.4 ? footfalls(gaitAt(ride.speed), before, ride.phase) : [];
}

function updateSpeed(ride, reins, grade, isShut, dt) {
  let goal = 0;
  if (reins.onward) goal = reins.gallop ? GALLOP : CANTER;
  else if (reins.reinIn && reins.mayBack !== false) goal = BACKING;
  goal *= 1 - clamp(grade * 1.1, -0.08, 0.5); // slower up a hill, a little faster down it
  if (ride.depth > 0.08) goal = clamp(goal, BACKING, WADING);
  if (isShut) goal = Math.min(goal, 0);
  let change = COAST;
  if (goal > ride.speed) change = lerp(SPUR_FROM_REST, SPUR_AT_GALLOP, ride.speed / GALLOP);
  else if (reins.reinIn) change = ride.speed > 0 ? REIN_IN : 2;
  else if (isShut || ride.depth > 0.08) change = REIN_IN;
  const step = change * dt;
  ride.speed += clamp(goal - ride.speed, -step, step);
}

/* Look a little way ahead, farther the faster the horse goes. When something is in the way the horse picks a side to
   turn to and keeps to it until the way is clear; the rider's own hand decides the side if he is steering. Returns
   true when there is no way on at all (a river bank, a wall of trees), and the horse should stop. */
function lookAhead(ride, player, steer, isBlocked) {
  const ahead = toPixels(1.6 + ride.speed * 0.42);
  const isClear = turn => {
    const angle = player.ang + turn;
    return [0.5, 1].every(share => {
      const x = player.x + Math.cos(angle) * ahead * share;
      const y = player.y + Math.sin(angle) * ahead * share;
      return !isBlocked(x, y, HORSE_RADIUS);
    });
  };
  if (isClear(0)) {
    ride.dodge = 0;
    return false;
  }
  // a slow horse may turn almost all the way aside, to follow a bank or go round a tent
  const turns = ride.speed < 3 ? [0.28, 0.55, 0.85, 1.2, 1.5] : [0.28, 0.55, 0.85];
  const side = ride.steer < 0 ? -1 : 1;
  const openings = turns.flatMap(turn => [turn * side, -turn * side]).filter(isClear);
  if (steer) ride.dodge = steer;
  else if (!ride.dodge) ride.dodge = openings.length ? Math.sign(openings[0]) : side;
  return openings.length === 0;
}

function updateHeading(ride, player, steer, dt) {
  const wanted = clamp(steer + ride.dodge * 0.85, -1, 1);
  ride.steer = lerp(ride.steer, wanted, easeRate(6, dt));
  const pace = clamp(Math.abs(ride.speed) / GALLOP, 0, 1);
  const turnRate = lerp(TURN_SLOW, TURN_AT_GALLOP, Math.sqrt(pace));
  player.ang += ride.steer * turnRate * dt;
  ride.lean = lerp(ride.lean, ride.steer * pace * 0.34, easeRate(5, dt));
}

// step forward; when something is in the way, slide round it and lose speed
function moveOn(ride, player, isBlocked, dt) {
  const step = toPixels(ride.speed) * dt;
  const turn = stepAround(player, player.ang, step, HORSE_RADIUS, isBlocked);
  if (turn === 0) return;
  const keptPerSecond = turn === null ? HIT_SPEED_KEPT ** 8 : 0.4;
  ride.speed *= keptPerSecond ** dt;
}

const SLIDES = [0.35, 0.7, 1.05, 1.4]; // radians to either side of the way wanted

/* Move someone `step` pixels along `angle`, or as near to that way as there is room: shorter the farther aside he
   has to go. Returns how far aside it was (0 when the way was free), or null when he could not move at all. */
export function stepAround(player, angle, step, radius, isBlocked) {
  // someone a story has put down too close to a thing must still be able to walk away from it
  const room = isBlocked(player.x, player.y, radius) ? 2 : radius;
  for (const turn of [0, ...SLIDES.flatMap(slide => [slide, -slide])]) {
    const share = Math.cos(turn);
    const x = player.x + Math.cos(angle + turn) * step * share;
    const y = player.y + Math.sin(angle + turn) * step * share;
    if (isBlocked(x, y, room)) continue;
    player.x = x;
    player.y = y;
    return turn;
  }
  return null;
}
