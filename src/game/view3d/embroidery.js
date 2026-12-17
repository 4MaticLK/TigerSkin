/* Gold embroidery on a coat (look.embroidery in LOOK, the colour of the gold thread): the coat itself is woven with it
   and gets broad gold borders (costume.js); here are the embroidered bands round each upper arm, as in court dress.
   Parts are skinned parts (rig.js) in the bind pose of personBones.js, facing +x. */
import { BIND, SIDES, sideName } from './personBones.js';
import { limb, mixColor } from './shapes.js';

const BAND_TOP = 0.09; // metres below the shoulder joint
const BAND_WIDTH = 0.05; // metres

export function embroideryParts(look) {
  if (!look.embroidery || look.bareArms) return [];
  const gold = look.embroidery;
  const edge = mixColor(gold, '#5a3a10', 0.35);
  const parts = [];
  for (const side of SIDES) {
    const name = sideName(side);
    // a little wider than the sleeve there (limbs.js), so it lies on it
    const band = limb(
      [
        [BAND_TOP, 0.063, 0.058, edge],
        [BAND_TOP + 0.008, 0.067, 0.062, gold],
        [BAND_TOP + BAND_WIDTH - 0.008, 0.065, 0.06, gold],
        [BAND_TOP + BAND_WIDTH, 0.062, 0.057, edge],
      ],
      12,
    );
    parts.push({ shape: band, at: BIND['shoulder' + name], bone: 'shoulder' + name });
  }
  return parts;
}
