/* Painted patterns for the rooms, made on a canvas in code: carpets, tiles, stone, boards, stained glass, painted ceilings,
   lattices, and the glow of a flame. Each painter draws on a 2D canvas of the given size; `paintedTexture` turns the
   canvas into a texture and `surfaceMaterial` into the stepped, painted look of the rest of the scenery. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { LIGHT_STEPS, mixColor } from '../shapes.js';

/* ---------- canvas and texture ---------- */
// a canvas of width x height pixels with `paint(ctx, width, height)` drawn on it, as a texture that repeats
export function paintedTexture(width, height, paint, { repeat = [1, 1] } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.anisotropy = 8;
  return texture;
}

// lit in the same four steps as the painted figures
export function surfaceMaterial(texture, { isSeeThrough = false, sides = THREE.FrontSide } = {}) {
  return new THREE.MeshToonMaterial({
    map: texture,
    gradientMap: LIGHT_STEPS,
    transparent: isSeeThrough,
    alphaTest: isSeeThrough ? 0.4 : 0,
    side: sides,
  });
}

// a flat, textured piece of scenery: a floor, a carpet, a panel. Lies in x-y; turn it to lie down
export function surfacePlane(width, height, texture, options) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    surfaceMaterial(texture, options),
  );
  mesh.receiveShadow = true;
  return mesh;
}

/* ---------- brushwork ---------- */
// short soft strokes in a lighter and a darker shade, so no surface is one flat colour
export function brushStrokes(
  ctx,
  width,
  height,
  color,
  { count = 400, length = 22, strength = 0.07, seed = 1 } = {},
) {
  const random = rng(seed);
  const light = mixColor(color, '#fff4dc', 0.5);
  const dark = mixColor(color, '#1a0e08', 0.5);
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    ctx.strokeStyle = random() < 0.5 ? light : dark;
    ctx.globalAlpha = strength * (0.4 + random());
    ctx.lineWidth = 2 + random() * 5;
    const x = random() * width;
    const y = random() * height;
    const angle = (random() - 0.5) * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/* ---------- stone ---------- */
// blocks of stone in courses; `rows` courses, about `across` blocks to a course
export function paintStone({ color, mortar, rows = 8, across = 4, seed = 5 }) {
  return (ctx, width, height) => {
    const random = rng(seed);
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, width, height);
    const rowHeight = height / rows;
    for (let row = 0; row < rows; row++) {
      const shift = row % 2 ? 0.5 : 0;
      for (let block = -1; block < across + 1; block++) {
        const left = ((block + shift) / across) * width;
        const shade = mixColor(color, random() < 0.5 ? '#fff0d8' : '#100804', random() * 0.22);
        ctx.fillStyle = shade;
        ctx.fillRect(left + 2, row * rowHeight + 2, width / across - 4, rowHeight - 4);
      }
    }
    brushStrokes(ctx, width, height, color, { count: 500, length: 14, strength: 0.1, seed });
  };
}

/* ---------- floors ---------- */
// square slabs in two colours, set as a chequer, with thin joints
export function paintSlabs({ colorA, colorB, joint, slabs = 4, seed = 9 }) {
  return (ctx, width, height) => {
    const size = width / slabs;
    for (let row = 0; row < slabs; row++) {
      for (let column = 0; column < slabs; column++) {
        ctx.fillStyle = (row + column) % 2 ? colorA : colorB;
        ctx.fillRect(column * size, row * size, size, size);
      }
    }
    brushStrokes(ctx, width, height, colorA, { count: 300, length: 30, strength: 0.06, seed });
    ctx.strokeStyle = joint;
    ctx.lineWidth = 3;
    for (let i = 0; i <= slabs; i++) {
      ctx.beginPath();
      ctx.moveTo(i * size, 0);
      ctx.lineTo(i * size, height);
      ctx.moveTo(0, i * size);
      ctx.lineTo(width, i * size);
      ctx.stroke();
    }
  };
}

