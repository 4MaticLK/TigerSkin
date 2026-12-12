/* Palaces, the mosque and the Chachnagir's terraced palace by the sea: great blocks with an iwan in the front, round
   corner towers, bands of blue tiles, battlements and the domes the map paints on their roofs.
   Each builder takes a Masonry and a plan (buildings.js) and fills the plan's footprint exactly. */
import { clamp } from '../../engine/core.js';
import {
  bays,
  blockWithIwan,
  domesOf,
  flatRoof,
  groundBlock,
  minaret,
  roundTower,
  windowRow,
} from './buildingParts.js';
import { GRAIN, archFrame, archPanel } from './masonry.js';
import { putDoor, putHanging, putTileBand } from './openings.js';

const TOWER_RADIUS = 2.2; // metres; the round towers stand in the corners of the footprint

/* ---------- a palace ---------- */
export function buildPalace(masonry, plan) {
  const { box, style, doorSide } = plan;
  const height = clamp(Math.min(box.w, box.d) * 0.42, 8, 12);
  const iwan = blockWithIwan(masonry, box, height, style, doorSide, { rise: 4.5, share: 0.3 });
  flatRoof(masonry, box, height, style);
  masonry.addMerlons({ ...box, h: height }, style.trim, {
    width: 0.6,
    height: 0.7,
    gap: 0.7,
    lift: 0.9,
  });
  for (const facade of masonry.facades(box)) {
    const isFront = facade.name === doorSide;
    const isClear = along => !isFront || Math.abs(along - iwan.along) > iwan.width / 2 + 0.9;
    const spots = bays(facade.width, 3.6, TOWER_RADIUS * 2 + 0.5);
    windowRow(facade, spots, 1.6, style, { width: 0.9, height: 1.5, hasLattice: true }, isClear);
    windowRow(
      facade,
      spots,
      height * 0.55,
      style,
      { width: 1.1, height: 2.3, hasLattice: true, litShare: 0.7 },
      isClear,
    );
    putTileBand(
      facade,
      TOWER_RADIUS * 2,
      facade.width - TOWER_RADIUS * 2,
      height - 1.25,
      0.7,
      style.tiles,
    );
    if (!isFront) continue;
    for (const side of [-1, 1]) {
      const along = iwan.along + side * (iwan.width / 2 + 1.8);
      putHanging(facade, along, height - 0.3, style.tiles[2], 1.4, height * 0.45);
    }
  }
  cornerTowers(masonry, box, height + 2.5, style);
  domesOf(masonry, plan, height + 0.9);
}

function cornerTowers(masonry, box, height, style, cap = 'dome') {
  const inset = TOWER_RADIUS;
  for (const x of [inset, box.w - inset]) {
    for (const z of [inset, box.d - inset]) {
      roundTower(masonry, x, z, TOWER_RADIUS, height, style, { cap });
    }
  }
}

/* ---------- the mosque ---------- */
// a prayer hall under its dome, a tiled iwan for a gate, and a minaret at the front corner
export function buildMosque(masonry, plan) {
  const { box, style, doorSide } = plan;
  const height = 8.5;
  const iwan = blockWithIwan(masonry, box, height, style, doorSide, { rise: 5, share: 0.36 });
  flatRoof(masonry, box, height, style);
  for (const facade of masonry.facades(box)) {
    const isFront = facade.name === doorSide;
    const isClear = along => !isFront || Math.abs(along - iwan.along) > iwan.width / 2 + 0.8;
    const spots = bays(facade.width, 4, 2.6);
    windowRow(
      facade,
      spots,
      2.2,
      style,
      { width: 1.2, height: 3.2, hasLattice: true, litShare: 0.9 },
      isClear,
    );
    putTileBand(facade, 0.6, facade.width - 0.6, height - 1.2, 0.75, style.tiles);
  }
  domesOf(masonry, plan, height + 0.9, { drum: 0.55, rise: 1.08 });
  const front = masonry.facade(box, doorSide);
  const [x, , z] = front.spot(1.7, 0, -1.7);
  minaret(masonry, x, z, 27, style);
}

/* ---------- the Chachnagir's palace by the sea ---------- */
// level 1 is a low terrace with blind arcades and battlements, its roof a garden; level 2 the hall standing on it
export function buildTerrace(masonry, plan) {
  if (plan.hint.level === 2) {
    buildTerraceHall(masonry, plan);
    return;
  }
  const { box, style, doorSide } = plan;
  const height = 4.6;
  groundBlock(masonry, box, height, style.wall, GRAIN.blocks);
  flatRoof(masonry, box, height, style, { grain: GRAIN.blocks, parapet: 0.7 });
  masonry.addMerlons({ ...box, h: height }, style.wall, {
    width: 0.7,
    height: 0.8,
    gap: 0.6,
    lift: 0.7,
  });
  for (const facade of masonry.facades(box)) {
    const spots = bays(facade.width, 3.2, 1.2);
    const gateAt = facade.name === doorSide ? spots[Math.floor(spots.length / 2)] : null;
    for (const along of spots) {
      if (along === gateAt) continue;
      facade.put(archPanel(2.0, 3.3), style.wallDark, along, 0.2, 0.02);
      facade.put(archFrame(2.0, 3.3, 0.2, 0.16), style.trim, along, 0.2, 0);
    }
    if (gateAt !== null) putDoor(facade, gateAt, style, { width: 2.4, height: 3.4 });
    facade.putBox(style.trim, facade.width / 2, height - 0.5, facade.width + 0.1, 0.22, 0.2);
  }
}

function buildTerraceHall(masonry, plan) {
  const { box, style, doorSide } = plan;
  const terrace = 4.6; // the hall's floor is the roof of level 1
  const height = 11;
  groundBlock(masonry, box, height, style.wall, GRAIN.blocks);
  flatRoof(masonry, box, height, style, { grain: GRAIN.blocks });
  masonry.addMerlons({ ...box, h: height }, style.trim, {
    width: 0.6,
    height: 0.7,
    gap: 0.6,
    lift: 0.9,
  });
  for (const facade of masonry.facades(box)) {
    const spots = bays(facade.width, 3.4, 1.4);
    const doorAt = facade.name === doorSide ? spots[Math.floor(spots.length / 2)] : null;
    if (doorAt !== null) {
      putDoor(facade, doorAt, style, { width: 1.8, height: 2.9, up: terrace + 0.7 });
    }
    const isFree = along => along !== doorAt;
    windowRow(
      facade,
      spots,
      terrace + 1.3,
      style,
      { width: 1.1, height: 2.4, hasLattice: true, litShare: 0.8 },
      isFree,
    );
    putTileBand(facade, 0.5, facade.width - 0.5, height - 1.3, 0.7, style.tiles);
  }
  domesOf(masonry, plan, height + 0.9);
}
