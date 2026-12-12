/* Ground made for one set: a shaped skin of earth, sand or rock (where `landscape` in stageSet.js, with its meadows
   and hills, is not what the place needs), and floors of stone or planks. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { NOISE_SHADER, smoothNoise } from '../noise.js';
import { mixColor } from '../shapes.js';

/* The ground's points stand close together at the stage and far apart in the distance. `share` runs from -1 to 1 across
   the ground; the result is in metres. */
function spread(share, reach) {
  return Math.sign(share) * Math.abs(share) ** 2.3 * reach;
}

/* heightAt(x, z)          the height in metres; must be 0 where the actors stand
   colorAt(x, z, height)   a colour
   reach                   how far it goes to the sides and to the back; front: how far behind the camera */
export function makeGround({ heightAt, colorAt, reach = 170, front = 30, steps = 120 }) {
  const positions = [];
  const colors = [];
  const indices = [];
  const paint = new THREE.Color();
  for (let row = 0; row <= steps; row++) {
    const share = (row / steps) * 1.6 - 1; // -1 at the back, 0.6 behind the camera
    const z = share < 0 ? spread(share, reach) : (share / 0.6) ** 1.6 * front;
    for (let column = 0; column <= steps; column++) {
      const x = spread((column / steps) * 2 - 1, reach);
      const height = heightAt(x, z);
      positions.push(x, height, z);
      paint.set(colorAt(x, z, height));
      colors.push(paint.r, paint.g, paint.b);
      if (row === steps || column === steps) continue;
      const here = row * (steps + 1) + column;
      const below = here + steps + 1;
      indices.push(here, below, here + 1, here + 1, below, below + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  brushOver(material);
  const ground = new THREE.Mesh(geometry, material);
  ground.receiveShadow = true;
  return ground;
}

/* Paint strokes over a ground, worked out in the shader from the place in the world, so nothing repeats. They soften
   with distance, where they would only shimmer. */
export function brushOver(material, strength = 1) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 groundPlace;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\ngroundPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 groundPlace;
        ${NOISE_SHADER}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 place = groundPlace.xz;
        float nearness = 1.0 - smoothstep(10.0, 45.0, distance(groundPlace, cameraPosition));
        float broad = smoothRandom(place * 0.16) * 0.6 + smoothRandom(place * 0.5 + 9.0) * 0.4;
        vec2 bent = place + vec2(smoothRandom(place * 0.7), smoothRandom(place * 0.7 + 5.0)) * 2.0;
        float strokes = smoothRandom(vec2(bent.x * 1.6, bent.y * 7.0)) - 0.5;
        float fine = smoothRandom(vec2(bent.x * 6.0, bent.y * 19.0)) - 0.5;
        float brushed = (broad - 0.5) * 0.42 + (strokes * 0.34 + fine * 0.22) * nearness;
        diffuseColor.rgb *= 1.0 + brushed * ${strength.toFixed(2)};`,
      );
  };
}

// a colour between two, changing in soft patches over the land; `size` is how wide a patch is, in metres
export function patchwork(x, z, colorA, colorB, size = 6, seed = 3) {
  return mixColor(colorA, colorB, smoothNoise(x / size + 50, z / size + 50, seed));
}

/* ---------- floors of stone and wood ---------- */
const TILE = 1024; // pixels across a floor picture

function paintOn(paint) {
  const canvas = document.createElement('canvas');
  canvas.width = TILE;
  canvas.height = TILE;
  const layer = canvas.getContext('2d');
  paint(layer);
  return canvas;
}

// strokes of light and dark over one slab, kept inside it
function brushSlab(layer, x, y, width, height, random, count = 9) {
  layer.save();
  layer.beginPath();
  layer.rect(x, y, width, height);
  layer.clip();
  layer.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const fromX = x + random() * width;
    const fromY = y + random() * height;
    const length = width * (0.2 + random() * 0.5);
    layer.globalAlpha = 0.05 + random() * 0.1;
    layer.strokeStyle = random() < 0.5 ? '#ffffff' : '#2a1a10';
    layer.lineWidth = 3 + random() * 12;
    layer.beginPath();
    layer.moveTo(fromX, fromY);
    layer.lineTo(fromX + length, fromY + (random() - 0.5) * 10);
    layer.stroke();
  }
  layer.restore();
  layer.globalAlpha = 1;
}

function slab(layer, x, y, width, height, color, joint) {
  layer.fillStyle = color;
  layer.fillRect(x, y, width, height);
  layer.strokeStyle = joint;
  layer.lineWidth = 5;
  layer.strokeRect(x, y, width, height);
}

// square flagstones in rows that are shifted against each other
function paintFlagstones(layer, { colors, joint }, random) {
  const size = TILE / 8;
  for (let row = 0; row < 8; row++) {
    const shift = row % 2 ? size / 2 : 0;
    for (let column = -1; column < 8; column++) {
      const x = column * size + shift;
      const isCut = x < 0 || x + size > TILE;
      const color = isCut ? colors[0] : colors[Math.floor(random() * colors.length)];
      slab(layer, x, row * size, size, size, color, joint);
      if (!isCut) brushSlab(layer, x, row * size, size, size, random);
    }
  }
}

// long planks along x, with nails at their ends
function paintPlanks(layer, { colors, joint }, random) {
  const width = TILE / 12;
  for (let row = 0; row < 12; row++) {
    const color = colors[Math.floor(random() * colors.length)];
    slab(layer, -10, row * width, TILE + 20, width, color, joint);
    brushSlab(layer, 0, row * width, TILE, width, random, 26);
    const seam = Math.floor(random() * 8) * (TILE / 8) + 40;
    layer.fillStyle = joint;
    layer.fillRect(seam, row * width, 5, width);
    for (const side of [-14, 18]) {
      layer.beginPath();
      layer.arc(seam + side, (row + 0.28) * width, 4, 0, TAU);
      layer.arc(seam + side, (row + 0.72) * width, 4, 0, TAU);
      layer.fill();
    }
  }
}

// an eight-pointed star in every square, as on the floors of Persian gardens
function paintStarTiles(layer, { colors, joint, star, heart }, random) {
  const size = TILE / 4;
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      const x = column * size;
      const y = row * size;
      slab(layer, x, y, size, size, colors[(row + column) % colors.length], joint);
      brushSlab(layer, x, y, size, size, random, 12);
      layer.save();
      layer.translate(x + size / 2, y + size / 2);
      layer.lineWidth = 4;
      for (const turn of [0, Math.PI / 4]) {
        layer.rotate(turn);
        layer.fillStyle = star;
        layer.fillRect(-size * 0.24, -size * 0.24, size * 0.48, size * 0.48);
        layer.strokeRect(-size * 0.24, -size * 0.24, size * 0.48, size * 0.48);
      }
      layer.fillRect(-size * 0.235, -size * 0.235, size * 0.47, size * 0.47);
      layer.fillStyle = heart;
      layer.beginPath();
      layer.arc(0, 0, size * 0.13, 0, TAU);
      layer.fill();
      layer.restore();
    }
  }
}

const FLOOR_PAINTERS = {
  flagstones: paintFlagstones,
  planks: paintPlanks,
  stars: paintStarTiles,
};

/* A flat floor at height 0. kind is one of FLOOR_PAINTERS; colors: { colors: [...], joint, and for stars star, heart }.
   size is how many metres one picture covers before it repeats; from and to are the corners [x, z] of the floor. */
export function makeFloor(kind, colors, { from = [-40, -14], to = [40, 30], size = 8 } = {}) {
  const width = to[0] - from[0];
  const depth = to[1] - from[1];
  const picture = new THREE.CanvasTexture(
    paintOn(layer => FLOOR_PAINTERS[kind](layer, colors, rng(19))),
  );
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.wrapS = THREE.RepeatWrapping;
  picture.wrapT = THREE.RepeatWrapping;
  picture.repeat.set(width / size, depth / size);
  picture.anisotropy = 8;
  const material = new THREE.MeshLambertMaterial({ map: picture });
  brushOver(material, 0.6);
  // laid into the shape itself, as StageSet.add gives every model a new position
  const shape = new THREE.PlaneGeometry(width, depth);
  shape.rotateX(-Math.PI / 2);
  shape.translate((from[0] + to[0]) / 2, 0, (from[1] + to[1]) / 2);
  const floor = new THREE.Mesh(shape, material);
  floor.receiveShadow = true;
  return floor;
}
