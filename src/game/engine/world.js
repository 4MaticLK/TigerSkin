import { H, INK, Music, TAU, W, clamp, ctx, down, ell, font, lerp, rng, sfx, star, text } from './core.js';
import { Field } from './field.js';
import { Kit } from './kit.js';
import { LOOK, shade } from './fighter.js';
import { drawFire, drawLeaves, finishFrame, makeLeaves, updateLeaves } from './paint.js';
import { CHAPTER, REGIONS } from './script.js';
import { bg } from './ui.js';
import { tr } from './lang.js';
/* The top-down world: painted maps built from a region spec, riding, collisions, NPCs, deer, camera,
   and the guiding star that points to the current objective. */

export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
export function polyDist(px, py, pts) {
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(px, py, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
  return d;
}
export function strokePoly(g, pts, w, col, alpha = 1) {
  g.globalAlpha = alpha; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.stroke(); g.globalAlpha = 1;
}
// points spaced evenly along a polyline
export function alongPoly(pts, step) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay);
    for (let d = 0; d < L; d += step) out.push([ax + (bx - ax) * d / L, ay + (by - ay) * d / L, Math.atan2(by - ay, bx - ax)]);
  }
  return out;
}

/* ---------- map painting ---------- */
export function paintPalm(g, cg, x, y, r, pal, R) {
  g.fillStyle = 'rgba(20,14,8,0.25)'; ell(g, x + r * 0.45, y + r * 0.4, r * 0.9, r * 0.7);
  g.fillStyle = pal.trunk; ell(g, x, y, 5, 5);
  const [dk, md, lt] = pal.tree, n = 7 + Math.floor(R() * 3), a0 = R() * TAU;
  cg.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = a0 + i * TAU / n + (R() - 0.5) * 0.3, L = r * (0.9 + R() * 0.35);
    const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L, mx = x + Math.cos(a + 0.18) * L * 0.55, my = y + Math.sin(a + 0.18) * L * 0.55;
    cg.strokeStyle = 'rgba(20,14,8,0.3)'; cg.lineWidth = 9; cg.beginPath(); cg.moveTo(x + 2, y + 3); cg.quadraticCurveTo(mx + 2, my + 3, ex + 2, ey + 3); cg.stroke();
    cg.strokeStyle = i % 2 ? dk : md; cg.lineWidth = 8; cg.beginPath(); cg.moveTo(x, y); cg.quadraticCurveTo(mx, my, ex, ey); cg.stroke();
    cg.strokeStyle = lt; cg.lineWidth = 1.5; cg.globalAlpha = 0.6; cg.beginPath(); cg.moveTo(x, y); cg.quadraticCurveTo(mx, my, ex, ey); cg.stroke(); cg.globalAlpha = 1;
  }
  cg.fillStyle = pal.trunk; ell(cg, x, y, 5, 5);
}
export function paintTree(g, cg, x, y, r, pal, R) {
  if (pal.palms && R() < pal.palms) return paintPalm(g, cg, x, y, r, pal, R);
  g.fillStyle = 'rgba(20,14,8,0.28)'; ell(g, x + r * 0.35, y + r * 0.35, r * 1.05, r * 0.9);
  g.fillStyle = pal.trunk; ell(g, x, y, 6, 6);
  const [dk, md, lt] = pal.tree;
  cg.fillStyle = 'rgba(20,14,8,0.35)'; ell(cg, x + 2, y + 3, r + 2, r + 1);
  cg.fillStyle = dk; ell(cg, x, y, r, r * 0.95);
  cg.fillStyle = md;
  for (let i = 0; i < 5; i++) { const a = R() * TAU, d = R() * r * 0.35; ell(cg, x + Math.cos(a) * d - r * 0.1, y + Math.sin(a) * d - r * 0.12, r * 0.55, r * 0.5); }
  cg.fillStyle = lt; cg.globalAlpha = 0.75;
  for (let i = 0; i < 3; i++) ell(cg, x - r * 0.3 + (R() - 0.5) * r * 0.3, y - r * 0.32 + (R() - 0.5) * r * 0.3, r * 0.28, r * 0.24);
  cg.globalAlpha = 1;
  cg.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const a = R() * TAU, d = R() * r * 0.9;
    cg.globalAlpha = 0.25; cg.strokeStyle = R() < 0.5 ? lt : dk; cg.lineWidth = 2 + R() * 3;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    cg.beginPath(); cg.moveTo(px, py); cg.lineTo(px + 6, py + 2); cg.stroke();
  }
  cg.globalAlpha = 1;
}
export function paintRock(g, x, y, r, pal) {
  g.fillStyle = 'rgba(20,14,8,0.3)'; ell(g, x + r * 0.3, y + r * 0.35, r, r * 0.8);
  g.fillStyle = pal.rockDark; ell(g, x, y, r, r * 0.82);
  g.fillStyle = pal.rock; ell(g, x - r * 0.15, y - r * 0.18, r * 0.78, r * 0.6);
  g.fillStyle = 'rgba(255,245,225,0.25)'; ell(g, x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.2);
}
export function paintTent(g, x, y, col) {
  g.fillStyle = 'rgba(20,14,8,0.3)'; ell(g, x + 12, y + 14, 50, 44);
  for (let i = 0; i < 12; i++) {
    const a0 = i * TAU / 12, a1 = (i + 1) * TAU / 12;
    g.fillStyle = i % 2 ? '#efe4cc' : col;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a0) * 46, y + Math.sin(a0) * 46); g.lineTo(x + Math.cos(a1) * 46, y + Math.sin(a1) * 46); g.closePath(); g.fill();
  }
  g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath();
  for (let i = 0; i <= 12; i++) { const a = i * TAU / 12; g.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); }
  g.stroke();
  g.fillStyle = '#d9a441'; ell(g, x, y, 6, 6);
}

