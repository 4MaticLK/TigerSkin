/* All the sets, by the key of the painted backdrop each stands in for (BG_MAKERS in ui.js and the chapters' art files,
   and THEMES in paint.js for duels in the open). A maker gets an empty StageSet and fills it.

   SCENERY holds extra pieces that a single scene asks for with Stage.open(..., { scenery: ['name'] }): a maker gets
   the StageSet and the Stage, and returns a model in stage metres, which may have a userData.update. */
import { forgetScene } from '../renderer.js';
import { CHAMBER_SETS } from './chambers.js';
import { HOUSE_SETS } from './houses.js';
import { KAJETI_PASSAGE_SETS } from './kajetiPassage.js';
import { KAJETI_TOWER_SETS } from './kajetiTower.js';
import { MOSQUE_SETS } from './mosque.js';
import { PALACE_SETS } from './palaces.js';
import { SEA_HALL_SETS } from './seaHalls.js';
import { SEA_PALACE_SETS } from './seaPalace.js';
import { CAVE_SETS } from './caves.js';
import { CITY_SETS } from './cities.js';
import { GARDEN_SETS } from './gardens.js';
import { GULANSHARO_SETS } from './gulansharo.js';
import { KAJETI_SETS } from './kajeti.js';
import { COUNTRY_SCENERY } from './scenery.js';
import { SHORE_SETS } from './shores.js';
import { StageSet } from './stageSet.js';
import { TREASURY_SETS } from './treasury.js';
import { WILD_SETS } from './wilds.js';

export const SETS = {
  ...WILD_SETS,
  ...PALACE_SETS,
  ...SEA_HALL_SETS,
  ...HOUSE_SETS,
  ...CHAMBER_SETS,
  ...MOSQUE_SETS,
  ...TREASURY_SETS,
  ...KAJETI_TOWER_SETS,
  ...KAJETI_PASSAGE_SETS,
  ...SEA_PALACE_SETS,
  ...CAVE_SETS,
  ...SHORE_SETS,
  ...GARDEN_SETS,
  ...CITY_SETS,
  ...KAJETI_SETS,
  ...GULANSHARO_SETS,
};
export const SCENERY = { ...COUNTRY_SCENERY };

const SETS_KEPT = 4; // built sets held in memory
const built = new Map(); // key -> StageSet, the last one used at the end

// the set for a key, built the first time it is needed
export function openSet(key) {
  let set = built.get(key);
  if (!set) {
    if (!SETS[key]) console.warn(`No 3D set for "${key}" yet; using "dawn".`);
    set = new StageSet();
    const make = SETS[key] || SETS.dawn;
    make(set);
  }
  built.delete(key);
  built.set(key, set);
  forgetOldSets();
  if (set.sky) set.sky.forgetShadows();
  return set;
}

function forgetOldSets() {
  for (const [key, set] of built) {
    if (built.size <= SETS_KEPT) return;
    forgetScene(set.scene);
    built.delete(key);
  }
}
