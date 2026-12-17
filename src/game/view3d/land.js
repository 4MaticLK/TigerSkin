/* The ground of a 3D region: how high it is at every point, and what covers it there (grass, sand, paving, sea).
   Everything is worked out from the same region description the top-down map uses (paths, water, cliffs, sand,
   clearings, props). The painted skin is in groundPaint.js, rivers and the sea in water.js, cliffs and walls in
   cliffs.js. */
import * as THREE from 'three';
import { TAU, clamp, lerp } from '../engine/core.js';
import { polyDist } from '../engine/world.js';
import { makeCliffs } from './cliffs.js';
import { makeFarLand } from './farLand.js';
import { addBrushDetail } from './groundGrain.js';
import { paintGroundInSteps } from './groundPaint.js';
import { finish } from './longJobs.js';
import { smoothstep, toMetres } from './measure.js';
import { FLOWER_BED, findPads, padDistance, padShare } from './pads.js';
import { layeredNoise, smoothNoise } from './noise.js';
import { Shore, makeSea } from './water.js';

export { makeRiver } from './water.js';

// land is drawn this far past the edge of the map, so the player never sees where it stops
const MARGIN = 900; // map pixels
const CELL = 15; // map pixels between two points of the ground's grid
const ROWS_PER_STEP = 12; // rows of that grid measured between two steps of measureInSteps
const SEA_WIDTH = 300; // map pixels: water at least this wide is a sea or a lake, narrower is a river

// a town's clearings up to this radius (map pixels) are squares, and this share of them is paved
const SQUARE = { largest: 260, paved: 0.62 };

// a path or river that reaches the edge of the map carries on to the edge of the drawn land
export function extendPastEdge(points, edges, reach = MARGIN) {
  const line = points.map(point => [...point]);
  const extend = (end, inner) => {
    const [x, y] = end;
    const isAtEdge =
      x <= edges.left + 5 || y <= edges.top + 5 || x >= edges.right - 5 || y >= edges.bottom - 5;
    if (!isAtEdge) return null;
    const length = Math.hypot(x - inner[0], y - inner[1]) || 1;
    return [x + ((x - inner[0]) / length) * reach, y + ((y - inner[1]) / length) * reach];
  };
  const before = extend(line[0], line[1]);
  const after = extend(line.at(-1), line.at(-2));
  if (before) line.unshift(before);
  if (after) line.push(after);
  return line;
}

/* A castle rock: view.crag = [x, y, height in metres], a steep hill with a level top and a ring of rock round its
   sides. It has no collisions of its own, so it may only stand where nobody can walk (inside Kajeti's walls). */
const CRAG = { top: 115, foot: 250, ring: 180, halfWidth: 62, tallness: 0.36 };

const cragRise = ([cragX, cragY, height], x, y) =>
  height * (1 - smoothstep(CRAG.top, CRAG.foot, Math.hypot(x - cragX, y - cragY)));

function cragRing([x, y]) {
  const points = [];
  for (let i = 0; i <= 16; i++) {
    const angle = (i / 16) * TAU;
    points.push([x + Math.cos(angle) * CRAG.ring, y + Math.sin(angle) * CRAG.ring]);
  }
  return { points, halfWidth: CRAG.halfWidth, isWall: false, tallness: CRAG.tallness };
}

