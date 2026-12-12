/* The level places of the land: ground is flattened and kept bare under everything that stands on a map, so that no
   building floats, sinks or has grass growing through it. The models of the props (props/) stand at
   land.heightAt(prop.x, prop.y), or at the middle of a rectangular prop. */
import { smoothstep } from './measure.js';

/* For each kind of prop, in map pixels measured outward from its rectangle (from its middle, if it is round):
     flat   the ground is quite level this far out
     fade   from here on it is the natural land again
     bare   no grass or flowers grow within this
     halfW  how far a long shape reaches to each side of its middle, for a prop without a size of its own */
const PADS = {
  building: { flat: 18, fade: 64, bare: 30 },
  pool: { flat: 18, fade: 56, bare: 26 },
  pavilion: { flat: 66, fade: 110, bare: 70 },
  fountain: { flat: 48, fade: 84, bare: 52 },
  bigtent: { flat: 78, fade: 130, bare: 84 },
  tent: { flat: 40, fade: 76, bare: 44 },
  cave: { flat: 84, fade: 150, bare: 74 },
  vista: { flat: 48, fade: 100, bare: 50, halfW: 42 },
  fire: { flat: 0, fade: 1, bare: 46 },
  rock: { flat: 0, fade: 1, bare: 0 },
};
export const FLOWER_BED = 0.7; // a town's flower bed is this share of the radius of its `flowers` prop
const CAVE_FORECOURT = { flat: 44, fade: 90, bare: 44 }; // the ground in front of a cave's mouth
const FORECOURT_DISTANCE = 84; // map pixels from the middle of the cave

// the pads of a region: { type, x, y (their middle), halfW, halfH, flat, fade, bare }
export function findPads(spec) {
  const pads = [];
  for (const prop of spec.props || []) {
    const kind = PADS[prop.type];
    if (!kind) continue;
    const halfW = prop.w ? prop.w / 2 : kind.halfW || 0;
    const halfH = prop.h ? prop.h / 2 : 0;
    const x = prop.w ? prop.x + halfW : prop.x;
    const y = prop.h ? prop.y + halfH : prop.y;
    const bare = kind.bare || prop.r || 0;
    pads.push({ ...kind, type: prop.type, x, y, halfW, halfH, bare });
    if (prop.type === 'cave') pads.push(forecourt(prop, spec.paths || []));
  }
  return pads;
}

// a cave's mouth looks toward the nearest end of a road, and people stand in front of it
function forecourt(cave, paths) {
  const ends = paths.flatMap(points => [points[0], points.at(-1)]);
  const distanceTo = ([x, y]) => Math.hypot(x - cave.x, y - cave.y);
  const nearest = ends.reduce(
    (best, end) => (!best || distanceTo(end) < distanceTo(best) ? end : best),
    null,
  );
  const angle = nearest ? Math.atan2(nearest[1] - cave.y, nearest[0] - cave.x) : Math.PI / 2;
  const x = cave.x + Math.cos(angle) * FORECOURT_DISTANCE;
  const y = cave.y + Math.sin(angle) * FORECOURT_DISTANCE;
  return {
    ...CAVE_FORECOURT,
    type: 'forecourt',
    x,
    y,
    halfW: 0,
    halfH: 0,
    levelWith: [cave.x, cave.y],
  };
}

// how far a point is outside a pad's rectangle (or from its middle, for a round one), in map pixels
export function padDistance(pad, x, y) {
  const outsideX = Math.max(0, Math.abs(x - pad.x) - pad.halfW);
  const outsideY = Math.max(0, Math.abs(y - pad.y) - pad.halfH);
  return Math.hypot(outsideX, outsideY);
}

// 1 where a pad keeps the ground level, 0 where the land is as it was
export const padShare = (pad, x, y) => 1 - smoothstep(pad.flat, pad.fade, padDistance(pad, x, y));
