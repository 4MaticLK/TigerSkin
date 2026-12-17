/* The grain of the ground: a tile of brush strokes laid over the ground's picture (groundPaint.js). */
import * as THREE from 'three';
import { TAU, rng } from '../engine/core.js';

let brushTile = null; // the same for every ground, so it is painted once

/* The ground picture has ten points to a metre, which looks soft up close. A small tile of brush strokes, repeated
   over it, gives the ground a grain under the horse's hooves. */
export function addBrushDetail(material, widthMetres, depthMetres) {
  if (!brushTile) brushTile = makeBrushTile();
  material.onBeforeCompile = shader => {
    shader.uniforms.brushTile = { value: brushTile };
    shader.uniforms.brushRepeat = { value: new THREE.Vector2(widthMetres / 5, depthMetres / 5) };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D brushTile;
        uniform vec2 brushRepeat;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float brushed = texture2D(brushTile, vMapUv * brushRepeat).r;
        float brushedWide = texture2D(brushTile, vMapUv * brushRepeat * 0.23).r;
        diffuseColor.rgb *= 0.52 + 0.5 * brushed + 0.46 * brushedWide;`,
      );
  };
}

function makeBrushTile() {
  const tile = new THREE.CanvasTexture(paintBrushTile());
  tile.wrapS = THREE.RepeatWrapping;
  tile.wrapT = THREE.RepeatWrapping;
  tile.anisotropy = 4;
  return tile;
}

function paintBrushTile() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const layer = canvas.getContext('2d');
  const random = rng(31);
  layer.fillStyle = '#808080';
  layer.fillRect(0, 0, size, size);
  layer.lineCap = 'round';
  for (let i = 0; i < 1500; i++) {
    const x = random() * size;
    const y = random() * size;
    const angle = random() * TAU;
    const length = 5 + random() * 22;
    layer.globalAlpha = 0.1 + random() * 0.18;
    layer.strokeStyle = random() < 0.5 ? '#d8d8d8' : '#2c2c2c';
    layer.lineWidth = 1.5 + random() * 5;
    // painted again past each edge, so the tile meets itself without a seam
    for (const shiftX of [-size, 0, size]) {
      for (const shiftY of [-size, 0, size]) {
        layer.beginPath();
        layer.moveTo(x + shiftX, y + shiftY);
        layer.lineTo(x + shiftX + Math.cos(angle) * length, y + shiftY + Math.sin(angle) * length);
        layer.stroke();
      }
    }
  }
  return canvas;
}
