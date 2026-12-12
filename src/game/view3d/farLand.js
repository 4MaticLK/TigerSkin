/* The country beyond the painted land: a coarse sheet with a hole in the middle where the real ground lies, so that a
   coast or an open plain runs on into the haze instead of stopping. Nobody ever comes near it. */
import * as THREE from 'three';
import { smoothstep, toMetres } from './measure.js';
import { smoothNoise } from './noise.js';

const REACH = 3600; // map pixels it goes on past the painted land
const STEP = 120; // map pixels between its points
const TUCK = 30; // map pixels it reaches in under the painted land, so no gap shows between the two

// the places of the points along one side: coarse steps that meet both edges of the painted land exactly
function stepsAcross(from, length) {
  const inner = from + TUCK;
  const outer = from + length - TUCK;
  const steps = [];
  for (let value = inner - REACH; value < inner; value += STEP) steps.push(value);
  const middleCount = Math.ceil((outer - inner) / STEP);
  for (let i = 0; i <= middleCount; i++) steps.push(inner + ((outer - inner) * i) / middleCount);
  for (let value = outer + STEP; value <= outer + REACH; value += STEP) steps.push(value);
  return steps;
}

export function makeFarLand(land) {
  const across = stepsAcross(land.left, land.width);
  const down = stepsAcross(land.top, land.height);
  const isUnderLand = (x, y) =>
    x >= land.left + TUCK - 1 &&
    y >= land.top + TUCK - 1 &&
    x <= land.left + land.width - TUCK + 1 &&
    y <= land.top + land.height - TUCK + 1;
  const positions = [];
  const colors = [];
  const indices = [];
  const paint = new THREE.Color();
  down.forEach((y, row) => {
    across.forEach((x, column) => {
      const isTucked = isUnderLand(x, y);
      const height = land.shapeHeight(x, y) - (isTucked ? 0.5 : 0);
      positions.push(toMetres(x), height, toMetres(y));
      paintFarPoint(land, x, y, height, paint);
      colors.push(paint.r, paint.g, paint.b);
      if (!row || !column) return;
      const isHole = isTucked && isUnderLand(across[column - 1], down[row - 1]);
      if (isHole) return;
      const here = row * across.length + column;
      const above = here - across.length;
      indices.push(above - 1, here - 1, above, above, here - 1, here);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true }));
}

// the region's grass in broad patches, sand along the sea, snow on the heights
function paintFarPoint(land, x, y, height, paint) {
  const palette = land.spec.pal;
  const patch = smoothNoise(x / 420, y / 420, land.seed + 61);
  paint
    .set(palette.grass[0])
    .lerp(new THREE.Color(palette.dark), smoothstep(0.4, 0.9, patch) * 0.45);
  if (land.seas.length) {
    const sandy = smoothstep(-260, -150, land.seaward(x, y));
    paint.lerp(new THREE.Color(palette.sand || '#e0c896'), sandy);
  }
  if (land.ground === 'snow') {
    paint.lerp(new THREE.Color('#eef1f4'), smoothstep(4, 8, height - land.waterLevel));
  }
}
