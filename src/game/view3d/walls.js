/* Built walls: the `cliffs` lines with `wall: true` (the walls of cities, gardens and the Kajis' fortress). A wall
   is a plinth, a body, a band of trim and a crenellated parapet, cut into pieces that follow the ground; round towers
   stand at its ends and corners, and a line narrower than two metres is a gate: wooden doors under a stone lintel.
   Colours are the region's palette.wall, wallDark and trimCol, like the painted map's (buildRegion in world.js). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, lerp } from '../engine/core.js';
import { toMetres } from './measure.js';
import { inkMaterial, mixColor } from './shapes.js';

const PIECE = 40; // map pixels: a wall is cut into pieces about this long, each following the ground
const GATE_WIDTH = 20; // map pixels: a line narrower than this is a gate
const MERLON_STEP = 1.5; // metres between the teeth of the parapet
const DOOR_HEIGHT = 3.8; // metres
const WOOD = '#4a3020';
const IRON = '#2a2420';

// how high a wall stands, in metres, by how thick it is on the map
const wallHeight = width => (width >= 30 ? 6.4 : 4.6);
const FORTRESS_HEIGHT = 9.5; // metres: the Kajis build higher

export function buildWalls(land, cliffs, material) {
  const palette = land.spec.pal;
  const colors = {
    wall: palette.wall || '#e8d6b4',
    dark: palette.wallDark || '#c9a878',
    trim: palette.trimCol || '#d9a441',
  };
  const parts = [];
  const walls = cliffs.filter(cliff => cliff.halfWidth * 2 >= GATE_WIDTH);
  const isFortress = land.ground === 'bleak';
  const thickest = Math.max(...walls.map(wall => wall.halfWidth * 2), 0);
  const height = isFortress ? FORTRESS_HEIGHT : wallHeight(thickest);
  for (const wall of walls) buildWallLine(land, wall, height, colors, parts);
  for (const gate of cliffs.filter(cliff => cliff.halfWidth * 2 < GATE_WIDTH)) {
    const thickness = walls.length ? walls[0].halfWidth : 15;
    buildGate(land, gate, thickness, height, colors, parts);
  }
  for (const [x, y] of towerPlaces(walls)) {
    buildTower(land, x, y, walls, height, colors, land.ground === 'bleak', parts);
  }
  const geometry = mergeGeometries(parts);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.add(new THREE.Mesh(geometry, inkMaterial));
  return mesh;
}

/* A block between two points of the map, standing on its own bottom heights and reaching its own top heights at each
   end, in metres: the box that walls, bands and teeth are all made of. */
function block(from, to, halfWidth, bottoms, tops, color) {
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.deleteAttribute('uv');
  const [fromX, fromY] = from.map(toMetres);
  const [toX, toY] = to.map(toMetres);
  const length = Math.hypot(toX - fromX, toY - fromY) || 1;
  const acrossX = -(toY - fromY) / length;
  const acrossY = (toX - fromX) / length;
  const position = box.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const along = position.getX(i) + 0.5;
    const isTop = position.getY(i) > 0;
    const across = position.getZ(i) * 2 * halfWidth;
    const bottom = lerp(bottoms[0], bottoms[1], along);
    const top = lerp(tops[0], tops[1], along);
    position.setXYZ(
      i,
      lerp(fromX, toX, along) + acrossX * across,
      isTop ? top : bottom,
      lerp(fromY, toY, along) + acrossY * across,
    );
  }
  box.computeVertexNormals();
  return paint(box, color);
}

function paint(geometry, color) {
  const shade = new THREE.Color(color);
  const values = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < values.length; i += 3) values.set([shade.r, shade.g, shade.b], i);
  geometry.setAttribute('color', new THREE.BufferAttribute(values, 3));
  return geometry;
}

// the ground under each end of a piece, sunk a little so no edge of the wall floats
function groundUnder(land, from, to) {
  return [land.heightAt(...from), land.heightAt(...to)];
}

function buildWallLine(land, wall, height, colors, parts) {
  const half = toMetres(wall.halfWidth);
  for (let i = 1; i < wall.points.length; i++) {
    const start = wall.points[i - 1];
    const end = wall.points[i];
    const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const count = Math.max(1, Math.round(length / PIECE));
    for (let piece = 0; piece < count; piece++) {
      const from = pointBetween(start, end, piece / count);
      const to = pointBetween(start, end, (piece + 1) / count);
      buildWallPiece(land, from, to, half, height, colors, parts);
    }
  }
}

const pointBetween = (start, end, share) => [
  lerp(start[0], end[0], share),
  lerp(start[1], end[1], share),
];
const raise = (heights, by) => heights.map(height => height + by);

function buildWallPiece(land, from, to, half, height, colors, parts) {
  const ground = groundUnder(land, from, to);
  parts.push(block(from, to, half + 0.15, raise(ground, -1.2), raise(ground, 0.7), colors.dark));
  parts.push(block(from, to, half, raise(ground, 0.7), raise(ground, height - 0.9), colors.wall));
  parts.push(
    block(
      from,
      to,
      half + 0.12,
      raise(ground, height - 0.9),
      raise(ground, height - 0.6),
      colors.trim,
    ),
  );
  buildParapet(from, to, half, ground, height, colors, parts);
}