export function paintDomeRoof(g, x, y, r, col, gold) {
  g.fillStyle = 'rgba(20,14,8,0.3)'; ell(g, x + r * 0.3, y + r * 0.3, r, r);
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  gr.addColorStop(0, '#fff4dc'); gr.addColorStop(0.35, col); gr.addColorStop(1, 'rgba(40,24,16,1)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
  g.fillStyle = gold || '#d9a441'; ell(g, x, y, Math.max(3, r * 0.12), Math.max(3, r * 0.12));
}
export function paintBuilding(g, x, y, w, h, pal) {
  g.fillStyle = 'rgba(20,14,8,0.35)'; g.fillRect(x + 14, y + 16, w, h);
  g.fillStyle = pal.wall || '#e8d6b4'; g.fillRect(x, y, w, h);
  g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(x, y, w, h);
  g.fillStyle = pal.wallDark || '#c9a878'; g.fillRect(x + 12, y + 12, w - 24, h - 24);
  g.strokeStyle = pal.trimCol || '#d9a441'; g.lineWidth = 3; g.strokeRect(x + 12, y + 12, w - 24, h - 24);
  g.fillStyle = 'rgba(255,240,210,0.15)'; g.fillRect(x + 12, y + 12, w - 24, (h - 24) * 0.4);
}
export function paintPool(g, x, y, w, h, pal) {
  g.fillStyle = pal.wall || '#e8d6b4'; g.fillRect(x - 10, y - 10, w + 20, h + 20);
  g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x - 10, y - 10, w + 20, h + 20);
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, pal.waterLight); gr.addColorStop(0.5, pal.water); gr.addColorStop(1, pal.waterLight);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.globalAlpha = 0.35; g.strokeStyle = '#ffffff'; g.lineWidth = 1.5;
  for (let i = 0; i < w * h / 1800; i++) { const px = x + 8 + Math.random() * (w - 30), py = y + 6 + Math.random() * (h - 12); g.beginPath(); g.moveTo(px, py); g.lineTo(px + 12, py); g.stroke(); }
  g.globalAlpha = 1;
}
export function paintBanner(g, x, y, col) {
  g.fillStyle = 'rgba(20,14,8,0.3)'; ell(g, x + 6, y + 6, 6, 4);
  g.fillStyle = '#3a2a1c'; ell(g, x, y, 4, 4);
  g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y - 8); g.lineTo(x + 20, y + 2); g.lineTo(x + 28, y + 10); g.closePath(); g.fill(); g.stroke();
}
export function paintBoat(g, x, y, a, col) {
  g.save(); g.translate(x, y); g.rotate(a || 0);
  g.fillStyle = 'rgba(20,14,8,0.25)'; ell(g, 4, 5, 34, 12);
  g.fillStyle = col || '#6a4428'; g.strokeStyle = INK; g.lineWidth = 2;
  g.beginPath(); g.moveTo(-32, 0); g.quadraticCurveTo(-20, -13, 30, -6); g.lineTo(36, 0); g.lineTo(30, 6); g.quadraticCurveTo(-20, 13, -32, 0); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#3a2414'; g.lineWidth = 2; for (let i = -18; i < 26; i += 11) { g.beginPath(); g.moveTo(i, -8); g.lineTo(i, 8); g.stroke(); }
  g.restore();
}

