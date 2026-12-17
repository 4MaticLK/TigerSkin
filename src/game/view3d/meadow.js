/* The small growth of a 3D region: grass that bends in the wind and parts around the horse, and flowers. */
import * as THREE from 'three';
import { TAU, rng } from '../engine/core.js';
import { finish } from './longJobs.js';
import { mixColor } from './shapes.js';
import { smoothstep, toMetres } from './measure.js';
import { smoothNoise } from './noise.js';
import { FLOWER_BED } from './pads.js';
import { GraphicsQuality } from './graphicsQuality.js';
import { keepNormalOnBackFaces } from './trees.js';

const LIGHT_GRASS_SHARE = 0.4; // light mode (a phone) grows this share of the grass tufts
const PATCH = 200; // map pixels: the side of a square of grass that is shown or hidden as one
const GRASS_DISTANCE = 72; // metres from the camera at which grass has shrunk away
const GRASS_FADE = 42; // metres at which it starts to shrink
const TUFTS_PER_PATCH = 1250;
const TUFTS_PER_STEP = 400; // sown between two steps of sowInSteps

// a tuft: seven bent blades, dark at the root and light at the tip, about half a metre high
function makeTuft(rootColor, tipColor) {
  const random = rng(5);
  const positions = [];
  const colors = [];
  const root = new THREE.Color(rootColor);
  const tip = new THREE.Color(tipColor);
  const middle = root.clone().lerp(tip, 0.45);
  const addPoint = (x, y, z, color) => {
    positions.push(x, y, z);
    colors.push(color.r, color.g, color.b);
  };
  for (let blade = 0; blade < 7; blade++) {
    const angle = (blade / 7) * TAU + random();
    const fromX = Math.cos(angle) * random() * 0.16;
    const fromZ = Math.sin(angle) * random() * 0.16;
    const height = 0.3 + random() * 0.26;
    const bend = 0.06 + random() * 0.16;
    const halfWidth = 0.018 + random() * 0.014;
    const sideX = -Math.sin(angle) * halfWidth;
    const sideZ = Math.cos(angle) * halfWidth;
    const middleX = fromX + Math.cos(angle) * bend * 0.35;
    const middleZ = fromZ + Math.sin(angle) * bend * 0.35;
    addPoint(fromX - sideX, 0, fromZ - sideZ, root);
    addPoint(fromX + sideX, 0, fromZ + sideZ, root);
    addPoint(middleX + sideX * 0.8, height * 0.55, middleZ + sideZ * 0.8, middle);
    addPoint(fromX - sideX, 0, fromZ - sideZ, root);
    addPoint(middleX + sideX * 0.8, height * 0.55, middleZ + sideZ * 0.8, middle);
    addPoint(middleX - sideX * 0.8, height * 0.55, middleZ - sideZ * 0.8, middle);
    addPoint(middleX - sideX * 0.8, height * 0.55, middleZ - sideZ * 0.8, middle);
    addPoint(middleX + sideX * 0.8, height * 0.55, middleZ + sideZ * 0.8, middle);
    addPoint(fromX + Math.cos(angle) * bend, height, fromZ + Math.sin(angle) * bend, tip);
  }
  return finishPlant(positions, colors);
}

// a flower: a thin stem, five petals and a gold heart; the petals are white so each plant can have its own colour
function makeFlower() {
  const positions = [];
  const colors = [];
  const height = 0.4;
  const stem = new THREE.Color('#6f8a45');
  const petal = new THREE.Color('#ffffff');
  const petalShade = new THREE.Color('#dcd4d4');
  const heart = new THREE.Color('#f0b840');
  const addTriangle = (points, color) => {
    for (const point of points) {
      positions.push(...point);
      colors.push(color.r, color.g, color.b);
    }
  };
  addTriangle([[-0.016, 0, 0], [0.016, 0, 0], [0, height, 0]], stem); // prettier-ignore
  const petalPoint = (angle, reach, rise) => {
    return [Math.cos(angle) * reach, height + rise, Math.sin(angle) * reach];
  };
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * TAU;
    const left = petalPoint(angle - 0.5, 0.05, 0.012);
    const tip = petalPoint(angle, 0.085, 0.034);
    const right = petalPoint(angle + 0.5, 0.05, 0.012);
    addTriangle([[0, height, 0], left, tip], petal);
    addTriangle([[0, height, 0], tip, right], petalShade);
    addTriangle([petalPoint(angle - 0.63, 0.024, 0.02), petalPoint(angle + 0.63, 0.024, 0.02), [0, height + 0.04, 0]], heart); // prettier-ignore
  }
  return finishPlant(positions, colors);
}