// a low wall along each edge of the top, and the teeth standing on it
function buildParapet(from, to, half, ground, height, colors, parts) {
  const lengthMetres = toMetres(Math.hypot(to[0] - from[0], to[1] - from[1]));
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const acrossX = (-(to[1] - from[1]) / length) * 10; // map pixels per metre across
  const acrossY = ((to[0] - from[0]) / length) * 10;
  const teeth = Math.max(1, Math.round(lengthMetres / MERLON_STEP));
  for (const side of [-1, 1]) {
    const shift = side * (half - 0.22);
    const sideFrom = [from[0] + acrossX * shift, from[1] + acrossY * shift];
    const sideTo = [to[0] + acrossX * shift, to[1] + acrossY * shift];
    parts.push(
      block(
        sideFrom,
        sideTo,
        0.22,
        raise(ground, height - 0.6),
        raise(ground, height - 0.1),
        colors.wall,
      ),
    );
    for (let tooth = 0; tooth < teeth; tooth++) {
      const middle = (tooth + 0.5) / teeth;
      const reach = 0.28 / teeth;
      const toothFrom = pointBetween(sideFrom, sideTo, middle - reach);
      const toothTo = pointBetween(sideFrom, sideTo, middle + reach);
      const toothGround = lerp(ground[0], ground[1], middle);
      const bottoms = [toothGround + height - 0.1, toothGround + height - 0.1];
      parts.push(block(toothFrom, toothTo, 0.24, bottoms, raise(bottoms, 0.7), colors.wall));
    }
  }
}

// wooden doors under a stone lintel that carries the wall across
function buildGate(land, gate, wallHalfWidth, height, colors, parts) {
  const half = toMetres(gate.halfWidth);
  const wallHalf = toMetres(wallHalfWidth);
  const from = gate.points[0];
  const to = gate.points.at(-1);
  const ground = groundUnder(land, from, to);
  parts.push(block(from, to, half * 0.75, raise(ground, -0.5), raise(ground, DOOR_HEIGHT), WOOD));
  for (const bandHeight of [1.0, 2.7]) {
    const bottoms = raise(ground, bandHeight);
    parts.push(block(from, to, half * 0.75 + 0.04, bottoms, raise(bottoms, 0.16), IRON));
  }
  parts.push(
    block(from, to, wallHalf, raise(ground, DOOR_HEIGHT), raise(ground, height - 0.9), colors.wall),
  );
  parts.push(
    block(
      from,
      to,
      wallHalf + 0.12,
      raise(ground, DOOR_HEIGHT - 0.3),
      raise(ground, DOOR_HEIGHT),
      colors.trim,
    ),
  );
  parts.push(
    block(
      from,
      to,
      wallHalf + 0.12,
      raise(ground, height - 0.9),
      raise(ground, height - 0.6),
      colors.trim,
    ),
  );
  buildParapet(from, to, wallHalf, ground, height, colors, parts);
}

/* ---------- towers ---------- */
// at both ends of every wall line and at each of its corners, once for each place
function towerPlaces(walls) {
  const places = [];
  for (const wall of walls) {
    for (const point of wall.points) {
      if (places.some(([x, y]) => Math.hypot(x - point[0], y - point[1]) < 30)) continue;
      places.push(point);
    }
  }
  return places;
}

function buildTower(land, x, y, walls, wallTop, colors, hasRoof, parts) {
  const thickest = Math.max(...walls.map(wall => wall.halfWidth));
  const radius = toMetres(thickest) + 0.9;
  const ground = land.heightAt(x, y);
  const height = wallTop + 1.8;
  const at = [toMetres(x), toMetres(y)];
  parts.push(drum(at, radius + 0.2, ground - 1.2, ground + 0.8, colors.dark));
  parts.push(drum(at, radius, ground + 0.8, ground + height - 0.9, colors.wall));
  parts.push(drum(at, radius + 0.14, ground + height - 0.9, ground + height - 0.55, colors.trim));
  parts.push(drum(at, radius + 0.1, ground + height - 0.55, ground + height - 0.1, colors.wall));
  if (hasRoof) {
    const roof = new THREE.ConeGeometry(radius + 0.5, radius * 1.6, 12, 1);
    roof.deleteAttribute('uv');
    roof.translate(at[0], ground + height - 0.1 + radius * 0.8, at[1]);
    parts.push(paint(roof, mixColor(colors.trim, '#2a1a14', 0.25)));
    return;
  }
  const teeth = 10;
  for (let i = 0; i < teeth; i++) {
    const angle = (i / teeth) * TAU;
    const tooth = new THREE.BoxGeometry(0.62, 0.7, 0.4);
    tooth.deleteAttribute('uv');
    tooth.rotateY(-angle);
    tooth.translate(
      at[0] + Math.cos(angle) * (radius - 0.1),
      ground + height + 0.25,
      at[1] + Math.sin(angle) * (radius - 0.1),
    );
    parts.push(paint(tooth, colors.wall));
  }
}

function drum([x, z], radius, bottom, top, color) {
  const shape = new THREE.CylinderGeometry(radius, radius * 1.02, top - bottom, 14, 1);
  shape.deleteAttribute('uv');
  shape.translate(x, (bottom + top) / 2, z);
  return paint(shape, color);
}
