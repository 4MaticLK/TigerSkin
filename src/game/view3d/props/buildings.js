/* The buildings of the maps: town houses, palaces, a mosque, caravanserais, herdsmen's huts and the Kajeti fortress.
   A building prop is a rect of the map that blocks walking: { x, y, w, h } in map pixels, its top left corner at the
   prop's own point, with optional colours (wall, wallDark, trim) and domes ([x, y, r] in map pixels). Its walls fill
   exactly that rect. What kind of building it is comes from BUILDING_HINTS, or else from its size and domes; the rest
   (storeys, balconies, roof rooms, which side has the door) from a random seeded by the prop, so that a city by day
   and the same city by night look alike. The model's origin is the prop's corner, where the ground is taken as level:
   walls reach FOUNDATION metres below it, so that a small slope never shows a gap. */
import { rng } from '../../engine/core.js';
import { toMetres } from '../measure.js';
import { mixColor } from '../shapes.js';
import { BUILDING_HINTS } from './buildingHints.js';
import { buildCaravanserai, buildGateTower, buildKeep } from './forts.js';
import { buildFortHouse, buildHouse, buildMerchantHouse, buildStoneHouse } from './houses.js';
import { GOLD, Masonry, SIDE_NAMES } from './masonry.js';
import { buildMosque, buildPalace, buildTerrace } from './palaces.js';

const BUILDERS = {
  house: buildHouse,
  merchant: buildMerchantHouse,
  stone: buildStoneHouse,
  fortHouse: buildFortHouse,
  palace: buildPalace,
  mosque: buildMosque,
  terrace: buildTerrace,
  caravanserai: buildCaravanserai,
  keep: buildKeep,
  gateTower: buildGateTower,
};

// painted shutters and doors of the towns, blue-greens and madder reds
const SHUTTER_COLORS = ['#2f6a6a', '#3a5a7a', '#7a3a2a', '#4a6a3a', '#2a4a5a', '#8a5a2a'];
const DOOR_COLORS = ['#6a4528', '#5a3a22', '#2f5a5a', '#7a3a24'];
const TILE_SETS = [
  ['#2f7a80', '#e8d6a0', '#1f4e6a'],
  ['#1f5e7a', '#f0e0b0', '#2f8a7a'],
  ['#3a6a8a', '#e8c878', '#7a2a2a'],
];

export function makeBuilding(prop, palette, place) {
  const hint = BUILDING_HINTS[`${prop.x},${prop.y}`] || {};
  const random = rng(prop.x * 31 + prop.y * 17 + prop.w * 7 + prop.h);
  const masonry = new Masonry(random, isNightIn(palette, place));
  const plan = makePlan(prop, palette, place, hint, random);
  const kind = hint.kind || guessKind(prop);
  BUILDERS[kind](masonry, plan);
  const model = masonry.build();
  model.userData.kind = kind;
  return model;
}

function isNightIn(palette, place) {
  return palette.mood === 'night' || place?.land?.view?.sky === 'night';
}

// a building without a hint: a great one with domes is a palace, the rest are town houses
function guessKind(prop) {
  const area = prop.w * prop.h;
  if (prop.domes?.length && area > 60000) return 'palace';
  return 'house';
}

/* Everything a builder needs to know:
   box       the footprint in metres, from the corner: { x, z, w, d }
   style     the colours and grain of this building
   domes     [{ x, z, r }] in metres from the corner
   doorSide  'south', 'east', 'north' or 'west': the side of the main door
   hint      its entry in BUILDING_HINTS
   random    its own seeded random */
function makePlan(prop, palette, place, hint, random) {
  const pick = list => list[Math.floor(random() * list.length)];
  const wall = prop.wall || palette.wall || '#e8d6b4';
  const wallDark = prop.wallDark || palette.wallDark || '#c9a878';
  const style = {
    wall,
    wallDark,
    trim: prop.trim || palette.trimCol || GOLD,
    dome: palette.dome || mixColor(wall, '#ffffff', 0.4),
    shutter: pick(SHUTTER_COLORS),
    door: pick(DOOR_COLORS),
    tiles: pick(TILE_SETS),
    rock: palette.rock || '#9a8a74',
    rockDark: palette.rockDark || '#6a5e50',
  };
  const domes = (prop.domes || []).map(([x, y, r]) => ({
    x: toMetres(x - prop.x),
    z: toMetres(y - prop.y),
    r: toMetres(r),
  }));
  return {
    box: { x: 0, z: 0, w: toMetres(prop.w), d: toMetres(prop.h) },
    style,
    domes,
    doorSide: hint.door || sideNearestPath(prop, place?.land),
    hint,
    random,
  };
}

// the main door faces the nearest road; without roads it faces down the map
function sideNearestPath(prop, land) {
  if (!land?.paths?.length) return 'south';
  const middles = {
    south: [prop.x + prop.w / 2, prop.y + prop.h],
    north: [prop.x + prop.w / 2, prop.y],
    east: [prop.x + prop.w, prop.y + prop.h / 2],
    west: [prop.x, prop.y + prop.h / 2],
  };
  let best = 'south';
  let bestDistance = Infinity;
  for (const name of SIDE_NAMES) {
    const distance = land.pathDistance(...middles[name]);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = name;
    }
  }
  return best;
}
