/* Things of the wild: the cave (a dark mouth in a mass of rock with a fire's glow far inside), the lookout rock, heaps
   of boulders, and the bedrolls of a camp. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { toMetres, toPixels } from '../measure.js';
import { bake, clothMaterial, mixColor, paintedMesh } from '../shapes.js';
import { rockShape } from './camp.js';
import { getHaloTexture } from './festival.js';

/* ---------- the cave ---------- */
const MOUTH_WIDTH = 2.5; // half the width of the opening, metres
const MOUTH_HEIGHT = 3.9;
const MOUTH_DEPTH = 6.5;

/* The mass is arches of boulders, one behind the other, each larger than the one before it: the first frames the mouth,
   the last closes the back. beyond: metres from the edge of the mouth to the middle of the stones; back: metres behind
   the mouth; from: the share of the half circle left open at each foot. */
const CAVE_ARCHES = [
  { stones: 9, beyond: 0.95, size: 1.25, back: 0.1 },
  { stones: 9, beyond: 1.95, size: 1.9, back: 1.6 },
  { stones: 8, beyond: 2.5, size: 2.4, back: 4.0 },
  { stones: 6, beyond: 2.3, size: 2.7, back: 6.8 },
];

// the cave of the story: a dark mouth in a heap of great stones, looking toward the road that leads to it
export function makeCave(prop, palette, place) {
  const cave = new THREE.Group();
  const random = rng(prop.x + prop.y * 3);
  const stones = [];
  for (const arch of CAVE_ARCHES) {
    for (let i = 0; i < arch.stones; i++) {
      const angle = (i / (arch.stones - 1)) * Math.PI;
      const beyond = arch.beyond + random() * 0.4;
      stones.push({
        shape: rockShape(prop.x + stones.length * 7),
        color: mixColor(palette.rock, palette.rockDark, random() * 0.75),
        at: [
          Math.cos(angle) * (MOUTH_WIDTH + beyond),
          Math.sin(angle) * (MOUTH_HEIGHT + beyond * 0.8) + 0.2,
          -arch.back - random() * 0.4,
        ],
        turn: [0, random() * TAU, 0],
        size: arch.size * (0.9 + random() * 0.25),
      });
    }
  }
  stones.push({
    shape: rockShape(prop.y),
    color: palette.rockDark,
    at: [0, 2.2, -10.6],
    size: 3.8,
  });
  cave.add(paintedMesh(bake(stones)));
  cave.add(makeCaveInside());
  const glow = makeCaveGlow();
  cave.add(glow);
  cave.rotation.y = caveTurn(prop, place);
  return cave;
}

// half way between the bottom of the map, where the painted mouth opens, and the nearest end of a road
function caveTurn(prop, place) {
  const ends = (place?.region?.spec.paths || []).flatMap(path => [path[0], path.at(-1)]);
  if (!ends.length) return 0;
  const distanceTo = ([x, y]) => Math.hypot(x - prop.x, y - prop.y);
  const nearest = ends.reduce((best, end) => (distanceTo(end) < distanceTo(best) ? end : best));
  const distance = distanceTo(nearest) || 1;
  if (distance > 400) return 0;
  const toRoadX = (nearest[0] - prop.x) / distance;
  const toRoadY = (nearest[1] - prop.y) / distance;
  return Math.atan2(toRoadX, toRoadY + 0.8);
}

// the fire inside is out of sight; its light flickers on the back wall
function makeCaveGlow() {
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getHaloTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.8,
    }),
  );
  glow.position.set(0, 0.9, -MOUTH_DEPTH + 1.6);
  glow.userData.update = time => {
    const flicker = 1 + Math.sin(time * 7.3) * 0.08 + Math.sin(time * 17.1) * 0.05;
    glow.scale.setScalar(2.7 * flicker);
    glow.material.opacity = 0.6 + Math.sin(time * 11) * 0.1;
  };
  glow.userData.update(0);
  return glow;
}

