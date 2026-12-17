import {
  H,
  INK,
  Music,
  TAU,
  W,
  clamp,
  ctx,
  down,
  ell,
  font,
  lerp,
  pressed,
  rng,
  sfx,
  Footsteps,
  star,
  text,
} from './core.js';
import { Field } from './field.js';
import { Kit } from './kit.js';
import { LOOK, shade } from './fighter.js';
import { drawFire, drawLeaves, finishFrame, makeLeaves, updateLeaves } from './paint.js';
import { CHAPTER, REGIONS, Story } from './script.js';
import { tr } from './lang.js';
import { isAtFallenTree } from './fallenTrees.js';
import { drawKeyLines, drawMountPrompt, drawPrompt, drawStrength } from './worldHud.js';
import { toPixels } from '../view3d/measure.js';
import { Steed } from '../view3d/steed.js';
import { View3D } from '../view3d/view3d.js';
import { Difficulty } from './difficulty.js';
/* The world between scenes: painted top-down maps built from a region spec, riding, collisions, NPCs, deer, camera,
   and the guiding star that points to the current objective. A region with an entry in
   REGION_VIEWS is ridden and drawn in 3D instead (src/game/view3d); its people, collisions and scenes still live here. */

export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
export function polyDist(px, py, pts) {
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) {
    d = Math.min(d, segDist(px, py, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
  }
  return d;
}
export function strokePoly(layer, pts, w, color, alpha = 1) {
  layer.globalAlpha = alpha;
  layer.strokeStyle = color;
  layer.lineWidth = w;
  layer.lineCap = 'round';
  layer.lineJoin = 'round';
  layer.beginPath();
  layer.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) layer.lineTo(pts[i][0], pts[i][1]);
  layer.stroke();
  layer.globalAlpha = 1;
}
// points spaced evenly along a polyline
export function alongPoly(pts, step) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay);
    for (let d = 0; d < len; d += step) {
      out.push([
        ax + ((bx - ax) * d) / len,
        ay + ((by - ay) * d) / len,
        Math.atan2(by - ay, bx - ax),
      ]);
    }
  }
  return out;
}

/* ---------- map painting ---------- */
export function paintPalm(layer, canopy, x, y, r, palette, random) {
  layer.fillStyle = 'rgba(20,14,8,0.25)';
  ell(layer, x + r * 0.45, y + r * 0.4, r * 0.9, r * 0.7);
  layer.fillStyle = palette.trunk;
  ell(layer, x, y, 5, 5);
  const [dk, md, lt] = palette.tree;
  const n = 7 + Math.floor(random() * 3);
  const a0 = random() * TAU;
  canopy.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const angle = a0 + (i * TAU) / n + (random() - 0.5) * 0.3;
    const L = r * (0.9 + random() * 0.35);
    const ex = x + Math.cos(angle) * L;
    const ey = y + Math.sin(angle) * L;
    const mx = x + Math.cos(angle + 0.18) * L * 0.55;
    const my = y + Math.sin(angle + 0.18) * L * 0.55;
    canopy.strokeStyle = 'rgba(20,14,8,0.3)';
    canopy.lineWidth = 9;
    canopy.beginPath();
    canopy.moveTo(x + 2, y + 3);
    canopy.quadraticCurveTo(mx + 2, my + 3, ex + 2, ey + 3);
    canopy.stroke();
    canopy.strokeStyle = i % 2 ? dk : md;
    canopy.lineWidth = 8;
    canopy.beginPath();
    canopy.moveTo(x, y);
    canopy.quadraticCurveTo(mx, my, ex, ey);
    canopy.stroke();
    canopy.strokeStyle = lt;
    canopy.lineWidth = 1.5;
    canopy.globalAlpha = 0.6;
    canopy.beginPath();
    canopy.moveTo(x, y);
    canopy.quadraticCurveTo(mx, my, ex, ey);
    canopy.stroke();
    canopy.globalAlpha = 1;
  }
  canopy.fillStyle = palette.trunk;
  ell(canopy, x, y, 5, 5);
}
export function paintTree(layer, canopy, x, y, r, palette, random) {
  if (palette.palms && random() < palette.palms) {
    return paintPalm(layer, canopy, x, y, r, palette, random);
  }
  layer.fillStyle = 'rgba(20,14,8,0.28)';
  ell(layer, x + r * 0.35, y + r * 0.35, r * 1.05, r * 0.9);
  layer.fillStyle = palette.trunk;
  ell(layer, x, y, 6, 6);
  const [dk, md, lt] = palette.tree;
  canopy.fillStyle = 'rgba(20,14,8,0.35)';
  ell(canopy, x + 2, y + 3, r + 2, r + 1);
  canopy.fillStyle = dk;
  ell(canopy, x, y, r, r * 0.95);
  canopy.fillStyle = md;
  for (let i = 0; i < 5; i++) {
    const angle = random() * TAU;
    const d = random() * r * 0.35;
    ell(
      canopy,
      x + Math.cos(angle) * d - r * 0.1,
      y + Math.sin(angle) * d - r * 0.12,
      r * 0.55,
      r * 0.5,
    );
  }
  canopy.fillStyle = lt;
  canopy.globalAlpha = 0.75;
  for (let i = 0; i < 3; i++) {
    ell(
      canopy,
      x - r * 0.3 + (random() - 0.5) * r * 0.3,
      y - r * 0.32 + (random() - 0.5) * r * 0.3,
      r * 0.28,
      r * 0.24,
    );
  }
  canopy.globalAlpha = 1;
  canopy.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const angle = random() * TAU;
    const d = random() * r * 0.9;
    canopy.globalAlpha = 0.25;
    canopy.strokeStyle = random() < 0.5 ? lt : dk;
    canopy.lineWidth = 2 + random() * 3;
    const px = x + Math.cos(angle) * d;
    const py = y + Math.sin(angle) * d;
    canopy.beginPath();
    canopy.moveTo(px, py);
    canopy.lineTo(px + 6, py + 2);
    canopy.stroke();
  }
  canopy.globalAlpha = 1;
}
export function paintRock(layer, x, y, r, palette) {
  layer.fillStyle = 'rgba(20,14,8,0.3)';
  ell(layer, x + r * 0.3, y + r * 0.35, r, r * 0.8);
  layer.fillStyle = palette.rockDark;
  ell(layer, x, y, r, r * 0.82);
  layer.fillStyle = palette.rock;
  ell(layer, x - r * 0.15, y - r * 0.18, r * 0.78, r * 0.6);
  layer.fillStyle = 'rgba(255,245,225,0.25)';
  ell(layer, x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.2);
}
export function paintTent(layer, x, y, color) {
  layer.fillStyle = 'rgba(20,14,8,0.3)';
  ell(layer, x + 12, y + 14, 50, 44);
  for (let i = 0; i < 12; i++) {
    const a0 = (i * TAU) / 12;
    const a1 = ((i + 1) * TAU) / 12;
    layer.fillStyle = i % 2 ? '#efe4cc' : color;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + Math.cos(a0) * 46, y + Math.sin(a0) * 46);
    layer.lineTo(x + Math.cos(a1) * 46, y + Math.sin(a1) * 46);
    layer.closePath();
    layer.fill();
  }
  layer.strokeStyle = INK;
  layer.lineWidth = 2.5;
  layer.beginPath();
  for (let i = 0; i <= 12; i++) {
    const angle = (i * TAU) / 12;
    layer.lineTo(x + Math.cos(angle) * 46, y + Math.sin(angle) * 46);
  }
  layer.stroke();
  layer.fillStyle = '#d9a441';
  ell(layer, x, y, 6, 6);
}

