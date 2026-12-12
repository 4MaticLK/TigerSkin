/* Houses: the flat-roofed town houses of Arabia, the merchants' houses of Gulansharo with their wooden galleries, the
   herdsmen's stone huts of the heights, and the stone tower houses inside the Kajeti walls.
   Each builder takes a Masonry and a plan (buildings.js) and fills the plan's footprint exactly. */
import * as THREE from 'three';
import { mixColor } from '../shapes.js';
import {
  STOREY,
  bays,
  domesOf,
  flatRoof,
  groundBlock,
  middleBay,
  slit,
  windowRow,
} from './buildingParts.js';
import { DARK_WOOD, FOUNDATION, GRAIN, WOOD, boxShape } from './masonry.js';
import {
  putAwning,
  putBalcony,
  putBand,
  putBeamEnds,
  putCarpet,
  putDoor,
  putGallery,
} from './openings.js';

const CARPET_COLORS = ['#8e2b22', '#2f4a7a', '#7a2a4a', '#a8642a'];
const AWNING_COLORS = [
  ['#c84a3a', '#efe4cc'],
  ['#2f6a6a', '#efe4cc'],
  ['#d9a441', '#8e2b22'],
];

/* ---------- the town house ---------- */
/* options: storeys, hasGallery (a wooden gallery along the front), hasShops (awnings over the ground floor).
   A large house is two wings of different heights, as town houses grew. */
export function buildHouse(masonry, plan, options = {}) {
  const { box, random } = plan;
  const looks = {
    hasShutters: random() < 0.6,
    hasBeams: random() < 0.4,
    carpet: CARPET_COLORS[Math.floor(random() * CARPET_COLORS.length)],
    spacing: 3.4 + random() * 1.2,
    wall: mixColor(
      plan.style.wall,
      WALL_TINTS[Math.floor(random() * WALL_TINTS.length)],
      random() * 0.18,
    ),
  };
  const style = { ...plan.style, wall: looks.wall };
  const storeys = options.storeys ?? storeysFor(box, random);
  let tallest = 0;
  for (const [i, wing] of wingsOf(box, random).entries()) {
    const wingStoreys = Math.max(1, storeys - (i > 0 ? 1 : 0));
    const height = wingStoreys * STOREY + 0.5;
    tallest = Math.max(tallest, height);
    groundBlock(masonry, wing, height, style.wall, GRAIN.plaster);
    flatRoof(masonry, wing, height, style);
    for (const facade of masonry.facades(wing)) {
      dressFacade(facade, { ...plan, style }, wingStoreys, looks, options);
    }
    if (i === 0 && wing.w * wing.d > 120 && random() < 0.6) {
      roomOnRoof(masonry, { ...plan, box: wing, style }, height);
    } else if (random() < 0.5) {
      windCatcher(masonry, wing, height, style);
    }
  }
  domesOf(masonry, { ...plan, style }, tallest);
}

const WALL_TINTS = ['#ffffff', '#e8b880', '#d8c8b0', '#f0d0b0'];

// one wing, or two side by side along the longer side, the first the taller
function wingsOf(box, random) {
  if (box.w * box.d < 300 || random() < 0.25) return [box];
  const share = 0.45 + random() * 0.2;
  if (box.w >= box.d) {
    const split = box.w * share;
    const first = { ...box, w: split };
    const second = { ...box, x: box.x + split, w: box.w - split };
    return random() < 0.5 ? [first, second] : [second, first];
  }
  const split = box.d * share;
  const first = { ...box, d: split };
  const second = { ...box, z: box.z + split, d: box.d - split };
  return random() < 0.5 ? [first, second] : [second, first];
}

// a wind tower: a square shaft with open vents at the top that catches the breeze for the rooms below
function windCatcher(masonry, wing, roof, style) {
  const size = 1.6;
  const tower = {
    x: wing.x + wing.w * 0.25,
    z: wing.z + wing.d * 0.3,
    w: size,
    d: size,
    y: roof,
    h: 3.2,
  };
  masonry.addBlock(tower, style.wall, GRAIN.plaster);
  masonry.addBlock(
    {
      ...tower,
      x: tower.x - 0.1,
      z: tower.z - 0.1,
      w: size + 0.2,
      d: size + 0.2,
      y: roof + 3.2,
      h: 0.2,
    },
    style.trim,
  );
  for (const facade of masonry.facades(tower)) {
    facade.putBox('#2a1e1a', size / 2, 1.9, 0.9, 1.0, 0.06);
  }
}

function storeysFor(box, random) {
  const area = box.w * box.d;
  if (area < 160) return random() < 0.5 ? 1 : 2;
  if (area > 520) return 3;
  return random() < 0.2 ? 3 : 2;
}

