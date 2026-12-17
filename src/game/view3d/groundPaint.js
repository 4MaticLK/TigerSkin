/* The painted skin of the ground: one big picture laid over the whole land, painted flat the way the top-down maps are,
   and a small tile of brush strokes repeated over it for grain. What is painted depends on the region's kind of
   ground (land.ground, from REGION_VIEWS):
     meadow   grass in soft patches (the default)
     steppe   dry grass combed by the wind, with bare patches
     desert   sand rippled by the wind, a few dry tufts
     town     dusty ground, paved streets, squares and courtyards
     snow     meadow, with snow lying on the heights
     bleak    worn, stony ground (the Kajis' fortress) */
import * as THREE from 'three';
import { TAU, ell, rng } from '../engine/core.js';
import { alongPoly, strokePoly } from '../engine/world.js';
import { mixColor } from './shapes.js';
import { smoothstep } from './measure.js';
import { smoothNoise } from './noise.js';
import { paintStreets } from './townPaint.js';

const REGION_PICTURE_WIDTH = 4096;
const STAGE_PICTURE_WIDTH = 2048;
const STROKES_PER_STEP = 1500; // painted between two steps of paintGroundInSteps

// how each kind of ground paints its grass strokes: how many (per map pixel), how long, and their slant
const GRASS_STROKES = {
  meadow: { density: 1 / 340, length: [6, 16], slant: [0, 1.2], light: 0.5 },
  steppe: { density: 1 / 260, length: [10, 30], slant: [-0.25, 0.4], light: 0.62 },
  desert: { density: 1 / 900, length: [8, 20], slant: [0.1, 0.5], light: 0.7 },
  town: { density: 1 / 700, length: [5, 12], slant: [0, 1.2], light: 0.55 },
  snow: { density: 1 / 340, length: [6, 16], slant: [0, 1.2], light: 0.5 },
  bleak: { density: 1 / 420, length: [5, 14], slant: [0, 1.6], light: 0.4 },
};

/* Paints the picture and returns its canvas; a generator, so that it can be painted a little at a time (longJobs.js).
   With isSpreadOut, for painting over many frames, the canvas is kept in ordinary memory (willReadFrequently): that is
   slower to paint, but turning a canvas this large into a texture, which cannot be cut into steps, takes a quarter of
   the time. */