export function paintDomeRoof(layer, x, y, r, color, gold) {
  layer.fillStyle = 'rgba(20,14,8,0.3)';
  ell(layer, x + r * 0.3, y + r * 0.3, r, r);
  const gradient = layer.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  gradient.addColorStop(0, '#fff4dc');
  gradient.addColorStop(0.35, color);
  gradient.addColorStop(1, 'rgba(40,24,16,1)');
  layer.fillStyle = gradient;
  layer.beginPath();
  layer.arc(x, y, r, 0, TAU);
  layer.fill();
  layer.strokeStyle = INK;
  layer.lineWidth = 2;
  layer.stroke();
  layer.fillStyle = gold || '#d9a441';
  ell(layer, x, y, Math.max(3, r * 0.12), Math.max(3, r * 0.12));
}
export function paintBuilding(layer, x, y, w, h, palette) {
  layer.fillStyle = 'rgba(20,14,8,0.35)';
  layer.fillRect(x + 14, y + 16, w, h);
  layer.fillStyle = palette.wall || '#e8d6b4';
  layer.fillRect(x, y, w, h);
  layer.strokeStyle = INK;
  layer.lineWidth = 3;
  layer.strokeRect(x, y, w, h);
  layer.fillStyle = palette.wallDark || '#c9a878';
  layer.fillRect(x + 12, y + 12, w - 24, h - 24);
  layer.strokeStyle = palette.trimCol || '#d9a441';
  layer.lineWidth = 3;
  layer.strokeRect(x + 12, y + 12, w - 24, h - 24);
  layer.fillStyle = 'rgba(255,240,210,0.15)';
  layer.fillRect(x + 12, y + 12, w - 24, (h - 24) * 0.4);
}
export function paintPool(layer, x, y, w, h, palette) {
  layer.fillStyle = palette.wall || '#e8d6b4';
  layer.fillRect(x - 10, y - 10, w + 20, h + 20);
  layer.strokeStyle = INK;
  layer.lineWidth = 2;
  layer.strokeRect(x - 10, y - 10, w + 20, h + 20);
  const gradient = layer.createLinearGradient(x, y, x + w, y + h);
  gradient.addColorStop(0, palette.waterLight);
  gradient.addColorStop(0.5, palette.water);
  gradient.addColorStop(1, palette.waterLight);
  layer.fillStyle = gradient;
  layer.fillRect(x, y, w, h);
  layer.globalAlpha = 0.35;
  layer.strokeStyle = '#ffffff';
  layer.lineWidth = 1.5;
  for (let i = 0; i < (w * h) / 1800; i++) {
    const px = x + 8 + Math.random() * (w - 30);
    const py = y + 6 + Math.random() * (h - 12);
    layer.beginPath();
    layer.moveTo(px, py);
    layer.lineTo(px + 12, py);
    layer.stroke();
  }
  layer.globalAlpha = 1;
}
export function paintBanner(layer, x, y, color) {
  layer.fillStyle = 'rgba(20,14,8,0.3)';
  ell(layer, x + 6, y + 6, 6, 4);
  layer.fillStyle = '#3a2a1c';
  ell(layer, x, y, 4, 4);
  layer.fillStyle = color;
  layer.strokeStyle = INK;
  layer.lineWidth = 1.5;
  layer.beginPath();
  layer.moveTo(x, y);
  layer.lineTo(x + 26, y - 8);
  layer.lineTo(x + 20, y + 2);
  layer.lineTo(x + 28, y + 10);
  layer.closePath();
  layer.fill();
  layer.stroke();
}
export function paintBoat(layer, x, y, a, color) {
  layer.save();
  layer.translate(x, y);
  layer.rotate(a || 0);
  layer.fillStyle = 'rgba(20,14,8,0.25)';
  ell(layer, 4, 5, 34, 12);
  layer.fillStyle = color || '#6a4428';
  layer.strokeStyle = INK;
  layer.lineWidth = 2;
  layer.beginPath();
  layer.moveTo(-32, 0);
  layer.quadraticCurveTo(-20, -13, 30, -6);
  layer.lineTo(36, 0);
  layer.lineTo(30, 6);
  layer.quadraticCurveTo(-20, 13, -32, 0);
  layer.closePath();
  layer.fill();
  layer.stroke();
  layer.strokeStyle = '#3a2414';
  layer.lineWidth = 2;
  for (let i = -18; i < 26; i += 11) {
    layer.beginPath();
    layer.moveTo(i, -8);
    layer.lineTo(i, 8);
    layer.stroke();
  }
  layer.restore();
}

/* Lay out a region from its description, and paint its top-down map. isPainted false is for a region shown in 3D, where
   the painting is never seen: it then goes onto canvases of a single pixel, which cost no memory (a full pair takes
   over 30 MB). The painting is still gone through, because it takes numbers from the same `random` as the places of
   the rocks and trees, which must not move. */