export function buildRegion(spec) {
  const { w, h, pal } = spec; const R = rng(spec.seed);
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ground = mk(), canopy = mk();
  const g = ground.getContext('2d'), cg = canopy.getContext('2d');
  const obstacles = [], rects = [], lights = [];
  g.fillStyle = pal.grass[0]; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const x = R() * w, y = R() * h, r = 100 + R() * 260;
    const bg = g.createRadialGradient(x, y, 0, x, y, r);
    bg.addColorStop(0, pal.grass[1 + Math.floor(R() * 2)]); bg.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 0.35; g.fillStyle = bg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalAlpha = 1; g.lineCap = 'round';
  const nStrokes = Math.floor(w * h / 420);
  for (let i = 0; i < nStrokes; i++) {
    const x = R() * w, y = R() * h, a = (R() - 0.5) * 1.2, len = 6 + R() * 14;
    g.globalAlpha = 0.08 + R() * 0.14; g.strokeStyle = R() < 0.5 ? pal.light : pal.dark; g.lineWidth = 2 + R() * 3;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  g.globalAlpha = 1;
  if (pal.flowers) for (let i = 0; i < w * h / 6000; i++) { g.fillStyle = pal.flowers[Math.floor(R() * pal.flowers.length)]; g.globalAlpha = 0.7; ell(g, R() * w, R() * h, 2, 2); }
  g.globalAlpha = 1;
  // sand: beaches and dry riverbeds, laid under paths and water
  for (const sd of spec.sand || []) {
    strokePoly(g, sd.pts, sd.w + 40, pal.sandDark || '#b89a6a', 0.5);
    strokePoly(g, sd.pts, sd.w, pal.sand || '#e0c896');
    for (const [x, y] of alongPoly(sd.pts, 6)) { g.globalAlpha = 0.18; g.fillStyle = R() < 0.5 ? '#fff4dc' : (pal.sandDark || '#b89a6a'); ell(g, x + (R() - 0.5) * sd.w, y + (R() - 0.5) * sd.w * 0.6, 2 + R() * 3, 1.5); }
    g.globalAlpha = 1;
  }
  // paths
  for (const pts of spec.paths || []) {
    strokePoly(g, pts, 54, pal.pathDark, 0.6);
    strokePoly(g, pts, 42, pal.path);
    for (const [x, y] of alongPoly(pts, 7)) {
      g.globalAlpha = 0.15 + R() * 0.15; g.strokeStyle = R() < 0.5 ? pal.light : pal.pathDark; g.lineWidth = 2 + R() * 3;
      const ox = (R() - 0.5) * 36, oy = (R() - 0.5) * 36;
      g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + 8, y + oy + 1); g.stroke();
    }
    g.globalAlpha = 1;
  }
  // water
  for (const wt of spec.water || []) {
    strokePoly(g, wt.pts, wt.w + 22, pal.bank);
    strokePoly(g, wt.pts, wt.w, pal.water);
    strokePoly(g, wt.pts, wt.w * 0.45, pal.waterLight, 0.35);
    for (const f of wt.fords || []) {
      g.fillStyle = pal.shallow; g.globalAlpha = 0.85; ell(g, f[0], f[1], f[2], f[2] * 0.75); g.globalAlpha = 1;
      for (let i = 0; i < 12; i++) { const a = R() * TAU, d = R() * f[2] * 0.8; paintRock(g, f[0] + Math.cos(a) * d, f[1] + Math.sin(a) * d * 0.7, 4 + R() * 5, pal); }
    }
    for (const [x, y, a] of alongPoly(wt.pts, 14)) {
      g.globalAlpha = 0.35; g.strokeStyle = pal.waterLight; g.lineWidth = 2;
      const o = (R() - 0.5) * wt.w * 0.7, nx = -Math.sin(a) * o, ny = Math.cos(a) * o;
      g.beginPath(); g.moveTo(x + nx, y + ny); g.lineTo(x + nx + Math.cos(a) * 12, y + ny + Math.sin(a) * 12); g.stroke();
    }
    g.globalAlpha = 1;
  }
  // cliffs
  for (const cl of spec.cliffs || []) {
    if (cl.wall) {
      strokePoly(g, cl.pts, cl.w + 14, 'rgba(20,14,8,0.35)');
      strokePoly(g, cl.pts, cl.w + 4, INK);
      strokePoly(g, cl.pts, cl.w, pal.wall || '#e8d6b4');
      strokePoly(g, cl.pts, cl.w * 0.35, pal.wallDark || '#c9a878');
      for (const [x, y, a] of alongPoly(cl.pts, 26)) { g.fillStyle = pal.trimCol || '#d9a441'; ell(g, x, y, 3, 3); }
      continue;
    }
    strokePoly(g, cl.pts, cl.w + 30, 'rgba(20,14,8,0.35)');
    strokePoly(g, cl.pts, cl.w + 8, pal.rockDark);
    strokePoly(g, cl.pts, cl.w - 10, pal.rock);
    for (const [x, y, a] of alongPoly(cl.pts, 16)) {
      const o = (R() - 0.5) * cl.w * 0.8;
      paintRock(g, x - Math.sin(a) * o, y + Math.cos(a) * o, 10 + R() * 18, pal);
    }
  }
  // props drawn into the ground layer
  const fires = [];
  for (const p of spec.props || []) {
    if (p.type === 'tent') { paintTent(g, p.x, p.y, p.col || '#8e2b22'); obstacles.push({ x: p.x, y: p.y, r: 44 }); }
    else if (p.type === 'fire') {
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9; paintRock(g, p.x + Math.cos(a) * 18, p.y + Math.sin(a) * 18, 5, pal); }
      g.fillStyle = '#2a1a10'; ell(g, p.x, p.y, 13, 11); fires.push(p); lights.push({ x: p.x, y: p.y, r: 240 }); obstacles.push({ x: p.x, y: p.y, r: 20 });
    }
    else if (p.type === 'rock') { paintRock(g, p.x, p.y, p.r, pal); obstacles.push({ x: p.x, y: p.y, r: p.r * 0.85 }); }
    else if (p.type === 'rocks') {
      for (let i = 0; i < p.n; i++) { const a = R() * TAU, d = R() * p.r, rr = 10 + R() * 16, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; paintRock(g, x, y, rr, pal); obstacles.push({ x, y, r: rr * 0.8 }); }
    }
    else if (p.type === 'bedroll') { g.fillStyle = p.col || '#8a6a44'; g.save(); g.translate(p.x, p.y); g.rotate(p.a || 0); g.fillRect(-18, -8, 36, 16); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(-18, -8, 36, 16); g.restore(); }
    else if (p.type === 'cave') {
      g.fillStyle = '#050303'; ell(g, p.x, p.y, 58, 34);
      const fg = g.createRadialGradient(p.x, p.y, 4, p.x, p.y, 70); fg.addColorStop(0, 'rgba(255,140,60,0.4)'); fg.addColorStop(1, 'rgba(255,140,60,0)');
      g.fillStyle = fg; g.fillRect(p.x - 70, p.y - 70, 140, 140);
      obstacles.push({ x: p.x, y: p.y - 10, r: 40 });
    }
    else if (p.type === 'vista') {
      g.fillStyle = 'rgba(20,14,8,0.3)'; ell(g, p.x + 10, p.y + 12, 90, 50);
      g.fillStyle = pal.rock; ell(g, p.x, p.y, 86, 46);
      g.fillStyle = 'rgba(255,245,225,0.18)'; ell(g, p.x - 20, p.y - 14, 50, 20);
      for (let i = 0; i < 4; i++) paintRock(g, p.x + 40, p.y - 10 - i * 7, 9 - i * 1.6, pal);
    }
    else if (p.type === 'building') { paintBuilding(g, p.x, p.y, p.w, p.h, p.wall ? { ...pal, wall: p.wall, wallDark: p.wallDark || pal.wallDark, trimCol: p.trim || pal.trimCol } : pal); rects.push({ x: p.x, y: p.y, w: p.w, h: p.h }); (p.domes || []).forEach(d => paintDomeRoof(g, d[0], d[1], d[2], pal.dome || '#e9dcc0')); }
    else if (p.type === 'pavilion') {
      g.fillStyle = 'rgba(20,14,8,0.3)'; ell(g, p.x + 14, p.y + 14, 62, 62);
      g.fillStyle = pal.wall || '#e8d6b4'; g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath();
      for (let i = 0; i <= 8; i++) { const a = i * TAU / 8 + TAU / 16; g.lineTo(p.x + Math.cos(a) * 58, p.y + Math.sin(a) * 58); } g.fill(); g.stroke();
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + TAU / 16; g.fillStyle = pal.trimCol || '#d9a441'; ell(g, p.x + Math.cos(a) * 52, p.y + Math.sin(a) * 52, 5, 5); }
      paintDomeRoof(g, p.x, p.y, 40, p.col || '#c86a6a');
      obstacles.push({ x: p.x, y: p.y, r: 54 });
    }
    else if (p.type === 'pool') { paintPool(g, p.x, p.y, p.w, p.h, pal); rects.push({ x: p.x - 6, y: p.y - 6, w: p.w + 12, h: p.h + 12 }); }
    else if (p.type === 'fountain') {
      g.fillStyle = 'rgba(20,14,8,0.3)'; ell(g, p.x + 8, p.y + 8, 40, 40);
      g.fillStyle = pal.wall || '#e8d6b4'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 38, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = pal.water; g.beginPath(); g.arc(p.x, p.y, 30, 0, TAU); g.fill();
      g.fillStyle = pal.waterLight; ell(g, p.x, p.y, 10, 10); g.fillStyle = '#ffffff'; g.globalAlpha = 0.6; ell(g, p.x, p.y, 4, 4); g.globalAlpha = 1;
      obstacles.push({ x: p.x, y: p.y, r: 36 });
    }
    else if (p.type === 'banner') paintBanner(g, p.x, p.y, p.col || '#8e2b22');
    else if (p.type === 'boat') paintBoat(g, p.x, p.y, p.a, p.col);
    else if (p.type === 'bigtent') {
      g.fillStyle = 'rgba(20,14,8,0.3)'; ell(g, p.x + 16, p.y + 18, 80, 72);
      for (let i = 0; i < 16; i++) { const a0 = i * TAU / 16, a1 = (i + 1) * TAU / 16; g.fillStyle = i % 2 ? '#efe4cc' : (p.col || '#2f6a4a'); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(a0) * 74, p.y + Math.sin(a0) * 74); g.lineTo(p.x + Math.cos(a1) * 74, p.y + Math.sin(a1) * 74); g.closePath(); g.fill(); }
      g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 74, 0, TAU); g.stroke();
      g.fillStyle = '#d9a441'; ell(g, p.x, p.y, 9, 9);
      obstacles.push({ x: p.x, y: p.y, r: 70 });
    }
    else if (p.type === 'lantern') {
      g.fillStyle = 'rgba(20,14,8,0.3)'; ell(g, p.x + 4, p.y + 4, 6, 4); g.fillStyle = '#3a2a1c'; ell(g, p.x, p.y, 4, 4);
      lights.push({ x: p.x, y: p.y, r: p.r || 150 }); obstacles.push({ x: p.x, y: p.y, r: 6 });
    }
    else if (p.type === 'reeds') {
      // a bed of reeds seen from above: tufts of pale stalks, some with brown heads; they do not block the way
      g.lineCap = 'round';
      for (let i = 0; i < (p.n || 140); i++) {
        const a = R() * TAU, d = Math.sqrt(R()) * p.r, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * (p.squash || 0.7);
        for (let k = 0; k < 4; k++) { const b = -1.9 + (R() - 0.5) * 1.4, L = 8 + R() * 10; g.globalAlpha = 0.6 + R() * 0.4; g.strokeStyle = ['#c8b878', '#a8a05a', '#8a8a4a', '#d8c88a'][Math.floor(R() * 4)]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * L, y + Math.sin(b) * L); g.stroke(); }
        if (R() < 0.15) { g.fillStyle = '#6a4a2a'; ell(g, x + 2, y - 12, 2, 4); }
      }
      g.globalAlpha = 1;
    }
    else if (p.type === 'flowers') { for (let i = 0; i < 60; i++) { g.fillStyle = pal.flowers[Math.floor(R() * pal.flowers.length)]; const a = R() * TAU, d = R() * p.r; ell(g, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 2.5, 2.5); } }
  }
  // trees: scattered, avoiding paths, water, cliffs and clearings
  const trees = [];
  const free = (x, y, r) => {
    if (x < 20 || y < 20 || x > w - 20 || y > h - 20) return false;
    for (const pts of spec.paths || []) if (polyDist(x, y, pts) < 52 + r * 0.4) return false;
    for (const wt of spec.water || []) if (polyDist(x, y, wt.pts) < wt.w / 2 + 34) return false;
    for (const cl of spec.cliffs || []) if (polyDist(x, y, cl.pts) < cl.w / 2 + 28) return false;
    for (const c of spec.clear || []) if (Math.hypot(x - c[0], y - c[1]) < c[2]) return false;
    for (const o of obstacles) if (Math.hypot(x - o.x, y - o.y) < o.r + r) return false;
    for (const q of rects) if (x > q.x - r - 10 && x < q.x + q.w + r + 10 && y > q.y - r - 10 && y < q.y + q.h + r + 10) return false;
    for (const t of trees) if (Math.hypot(x - t.x, y - t.y) < (t.r + r) * 0.75) return false;
    return true;
  };
  for (let side = 0; side < 4; side++) {
    const len = side % 2 ? h : w;
    for (let d = 0; d < len; d += 34) {
      const r = 26 + R() * 16, inset = 10 + R() * 50;
      const x = side === 0 ? d : side === 1 ? w - inset : side === 2 ? d : inset;
      const y = side === 0 ? inset : side === 1 ? d : side === 2 ? h - inset : d;
      let ok = true;
      for (const wt of spec.water || []) if (polyDist(x, y, wt.pts) < wt.w / 2 + 20) ok = false;
      for (const pts of spec.paths || []) if (polyDist(x, y, pts) < 40) ok = false;
      for (const q of rects) if (x > q.x - 40 && x < q.x + q.w + 40 && y > q.y - 40 && y < q.y + q.h + 40) ok = false;
      if (spec.noBorder && spec.noBorder.includes(side)) ok = false;
      if (ok) trees.push({ x, y, r });
    }
  }
  let tries = 0, interior = 0;
  while (interior < (spec.trees || 120) && tries < 9000) {
    tries++;
    const r = 22 + R() * 22, x = R() * w, y = R() * h;
    if (free(x, y, r)) { trees.push({ x, y, r }); interior++; }
  }
  for (const c of spec.groves || []) for (let i = 0; i < c[3]; i++) {
    const r = 24 + R() * 18, a = R() * TAU, d = R() * c[2], x = c[0] + Math.cos(a) * d, y = c[1] + Math.sin(a) * d;
    if (free(x, y, r)) trees.push({ x, y, r });
  }
  trees.sort((a, b) => a.y - b.y);
  for (const t of trees) { paintTree(g, cg, t.x, t.y, t.r, pal, R); obstacles.push({ x: t.x, y: t.y, r: 12 }); }
  return { spec, ground, canopy, obstacles, rects, fires, lights, w, h };
}