export function* paintGroundInSteps(land, trees, { isSpreadOut = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = land.isStage ? STAGE_PICTURE_WIDTH : REGION_PICTURE_WIDTH;
  canvas.height = Math.round((canvas.width * land.height) / land.width);
  const layer = canvas.getContext('2d', { willReadFrequently: isSpreadOut });
  const scale = canvas.width / land.width;
  layer.scale(scale, scale);
  layer.translate(-land.left, -land.top); // from here on, paint in map pixels
  const painting = paintLayersInSteps(land, trees, layer);
  while (!painting.next().done) {
    // reading a pixel has the browser paint now what it was asked for, and not all of it together at the end of the frame
    if (isSpreadOut) layer.getImageData(0, 0, 1, 1);
    yield;
  }
  return canvas;
}

function* paintLayersInSteps(land, trees, layer) {
  const random = rng(land.seed + 100);
  yield* paintGrassInSteps(land, layer, random);
  if (land.ground === 'steppe') paintDryPatches(land, layer, random);
  if (land.ground === 'desert') paintDunes(land, layer, random);
  if (land.ground === 'bleak') paintStones(land, layer, random);
  yield;
  paintSand(land, layer, random);
  yield;
  if (land.ground === 'town') paintStreets(land, layer);
  else paintPaths(land, layer, random);
  yield;
  paintBanks(land, layer, random);
  yield;
  paintBareGround(land, layer);
  yield;
  paintCliffFeet(land, layer, random);
  yield;
  if (land.ground === 'snow') paintSnow(land, layer, random);
  yield;
  paintUnderTrees(layer, trees);
}

// the dark ground under each crown, fading out
function paintUnderTrees(layer, trees) {
  for (const tree of trees) {
    const radius = tree.r * 1.1;
    const shade = layer.createRadialGradient(tree.x, tree.y, 0, tree.x, tree.y, radius);
    shade.addColorStop(0, 'rgba(24,34,18,0.4)');
    shade.addColorStop(0.5, 'rgba(24,34,18,0.24)');
    shade.addColorStop(1, 'rgba(24,34,18,0)');
    layer.globalAlpha = 1;
    layer.fillStyle = shade;
    ell(layer, tree.x, tree.y, radius, radius);
  }
}

function* paintGrassInSteps(land, layer, random) {
  const palette = land.spec.pal;
  const strokes = GRASS_STROKES[land.ground] || GRASS_STROKES.meadow;
  layer.fillStyle = palette.grass[0];
  layer.fillRect(land.left, land.top, land.width, land.height);
  const randomX = () => land.left + random() * land.width;
  const randomY = () => land.top + random() * land.height;
  for (let i = 0; i < 190; i++) {
    if (i % 10 === 0) yield;
    const x = randomX();
    const y = randomY();
    const r = 100 + random() * 260;
    const patch = layer.createRadialGradient(x, y, 0, x, y, r);
    const color = i % 5 === 0 ? palette.light : palette.grass[1 + Math.floor(random() * 2)];
    patch.addColorStop(0, color);
    patch.addColorStop(1, color + '00');
    layer.globalAlpha = 0.4;
    layer.fillStyle = patch;
    layer.fillRect(x - r, y - r, r * 2, r * 2);
  }
  layer.lineCap = 'round';
  const strokeCount = Math.floor(land.width * land.height * strokes.density);
  const [shortest, longest] = strokes.length;
  const [slantFrom, slantSpread] = strokes.slant;
  for (let i = 0; i < strokeCount; i++) {
    if (i % STROKES_PER_STEP === 0) yield;
    const x = randomX();
    const y = randomY();
    const slant = slantFrom + (random() - 0.5) * slantSpread;
    const length = shortest + random() * (longest - shortest);
    layer.globalAlpha = 0.08 + random() * 0.16;
    layer.strokeStyle = random() < strokes.light ? palette.light : palette.dark;
    layer.lineWidth = 2 + random() * 4;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + Math.cos(slant) * length, y + Math.sin(slant) * length);
    layer.stroke();
  }
  layer.globalAlpha = 1;
}

// the steppe: patches of bare, sun-baked earth between the grass
function paintDryPatches(land, layer, random) {
  const palette = land.spec.pal;
  for (let i = 0; i < 70; i++) {
    const x = land.left + random() * land.width;
    const y = land.top + random() * land.height;
    const r = 40 + random() * 120;
    const patch = layer.createRadialGradient(x, y, r * 0.2, x, y, r);
    patch.addColorStop(0, palette.path);
    patch.addColorStop(1, palette.path + '00');
    layer.globalAlpha = 0.35;
    layer.fillStyle = patch;
    layer.save();
    layer.translate(x, y);
    layer.scale(1.8, 0.7);
    layer.fillRect(-r, -r, r * 2, r * 2);
    layer.restore();
  }
  layer.globalAlpha = 1;
}

// the desert: long ripples of wind-blown sand, light on one side and shadowed on the other
function paintDunes(land, layer, random) {
  const palette = land.spec.pal;
  const light = mixColor(palette.light, '#fff4dc', 0.4);
  const shade = palette.dark;
  layer.lineCap = 'round';
  const count = Math.floor((land.width * land.height) / 2600);
  for (let i = 0; i < count; i++) {
    const x = land.left + random() * land.width;
    const y = land.top + random() * land.height;
    const length = 30 + random() * 70;
    const bend = (random() - 0.5) * 24;
    layer.globalAlpha = 0.1 + random() * 0.14;
    layer.lineWidth = 2 + random() * 3;
    layer.strokeStyle = light;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.quadraticCurveTo(x + length / 2, y + bend, x + length, y);
    layer.stroke();
    layer.strokeStyle = shade;
    layer.globalAlpha *= 0.6;
    layer.beginPath();
    layer.moveTo(x, y + 4);
    layer.quadraticCurveTo(x + length / 2, y + bend + 4, x + length, y + 4);
    layer.stroke();
  }
  paintPebbles(land, layer, random, Math.floor((land.width * land.height) / 9000));
}

