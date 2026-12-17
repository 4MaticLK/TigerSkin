/* A sheepskin worn over a rough tunic, the wool turned out (look.fleece in LOOK, the colour of the wool): a shaggy vest
   from the hips to the shoulders, open down the front, that thickens a man's shoulders. The bandits' own, so that they
   read at a glance in a fight. Parts are skinned parts (rig.js) in the bind pose of personBones.js, facing +x. */
import { bodyOf, chestOverHips } from './costume.js';
import { HIP } from './personBones.js';
import { loft, mixColor } from './shapes.js';

const BOTTOM = -0.04; // metres above the hips: below the belt
const TOP = 0.5; // and over the shoulders
const THICK = 0.024; // metres of wool over the tunic
const OPENING = 0.04; // metres to each side of the middle, down the front

export function fleeceParts(look) {
  if (!look.fleece) return [];
  const body = bodyOf(look).filter(([up]) => up >= BOTTOM && up <= TOP);
  const rows = [[BOTTOM, ...body[0].slice(1)], ...body];
  // the wool is thickest over the shoulders
  const shape = loft(
    rows.map(([up, x, depth, width]) => {
      const extra = THICK * (1 + Math.max(0, up - 0.3) * 4);
      return [x, HIP + up, depth + extra, width + extra];
    }),
    24,
  );
  const edgeOfTunic = (x, y, z) => (x > 0 ? Math.abs(z) / OPENING : 9);
  return [
    {
      shape,
      color: look.fleece,
      weigh: chestOverHips,
      weave: {
        kind: 'strands',
        color: mixColor(look.fleece, '#5a4632', 0.45),
        place: (x, y, z) => [Math.atan2(z, x) * 0.05, y * 0.4],
      },
      // the tunic shows down the front, where the skin is open
      border: { color: look.cloth, distance: edgeOfTunic },
    },
  ];
}