/* ---------- tiles ---------- */
// an eight-pointed star of two squares, the commonest tile of Persian and Arab walls
function starPath(ctx, x, y, radius) {
  ctx.beginPath();
  for (let point = 0; point < 16; point++) {
    const angle = (point / 16) * TAU - TAU / 32;
    const reach = point % 2 ? radius * 0.72 : radius;
    ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  ctx.closePath();
}

// stars and crosses: `ground` between the stars, `star` the stars, `line` the white joints, `dot` a spot in each star
export function paintStarTiles({ ground, star, line = '#f2ead8', dot, tiles = 2 }) {
  return (ctx, width, height) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, width, height);
    const size = width / tiles;
    for (let row = 0; row <= tiles; row++) {
      for (let column = 0; column <= tiles; column++) {
        starPath(ctx, column * size, row * size, size * 0.46);
        ctx.fillStyle = star;
        ctx.fill();
        ctx.strokeStyle = line;
        ctx.lineWidth = size * 0.04;
        ctx.stroke();
        if (!dot) continue;
        ctx.fillStyle = dot;
        ctx.beginPath();
        ctx.arc(column * size, row * size, size * 0.1, 0, TAU);
        ctx.fill();
      }
    }
    brushStrokes(ctx, width, height, ground, { count: 80, length: 18, strength: 0.05 });
  };
}

/* ---------- flowers for walls and silk ----------
   A net of pointed ovals with a flower on a stalk in each. `ground`, the `net`, the `flower`, its `heart`, the `leaf` */
export function paintFlowerNet({ ground, net, flower, heart, leaf }) {
  return (ctx, width, height) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, width, height);
    const ovals = [
      [0.5, 0.5],
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ];
    for (const [shareX, shareY] of ovals) {
      const x = shareX * width;
      const y = shareY * height;
      flowerOval(ctx, x, y, width, height, net);
      flowerOnStalk(ctx, x, y, width * 0.14, { flower, heart, leaf });
    }
    brushStrokes(ctx, width, height, ground, { count: 90, length: 16, strength: 0.05 });
  };
}

function flowerOval(ctx, x, y, width, height, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width * 0.022;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    const reach = (side * width) / 2;
    ctx.moveTo(x, y - height / 2);
    ctx.bezierCurveTo(x + reach * 0.2, y - height * 0.3, x + reach, y - height * 0.2, x + reach, y);
    ctx.bezierCurveTo(
      x + reach,
      y + height * 0.2,
      x + reach * 0.2,
      y + height * 0.3,
      x,
      y + height / 2,
    );
  }
  ctx.stroke();
}

function flowerOnStalk(ctx, x, y, size, { flower, heart, leaf }) {
  ctx.fillStyle = leaf;
  ctx.fillRect(x - size * 0.08, y, size * 0.16, size * 1.8);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * size * 0.5, y + size * 1.1, size * 0.6, size * 0.2, side * -0.7, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = flower;
  for (let petal = 0; petal < 6; petal++) {
    const angle = (petal / 6) * TAU;
    ctx.beginPath();
    ctx.arc(
      x + Math.cos(angle) * size * 0.5,
      y + Math.sin(angle) * size * 0.5,
      size * 0.36,
      0,
      TAU,
    );
    ctx.fill();
  }
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.32, 0, TAU);
  ctx.fill();
}

/* ---------- stained glass ----------
   Panes of coloured glass in a dark net of wood: the sash windows (orosi) of rich houses */
export function paintStainedGlass({ panes, lead, rows = 8 }) {
  return (ctx, width, height) => {
    const random = rng(21);
    const size = height / rows;
    ctx.fillStyle = lead;
    ctx.fillRect(0, 0, width, height);
    for (let row = 0; row <= rows; row++) {
      for (let column = 0; column * size <= width + size; column++) {
        const x = (column + (row % 2 ? 0.5 : 0)) * size;
        ctx.fillStyle = panes[Math.floor(random() * panes.length)];
        starPath(ctx, x, row * size, size * 0.46);
        ctx.fill();
      }
    }
  };
}

