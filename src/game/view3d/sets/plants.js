/* Plants made for the outdoor sets, many of each drawn at once: reed beds that sway, palms, cypresses and bushes.
   Sizes are in metres. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { LIGHT_STEPS, bake, mixColor } from '../shapes.js';
import { ball, post, tube } from './parts.js';

/* A toon paint for plants that bend in the wind: a point sways more the higher it stands above the plant's foot.
   time is the set's { value } in seconds; sway is how far the top of a two-metre plant moves, in metres. */
function makeSwayingMaterial(time, sway) {
  const material = new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: LIGHT_STEPS,
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.time = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float time;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec2 foot = vec2(0.0);
        #ifdef USE_INSTANCING
          foot = instanceMatrix[3].xz;
        #endif
        float bend = transformed.y * transformed.y * ${(sway / 4).toFixed(4)};
        float gust = sin(time * 1.1 + foot.x * 0.35 + foot.y * 0.2) * 0.7 + sin(time * 2.7 + foot.x * 1.3) * 0.3;
        transformed.x += gust * bend;
        transformed.z += gust * bend * 0.35;`,
      );
  };
  return material;
}

/* Many copies of one shape, each at { x, z, turn, size, height }, on the ground at heightAt(x, z) (0 if left out). */
function plantMany(shape, material, places, heightAt) {
  const plants = new THREE.InstancedMesh(shape, material, places.length);
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const upright = new THREE.Vector3(0, 1, 0);
  const size = new THREE.Vector3();
  places.forEach((spot, i) => {
    const y = heightAt ? heightAt(spot.x, spot.z) : 0;
    turn.setFromAxisAngle(upright, spot.turn ?? 0);
    size.set(spot.size, spot.size * (spot.height ?? 1), spot.size);
    place.compose(new THREE.Vector3(spot.x, y, spot.z), turn, size);
    plants.setMatrixAt(i, place);
  });
  plants.castShadow = true;
  plants.receiveShadow = true;
  return plants;
}

/* ---------- reeds ---------- */
/* One clump of reeds about two metres tall: thin leaning stalks, long leaves, and brown heads on some. colors:
   { stalk, tip, head } */
function makeReedClump({ stalk, tip, head }, seed = 3) {
  const random = rng(seed);
  const parts = [];
  for (let i = 0; i < 14; i++) {
    const angle = random() * TAU;
    const lean = 0.05 + random() * 0.22;
    const height = 1.3 + random() * 1.1;
    const footX = Math.cos(angle) * random() * 0.3;
    const footZ = Math.sin(angle) * random() * 0.3;
    const color = mixColor(stalk, tip, random() * 0.7);
    const topX = footX + Math.cos(angle) * lean * height;
    const topZ = footZ + Math.sin(angle) * lean * height;
    parts.push({
      shape: tube(
        [
          [footX, 0, footZ],
          [(footX + topX) / 2, height * 0.55, (footZ + topZ) / 2],
          [topX, height, topZ],
        ],
        0.014,
        4,
        3,
      ),
      color,
    });
    if (random() < 0.4) {
      parts.push({
        shape: ball(0.045, 5),
        color: head,
        at: [topX, height - 0.12, topZ],
        size: [1, 4, 1],
      });
    }
    if (random() < 0.6) {
      // a leaf: a flat blade that arches out and down
      const out = 0.5 + random() * 0.4;
      const leafX = footX + Math.cos(angle) * out;
      const leafZ = footZ + Math.sin(angle) * out;
      parts.push({
        shape: tube(
          [
            [footX, 0.2, footZ],
            [(footX + leafX) / 2, height * 0.6, (footZ + leafZ) / 2],
            [leafX, height * 0.45, leafZ],
          ],
          0.025,
          5,
          2,
        ),
        color: mixColor(stalk, tip, 0.4),
        size: [1, 1, 1],
      });
    }
  }
  return bake(parts);
}

export const REED_COLORS = {
  summer: { stalk: '#4f6a2c', tip: '#b8b060', head: '#6a4628' },
  autumn: { stalk: '#7a6a34', tip: '#d8c27a', head: '#5a3a22' },
  night: { stalk: '#2c3a2a', tip: '#56604a', head: '#2a2018' },
};

/* A reed bed over an area { left, right, back, front } in metres; `count` clumps; heightAt as for plantMany.
   keepClear(x, z) may refuse a spot. */
export function makeReedBed(
  time,
  colors,
  area,
  { count = 300, seed = 5, heightAt, keepClear, size = 1 } = {},
) {
  const random = rng(seed);
  const places = [];
  for (let tries = 0; places.length < count && tries < count * 4; tries++) {
    const x = area.left + random() * (area.right - area.left);
    const z = area.back + random() * (area.front - area.back);
    if (keepClear && keepClear(x, z)) continue;
    places.push({ x, z, turn: random() * TAU, size: size * (0.75 + random() * 0.5) });
  }
  const shape = makeReedClump(colors, seed);
  return plantMany(shape, makeSwayingMaterial(time, 0.25), places, heightAt);
}

/* ---------- trees for the south and the gardens ---------- */
// a palm: a leaning, ringed trunk and a crown of drooping fronds, about 6 m tall
function makePalm({ trunk, frond, frondDark }, seed = 1) {
  const random = rng(seed);
  const height = 6;
  const lean = 0.5 + random() * 0.6;
  const trunkLine = [
    [0, 0, 0],
    [lean * 0.25, height * 0.4, 0],
    [lean * 0.7, height * 0.75, 0],
    [lean, height, 0],
  ];
  const parts = [{ shape: tube(trunkLine, 0.16, 10, 6), color: trunk }];
  for (let ring = 1; ring < 9; ring++) {
    const share = ring / 9;
    const x = lean * share ** 1.6;
    parts.push({
      shape: post(0.2, 0.17, 0.12, 6),
      color: mixColor(trunk, '#2a1a10', 0.3),
      at: [x, height * share, 0],
    });
  }
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * TAU + random() * 0.3;
    const reach = 1.9 + random() * 0.6;
    const droop = 0.6 + random() * 0.7;
    const out = [Math.cos(angle), Math.sin(angle)];
    const frondLine = [
      [lean, height, 0],
      [lean + out[0] * reach * 0.5, height + 0.45, out[1] * reach * 0.5],
      [lean + out[0] * reach, height - droop, out[1] * reach],
    ];
    parts.push({
      shape: tube(frondLine, 0.17, 8, 3),
      color: i % 2 ? frond : frondDark,
      size: [1, 1, 1],
    });
  }
  parts.push({ shape: ball(0.3, 8), color: frondDark, at: [lean, height, 0] });
  return bake(parts);
}

// a cypress: a tall dark flame of a tree
function makeCypress({ crown, crownLight, trunk }) {
  return bake([
    { shape: post(0.1, 0.14, 1, 6), color: trunk, at: [0, 0.5, 0] },
    { shape: ball(1, 10), color: crown, at: [0, 3.2, 0], size: [0.8, 3.1, 0.8] },
    { shape: ball(0.8, 8), color: crownLight, at: [0.12, 3.9, 0.22], size: [0.55, 2.2, 0.55] },
  ]);
}

// a round bush, a metre or so high
function makeBush({ crown, crownLight }) {
  return bake([
    { shape: ball(0.7, 9), color: crown, at: [0, 0.5, 0], size: [1.2, 0.8, 1.1] },
    { shape: ball(0.5, 8), color: crownLight, at: [0.25, 0.8, 0.2], size: [1, 0.8, 1] },
    { shape: ball(0.45, 8), color: crown, at: [-0.45, 0.45, 0.15] },
  ]);
}

export const TREE_COLORS = {
  palm: { trunk: '#7a5a3a', frond: '#3f7a3a', frondDark: '#2c5a2e' },
  palmDusk: { trunk: '#4a3030', frond: '#2c4a38', frondDark: '#1e3428' },
  cypress: { crown: '#2f5034', crownLight: '#4a7040', trunk: '#4a3424' },
  cypressDusk: { crown: '#2a3036', crownLight: '#3c4446', trunk: '#2a2020' },
  bush: { crown: '#3f6a34', crownLight: '#6a8e44' },
  bushDusk: { crown: '#33403a', crownLight: '#4c5a46' },
};

const PLANT_MAKERS = { palm: makePalm, cypress: makeCypress, bush: makeBush };

/* Plants of one kind at places [x, z, size] in metres: palms sway a little, cypresses and bushes are still. */
export function makeGrove(time, kind, colors, places, heightAt) {
  const random = rng(places.length * 7 + 1);
  const shape = PLANT_MAKERS[kind](colors, 3);
  const material =
    kind === 'palm'
      ? makeSwayingMaterial(time, 0.08)
      : new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: LIGHT_STEPS });
  const spots = places.map(([x, z, size = 1]) => ({ x, z, size, turn: random() * TAU }));
  return plantMany(shape, material, spots, heightAt);
}
