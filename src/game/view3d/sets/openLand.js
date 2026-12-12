/* Wide open land for the outdoor sets. It is made like `landscape` in stageSet.js (the same ground, grass, flowers and
   trees), but shaped for a stage seen from the side: nearly flat for a long way behind the actors, so the eye runs out
   to a clear horizon, with low hills only far off. A region's land instead climbs steeply past the edge of its map,
   which closes the view like a wall, and fills those slopes with wood. */
import { Land } from '../land.js';
import { smoothstep, toMetres } from '../measure.js';
import { Meadow } from '../meadow.js';
import { layeredNoise, smoothNoise } from '../noise.js';
import { plantTrees } from '../trees.js';

class OpenLand extends Land {
  // there is no "outside": the land is as wide as it is drawn, so no wood is planted on a rim
  distanceOutside() {
    return 0;
  }

  // gentle swells near the stage, low hills further off, and a long ridge at the far end that hides where it stops
  wildHeight(x, y) {
    const metresX = toMetres(x);
    const metresZ = toMetres(y);
    const away = Math.hypot(metresX, metresZ);
    const roll = layeredNoise(metresX / 60, metresZ / 60, this.seed, 2) - 0.5;
    const hill = layeredNoise(metresX / 70, metresZ / 70, this.seed + 5, 3);
    const bumps = smoothNoise(metresX / 5, metresZ / 5, this.seed + 9) * 0.2;
    const hills = Math.max(0, hill - 0.3) * this.hills * 3 * smoothstep(25, 110, away);
    const ridge = smoothstep(130, 240, away) * (6 + 16 * hill);
    const height = this.waterLevel + 0.9 + roll * 1.6 + bumps + hills + ridge;
    const { river, distance } = this.nearestRiver(x, y);
    if (!river) return height;
    return this.carveRiver(river, distance, x, y, height, 0);
  }
}

// grass is only seen near the stage, so it is sown on this part of the land alone, in map pixels around the stage
const MEADOW = { left: -800, top: -900, right: 800, bottom: 200 };

// the same land, but with the edges of that part
function meadowPart(land) {
  const part = Object.create(land);
  part.edges = MEADOW;
  part.spec = { ...land.spec, w: MEADOW.right - MEADOW.left, h: MEADOW.bottom - MEADOW.top };
  return part;
}

/* Land around the stage: spec as for StageSet.landscape (pal, paths, water, trees as a list in map pixels, seed);
   view: { hills }. Returns the Land. */
export function openLand(set, spec, view = {}) {
  const full = { w: 2600, h: 2600, waterLevel: -0.7, level: [0, 0, 150], ...spec };
  full.left = -full.w / 2;
  full.top = -full.h / 2;
  const land = new OpenLand(full, { hills: 3, ...view });
  set.land = land;
  const trees = full.trees || [];
  set.scene.add(land.makeGround(trees));
  set.scene.add(plantTrees(land, trees, set.time));
  set.meadow = new Meadow(meadowPart(land), set.time);
  set.scene.add(set.meadow.group);
  return land;
}