export class Land {
  /* spec   a region's description, or one made for a scene (sets/stageSet.js), which may also have:
              left, top    the map point of its top left corner (0, 0 for a region)
              level        [x, y, radius]: the ground is flat and at height 0 there, for the actors to stand on
              waterLevel   the height of rivers and sea in metres (0 for a region)
     view   its entry in REGION_VIEWS: { sky, hills, ground, trees, ... }
     measureLater   the heights are not there until measureInSteps has been gone through (see longJobs.js) */
  constructor(spec, view = {}, { measureLater = false } = {}) {
    this.spec = spec;
    this.view = view;
    this.seed = spec.seed || 1;
    this.hills = view.hills ?? 4; // how high the hills between the paths rise, in metres
    this.ground = view.ground || 'meadow'; // how the ground is painted (groundPaint.js)
    this.waterLevel = spec.waterLevel ?? 0;
    this.isStage = !!spec.level;
    const left = spec.left ?? 0;
    const top = spec.top ?? 0;
    this.edges = { left, top, right: left + spec.w, bottom: top + spec.h }; // of the map, in map pixels
    this.paths = (spec.paths || []).map(points => extendPastEdge(points, this.edges));
    const waters = spec.water || [];
    this.rivers = waters
      .filter(water => water.w < SEA_WIDTH)
      .map(river => ({
        points: extendPastEdge(river.pts, this.edges),
        halfWidth: river.w / 2,
        fords: river.fords || [],
      }));
    this.seas = waters.filter(water => water.w >= SEA_WIDTH).map(sea => new Shore(sea, this.edges));
    this.sands = (spec.sand || []).map(strip => ({
      points: extendPastEdge(strip.pts, this.edges),
      halfWidth: strip.w / 2,
    }));
    this.cliffs = (spec.cliffs || []).map(cliff => ({
      points: extendPastEdge(cliff.pts, this.edges, 420),
      halfWidth: cliff.w / 2,
      isWall: !!cliff.wall,
    }));
    if (view.crag) this.cliffs.push(cragRing(view.crag));
    this.pads = findPads(spec);
    this.left = left - MARGIN; // of the drawn land, which reaches past the map
    this.top = top - MARGIN;
    this.width = spec.w + 2 * MARGIN;
    this.height = spec.h + 2 * MARGIN;
    this.cell = CELL;
    this.columns = Math.ceil(this.width / CELL) + 1;
    this.rows = Math.ceil(this.height / CELL) + 1;
    for (const pad of this.pads) {
      pad.level = this.wildHeight(...(pad.levelWith || [pad.x, pad.y]));
    }
    this.heights = new Float32Array(this.columns * this.rows); // in metres, at the points of the ground's grid
    if (!measureLater) finish(this.measureInSteps());
  }

  pathDistance(x, y) {
    let nearest = Infinity;
    for (const points of this.paths) nearest = Math.min(nearest, polyDist(x, y, points));
    return nearest;
  }

  // the nearest river and how far its middle is, in map pixels
  nearestRiver(x, y) {
    let nearest = { river: null, distance: Infinity };
    for (const river of this.rivers) {
      const distance = polyDist(x, y, river.points);
      if (distance < nearest.distance) nearest = { river, distance };
    }
    return nearest;
  }

  // how far past the shore of the sea a point is, in map pixels: positive out at sea, negative on land
  seaward(x, y) {
    let farthest = -Infinity;
    for (const sea of this.seas) farthest = Math.max(farthest, sea.seaward(x, y));
    return farthest;
  }

  // the nearest cliff or wall, and how far its middle line is, in map pixels
  nearestCliff(x, y) {
    let nearest = { cliff: null, distance: Infinity };
    for (const cliff of this.cliffs) {
      const distance = polyDist(x, y, cliff.points);
      if (distance < nearest.distance) nearest = { cliff, distance };
    }
    return nearest;
  }

  // how far outside the map a point is, in map pixels (0 inside); the side of the map that is sea does not count
  distanceOutside(x, y) {
    const { left, top, right, bottom } = this.edges;
    const sides = this.seas.map(sea => sea.side);
    const beyondLeft = sides.includes('left') ? 0 : left - x;
    const beyondRight = sides.includes('right') ? 0 : x - right;
    const beyondTop = sides.includes('top') ? 0 : top - y;
    const beyondBottom = sides.includes('bottom') ? 0 : y - bottom;
    const beyondX = Math.max(0, beyondLeft, beyondRight);
    const beyondY = Math.max(0, beyondTop, beyondBottom);
    return Math.hypot(beyondX, beyondY);
  }

  // 0 where the ground must be level (paths, camps, walls, places where scenes happen), 1 where hills may rise
  hilliness(x, y) {
    let share = smoothstep(45, 240, this.pathDistance(x, y));
    for (const [clearX, clearY, radius] of this.spec.clear || []) {
      const distance = Math.hypot(x - clearX, y - clearY);
      share = Math.min(share, smoothstep(radius * 0.75, radius * 1.6, distance));
    }
    for (const cliff of this.cliffs) {
      if (!cliff.isWall) continue;
      const distance = polyDist(x, y, cliff.points) - cliff.halfWidth;
      share = Math.min(share, smoothstep(30, 220, distance));
    }
    return share;
  }

  // 1 in the middle of the places where scenes happen, 0 away from them: the grass is short there
  stagedness(x, y) {
    let share = 0;
    for (const [clearX, clearY, radius] of this.spec.clear || []) {
      const distance = Math.hypot(x - clearX, y - clearY);
      share = Math.max(share, 1 - smoothstep(radius * 0.35, radius * 0.95, distance));
    }
    return share;
  }

