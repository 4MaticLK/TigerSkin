/* The panther's hide that Tariel wears (look.pelt in LOOK: { fur, furDark, belly, spots }): the whole skin of the beast
   lies over his shoulders and hangs down his back, its hind legs and tail dangling, its forelegs knotted on his chest
   and its head resting below his left shoulder. The back of the hide hangs on the same three bones as a cape
   (drapes.js), so it swings as he moves. Everything is placed in the bind pose of personBones.js, facing +x. */
import * as THREE from 'three';
import { lerp } from '../engine/core.js';
import { HEAD_AT } from './catBones.js';
import { catHeadParts } from './catHead.js';
import { hangingShares } from './drapes.js';
import { HIP, SHOULDER } from './personBones.js';
import { ramp } from './rig.js';
import { bake, limb, mixColor } from './shapes.js';
import { flatSheet } from './sheets.js';

const SHOULDERS = HIP + SHOULDER;
const TOP = SHOULDERS + 0.075; // the edge of the hide around the neck
const FLANK = 0.74; // height of the hem in the middle, where the tail begins
const HIND_LEG = 0.3; // how far the hind legs hang below the flank
const KNOT = [0.142, HIP + 0.315, 0.012]; // where the forelegs are tied

const HEAD_SIZE = 0.68; // against the living beast
const HEAD_PLACE = { at: [0.135, HIP + 0.4, -0.15], turn: [0.06, 0.3, -0.62] };
const JAW_OPEN = -0.62; // radians: the hide was dried with the teeth bared

const ball = (across = 10, around = 7) => new THREE.SphereGeometry(1, across, around);

// the pattern of the hide, by how far around and how far down a point lies
const spotted = (pelt, place) => ({ kind: 'rosettes', color: pelt.spots, place });

export function peltParts(look) {
  const { pelt } = look;
  if (!pelt) return [];
  return [
    backOfHide(pelt),
    tail(pelt),
    ...shoulderFur(pelt),
    ...forelegs(pelt),
    ...pantherHead(pelt),
  ];
}

/* ---------- the back ---------- */
// how far down the hem is, by the side: 0 in the middle of the back, 1 at the front edge. The hind legs are its points.
function hemAt(side) {
  const fromLeg = Math.abs(Math.abs(side) - 0.66) / 0.3;
  const leg = fromLeg < 1 ? Math.cos((fromLeg * Math.PI) / 2) ** 0.8 : 0;
  const ragged = Math.cos(side * 23) * 0.012;
  const edge = ramp(0.75, 1, Math.abs(side)) * 0.12; // the sides are cut higher, so the sword arm stays free
  return FLANK - leg * HIND_LEG + edge + ragged;
}

function backOfHide(pelt) {
  const placeAt = (down, across) => {
    const side = across * 2 - 1; // -1 the left edge, 1 the right
    const y = lerp(TOP, hemAt(side), down);
    const onShoulders = ramp(0.26, 0, down);
    const reach = lerp(0.6, 0.86, onShoulders) * Math.PI;
    const angle = Math.PI - side * reach * lerp(1, 0.78, ramp(0.12, 0.5, down));
    const wide = lerp(0.085, 0.272, ramp(0, 0.16, down)) + 0.03 * ramp(0.3, 1, down);
    const deep = lerp(0.08, 0.17, ramp(0, 0.12, down)) + 0.03 * ramp(0.2, 1, down);
    const fold = Math.cos(side * Math.PI * 3) * 0.016 * ramp(0.15, 0.8, down);
    return [
      -0.016 - 0.035 * ramp(0.2, 1, down) + Math.cos(angle) * (deep + fold),
      y,
      Math.sin(angle) * (wide + fold),
    ];
  };
  return {
    shape: flatSheet(placeAt, 14, 40, 0.014),
    color: pelt.fur,
    weigh: fallingFromShoulders,
    weave: spotted(pelt, (x, y, z) => [z * 1.15 + 2, y]),
  };
}

// the chest carries the hide over the shoulders, the hanging bones below them
function fallingFromShoulders(x, y) {
  const free = ramp(SHOULDERS, SHOULDERS - 0.13, y);
  const shares = hangingShares(y);
  shares.cape1 *= free;
  return { chest: 1 - free, ...shares };
}

function tail(pelt) {
  const length = 0.5;
  const shape = limb(
    [
      [0, 0.02, 0.026, pelt.fur],
      [length * 0.4, 0.019, 0.02, pelt.fur],
      [length * 0.72, 0.018, 0.018, pelt.furDark],
      [length * 0.94, 0.018, 0.018, pelt.spots],
      [length, 0.005, 0.005, pelt.spots],
    ],
    8,
  );
  return {
    shape,
    at: [-0.235, FLANK + 0.06, 0],
    weigh: (x, y) => hangingShares(y),
    weave: spotted(pelt, (x, y, z) => [z * 1.4, y]),
  };
}