// the Kajis' stony ground: pebbles, and dark scars of old fires and hooves
function paintStones(land, layer, random) {
  const palette = land.spec.pal;
  for (let i = 0; i < 60; i++) {
    const x = land.left + random() * land.width;
    const y = land.top + random() * land.height;
    const r = 30 + random() * 90;
    const patch = layer.createRadialGradient(x, y, 0, x, y, r);
    patch.addColorStop(0, palette.rockDark + '88');
    patch.addColorStop(1, palette.rockDark + '00');
    layer.globalAlpha = 0.5;
    layer.fillStyle = patch;
    layer.fillRect(x - r, y - r, r * 2, r * 2);
  }
  paintPebbles(land, layer, random, Math.floor((land.width * land.height) / 2500));
}

function paintPebbles(land, layer, random, count) {
  const palette = land.spec.pal;
  for (let i = 0; i < count; i++) {
    const x = land.left + random() * land.width;
    const y = land.top + random() * land.height;
    const size = 1.5 + random() * 3;
    layer.globalAlpha = 0.5;
    layer.fillStyle = palette.rockDark;
    ell(layer, x + 1, y + 1, size, size * 0.75);
    layer.fillStyle = palette.rock;
    ell(layer, x, y, size, size * 0.75);
  }
  layer.globalAlpha = 1;
}

// beaches and sandbanks, and the dark wet sand the waves have just left
function paintSand(land, layer, random) {
  const palette = land.spec.pal;
  const sand = palette.sand || '#e0c896';
  const sandDark = palette.sandDark || '#b89a6a';
  for (const strip of land.sands) {
    strokePoly(layer, strip.points, strip.halfWidth * 2 + 60, sandDark, 0.35);
    strokePoly(layer, strip.points, strip.halfWidth * 2 + 20, sand, 0.7);
    strokePoly(layer, strip.points, strip.halfWidth * 2 - 20, sand, 1);
  }
  if (!land.seas.length) return;
  // the sea floor is sand too, and shows through the shallows
  paintMask(land, layer, sand, (x, y) => smoothstep(-200, -110, land.seaward(x, y)));
  paintMask(land, layer, mixColor(sandDark, '#6a5a48', 0.35), (x, y, height) => {
    const aboveWater = height - land.waterLevel;
    return smoothstep(0.55, 0.15, aboveWater) * 0.75;
  });
  for (const strip of land.sands) {
    for (const [x, y] of alongPoly(strip.points, 5)) {
      layer.globalAlpha = 0.2;
      layer.fillStyle = random() < 0.5 ? '#fff4dc' : sandDark;
      const spread = strip.halfWidth * 2;
      ell(
        layer,
        x + (random() - 0.5) * spread,
        y + (random() - 0.5) * spread * 0.6,
        2 + random() * 3,
        1.5,
      );
    }
  }
  layer.globalAlpha = 1;
}

const isOnBeach = (land, x, y) => land.seas.length > 0 && land.seaward(x, y) > -230;