  // the height the ground is shaped to at a map point, in metres (measured once per grid point)
  shapeHeight(x, y) {
    let height = this.wildHeight(x, y);
    for (const pad of this.pads) {
      const flat = padShare(pad, x, y);
      if (flat > 0) height = lerp(height, pad.level, flat);
    }
    if (!this.spec.level) return height;
    const [levelX, levelY, radius] = this.spec.level;
    const distance = Math.hypot(x - levelX, y - levelY);
    return height * smoothstep(radius, radius * 1.7, distance);
  }

  // the same, before the stage of a scene and the ground under buildings are levelled
  wildHeight(x, y) {
    const metresX = toMetres(x);
    const metresY = toMetres(y);
    const roll = layeredNoise(metresX / 75, metresY / 75, this.seed, 2);
    const hill = layeredNoise(metresX / 34, metresY / 34, this.seed + 5, 3);
    const hilliness = this.hilliness(x, y);
    const bumps =
      smoothNoise(metresX / 5, metresY / 5, this.seed + 9) * 0.22 * (0.3 + 0.7 * hilliness);
    let height = this.waterLevel + 0.9 + roll * 2.2 + bumps;
    height += Math.max(0, hill - 0.32) * this.hills * 1.9 * hilliness;
    if (this.view.crag) height += cragRise(this.view.crag, x, y);
    const outside = toMetres(this.distanceOutside(x, y));
    // the country beyond the map rises, but stays low along the sea
    const inland = this.seas.length ? smoothstep(-150, -1300, this.seaward(x, y)) : 1;
    const rim = smoothstep(4, 75, outside) * (9 + 20 * hill) * (this.view.rim ?? 1) * inland;
    const { river, distance } = this.nearestRiver(x, y);
    const withRiver = river ? this.carveRiver(river, distance, x, y, height, rim) : height + rim;
    return this.seas.length ? this.carveSea(x, y, withRiver) : withRiver;
  }

  // press the river's bed and banks into the land around it
  carveRiver(river, distance, x, y, height, rim) {
    const bankEdge = river.halfWidth + 22;
    const valley = smoothstep(bankEdge, bankEdge + 260, distance);
    const riverHills = smoothstep(bankEdge + 60, bankEdge + 520, distance);
    const land = lerp(this.waterLevel + 0.42, height, valley) + rim * riverHills;
    let bed = this.waterLevel - 1.05;
    for (const [fordX, fordY, radius] of river.fords) {
      const fordDistance = Math.hypot(x - fordX, y - fordY);
      bed = lerp(this.waterLevel - 0.2, bed, smoothstep(radius * 0.75, radius * 1.5, fordDistance));
    }
    return lerp(bed, land, smoothstep(river.halfWidth - 16, bankEdge, distance));
  }

  /* a beach that slopes gently down into the sea, and the sea floor dropping away beyond it. At the shore itself the
     land stands a hand's breadth above the water. */
  carveSea(x, y, height) {
    const seaward = this.seaward(x, y);
    if (seaward < -420) return height;
    const beach = this.waterLevel + 0.12 + Math.min(1.1, -seaward * 0.0065);
    const onLand = lerp(beach, height, smoothstep(-110, -400, seaward));
    const floor = Math.max(this.waterLevel - 7, this.waterLevel + 0.12 - seaward * 0.014);
    return seaward < 0 ? onLand : Math.min(onLand, floor);
  }

  *measureInSteps() {
    for (let row = 0; row < this.rows; row++) {
      if (row % ROWS_PER_STEP === 0) yield;
      for (let column = 0; column < this.columns; column++) {
        const x = this.left + column * CELL;
        const y = this.top + row * CELL;
        this.heights[row * this.columns + column] = this.shapeHeight(x, y);
      }
    }
  }

  // the height of the drawn ground at a map point, in metres
  heightAt(x, y) {
    const column = clamp((x - this.left) / CELL, 0, this.columns - 1.001);
    const row = clamp((y - this.top) / CELL, 0, this.rows - 1.001);
    const c = Math.floor(column);
    const r = Math.floor(row);
    const alongX = column - c;
    const alongY = row - r;
    const first = r * this.columns + c;
    const top = lerp(this.heights[first], this.heights[first + 1], alongX);
    const below = first + this.columns;
    const bottom = lerp(this.heights[below], this.heights[below + 1], alongX);
    return lerp(top, bottom, alongY);
  }

  // how deep the water stands over the ground at a map point, in metres (0 on dry land)
  waterDepthAt(x, y) {
    const { river, distance } = this.nearestRiver(x, y);
    const isInRiver = river && distance < river.halfWidth + 10;
    const isInSea = this.seas.length && this.seaward(x, y) > -40;
    if (!isInRiver && !isInSea) return 0;
    return Math.max(0, this.waterLevel - this.heightAt(x, y));
  }

