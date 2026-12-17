/* The one WebGL renderer, shared by everything that is drawn in 3D: the maps, the duels, the scenes, the mini-games and
   the portraits. Each picture is drawn on the renderer's own canvas, then copied onto the game's canvas, so dialogue,
   menus and markers are painted over it as always. */
import * as THREE from 'three';
import { H, W, ctx } from '../engine/core.js';
import { NEXT_FRAME } from './longJobs.js';
import { GraphicsQuality } from './graphicsQuality.js';

const PARTS_PER_STEP = 6; // how many parts of a scene warmUpInSteps draws at a time

let renderer = null; // made when the first 3D picture is needed
let isUnsupported = false;

// the renderer, or null when the browser has no WebGL (then the game draws its flat, painted version)
export function getRenderer() {
  if (renderer || isUnsupported) return renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !GraphicsQuality.light, // edge smoothing is costly on a phone's graphics chip
      powerPreference: 'high-performance',
    });
    renderer.setSize(W, H, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
  } catch (error) {
    console.warn('No 3D in this browser; using the painted version instead.', error);
    isUnsupported = true;
  }
  return renderer;
}

// draw a scene over the whole game canvas
export function drawPicture(scene, camera) {
  renderer.setViewport(0, 0, W, H);
  renderer.setScissorTest(false);
  renderer.render(scene, camera);
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
}

/* Draw a small picture (a portrait) into a rectangle of the game canvas. It keeps the canvas's transform and clip, so
   it can be drawn into a rounded frame. Where the scene is empty, what was painted there before shows through. */
export function drawSmallPicture(scene, camera, x, y, width, height) {
  const drawnWidth = Math.min(W, Math.round(width * 2));
  const drawnHeight = Math.min(H, Math.round(height * 2));
  renderer.setViewport(0, 0, drawnWidth, drawnHeight);
  renderer.setScissor(0, 0, drawnWidth, drawnHeight);
  renderer.setScissorTest(true);
  renderer.setClearColor(0x000000, 0);
  renderer.render(scene, camera);
  renderer.setScissorTest(false);
  const top = H - drawnHeight; // WebGL counts up from the bottom of its canvas
  ctx.drawImage(renderer.domElement, 0, top, drawnWidth, drawnHeight, x, y, width, height);
}

/* ---------- getting a scene ready ----------
   The first picture of a new scene takes half a second or more: its materials have to be compiled, and its pictures and
   shapes sent to the graphics card. This does all that beforehand, a little in each step (see longJobs.js), so that the
   first real picture comes at once. It may only be run with workOn, not finish: some steps wait for the graphics card.
   The scene has to have the lights it will be shown with, because materials are compiled for a number of lights. */
export function* warmUpInSteps(scene, camera) {
  for (const picture of picturesIn(scene)) {
    renderer.initTexture(picture);
    yield;
  }
  // one material after the other: compiled all at once, they would hold up the graphics card for a quarter of a second
  for (const part of onePartPerMaterial(scene)) yield* compileInSteps(part, camera, scene);
  yield* compileInSteps(scene, camera, scene); // whatever is left
  const parts = [];
  scene.traverseVisible(part => {
    if (part.isMesh || part.isPoints) parts.push(part);
  });
  for (let i = 0; i < parts.length; i += PARTS_PER_STEP) {
    yield;
    drawOnly(parts.slice(i, i + PARTS_PER_STEP), parts, scene, camera);
  }
}

// compile the materials of a part of a scene, and wait until they are ready
function* compileInSteps(part, camera, scene) {
  let isReady = false;
  renderer.compileAsync(part, camera, scene).then(() => {
    isReady = true;
  });
  while (!isReady) yield NEXT_FRAME;
}

// for each material one part that wears it; parts that carry a light are left out, as it would be counted twice
function onePartPerMaterial(scene) {
  const wearers = new Map(); // material -> part
  scene.traverseVisible(part => {
    let hasLight = false;
    part.traverse(child => {
      if (child.isLight) hasLight = true;
    });
    if (hasLight) return;
    for (const material of materialsOf(part)) {
      if (!wearers.has(material)) wearers.set(material, part);
    }
  });
  return new Set(wearers.values());
}

function picturesIn(scene) {
  const pictures = new Set();
  scene.traverse(part => {
    for (const material of materialsOf(part)) {
      if (material.map) pictures.add(material.map);
    }
  });
  return pictures;
}

/* Draw a few parts of a scene and their shadows into one pixel, which sends their shapes to the graphics card. The
   others are kept out by their layer, not by `visible`, which would also put out the lights among their children. */
function drawOnly(chosen, parts, scene, camera) {
  const before = parts.map(part => ({
    layers: part.layers.mask,
    frustumCulled: part.frustumCulled,
  }));
  for (const part of parts) part.layers.mask = 0;
  for (const part of chosen) {
    part.layers.mask = camera.layers.mask;
    part.frustumCulled = false; // send it even if it is behind the camera
  }
  refreshShadows(scene);
  renderer.setViewport(0, 0, 1, 1);
  renderer.render(scene, camera);
  parts.forEach((part, i) => {
    part.layers.mask = before[i].layers;
    part.frustumCulled = before[i].frustumCulled;
  });
  refreshShadows(scene); // what was just drawn is not the whole shadow
}

// have every shadow drawn anew with the next picture, also for lights that do not do so by themselves (sky.js)
function refreshShadows(scene) {
  scene.traverse(part => {
    if (part.isLight && part.castShadow) part.shadow.needsUpdate = true;
  });
}

function materialsOf(part) {
  const materials = Array.isArray(part.material) ? part.material : [part.material];
  return materials.filter(Boolean);
}

// what the last picture cost the graphics card
export function lastDrawCost() {
  if (!renderer) return {};
  const { triangles, calls } = renderer.info.render;
  return { triangles, calls };
}

/* Give back the graphics memory of a scene that will not be shown again. Shapes and pictures that are shared between
   scenes are simply sent to the graphics card again when they are next used. */
export function forgetScene(scene) {
  scene.traverse(part => {
    if (part.geometry) part.geometry.dispose();
    if (part.isInstancedMesh) part.dispose();
    for (const material of materialsOf(part)) {
      if (material.map) material.map.dispose();
      material.dispose();
    }
    if (part.shadow && part.shadow.map) part.shadow.map.dispose();
  });
}