function paintPaths(land, layer, random) {
  const palette = land.spec.pal;
  for (const points of land.paths) {
    strokePoly(layer, points, 50, palette.pathDark, 0.35);
    strokePoly(layer, points, 36, palette.path, 0.9);
    // ragged edges, where the grass grows in
    for (const [x, y, angle] of alongPoly(points, 5)) {
      const side = random() < 0.5 ? -1 : 1;
      const offset = side * (15 + random() * 12);
      if (isOnBeach(land, x, y)) continue;
      layer.globalAlpha = 0.5;
      layer.fillStyle = random() < 0.5 ? palette.grass[0] : palette.path;
      const edgeX = x - Math.sin(angle) * offset;
      const edgeY = y + Math.cos(angle) * offset;
      layer.beginPath();
      layer.ellipse(edgeX, edgeY, 3 + random() * 7, 2 + random() * 4, angle, 0, TAU);
      layer.fill();
    }
    // two worn tracks and loose strokes of dust
    for (const [x, y, angle] of alongPoly(points, 6)) {
      layer.globalAlpha = 0.14 + random() * 0.16;
      layer.strokeStyle = random() < 0.6 ? palette.pathDark : '#efe0b8';
      layer.lineWidth = 1.5 + random() * 3;
      const offset = (random() < 0.5 ? -7 : 7) + (random() - 0.5) * 9;
      const startX = x - Math.sin(angle) * offset;
      const startY = y + Math.cos(angle) * offset;
      layer.beginPath();
      layer.moveTo(startX, startY);
      layer.lineTo(startX + Math.cos(angle) * 11, startY + Math.sin(angle) * 11);
      layer.stroke();
    }
    layer.globalAlpha = 1;
  }
}

/* ---------- water ---------- */
function paintBanks(land, layer, random) {
  const palette = land.spec.pal;
  for (const river of land.rivers) {
    const width = river.halfWidth * 2;
    strokePoly(layer, river.points, width + 46, palette.bank, 0.45);
    strokePoly(layer, river.points, width + 22, '#8d8360', 0.85);
    strokePoly(layer, river.points, width - 10, '#5c6a58', 0.9);
    for (const [x, y, angle] of alongPoly(river.points, 5)) {
      const side = random() < 0.5 ? -1 : 1;
      const offset = side * (river.halfWidth + (random() - 0.3) * 18);
      layer.globalAlpha = 0.65;
      layer.fillStyle = ['#b5ab8c', '#8a8378', '#6f6a5a'][Math.floor(random() * 3)];
      const size = 1.5 + random() * 3.5;
      ell(layer, x - Math.sin(angle) * offset, y + Math.cos(angle) * offset, size, size * 0.8);
    }
    for (const [x, y, radius] of river.fords) {
      layer.globalAlpha = 0.8;
      layer.fillStyle = '#a89c7c';
      ell(layer, x, y, radius, radius * 0.8);
    }
    layer.globalAlpha = 1;
  }
}

/* ---------- under the props ---------- */
// bare, trodden earth around tents and fires, and under buildings, pavilions, pools and fountains
function paintBareGround(land, layer) {
  const palette = land.spec.pal;
  for (const prop of land.spec.props || []) {
    const radius = { tent: 80, fire: 95, bigtent: 130 }[prop.type];
    if (!radius) continue;
    const worn = layer.createRadialGradient(prop.x, prop.y, radius * 0.3, prop.x, prop.y, radius);
    worn.addColorStop(0, palette.path);
    worn.addColorStop(1, palette.path + '00');
    layer.globalAlpha = 0.75;
    layer.fillStyle = worn;
    layer.fillRect(prop.x - radius, prop.y - radius, radius * 2, radius * 2);
  }
  const earth = mixColor(palette.path, palette.pathDark, 0.3);
  for (const pad of land.pads) {
    if (!pad.bare || pad.type === 'tent' || pad.type === 'fire' || pad.type === 'rock') continue;
    if (land.ground === 'town' && pad.type !== 'bigtent') continue; // paved already, by paintStreets
    layer.globalAlpha = 0.9;
    layer.fillStyle = earth;
    if (pad.halfH) {
      const margin = pad.bare * 0.6;
      layer.fillRect(
        pad.x - pad.halfW - margin,
        pad.y - pad.halfH - margin,
        (pad.halfW + margin) * 2,
        (pad.halfH + margin) * 2,
      );
    } else {
      paintSoftDisc(layer, pad, earth);
    }
  }
  layer.globalAlpha = 1;
}

// trodden earth under a round prop, fading into the grass around it
function paintSoftDisc(layer, pad, color) {
  const width = pad.halfW + pad.bare;
  layer.save();
  layer.translate(pad.x, pad.y);
  layer.scale(1, pad.bare / width);
  const earth = layer.createRadialGradient(0, 0, width * 0.6, 0, 0, width * 1.15);
  earth.addColorStop(0, color);
  earth.addColorStop(1, color + '00');
  layer.fillStyle = earth;
  layer.fillRect(-width * 1.2, -width * 1.2, width * 2.4, width * 2.4);
  layer.restore();
}

