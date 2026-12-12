/* The painted ground of a town: paved streets and squares, the yards round its houses, and beds of flowers. */
import { ell, rng } from '../engine/core.js';
import { strokePoly } from '../engine/world.js';
import { FLOWER_BED } from './pads.js';
import { mixColor } from './shapes.js';

// a tile of flagstones laid in rows, each a little different, with dark joints between them
function paintFlagstones(palette) {
  const size = 160; // map pixels: 16 metres
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const layer = canvas.getContext('2d');
  const random = rng(41);
  const joint = mixColor(palette.pathDark, '#3a2e22', 0.35);
  layer.fillStyle = joint;
  layer.fillRect(0, 0, size, size);
  const stones = [
    palette.path,
    mixColor(palette.path, '#fff6e0', 0.3),
    mixColor(palette.path, palette.pathDark, 0.35),
  ];
  const rowHeight = 8;
  for (let row = 0; row < size / rowHeight; row++) {
    let x = row % 2 ? -5 : 0;
    while (x < size) {
      const length = 8 + Math.floor(random() * 3) * 2;
      layer.fillStyle = stones[Math.floor(random() * stones.length)];
      layer.globalAlpha = 0.85 + random() * 0.15;
      layer.fillRect(x + 0.6, row * rowHeight + 0.6, length - 1.2, rowHeight - 1.2);
      x += length;
    }
  }
  layer.globalAlpha = 1;
  return canvas;
}

// the streets are paved, with a kerb of darker stone; the squares of the town and the yards around its houses too
export function paintStreets(land, layer) {
  const palette = land.spec.pal;
  const flagstones = layer.createPattern(paintFlagstones(palette), 'repeat');
  const width = land.streetHalfWidth * 2;
  const kerb = palette.wallDark || palette.pathDark;
  for (const points of land.paths) strokePoly(layer, points, width + 14, kerb, 0.85);
  layer.globalAlpha = 0.85;
  layer.fillStyle = kerb;
  for (const [x, y, radius] of land.squares) ell(layer, x, y, radius + 7, radius + 7);
  layer.globalAlpha = 1;
  layer.strokeStyle = flagstones;
  layer.fillStyle = flagstones;
  layer.lineWidth = width;
  layer.lineCap = 'round';
  layer.lineJoin = 'round';
  for (const points of land.paths) {
    layer.beginPath();
    layer.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) layer.lineTo(x, y);
    layer.stroke();
  }
  for (const [x, y, radius] of land.squares) ell(layer, x, y, radius, radius);
  for (const pad of land.pads) {
    if (pad.type !== 'building' && pad.type !== 'pool') continue;
    const margin = 26;
    layer.fillRect(
      pad.x - pad.halfW - margin,
      pad.y - pad.halfH - margin,
      (pad.halfW + margin) * 2,
      (pad.halfH + margin) * 2,
    );
  }
  paintFlowerBeds(land, layer);
  // dust and wear over the paving, so it does not look new
  for (const points of land.paths) strokePoly(layer, points, width * 0.45, palette.path, 0.18);
}

// beds of dark earth and green for the flowers, with a kerb round them
function paintFlowerBeds(land, layer) {
  const palette = land.spec.pal;
  for (const prop of land.spec.props || []) {
    if (prop.type !== 'flowers') continue;
    const radius = prop.r * FLOWER_BED;
    layer.fillStyle = palette.wallDark || palette.pathDark;
    ell(layer, prop.x, prop.y, radius + 9, radius + 9);
    layer.fillStyle = mixColor(palette.tree[2], '#5a5a30', 0.35);
    ell(layer, prop.x, prop.y, radius + 2, radius + 2);
  }
}