// boards with their grain, lying along the width of the picture
export function paintBoards({ wood, boards = 6, seed = 4 }) {
  return (ctx, width, height) => {
    const random = rng(seed);
    const size = height / boards;
    for (let board = 0; board < boards; board++) {
      ctx.fillStyle = mixColor(wood, random() < 0.5 ? '#000000' : '#ffe8c0', random() * 0.16);
      ctx.fillRect(0, board * size, width, size);
      ctx.fillStyle = mixColor(wood, '#000000', 0.55);
      ctx.fillRect(0, board * size, width, 4);
      ctx.fillRect(random() * width, board * size, 4, size);
    }
    brushStrokes(ctx, width, height, wood, { count: 260, length: 70, strength: 0.1, seed });
  };
}

/* ---------- carpets ----------
   A carpet: a field with a pattern of small flowers, a medallion in the middle, corner pieces and a border of several
   bands. colors: { field, border, medallion, accent, pale } */
export function paintCarpet(colors, seed = 1) {
  const { field, border, medallion, accent, pale } = colors;
  return (ctx, width, height) => {
    const random = rng(seed);
    const edge = Math.min(width, height) * 0.12;
    ctx.fillStyle = border;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = pale;
    ctx.fillRect(edge * 0.3, edge * 0.3, width - edge * 0.6, height - edge * 0.6);
    ctx.fillStyle = border;
    ctx.fillRect(edge * 0.38, edge * 0.38, width - edge * 0.76, height - edge * 0.76);
    borderFlowers(ctx, width, height, edge, accent, pale);
    ctx.fillStyle = field;
    ctx.fillRect(edge, edge, width - edge * 2, height - edge * 2);
    fieldFlowers(ctx, width, height, edge, accent, pale, random);
    const middleX = width / 2;
    const middleY = height / 2;
    lozenge(ctx, middleX, middleY, width * 0.22, height * 0.3, pale);
    lozenge(ctx, middleX, middleY, width * 0.19, height * 0.26, medallion);
    lozenge(ctx, middleX, middleY, width * 0.08, height * 0.11, accent);
    for (const [cornerX, cornerY] of [
      [edge, edge],
      [width - edge, edge],
      [edge, height - edge],
      [width - edge, height - edge],
    ]) {
      lozenge(ctx, cornerX, cornerY, width * 0.1, height * 0.12, medallion);
    }
    brushStrokes(ctx, width, height, field, { count: 300, length: 10, strength: 0.08, seed });
  };
}

function lozenge(ctx, x, y, halfWidth, halfHeight, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - halfHeight);
  ctx.quadraticCurveTo(x + halfWidth * 0.35, y - halfHeight * 0.35, x + halfWidth, y);
  ctx.quadraticCurveTo(x + halfWidth * 0.35, y + halfHeight * 0.35, x, y + halfHeight);
  ctx.quadraticCurveTo(x - halfWidth * 0.35, y + halfHeight * 0.35, x - halfWidth, y);
  ctx.quadraticCurveTo(x - halfWidth * 0.35, y - halfHeight * 0.35, x, y - halfHeight);
  ctx.fill();
}

