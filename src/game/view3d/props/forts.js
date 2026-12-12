/* Walled buildings: the caravanserai with its great gate and corner towers, the keep (the castle on the Kajeti rock,
   the fort in the pass of India) and the towers either side of a city gate.
   Each builder takes a Masonry and a plan (buildings.js) and fills the plan's footprint exactly. */
import * as THREE from 'three';
import { clamp } from '../../engine/core.js';
import { mixColor } from '../shapes.js';
import {
  bays,
  blockWithIwan,
  domesOf,
  flatRoof,
  roundTower,
  slit,
  windowRow,
} from './buildingParts.js';
import { GRAIN, arcadeWall, archFrame, archPanel, boxShape } from './masonry.js';
import { putDoor, putHanging, putTileBand } from './openings.js';

const SLIT = '#1a1214'; // the dark inside an arrow slit

/* ---------- the caravanserai ---------- */
// high blank walls round a yard, a tall gate, round towers at the corners and half towers between them
export function buildCaravanserai(masonry, plan) {
  const { box, style, doorSide } = plan;
  const height = 7.5;
  const iwan = blockWithIwan(masonry, box, height, style, doorSide, { rise: 3.5, share: 0.26 });
  flatRoof(masonry, box, height, style, { parapet: 0.5 });
  masonry.addMerlons({ ...box, h: height }, style.wall, {
    width: 0.8,
    height: 0.8,
    gap: 0.55,
    lift: 0.5,
  });
  const radius = 2.3;
  for (const x of [radius, box.w - radius]) {
    for (const z of [radius, box.d - radius]) {
      roundTower(masonry, x, z, radius, height + 1.6, style, { cap: 'none' });
    }
  }
  for (const facade of masonry.facades(box)) {
    const isFront = facade.name === doorSide;
    facade.putBox(
      mixColor(style.wall, '#000000', 0.12),
      facade.width / 2,
      -0.4,
      facade.width,
      1.6,
      0.3,
      {
        grain: GRAIN.blocks,
      },
    );
    const spots = bays(facade.width, 3.5, radius * 2 + 0.3);
    const isClear = along => !isFront || Math.abs(along - iwan.along) > iwan.width / 2 + 0.8;
    for (const along of spots.filter(isClear)) blindArch(facade, along, style);
    windowRow(facade, spots, 4.2, style, { width: 0.6, height: 1.1, hasLattice: true }, isClear);
    if (!isFront && facade.width > 24) halfTower(masonry, facade, height + 1, style);
    if (isFront) putTileBand(facade, 0.6, facade.width - 0.6, height - 1, 0.6, style.tiles);
  }
  domesOf(masonry, plan, height + 0.5);
}

// a shallow arched niche, which breaks up the long blank walls
function blindArch(facade, along, style) {
  const niche = mixColor(style.wall, style.wallDark, 0.6);
  facade.put(archPanel(2.3, 5), niche, along, 1.2, 0.02, { grain: GRAIN.plaster });
  facade.put(archFrame(2.3, 5, 0.18, 0.16), style.wall, along, 1.2, 0, { grain: GRAIN.plaster });
}

// a buttress tower in the middle of a long wall, half sunk into it
function halfTower(masonry, facade, height, style) {
  const radius = 1.6;
  const [x, , z] = facade.spot(facade.width / 2, 0, -radius);
  roundTower(masonry, x, z, radius, height, style, { cap: 'none' });
}

