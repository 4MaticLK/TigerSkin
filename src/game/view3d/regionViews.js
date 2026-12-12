/* How each region looks in 3D. The map itself (its paths, water, buildings and people) is in the chapter's REGIONS;
   this table, keyed 'chapter/region' like FIELD in field.js, only adds what the flat map cannot say.

   sky       one of SKIES (skies.js)
   hills     how high the land rises between the paths, in metres
   rim       how high the country beyond the edge of the map rises: 1 (left out) for hills that close it in, less for
             open steppe and desert
   ground    how the ground is painted: meadow (left out), steppe, desert, town, snow or bleak (groundPaint.js)
   grass     how thick the grass stands: 1 (left out) is a meadow, 0 none
   trees     the mix of trees, { kind: share }, kinds from TREE_KINDS in treeKinds.js; palms are added by the map's own
             share of them (pal.palms). Left out, it is the mixed wood of the hunt (trees.js)
   edgeTrees the mix in the belt along the edge of the map and beyond it, if it is another
   crag      [x, y, height]: a castle rock at this point of the map (land.js)
   wooded    how many trees grow beyond the edge of the map: 1 (left out) is a wood */
const AUTUMN_WOOD = { round: 0.4, gold: 0.28, crimson: 0.22, poplar: 0.1 };
const GREEN_WOOD = { round: 0.5, tall: 0.36, poplar: 0.14 };
const GARDEN = { round: 0.4, tall: 0.15, cypress: 0.25, blossom: 0.2 };
const STEPPE_TREES = { thorn: 0.5, scrub: 0.3, round: 0.2 };
const STEPPE_EDGE = { scrub: 0.75, thorn: 0.25 };
const COAST_WOOD = { round: 0.45, tall: 0.3, cypress: 0.15, scrub: 0.1 };
const KAJETI_WOOD = { twisted: 0.65, dead: 0.35 };
const ARABIA_WOOD = { round: 0.4, tall: 0.28, poplar: 0.12, cypress: 0.08, blossom: 0.12 };

const BORDER = { hills: 5, trees: AUTUMN_WOOD, grass: 0.9 };
const CITY = { hills: 0.5, ground: 'town', grass: 0.12, trees: { round: 0.5, cypress: 0.5 } };
const GULANSHARO = {
  hills: 0.5,
  ground: 'town',
  grass: 0.2,
  trees: { round: 0.35, cypress: 0.35, blossom: 0.3 },
};
const REEDS = { hills: 2, rim: 0.6, trees: { round: 0.5, thorn: 0.2, scrub: 0.3 }, wooded: 0.6 };
const KAJETI = {
  hills: 3,
  ground: 'bleak',
  grass: 0.4,
  trees: KAJETI_WOOD,
  wooded: 0.5,
  crag: [2000, 760, 17],
};
const ARABIA = { hills: 3, trees: ARABIA_WOOD };

export const REGION_VIEWS = {
  '1/hunt': { sky: 'dawn', hills: 4.5 },
  '1/wild': { sky: 'autumn', hills: 6, trees: AUTUMN_WOOD },
  '1/oasis': {
    sky: 'desert',
    hills: 3,
    rim: 0.45,
    ground: 'desert',
    grass: 0.05,
    trees: { thorn: 0.5, scrub: 0.5 },
    wooded: 0.15,
  },
  '1/heights': { sky: 'highland', hills: 7, ground: 'snow', grass: 0.8, trees: { pine: 1 } },
  '1/port': { sky: 'sea', hills: 2, trees: COAST_WOOD },
  '2/garden': { sky: 'india', hills: 1, trees: GARDEN },
  '2/khataeti': {
    sky: 'steppe',
    hills: 3,
    rim: 0.3,
    ground: 'steppe',
    grass: 0.75,
    trees: STEPPE_TREES,
    edgeTrees: STEPPE_EDGE,
    wooded: 0.2,
  },
  '2/tents': { sky: 'night', hills: 1, trees: GREEN_WOOD },
  '2/coast': { sky: 'goldenSea', hills: 2.5, trees: COAST_WOOD },
  '3/border': { sky: 'autumn', ...BORDER },
  '3/city': { sky: 'day', ...CITY },
  '3/cityNight': { sky: 'night', ...CITY },
  '3/borderNight': { sky: 'night', ...BORDER },
  '4/reeds': { sky: 'steppe', ground: 'steppe', ...REEDS },
  '4/eastShore': { sky: 'goldenSea', hills: 3, trees: GREEN_WOOD },
  '4/huntPlain': {
    sky: 'dawn',
    hills: 2,
    rim: 0.25,
    ground: 'steppe',
    grass: 0.8,
    trees: STEPPE_TREES,
    edgeTrees: STEPPE_EDGE,
    wooded: 0.2,
  },
  '4/caravanShore': {
    sky: 'sea',
    hills: 2,
    rim: 0.6,
    ground: 'steppe',
    trees: { round: 0.5, thorn: 0.3, scrub: 0.2 },
    wooded: 0.5,
  },
  '5/gulansharo': { sky: 'sea', ...GULANSHARO },
  '5/gulanNight': { sky: 'night', ...GULANSHARO },
  '5/gulanMorning': { sky: 'seaMorning', ...GULANSHARO },
  '6/reedsSummer': {
    sky: 'summer',
    ...REEDS,
    trees: { round: 0.5, tall: 0.2, scrub: 0.2, blossom: 0.1 },
  },
  '6/pastures': { sky: 'summer', hills: 4, trees: GREEN_WOOD },
  '6/kajetiNight': { sky: 'kajetiNight', ...KAJETI },
  '6/kajetiDawn': { sky: 'redDawn', ...KAJETI },
  '7/coast': { sky: 'sea', hills: 2, trees: GREEN_WOOD },
  '7/arabia': { sky: 'overcast', ...ARABIA },
  '7/arabiaMeadow': { sky: 'overcast', ...ARABIA },
  '7/arabiaHome': { sky: 'dawn', ...ARABIA },
  '7/india': { sky: 'india', hills: 3, trees: GARDEN },
};