// plants are lit like the ground they stand on, so their sides do not flicker dark and light
function finishPlant(positions, colors) {
  const geometry = new THREE.BufferGeometry();
  const normals = new Float32Array(positions.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return geometry;
}

// the shared material of grass and flowers: wind, shrinking with distance, and bending away from the horse
function makePlantMaterial(time, trampler) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    shader.uniforms.time = time;
    shader.uniforms.trampler = trampler;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float time;\nuniform vec3 trampler;',
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = vec3(position);
        vec3 plantAt = instanceMatrix[3].xyz;
        float shown = 1.0 - smoothstep(${GRASS_FADE.toFixed(1)}, ${GRASS_DISTANCE.toFixed(1)}, distance(plantAt, cameraPosition));
        transformed *= shown;
        float bendable = position.y * position.y * 2.4;
        float gust = sin(time * 1.7 + plantAt.x * 0.21 + plantAt.z * 0.13);
        float flutter = sin(time * 5.0 + plantAt.x * 1.9 + plantAt.z * 2.3) * 0.25;
        vec2 push = vec2(0.22 + 0.3 * gust + flutter, 0.1 * gust) * bendable;
        vec2 fromHorse = plantAt.xz - trampler.xz;
        float trampled = 1.0 - smoothstep(0.4, 1.7, length(fromHorse));
        push += normalize(fromHorse + vec2(0.001)) * trampled * bendable * 2.6;
        transformed.y *= 1.0 - trampled * 0.55;
        // the push is worked out for the world, so turn it into the plant's own directions
        mat2 plantTurn = mat2(instanceMatrix[0].xz, instanceMatrix[2].xz);
        transformed.xz += push * plantTurn / max(0.2, length(instanceMatrix[0].xz));`,
      );
    shader.fragmentShader = keepNormalOnBackFaces(shader.fragmentShader);
  };
  return material;
}

export class Meadow {
  // sowLater: nothing grows until sowInSteps has been gone through (see longJobs.js)
  constructor(land, time, { sowLater = false } = {}) {
    this.group = new THREE.Group();
    this.trampler = { value: new THREE.Vector3() };
    this.patches = [];
    this.material = makePlantMaterial(time, this.trampler);
    if (!sowLater) finish(this.sowInSteps(land));
  }

  *sowInSteps(land) {
    yield* this.sowGrassInSteps(land);
    yield* this.sowFlowersInSteps(land);
  }

  *sowGrassInSteps(land) {
    const palette = land.spec.pal;
    const random = rng(land.seed + 500);
    const tuft = makeTuft(palette.grass[2], mixColor(palette.light, '#f2e6a8', 0.25));
    const fullTuftCount = Math.round(TUFTS_PER_PATCH * (land.view.grass ?? 1));
    const tuftCount = GraphicsQuality.amount(fullTuftCount, LIGHT_GRASS_SHARE);
    const reach = 260; // grass grows a little way past the edge of the map
    const { edges } = land;
    for (let left = edges.left - reach; left < edges.right + reach; left += PATCH) {
      for (let top = edges.top - reach; top < edges.bottom + reach; top += PATCH) {
        const plants = [];
        for (let i = 0; i < tuftCount; i++) {
          if (i % TUFTS_PER_STEP === 0) yield;
          const x = left + random() * PATCH;
          const y = top + random() * PATCH;
          if (!land.isGrassy(x, y)) continue;
          // long grass in drifts, short between them and beside the path
          const drift = smoothNoise(x / 130, y / 130, land.seed + 3);
          const besidePath = smoothstep(25, 90, land.pathDistance(x, y));
          const trodden = 1 - land.stagedness(x, y) * 0.55;
          const size =
            (0.5 + drift * 1.1) * (0.4 + 0.6 * besidePath) * trodden * (0.8 + random() * 0.5);
          const warmth = 0.82 + drift * 0.3 + random() * 0.14;
          plants.push({ x, y, size, color: [warmth, 0.88 + random() * 0.2, 0.75 + drift * 0.15] });
        }
        this.addPatch(land, tuft, plants, random, left, top, PATCH);
      }
    }
  }

  *sowFlowersInSteps(land) {
    const palette = land.spec.pal;
    if (!palette.flowers) return;
    const random = rng(land.seed + 700);
    const flower = makeFlower();
    const color = new THREE.Color();
    const makePlant = (x, y) => {
      const picked = palette.flowers[Math.floor(random() * palette.flowers.length)];
      color.set(picked);
      return { x, y, size: 0.7 + random() * 0.7, color: [color.r, color.g, color.b] };
    };
    const patches = new Map();
    const scatter = (x, y) => {
      if (!land.isGrassy(x, y)) return;
      const key = `${Math.floor(x / (PATCH * 2))},${Math.floor(y / (PATCH * 2))}`;
      if (!patches.has(key)) patches.set(key, []);
      patches.get(key).push(makePlant(x, y));
    };
    const { edges, spec } = land;
    const count = Math.round(((spec.w * spec.h) / 740) * Math.min(1, land.view.grass ?? 1));
    for (let i = 0; i < count; i++) {
      if (i % TUFTS_PER_STEP === 0) yield;
      scatter(edges.left + random() * spec.w, edges.top + random() * spec.h);
    }
    for (const prop of land.spec.props || []) {
      if (prop.type !== 'flowers') continue;
      yield;
      // a town's flowers keep to their beds; in a meadow they run out into the grass
      const isBed = land.ground === 'town';
      const reach = prop.r * (isBed ? FLOWER_BED : 1.25);
      for (let i = 0; i < (isBed ? 700 : 1500); i++) {
        const angle = random() * TAU;
        const distance = Math.sqrt(random()) * reach;
        scatter(prop.x + Math.cos(angle) * distance, prop.y + Math.sin(angle) * distance);
      }
    }
    for (const [key, plants] of patches) {
      const [column, row] = key.split(',').map(Number);
      const side = PATCH * 2;
      yield;
      this.addPatch(land, flower, plants, random, column * side, row * side, side);
    }
  }

  // one square of plants, drawn or hidden as one; left, top and side are in map pixels
  addPatch(land, shape, plants, random, left, top, side) {
    if (!plants.length) return;
    const mesh = new THREE.InstancedMesh(shape, this.material, plants.length);
    const place = new THREE.Object3D();
    const tint = new THREE.Color();
    plants.forEach((plant, i) => {
      place.position.set(
        toMetres(plant.x),
        land.heightAt(plant.x, plant.y) - 0.02,
        toMetres(plant.y),
      );
      place.rotation.y = random() * TAU;
      place.scale.setScalar(plant.size);
      place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
      mesh.setColorAt(i, tint.setRGB(...plant.color));
    });
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.patches.push({
      mesh,
      x: toMetres(left + side / 2), // its middle
      z: toMetres(top + side / 2),
      radius: toMetres(side) * Math.SQRT1_2, // from its middle to a corner
    });
  }

  // show only the patches with a plant near enough to have any size, and part the grass around the horse
  update(cameraPosition, horsePosition) {
    this.trampler.value.copy(horsePosition);
    for (const patch of this.patches) {
      const distance = Math.hypot(patch.x - cameraPosition.x, patch.z - cameraPosition.z);
      patch.mesh.visible = distance < GRASS_DISTANCE + patch.radius;
    }
  }
}