/* ---------- the keep ---------- */
// a battered stone base, walls of dark cut stone with slits, corbelled battlements and turrets at the corners
export function buildKeep(masonry, plan, options = {}) {
  const { box, style, doorSide } = plan;
  const height = options.height ?? clamp(Math.min(box.w, box.d) * 0.9, 11, 15);
  const inset = 0.5;
  const base = 3;
  masonry.add({
    shape: taperedFoot(box.w, base + 1.5, box.d, inset),
    color: mixColor(style.wall, '#000000', 0.15),
    at: [box.w / 2, (base - 1.5) / 2, box.d / 2],
    grain: GRAIN.rubble,
  });
  const body = {
    x: inset,
    z: inset,
    w: box.w - inset * 2,
    d: box.d - inset * 2,
    y: base,
    h: height - base,
  };
  masonry.addBlock(body, style.wall, GRAIN.blocks);
  const corbels = { ...body, x: body.x - 0.3, z: body.z - 0.3, w: body.w + 0.6, d: body.d + 0.6 };
  masonry.addBlock({ ...corbels, y: height - 0.6, h: 0.6 }, style.trim, GRAIN.smooth);
  flatRoof(masonry, { ...corbels, y: 0, h: height }, height, style, {
    grain: GRAIN.blocks,
    parapet: 0.4,
  });
  masonry.addMerlons({ ...corbels, y: 0, h: height + 0.4 }, style.wall, {
    width: 0.8,
    height: 1.0,
    gap: 0.55,
  });
  // dark stone needs pale dressings round its openings, or they cannot be seen
  const dressed = { ...style, trim: mixColor(style.wall, '#e8d8c0', 0.45) };
  for (const facade of masonry.facades(body)) {
    const isFront = facade.name === doorSide;
    const spots = bays(facade.width, 3.2, 1.6);
    for (const along of spots) slit(facade, along, height * 0.4 - base, SLIT);
    windowRow(facade, spots, height * 0.66 - base, dressed, {
      width: 0.7,
      height: 1.3,
      litShare: 0.6,
    });
    if (isFront) keepGate(masonry.facade(box, doorSide), dressed, height, options);
  }
  for (const x of [body.x, body.x + body.w]) {
    for (const z of [body.z, body.z + body.d]) turret(masonry, x, z, height, style);
  }
  domesOf(masonry, plan, height + 0.4, { drum: 0.6 });
}

function keepGate(facade, style, height, options) {
  const along = facade.width / 2;
  putDoor(
    facade,
    along,
    { ...style, door: '#3a2418', metal: '#5a5a5a' },
    { width: 2.2, height: 3.2 },
  );
  if (options.hasBanner) putHanging(facade, along, height - 1.2, style.trim, 1.6, height * 0.35);
}

// a box narrower at the top, the batter of a fortress's foot; it stands on its middle
function taperedFoot(width, height, depth, inset) {
  const shape = boxShape(width, height, depth).clone();
  const points = shape.attributes.position;
  for (let i = 0; i < points.count; i++) {
    if (points.getY(i) < 0) continue;
    points.setX(i, Math.sign(points.getX(i)) * (width / 2 - inset));
    points.setZ(i, Math.sign(points.getZ(i)) * (depth / 2 - inset));
  }
  shape.computeVertexNormals();
  return shape;
}

// a little round turret hung on a top corner, with a pointed roof
function turret(masonry, x, z, height, style) {
  const radius = 0.9;
  masonry.add({
    shape: new THREE.CylinderGeometry(radius, radius * 0.6, 3.8, 10),
    color: style.wall,
    at: [x, height - 0.5, z],
    grain: GRAIN.blocks,
  });
  masonry.add({
    shape: new THREE.ConeGeometry(radius * 1.25, 2.1, 10),
    color: style.trim,
    at: [x, height + 2.4, z],
  });
}

/* ---------- a tower of a city gate ---------- */
export function buildGateTower(masonry, plan) {
  buildKeep(masonry, plan, { height: 13, hasBanner: true });
  if (plan.hint.archTo) gateArch(masonry, plan, plan.hint.archTo);
}

// the arch of a city gate, from this tower to the one south of it; it stands open, for the map blocks no one there
function gateArch(masonry, { box, style }, span) {
  const thickness = 2.4;
  const height = 10.5;
  const wall = { x: 2.5, z: box.d, w: thickness, d: span, h: height };
  const facade = masonry.facade(wall, 'west');
  const opening = [span / 2, 9.5, 8.6];
  const grain = GRAIN.blocks;
  facade.put(arcadeWall(span, height, [opening], thickness), style.wall, 0, 0, -thickness, {
    grain,
  });
  for (const along of [1, span - 1]) {
    facade.putBox(style.wall, along, -1.5, 2, 1.6, thickness, { out: 0.05 - thickness, grain });
  }
  for (const side of ['west', 'east']) {
    const face = masonry.facade(wall, side);
    face.put(archFrame(opening[1], opening[2], 0.5, 0.2), style.trim, span / 2, 0.02, 0);
    putTileBand(face, 0.4, span - 0.4, height - 1.0, 0.7, style.tiles);
  }
  masonry.addMerlons(wall, style.wall, {
    width: 0.8,
    height: 1,
    gap: 0.55,
    sides: ['west', 'east'],
  });
}
