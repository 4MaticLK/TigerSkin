/* What a mason and a carpenter put on a wall: doors, windows, balconies, awnings, carpets and bands of trim.
   Every function here takes a Facade (masonry.js) and places by metres along the wall and up it. */
import * as THREE from 'three';
import { mixColor } from '../shapes.js';
import {
  DARK_WOOD,
  GOLD,
  GRAIN,
  LAMPLIGHT,
  WOOD,
  archFrame,
  archPanel,
  arcadeWall,
  boxShape,
} from './masonry.js';

const GLASS = '#3a2c30'; // the dark of a room seen through a window

/* An arched window. style: { trim, shutter } colours; options: width, height, hasShutters, hasLattice, litShare (how
   many of these windows have a lamp at night, 0 to 1) */
export function putWindow(facade, along, up, style, options = {}) {
  const { width = 0.9, height = 1.6, hasShutters, hasLattice, litShare = 0.45 } = options;
  const { masonry } = facade;
  const isLit = masonry.isNight && masonry.random() < litShare;
  const pane = isLit ? mixColor(LAMPLIGHT, '#ff8a3a', masonry.random() * 0.5) : GLASS;
  facade.put(archPanel(width, height), pane, along, up, 0.03, { isLamp: isLit });
  facade.put(archFrame(width, height, 0.14, 0.14), style.trim, along, up, 0);
  facade.putBox(style.trim, along, up - 0.16, width + 0.5, 0.16, 0.3);
  if (hasLattice) putLattice(facade, along, up, width, height * 0.78, style.lattice || WOOD, 0.06);
  if (!hasShutters) return;
  for (const side of [-1, 1]) {
    const shutterAlong = along + side * (width * 0.78 + 0.1);
    facade.putBox(style.shutter, shutterAlong, up, width * 0.46, height * 0.8, 0.12, { out: 0.02 });
    facade.putBox(
      mixColor(style.shutter, '#000000', 0.25),
      shutterAlong,
      up + height * 0.1,
      width * 0.28,
      height * 0.58,
      0.13,
      { out: 0.03 },
    );
  }
}

// crossed laths
function putLattice(facade, along, up, width, height, color, out) {
  const uprights = Math.max(2, Math.round(width / 0.35));
  for (let i = 1; i < uprights; i++) {
    const spot = along - width / 2 + (i / uprights) * width;
    facade.putBox(color, spot, up, 0.06, height, 0.06, { out });
  }
  const rails = Math.max(2, Math.round(height / 0.45));
  for (let i = 1; i < rails; i++) {
    facade.putBox(color, along, up + (i / rails) * height, width, 0.06, 0.06, { out });
  }
}

// a pair of wooden leaves in an arched frame, with a step before it; `out` moves it off the wall
export function putDoor(facade, along, style, options = {}) {
  const { width = 1.7, height = 2.7, out = 0, up = 0 } = options;
  const wood = style.door || WOOD;
  const thickness = Math.max(0.2, width * 0.13);
  facade.put(archFrame(width, height, thickness, 0.26), style.trim, along, up, out);
  facade.put(archPanel(width, height), wood, along, up, out + 0.04);
  const planks = Math.max(4, Math.round(width / 0.45));
  for (let i = 1; i < planks; i++) {
    const spot = along - width / 2 + (i / planks) * width;
    const isMiddle = i * 2 === planks;
    const edge = Math.abs(i / planks - 0.5) * 2;
    const tall = height * (0.97 - 0.4 * edge * edge);
    const dark = mixColor(wood, '#140a06', 0.55);
    facade.putBox(dark, spot, up, isMiddle ? 0.09 : 0.04, tall, 0.1, { out: out + 0.01 });
  }
  for (const rise of [0.2, 0.52]) {
    facade.putBox(style.metal || GOLD, along, up + height * rise, width * 0.92, 0.09, 0.12, {
      out,
    });
  }
  if (!up) {
    facade.putBox(mixColor(style.trim, '#8a7a68', 0.4), along, -0.6, width + 1, 0.75, 0.9, { out });
  }
}

// a flat band along the whole wall
export function putBand(facade, up, height, color, depth = 0.16) {
  facade.putBox(color, facade.width / 2, up, facade.width + depth * 0.6, height, depth);
}