// doors, windows, balconies and bands of one outer wall of a town house
function dressFacade(facade, plan, storeys, looks, options) {
  const { style, random, doorSide } = plan;
  const isFront = facade.name === doorSide;
  const spots = bays(facade.width, looks.spacing);
  const doorAt = isFront ? middleBay(spots, facade.width) : sideDoorSpot(spots, random);
  const isFree = taken => along => taken === null || Math.abs(along - taken) > 0.5;
  if (doorAt !== null) {
    const size = isFront ? { width: 1.8, height: 2.8 } : { width: 1.3, height: 2.3 };
    putDoor(facade, doorAt, style, size);
  }
  if (isFront && options.hasShops) {
    shopFronts(facade, spots, doorAt, random);
  } else {
    windowRow(
      facade,
      spots,
      1.5,
      style,
      { width: 0.7, height: 1.0, hasLattice: true },
      isFree(doorAt),
    );
  }
  const bandColor = mixColor(style.trim, style.wall, 0.45);
  for (let floor = 1; floor < storeys; floor++) {
    putBand(facade, floor * STOREY - 0.12, 0.24, bandColor);
    const up = floor * STOREY + 0.7;
    const wantsBalcony =
      floor === 1 && spots.length > 1 && (isFront ? random() < 0.85 : random() < 0.3);
    const balconyAt = wantsBalcony ? (doorAt ?? middleBay(spots, facade.width)) : null;
    if (balconyAt !== null && !(isFront && options.hasGallery)) {
      putBalcony(facade, balconyAt, up - 0.5, style);
    }
    const upperOptions = { width: 0.9, height: 1.7, hasShutters: looks.hasShutters };
    windowRow(facade, spots, up, style, upperOptions, isFree(balconyAt));
    if (isFront && random() < 0.35) {
      const spot = spots[Math.floor(random() * spots.length)];
      if (spot !== balconyAt) putCarpet(facade, spot, up - 0.15, looks.carpet);
    }
  }
  if (isFront && options.hasGallery && storeys > 1) {
    putGallery(facade, 0.5, facade.width - 0.5, STOREY, style);
  }
  if (looks.hasBeams) putBeamEnds(facade, storeys * STOREY + 0.1);
}

// a second, smaller door on a side wall now and then
function sideDoorSpot(spots, random) {
  if (spots.length < 3 || random() > 0.4) return null;
  return random() < 0.5 ? spots[0] : spots[spots.length - 1];
}

// shop openings with striped awnings on the ground floor
function shopFronts(facade, spots, doorAt, random) {
  const colors = AWNING_COLORS[Math.floor(random() * AWNING_COLORS.length)];
  for (const along of spots) {
    if (doorAt !== null && Math.abs(along - doorAt) < 0.5) continue;
    facade.putBox('#2a1e1a', along, 0.2, 2.2, 2.1, 0.08);
    facade.putBox(WOOD, along, 0, 2.5, 0.9, 0.3);
    facade.putBox(DARK_WOOD, along, 0.88, 2.6, 0.1, 0.36);
    putAwning(facade, along, 2.75, 2.7, colors);
  }
}

// a room on the roof, in the corner away from the main door, with its own little parapet
function roomOnRoof(masonry, plan, roof) {
  const { box, style, random, doorSide } = plan;
  const width = Math.min(box.w * 0.42, 7);
  const depth = Math.min(box.d * 0.45, 6);
  const towardEast = random() < 0.5;
  const atBack = doorSide === 'south' || doorSide === 'east' ? 0 : 1;
  const room = {
    x: towardEast ? box.w - width - 0.4 : 0.4,
    z: atBack ? box.d - depth - 0.4 : 0.4,
    w: width,
    d: depth,
    y: roof,
    h: 2.8,
  };
  masonry.addBlock(room, style.wall, GRAIN.plaster);
  flatRoof(masonry, room, 2.8, style, { parapet: 0.5 });
  const front = masonry.facade(room, atBack ? 'north' : 'south');
  putDoor(front, width * 0.3, style, { width: 1.0, height: 2.1 });
  windowRow(front, [width * 0.72], 0.9, style, { width: 0.8, height: 1.2, hasLattice: true });
}

/* ---------- the merchants of Gulansharo ---------- */
export function buildMerchantHouse(masonry, plan) {
  const storeys = plan.box.w * plan.box.d > 600 ? 3 : 2;
  buildHouse(masonry, plan, { storeys, hasGallery: true, hasShops: !plan.domes.length });
}