export function buildRegion(spec, isPainted = true) {
  const { w, h, pal: palette } = spec;
  const random = rng(spec.seed);
  const makeCanvas = () => {
    const canvas = document.createElement('canvas');
    canvas.width = isPainted ? w : 1;
    canvas.height = isPainted ? h : 1;
    return canvas;
  };
  const ground = makeCanvas();
  const canopy = makeCanvas();
  // a canvas in ordinary memory skips what falls outside it, so painting on a single pixel costs next to nothing
  const memory = { willReadFrequently: !isPainted };
  const layer = ground.getContext('2d', memory);
  const canopyLayer = canopy.getContext('2d', memory);
  const obstacles = [];
  const rects = [];
  const lights = [];
  layer.fillStyle = palette.grass[0];
  layer.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const x = random() * w;
    const y = random() * h;
    const r = 100 + random() * 260;
    const glow = layer.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, palette.grass[1 + Math.floor(random() * 2)]);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    layer.globalAlpha = 0.35;
    layer.fillStyle = glow;
    layer.fillRect(x - r, y - r, r * 2, r * 2);
  }
  layer.globalAlpha = 1;
  layer.lineCap = 'round';
  const nStrokes = Math.floor((w * h) / 420);
  for (let i = 0; i < nStrokes; i++) {
    const x = random() * w;
    const y = random() * h;
    const a = (random() - 0.5) * 1.2;
    const len = 6 + random() * 14;
    layer.globalAlpha = 0.08 + random() * 0.14;
    layer.strokeStyle = random() < 0.5 ? palette.light : palette.dark;
    layer.lineWidth = 2 + random() * 3;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    layer.stroke();
  }
  layer.globalAlpha = 1;
  if (palette.flowers) {
    for (let i = 0; i < (w * h) / 6000; i++) {
      layer.fillStyle = palette.flowers[Math.floor(random() * palette.flowers.length)];
      layer.globalAlpha = 0.7;
      ell(layer, random() * w, random() * h, 2, 2);
    }
  }
  layer.globalAlpha = 1;
  // sand: beaches and dry riverbeds, laid under paths and water
  for (const sd of spec.sand || []) {
    strokePoly(layer, sd.pts, sd.w + 40, palette.sandDark || '#b89a6a', 0.5);
    strokePoly(layer, sd.pts, sd.w, palette.sand || '#e0c896');
    for (const [x, y] of alongPoly(sd.pts, 6)) {
      layer.globalAlpha = 0.18;
      layer.fillStyle = random() < 0.5 ? '#fff4dc' : palette.sandDark || '#b89a6a';
      ell(
        layer,
        x + (random() - 0.5) * sd.w,
        y + (random() - 0.5) * sd.w * 0.6,
        2 + random() * 3,
        1.5,
      );
    }
    layer.globalAlpha = 1;
  }
  // paths
  for (const pts of spec.paths || []) {
    strokePoly(layer, pts, 54, palette.pathDark, 0.6);
    strokePoly(layer, pts, 42, palette.path);
    for (const [x, y] of alongPoly(pts, 7)) {
      layer.globalAlpha = 0.15 + random() * 0.15;
      layer.strokeStyle = random() < 0.5 ? palette.light : palette.pathDark;
      layer.lineWidth = 2 + random() * 3;
      const ox = (random() - 0.5) * 36;
      const oy = (random() - 0.5) * 36;
      layer.beginPath();
      layer.moveTo(x + ox, y + oy);
      layer.lineTo(x + ox + 8, y + oy + 1);
      layer.stroke();
    }
    layer.globalAlpha = 1;
  }
  // water
  for (const water of spec.water || []) {
    strokePoly(layer, water.pts, water.w + 22, palette.bank);
    strokePoly(layer, water.pts, water.w, palette.water);
    strokePoly(layer, water.pts, water.w * 0.45, palette.waterLight, 0.35);
    for (const ford of water.fords || []) {
      layer.fillStyle = palette.shallow;
      layer.globalAlpha = 0.85;
      ell(layer, ford[0], ford[1], ford[2], ford[2] * 0.75);
      layer.globalAlpha = 1;
      for (let i = 0; i < 12; i++) {
        const angle = random() * TAU;
        const d = random() * ford[2] * 0.8;
        paintRock(
          layer,
          ford[0] + Math.cos(angle) * d,
          ford[1] + Math.sin(angle) * d * 0.7,
          4 + random() * 5,
          palette,
        );
      }
    }
    for (const [x, y, a] of alongPoly(water.pts, 14)) {
      layer.globalAlpha = 0.35;
      layer.strokeStyle = palette.waterLight;
      layer.lineWidth = 2;
      const o = (random() - 0.5) * water.w * 0.7;
      const nx = -Math.sin(a) * o;
      const ny = Math.cos(a) * o;
      layer.beginPath();
      layer.moveTo(x + nx, y + ny);
      layer.lineTo(x + nx + Math.cos(a) * 12, y + ny + Math.sin(a) * 12);
      layer.stroke();
    }
    layer.globalAlpha = 1;
  }
  // cliffs
  for (const cliff of spec.cliffs || []) {
    if (cliff.wall) {
      strokePoly(layer, cliff.pts, cliff.w + 14, 'rgba(20,14,8,0.35)');
      strokePoly(layer, cliff.pts, cliff.w + 4, INK);
      strokePoly(layer, cliff.pts, cliff.w, palette.wall || '#e8d6b4');
      strokePoly(layer, cliff.pts, cliff.w * 0.35, palette.wallDark || '#c9a878');
      for (const [x, y] of alongPoly(cliff.pts, 26)) {
        layer.fillStyle = palette.trimCol || '#d9a441';
        ell(layer, x, y, 3, 3);
      }
      continue;
    }
    strokePoly(layer, cliff.pts, cliff.w + 30, 'rgba(20,14,8,0.35)');
    strokePoly(layer, cliff.pts, cliff.w + 8, palette.rockDark);
    strokePoly(layer, cliff.pts, cliff.w - 10, palette.rock);
    for (const [x, y, a] of alongPoly(cliff.pts, 16)) {
      const o = (random() - 0.5) * cliff.w * 0.8;
      paintRock(layer, x - Math.sin(a) * o, y + Math.cos(a) * o, 10 + random() * 18, palette);
    }
  }
  // props drawn into the ground layer
  const fires = [];
  for (const prop of spec.props || []) {
    if (prop.type === 'tent') {
      paintTent(layer, prop.x, prop.y, prop.col || '#8e2b22');
      obstacles.push({ x: prop.x, y: prop.y, r: 44 });
    } else if (prop.type === 'fire') {
      for (let i = 0; i < 9; i++) {
        const angle = (i * TAU) / 9;
        paintRock(layer, prop.x + Math.cos(angle) * 18, prop.y + Math.sin(angle) * 18, 5, palette);
      }
      layer.fillStyle = '#2a1a10';
      ell(layer, prop.x, prop.y, 13, 11);
      fires.push(prop);
      lights.push({ x: prop.x, y: prop.y, r: 240 });
      obstacles.push({ x: prop.x, y: prop.y, r: 20 });
    } else if (prop.type === 'rock') {
      paintRock(layer, prop.x, prop.y, prop.r, palette);
      obstacles.push({ x: prop.x, y: prop.y, r: prop.r * 0.85 });
    } else if (prop.type === 'rocks') {
      for (let i = 0; i < prop.n; i++) {
        const angle = random() * TAU;
        const d = random() * prop.r;
        const rr = 10 + random() * 16;
        const x = prop.x + Math.cos(angle) * d;
        const y = prop.y + Math.sin(angle) * d;
        paintRock(layer, x, y, rr, palette);
        obstacles.push({ x, y, r: rr * 0.8 });
      }
    } else if (prop.type === 'bedroll') {
      layer.fillStyle = prop.col || '#8a6a44';
      layer.save();
      layer.translate(prop.x, prop.y);
      layer.rotate(prop.a || 0);
      layer.fillRect(-18, -8, 36, 16);
      layer.strokeStyle = INK;
      layer.lineWidth = 1.5;
      layer.strokeRect(-18, -8, 36, 16);
      layer.restore();
    } else if (prop.type === 'cave') {
      layer.fillStyle = '#050303';
      ell(layer, prop.x, prop.y, 58, 34);
      const glow = layer.createRadialGradient(prop.x, prop.y, 4, prop.x, prop.y, 70);
      glow.addColorStop(0, 'rgba(255,140,60,0.4)');
      glow.addColorStop(1, 'rgba(255,140,60,0)');
      layer.fillStyle = glow;
      layer.fillRect(prop.x - 70, prop.y - 70, 140, 140);
      obstacles.push({ x: prop.x, y: prop.y - 10, r: 40 });
    } else if (prop.type === 'vista') {
      layer.fillStyle = 'rgba(20,14,8,0.3)';
      ell(layer, prop.x + 10, prop.y + 12, 90, 50);
      layer.fillStyle = palette.rock;
      ell(layer, prop.x, prop.y, 86, 46);
      layer.fillStyle = 'rgba(255,245,225,0.18)';
      ell(layer, prop.x - 20, prop.y - 14, 50, 20);
      for (let i = 0; i < 4; i++) {
        paintRock(layer, prop.x + 40, prop.y - 10 - i * 7, 9 - i * 1.6, palette);
      }
    } else if (prop.type === 'building') {
      paintBuilding(
        layer,
        prop.x,
        prop.y,
        prop.w,
        prop.h,
        prop.wall
          ? {
              ...palette,
              wall: prop.wall,
              wallDark: prop.wallDark || palette.wallDark,
              trimCol: prop.trim || palette.trimCol,
            }
          : palette,
      );
      rects.push({ x: prop.x, y: prop.y, w: prop.w, h: prop.h });
      (prop.domes || []).forEach(d =>
        paintDomeRoof(layer, d[0], d[1], d[2], palette.dome || '#e9dcc0'),
      );
    } else if (prop.type === 'pavilion') {
      layer.fillStyle = 'rgba(20,14,8,0.3)';
      ell(layer, prop.x + 14, prop.y + 14, 62, 62);
      layer.fillStyle = palette.wall || '#e8d6b4';
      layer.strokeStyle = INK;
      layer.lineWidth = 2.5;
      layer.beginPath();
      for (let i = 0; i <= 8; i++) {
        const angle = (i * TAU) / 8 + TAU / 16;
        layer.lineTo(prop.x + Math.cos(angle) * 58, prop.y + Math.sin(angle) * 58);
      }
      layer.fill();
      layer.stroke();
      for (let i = 0; i < 8; i++) {
        const angle = (i * TAU) / 8 + TAU / 16;
        layer.fillStyle = palette.trimCol || '#d9a441';
        ell(layer, prop.x + Math.cos(angle) * 52, prop.y + Math.sin(angle) * 52, 5, 5);
      }
      paintDomeRoof(layer, prop.x, prop.y, 40, prop.col || '#c86a6a');
      obstacles.push({ x: prop.x, y: prop.y, r: 54 });
    } else if (prop.type === 'pool') {
      paintPool(layer, prop.x, prop.y, prop.w, prop.h, palette);
      rects.push({ x: prop.x - 6, y: prop.y - 6, w: prop.w + 12, h: prop.h + 12 });
    } else if (prop.type === 'fountain') {
      layer.fillStyle = 'rgba(20,14,8,0.3)';
      ell(layer, prop.x + 8, prop.y + 8, 40, 40);
      layer.fillStyle = palette.wall || '#e8d6b4';
      layer.strokeStyle = INK;
      layer.lineWidth = 2;
      layer.beginPath();
      layer.arc(prop.x, prop.y, 38, 0, TAU);
      layer.fill();
      layer.stroke();
      layer.fillStyle = palette.water;
      layer.beginPath();
      layer.arc(prop.x, prop.y, 30, 0, TAU);
      layer.fill();
      layer.fillStyle = palette.waterLight;
      ell(layer, prop.x, prop.y, 10, 10);
      layer.fillStyle = '#ffffff';
      layer.globalAlpha = 0.6;
      ell(layer, prop.x, prop.y, 4, 4);
      layer.globalAlpha = 1;
      obstacles.push({ x: prop.x, y: prop.y, r: 36 });
    } else if (prop.type === 'banner') {
      paintBanner(layer, prop.x, prop.y, prop.col || '#8e2b22');
    } else if (prop.type === 'boat') {
      paintBoat(layer, prop.x, prop.y, prop.a, prop.col);
    } else if (prop.type === 'bigtent') {
      layer.fillStyle = 'rgba(20,14,8,0.3)';
      ell(layer, prop.x + 16, prop.y + 18, 80, 72);
      for (let i = 0; i < 16; i++) {
        const a0 = (i * TAU) / 16;
        const a1 = ((i + 1) * TAU) / 16;
        layer.fillStyle = i % 2 ? '#efe4cc' : prop.col || '#2f6a4a';
        layer.beginPath();
        layer.moveTo(prop.x, prop.y);
        layer.lineTo(prop.x + Math.cos(a0) * 74, prop.y + Math.sin(a0) * 74);
        layer.lineTo(prop.x + Math.cos(a1) * 74, prop.y + Math.sin(a1) * 74);
        layer.closePath();
        layer.fill();
      }
      layer.strokeStyle = INK;
      layer.lineWidth = 3;
      layer.beginPath();
      layer.arc(prop.x, prop.y, 74, 0, TAU);
      layer.stroke();
      layer.fillStyle = '#d9a441';
      ell(layer, prop.x, prop.y, 9, 9);
      obstacles.push({ x: prop.x, y: prop.y, r: 70 });
    } else if (prop.type === 'lantern') {
      layer.fillStyle = 'rgba(20,14,8,0.3)';
      ell(layer, prop.x + 4, prop.y + 4, 6, 4);
      layer.fillStyle = '#3a2a1c';
      ell(layer, prop.x, prop.y, 4, 4);
      lights.push({ x: prop.x, y: prop.y, r: prop.r || 150 });
      obstacles.push({ x: prop.x, y: prop.y, r: 6 });
    } else if (prop.type === 'reeds') {
      // a bed of reeds seen from above: tufts of pale stalks, some with brown heads; they do not block the way
      layer.lineCap = 'round';
      for (let i = 0; i < (prop.n || 140); i++) {
        const angle = random() * TAU;
        const d = Math.sqrt(random()) * prop.r;
        const x = prop.x + Math.cos(angle) * d;
        const y = prop.y + Math.sin(angle) * d * (prop.squash || 0.7);
        for (let k = 0; k < 4; k++) {
          const b = -1.9 + (random() - 0.5) * 1.4;
          const L = 8 + random() * 10;
          layer.globalAlpha = 0.6 + random() * 0.4;
          layer.strokeStyle = ['#c8b878', '#a8a05a', '#8a8a4a', '#d8c88a'][
            Math.floor(random() * 4)
          ];
          layer.lineWidth = 1.5;
          layer.beginPath();
          layer.moveTo(x, y);
          layer.lineTo(x + Math.cos(b) * L, y + Math.sin(b) * L);
          layer.stroke();
        }
        if (random() < 0.15) {
          layer.fillStyle = '#6a4a2a';
          ell(layer, x + 2, y - 12, 2, 4);
        }
      }
      layer.globalAlpha = 1;
    } else if (prop.type === 'flowers') {
      for (let i = 0; i < 60; i++) {
        layer.fillStyle = palette.flowers[Math.floor(random() * palette.flowers.length)];
        const angle = random() * TAU;
        const d = random() * prop.r;
        ell(layer, prop.x + Math.cos(angle) * d, prop.y + Math.sin(angle) * d, 2.5, 2.5);
      }
    }
  }
  // trees: scattered, avoiding paths, water, cliffs and clearings
  const trees = [];
  const free = (x, y, r) => {
    if (x < 20 || y < 20 || x > w - 20 || y > h - 20) return false;
    for (const pts of spec.paths || []) if (polyDist(x, y, pts) < 52 + r * 0.4) return false;
    for (const water of spec.water || []) {
      if (polyDist(x, y, water.pts) < water.w / 2 + 34) return false;
    }
    for (const cliff of spec.cliffs || []) {
      if (polyDist(x, y, cliff.pts) < cliff.w / 2 + 28) return false;
    }
    for (const clearing of spec.clear || []) {
      if (Math.hypot(x - clearing[0], y - clearing[1]) < clearing[2]) return false;
    }
    for (const obstacle of obstacles) {
      if (Math.hypot(x - obstacle.x, y - obstacle.y) < obstacle.r + r) return false;
    }
    for (const rect of rects) {
      if (
        x > rect.x - r - 10 &&
        x < rect.x + rect.w + r + 10 &&
        y > rect.y - r - 10 &&
        y < rect.y + rect.h + r + 10
      ) {
        return false;
      }
    }
    for (const t of trees) if (Math.hypot(x - t.x, y - t.y) < (t.r + r) * 0.75) return false;
    return true;
  };
  for (let side = 0; side < 4; side++) {
    const len = side % 2 ? h : w;
    for (let d = 0; d < len; d += 34) {
      const r = 26 + random() * 16;
      const inset = 10 + random() * 50;
      const x = side === 0 ? d : side === 1 ? w - inset : side === 2 ? d : inset;
      const y = side === 0 ? inset : side === 1 ? d : side === 2 ? h - inset : d;
      let ok = true;
      for (const water of spec.water || []) {
        if (polyDist(x, y, water.pts) < water.w / 2 + 20) ok = false;
      }
      for (const pts of spec.paths || []) if (polyDist(x, y, pts) < 40) ok = false;
      for (const rect of rects) {
        if (
          x > rect.x - 40 &&
          x < rect.x + rect.w + 40 &&
          y > rect.y - 40 &&
          y < rect.y + rect.h + 40
        ) {
          ok = false;
        }
      }
      if (spec.noBorder && spec.noBorder.includes(side)) ok = false;
      if (ok) trees.push({ x, y, r });
    }
  }
  let tries = 0;
  let interior = 0;
  while (interior < (spec.trees || 120) && tries < 9000) {
    tries++;
    const r = 22 + random() * 22;
    const x = random() * w;
    const y = random() * h;
    if (free(x, y, r)) {
      trees.push({ x, y, r });
      interior++;
    }
  }
  for (const grove of spec.groves || []) {
    for (let i = 0; i < grove[3]; i++) {
      const r = 24 + random() * 18;
      const angle = random() * TAU;
      const d = random() * grove[2];
      const x = grove[0] + Math.cos(angle) * d;
      const y = grove[1] + Math.sin(angle) * d;
      if (free(x, y, r)) trees.push({ x, y, r });
    }
  }
  trees.sort((a, b) => a.y - b.y);
  for (const t of trees) {
    paintTree(layer, canopyLayer, t.x, t.y, t.r, palette, random);
    obstacles.push({ x: t.x, y: t.y, r: 12 });
  }
  const fallenTrees = []; // across the roads; Field lays them (Field.placesIn)
  return { spec, ground, canopy, obstacles, trees, fallenTrees, rects, fires, lights, w, h };
}