// a row of tiles in two colours, the blue-green ornament of great gates
export function putTileBand(facade, from, to, up, height, colors) {
  const count = Math.max(3, Math.round((to - from) / (height * 1.1)));
  const step = (to - from) / count;
  facade.putBox(colors[0], (from + to) / 2, up, to - from, height, 0.14);
  for (let i = 0; i < count; i++) {
    const shape = boxShape(height * 0.5, height * 0.5, 0.06);
    facade.put(
      shape,
      colors[1 + (i % (colors.length - 1))],
      from + (i + 0.5) * step,
      up + height / 2,
      0.1,
      {
        roll: Math.PI / 4,
      },
    );
  }
}

// the ends of the roof beams, sticking out under the roof
export function putBeamEnds(facade, up, color = DARK_WOOD) {
  const count = Math.round(facade.width / 1.25);
  for (let i = 0; i < count; i++) {
    facade.putBox(color, ((i + 0.5) / count) * facade.width, up, 0.2, 0.2, 0.55);
  }
}

/* A closed wooden balcony with lattice windows, as on the houses of old Arab and Georgian towns. */
export function putBalcony(facade, along, up, style, width = 2.4, height = 2.3) {
  const wood = style.balcony || WOOD;
  const dark = mixColor(wood, '#1a0e08', 0.4);
  const depth = 1;
  facade.putBox(wood, along, up, width, height, depth);
  facade.putBox(dark, along, up - 0.14, width + 0.24, 0.18, depth + 0.16);
  facade.putBox(dark, along, up + height, width + 0.36, 0.16, depth + 0.26);
  facade.put(
    boxShape(width + 0.3, 0.12, depth + 0.3),
    style.shutter,
    along,
    up + height + 0.28,
    depth * 0.45,
    {
      lean: 0.22,
    },
  );
  const bays = Math.round(width / 0.8);
  for (let i = 0; i < bays; i++) {
    const bay = along - width / 2 + ((i + 0.5) / bays) * width;
    const pane = facade.masonry.isNight ? LAMPLIGHT : GLASS;
    const isLamp = facade.masonry.isNight;
    facade.put(archPanel(0.56, 1.25), pane, bay, up + 0.8, depth, { isLamp });
    facade.put(archFrame(0.56, 1.25, 0.07, 0.07), dark, bay, up + 0.8, depth - 0.02);
    facade.putBox(dark, bay, up + 0.12, 0.5, 0.45, 0.06, { out: depth });
  }
  for (const side of [-1, 1]) {
    const bracket = along + side * width * 0.36;
    facade.put(boxShape(0.16, 1.15, 0.16), dark, bracket, up - 0.55, 0.36, { lean: 0.75 });
  }
}

// an open gallery: a floor on brackets, a rail, posts and a sloping roof, the whole width from `from` to `to`
export function putGallery(facade, from, to, up, style, height = 2.5) {
  const wood = style.balcony || WOOD;
  const dark = mixColor(wood, '#1a0e08', 0.35);
  const middle = (from + to) / 2;
  const width = to - from;
  const depth = 1.15;
  facade.putBox(dark, middle, up - 0.18, width, 0.18, depth);
  facade.putBox(wood, middle, up + 0.85, width, 0.1, 0.12, { out: depth - 0.12 });
  const posts = Math.max(2, Math.round(width / 1.9));
  for (let i = 0; i <= posts; i++) {
    const spot = from + 0.1 + (i / posts) * (width - 0.2);
    facade.putBox(wood, spot, up, 0.16, height, 0.16, { out: depth - 0.14 });
    facade.put(boxShape(0.14, 0.9, 0.14), dark, spot, up - 0.5, 0.36, { lean: 0.8 });
  }
  const rails = Math.round(width / 0.32);
  for (let i = 1; i < rails; i++) {
    facade.putBox(wood, from + (i / rails) * width, up, 0.06, 0.86, 0.06, { out: depth - 0.1 });
  }
  facade.put(
    boxShape(width + 0.4, 0.14, depth + 0.5),
    style.roof || dark,
    middle,
    up + height + 0.16,
    depth * 0.5,
    {
      lean: 0.24,
    },
  );
}

