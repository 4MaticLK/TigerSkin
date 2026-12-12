/* The mason's yard: collects the walls, arches, domes and beams of one building and joins them into one painted mesh.
   Everything is in metres, measured from the building's own corner (x to the right, z down the map, y up). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NOISE_SHADER } from '../noise.js';
import { LIGHT_STEPS, bake, inkMaterial, mixColor } from '../shapes.js';

export const FOUNDATION = 1.5; // metres that walls go below the ground, so a slope never shows a gap
export const GOLD = '#d9a441';
export const WOOD = '#6a4528';
export const DARK_WOOD = '#4a2e1c';
const LAMPLIGHT = '#ffb84e';

/* ---------- the material ----------
   The shared paint, with a grain drawn over it in the shader: large walls would otherwise be flat sheets of colour.
   Each part of a building says which grain it has. */
export const GRAIN = {
  smooth: 0, // wood, metal, cloth, carved trim
  plaster: 1, // blotches, streaks of rain, dust near the ground
  blocks: 2, // courses of large cut stone
  rubble: 3, // small rough stones
};

const GRAIN_SHADER = `
  // the point on the wall in metres: along it, and up it
  vec2 spotOnWall() {
    vec3 facing = abs(grainFacing);
    if (facing.y > max(facing.x, facing.z)) return grainPlace.xz;
    return facing.x > facing.z ? grainPlace.zy : grainPlace.xy;
  }
  float plasterGrain(vec2 spot) {
    float blotches = smoothRandom(spot * 0.45 + 7.0) * 0.6 + smoothRandom(spot * 1.9) * 0.4;
    float streaks = smoothRandom(vec2(spot.x * 2.8, spot.y * 0.22));
    float dust = smoothstep(0.0, 1.8, grainPlace.y + blotches * 0.8);
    return (0.89 + 0.15 * blotches + 0.07 * streaks) * mix(0.84, 1.0, dust);
  }
  // rows of stones, each a little lighter or darker than the next, with a dark joint between them
  float stoneGrain(vec2 spot, vec2 size) {
    float row = floor(spot.y / size.y);
    vec2 cell = vec2(spot.x / size.x + randomAt(vec2(row, 3.0)), spot.y / size.y);
    vec2 within = fract(cell);
    vec2 toEdge = min(within, 1.0 - within) * size;
    float pixel = max(length(fwidth(spot)), 0.0001);
    float joint = 1.0 - smoothstep(0.025, 0.025 + pixel * 1.5, min(toEdge.x, toEdge.y));
    joint *= 1.0 - smoothstep(0.05, 0.16, pixel); // too fine to see from afar
    return (0.84 + 0.26 * randomAt(floor(cell))) * (1.0 - 0.34 * joint);
  }
  float wallGrain() {
    vec2 spot = spotOnWall();
    if (grainKind > 2.5) return stoneGrain(spot, vec2(0.62, 0.34));
    if (grainKind > 1.5) return stoneGrain(spot, vec2(1.25, 0.62)) * mix(0.8, 1.0, smoothstep(0.0, 2.0, grainPlace.y));
    if (grainKind > 0.5) return plasterGrain(spot);
    return 1.0;
  }`;

