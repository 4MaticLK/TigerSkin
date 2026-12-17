/* The ermine mantle that Tinatin wears as the young queen of Arabia (look.mantle in LOOK: { fur, tips, clasp }): a
   wide mantle of white winter fur with the black tips of the tails sewn in rows, falling from the shoulders to the
   floor and open at the front over the gown, and a short cape of the same fur round the shoulders. It follows Zichy's
   drawings of 1881. The mantle hangs on the same three bones as a cape (drapes.js), so it swings as she moves.
   Everything is placed in the bind pose of personBones.js, facing +x. */
import * as THREE from 'three';
import { lerp } from '../engine/core.js';
import { hangingShares } from './drapes.js';
import { HIP, SHOULDER } from './personBones.js';
import { ramp } from './rig.js';
import { mixColor } from './shapes.js';
import { flatSheet } from './sheets.js';

const SHOULDERS = HIP + SHOULDER;
const TOP = SHOULDERS + 0.07; // metres: the edge of the fur round the neck
const HEM = 0.02; // metres above the ground: the mantle just clears the floor
const SHOULDER_CAPE_HEM = SHOULDERS - 0.17; // the short cape reaches to the upper arm
const AROUND_RADIUS = 0.3; // metres: about how far the mantle lies from her middle, to space the tips evenly round it

// the black tips, by how far round and how far down a point lies, in metres
const ermine = mantle => ({
  kind: 'ermine',
  color: mantle.tips,
  place: (x, y, z) => [Math.atan2(z, -x) * AROUND_RADIUS, y],
});

export function mantleParts(look) {
  const { mantle } = look;
  if (!mantle) return [];
  return [longMantle(mantle), shoulderCape(mantle), ...claspParts(mantle)];
}

/* ---------- the long mantle ---------- */
// It lies round the neck, comes forward over the shoulders, and widens to a bell over the gown, open at the front.
function longMantle(mantle) {
  const placeAt = (down, across) => {
    const side = across * 2 - 1; // -1 the left edge, 1 the right
    const y = lerp(TOP, HEM, down);
    const onShoulders = ramp(0.12, 0, down);
    // how far round from the middle of the back the front edges come, in turns of PI
    const reach = lerp(0.92, 0.7, ramp(0, 0.3, down)) * Math.PI;
    const angle = Math.PI - side * reach;
    const flare = ramp(0.06, 1, down) ** 1.3;
    const wide = lerp(0.1, 0.25, ramp(0, 0.1, down)) + 0.24 * flare;
    const deep = lerp(0.09, 0.15, ramp(0, 0.1, down)) + 0.26 * flare;
    const fold = Math.cos(side * Math.PI * 6) * 0.03 * ramp(0.15, 1, down);
    // a little longer at the back, where it trails on the floor
    const trail = (1 - Math.abs(side)) * 0.06 * ramp(0.7, 1, down);
    return [
      -0.012 - 0.02 * onShoulders + Math.cos(angle) * (deep + fold) - trail,
      y,
      Math.sin(angle) * (wide + fold),
    ];
  };
  return {
    shape: flatSheet(placeAt, 16, 36, 0.014),
    color: mantle.fur,
    weigh: hangingFromShoulders,
    weave: ermine(mantle),
  };
}

// the chest carries the mantle over the shoulders, the hanging bones below them
function hangingFromShoulders(x, y) {
  const free = ramp(SHOULDERS + 0.01, SHOULDERS - 0.14, y);
  const shares = hangingShares(y);
  shares.cape1 *= free;
  return { chest: 1 - free, ...shares };
}

/* ---------- the short cape on the shoulders ---------- */
// thick fur all round the shoulders, closed at the throat; the strongest shape of her, seen from far off
function shoulderCape(mantle) {
  const placeAt = (down, across) => {
    const side = across * 2 - 1;
    const angle = Math.PI - side * Math.PI * 0.94;
    const round = Math.sin(ramp(0, 0.5, down) * Math.PI * 0.5); // the fur rounds over the shoulder, then falls
    const wide = 0.1 + 0.19 * round + 0.02 * down;
    const deep = 0.095 + 0.1 * round + 0.03 * down;
    // the hem dips at the back and the front, and rises over the arms
    const hem = SHOULDER_CAPE_HEM + Math.abs(Math.sin(angle)) * 0.05;
    const y = lerp(TOP + 0.01, hem, down);
    const fold = Math.cos(side * Math.PI * 9) * 0.008 * down;
    return [-0.01 + Math.cos(angle) * (deep + fold), y, Math.sin(angle) * (wide + fold)];
  };
  // over the arms it lifts a little with them
  const weigh = (x, y, z) => {
    const share = ramp(0.16, 0.28, Math.abs(z)) * 0.5;
    return { chest: 1 - share, [z < 0 ? 'shoulderL' : 'shoulderR']: share };
  };
  return {
    shape: flatSheet(placeAt, 8, 40, 0.02),
    color: mixColor(mantle.fur, '#ffffff', 0.25),
    weigh,
    weave: ermine(mantle),
  };
}

/* ---------- the clasp ---------- */
// two gold rosettes at the throat, joined by a short chain
function claspParts(mantle) {
  const parts = [];
  for (const side of [-1, 1]) {
    parts.push({
      shape: new THREE.CylinderGeometry(0.02, 0.02, 0.008, 12),
      color: mantle.clasp,
      at: [0.112, SHOULDERS + 0.025, side * 0.045],
      turn: [0, 0, Math.PI / 2 + 0.25],
      bone: 'chest',
    });
  }
  parts.push({
    shape: new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6),
    color: mantle.clasp,
    at: [0.118, SHOULDERS + 0.012, 0],
    turn: [Math.PI / 2, 0, 0],
    bone: 'chest',
  });
  return parts;
}
