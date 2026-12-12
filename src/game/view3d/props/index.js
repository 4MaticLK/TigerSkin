/* Everything that can stand on the land: one maker per prop type of a region's `props` list.

   A maker is called as make(prop, palette, place): prop is the entry of the list, palette the region's colours, and
   place { land, time, region } is where it will stand (region is what buildRegion made, with its obstacles). It returns
   a model in metres, standing on y = 0 at the prop's own spot (prop.x, prop.y), which is the top left corner of a
   building or a pool; +x is the right of the map and +z its bottom. A model may set in its userData:
     update(time, dt, puffs)  called every frame, for flames, cloth and water
     floats                   true to lie on the water instead of the ground */
import { makeBoat } from './boats.js';
import { makeBuilding } from './buildings.js';
import { CAMP_PROPS } from './camp.js';
import { FESTIVAL_PROPS } from './festival.js';
import { GARDEN_PROPS } from './garden.js';
import { makeReeds } from './reeds.js';
import { WILD_PROPS } from './wild.js';

export const PROP_MAKERS = {
  ...CAMP_PROPS,
  ...GARDEN_PROPS,
  ...FESTIVAL_PROPS,
  ...WILD_PROPS,
  building: makeBuilding,
  boat: makeBoat,
  reeds: makeReeds,
};