// striped cloth over a shop front, on two poles
export function putAwning(facade, along, up, width, colors) {
  const stripes = Math.max(4, Math.round(width / 0.5));
  const reach = 1.5;
  for (let i = 0; i < stripes; i++) {
    const spot = along - width / 2 + ((i + 0.5) / stripes) * width;
    const color = colors[i % colors.length];
    facade.put(boxShape(width / stripes, 0.05, reach), color, spot, up, reach * 0.47, {
      lean: 0.38,
    });
    facade.put(boxShape(width / stripes, 0.3, 0.05), color, spot, up - 0.43, reach * 0.94);
  }
}

// a shop counter under its awning, with heaps of fruit or bolts of cloth
export function putStall(facade, along, width, random) {
  const goods = ['#d98a2b', '#b8322a', '#7a9a3a', '#c8506a', '#e2c04a', '#3f7a8a'];
  facade.putBox(WOOD, along, 0, width, 0.85, 0.9);
  facade.putBox(DARK_WOOD, along, 0.8, width + 0.16, 0.1, 1.02);
  const heaps = Math.round(width / 0.55);
  const heap = new THREE.SphereGeometry(0.27, 7, 4);
  for (let i = 0; i < heaps; i++) {
    const spot = along - width / 2 + ((i + 0.5) / heaps) * width;
    const color = goods[Math.floor(random() * goods.length)];
    facade.put(heap, color, spot, 0.9, 0.45, { size: [1, 0.8, 1.2] });
  }
}

// a carpet hung out over a wall
export function putCarpet(facade, along, top, color, width = 1.3, length = 2.1) {
  const border = mixColor(color, '#f4e4c0', 0.75);
  facade.putBox(border, along, top - length, width, length, 0.12);
  facade.putBox(color, along, top - length + 0.14, width - 0.28, length - 0.28, 0.14, {
    out: 0.02,
  });
  for (const share of [0.28, 0.5, 0.72]) {
    facade.put(boxShape(0.3, 0.3, 0.05), border, along, top - length * share, 0.14, {
      roll: Math.PI / 4,
    });
  }
}

// a long banner painted with a gold disc, for palaces and forts
export function putHanging(facade, along, top, color, width, length) {
  facade.putBox(GOLD, along, top - 0.1, width + 0.4, 0.16, 0.24);
  facade.putBox(color, along, top - length, width, length, 0.16);
  facade.putBox(GOLD, along, top - length, width, 0.16, 0.18);
  const disc = new THREE.CircleGeometry(width * 0.28, 14);
  facade.put(disc, GOLD, along, top - length * 0.42, 0.14);
}

/* An iwan: a great gate house with a deep arched niche, its door at the back. It stands flush with the wall line and
   reaches `depth` behind it; whatever block is behind must leave it free. Returns the block it fills. */
export function putIwan(facade, along, style, { width, height, depth, openWidth, openHeight }) {
  const grain = style.grain ?? GRAIN.plaster;
  const from = along - width / 2;
  const front = arcadeWall(width, height, [[width / 2, openWidth, openHeight]], depth);
  facade.put(front, style.wall, from, 0, -depth, { grain });
  // foundation, back wall and roof
  facade.putBox(style.wall, along, -1.5, width, 1.5, depth, { out: -depth + 0.05, grain });
  facade.putBox(style.recess || style.wallDark, along, 0, openWidth + 0.3, openHeight + 0.3, 0.4, {
    out: -depth,
    grain,
  });
  const reach = depth - 0.25;
  putDoor(facade, along, style, {
    width: openWidth * 0.42,
    height: openHeight * 0.5,
    out: -reach + 0.05,
  });
  for (const side of [-1, 1]) {
    putWindow(facade, along + side * openWidth * 0.36, openHeight * 0.36, style, {
      width: openWidth * 0.1,
      height: openHeight * 0.16,
    });
  }
  facade.put(archFrame(openWidth, openHeight, 0.4, 0.2), style.trim, along, 0.02, 0);
  const tiles = style.tiles || ['#2f7a80', '#e8d6a0', '#1f4e6a'];
  putTileBand(facade, from + 0.5, from + width - 0.5, height - 1.5, 0.85, tiles);
  for (const side of [-1, 1]) {
    facade.putBox(tiles[0], along + side * (width / 2 - 0.55), 0.6, 0.55, height - 2.6, 0.12);
    facade.putBox(style.trim, along + side * (width / 2 - 0.55), 0.6, 0.2, height - 2.6, 0.17);
  }
  facade.putBox(style.trim, along, height - 0.35, width + 0.2, 0.35, 0.3);
}
