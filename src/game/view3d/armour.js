/* Lamellar armour worn over a mail shirt (look.lamellar in LOOK: { plates, lacing }, their colours): a cuirass of small
   laced plates from the waist to under the arms, and a guard of the same plates over each shoulder, as the horsemen of
   the twelfth century wore them. The mail itself is the coat's (look.mail, costume.js and limbs.js). Parts are skinned
   parts (rig.js) in the bind pose of personBones.js, facing +x. */
import * as THREE from 'three';
import { bodyOf, chestOverHips } from './costume.js';
import { BIND, HIP, SIDES, sideName } from './personBones.js';
import { loft, mixColor } from './shapes.js';

const STANDS_OFF = 0.014; // metres the plates stand off the coat under them
const CUIRASS_BOTTOM = -0.02; // metres above the hips: over the belt, which shows below it
const CUIRASS_TOP = 0.45; // and up to under the arms
const GUARD_RADIUS = 0.082; // metres from the middle of the upper arm
const GUARD_LENGTH = 0.16; // metres down the arm from the top of the shoulder

export function armourParts(look) {
  if (!look.lamellar) return [];
  const parts = [cuirass(look)];
  for (const side of SIDES) parts.push(shoulderGuard(look, side));
  return parts;
}

// the plates laid round the body, counted down from the top in rows
function lamellarWeave(look, around) {
  const { lacing } = look.lamellar;
  return {
    kind: 'lamellar',
    color: lacing,
    place: (x, y, z) => [Math.atan2(z, x - around) * 0.16, HIP + CUIRASS_TOP - y],
  };
}

function cuirass(look) {
  const { plates } = look.lamellar;
  const body = bodyOf(look).filter(([up]) => up >= CUIRASS_BOTTOM && up <= CUIRASS_TOP);
  const rows = [
    [CUIRASS_BOTTOM, ...body[0].slice(1)],
    ...body,
    [CUIRASS_TOP, ...body[body.length - 1].slice(1)],
  ];
  const shape = loft(
    rows.map(([up, x, depth, width]) => [x, HIP + up, depth + STANDS_OFF, width + STANDS_OFF]),
    24,
  );
  // a band of leather binds the top and the bottom edge
  const edgeWidth = 0.022;
  const distance = (x, y) => Math.min(y - HIP - CUIRASS_BOTTOM, HIP + CUIRASS_TOP - y) / edgeWidth;
  return {
    shape,
    color: plates,
    weigh: chestOverHips,
    weave: lamellarWeave(look, 0),
    border: { color: mixColor(look.lamellar.lacing, '#1c120c', 0.3), distance },
  };
}

// half a tube over the outside of the upper arm, open on the side toward the body
function shoulderGuard(look, side) {
  const { plates, lacing } = look.lamellar;
  const name = sideName(side);
  const [x, y, z] = BIND['shoulder' + name];
  const opening = Math.PI * 0.8; // radians of the gap toward the body
  // a cylinder's angles start at +z; the gap is centred on -z for the right arm and on +z for the left
  const start = opening / 2 + (side > 0 ? Math.PI : 0);
  const shape = new THREE.CylinderGeometry(
    GUARD_RADIUS * 0.82,
    GUARD_RADIUS,
    GUARD_LENGTH,
    14,
    2,
    true,
    start,
    Math.PI * 2 - opening,
  );
  return {
    shape,
    color: plates,
    at: [x - 0.004, y - GUARD_LENGTH / 2 + 0.03, z + side * 0.012],
    bone: 'shoulder' + name,
    weave: {
      kind: 'lamellar',
      color: lacing,
      place: (px, py, pz) => [Math.atan2(pz - z, px - x) * GUARD_RADIUS, y + 0.03 - py],
    },
  };
}