// scree and fallen stones at the foot of the cliffs, and a strip of trodden earth along the walls
function paintCliffFeet(land, layer, random) {
  const palette = land.spec.pal;
  for (const cliff of land.cliffs) {
    const width = cliff.halfWidth * 2;
    if (cliff.isWall) {
      strokePoly(layer, cliff.points, width + 50, palette.path, 0.5);
      strokePoly(layer, cliff.points, width + 16, palette.pathDark, 0.6);
      continue;
    }
    strokePoly(layer, cliff.points, width + 90, palette.rockDark, 0.25);
    strokePoly(layer, cliff.points, width + 40, mixColor(palette.rock, palette.rockDark, 0.4), 0.7);
    for (const [x, y, angle] of alongPoly(cliff.points, 3)) {
      const side = random() < 0.5 ? -1 : 1;
      const offset = side * (cliff.halfWidth + random() * 45);
      const size = 1.5 + random() * 4;
      layer.globalAlpha = 0.7;
      layer.fillStyle = random() < 0.5 ? palette.rock : palette.rockDark;
      ell(layer, x - Math.sin(angle) * offset, y + Math.cos(angle) * offset, size, size * 0.7);
    }
  }
  layer.globalAlpha = 1;
}

/* ---------- snow ---------- */
// snow on the high ground, thinning out down the slopes and gone where people walk
function paintSnow(land, layer, random) {
  const snowLine = land.waterLevel + 3.2;
  paintMask(land, layer, '#eef1f4', (x, y, height) => {
    const ragged = (smoothNoise(x / 60, y / 60, land.seed + 21) - 0.5) * 2.6;
    const lying = smoothstep(snowLine, snowLine + 2.2, height + ragged);
    return lying * smoothstep(40, 140, land.pathDistance(x, y));
  });
  // drifts: a few strokes of blue shadow and white light in the snow
  layer.lineCap = 'round';
  for (let i = 0; i < 9000; i++) {
    const x = land.left + random() * land.width;
    const y = land.top + random() * land.height;
    if (land.heightAt(x, y) < snowLine + 1) continue;
    layer.globalAlpha = 0.25;
    layer.strokeStyle = random() < 0.5 ? '#c8d2e2' : '#ffffff';
    layer.lineWidth = 2 + random() * 3;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + 8 + random() * 14, y + (random() - 0.5) * 4);
    layer.stroke();
  }
  layer.globalAlpha = 1;
}

/* Paints a colour over the land wherever amountAt(x, y, height) says (0 to 1), at the resolution of the ground's grid,
   softened as it is stretched over the picture. */
function paintMask(land, layer, color, amountAt) {
  const mask = document.createElement('canvas');
  mask.width = land.columns;
  mask.height = land.rows;
  const maskLayer = mask.getContext('2d');
  const image = maskLayer.createImageData(land.columns, land.rows);
  const paint = new THREE.Color(color).convertLinearToSRGB();
  const cell = land.cell;
  for (let row = 0; row < land.rows; row++) {
    for (let column = 0; column < land.columns; column++) {
      const i = row * land.columns + column;
      const x = land.left + column * cell;
      const y = land.top + row * cell;
      const amount = amountAt(x, y, land.heights[i]);
      image.data[i * 4] = paint.r * 255;
      image.data[i * 4 + 1] = paint.g * 255;
      image.data[i * 4 + 2] = paint.b * 255;
      image.data[i * 4 + 3] = Math.max(0, Math.min(1, amount)) * 255;
    }
  }
  maskLayer.putImageData(image, 0, 0);
  layer.imageSmoothingEnabled = true;
  layer.globalAlpha = 1;
  const half = cell / 2;
  layer.drawImage(mask, land.left - half, land.top - half, land.columns * cell, land.rows * cell);
}
