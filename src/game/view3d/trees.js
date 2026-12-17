/* Trees: which kinds grow where in a region, and planting them. The kinds themselves are in treeKinds.js. Their places
   come from the map (buildRegion in world.js), and more are scattered over the hills beyond its edge. */
import * as THREE from 'three';
import { TAU, rng } from '../engine/core.js';
import { toMetres } from './measure.js';
import { LIGHT_STEPS } from './shapes.js';
import { GraphicsQuality } from './graphicsQuality.js';
import { isOpaqueColor, makeTreeKind } from './treeKinds.js';

const GROUP_SIZE = 500; // map pixels: trees in the same square are drawn (or skipped) together
const EDGE = 66; // map pixels: the belt of trees along the edge of every map is this wide
const LIGHT_FAR_TREE_SHARE = 0.4; // light mode (a phone) plants this share of the trees beyond the map's edge
const SNOW_LINE = 3.4; // metres above the water: higher up, the pines carry snow

// the wood of the hunt: what grows where a region's entry in REGION_VIEWS does not say
const MIXED_WOOD = { round: 0.5, tall: 0.36, poplar: 0.14 };
const MIXED_WOOD_IN_BLOSSOM = { round: 0.42, tall: 0.3, poplar: 0.12, blossom: 0.16 };

// a spray of leaves: white brush dabs on a clear ground, coloured later by the tree
function paintLeafPicture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const layer = canvas.getContext('2d');
  const random = rng(12);
  for (let i = 0; i < 150; i++) {
    const angle = random() * TAU;
    const distance = Math.sqrt(random()) * size * 0.38;
    const x = size / 2 + Math.cos(angle) * distance;
    const y = size / 2 + Math.sin(angle) * distance;
    const light = 190 + Math.floor(random() * 65);
    layer.save();
    layer.translate(x, y);
    layer.rotate(angle + (random() - 0.5) * 1.6);
    layer.fillStyle = `rgb(${light},${light},${light})`;
    layer.beginPath();
    layer.ellipse(0, 0, 9 + random() * 9, 4 + random() * 4, 0, 0, TAU);
    layer.fill();
    layer.restore();
  }
  layer.fillStyle = '#ffffff';
  layer.fillRect(0, size - 18, 18, 18);
  return canvas;
}