/* ---------- the shoulders ---------- */
// the hide over each shoulder: it makes him broad, and lifts a little with the arm
function shoulderFur(pelt) {
  return [-1, 1].map(side => ({
    shape: ball(14, 10),
    color: pelt.fur,
    at: [-0.006, HIP + 0.437, side * 0.186],
    size: [0.092, 0.073, 0.083],
    weigh: (x, y, z) => {
      const share = ramp(0.17, 0.27, Math.abs(z)) * 0.55;
      return { chest: 1 - share, [side < 0 ? 'shoulderL' : 'shoulderR']: share };
    },
    weave: spotted(pelt, (x, y, z) => [x + side, Math.abs(z) - y]),
  }));
}

/* ---------- the forelegs, knotted on the chest ---------- */
// how a limb that hangs straight down has to turn to point from one place to another
function turnToward(from, to) {
  const way = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
  const turn = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, -1, 0),
    way.clone().normalize(),
  );
  const { x, y, z } = new THREE.Euler().setFromQuaternion(turn);
  return { turn: [x, y, z], length: way.length() };
}

function foreleg(pelt, from, to, thickness) {
  const { turn, length } = turnToward(from, to);
  return {
    shape: limb(
      [
        [0, thickness * 0.7, thickness * 1.25],
        [length * 0.6, thickness * 0.62, thickness],
        [length, thickness * 0.55, thickness * 0.8],
      ],
      9,
    ),
    color: pelt.fur,
    at: from,
    turn,
    bone: 'chest',
    weave: spotted(pelt, (x, y, z) => [z, y + 0.3]),
  };
}

function forelegs(pelt) {
  const [knotX, knotY, knotZ] = KNOT;
  const parts = [
    {
      shape: ball(),
      color: pelt.furDark,
      at: KNOT,
      size: [0.024, 0.027, 0.03],
      bone: 'chest',
    },
  ];
  for (const side of [-1, 1]) {
    const onShoulder = [0.085, HIP + 0.47, side * 0.135];
    const onChest = [0.148, HIP + 0.4, side * 0.082];
    parts.push(foreleg(pelt, onShoulder, onChest, 0.034));
    parts.push(foreleg(pelt, onChest, KNOT, 0.03));
    // past the knot the paw hangs free
    const paw = [knotX + 0.006, knotY - 0.1, knotZ + side * 0.042];
    parts.push(foreleg(pelt, KNOT, paw, 0.023), ...pawParts(pelt, paw));
  }
  return parts;
}

function pawParts(pelt, [x, y, z]) {
  const parts = [
    {
      shape: ball(),
      color: mixColor(pelt.fur, pelt.furDark, 0.5),
      at: [x, y - 0.008, z],
      size: [0.019, 0.032, 0.026],
      bone: 'chest',
    },
  ];
  for (const toe of [-1, 0, 1]) {
    parts.push({
      shape: new THREE.ConeGeometry(0.005, 0.024, 5),
      color: pelt.spots,
      at: [x + 0.008, y - 0.044 + Math.abs(toe) * 0.005, z + toe * 0.014],
      turn: [Math.PI, 0, 0],
      bone: 'chest',
      ink: false,
    });
  }
  return parts;
}

/* ---------- the head ----------
   The head of the living beast (catHead.js), smaller, baked into one shape that lies on the chest. */
function pantherHead(pelt) {
  const all = catHeadParts(pelt);
  const isInked = part => part.ink !== false;
  return [
    { shape: bakeHead(all.filter(isInked)) },
    { shape: bakeHead(all.filter(part => !isInked(part))), ink: false },
  ].map(part => ({ ...part, ...HEAD_PLACE, size: HEAD_SIZE, bone: 'chest' }));
}

function bakeHead(parts) {
  // the jaw turns on its hinge (see JAW_HINGE in catHead.js); everything then moves to around the middle of the head
  const hinge = [HEAD_AT[0] + 0.04, HEAD_AT[1] - 0.045, 0];
  const openJaw = new THREE.Matrix4()
    .makeTranslation(...hinge)
    .multiply(new THREE.Matrix4().makeRotationZ(JAW_OPEN))
    .multiply(new THREE.Matrix4().makeTranslation(...hinge.map(value => -value)));
  const groups = [
    bake(parts.filter(part => part.bone !== 'jaw')),
    bake(parts.filter(part => part.bone === 'jaw')).applyMatrix4(openJaw),
  ];
  return bake(groups.map(shape => ({ shape, at: [-HEAD_AT[0], -HEAD_AT[1], 0] })));
}