/* ---------- the herdsmen's huts of the heights ---------- */
// one storey of rough stone under a flat roof of earth on timber, a porch of poles in front, smoke over the hearth
export function buildStoneHouse(masonry, plan) {
  const { box, style, random, doorSide } = plan;
  const stone = mixColor(style.rock, '#d8c8a8', 0.3);
  const height = 3.1 + random() * 0.5;
  const earth = '#7a6a48';
  groundBlock(masonry, box, height, stone, GRAIN.rubble);
  masonry.addBlock(
    { x: -0.4, z: -0.4, w: box.w + 0.8, d: box.d + 0.8, y: height, h: 0.35 },
    DARK_WOOD,
  );
  masonry.addBlock(
    { x: -0.25, z: -0.25, w: box.w + 0.5, d: box.d + 0.5, y: height + 0.35, h: 0.3 },
    earth,
    GRAIN.rubble,
  );
  for (const facade of masonry.facades(box)) {
    const isFront = facade.name === doorSide;
    const spots = bays(facade.width, 4.2, 1.6);
    const doorAt = isFront ? middleBay(spots, facade.width) : null;
    if (doorAt !== null) {
      putDoor(facade, doorAt, { ...style, trim: stone, door: WOOD }, { width: 1.3, height: 2.1 });
    }
    for (const along of spots) {
      if (along === doorAt) continue;
      facade.putBox('#2a1e1a', along, 1.3, 0.7, 0.7, 0.06);
      facade.putBox(DARK_WOOD, along, 2.0, 1.0, 0.16, 0.22);
      facade.putBox(style.shutter, along - 0.6, 1.25, 0.4, 0.8, 0.1);
    }
    putBeamEnds(facade, height + 0.08);
    if (isFront) porch(facade, height);
  }
  // the chimney over the hearth, and a pile of firewood against the back
  masonry.add({
    shape: boxShape(0.9, 1.6, 0.9),
    color: stone,
    at: [box.w * 0.7, height + 1.1, box.d * 0.35],
    grain: GRAIN.rubble,
  });
  woodPile(masonry.facade(box, oppositeOf(doorSide)), box);
}

function porch(facade, height) {
  const from = facade.width * 0.15;
  const to = facade.width * 0.85;
  const posts = 3;
  for (let i = 0; i <= posts; i++) {
    facade.putBox(WOOD, from + ((to - from) * i) / posts, 0, 0.18, height - 0.4, 0.18, {
      out: 1.6,
    });
  }
  facade.put(boxShape(to - from + 0.6, 0.12, 2.2), DARK_WOOD, (from + to) / 2, height - 0.25, 1.0, {
    lean: 0.16,
  });
}

function woodPile(facade, box) {
  const log = new THREE.CylinderGeometry(0.11, 0.11, 1.6, 6);
  const length = Math.min(box.w, box.d) * 0.5;
  for (let row = 0; row < 4; row++) {
    const count = Math.round(length / 0.24) - row;
    for (let i = 0; i < count; i++) {
      const along = facade.width * 0.3 + (i + row * 0.5) * 0.24;
      facade.put(log, i % 3 ? '#8a6a44' : '#6a4a30', along, 0.11 + row * 0.2, 0.15, {
        roll: Math.PI / 2,
      });
    }
  }
}

const OPPOSITE = { south: 'north', north: 'south', east: 'west', west: 'east' };
const oppositeOf = side => OPPOSITE[side];

/* ---------- the town inside the Kajeti walls ---------- */
// two storeys of dark cut stone, and a tall square tower at one corner with battlements and a pointed roof
export function buildFortHouse(masonry, plan) {
  const { box, style, random, doorSide } = plan;
  const height = 2 * STOREY + 0.6;
  groundBlock(masonry, box, height, style.wall, GRAIN.blocks);
  flatRoof(masonry, box, height, style, { grain: GRAIN.blocks, parapet: 0.6 });
  for (const facade of masonry.facades(box)) {
    const isFront = facade.name === doorSide;
    const spots = bays(facade.width, 4, 1.8);
    const doorAt = isFront ? middleBay(spots, facade.width) : null;
    if (doorAt !== null) {
      putDoor(facade, doorAt, { ...style, door: DARK_WOOD }, { width: 1.6, height: 2.6 });
    }
    const isFree = along => along !== doorAt;
    windowRow(facade, spots, 1.8, style, { width: 0.5, height: 0.9 }, isFree);
    windowRow(
      facade,
      spots,
      STOREY + 0.9,
      style,
      { width: 0.8, height: 1.5, hasShutters: true },
      isFree,
    );
    if (isFront) {
      putBalcony(facade, doorAt, STOREY + 0.3, { ...style, balcony: DARK_WOOD }, 2.6, 2.1);
    }
  }
  const towerSize = Math.min(5, box.w * 0.3, box.d * 0.3);
  const tower = {
    x: random() < 0.5 ? 0 : box.w - towerSize,
    z: random() < 0.5 ? 0 : box.d - towerSize,
    w: towerSize,
    d: towerSize,
  };
  stoneTower(masonry, tower, height + 7 + random() * 3, style);
}

// a square tower of cut stone with slits, battlements and a four-sided roof
export function stoneTower(masonry, tower, height, style) {
  groundBlock(masonry, tower, height, style.wall, GRAIN.blocks);
  const top = { ...tower, y: 0, h: height };
  masonry.addMerlons(top, style.wall, { width: 0.7, height: 0.9, gap: 0.5 });
  for (const facade of masonry.facades(top)) {
    for (const rise of [0.45, 0.72]) slit(facade, facade.width / 2, height * rise, '#1a1214');
    facade.putBox(style.trim, facade.width / 2, height - 0.5, facade.width + 0.2, 0.3, 0.2);
  }
  masonry.add({
    shape: new THREE.ConeGeometry(tower.w * 0.62, tower.w * 0.9, 4),
    color: mixColor(style.wallDark, '#000000', 0.2),
    at: [tower.x + tower.w / 2, height + tower.w * 0.45, tower.z + tower.d / 2],
    turn: [0, Math.PI / 4, 0],
  });
}

export { FOUNDATION };