/* ---------- top-down figures ----------
   Seen from above, lit from the upper left like the trees: each shape gets a lit side and a shaded side. */
function topFill(color, x, y, r) {
  const gradient = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.15);
  gradient.addColorStop(0, shade(color, 0.2));
  gradient.addColorStop(0.55, color);
  gradient.addColorStop(1, shade(color, -0.38));
  return gradient;
}
export function drawHorseTop(color, gait, moving, look) {
  const a = moving ? Math.sin(gait) : 0;
  const b = moving ? Math.cos(gait) : 0;
  const mane = shade(color, -0.62);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // hooves striding out from under the body
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  for (const [x, y, k] of [
    [17, -7, a],
    [17, 7, -a],
    [-15, -7, -b],
    [-15, 7, b],
  ]) {
    ctx.fillStyle = shade(color, -0.3);
    ctx.beginPath();
    ctx.ellipse(x + k * 7, y * 1.32, 4.6, 3.2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a1e16';
    ell(ctx, x + k * 7 + 2.6, y * 1.32, 1.6, 2);
  }
  // the tail streams behind
  const tailSwing = Math.sin(gait * 0.5) * (moving ? 6 : 2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.quadraticCurveTo(-34, tailSwing, -42, tailSwing * 1.3 + 2);
  ctx.stroke();
  ctx.strokeStyle = mane;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.quadraticCurveTo(-34, tailSwing, -42, tailSwing * 1.3 + 2);
  ctx.stroke();
  // neck and head
  const head = () => {
    ctx.beginPath();
    ctx.moveTo(12, -8.5);
    ctx.quadraticCurveTo(28, -8, 34, -5.5);
    ctx.quadraticCurveTo(46, -5, 47, 0);
    ctx.quadraticCurveTo(46, 5, 34, 5.5);
    ctx.quadraticCurveTo(28, 8, 12, 8.5);
    ctx.closePath();
  };
  ctx.fillStyle = topFill(color, 30, 0, 14);
  head();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  head();
  ctx.stroke();
  ctx.fillStyle = shade(color, -0.2);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(33, s * 3);
    ctx.lineTo(29, s * 7.5);
    ctx.lineTo(35.5, s * 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#20160f';
  ell(ctx, 44.5, -2.6, 1.3, 1);
  ell(ctx, 44.5, 2.6, 1.3, 1);
  // the body: a barrel with shoulders and haunches
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.bezierCurveTo(23, -12, 9, -13, 0, -11.2);
    ctx.bezierCurveTo(-11, -13.4, -27, -12.6, -27, 0);
    ctx.bezierCurveTo(-27, 12.6, -11, 13.4, 0, 11.2);
    ctx.bezierCurveTo(9, 13, 23, 12, 22, 0);
    ctx.closePath();
  };
  ctx.fillStyle = topFill(color, 0, 0, 26);
  body();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  body();
  ctx.stroke();
  // the mane along the top of the neck
  ctx.strokeStyle = mane;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(32, 0);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(13 + i * 3.4, 0);
    ctx.lineTo(11 + i * 3.4, (i % 2 ? 3 : -3) + Math.sin(gait + i) * 0.8);
    ctx.stroke();
  }
  // a saddle cloth with a border, and the saddle
  const cloth = (look && look.sash) || '#8e2b22';
  const trim = (look && look.trim) || '#d9a441';
  ctx.fillStyle = cloth;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-14, -12.5, 22, 25, 5);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = trim;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-12, -10.5, 18, 21, 4);
  ctx.stroke();
  ctx.fillStyle = '#4a2e1a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(-3, 0, 8, 7, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
}
// a lion or panther seen from above: body, head, tail; pose 'lie' for one that is dead
export function drawCatTop(look, entity, t) {
  const dead = entity.pose === 'lie';
  const gait = entity.gait || 0;
  const swing = entity.moving ? Math.sin(gait * 1.6) : 0;
  ctx.fillStyle = 'rgba(20,14,8,0.28)';
  ell(ctx, 4, 6, 30, 15);
  ctx.rotate(entity.ang || 0);
  if (dead) ctx.rotate(0.3);
  ctx.strokeStyle = look.furDark;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(
    -34,
    dead ? 8 : Math.sin(t * 3 + (entity.x || 0)) * 8,
    -44,
    dead ? 14 : Math.sin(t * 3 + 1 + (entity.x || 0)) * 10,
  );
  ctx.stroke();
  ctx.fillStyle = look.fur;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (const [lx, ly, k] of [
    [14, -9, 1],
    [14, 9, -1],
    [-14, -9, -1],
    [-14, 9, 1],
  ]) {
    ctx.beginPath();
    ctx.ellipse(lx + (dead ? 0 : swing * 4 * k), ly * (dead ? 1.5 : 1), 6, 3.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = topFill(look.fur, 0, 0, 25);
  ctx.beginPath();
  ctx.ellipse(0, 0, 25, 11, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  if (look.spots) {
    ctx.fillStyle = look.spots;
    for (const [x, y] of [
      [-14, -4],
      [-8, 5],
      [-2, -6],
      [5, 3],
      [11, -4],
      [-17, 4],
      [0, 7],
    ]) {
      ell(ctx, x, y, 2, 1.6);
    }
  }
  if (look.mane) {
    ctx.fillStyle = topFill(look.mane, 22, 0, 13);
    ctx.beginPath();
    ctx.arc(22, 0, 13, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = topFill(look.fur, 27, 0, 9);
  ctx.beginPath();
  ctx.ellipse(27, 0, 9, 8, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = look.furDark;
  ell(ctx, 24, -7, 3, 2.5);
  ell(ctx, 24, 7, 3, 2.5);
  ctx.fillStyle = '#2a1a0c';
  ell(ctx, 35, 0, 2, 2);
  if (dead) {
    ctx.fillStyle = 'rgba(120,20,16,0.55)';
    ell(ctx, 6, 14, 16, 7);
  }
}
// a head seen from above, with whatever it wears
function headTop(look, x, y) {
  const hat = look.hat;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  if (look.longHair || look.wildHair) {
    ctx.fillStyle = look.hair;
    ell(ctx, x - 6, y, 7.5, 6.5);
  }
  ctx.fillStyle = topFill(look.skin, x, y, 7);
  ctx.beginPath();
  ctx.arc(x + 1.5, y, 6.6, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = shade(look.skin, -0.2);
  ell(ctx, x + 7.5, y, 1.8, 1.6); // the nose, pointing the way he faces
  if (hat === 'helm') {
    ctx.fillStyle = topFill('#8a8f96', x, y, 7);
    ctx.beginPath();
    ctx.arc(x, y, 6.8, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8ecf0';
    ell(ctx, x - 1.5, y - 1.5, 1.6, 1.6);
    if (look.plume) {
      ctx.fillStyle = look.plume;
      ctx.beginPath();
      ctx.ellipse(x - 6, y, 6, 2, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hat === 'cap') {
    ctx.fillStyle = topFill(look.capCol || '#2a211b', x, y, 7);
    ctx.beginPath();
    ctx.arc(x - 0.5, y, 6.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'panther') {
    const coatFur = look.spots ? look.cloth : '#c8953f';
    ctx.fillStyle = topFill(look.pelt ? look.pelt.fur : coatFur, x, y, 7);
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3a2410';
    ell(ctx, x - 2, y - 2.5, 1.5, 1.1);
    ell(ctx, x + 2.5, y + 2.5, 1.5, 1.1);
    ell(ctx, x - 3, y + 3, 1.2, 1);
  } else if (hat === 'turban') {
    const color = look.turban || '#f0e6d0';
    ctx.fillStyle = topFill(color, x, y, 8);
    ctx.beginPath();
    ctx.arc(x, y, 7.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = shade(color, -0.35);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, 4.6, 0.4, 4.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 2, 6);
    ctx.stroke();
    ctx.fillStyle = look.trim;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ell(ctx, x + 4, y, 1.8, 1.8);
    if (look.plume) {
      ctx.fillStyle = look.plume;
      ctx.beginPath();
      ctx.ellipse(x + 2, y - 3.5, 5, 1.8, -0.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hat === 'veil') {
    ctx.fillStyle = topFill(look.veil || '#f2ecde', x - 3, y, 10);
    ctx.beginPath();
    ctx.ellipse(x - 4, y, 10, 8, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'scarf') {
    ctx.fillStyle = topFill(look.scarf || '#5a3a28', x, y, 7);
    ctx.beginPath();
    ctx.arc(x - 1, y, 6.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
  } else if (!look.longHair) {
    ctx.fillStyle = look.hair;
    ctx.beginPath();
    ctx.arc(x - 0.5, y, 6, Math.PI * 0.45, Math.PI * 1.55);
    ctx.closePath();
    ctx.fill();
  }
  if (look.crown) {
    ctx.fillStyle = '#e3b85a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const q = (i * TAU) / 6;
      ctx.beginPath();
      ctx.arc(x + Math.cos(q) * 4.6, y + Math.sin(q) * 4.6, 1.8, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }
}
export function drawPersonTop(entity, sx, sy, t) {
  const look = entity.look;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.globalAlpha = entity.alpha == null ? 1 : entity.alpha;
  if (look.beast) {
    drawCatTop(look, entity, t);
    ctx.restore();
    return;
  }
  ctx.scale(1.12, 1.12);
  const shadow = ctx.createRadialGradient(5, 7, 2, 5, 7, entity.mounted ? 34 : 15);
  shadow.addColorStop(0, 'rgba(20,14,8,0.4)');
  shadow.addColorStop(1, 'rgba(20,14,8,0)');
  ctx.fillStyle = shadow;
  if (entity.mounted) ell(ctx, 6, 7, 36, 18);
  else ell(ctx, 4, 5, 16, 13);
  ctx.rotate(entity.ang || 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (entity.mounted) {
    drawHorseTop(entity.horse || look.horse || '#7a5030', entity.gait || 0, entity.moving, look);
  }
  if (entity.riderless) {
    ctx.restore();
    return;
  }
  const bx = entity.mounted ? -3 : 0;
  if (entity.pose === 'lie') {
    ctx.fillStyle = topFill(look.cloth, 0, 0, 20);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 9, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = topFill(look.skin, 23, 0, 7);
    ctx.beginPath();
    ctx.arc(23, 0, 7, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#efe4cc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(4, 8);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const gait = entity.gait || 0;
  const walking = entity.moving && !entity.mounted;
  const step = walking ? Math.sin(gait * 1.5) : 0;
  // feet stepping out under the coat
  if (!entity.mounted) {
    ctx.fillStyle = look.boots || '#2a1e16';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(3 + step * 7, -5, 4.5, 2.6, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(3 - step * 7, 5, 4.5, 2.6, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  const cape = look.cape || (look.pelt && look.pelt.fur);
  if (cape) {
    const sway = Math.sin(t * 2.5 + (entity.x || 0)) * 3 + (entity.moving ? 6 : 0);
    ctx.fillStyle = topFill(cape, bx - 10, 0, 16);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx - 1, -12);
    ctx.quadraticCurveTo(bx - 18 - sway, -9, bx - 24 - sway, 0);
    ctx.quadraticCurveTo(bx - 18 - sway, 9, bx - 1, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (look.pelt) {
      ctx.fillStyle = look.pelt.spots;
      for (let i = 0; i < 5; i++) ell(ctx, bx - 8 - i * 2.5, -5 + i * 2.5, 1.6, 1.2);
    }
  }
  // the coat's skirt spreads round a walker (a gown wider still)
  if (!entity.mounted && (look.dress || (look.coat || 0) > 0.4)) {
    const r = look.dress ? 14 : 11;
    ctx.fillStyle = topFill(look.cloth, bx - 2, 0, r);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(bx - 2, 0, r, r + 1, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  // a sword at the hip
  if (!look.noSword && !entity.mounted) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx - 2, 13);
    ctx.quadraticCurveTo(bx - 10, 16.5, bx - 19, 15);
    ctx.stroke();
    ctx.strokeStyle = '#c8ccd0';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // arms: holding the reins on horseback, swinging on foot
  const armSw = walking ? step * 4 : 0;
  const hands = entity.mounted
    ? [
        [bx + 13, -5],
        [bx + 13, 5],
      ]
    : [
        [bx + 7 - armSw, -14],
        [bx + 7 + armSw, 14],
      ];
  for (const [i, [hx, hy]] of hands.entries()) {
    const sy2 = i ? 9 : -9;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(bx + 1, sy2);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.strokeStyle = i ? look.cloth : look.clothDark;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(bx + 1, sy2);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.fillStyle = look.skin;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(hx, hy, 2.6, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  if (entity.mounted) {
    ctx.strokeStyle = '#3a2416';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx + 13, -5);
    ctx.lineTo(42, -3.5);
    ctx.moveTo(bx + 13, 5);
    ctx.lineTo(42, 3.5);
    ctx.stroke();
  }
  // shoulders and back
  const bob = walking ? step * 0.8 : 0;
  ctx.fillStyle = topFill(look.cloth, bx, 0, 14);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(bx + bob, 0, 8.5, 14, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  if (look.mail) {
    ctx.strokeStyle = look.clothDark;
    ctx.lineWidth = 0.8;
    for (let yy = -10; yy <= 10; yy += 3.5) {
      ctx.beginPath();
      ctx.moveTo(bx - 6, yy);
      ctx.lineTo(bx + 6, yy);
      ctx.stroke();
    }
  }
  if (look.spots) {
    ctx.fillStyle = look.spots;
    for (const [sx2, sy2] of [
      [-4, -8],
      [2, -5],
      [-3, 3],
      [3, 8],
      [-5, 9],
      [4, -11],
    ]) {
      ell(ctx, bx + sx2 + bob, sy2, 1.6, 1.3);
    }
  }
  if (look.sash) {
    ctx.fillStyle = look.sash;
    ctx.fillRect(bx - 1.5 + bob, -12.5, 3.5, 25);
  }
  headTop(look, bx + 1 + bob, 0);
  ctx.restore();
}
export function drawDeer(deer) {
  ctx.save();
  ctx.translate(deer.x, deer.y);
  ctx.fillStyle = 'rgba(20,14,8,0.25)';
  ell(ctx, 3, 4, 15, 8);
  ctx.rotate(deer.ang);
  ctx.fillStyle = '#8a6038';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 6, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(14, 0, 5, 3.4, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f2e8d8';
  ell(ctx, -12, 0, 2.5, 2);
  if (deer.antlers) {
    ctx.strokeStyle = '#5a4028';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(15, -2);
    ctx.lineTo(13, -9);
    ctx.lineTo(10, -11);
    ctx.moveTo(15, 2);
    ctx.lineTo(13, 9);
    ctx.lineTo(10, 11);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------- the world ---------- */
// the shortest way to turn from one angle to another, in radians
function shortestTurn(from, to) {
  let turn = to - from;
  while (turn > Math.PI) turn -= TAU;
  while (turn < -Math.PI) turn += TAU;
  return turn;
}

export const World = {
  regions: {},
  region: null,
  key: null,
  player: {
    x: 0,
    y: 0,
    ang: 0,
    vx: 0,
    vy: 0,
    mounted: true,
    gait: 0,
    moving: false,
    look: null /* dressed on entering a region */,
    alpha: 1,
  },
  npcs: [],
  deer: [],
  cam: { x: 0, y: 0 },
  focus: null,
  t: 0,
  watchT: 0, // the guards' own clock, in seconds (see updateGuards)
  leaves: [],
  hoofT: 0,
  near: null,
  spotted: null,
  dark: null,

  // the name a region is kept under: two chapters may use the same key
  idOf(key) {
    return CHAPTER.num + '/' + key;
  },
  // a region of this chapter, laid out the first time it is asked for
  regionFor(key) {
    const id = this.idOf(key);
    if (!this.regions[id]) this.regions[id] = buildRegion(REGIONS[key], !View3D.canShow(id));
    return this.regions[id];
  },
  // the hero as he enters a region: a region may dress him differently; his gear dresses him too (kit.js)
  heroIn(spec) {
    return {
      mounted: !spec.onFoot,
      look: Kit.look(CHAPTER.hero.name, spec.heroLook || CHAPTER.hero.look) || LOOK.avtandil,
    };
  },
  /* Start getting a region ready while the story is still elsewhere, so that entering it does not stop the game. It is
     built a little in every frame (View3D.keepPreparing); a flat map needs no such help. */
  prepare(key) {
    const id = this.idOf(key);
    if (!View3D.canShow(id)) return;
    const people = [this.heroIn(REGIONS[key]), ...this.peopleIn(key)];
    View3D.prepare(id, this.regionFor(key), people);
  },
  // who the chapter would put in a region if the hero entered it now
  peopleIn(key) {
    const people = [];
    const add = npc => {
      const look = typeof npc.look === 'string' ? LOOK[npc.look] : npc.look;
      people.push({ ...npc, look });
      return npc;
    };
    CHAPTER.populate(Story.state.flags, add, key);
    return people.filter(npc => npc.visible !== false && !npc.spot);
  },

  load(key, spawn) {
    const spec = REGIONS[key];
    this.region = this.regionFor(key);
    this.key = key;
    this.npcs = [];
    this.focus = null;
    this.player.x = spawn[0];
    this.player.y = spawn[1];
    this.player.ang = spawn[2] || 0;
    this.player.vx = this.player.vy = 0;
    this.player.alpha = 1;
    this.spotted = null;
    Steed.reset();
    Object.assign(this.player, this.heroIn(spec));
    this.deer = [];
    for (const d of spec.deer || []) {
      this.deer.push({
        x: d[0],
        y: d[1],
        ang: Math.random() * TAU,
        flee: 0,
        antlers: Math.random() < 0.4,
        home: [d[0], d[1]],
        t: Math.random() * 4,
      });
    }
    this.leaves = makeLeaves(spec.pal.leafN || 24);
    View3D.open(this.idOf(key), this.region);
    this.snapCam();
    Music.set(spec.pal.mood);
  },
  addNpc(opts) {
    const n = {
      ang: 0,
      visible: true,
      alpha: 1,
      mounted: false,
      gait: 0,
      moving: false,
      pose: 'stand',
      ...opts,
    };
    n.look = typeof opts.look === 'string' ? LOOK[opts.look] : opts.look;
    this.npcs.push(n);
    return n;
  },
  npc(id) {
    return this.npcs.find(npc => npc.id === id);
  },
  snapCam() {
    const t = this.camTarget();
    this.cam.x = t.x;
    this.cam.y = t.y;
    if (View3D.isOn) View3D.stage.snapCamera(this.player);
  },
  camTarget() {
    const followed = this.focus || this.player;
    return {
      x: clamp(followed.x - W / 2, 0, this.region.w - W),
      y: clamp(followed.y - H / 2, 0, this.region.h - H),
    };
  },
  /* Does anything stand within r of a map point? `self` is left out: the one who wants to go there. takesTrees is for
     a horse about to leap: fallen trees are then not in its way. */
  blocked(x, y, r, self, takesTrees = false) {
    const region = this.region;
    const spec = region.spec;
    if (x < r + 20 || y < r + 20 || x > region.w - r - 20 || y > region.h - r - 20) return true;
    if (!takesTrees && isAtFallenTree(region.fallenTrees, x, y, r)) return true;
    for (const obstacle of region.obstacles) {
      const dx = x - obstacle.x;
      const dy = y - obstacle.y;
      const rr = obstacle.r + r;
      if (dx * dx + dy * dy < rr * rr) return true;
    }
    for (const rect of region.rects) {
      if (x > rect.x - r && x < rect.x + rect.w + r && y > rect.y - r && y < rect.y + rect.h + r) {
        return true;
      }
    }
    for (const water of spec.water || []) {
      if (polyDist(x, y, water.pts) < water.w / 2 + r - 8) {
        if (!(water.fords || []).some(ford => Math.hypot(x - ford[0], y - ford[1]) < ford[2])) {
          return true;
        }
      }
    }
    for (const cliff of spec.cliffs || []) {
      if (polyDist(x, y, cliff.pts) < cliff.w / 2 + r) return true;
    }
    for (const npc of this.npcs) {
      if (npc === self || !npc.visible || npc.spot || npc.ghost) continue;
      const room = npc.room || (npc.mounted ? 22 : 14);
      if (Math.hypot(x - npc.x, y - npc.y) < r + room) return true;
    }
    return false;
  },
  // is a house, tent or cliff within r of a map point? These are what the 3D camera has to keep out of; people,
  // water, pools, tree trunks and small things are not in its way.
  isSolid(x, y, r) {
    const region = this.region;
    for (const obstacle of region.obstacles) {
      if (obstacle.r < 30) continue; // as for a guard's sight, in rayLen
      if (Math.hypot(x - obstacle.x, y - obstacle.y) < obstacle.r + r) return true;
    }
    for (const rect of region.spec.props || []) {
      if (rect.type !== 'building') continue;
      if (x > rect.x - r && x < rect.x + rect.w + r && y > rect.y - r && y < rect.y + rect.h + r) {
        return true;
      }
    }
    return (region.spec.cliffs || []).some(cliff => polyDist(x, y, cliff.pts) < cliff.w / 2 + r);
  },
  moveToward(entity, x, y, speed, dt) {
    const dx = x - entity.x;
    const dy = y - entity.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      entity.x = x;
      entity.y = y;
      entity.moving = false;
      return true;
    }
    const pace = View3D.isOn ? View3D.stage.paceOf(entity, speed, dist, this.t, dt) : speed;
    const step = Math.min(dist, pace * dt);
    entity.x += (dx / dist) * step;
    entity.y += (dy / dist) * step;
    const angle = Math.atan2(dy, dx);
    let da = angle - entity.ang;
    while (da > Math.PI) da -= TAU;
    while (da < -Math.PI) da += TAU;
    const turnRate = View3D.isOn && entity.mounted ? 4 : 10; // a horse seen close up needs room to turn
    entity.ang += da * Math.min(1, dt * turnRate);
    entity.moving = true;
    entity.gait += dt * speed * (entity.mounted ? 0.06 : 0.09);
    return false;
  },
  /* Keep someone of the hero's company with him: `lead` is the person just before him in the line, `gap` how far
     behind that person he keeps, `top` his top speed. On the top-down map the company rides in a line; in 3D it would
     ride into the camera, so there they go beside the hero, the `place`-th to his right or left. */
  follow(npc, place, lead, gap, top, dt) {
    if (View3D.isOn) {
      this.followBeside(npc, place, top, dt);
      return;
    }
    const dist = Math.hypot(lead.x - npc.x, lead.y - npc.y);
    if (dist <= gap) {
      npc.moving = false;
      return;
    }
    const x = lead.x - Math.cos(lead.ang) * gap * 0.7;
    const y = lead.y - Math.sin(lead.ang) * gap * 0.7;
    this.moveToward(npc, x, y, Math.min(top, dist * 2.4), dt);
  },
  followBeside(npc, place, top, dt) {
    const player = this.player;
    const forwardX = Math.cos(player.ang);
    const forwardY = Math.sin(player.ang);
    const side = place % 2 ? -1 : 1;
    const row = Math.floor(place / 2);
    const room = npc.mounted ? 1 : 0.6; // people on foot keep closer together than riders
    const aside = side * (30 + row * 8) * room;
    const behind = (6 + row * 34) * room;
    const x = player.x - forwardX * behind - forwardY * aside;
    const y = player.y - forwardY * behind + forwardX * aside;
    const dist = Math.hypot(x - npc.x, y - npc.y);
    const pace = Math.hypot(player.vx, player.vy);
    if (pace < 15) {
      // the hero stands: come up to the place beside him, and stand too
      if (dist > 22) this.moveToward(npc, x, y, Math.min(top, 40 + dist * 2), dt);
      else npc.moving = false;
      return;
    }
    // the hero goes on: head for a point ahead of the place, and hurry or hang back to come level with it
    const lag = (x - npc.x) * forwardX + (y - npc.y) * forwardY;
    const speed = clamp(pace + lag * 1.5, 0, top);
    if (speed < 5) npc.moving = false;
    else this.moveToward(npc, x + forwardX * 60, y + forwardY * 60, speed, dt);
  },
  face(entity, tx, ty) {
    entity.ang = Math.atan2(ty - entity.y, tx - entity.x);
  },
  // night stealth helpers: lantern light, how far a guard sees, and what blocks his sight (tents and walls)
  isLit(x, y) {
    return this.region.lights.some(light => Math.hypot(x - light.x, y - light.y) < light.r * 0.55);
  },
  sightRange(n, creeping, lit) {
    return (
      (n.cone || 170) *
      (creeping ? 0.7 : 1) *
      (lit ? 1.3 : 1) *
      Difficulty.effects().guardSightRange
    );
  },
  sightClear(ax, ay, bx, by) {
    return (
      this.rayLen(ax, ay, Math.atan2(by - ay, bx - ax), Math.hypot(bx - ax, by - ay)) >=
      Math.hypot(bx - ax, by - ay) - 1
    );
  },
  rayLen(ax, ay, ang, max) {
    const region = this.region;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    let best = max;
    for (const obstacle of region.obstacles) {
      if (obstacle.r < 30) continue;
      const r = obstacle.r * 0.85;
      const fx = obstacle.x - ax;
      const fy = obstacle.y - ay;
      const t = fx * ux + fy * uy;
      if (t < 0) continue;
      const d2 = fx * fx + fy * fy - t * t;
      if (d2 > r * r) continue;
      best = Math.min(best, Math.max(0, t - Math.sqrt(r * r - d2)));
    }
    for (const rect of region.rects) {
      for (let k = 8; k < best; k += 8) {
        const x = ax + ux * k;
        const y = ay + uy * k;
        if (x > rect.x && x < rect.x + rect.w && y > rect.y && y < rect.y + rect.h) {
          best = k;
          break;
        }
      }
    }
    for (const cliff of region.spec.cliffs || []) {
      if (cliff.wall) {
        for (let k = 8; k < best; k += 8) {
          if (polyDist(ax + ux * k, ay + uy * k, cliff.pts) < cliff.w / 2) {
            best = k;
            break;
          }
        }
      }
    }
    return best;
  },

  // on the top-down map the keys move the hero straight up, down, left and right
  moveOnMap(dt) {
    const player = this.player;
    let ix = 0;
    let iy = 0;
    if (down['a'] || down['arrowleft']) ix -= 1;
    if (down['d'] || down['arrowright']) ix += 1;
    if (down['w'] || down['arrowup']) iy -= 1;
    if (down['s'] || down['arrowdown']) iy += 1;
    const len = Math.hypot(ix, iy) || 1;
    ix /= len;
    iy /= len;
    const gallop = down['shift'] && player.mounted;
    const speed = player.mounted ? (gallop ? 340 : 200) : down['shift'] ? 70 : 125;
    const k = 1 - Math.exp(-dt * 7);
    player.vx = lerp(player.vx, ix * speed, k);
    player.vy = lerp(player.vy, iy * speed, k);
    const r = 18;
    const nx = player.x + player.vx * dt;
    if (!this.blocked(nx, player.y, r)) player.x = nx;
    else player.vx *= 0.3;
    const ny = player.y + player.vy * dt;
    if (!this.blocked(player.x, ny, r)) player.y = ny;
    else player.vy *= 0.3;
    const curSpeed = Math.hypot(player.vx, player.vy);
    player.moving = curSpeed > 20;
    if (player.moving) {
      const angle = Math.atan2(player.vy, player.vx);
      let da = angle - player.ang;
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      player.ang += da * Math.min(1, dt * 9);
      player.gait += dt * curSpeed * 0.055;
      if (!player.mounted) Footsteps.follow(player.gait / Math.PI, down['shift']); // a step each half swing
      this.hoofT -= dt;
      if (this.hoofT <= 0 && player.mounted) {
        sfx('hoof', { pace: gallop ? 1 : 0.5 });
        this.hoofT = gallop ? 0.13 : 0.24;
      }
    }
  },

  /* Guards walk their rounds and watch a cone in front of them. Being seen fills a guard's alarm: past a third he
     stops and turns toward you, and when it is full he raises the cry (World.spotted). Tents block sight, lantern
     light carries it further, creeping (Shift) shortens it. World.grace pauses all of this.

     `beat` is the time that has passed for the watch. In 3D everyone on foot is slower by one share (pace.js), so the
     guards' waiting, turning and growing alarm are slowed by it too: crossing a guard's view is then exactly as
     risky as on the top-down map, only calmer. */
  updateGuards(dt) {
    const player = this.player;
    const beat = dt * View3D.watchPace;
    this.watchT += beat;
    const creeping = !!down['shift'];
    const lit = this.isLit(player.x, player.y);
    this.grace = Math.max(0, (this.grace || 0) - beat);
    for (const npc of this.npcs) {
      if (npc.patrol && npc.visible) this.updateGuard(npc, creeping, lit, beat, dt);
    }
  },
  updateGuard(npc, creeping, lit, beat, dt) {
    const player = this.player;
    npc.pi = (npc.pi || 0) % npc.patrol.length;
    npc.waitT = npc.waitT || 0;
    npc.alert = npc.alert || 0;
    const dx = player.x - npc.x;
    const dy = player.y - npc.y;
    const dist = Math.hypot(dx, dy);
    if (npc.alert > 0.35) {
      npc.moving = false;
      const turn = shortestTurn(npc.ang, Math.atan2(dy, dx));
      npc.ang += clamp(turn, -2.4 * beat, 2.4 * beat);
    } else if (npc.waitT > 0) {
      npc.waitT -= beat;
      npc.moving = false;
      npc.ang += Math.sin(this.watchT * 1.3 + npc.x) * beat * 0.8;
    } else {
      const [tx, ty] = npc.patrol[npc.pi];
      if (this.moveToward(npc, tx, ty, npc.speed || 55, dt)) {
        npc.pi = (npc.pi + 1) % npc.patrol.length;
        npc.waitT = npc.wait || 1.2;
      }
    }
    const aside = Math.abs(shortestTurn(npc.ang, Math.atan2(dy, dx)));
    const range = this.sightRange(npc, creeping, lit);
    const seen =
      this.grace <= 0 &&
      (dist < 38 ||
        (dist < range && aside < 0.55 && this.sightClear(npc.x, npc.y, player.x, player.y)));
    if (seen) {
      npc.alert +=
        beat *
        Difficulty.effects().guardAlertRate *
        (dist < 38 ? 9 : (1.1 + 2.2 * (1 - dist / range)) * (creeping ? 0.75 : 1));
    } else {
      npc.alert = Math.max(0, npc.alert - beat * 0.45);
    }
    if (npc.alert >= 1) {
      npc.alert = 1;
      this.spotted = npc;
    }
  },

  update(dt, control) {
    this.t += dt;
    const player = this.player;
    if (View3D.isOn) {
      const isBlocked = (x, y, r, takesTrees) => this.blocked(x, y, r, player, takesTrees);
      View3D.stage.updateHero(player, down, control, isBlocked, dt);
      Steed.update(this, View3D.stage, control && pressed('h'), control, dt);
    } else if (control) {
      this.moveOnMap(dt);
    }
    if (control) {
      // what can be interacted with
      this.near = null;
      let best = 90;
      for (const npc of this.npcs) {
        if (!npc.visible || !npc.talk) continue;
        const dist = Math.hypot(npc.x - player.x, npc.y - player.y);
        if (dist < (npc.reach || best)) {
          best = dist;
          this.near = npc;
        }
      }
      this.updateGuards(dt);
    } else {
      player.moving = false;
      player.vx = player.vy = 0;
      this.near = null;
    }
    // deer graze and flee
    for (const d of this.deer) {
      d.t += dt;
      const playerDist = Math.hypot(d.x - player.x, d.y - player.y);
      if (playerDist < 190 && player.moving) d.flee = 1.6;
      if (d.flee > 0) {
        d.flee -= dt;
        const angle = Math.atan2(d.y - player.y, d.x - player.x);
        d.ang = angle;
        const step = 260 * View3D.walkScale * dt;
        const nx = d.x + Math.cos(angle) * step;
        const ny = d.y + Math.sin(angle) * step;
        if (!this.blocked(nx, ny, 10, d)) {
          d.x = nx;
          d.y = ny;
        } else {
          d.ang += 1;
        }
      } else if (d.t > 3) {
        d.t = 0;
        d.ang += (Math.random() - 0.5) * 2;
      }
    }
    if (View3D.isOn) {
      const isBlocked = (x, y, r) => this.blocked(x, y, r);
      const isSolid = (x, y, r) => this.isSolid(x, y, r);
      View3D.stage.update(this, isBlocked, isSolid, dt);
      return;
    }
    // camera
    const target = this.camTarget();
    const ease = 1 - Math.exp(-dt * (this.focus ? 2.5 : 6));
    this.cam.x = lerp(this.cam.x, target.x, ease);
    this.cam.y = lerp(this.cam.y, target.y, ease);
    updateLeaves(this.leaves, this.region.spec.pal.wind || 0.6, dt, this.t);
  },

  render() {
    if (View3D.isOn) {
      View3D.stage.render();
      finishFrame();
      return;
    }
    const region = this.region;
    const cx = Math.round(this.cam.x);
    const cy = Math.round(this.cam.y);
    ctx.drawImage(region.ground, cx, cy, W, H, 0, 0, W, H);
    for (const fire of region.fires) drawFire(fire.x - cx, fire.y - cy + 8, this.t, 0.55);
    Field.renderGround(cx, cy);
    // a chapter may draw things of its own on the ground (Chapter 5's drifted bales)
    if (CHAPTER.renderGround) CHAPTER.renderGround(World.key, cx, cy, this.t);
    for (const light of region.lights) {
      if (!region.fires.some(fire => fire.x === light.x && fire.y === light.y)) {
        ctx.fillStyle = '#ffd98a';
        ell(ctx, light.x - cx, light.y - cy - 3, 4, 5);
      }
    }
    const ents = [];
    for (const npc of this.npcs) if (npc.visible && !npc.spot) ents.push(npc);
    for (const d of this.deer) ents.push({ deer: d, y: d.y });
    ents.push(this.player);
    ents.sort((a, b) => a.y - b.y);
    for (const ent of ents) {
      if (ent.deer) {
        ctx.save();
        ctx.translate(-cx, -cy);
        drawDeer(ent.deer);
        ctx.restore();
      } else {
        drawPersonTop(ent, ent.x - cx, ent.y - cy, this.t);
      }
    }
    ctx.drawImage(region.canopy, cx, cy, W, H, 0, 0, W, H);
    Field.renderOver(cx, cy);
    Field.renderMarkers(cx, cy);
    // tears: the weeping knight
    for (const npc of this.npcs) {
      if (npc.visible && npc.weeping) {
        const k = (this.t * 0.8) % 1;
        ctx.fillStyle = `rgba(200,225,255,${1 - k})`;
        ell(ctx, npc.x - cx + 9, npc.y - cy - 4 + k * 14, 1.8, 2.6);
      }
    }
    ctx.fillStyle = region.spec.pal.tint;
    ctx.fillRect(0, 0, W, H);
    if (region.spec.pal.night) this.renderDark(cx, cy);
    const lit = this.isLit(this.player.x, this.player.y);
    for (const npc of this.npcs) {
      if (npc.visible && npc.patrol) {
        const range = this.sightRange(npc, !!down['shift'], lit);
        const sx = npc.x - cx;
        const sy = npc.y - cy;
        const alert = npc.alert || 0;
        const gradient = ctx.createRadialGradient(sx, sy, 10, sx, sy, range);
        const color =
          this.spotted === npc
            ? '255,90,60'
            : alert > 0.05
              ? `255,${Math.round(220 - 130 * alert)},${Math.round(130 - 70 * alert)}`
              : '255,220,130';
        gradient.addColorStop(0, `rgba(${color},${0.32 + 0.15 * alert})`);
        gradient.addColorStop(1, `rgba(${color},0)`);
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        for (let i = 0; i <= 18; i++) {
          const a = npc.ang - 0.55 + (1.1 * i) / 18;
          const rayLength = this.rayLen(npc.x, npc.y, a, range);
          ctx.lineTo(sx + Math.cos(a) * rayLength, sy + Math.sin(a) * rayLength);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd98a';
        ell(ctx, sx + Math.cos(npc.ang) * 14, sy + Math.sin(npc.ang) * 14, 3.5, 3.5);
        if (alert > 0.08) {
          const mark = this.spotted === npc ? '!' : '?';
          const mx = sx;
          const my = sy - 44;
          ctx.fillStyle = 'rgba(18,10,6,0.6)';
          ctx.beginPath();
          ctx.arc(mx, my, 15, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = this.spotted === npc ? '#ff5a3c' : '#ffcf6a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(mx, my, 15, -Math.PI / 2, -Math.PI / 2 + TAU * alert);
          ctx.stroke();
          text(
            mark,
            mx,
            my + 1,
            20,
            this.spotted === npc ? '#ff7a5a' : '#ffe2a0',
            'center',
            true,
            '700',
          );
        }
      }
    }
    drawLeaves(this.leaves, region.spec.pal.leaf);
    finishFrame();
  },

  // night: darkness with holes of light around fires, lanterns, guards and the player
  renderDark(cx, cy) {
    if (!this.dark) {
      this.dark = document.createElement('canvas');
      this.dark.width = W;
      this.dark.height = H;
    }
    const layer = this.dark.getContext('2d');
    const region = this.region;
    layer.globalCompositeOperation = 'source-over';
    layer.clearRect(0, 0, W, H);
    layer.fillStyle = region.spec.pal.night;
    layer.fillRect(0, 0, W, H);
    layer.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => {
      const gradient = layer.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, `rgba(0,0,0,${a})`);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      layer.fillStyle = gradient;
      layer.fillRect(x - r, y - r, r * 2, r * 2);
    };
    for (const light of region.lights) {
      hole(
        light.x - cx,
        light.y - cy,
        light.r * (0.95 + 0.05 * Math.sin(this.t * 7 + light.x)),
        0.95,
      );
    }
    for (const npc of this.npcs) {
      if (npc.visible && npc.patrol) hole(npc.x - cx, npc.y - cy, 110, 0.8);
    }
    hole(this.player.x - cx, this.player.y - cy, 130, 0.55);
    ctx.drawImage(this.dark, 0, 0);
  },

  // where a map point is on the screen; `lift` is how far above it: pixels on the map, metres in 3D
  toScreen(x, y, lift = { pixels: 0, metres: 0 }) {
    if (View3D.isOn) return View3D.stage.toScreen(x, y, lift.metres);
    return { x: x - this.cam.x, y: y - this.cam.y - lift.pixels, isInFront: true };
  },
  // a spot on the screen a little way from the hero toward a map point that is out of sight
  besidePlayer(x, y, distance) {
    const player = this.player;
    const angle = Math.atan2(y - player.y, x - player.x);
    const reach = View3D.isOn ? toPixels(distance.metres) : distance.pixels;
    const besideX = player.x + Math.cos(angle) * reach;
    const besideY = player.y + Math.sin(angle) * reach;
    return this.toScreen(besideX, besideY, { pixels: 0, metres: 1.6 });
  },

  // HUD: objective text, the guiding star, the interaction prompt
  renderHUD(obj, side, showPrompt) {
    const player = this.player;
    const pointer = (target, color, size, feather) => {
      if (!target || target.region !== this.key) return;
      const bob = Math.sin(this.t * 3) * 4;
      const spot = this.toScreen(target.x, target.y, { pixels: 46, metres: 3.5 });
      const isOnScreen =
        spot.isInFront && spot.x > 40 && spot.x < W - 40 && spot.y > 24 && spot.y < H - 86;
      if (isOnScreen) {
        const y = spot.y + bob;
        const gradient = ctx.createRadialGradient(spot.x, y, 0, spot.x, y, size * 2.4);
        gradient.addColorStop(0, color.replace('A', '0.5'));
        gradient.addColorStop(1, color.replace('A', '0'));
        ctx.fillStyle = gradient;
        ctx.fillRect(spot.x - size * 3, y - size * 3, size * 6, size * 6);
        if (feather) drawFeather(spot.x, y, size);
        else star(spot.x, y, size, color.replace('A', '1'), this.t * 0.6);
      } else {
        const beside = this.besidePlayer(target.x, target.y, { pixels: 66, metres: 3 });
        if (feather) drawFeather(beside.x, beside.y, size * 0.7);
        else star(beside.x, beside.y, size * 0.75, color.replace('A', '0.95'), this.t * 0.6);
      }
    };
    Field.renderHUD();
    if (side) pointer(side, 'rgba(220,230,255,A)', 11, true);
    if (obj) pointer(obj, 'rgba(255,215,110,A)', 13, false);
    let y = 36;
    if (obj) {
      ctx.font = font(21, true);
      const w = ctx.measureText(tr(obj.text)).width + 70;
      ctx.fillStyle = 'rgba(18,10,6,0.5)';
      ctx.beginPath();
      ctx.roundRect(24, y - 20, w, 40, 12);
      ctx.fill();
      star(48, y, 10, '#ffd76a', 0);
      text(obj.text, 66, y, 21, '#f6e8cc', 'left', true);
      y += 46;
    }
    if (side) {
      ctx.font = font(17, true);
      const w = ctx.measureText(tr(side.text)).width + 66;
      ctx.fillStyle = 'rgba(18,10,6,0.4)';
      ctx.beginPath();
      ctx.roundRect(24, y - 17, w, 34, 10);
      ctx.fill();
      drawFeather(46, y, 8);
      text(side.text, 62, y, 17, '#dfe6f4', 'left', true);
    }
    if (showPrompt && this.near) {
      const n = this.near;
      const label = n.prompt || `Speak with ${n.name.replace(/^The /, 'the ')}`;
      const spot = this.toScreen(n.x, n.y, { pixels: 44, metres: n.mounted ? 3.2 : 2.4 });
      drawPrompt('E', label, spot);
    }
    if (showPrompt) drawMountPrompt();
    if (player.mounted && View3D.isOn) drawStrength(View3D.stage.ride);
    drawKeyLines();
  },
};
export function drawFeather(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = 'rgba(235,240,250,0.95)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, scale * 0.45, scale * 1.2, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -scale * 1.2);
  ctx.lineTo(0, scale * 1.6);
  ctx.stroke();
  ctx.restore();
}
