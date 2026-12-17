/* The ground of a duel: where the two fighters stand, which way each of them faces, and how they move over it.

   A fighter's place is x along the stage and z across it (+z toward the side that scenes are seen from), both in stage
   pixels, 100 to the metre. His heading is the way he faces, in radians: 0 along +x, a quarter turn (PI / 2) along +z.
   In the painted version of the game, without 3D, the ground is only a line: z stays 0, and a heading is 0 or PI. */
import { angleBetween } from '../view3d/measure.js';
import { W, clamp } from './core.js';

const PIXELS_PER_METRE = 100;

// the painted stage: one line from edge to edge
export const THE_LINE = { left: 70, right: W - 70, back: 0, front: 0, isLine: true };

// the part of a 3D set the fighters may use (StageSet.fightRoom, in metres from the middle of the stage)
export const groundOf = ({ left, right, back, front }) => ({
  left: W / 2 + left * PIXELS_PER_METRE,
  right: W / 2 + right * PIXELS_PER_METRE,
  back: back * PIXELS_PER_METRE,
  front: front * PIXELS_PER_METRE,
  isLine: false,
});

/* ---------- where they are to each other ---------- */

export const gapBetween = (fighter, other) => Math.hypot(other.x - fighter.x, other.z - fighter.z);

export const headingTo = (fighter, other) => Math.atan2(other.z - fighter.z, other.x - fighter.x);

// how far the other is from straight ahead of him, in radians: 0 before him, PI behind him
export const angleOff = (fighter, other) =>
  Math.abs(angleBetween(fighter.heading, headingTo(fighter, other)));

/* ---------- turning ---------- */

// facing is for the painted version, which knows only left and right
export function face(fighter, heading) {
  fighter.heading = heading;
  fighter.facing = Math.cos(heading) < 0 ? -1 : 1;
}

// turn him toward the other by at most `mostTurn` radians
export function turnToward(fighter, other, mostTurn) {
  const turn = angleBetween(fighter.heading, headingTo(fighter, other));
  face(fighter, fighter.heading + clamp(turn, -mostTurn, mostTurn));
}

/* ---------- moving; speeds are in pixels a second ---------- */

// send him along a heading, by default the way he faces; a negative speed drives him back
export function push(fighter, speed, heading = fighter.heading) {
  fighter.vx = Math.cos(heading) * speed;
  fighter.vz = Math.sin(heading) * speed;
}

// steps: `ahead` the way he faces and `aside` to his right, without turning
export function goAlong(fighter, ahead, aside) {
  const cos = Math.cos(fighter.heading);
  const sin = Math.sin(fighter.heading);
  fighter.vx = cos * ahead - sin * aside;
  fighter.vz = sin * ahead + cos * aside;
}

// he slides on, slower and slower: share is how much of his speed is left after a second
export function slide(fighter, share, dt) {
  const left = Math.pow(share, dt);
  fighter.vx *= left;
  fighter.vz *= left;
}

// how fast he is being driven back from the way he faces
export const speedBack = ({ vx, vz, heading }) =>
  -(vx * Math.cos(heading) + vz * Math.sin(heading));

// move him on; returns true if the edge of the ground stopped him
export function moveOn(fighter, ground, dt) {
  const x = fighter.x + fighter.vx * dt;
  const z = fighter.z + fighter.vz * dt;
  return putAt(fighter, x, z, ground);
}

function putAt(fighter, x, z, ground) {
  fighter.x = clamp(x, ground.left, ground.right);
  fighter.z = clamp(z, ground.back, ground.front);
  return fighter.x !== x || fighter.z !== z;
}

/* Two who stand inside each other ease apart, at most `most` pixels in all. `share` is how much of that the first one
   moves (0 to 1): all of it when it is he who walks into the other. */
export function easeApart(fighter, other, room, ground, { most, share = 0.5 }) {
  const gap = gapBetween(fighter, other);
  const distance = Math.min(room - gap, most);
  if (distance <= 0) return;
  // on the very same spot there is no way between them: then they part along the way he faces
  const heading = gap > 0.01 ? headingTo(fighter, other) : fighter.heading;
  const shift = (who, length) =>
    putAt(who, who.x + Math.cos(heading) * length, who.z + Math.sin(heading) * length, ground);
  shift(fighter, -distance * share);
  shift(other, distance * (1 - share));
}
