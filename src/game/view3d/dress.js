/* Dressing a person: every part of a costume (coat, limbs, face, hat, weapons) gathered onto the skeleton of
   personBones.js and baked into one skinned shape (rig.js). The shapes are kept per costume and way of being shown, so
   a crowd of soldiers in the same LOOK shares one shape. */
import { bladeInHand, bowParts, sabreParts } from './blades.js';
import { skirtParts, torsoParts } from './costume.js';
import { capeParts, veilParts } from './drapes.js';
import { armourParts } from './armour.js';
import { embroideryParts } from './embroidery.js';
import { faceParts } from './faces.js';
import { fleeceParts } from './fleece.js';
import { hatParts } from './hats.js';
import { necklaceParts } from './jewels.js';
import { armParts, legParts } from './limbs.js';
import { mantleParts } from './mantle.js';
import { peltParts } from './pelt.js';
import { BIND, EYES, FACE_CENTRE, PERSON_BONES, placedAt } from './personBones.js';
import { bakeSkinned, ramp } from './rig.js';
import { wavyHairParts, wildHairParts } from './wildHair.js';

export const PERSON_BONE_NAMES = Object.keys(PERSON_BONES);

const SHAPES_KEPT = 40; // costumes kept baked; the one used longest ago is given back first
/* what is in a look, as text -> Map(way of showing -> { paint, ink, bladeLength }), the last used at the end. The look
   itself would not do as the key: the hero's gear makes a new one, with the same in it, each time he enters a region. */
const kept = new Map();

/* { paint, ink, bladeLength }: the baked shapes of a person, and how far the tip of the drawn blade is from the hand
   (0 when no blade is drawn). The options are those of Person. */
export function personShapes(
  look,
  { riding = false, sitting = false, bow = false, armed = false },
) {
  const key = [riding, sitting, bow, armed].join();
  const lookKey = JSON.stringify(look);
  const shapes = kept.get(lookKey) || new Map();
  kept.delete(lookKey);
  kept.set(lookKey, shapes);
  if (!shapes.has(key)) shapes.set(key, dress(look, { riding, sitting, bow, armed }));
  forgetOldShapes();
  return shapes.get(key);
}

// a figure still showing a forgotten shape keeps it; it is only sent to the graphics card again when next drawn
function forgetOldShapes() {
  for (const [lookKey, shapes] of kept) {
    if (kept.size <= SHAPES_KEPT) return;
    for (const { paint, ink } of shapes.values()) {
      paint.dispose();
      ink.dispose();
    }
    kept.delete(lookKey);
  }
}

function dress(look, { riding, bow, armed }) {
  const isDrawn = armed && !look.noSword;
  const parts = [
    ...torsoParts(look),
    ...skirtParts(look, { riding }),
    ...armParts(look, -1),
    ...armParts(look, 1, { isGripping: isDrawn }),
    ...legParts(look, -1),
    ...legParts(look, 1),
    ...headParts(look),
    ...capeParts(look),
    ...veilParts(look, { riding }),
    ...peltParts(look),
    ...mantleParts(look),
    ...necklaceParts(look),
    ...embroideryParts(look),
    ...armourParts(look),
    ...fleeceParts(look),
  ];
  if (!look.noSword) parts.push(...sabreParts(look, isDrawn));
  if (bow) parts.push(...bowParts());
  let bladeLength = 0;
  if (isDrawn) {
    const blade = bladeInHand(look);
    bladeLength = blade.length;
    parts.push(...placedAt(blade.parts, BIND.bladeR).map(part => ({ ...part, bone: 'bladeR' })));
  }
  return { ...bakeSkinned(parts, PERSON_BONE_NAMES), bladeLength };
}

/* The face and hat are measured from the middle of the head; move them into place. Eyes are measured from their own
   bone, cloth that hangs bends from the head down to the chest, and the face's own weights are given in its measures. */
function headParts(look) {
  const [centreX, centreY, centreZ] = FACE_CENTRE;
  const fromFace = weigh => (x, y, z) => weigh(x - centreX, y - centreY, z - centreZ);
  const hangs = (x, y) => {
    const share = ramp(centreY - 0.1, centreY - 0.24, y);
    return { head: 1 - share, chest: share };
  };
  return [
    ...faceParts(look),
    ...wildHairParts(look),
    ...wavyHairParts(look),
    ...hatParts(look),
  ].map(part => {
    const offset = part.onEyes ? [EYES[0], EYES[1], 0] : [0, 0, 0];
    const [atX, atY, atZ] = part.at || [0, 0, 0];
    const placed = {
      ...part,
      at: [atX + offset[0] + centreX, atY + offset[1] + centreY, atZ + offset[2] + centreZ],
    };
    if (part.hangs) placed.weigh = hangs;
    else if (part.faceWeigh) placed.weigh = fromFace(part.weigh);
    else if (!part.bone && !part.weigh) placed.bone = 'head';
    return placed;
  });
}