// a half-round tunnel into the rock, dark at the mouth and warm with firelight at the back; lit by nothing
function makeCaveInside() {
  const tunnel = new THREE.CylinderGeometry(1, 1, MOUTH_DEPTH, 14, 6, true, -Math.PI / 2, Math.PI);
  tunnel.rotateX(-Math.PI / 2);
  tunnel.scale(MOUTH_WIDTH, MOUTH_HEIGHT, 1);
  tunnel.translate(0, 0, -MOUTH_DEPTH / 2 + 0.3);
  const floor = new THREE.PlaneGeometry(MOUTH_WIDTH * 2, MOUTH_DEPTH, 1, 6);
  floor.rotateX(-Math.PI / 2);
  floor.translate(0, 0.28, -MOUTH_DEPTH / 2 + 0.3);
  const back = new THREE.CircleGeometry(1, 14, 0, Math.PI);
  back.scale(MOUTH_WIDTH, MOUTH_HEIGHT, 1);
  back.translate(0, 0, -MOUTH_DEPTH + 0.3);
  const dark = new THREE.Color('#0c0705');
  const warm = new THREE.Color('#5c2a10');
  const shapes = [tunnel, floor, back].map(shape => {
    const plain = shape.index ? shape.toNonIndexed() : shape;
    const points = plain.attributes.position;
    const colors = new Float32Array(points.count * 3);
    const paint = new THREE.Color();
    for (let i = 0; i < points.count; i++) {
      const depth = Math.min(1, Math.max(0, -points.getZ(i) / MOUTH_DEPTH));
      paint.copy(dark).lerp(warm, depth * depth * depth);
      colors.set([paint.r, paint.g, paint.b], i * 3);
    }
    plain.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    plain.deleteAttribute('uv');
    return plain;
  });
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return new THREE.Mesh(bake(shapes.map(shape => ({ shape }))), material);
}

/* ---------- the lookout ---------- */
const VISTA_HALF_LENGTH = 8.4; // metres, as the map paints it
const VISTA_HALF_DEPTH = 4.6;
const VISTA_RISE = 0.07; // metres the rock lies over the ground: people walk at the height of the ground itself

// a broad flat rock that follows the ground, so that whoever stands on it does not sink in, and a cairn at its east end
export function makeVista(prop, palette, place) {
  const land = place?.land;
  const groundHere = land ? land.heightAt(prop.x, prop.y) : 0;
  const groundAt = (x, z) =>
    land ? land.heightAt(prop.x + toPixels(x), prop.y + toPixels(z)) - groundHere : 0;
  const parts = [{ shape: vistaRock(palette, groundAt, rng(prop.x + prop.y)) }];
  const cairnAt = [5.6, -2];
  for (let i = 0; i < 4; i++) {
    parts.push({
      shape: rockShape(prop.x + i),
      color: i % 2 ? palette.rockDark : palette.rock,
      at: [cairnAt[0], groundAt(...cairnAt) + 0.4 + i * 0.42, cairnAt[1] - i * 0.06],
      size: 0.6 - i * 0.11,
    });
  }
  return paintedMesh(bake(parts));
}