function borderFlowers(ctx, width, height, edge, accent, pale) {
  const step = edge * 0.9;
  const dot = (x, y) => {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(x, y, edge * 0.18, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pale;
    ctx.beginPath();
    ctx.arc(x, y, edge * 0.07, 0, TAU);
    ctx.fill();
  };
  for (let x = edge; x < width - edge / 2; x += step) {
    dot(x, edge * 0.66);
    dot(x, height - edge * 0.66);
  }
  for (let y = edge; y < height - edge / 2; y += step) {
    dot(edge * 0.66, y);
    dot(width - edge * 0.66, y);
  }
}

function fieldFlowers(ctx, width, height, edge, accent, pale, random) {
  const step = edge * 1.1;
  for (let y = edge + step / 2; y < height - edge; y += step) {
    for (let x = edge + step / 2; x < width - edge; x += step) {
      const isOdd = Math.round((x + y) / step) % 2;
      ctx.fillStyle = isOdd ? accent : pale;
      ctx.globalAlpha = 0.55 + random() * 0.3;
      ctx.beginPath();
      for (let petal = 0; petal < 4; petal++) {
        const angle = (petal / 4) * TAU;
        ctx.ellipse(x + Math.cos(angle) * 4, y + Math.sin(angle) * 4, 4, 2.2, angle, 0, TAU);
      }
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/* ---------- ceilings ---------- */
// square coffers with a gilt rosette in each: `frame` the beams between them, `panel` the sunk squares
export function paintCoffers({ frame, panel, gilt, coffers = 3 }) {
  return (ctx, width, height) => {
    ctx.fillStyle = frame;
    ctx.fillRect(0, 0, width, height);
    const size = width / coffers;
    for (let row = 0; row < coffers; row++) {
      for (let column = 0; column < coffers; column++) {
        const x = column * size;
        const y = row * size;
        ctx.fillStyle = mixColor(panel, '#000000', 0.25);
        ctx.fillRect(x + size * 0.1, y + size * 0.1, size * 0.8, size * 0.8);
        ctx.fillStyle = panel;
        ctx.fillRect(x + size * 0.16, y + size * 0.16, size * 0.68, size * 0.68);
        starPath(ctx, x + size / 2, y + size / 2, size * 0.22);
        ctx.fillStyle = gilt;
        ctx.fill();
      }
    }
    brushStrokes(ctx, width, height, frame, { count: 120, length: 20, strength: 0.06 });
  };
}

/* ---------- lattice ----------
   A pierced screen of wood or stone (jali, mashrabiya): the holes are cut out, so whatever is behind it shows through.
   kind: 'star' (Persian and Arab) or 'diamond' (Indian) */
export function paintLattice({ color, kind = 'star', holes = 6 }) {
  return (ctx, width, height) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'destination-out';
    const size = width / holes;
    for (let row = 0; row < Math.ceil(height / size) + 1; row++) {
      for (let column = 0; column <= holes; column++) {
        const x = column * size + (kind === 'diamond' && row % 2 ? size / 2 : 0);
        const y = row * size;
        if (kind === 'star') {
          starPath(ctx, x + size / 2, y + size / 2, size * 0.36);
        } else {
          ctx.beginPath();
          ctx.moveTo(x, y - size * 0.4);
          ctx.lineTo(x + size * 0.4, y);
          ctx.lineTo(x, y + size * 0.4);
          ctx.lineTo(x - size * 0.4, y);
          ctx.closePath();
        }
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  };
}

/* ---------- light ---------- */
// a soft round glow, white in the middle and clear at the rim: for sprites around flames and lamps
export function paintGlow(ctx, width, height) {
  const gradient = ctx.createRadialGradient(
    width / 2,
    height / 2,
    0,
    width / 2,
    height / 2,
    width / 2,
  );
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

// strong at the top and fading to nothing at the bottom and the sides: for shafts of light
export function paintShaft(ctx, width, height) {
  const down = ctx.createLinearGradient(0, 0, 0, height);
  down.addColorStop(0, 'rgba(255,255,255,0.9)');
  down.addColorStop(0.7, 'rgba(255,255,255,0.35)');
  down.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = down;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'destination-in';
  const across = ctx.createLinearGradient(0, 0, width, 0);
  across.addColorStop(0, 'rgba(255,255,255,0)');
  across.addColorStop(0.3, 'rgba(255,255,255,1)');
  across.addColorStop(0.7, 'rgba(255,255,255,1)');
  across.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = 'source-over';
}

let glowTexture = null;
// made once and shared by every glow
export function getGlowTexture() {
  if (!glowTexture) glowTexture = paintedTexture(64, 64, paintGlow);
  return glowTexture;
}