const wallMaterial = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: LIGHT_STEPS });
wallMaterial.onBeforeCompile = shader => {
  const carried = 'varying vec3 grainPlace;\nvarying vec3 grainFacing;\nvarying float grainKind;';
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\nattribute float grain;\n${carried}`)
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      grainPlace = position;
      grainFacing = normal;
      grainKind = grain;`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n${carried}\n${NOISE_SHADER}\n${GRAIN_SHADER}`)
    .replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb *= wallGrain();',
    );
};

// windows with a lamp behind them: not lit by anything, so they shine in the dark
const lampMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });

/* ---------- shapes ---------- */
const keptShapes = new Map(); // shapes used many times over are made once

function keep(key, make) {
  if (!keptShapes.has(key)) keptShapes.set(key, make());
  return keptShapes.get(key);
}
const rounded = values => values.map(value => value.toFixed(2)).join();

// the corners of an opening with a pointed arch, standing on (middle, 0), counter-clockwise from its left foot
function archCorners(width, height, middle = 0) {
  const half = width / 2;
  const spring = Math.max(height * 0.45, height - width * 0.72); // where the arch begins to curve
  const corners = [
    [middle - half, 0],
    [middle + half, 0],
  ];
  const curve = [];
  const steps = 5;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const across = half * (1 - t * t);
    const up = spring + (height - spring) * (1 - (1 - t) * (1 - t)) * (0.86 + 0.14 * t);
    curve.push([across, up]);
  }
  for (const [across, up] of curve) corners.push([middle + across, up]);
  corners.push([middle, height]);
  for (const [across, up] of curve.reverse()) corners.push([middle - across, up]);
  return corners.map(([x, y]) => new THREE.Vector2(x, y));
}

// a flat arched panel: a door leaf or the dark of a window
export const archPanel = (width, height) =>
  keep('panel' + rounded([width, height]), () => {
    return new THREE.ShapeGeometry(new THREE.Shape(archCorners(width, height)));
  });

// the raised frame around an arched opening
export const archFrame = (width, height, thickness, depth) =>
  keep('frame' + rounded([width, height, thickness, depth]), () => {
    const outline = archCorners(width + thickness * 2, height + thickness * 1.15);
    const frame = new THREE.Shape(outline);
    frame.holes.push(new THREE.Path(archCorners(width, height).map(p => p.setY(p.y + 0.01))));
    return new THREE.ExtrudeGeometry(frame, { depth, bevelEnabled: false });
  });

// a wall from u = 0 to width with arched openings cut right through it: [middle, width, height] each
export function arcadeWall(width, height, openings, depth) {
  const wall = new THREE.Shape([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(width, 0),
    new THREE.Vector2(width, height),
    new THREE.Vector2(0, height),
  ]);
  for (const [middle, openWidth, openHeight] of openings) {
    const corners = archCorners(openWidth, openHeight, middle);
    wall.holes.push(new THREE.Path(corners.map(corner => corner.setY(corner.y + 0.02))));
  }
  return new THREE.ExtrudeGeometry(wall, { depth, bevelEnabled: false });
}

export const boxShape = (width, height, depth) =>
  keep('box' + rounded([width, height, depth]), () => new THREE.BoxGeometry(width, height, depth));

// a box whose top is smaller than its foot: `top` is the share of the width left at the top
export function taperedBox(width, height, depth, top) {
  const shape = new THREE.BoxGeometry(width, height, depth);
  const points = shape.attributes.position;
  for (let i = 0; i < points.count; i++) {
    if (points.getY(i) < 0) continue;
    points.setX(i, points.getX(i) * top);
    points.setZ(i, points.getZ(i) * top);
  }
  shape.computeVertexNormals();
  return shape;
}

// the outline of a swelling, pointed dome of radius 1: [distance from the middle, height]
const DOME_OUTLINE = [
  [1, 0],
  [1.05, 0.16],
  [1.02, 0.36],
  [0.9, 0.6],
  [0.7, 0.82],
  [0.45, 1.0],
  [0.22, 1.13],
  [0.07, 1.24],
  [0.001, 1.3],
];
const domeShape = (color, shade) =>
  keep(`dome${color}${shade}`, () => {
    const outline = DOME_OUTLINE.map(([across, up]) => new THREE.Vector2(across, up));
    const segments = 24;
    const dome = new THREE.LatheGeometry(outline, segments);
    const paints = [new THREE.Color(color), new THREE.Color(shade)];
    const colors = [];
    for (let i = 0; i < dome.attributes.position.count; i++) {
      const paint = paints[Math.floor(i / outline.length) % 2];
      colors.push(paint.r, paint.g, paint.b);
    }
    dome.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return dome;
  });

const merlonShape = () =>
  keep('merlon', () => {
    const outline = [[-0.5, 0], [0.5, 0], [0.5, 0.45], [0.22, 0.45], [0.22, 0.75], [0, 1], [-0.22, 0.75], [-0.22, 0.45], [-0.5, 0.45]]; // prettier-ignore
    const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  });

/* ---------- the four sides of a block ----------
   How each side of a block is turned, and which way `along` runs on it: left to right, seen from outside. */
const SIDES = {
  south: { turn: 0, along: [1, 0], out: [0, 1], from: box => [box.x, box.z + box.d] },
  north: { turn: Math.PI, along: [-1, 0], out: [0, -1], from: box => [box.x + box.w, box.z] },
  east: {
    turn: Math.PI / 2,
    along: [0, -1],
    out: [1, 0],
    from: box => [box.x + box.w, box.z + box.d],
  },
  west: { turn: -Math.PI / 2, along: [0, 1], out: [-1, 0], from: box => [box.x, box.z] },
};
export const SIDE_NAMES = ['south', 'east', 'north', 'west'];

// one outer wall of a block, on which doors and windows are placed by [along it, up it, out of it]
export class Facade {
  constructor(masonry, box, sideName) {
    const side = SIDES[sideName];
    this.masonry = masonry;
    this.side = side;
    this.name = sideName;
    this.corner = side.from(box);
    this.width = sideName === 'south' || sideName === 'north' ? box.w : box.d;
    this.foot = box.y || 0;
    this.height = box.h;
  }

  spot(along, up, out) {
    const { side, corner, foot } = this;
    return [
      corner[0] + side.along[0] * along + side.out[0] * out,
      foot + up,
      corner[1] + side.along[1] * along + side.out[1] * out,
    ];
  }

  /* shapes are made facing +z; options: grain, size, lean (radians, the top tips outward), isLamp */
  put(shape, color, along, up, out = 0, options = {}) {
    this.masonry.add({
      shape,
      color,
      at: this.spot(along, up, out),
      turn: [options.lean || 0, this.side.turn, options.roll || 0, 'YXZ'],
      size: options.size,
      grain: options.grain,
      isLamp: options.isLamp,
    });
  }

  // a box by its middle, its foot, and how far it stands out of the wall (half of it is sunk in when it is thin)
  putBox(color, along, up, width, height, depth, options = {}) {
    const shape = boxShape(width, height, depth);
    this.put(shape, color, along, up + height / 2, (options.out || 0) + depth / 2 - 0.05, options);
  }
}

/* ---------- the collector ---------- */
export class Masonry {
  /* random   the building's own seeded random
     isNight  whether lamps are lit behind some of the windows */
  constructor(random, isNight) {
    this.random = random;
    this.isNight = isNight;
    this.partsByGrain = new Map();
    this.lamps = [];
  }

  // a part as for bake() in shapes.js, with a `grain`
  add(part) {
    if (part.isLamp) {
      this.lamps.push(part);
      return;
    }
    const grain = part.grain || GRAIN.smooth;
    if (!this.partsByGrain.has(grain)) this.partsByGrain.set(grain, []);
    this.partsByGrain.get(grain).push(part);
  }

  // a block of wall; with y left out it stands on the ground and has a foundation
  addBlock(box, color, grain = GRAIN.plaster) {
    const foot = box.y ?? -FOUNDATION;
    const height = box.y === undefined ? box.h + FOUNDATION : box.h;
    this.add({
      shape: boxShape(box.w, height, box.d),
      color,
      at: [box.x + box.w / 2, foot + height / 2, box.z + box.d / 2],
      grain,
    });
  }

  facade(box, sideName) {
    return new Facade(this, box, sideName);
  }

  facades(box) {
    return SIDE_NAMES.map(name => this.facade(box, name));
  }

  // a dome on its drum, with a gold finial; x, z is its middle, y the roof it stands on
  addDome(x, z, y, radius, style) {
    const drum = radius * (style.drum ?? 0.4);
    const shade = mixColor(style.dome, style.domeShade || '#8a7a68', 0.22);
    this.add({
      shape: new THREE.CylinderGeometry(radius * 0.98, radius * 1.02, drum, 16),
      color: style.wall,
      at: [x, y + drum / 2, z],
      grain: style.grain ?? GRAIN.plaster,
    });
    this.add({
      shape: new THREE.CylinderGeometry(radius * 1.07, radius * 1.07, radius * 0.09 + 0.1, 24),
      color: style.band || GOLD,
      at: [x, y + drum, z],
    });
    this.add({
      shape: domeShape(style.dome, shade),
      at: [x, y + drum, z],
      size: [radius, radius * (style.rise || 1), radius],
    });
    if (radius > 2.5) this.addDrumWindows(x, z, y, radius, drum, style);
    this.addFinial(
      x,
      y + drum + radius * 1.27 * (style.rise || 1),
      z,
      Math.max(0.5, radius * 0.28),
      style.finial,
    );
  }

  addDrumWindows(x, z, y, radius, drum, style) {
    const count = 12;
    const height = drum * 0.72;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      this.add({
        shape: archPanel(Math.min(1.1, radius * 0.2), height),
        color: this.isNight ? LAMPLIGHT : style.glass || '#3a2c30',
        at: [
          x + Math.sin(angle) * radius * 1.025,
          y + drum * 0.1,
          z + Math.cos(angle) * radius * 1.025,
        ],
        turn: [0, angle, 0],
        isLamp: this.isNight,
      });
    }
  }

  // gold balls on a spike
  addFinial(x, y, z, height, color = GOLD) {
    const spike = new THREE.ConeGeometry(height * 0.1, height, 6);
    this.add({ shape: spike, color, at: [x, y + height / 2, z] });
    const ball = keep('ball', () => new THREE.SphereGeometry(1, 8, 6));
    this.add({ shape: ball, color, at: [x, y + height * 0.12, z], size: height * 0.17 });
    this.add({ shape: ball, color, at: [x, y + height * 0.42, z], size: height * 0.11 });
  }

  // a low wall around the edge of a flat roof
  addParapet(box, height, color, grain = GRAIN.plaster, thickness = 0.35) {
    const y = (box.y || 0) + box.h;
    const long = { y, h: height, w: box.w, d: thickness, x: box.x };
    const short = { y, h: height, w: thickness, d: box.d - thickness * 2, z: box.z + thickness };
    this.addBlock({ ...long, z: box.z }, color, grain);
    this.addBlock({ ...long, z: box.z + box.d - thickness }, color, grain);
    this.addBlock({ ...short, x: box.x }, color, grain);
    this.addBlock({ ...short, x: box.x + box.w - thickness }, color, grain);
  }

  // battlements along the edge of a roof
  addMerlons(
    box,
    color,
    { width = 0.8, height = 0.9, gap = 0.6, lift = 0, sides = SIDE_NAMES } = {},
  ) {
    for (const name of sides) {
      const facade = this.facade(box, name);
      const count = Math.max(2, Math.round(facade.width / (width + gap)));
      for (let i = 0; i < count; i++) {
        const along = ((i + 0.5) / count) * facade.width;
        facade.put(merlonShape(), color, along, box.h + lift, -0.36, {
          size: [width, height, 0.34],
        });
      }
    }
  }

  // everything collected so far as one mesh with its ink outline, and the lit windows as another
  build() {
    const model = new THREE.Group();
    const layers = [];
    for (const [grain, parts] of this.partsByGrain) {
      const layer = bake(parts);
      const count = layer.attributes.position.count;
      layer.setAttribute(
        'grain',
        new THREE.BufferAttribute(new Float32Array(count).fill(grain), 1),
      );
      layers.push(layer);
    }
    const walls = mergeGeometries(layers);
    const mesh = new THREE.Mesh(walls, wallMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.add(new THREE.Mesh(walls, inkMaterial));
    model.add(mesh);
    if (this.lamps.length) model.add(new THREE.Mesh(bake(this.lamps), lampMaterial));
    return model;
  }
}
export { LAMPLIGHT };