// rings of points from the middle outward; the last ring goes down into the earth. Pale worn patches in the middle.
function vistaRock(palette, groundAt, random) {
  const around = 26;
  const rings = [0.3, 0.6, 0.85, 1, 1.05];
  const raggedness = Array.from({ length: around }, () => 0.9 + random() * 0.16);
  const rock = new THREE.Color(palette.rock);
  const worn = new THREE.Color(mixColor(palette.rock, '#ffffff', 0.22));
  const edge = new THREE.Color(palette.rockDark);
  const positions = [0, groundAt(0, 0) + VISTA_RISE, 0];
  const colors = [worn.r, worn.g, worn.b];
  const indices = [];
  rings.forEach((share, ring) => {
    const isEdge = ring === rings.length - 1;
    for (let i = 0; i < around; i++) {
      const angle = (i / around) * TAU;
      const x = Math.cos(angle) * VISTA_HALF_LENGTH * share * raggedness[i];
      const z = Math.sin(angle) * VISTA_HALF_DEPTH * share * raggedness[i];
      positions.push(x, groundAt(x, z) + (isEdge ? -0.5 : VISTA_RISE), z);
      const paint = isEdge ? edge : rock.clone().lerp(worn, (1 - share) * (0.4 + random() * 0.6));
      colors.push(paint.r, paint.g, paint.b);
      const here = 1 + ring * around + i;
      const beside = 1 + ring * around + ((i + 1) % around);
      if (ring === 0) {
        indices.push(0, beside, here);
      } else {
        indices.push(here, here - around, beside);
        indices.push(beside, here - around, beside - around);
      }
    }
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shape.setIndex(indices);
  shape.computeVertexNormals();
  return shape;
}

/* ---------- a heap of boulders ---------- */
/* The flat map scatters these with the region's own random, which cannot be replayed here; but each boulder is in the
   region's list of obstacles, in the order of the props, so they stand exactly where they block. */
const OBSTACLES_OF = {
  tent: () => 1,
  fire: () => 1,
  rock: () => 1,
  rocks: prop => prop.n,
  cave: () => 1,
  pavilion: () => 1,
  fountain: () => 1,
  bigtent: () => 1,
  lantern: () => 1,
};

export function makeRocks(prop, palette, place) {
  const boulders = bouldersOf(prop, place?.region);
  const parts = boulders.map((boulder, i) => {
    const size = toMetres(boulder.r / 0.8) * 0.95; // the obstacle is 0.8 of the painted radius
    return {
      shape: rockShape(Math.round(boulder.x * 3 + boulder.y + i)),
      color: i % 3 === 1 ? palette.rockDark : palette.rock,
      at: [toMetres(boulder.x - prop.x), size * 0.1, toMetres(boulder.y - prop.y)],
      size,
      turn: [0, boulder.x, 0],
    };
  });
  const model = paintedMesh(bake(parts));
  model.userData.boulders = boulders.length;
  return model;
}

// the obstacles this prop made, or (without the region) a scatter of the same count and spread
function bouldersOf(prop, region) {
  if (region?.obstacles && region.spec?.props) {
    let first = 0;
    for (const other of region.spec.props) {
      if (other === prop) return region.obstacles.slice(first, first + prop.n);
      first += OBSTACLES_OF[other.type]?.(other) || 0;
    }
  }
  const random = rng(prop.x + prop.y);
  return Array.from({ length: prop.n }, () => {
    const angle = random() * TAU;
    const distance = random() * prop.r;
    return {
      x: prop.x + Math.cos(angle) * distance,
      y: prop.y + Math.sin(angle) * distance,
      r: (10 + random() * 16) * 0.8,
    };
  });
}

/* ---------- a bedroll ---------- */
// a blanket spread on the ground, its head rolled up, a saddle bag for a pillow; `a` turns it as on the map
export function makeBedroll(prop) {
  const color = prop.col || '#8a6a44';
  const blanket = new THREE.BoxGeometry(2.0, 0.08, 0.95, 4, 1, 2);
  const roll = new THREE.CylinderGeometry(0.2, 0.2, 0.95, 10);
  const stripe = mixColor(color, '#f0e4c8', 0.6);
  const parts = [
    { shape: blanket, color, at: [0.15, 0.04, 0] },
    { shape: new THREE.BoxGeometry(2.0, 0.09, 0.12), color: stripe, at: [0.15, 0.05, 0.3] },
    { shape: new THREE.BoxGeometry(2.0, 0.09, 0.12), color: stripe, at: [0.15, 0.05, -0.3] },
    { shape: roll, color, at: [-0.95, 0.2, 0], turn: [Math.PI / 2, 0, 0] },
    { shape: new THREE.BoxGeometry(0.4, 0.28, 0.7), color: '#6a4a30', at: [-1.35, 0.14, 0] },
  ];
  const bedroll = new THREE.Mesh(bake(parts), clothMaterial);
  bedroll.castShadow = true;
  bedroll.receiveShadow = true;
  const holder = new THREE.Group();
  holder.add(bedroll);
  holder.rotation.y = -(prop.a || 0);
  return holder;
}

export const WILD_PROPS = {
  cave: makeCave,
  vista: makeVista,
  rocks: makeRocks,
  bedroll: makeBedroll,
};
