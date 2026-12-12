/* Pieces that many kinds of building share: rows of windows between the doors, a flat roof with its parapet, a block
   with an iwan let into it, round towers, a minaret and the domes of a plan. All in metres from the building's corner. */
import * as THREE from 'three';
import { mixColor } from '../shapes.js';
import { FOUNDATION, GOLD, GRAIN, archPanel } from './masonry.js';
import { putDoor, putIwan, putWindow } from './openings.js';

export const STOREY = 3.3; // metres from floor to floor

// the middles of `count` equal bays along a wall, or as many as fit at about `spacing` metres
export function bays(width, spacing, margin = 1.2) {
  const count = Math.max(1, Math.round((width - margin * 2) / spacing));
  const step = (width - margin * 2) / count;
  return Array.from({ length: count }, (unused, i) => margin + step * (i + 0.5));
}

// the bay nearest the middle of the wall
export function middleBay(spots, width) {
  return spots.reduce((best, spot) =>
    Math.abs(spot - width / 2) < Math.abs(best - width / 2) ? spot : best,
  );
}

// windows at every bay of one floor, except those `isFree` turns down
export function windowRow(facade, spots, up, style, options, isFree = () => true) {
  for (const along of spots) {
    if (isFree(along)) putWindow(facade, along, up, style, options);
  }
}

/* A flat roof: a darker floor inside a parapet capped with trim, the look of the painted maps from above.
   Returns the height of the roof floor. */
export function flatRoof(
  masonry,
  box,
  height,
  style,
  { parapet = 0.9, grain = GRAIN.plaster } = {},
) {
  const foot = box.y || 0;
  const top = foot + height;
  const inset = 0.35;
  const roofFloor = {
    x: box.x + inset,
    z: box.z + inset,
    w: box.w - inset * 2,
    d: box.d - inset * 2,
  };
  masonry.addBlock({ ...roofFloor, y: top, h: 0.06 }, style.wallDark, GRAIN.plaster);
  const edge = { x: box.x, z: box.z, w: box.w, d: box.d, y: foot, h: height };
  masonry.addParapet(edge, parapet, style.wall, grain);
  const capped = {
    x: box.x - 0.06,
    z: box.z - 0.06,
    w: box.w + 0.12,
    d: box.d + 0.12,
    y: top + parapet,
    h: 0.12,
  };
  masonry.addParapet({ ...capped, y: top + parapet - 0.12 }, 0.12, style.trim, GRAIN.smooth, 0.47);
  return top;
}

// a block of the given height on the ground (with its foundation), from a footprint
export function groundBlock(masonry, box, height, color, grain) {
  masonry.addBlock({ x: box.x, z: box.z, w: box.w, d: box.d, h: height }, color, grain);
}

/* The footprint of `box` with a rectangle cut out of it, as boxes: the cut stands against one side of the box.
   Used to leave room for an iwan, which brings its own walls. */
export function cutOut(box, cut) {
  const xs = [box.x, cut.x, cut.x + cut.w, box.x + box.w].sort((a, b) => a - b);
  const zs = [box.z, cut.z, cut.z + cut.d, box.z + box.d].sort((a, b) => a - b);
  const pieces = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const piece = { x: xs[i], z: zs[j], w: xs[i + 1] - xs[i], d: zs[j + 1] - zs[j] };
      if (piece.w < 0.01 || piece.d < 0.01) continue;
      const middleX = piece.x + piece.w / 2;
      const middleZ = piece.z + piece.d / 2;
      const isInCut =
        middleX > cut.x && middleX < cut.x + cut.w && middleZ > cut.z && middleZ < cut.z + cut.d;
      if (!isInCut) pieces.push(piece);
    }
  }
  return pieces;
}

// the rectangle of the map covered by a stretch of a facade, from `from` to `to` along it and `reach` into the block
export function facadeArea(facade, from, to, reach) {
  const [x1, , z1] = facade.spot(from, 0, 0);
  const [x2, , z2] = facade.spot(to, 0, -reach);
  return { x: Math.min(x1, x2), z: Math.min(z1, z2), w: Math.abs(x1 - x2), d: Math.abs(z1 - z2) };
}

/* A main block of `height` with a great iwan let into the middle of its `side`, rising `rise` above the roof.
   Returns the iwan's measures. */
