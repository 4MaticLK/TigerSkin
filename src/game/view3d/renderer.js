/* The one WebGL renderer, shared by everything that is drawn in 3D: the maps, the duels, the scenes, the mini-games and
   the portraits. Each picture is drawn on the renderer's own canvas, then copied onto the game's canvas, so dialogue,
   menus and markers are painted over it as always. */
import * as THREE from 'three';
import { H, W, ctx } from '../engine/core.js';

let renderer = null; // made when the first 3D picture is needed
let isUnsupported = false;

// the renderer, or null when the browser has no WebGL (then the game draws its flat, painted version)
export function getRenderer() {
  if (renderer || isUnsupported) return renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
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
    const materials = Array.isArray(part.material) ? part.material : [part.material];
    for (const material of materials) {
      if (!material) continue;
      if (material.map) material.map.dispose();
      material.dispose();
    }
    if (part.shadow && part.shadow.map) part.shadow.map.dispose();
  });
}