  // how steeply the ground climbs in a direction: 0.1 rises one metre in ten
  gradeAt(x, y, angle) {
    const reach = 12; // map pixels to each side
    const dx = Math.cos(angle) * reach;
    const dy = Math.sin(angle) * reach;
    const climb = this.heightAt(x + dx, y + dy) - this.heightAt(x - dx, y - dy);
    return climb / toMetres(reach * 2);
  }

  // the paved squares of a town, as circles [x, y, radius in map pixels]
  get squares() {
    if (this.ground !== 'town') return [];
    const open = (this.spec.clear || []).filter(([, , radius]) => radius <= SQUARE.largest);
    return open.map(([x, y, radius]) => [x, y, radius * SQUARE.paved]);
  }

  // how wide the paved streets of a town are, in map pixels from their middle (0 outside towns)
  get streetHalfWidth() {
    return this.ground === 'town' ? 44 : 0;
  }

  // is the ground bare here: under a building or tent, on sand, rock, paving or a street?
  isBare(x, y) {
    for (const pad of this.pads) {
      if (pad.bare && padDistance(pad, x, y) < pad.bare) return true;
    }
    for (const strip of this.sands) {
      if (polyDist(x, y, strip.points) < strip.halfWidth) return true;
    }
    for (const cliff of this.cliffs) {
      if (polyDist(x, y, cliff.points) < cliff.halfWidth + (cliff.isWall ? 8 : 4)) return true;
    }
    if (this.squares.some(([squareX, squareY, r]) => Math.hypot(x - squareX, y - squareY) < r)) {
      return true;
    }
    return this.seas.length > 0 && this.seaward(x, y) > -60;
  }

  // a town's flowers grow in beds of their own, dug into the paving
  isInFlowerBed(x, y) {
    if (this.ground !== 'town') return false;
    const beds = (this.spec.props || []).filter(prop => prop.type === 'flowers');
    return beds.some(bed => Math.hypot(x - bed.x, y - bed.y) < bed.r * FLOWER_BED);
  }

  // can grass and flowers grow here? (not on the path, in the river, under a tent or on bare ground)
  isGrassy(x, y) {
    if (this.isInFlowerBed(x, y)) return true;
    if (this.pathDistance(x, y) < Math.max(25, this.streetHalfWidth)) return false;
    const { river, distance } = this.nearestRiver(x, y);
    if (river && distance < river.halfWidth + 14) return false;
    return !this.isBare(x, y);
  }

  /* ---------- what is drawn ---------- */
  makeGround(trees) {
    return finish(this.makeGroundInSteps(trees));
  }

  *makeGroundInSteps(trees, { isSpreadOut = false } = {}) {
    const positions = new Float32Array(this.columns * this.rows * 3);
    const pictureSpots = new Float32Array(this.columns * this.rows * 2);
    const indices = [];
    for (let row = 0; row < this.rows; row++) {
      for (let column = 0; column < this.columns; column++) {
        const i = row * this.columns + column;
        positions[i * 3] = toMetres(this.left + column * CELL);
        positions[i * 3 + 1] = this.heights[i];
        positions[i * 3 + 2] = toMetres(this.top + row * CELL);
        pictureSpots[i * 2] = column / (this.columns - 1);
        pictureSpots[i * 2 + 1] = 1 - row / (this.rows - 1);
        if (column === this.columns - 1 || row === this.rows - 1) continue;
        const below = i + this.columns;
        indices.push(i, below, i + 1, i + 1, below, below + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(pictureSpots, 2));
    geometry.setIndex(indices);
    yield;
    geometry.computeVertexNormals();
    yield;
    const canvas = yield* paintGroundInSteps(this, trees, { isSpreadOut });
    const picture = new THREE.CanvasTexture(canvas);
    picture.colorSpace = THREE.SRGBColorSpace;
    picture.anisotropy = 8;
    const material = new THREE.MeshLambertMaterial({ map: picture });
    addBrushDetail(material, toMetres(this.width), toMetres(this.height));
    const ground = new THREE.Mesh(geometry, material);
    ground.receiveShadow = true;
    yield;
    ground.add(makeFarLand(this));
    return ground;
  }

  /* The cliffs, walls and gates of the map, and the sea, in one group. `time` is the shared clock ({ value } in
     seconds) that moves the waves. */
  makeRocks(time = { value: 0 }) {
    const group = new THREE.Group();
    if (this.cliffs.length) group.add(makeCliffs(this));
    for (const sea of this.seas) group.add(makeSea(this, sea, time));
    return group;
  }
}
