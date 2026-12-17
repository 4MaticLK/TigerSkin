/* How a horse leaps over the fallen trees that lie across the roads (they are laid in engine/fallenTrees.js).

   Space leaps, whenever the hero's horse goes forward; a slow horse springs ahead as it takes off. A horse that comes to
   a fallen tree at a canter takes it even if the rider forgets, but then it loses speed on landing; a leap he asked for
   himself costs no speed and gives the horse back some of its strength. Reined in (S), it stops or goes round instead.

   A leap is told by its share: 0 as the horse leaves the ground, 1 as it lands, null while it is on the ground. */
import { clamp, lerp } from '../engine/core.js';
import { smoothstep, toPixels } from './measure.js';

export const LEAP_FROM = 6; // metres per second: the slowest a horse flies, and leaps without being asked
const LEAP_SECONDS = 0.78;
const LEAP_HEIGHT = 0.95; // metres
const LEAP_TILT = 0.26; // radians the horse points up as it takes off, and down as it lands
const LEAP_REWARD = 1 / 3; // the share of its strength the horse regains for a leap over a tree that was asked for
const SPEED_KEPT = 0.7; // the share of its speed it keeps when it had to leap by itself
const TREE_FEEL = 4; // map pixels: how near a point must be to a fallen tree to count as in it
const TRUNK_HEIGHT = 0.52; // metres
const OTHERS_REACH = 3.2; // metres before and after a fallen tree that other riders are in the air
const OTHERS_LEAP_FROM = 3; // metres per second

// how high the horse is above the ground, in metres
export const leapHeight = share => 4 * LEAP_HEIGHT * share * (1 - share);

// how far it points up (down if negative), in radians
export const leapTilt = share => Math.cos(share * Math.PI) * LEAP_TILT;

/* Is there a fallen tree, and nothing worse, at a map point? isBlocked(x, y, radius, takesTrees) says whether something
   stands there; with takesTrees it overlooks fallen trees. */
export function isFallenTreeAt(isBlocked, x, y) {
  return isBlocked(x, y, TREE_FEEL, false) && !isBlocked(x, y, TREE_FEEL, true);
}

/* Take off, fly on and land. `ride` is the horse's (makeRide in riding.js), `reins` what the rider asks for. Returns
   true in the frame in which the horse lands. */
export function updateLeap(ride, player, reins, isBlocked, dt) {
  if (ride.leap === null) {
    takeOff(ride, player, reins, isBlocked);
    return false;
  }
  if (isFallenTreeAt(isBlocked, player.x, player.y)) ride.hasCrossedTree = true;
  ride.leap += dt / LEAP_SECONDS;
  if (ride.leap < 1) return false;
  ride.leap = null;
  if (!ride.isLeapAsked) ride.speed *= SPEED_KEPT;
  else if (ride.hasCrossedTree) ride.strength = Math.min(1, ride.strength + LEAP_REWARD);
  return true;
}

function takeOff(ride, player, reins, isBlocked) {
  if (ride.depth > 0.08) return;
  const isAsked = !!reins.leap && (reins.onward || ride.speed > 2);
  const isAtCanter = ride.speed >= LEAP_FROM && !reins.reinIn;
  // it has to leave the ground farther from the tree the faster it goes
  const mustLeap = isAtCanter && isFallenTreeAhead(player, 0.8 + ride.speed * 0.17, isBlocked);
  if (!isAsked && !mustLeap) return;
  ride.leap = 0;
  ride.speed = Math.max(ride.speed, LEAP_FROM);
  ride.isLeapAsked = isAsked;
  ride.hasCrossedTree = false;
}

// does a fallen tree lie straight ahead of a horse, within some metres?
export function isFallenTreeAhead(horse, metres, isBlocked) {
  return [1 / 3, 2 / 3, 1].some(share => {
    const ahead = toPixels(metres) * share;
    const x = horse.x + Math.cos(horse.ang) * ahead;
    const y = horse.y + Math.sin(horse.ang) * ahead;
    return isFallenTreeAt(isBlocked, x, y);
  });
}

// how far someone is from the middle of a fallen tree, in map pixels along its trunk and at right angles to it
function placeAtTree(entity, tree) {
  const dx = entity.x - tree.x;
  const dy = entity.y - tree.y;
  return {
    alongTrunk: dx * Math.cos(tree.ang) + dy * Math.sin(tree.ang),
    acrossTrunk: dy * Math.cos(tree.ang) - dx * Math.sin(tree.ang),
  };
}

// how high above the ground the feet of someone are who climbs over a fallen tree, in metres
export function climbHeight(entity, trees) {
  const heights = trees.map(tree => {
    const { alongTrunk, acrossTrunk } = placeAtTree(entity, tree);
    if (Math.abs(alongTrunk) > tree.length / 2) return 0;
    return TRUNK_HEIGHT * (1 - smoothstep(2, 9, Math.abs(acrossTrunk)));
  });
  return Math.max(0, ...heights);
}

/* The share of a leap for a horse that the story moves, which goes straight on through a fallen tree: worked out from
   where it is, so that it is highest right over the trunk. null when it is nowhere near one. `trees` are the region's
   fallen trees, speed is in metres per second. */
export function leapOfOther(entity, trees, speed) {
  if (speed < OTHERS_LEAP_FROM) return null;
  const reach = toPixels(OTHERS_REACH);
  for (const tree of trees) {
    const { alongTrunk, acrossTrunk } = placeAtTree(entity, tree);
    if (Math.abs(alongTrunk) > tree.length / 2 || Math.abs(acrossTrunk) > reach) continue;
    const heading = Math.sin(entity.ang - tree.ang); // how squarely it comes at the trunk, and from which side
    if (Math.abs(heading) < 0.3) continue;
    return clamp(0.5 + (acrossTrunk * Math.sign(heading)) / (2 * reach), 0, 1);
  }
  return null;
}

/* Where a foot is in a leap, from its hip, as footAt in gaits.js gives it for a step: the forelegs are folded under the
   chest, the hind legs trail and then swing under the body to land. */
function leapingFoot(isFore, share) {
  if (isFore) return { forward: lerp(0.35, 0.5, share), up: 0.42, swing: 0.5 };
  return { forward: lerp(-0.6, 0.15, share), up: 0.3, swing: 0.35 };
}

// the same, blended out of the last step as the horse leaves the ground and into the next as it lands
export function footInLeap(step, isFore, share) {
  const flying = smoothstep(0, 0.18, share) * (1 - smoothstep(0.82, 1, share));
  const foot = leapingFoot(isFore, share);
  return {
    forward: lerp(step.forward, foot.forward, flying),
    up: lerp(step.up, foot.up, flying),
    swing: lerp(step.swing, foot.swing, flying),
  };
}
