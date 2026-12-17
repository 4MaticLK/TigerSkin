/* Fallen trees across the roads, for the hero's horse to leap over. FIELD in field.js says how many a region has; where
   they lie is worked out here, the same way every time. They are only laid where the region is shown in 3D, because
   there is no leaping on the top-down map. How a horse leaps is in view3d/leaping.js.

   People on foot climb over them.

   A tree is { x, y, ang, length }: the middle of its trunk, which way the trunk points (radians) and how long it is, in
   map pixels. */
import { rng } from './core.js';
import { World, alongPoly, segDist } from './world.js';

const HALF_THICKNESS = 4; // map pixels from the middle of the trunk to its bark
const SHORTEST = 52;
const LONGEST = 70;
const EDGE_ROOM = 260; // how far from the edge of the map, where the hero comes in and goes out
const SPAWN_ROOM = 420;
const CLEARING_ROOM = 130; // from the clearings where the story's scenes happen
const PROP_ROOM = 170;
const GAP = 480; // between two fallen trees
// a small or crowded region has no place with all that room: then these shares of it have to do
const SHARES_OF_ROOM = [1, 0.7, 0.45];

/* Choose where the fallen trees of a region lie. `taken` are the camps, lairs, scrolls and springs, which are left
   alone. World.region has to be this region, with no fallen trees yet. */
export function layFallenTrees(region, count, taken, seed) {
  const random = rng(seed);
  const trees = [];
  for (const share of SHARES_OF_ROOM) {
    const spots = (region.spec.paths || []).flatMap(path => alongPoly(path, 30));
    while (trees.length < count && spots.length) {
      const [spot] = spots.splice(Math.floor(random() * spots.length), 1);
      const tree = treeAcross(spot, random);
      const isApart = isFarFrom(tree, trees, GAP * share);
      if (isApart && isOutOfTheWay(tree, region, taken, share) && hasRoom(tree)) trees.push(tree);
    }
  }
  return trees;
}

function treeAcross([x, y, roadAngle], random) {
  return {
    x,
    y,
    ang: roadAngle + Math.PI / 2 + (random() - 0.5) * 0.6,
    length: SHORTEST + random() * (LONGEST - SHORTEST),
  };
}

const isFarFrom = (tree, things, room) =>
  things.every(thing => Math.hypot(thing.x - tree.x, thing.y - tree.y) > room);

// not where the hero arrives, where a scene happens, or where something else stands
function isOutOfTheWay(tree, region, taken, share) {
  const { spec } = region;
  const { x, y } = tree;
  if (x < EDGE_ROOM || x > region.w - EDGE_ROOM) return false;
  if (y < EDGE_ROOM || y > region.h - EDGE_ROOM) return false;
  const [spawnX, spawnY] = spec.spawn;
  if (Math.hypot(x - spawnX, y - spawnY) < SPAWN_ROOM * share) return false;
  const isInClearing = ([clearX, clearY, radius]) =>
    Math.hypot(x - clearX, y - clearY) < radius + CLEARING_ROOM * share;
  if ((spec.clear || []).some(isInClearing)) return false;
  const props = (spec.props || []).filter(prop => prop.type !== 'flowers');
  const room = PROP_ROOM * share;
  return isFarFrom(tree, props, room) && isFarFrom(tree, taken, room);
}

// nothing else stands where the trunk lies, or where the horse takes off and lands
function hasRoom(tree) {
  return [-90, -60, -30, 0, 30, 60, 90].every(acrossTrunk => {
    const x = tree.x - Math.sin(tree.ang) * acrossTrunk;
    const y = tree.y + Math.cos(tree.ang) * acrossTrunk;
    return !World.blocked(x, y, 14);
  });
}

// is a map point within r of the trunk of a fallen tree?
export function isAtFallenTree(trees, x, y, r) {
  return trees.some(tree => {
    const reachX = (Math.cos(tree.ang) * tree.length) / 2;
    const reachY = (Math.sin(tree.ang) * tree.length) / 2;
    const distance = segDist(
      x,
      y,
      tree.x - reachX,
      tree.y - reachY,
      tree.x + reachX,
      tree.y + reachY,
    );
    return distance < HALF_THICKNESS + r;
  });
}