export function blockWithIwan(
  masonry,
  box,
  height,
  style,
  side,
  { rise = 3, share = 0.32, grain } = {},
) {
  const facade = masonry.facade(box, side);
  const width = Math.min(facade.width * share, 18);
  const depth = Math.min(3.2, width * 0.35);
  const along = facade.width / 2;
  const iwanHeight = height + rise;
  const iwan = {
    width,
    height: iwanHeight,
    depth,
    openWidth: width * 0.62,
    openHeight: iwanHeight * 0.74,
  };
  const area = facadeArea(facade, along - width / 2, along + width / 2, depth);
  for (const piece of cutOut(box, area)) groundBlock(masonry, piece, height, style.wall, grain);
  putIwan(facade, along, { ...style, grain }, iwan);
  // the top of the iwan's own walls, seen from the roof
  masonry.addBlock({ ...area, y: iwanHeight - 0.1, h: 0.1 }, style.wall, grain);
  return { ...iwan, along, facade };
}

// a round tower standing in a corner of the footprint, its middle `radius` in from both walls
export function roundTower(
  masonry,
  x,
  z,
  radius,
  height,
  style,
  { grain = GRAIN.plaster, cap = 'dome' } = {},
) {
  masonry.add({
    shape: new THREE.CylinderGeometry(radius, radius * 1.08, height + FOUNDATION, 14),
    color: style.wall,
    at: [x, (height - FOUNDATION) / 2, z],
    grain,
  });
  masonry.add({
    shape: new THREE.CylinderGeometry(radius * 1.12, radius * 1.12, 0.35, 14),
    color: style.trim,
    at: [x, height - 0.6, z],
  });
  if (cap === 'dome') {
    masonry.addDome(x, z, height, radius * 0.9, { ...style, drum: 0.15 });
  } else if (cap === 'cone') {
    masonry.add({
      shape: new THREE.ConeGeometry(radius * 1.2, radius * 2.2, 14),
      color: style.roof || style.wallDark,
      at: [x, height + radius * 1.1, z],
    });
  }
}

/* A minaret: a slim round shaft on a square foot, a balcony for the call to prayer, a lantern and a pointed cap. */
export function minaret(masonry, x, z, height, style) {
  const radius = 1.1;
  masonry.add({
    shape: new THREE.BoxGeometry(radius * 2.6, 6 + FOUNDATION, radius * 2.6),
    color: style.wall,
    at: [x, (6 - FOUNDATION) / 2, z],
    grain: GRAIN.plaster,
  });
  masonry.add({
    shape: new THREE.CylinderGeometry(radius * 0.85, radius, height - 6, 12),
    color: style.wall,
    at: [x, 6 + (height - 6) / 2, z],
    grain: GRAIN.plaster,
  });
  for (const rise of [0.35, 0.62]) {
    masonry.add({
      shape: new THREE.CylinderGeometry(radius * 0.95, radius * 0.95, 0.6, 12),
      color: style.tiles[0],
      at: [x, 6 + (height - 6) * rise, z],
    });
  }
  const balcony = height - 3.2;
  masonry.add({
    shape: new THREE.CylinderGeometry(radius * 1.55, radius * 0.9, 0.9, 12),
    color: style.trim,
    at: [x, balcony, z],
  });
  masonry.add({
    shape: new THREE.CylinderGeometry(radius * 1.5, radius * 1.5, 0.7, 12, 1, true),
    color: mixColor(style.trim, '#000000', 0.15),
    at: [x, balcony + 0.8, z],
  });
  masonry.add({
    shape: new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, 2.4, 10),
    color: style.wall,
    at: [x, balcony + 1.6, z],
    grain: GRAIN.plaster,
  });
  masonry.add({
    shape: new THREE.ConeGeometry(radius * 0.85, 2.6, 10),
    color: style.dome,
    at: [x, balcony + 4.1, z],
  });
  masonry.addFinial(x, balcony + 5.3, z, 1.2);
}

// the domes the map shows, each on a drum on the roof at `roofHeight`
export function domesOf(masonry, plan, roofHeight, extra = {}) {
  for (const dome of plan.domes) {
    masonry.addDome(dome.x, dome.z, roofHeight, dome.r, { ...plan.style, ...extra });
  }
}

// a door in the middle of the side
export function mainDoor(facade, style, options = {}) {
  putDoor(facade, facade.width / 2, style, options);
}

// a narrow slit for archers
export function slit(facade, along, up, color, height = 1.3) {
  facade.put(archPanel(0.28, height), color, along, up, 0.03);
}

export { GOLD };