/* ---------- top-down figures ----------
   Seen from above, lit from the upper left like the trees: each shape gets a lit side and a shaded side. */
function topFill(col, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.15);
  g.addColorStop(0, shade(col, 0.2)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, -0.38));
  return g;
}
export function drawHorseTop(col, gait, moving, L) {
  const a = moving ? Math.sin(gait) : 0, b = moving ? Math.cos(gait) : 0, mane = shade(col, -0.62);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // hooves striding out from under the body
  ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
  for (const [x, y, k] of [[17, -7, a], [17, 7, -a], [-15, -7, -b], [-15, 7, b]]) {
    ctx.fillStyle = shade(col, -0.3); ctx.beginPath(); ctx.ellipse(x + k * 7, y * 1.32, 4.6, 3.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a1e16'; ell(ctx, x + k * 7 + 2.6, y * 1.32, 1.6, 2);
  }
  // the tail streams behind
  const tw = Math.sin(gait * 0.5) * (moving ? 6 : 2);
  ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.quadraticCurveTo(-34, tw, -42, tw * 1.3 + 2); ctx.stroke();
  ctx.strokeStyle = mane; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.quadraticCurveTo(-34, tw, -42, tw * 1.3 + 2); ctx.stroke();
  // neck and head
  const head = () => {
    ctx.beginPath(); ctx.moveTo(12, -8.5);
    ctx.quadraticCurveTo(28, -8, 34, -5.5); ctx.quadraticCurveTo(46, -5, 47, 0); ctx.quadraticCurveTo(46, 5, 34, 5.5);
    ctx.quadraticCurveTo(28, 8, 12, 8.5); ctx.closePath();
  };
  ctx.fillStyle = topFill(col, 30, 0, 14); head(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; head(); ctx.stroke();
  ctx.fillStyle = shade(col, -0.2); ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(33, s * 3); ctx.lineTo(29, s * 7.5); ctx.lineTo(35.5, s * 5.5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#20160f'; ell(ctx, 44.5, -2.6, 1.3, 1); ell(ctx, 44.5, 2.6, 1.3, 1);
  // the body: a barrel with shoulders and haunches
  const body = () => {
    ctx.beginPath(); ctx.moveTo(22, 0);
    ctx.bezierCurveTo(23, -12, 9, -13, 0, -11.2); ctx.bezierCurveTo(-11, -13.4, -27, -12.6, -27, 0);
    ctx.bezierCurveTo(-27, 12.6, -11, 13.4, 0, 11.2); ctx.bezierCurveTo(9, 13, 23, 12, 22, 0); ctx.closePath();
  };
  ctx.fillStyle = topFill(col, 0, 0, 26); body(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; body(); ctx.stroke();
  // the mane along the top of the neck
  ctx.strokeStyle = mane; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(32, 0); ctx.stroke();
  ctx.lineWidth = 1.2; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(13 + i * 3.4, 0); ctx.lineTo(11 + i * 3.4, (i % 2 ? 3 : -3) + Math.sin(gait + i) * 0.8); ctx.stroke(); }
  // a saddle cloth with a border, and the saddle
  const cloth = (L && L.sash) || '#8e2b22', trim = (L && L.trim) || '#d9a441';
  ctx.fillStyle = cloth; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(-14, -12.5, 22, 25, 5); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = trim; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.roundRect(-12, -10.5, 18, 21, 4); ctx.stroke();
  ctx.fillStyle = '#4a2e1a'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(-3, 0, 8, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
}
// a lion or panther seen from above: body, head, tail; pose 'lie' for one that is dead
export function drawCatTop(L, e, t) {
  const dead = e.pose === 'lie', g = e.gait || 0, sw = e.moving ? Math.sin(g * 1.6) : 0;
  ctx.fillStyle = 'rgba(20,14,8,0.28)'; ell(ctx, 4, 6, 30, 15);
  ctx.rotate(e.ang || 0);
  if (dead) ctx.rotate(0.3);
  ctx.strokeStyle = L.furDark; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(-34, dead ? 8 : Math.sin(t * 3 + (e.x || 0)) * 8, -44, dead ? 14 : Math.sin(t * 3 + 1 + (e.x || 0)) * 10); ctx.stroke();
  ctx.fillStyle = L.fur; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  for (const [lx, ly, k] of [[14, -9, 1], [14, 9, -1], [-14, -9, -1], [-14, 9, 1]]) { ctx.beginPath(); ctx.ellipse(lx + (dead ? 0 : sw * 4 * k), ly * (dead ? 1.5 : 1), 6, 3.5, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = topFill(L.fur, 0, 0, 25); ctx.beginPath(); ctx.ellipse(0, 0, 25, 11, 0, 0, TAU); ctx.fill(); ctx.stroke();
  if (L.spots) { ctx.fillStyle = L.spots; for (const [x, y] of [[-14, -4], [-8, 5], [-2, -6], [5, 3], [11, -4], [-17, 4], [0, 7]]) ell(ctx, x, y, 2, 1.6); }
  if (L.mane) { ctx.fillStyle = topFill(L.mane, 22, 0, 13); ctx.beginPath(); ctx.arc(22, 0, 13, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = topFill(L.fur, 27, 0, 9); ctx.beginPath(); ctx.ellipse(27, 0, 9, 8, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = L.furDark; ell(ctx, 24, -7, 3, 2.5); ell(ctx, 24, 7, 3, 2.5);
  ctx.fillStyle = '#2a1a0c'; ell(ctx, 35, 0, 2, 2);
  if (dead) { ctx.fillStyle = 'rgba(120,20,16,0.55)'; ell(ctx, 6, 14, 16, 7); }
}
// a head seen from above, with whatever it wears
function headTop(L, x, y) {
  const hat = L.hat;
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  if (L.longHair) { ctx.fillStyle = L.hair; ell(ctx, x - 6, y, 7.5, 6.5); }
  ctx.fillStyle = topFill(L.skin, x, y, 7); ctx.beginPath(); ctx.arc(x + 1.5, y, 6.6, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = shade(L.skin, -0.2); ell(ctx, x + 7.5, y, 1.8, 1.6);   // the nose, pointing the way he faces
  if (hat === 'helm') {
    ctx.fillStyle = topFill('#8a8f96', x, y, 7); ctx.beginPath(); ctx.arc(x, y, 6.8, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8ecf0'; ell(ctx, x - 1.5, y - 1.5, 1.6, 1.6);
    if (L.plume) { ctx.fillStyle = L.plume; ctx.beginPath(); ctx.ellipse(x - 6, y, 6, 2, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  } else if (hat === 'cap') { ctx.fillStyle = topFill(L.capCol || '#2a211b', x, y, 7); ctx.beginPath(); ctx.arc(x - 0.5, y, 6.6, 0, TAU); ctx.fill(); ctx.stroke(); }
  else if (hat === 'panther') {
    ctx.fillStyle = topFill(L.spots ? L.cloth : '#c8953f', x, y, 7); ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a2410'; ell(ctx, x - 2, y - 2.5, 1.5, 1.1); ell(ctx, x + 2.5, y + 2.5, 1.5, 1.1); ell(ctx, x - 3, y + 3, 1.2, 1);
  } else if (hat === 'turban') {
    const col = L.turban || '#f0e6d0';
    ctx.fillStyle = topFill(col, x, y, 8); ctx.beginPath(); ctx.arc(x, y, 7.6, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = shade(col, -0.35); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x, y, 4.6, 0.4, 4.4); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 2.2, 2, 6); ctx.stroke();
    ctx.fillStyle = L.trim; ctx.strokeStyle = INK; ctx.lineWidth = 1; ell(ctx, x + 4, y, 1.8, 1.8);
    if (L.plume) { ctx.fillStyle = L.plume; ctx.beginPath(); ctx.ellipse(x + 2, y - 3.5, 5, 1.8, -0.5, 0, TAU); ctx.fill(); ctx.stroke(); }
  } else if (hat === 'veil') {
    ctx.fillStyle = topFill(L.veil || '#f2ecde', x - 3, y, 10); ctx.beginPath(); ctx.ellipse(x - 4, y, 10, 8, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (hat === 'scarf') { ctx.fillStyle = topFill(L.scarf || '#5a3a28', x, y, 7); ctx.beginPath(); ctx.arc(x - 1, y, 6.6, 0, TAU); ctx.fill(); ctx.stroke(); }
  else if (!L.longHair) { ctx.fillStyle = L.hair; ctx.beginPath(); ctx.arc(x - 0.5, y, 6, Math.PI * 0.45, Math.PI * 1.55); ctx.closePath(); ctx.fill(); }
  if (L.crown) {
    ctx.fillStyle = '#e3b85a'; ctx.strokeStyle = INK; ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) { const q = i * TAU / 6; ctx.beginPath(); ctx.arc(x + Math.cos(q) * 4.6, y + Math.sin(q) * 4.6, 1.8, 0, TAU); ctx.fill(); ctx.stroke(); }
  }
}
export function drawPersonTop(e, sx, sy, t) {
  const L = e.look;
  ctx.save(); ctx.translate(sx, sy); ctx.globalAlpha = e.alpha == null ? 1 : e.alpha;
  if (L.beast) { drawCatTop(L, e, t); ctx.restore(); return; }
  ctx.scale(1.12, 1.12);
  const sh = ctx.createRadialGradient(5, 7, 2, 5, 7, e.mounted ? 34 : 15);
  sh.addColorStop(0, 'rgba(20,14,8,0.4)'); sh.addColorStop(1, 'rgba(20,14,8,0)');
  ctx.fillStyle = sh; if (e.mounted) ell(ctx, 6, 7, 36, 18); else ell(ctx, 4, 5, 16, 13);
  ctx.rotate(e.ang || 0);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (e.mounted) drawHorseTop(e.horse || L.horse || '#7a5030', e.gait || 0, e.moving, L);
  if (e.riderless) { ctx.restore(); return; }
  const bx = e.mounted ? -3 : 0;
  if (e.pose === 'lie') {
    ctx.fillStyle = topFill(L.cloth, 0, 0, 20); ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, 20, 9, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = topFill(L.skin, 23, 0, 7); ctx.beginPath(); ctx.arc(23, 0, 7, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#efe4cc'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(4, 8); ctx.stroke();
    ctx.restore(); return;
  }
  const g = e.gait || 0, walking = e.moving && !e.mounted, step = walking ? Math.sin(g * 1.5) : 0;
  // feet stepping out under the coat
  if (!e.mounted) {
    ctx.fillStyle = L.boots || '#2a1e16'; ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(3 + step * 7, -5, 4.5, 2.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(3 - step * 7, 5, 4.5, 2.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (L.cape) {
    const sway = Math.sin(t * 2.5 + (e.x || 0)) * 3 + (e.moving ? 6 : 0);
    ctx.fillStyle = topFill(L.cape, bx - 10, 0, 16); ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(bx - 1, -12); ctx.quadraticCurveTo(bx - 18 - sway, -9, bx - 24 - sway, 0); ctx.quadraticCurveTo(bx - 18 - sway, 9, bx - 1, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (L.panther) { ctx.fillStyle = '#3a2410'; for (let i = 0; i < 5; i++) ell(ctx, bx - 8 - i * 2.5, -5 + i * 2.5, 1.6, 1.2); }
  }
  // the coat's skirt spreads round a walker (a gown wider still)
  if (!e.mounted && (L.dress || (L.coat || 0) > 0.4)) {
    const r = L.dress ? 14 : 11;
    ctx.fillStyle = topFill(L.cloth, bx - 2, 0, r); ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(bx - 2, 0, r, r + 1, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }
  // a sword at the hip
  if (!L.noSword && !e.mounted) { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx - 2, 13); ctx.quadraticCurveTo(bx - 10, 16.5, bx - 19, 15); ctx.stroke(); ctx.strokeStyle = '#c8ccd0'; ctx.lineWidth = 2; ctx.stroke(); }
  // arms: holding the reins on horseback, swinging on foot
  const armSw = walking ? step * 4 : 0;
  const hands = e.mounted ? [[bx + 13, -5], [bx + 13, 5]] : [[bx + 7 - armSw, -14], [bx + 7 + armSw, 14]];
  for (const [i, [hx, hy]] of hands.entries()) {
    const sy2 = i ? 9 : -9;
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(bx + 1, sy2); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = i ? L.cloth : L.clothDark; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.moveTo(bx + 1, sy2); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = L.skin; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hx, hy, 2.6, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (e.mounted) { ctx.strokeStyle = '#3a2416'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(bx + 13, -5); ctx.lineTo(42, -3.5); ctx.moveTo(bx + 13, 5); ctx.lineTo(42, 3.5); ctx.stroke(); }
  // shoulders and back
  const bob = walking ? step * 0.8 : 0;
  ctx.fillStyle = topFill(L.cloth, bx, 0, 14); ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(bx + bob, 0, 8.5, 14, 0, 0, TAU); ctx.fill(); ctx.stroke();
  if (L.mail) { ctx.strokeStyle = L.clothDark; ctx.lineWidth = 0.8; for (let yy = -10; yy <= 10; yy += 3.5) { ctx.beginPath(); ctx.moveTo(bx - 6, yy); ctx.lineTo(bx + 6, yy); ctx.stroke(); } }
  if (L.spots) { ctx.fillStyle = L.spots; for (const [sx2, sy2] of [[-4, -8], [2, -5], [-3, 3], [3, 8], [-5, 9], [4, -11]]) ell(ctx, bx + sx2 + bob, sy2, 1.6, 1.3); }
  if (L.sash) { ctx.fillStyle = L.sash; ctx.fillRect(bx - 1.5 + bob, -12.5, 3.5, 25); }
  headTop(L, bx + 1 + bob, 0);
  ctx.restore();
}
export function drawDeer(d) {
  ctx.save(); ctx.translate(d.x, d.y); ctx.fillStyle = 'rgba(20,14,8,0.25)'; ell(ctx, 3, 4, 15, 8);
  ctx.rotate(d.ang);
  ctx.fillStyle = '#8a6038'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(0, 0, 13, 6, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(14, 0, 5, 3.4, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2e8d8'; ell(ctx, -12, 0, 2.5, 2);
  if (d.antlers) { ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(15, -2); ctx.lineTo(13, -9); ctx.lineTo(10, -11); ctx.moveTo(15, 2); ctx.lineTo(13, 9); ctx.lineTo(10, 11); ctx.stroke(); }
  ctx.restore();
}

/* ---------- the world ---------- */
export const World = {
  regions: {}, region: null, key: null,
  player: { x: 0, y: 0, ang: 0, vx: 0, vy: 0, mounted: true, gait: 0, moving: false, look: null /* dressed on entering a region */, alpha: 1 },
  npcs: [], deer: [], cam: { x: 0, y: 0 }, focus: null, t: 0, leaves: [], hoofT: 0, near: null, spotted: null, dark: null,

  load(key, spawn) {
    const spec = REGIONS[key];
    const id = CHAPTER.num + '/' + key;   // two chapters may use the same region name
    if (!this.regions[id]) this.regions[id] = buildRegion(spec);
    this.region = this.regions[id]; this.key = key;
    this.npcs = []; this.focus = null;
    this.player.x = spawn[0]; this.player.y = spawn[1]; this.player.ang = spawn[2] || 0; this.player.vx = this.player.vy = 0;
    this.player.mounted = !spec.onFoot; this.player.alpha = 1; this.spotted = null;
    this.player.look = Kit.look(CHAPTER.hero.name, spec.heroLook || CHAPTER.hero.look) || LOOK.avtandil;   // a region may dress the hero differently; his gear dresses him too (kit.js)
    this.deer = [];
    for (const d of spec.deer || []) this.deer.push({ x: d[0], y: d[1], ang: Math.random() * TAU, flee: 0, antlers: Math.random() < 0.4, home: [d[0], d[1]], t: Math.random() * 4 });
    this.leaves = makeLeaves(spec.pal.leafN || 24);
    this.snapCam();
    Music.set(spec.pal.mood);
  },
  addNpc(o) { const n = { ang: 0, visible: true, alpha: 1, mounted: false, gait: 0, moving: false, pose: 'stand', ...o }; n.look = typeof o.look === 'string' ? LOOK[o.look] : o.look; this.npcs.push(n); return n; },
  npc(id) { return this.npcs.find(n => n.id === id); },
  snapCam() { const t = this.camTarget(); this.cam.x = t.x; this.cam.y = t.y; },
  camTarget() {
    const f = this.focus || this.player;
    return { x: clamp(f.x - W / 2, 0, this.region.w - W), y: clamp(f.y - H / 2, 0, this.region.h - H) };
  },
  blocked(x, y, r, self) {
    const R = this.region, s = R.spec;
    if (x < r + 20 || y < r + 20 || x > R.w - r - 20 || y > R.h - r - 20) return true;
    for (const o of R.obstacles) { const dx = x - o.x, dy = y - o.y, rr = o.r + r; if (dx * dx + dy * dy < rr * rr) return true; }
    for (const q of R.rects) if (x > q.x - r && x < q.x + q.w + r && y > q.y - r && y < q.y + q.h + r) return true;
    for (const wt of s.water || []) {
      if (polyDist(x, y, wt.pts) < wt.w / 2 + r - 8) {
        if (!(wt.fords || []).some(f => Math.hypot(x - f[0], y - f[1]) < f[2])) return true;
      }
    }
    for (const cl of s.cliffs || []) if (polyDist(x, y, cl.pts) < cl.w / 2 + r) return true;
    for (const n of this.npcs) if (n !== self && n.visible && !n.spot && !n.ghost && Math.hypot(x - n.x, y - n.y) < r + (n.mounted ? 22 : 14)) return true;
    return false;
  },
  moveToward(e, x, y, speed, dt) {
    const dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy);
    if (d < 4) { e.x = x; e.y = y; e.moving = false; return true; }
    const step = Math.min(d, speed * dt);
    e.x += dx / d * step; e.y += dy / d * step;
    const a = Math.atan2(dy, dx); let da = a - e.ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    e.ang += da * Math.min(1, dt * 10); e.moving = true; e.gait += dt * speed * (e.mounted ? 0.06 : 0.09);
    return false;
  },
  face(e, tx, ty) { e.ang = Math.atan2(ty - e.y, tx - e.x); },
  // night stealth helpers: lantern light, how far a guard sees, and what blocks his sight (tents and walls)
  isLit(x, y) { return this.region.lights.some(l => Math.hypot(x - l.x, y - l.y) < l.r * 0.55); },
  sightRange(n, creeping, lit) { return (n.cone || 170) * (creeping ? 0.7 : 1) * (lit ? 1.3 : 1); },
  sightClear(ax, ay, bx, by) { return this.rayLen(ax, ay, Math.atan2(by - ay, bx - ax), Math.hypot(bx - ax, by - ay)) >= Math.hypot(bx - ax, by - ay) - 1; },
  rayLen(ax, ay, ang, max) {
    const R = this.region, ux = Math.cos(ang), uy = Math.sin(ang); let best = max;
    for (const o of R.obstacles) {
      if (o.r < 30) continue;
      const r = o.r * 0.85, fx = o.x - ax, fy = o.y - ay, t = fx * ux + fy * uy;
      if (t < 0) continue;
      const d2 = fx * fx + fy * fy - t * t; if (d2 > r * r) continue;
      best = Math.min(best, Math.max(0, t - Math.sqrt(r * r - d2)));
    }
    for (const q of R.rects) for (let k = 8; k < best; k += 8) {
      const x = ax + ux * k, y = ay + uy * k;
      if (x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h) { best = k; break; }
    }
    for (const cl of R.spec.cliffs || []) if (cl.wall) for (let k = 8; k < best; k += 8) {
      if (polyDist(ax + ux * k, ay + uy * k, cl.pts) < cl.w / 2) { best = k; break; }
    }
    return best;
  },

  update(dt, control) {
    this.t += dt;
    const p = this.player;
    if (control) {
      let ix = 0, iy = 0;
      if (down['a'] || down['arrowleft']) ix -= 1; if (down['d'] || down['arrowright']) ix += 1;
      if (down['w'] || down['arrowup']) iy -= 1; if (down['s'] || down['arrowdown']) iy += 1;
      const len = Math.hypot(ix, iy) || 1; ix /= len; iy /= len;
      const gallop = down['shift'] && p.mounted;
      const sp = p.mounted ? (gallop ? 340 : 200) : (down['shift'] ? 70 : 125);
      const k = 1 - Math.exp(-dt * 7);
      p.vx = lerp(p.vx, ix * sp, k); p.vy = lerp(p.vy, iy * sp, k);
      const r = 18;
      const nx = p.x + p.vx * dt; if (!this.blocked(nx, p.y, r)) p.x = nx; else p.vx *= 0.3;
      const ny = p.y + p.vy * dt; if (!this.blocked(p.x, ny, r)) p.y = ny; else p.vy *= 0.3;
      const spd = Math.hypot(p.vx, p.vy);
      p.moving = spd > 20;
      if (p.moving) {
        const a = Math.atan2(p.vy, p.vx); let da = a - p.ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        p.ang += da * Math.min(1, dt * 9);
        p.gait += dt * spd * 0.055;
        this.hoofT -= dt;
        if (this.hoofT <= 0 && p.mounted) { sfx('hoof'); this.hoofT = gallop ? 0.13 : 0.24; }
      }
      // what can be interacted with
      this.near = null; let best = 90;
      for (const n of this.npcs) {
        if (!n.visible || !n.talk) continue;
        const d = Math.hypot(n.x - p.x, n.y - p.y);
        if (d < (n.reach || best)) { best = d; this.near = n; }
      }
      // guards walk their rounds and watch a cone in front of them. Being seen fills a guard's alarm: past a
      // third he stops and turns toward you, and when it is full he raises the cry (World.spotted). Tents block
      // sight, lantern light carries it further, creeping (Shift) shortens it. World.grace pauses all of this.
      const creeping = !!down['shift'], lit = this.isLit(p.x, p.y);
      this.grace = Math.max(0, (this.grace || 0) - dt);
      for (const n of this.npcs) {
        if (!n.patrol || !n.visible) continue;
        n.pi = (n.pi || 0) % n.patrol.length; n.waitT = n.waitT || 0; n.alert = n.alert || 0;
        const dx = p.x - n.x, dy = p.y - n.y, d = Math.hypot(dx, dy);
        if (n.alert > 0.35) {
          n.moving = false;
          let dd = Math.atan2(dy, dx) - n.ang; while (dd > Math.PI) dd -= TAU; while (dd < -Math.PI) dd += TAU;
          n.ang += clamp(dd, -2.4 * dt, 2.4 * dt);
        } else if (n.waitT > 0) { n.waitT -= dt; n.moving = false; n.ang += Math.sin(this.t * 1.3 + n.x) * dt * 0.8; }
        else { const [tx, ty] = n.patrol[n.pi]; if (this.moveToward(n, tx, ty, n.speed || 55, dt)) { n.pi = (n.pi + 1) % n.patrol.length; n.waitT = n.wait || 1.2; } }
        let da = Math.atan2(dy, dx) - n.ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        const range = this.sightRange(n, creeping, lit);
        const seen = this.grace <= 0 && (d < 38 || (d < range && Math.abs(da) < 0.55 && this.sightClear(n.x, n.y, p.x, p.y)));
        if (seen) n.alert += dt * (d < 38 ? 9 : (1.1 + 2.2 * (1 - d / range)) * (creeping ? 0.75 : 1));
        else n.alert = Math.max(0, n.alert - dt * 0.45);
        if (n.alert >= 1) { n.alert = 1; this.spotted = n; }
      }
    } else { p.moving = false; p.vx = p.vy = 0; this.near = null; }
    // deer graze and flee
    for (const d of this.deer) {
      d.t += dt;
      const pd = Math.hypot(d.x - p.x, d.y - p.y);
      if (pd < 190 && p.moving) d.flee = 1.6;
      if (d.flee > 0) {
        d.flee -= dt;
        const a = Math.atan2(d.y - p.y, d.x - p.x); d.ang = a;
        const nx = d.x + Math.cos(a) * 260 * dt, ny = d.y + Math.sin(a) * 260 * dt;
        if (!this.blocked(nx, ny, 10, d)) { d.x = nx; d.y = ny; } else d.ang += 1;
      } else if (d.t > 3) { d.t = 0; d.ang += (Math.random() - 0.5) * 2; }
    }
    // camera
    const ct = this.camTarget(), ck = 1 - Math.exp(-dt * (this.focus ? 2.5 : 6));
    this.cam.x = lerp(this.cam.x, ct.x, ck); this.cam.y = lerp(this.cam.y, ct.y, ck);
    updateLeaves(this.leaves, this.region.spec.pal.wind || 0.6, dt, this.t);
  },

  render() {
    const R = this.region, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    ctx.drawImage(R.ground, cx, cy, W, H, 0, 0, W, H);
    for (const f of R.fires) drawFire(f.x - cx, f.y - cy + 8, this.t, 0.55);
    Field.renderGround(cx, cy);
    for (const l of R.lights) if (!R.fires.some(f => f.x === l.x && f.y === l.y)) { ctx.fillStyle = '#ffd98a'; ell(ctx, l.x - cx, l.y - cy - 3, 4, 5); }
    const ents = [];
    for (const n of this.npcs) if (n.visible && !n.spot) ents.push(n);
    for (const d of this.deer) ents.push({ deer: d, y: d.y });
    ents.push(this.player);
    ents.sort((a, b) => a.y - b.y);
    for (const e of ents) {
      if (e.deer) { ctx.save(); ctx.translate(-cx, -cy); drawDeer(e.deer); ctx.restore(); }
      else drawPersonTop(e, e.x - cx, e.y - cy, this.t);
    }
    ctx.drawImage(R.canopy, cx, cy, W, H, 0, 0, W, H);
    Field.renderOver(cx, cy);
    Field.renderMarkers(cx, cy);
    // tears: the weeping knight
    for (const n of this.npcs) if (n.visible && n.weeping) {
      const k = (this.t * 0.8) % 1;
      ctx.fillStyle = `rgba(200,225,255,${1 - k})`; ell(ctx, n.x - cx + 9, n.y - cy - 4 + k * 14, 1.8, 2.6);
    }
    ctx.fillStyle = R.spec.pal.tint; ctx.fillRect(0, 0, W, H);
    if (R.spec.pal.night) this.renderDark(cx, cy);
    const lit = this.isLit(this.player.x, this.player.y);
    for (const n of this.npcs) if (n.visible && n.patrol) {
      const range = this.sightRange(n, !!down['shift'], lit), sx = n.x - cx, sy = n.y - cy, al = n.alert || 0;
      const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, range);
      const col = this.spotted === n ? '255,90,60' : al > 0.05 ? `255,${Math.round(220 - 130 * al)},${Math.round(130 - 70 * al)}` : '255,220,130';
      g.addColorStop(0, `rgba(${col},${0.32 + 0.15 * al})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy);
      for (let i = 0; i <= 18; i++) { const a = n.ang - 0.55 + 1.1 * i / 18, L = this.rayLen(n.x, n.y, a, range); ctx.lineTo(sx + Math.cos(a) * L, sy + Math.sin(a) * L); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd98a'; ell(ctx, sx + Math.cos(n.ang) * 14, sy + Math.sin(n.ang) * 14, 3.5, 3.5);
      if (al > 0.08) {
        const mark = this.spotted === n ? '!' : '?', mx = sx, my = sy - 44;
        ctx.fillStyle = 'rgba(18,10,6,0.6)'; ctx.beginPath(); ctx.arc(mx, my, 15, 0, TAU); ctx.fill();
        ctx.strokeStyle = this.spotted === n ? '#ff5a3c' : '#ffcf6a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(mx, my, 15, -Math.PI / 2, -Math.PI / 2 + TAU * al); ctx.stroke();
        text(mark, mx, my + 1, 20, this.spotted === n ? '#ff7a5a' : '#ffe2a0', 'center', true, '700');
      }
    }
    drawLeaves(this.leaves, R.spec.pal.leaf);
    finishFrame();
  },

  // night: darkness with holes of light around fires, lanterns, guards and the player
  renderDark(cx, cy) {
    if (!this.dark) { this.dark = document.createElement('canvas'); this.dark.width = W; this.dark.height = H; }
    const g = this.dark.getContext('2d'), R = this.region;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    g.fillStyle = R.spec.pal.night; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const l of R.lights) hole(l.x - cx, l.y - cy, l.r * (0.95 + 0.05 * Math.sin(this.t * 7 + l.x)), 0.95);
    for (const n of this.npcs) if (n.visible && n.patrol) hole(n.x - cx, n.y - cy, 110, 0.8);
    hole(this.player.x - cx, this.player.y - cy, 130, 0.55);
    ctx.drawImage(this.dark, 0, 0);
  },

  // HUD: objective text, the guiding star, the interaction prompt
  renderHUD(obj, side, showPrompt) {
    const cx = this.cam.x, cy = this.cam.y, p = this.player;
    const px = p.x - cx, py = p.y - cy;
    const pointer = (o, col, size, feather) => {
      if (!o || o.region !== this.key) return;
      const tx = o.x - cx, ty = o.y - cy, bob = Math.sin(this.t * 3) * 4;
      if (tx > 40 && tx < W - 40 && ty > 70 && ty < H - 40) {
        const g = ctx.createRadialGradient(tx, ty - 46 + bob, 0, tx, ty - 46 + bob, size * 2.4);
        g.addColorStop(0, col.replace('A', '0.5')); g.addColorStop(1, col.replace('A', '0'));
        ctx.fillStyle = g; ctx.fillRect(tx - size * 3, ty - 46 - size * 3, size * 6, size * 6);
        if (feather) drawFeather(tx, ty - 46 + bob, size); else star(tx, ty - 46 + bob, size, col.replace('A', '1'), this.t * 0.6);
      } else {
        const a = Math.atan2(ty - py, tx - px), r = 66;
        const sx = px + Math.cos(a) * r, sy = py + Math.sin(a) * r;
        if (feather) drawFeather(sx, sy, size * 0.7); else star(sx, sy, size * 0.75, col.replace('A', '0.95'), this.t * 0.6);
      }
    };
    Field.renderHUD();
    if (side) pointer(side, 'rgba(220,230,255,A)', 11, true);
    if (obj) pointer(obj, 'rgba(255,215,110,A)', 13, false);
    let y = 36;
    if (obj) {
      ctx.font = font(21, true); const w = ctx.measureText(tr(obj.text)).width + 70;
      ctx.fillStyle = 'rgba(18,10,6,0.5)'; ctx.beginPath(); ctx.roundRect(24, y - 20, w, 40, 12); ctx.fill();
      star(48, y, 10, '#ffd76a', 0); text(obj.text, 66, y, 21, '#f6e8cc', 'left', true);
      y += 46;
    }
    if (side) {
      ctx.font = font(17, true); const w = ctx.measureText(tr(side.text)).width + 66;
      ctx.fillStyle = 'rgba(18,10,6,0.4)'; ctx.beginPath(); ctx.roundRect(24, y - 17, w, 34, 10); ctx.fill();
      drawFeather(46, y, 8); text(side.text, 62, y, 17, '#dfe6f4', 'left', true);
    }
    if (showPrompt && this.near) {
      const n = this.near, label = 'E   ' + tr(n.prompt || `Speak with ${n.name.replace(/^The /, 'the ')}`);
      const x = n.x - cx, yy = n.y - cy - 44;
      ctx.font = font(18, true); const w = ctx.measureText(label).width + 30;
      ctx.fillStyle = 'rgba(18,10,6,0.65)'; ctx.beginPath(); ctx.roundRect(x - w / 2, yy - 15, w, 30, 10); ctx.fill();
      text(label, x, yy, 18, '#fbe9c2', 'center', true);
    }
    const keys = p.mounted ? 'WASD  ride    Shift  gallop    E  interact    I  gear    Q  ledger    Esc  pause'
      : 'WASD  walk    Shift  creep    E  interact    I  gear    Q  ledger    Esc  pause';
    ctx.font = font(15, true); const kw = ctx.measureText(tr(keys)).width + 40;
    ctx.fillStyle = 'rgba(18,10,6,0.4)'; ctx.beginPath(); ctx.roundRect(24, H - 46, kw, 30, 10); ctx.fill();
    text(keys, 24 + kw / 2, H - 31, 15, '#efe2c8');
  },
};
export function drawFeather(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.6);
  ctx.fillStyle = 'rgba(235,240,250,0.95)'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.45, s * 1.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -s * 1.2); ctx.lineTo(0, s * 1.6); ctx.stroke();
  ctx.restore();
}