function makeLeafMaterial(time) {
  const picture = new THREE.CanvasTexture(paintLeafPicture());
  picture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshToonMaterial({
    map: picture,
    vertexColors: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    gradientMap: LIGHT_STEPS,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.time = time;
    // crowns sway a little in the wind
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float time;')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = vec3(position);
        float treeAt = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17;
        float sway = max(0.0, position.y - 0.6) * 0.03;
        transformed.x += sin(time * 1.1 + treeAt) * sway;
        transformed.z += cos(time * 1.4 + treeAt + position.x * 2.0) * sway;`,
      );
    shader.fragmentShader = keepNormalOnBackFaces(shader.fragmentShader);
    shader.fragmentShader = dissolveNearCamera(shader.fragmentShader);
  };
  return material;
}

// leaf cards and grass are lit the same on both sides
export function keepNormalOnBackFaces(fragmentShader) {
  return fragmentShader.replace(
    '#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\nnormal = normalize(vNormal);',
  );
}

// leaves right in front of the camera dissolve into dots, so a tree never blocks the view of the rider
function dissolveNearCamera(fragmentShader) {
  return fragmentShader.replace(
    '#include <alphatest_fragment>',
    `#include <alphatest_fragment>
    float nearness = 1.0 - smoothstep(3.5, 8.0, length(vViewPosition));
    float dots = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
    if (dots < nearness) discard;`,
  );
}

/* The mix of kinds for one place: { kind: share }. Palms come on top of it, by the map's own share of them
   (palette.palms); the belt along the edge of the map and the country beyond may have a mix of its own. */
function mixAt(land, tree) {
  const { trees, edgeTrees } = land.view;
  const { left, top, right, bottom } = land.edges;
  const isAtEdge =
    tree.x < left + EDGE || tree.y < top + EDGE || tree.x > right - EDGE || tree.y > bottom - EDGE;
  if (isAtEdge && edgeTrees) return edgeTrees;
  if (trees) return trees;
  return isOpaqueColor(land.spec.pal.leaf) ? MIXED_WOOD_IN_BLOSSOM : MIXED_WOOD;
}

function pickKind(land, tree, random) {
  const palms = land.spec.pal.palms || 0;
  if (random() < palms) return 'palm';
  const mix = mixAt(land, tree);
  const names = Object.keys(mix);
  let left = random() * names.reduce((sum, name) => sum + mix[name], 0);
  const picked = names.find(name => {
    left -= mix[name];
    return left <= 0;
  });
  const isInSnow =
    land.ground === 'snow' && land.heightAt(tree.x, tree.y) > land.waterLevel + SNOW_LINE;
  return picked === 'pine' && isInSnow ? 'snowPine' : picked;
}

// more trees on the hills past the edge of the map, thinner the farther out
function scatterOutside(land, random) {
  const trees = [];
  const tries = GraphicsQuality.amount(2600, LIGHT_FAR_TREE_SHARE) * (land.view.wooded ?? 1);
  for (let i = 0; i < tries; i++) {
    const x = land.left + random() * land.width;
    const y = land.top + random() * land.height;
    const outside = land.distanceOutside(x, y);
    if (outside < 25 || random() < outside / 1100) continue;
    if (land.pathDistance(x, y) < 90) continue;
    const { river, distance } = land.nearestRiver(x, y);
    if (river && distance < river.halfWidth + 70) continue;
    trees.push({ x, y, r: 26 + random() * 24 });
  }
  return trees;
}

// the map's belt of trees runs on over cliffs and down to the sea; those trees are left out
function hasSoil(land, tree) {
  if (land.seas.length && land.seaward(tree.x, tree.y) > -70) return false;
  const { cliff, distance } = land.nearestCliff(tree.x, tree.y);
  return !cliff || distance > cliff.halfWidth + 14;
}

export function plantTrees(land, mapTrees, time) {
  const random = rng(land.seed + 300);
  const material = makeLeafMaterial(time);
  const groups = new Map(); // 'column,row,kind' -> trees
  for (const tree of [...mapTrees, ...scatterOutside(land, random)]) {
    if (!hasSoil(land, tree)) continue;
    const kind = pickKind(land, tree, random);
    const key = `${Math.floor(tree.x / GROUP_SIZE)},${Math.floor(tree.y / GROUP_SIZE)},${kind}`;
    if (!groups.has(key)) groups.set(key, { kind, trees: [] });
    groups.get(key).trees.push(tree);
  }
  const shapes = {};
  const forest = new THREE.Group();
  for (const { kind, trees } of groups.values()) {
    if (!shapes[kind]) shapes[kind] = makeTreeKind(kind, land.spec.pal);
    forest.add(plantGroup(land, shapes[kind], material, trees, random));
  }
  return forest;
}

function plantGroup(land, shape, material, trees, random) {
  const mesh = new THREE.InstancedMesh(shape, material, trees.length);
  const place = new THREE.Object3D();
  const tint = new THREE.Color();
  trees.forEach((tree, i) => {
    const size = toMetres(tree.r) * (0.95 + random() * 0.25);
    place.position.set(toMetres(tree.x), land.heightAt(tree.x, tree.y) - 0.1, toMetres(tree.y));
    place.rotation.set(0, random() * TAU, 0);
    place.scale.set(size, size * (0.95 + random() * 0.3), size);
    place.updateMatrix();
    mesh.setMatrixAt(i, place.matrix);
    const brightness = 0.86 + random() * 0.2;
    mesh.setColorAt(i, tint.setRGB(brightness, brightness, brightness * 0.96));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
