import { GROUND, H, TAU, W, ctx, ell, rng } from './core.js';
import { bg } from './ui.js';
/* Painted scenery, all generated in code: side-view backdrops, the palace hall, the cave, paper grain. */

export const THEMES = {
  dawn: {
    sky: ['#24304f', '#6b5577', '#d9886a', '#f4c38e', '#f8e2bd'], sun: [960, 360], sunR: 46, sunCol: 'rgba(255,244,214,1)', glow: 'rgba(255,214,160,0.35)', cloud: '#fbe3c4',
    layers: [
      { y: 430, amp: 120, f: 0.004, col: '#8d7c96', light: '#a996a8', dark: '#6f6283' },
      { y: 480, amp: 80, f: 0.007, col: '#62607a', light: '#7d7a90', dark: '#4c4a63', trees: true },
      { y: 535, amp: 45, f: 0.011, col: '#3e4a45', light: '#55625a', dark: '#2c3632' }],
    mist: 'rgba(248,226,196,0.55)', ground: ['#56663c', '#26301c'], gLight: '#7d8c4e', gDark: '#1e2716', grass: ['#3c4b28', '#56683a', '#6e7f45'], leaf: '#f2c6c9', leafN: 26, wind: 0.6, trees: '#2f3b2c'
  },
  road: {
    sky: ['#5e8fbf', '#9fc0d6', '#dfe3d4', '#efe2c2'], sun: [240, 120], sunR: 40, sunCol: 'rgba(255,252,236,1)', glow: 'rgba(255,246,210,0.4)', cloud: '#ffffff',
    layers: [
      { y: 440, amp: 110, f: 0.0035, col: '#b7a58a', light: '#cdbb9c', dark: '#9a8a70' },
      { y: 490, amp: 70, f: 0.006, col: '#a1835a', light: '#b8996c', dark: '#836a48', trees: true },
      { y: 540, amp: 40, f: 0.01, col: '#7b6343', light: '#937752', dark: '#5f4c33' }],
    mist: 'rgba(239,226,194,0.5)', ground: ['#a88b5d', '#5f4b30'], gLight: '#c2a676', gDark: '#4e3e28', grass: ['#7d7040', '#988a52', '#6a5d34'], leaf: '#d8c49a', leafN: 40, wind: 1.0, trees: '#5b5a33'
  },
  dusk: {
    sky: ['#170f26', '#3f1f3f', '#8a3442', '#d2603c', '#eaa25a'], sun: [700, 455], sunR: 70, sunCol: 'rgba(255,190,120,1)', glow: 'rgba(230,90,50,0.45)', cloud: '#f0a070',
    layers: [
      { y: 430, amp: 130, f: 0.0045, col: '#4a2a42', light: '#5e3652', dark: '#371f33' },
      { y: 485, amp: 85, f: 0.0075, col: '#2f1c2c', light: '#40263a', dark: '#21131f', trees: true },
      { y: 538, amp: 50, f: 0.012, col: '#1d1219', light: '#2a1a23', dark: '#120b10' }],
    mist: 'rgba(210,96,60,0.35)', ground: ['#3a2620', '#120c0a'], gLight: '#5a3a2a', gDark: '#0d0807', grass: ['#2a1a14', '#3d281c', '#4a3220'], leaf: '#e0893a', leafN: 30, wind: 0.8, trees: '#140d10'
  },
  night: {
    sky: ['#05060f', '#0e1430', '#1e2a4e', '#2f3c5e'], sun: [980, 140], sunR: 30, sunCol: 'rgba(240,236,220,1)', glow: 'rgba(170,190,230,0.25)', cloud: '#7b86a8',
    layers: [
      { y: 430, amp: 130, f: 0.0045, col: '#1f2438', light: '#2a3048', dark: '#161a2a' },
      { y: 485, amp: 85, f: 0.0075, col: '#161a29', light: '#1f2436', dark: '#0f121d', trees: true },
      { y: 538, amp: 50, f: 0.012, col: '#0e1018', light: '#161924', dark: '#08090e' }],
    stars: true, mist: 'rgba(70,80,120,0.3)', ground: ['#1c1a1c', '#09080a'], gLight: '#2c2830', gDark: '#050405', grass: ['#141216', '#1d1a20', '#24202a'], leaf: '#b07a40', leafN: 12, wind: 0.5, trees: '#07080c'
  },
};

export function makeBackdrop(th, seed) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); const R = rng(seed);
  let gr = g.createLinearGradient(0, 0, 0, GROUND);
  th.sky.forEach((col, i) => gr.addColorStop(i / (th.sky.length - 1), col));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (th.stars) {
    for (let i = 0; i < 220; i++) { g.globalAlpha = 0.3 + R() * 0.7; g.fillStyle = '#f4f0e0'; g.fillRect(R() * W, R() * 380, 1.5, 1.5); }
    g.globalAlpha = 1;
  }
  const [sx, sy] = th.sun;
  const sg = g.createRadialGradient(sx, sy, 0, sx, sy, th.sunR * 6);
  sg.addColorStop(0, th.glow); sg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sg; g.fillRect(0, 0, W, H);
  g.fillStyle = th.sunCol; g.beginPath(); g.arc(sx, sy, th.sunR, 0, TAU); g.fill();
  g.fillStyle = th.cloud;
  for (let i = 0; i < 46; i++) {
    g.globalAlpha = 0.04 + R() * 0.08;
    g.beginPath(); g.ellipse(R() * W, 40 + R() * 280, 80 + R() * 220, 6 + R() * 16, 0, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
  th.layers.forEach(L => {
    const ph = [R() * TAU, R() * TAU, R() * TAU], pts = [];
    for (let x = -20; x <= W + 20; x += 8) {
      const y = L.y - L.amp * (0.5 * Math.sin(x * L.f + ph[0]) + 0.3 * Math.sin(x * L.f * 2.3 + ph[1]) + 0.2 * Math.sin(x * L.f * 5.1 + ph[2])) - R() * L.amp * 0.05;
      pts.push([x, y]);
    }
    g.fillStyle = L.col; g.beginPath(); g.moveTo(-20, H);
    pts.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(W + 20, H); g.closePath(); g.fill();
    g.lineCap = 'round';
    for (let i = 0; i < 320; i++) {
      const p = pts[Math.floor(R() * pts.length)];
      const x = p[0] + (R() - 0.5) * 20, y = p[1] + 4 + R() * 90;
      g.globalAlpha = 0.06 + R() * 0.12; g.strokeStyle = R() < 0.5 ? L.light : L.dark; g.lineWidth = 2 + R() * 6;
      const len = 10 + R() * 40, a = -0.35 + R() * 0.7 + (R() < 0.5 ? 0 : Math.PI);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len * 0.5); g.stroke();
    }
    g.globalAlpha = 1;
    if (L.trees) {
      g.fillStyle = th.trees;
      for (let i = 0; i < 9; i++) {
        const p = pts[Math.floor(R() * pts.length)], h = 50 + R() * 70, w = 8 + R() * 8;
        g.globalAlpha = 0.55 + R() * 0.3;
        g.beginPath(); g.ellipse(p[0], p[1] - h / 2 + 10, w, h / 2, 0, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    }
    const mg = g.createLinearGradient(0, L.y - L.amp * 0.2, 0, L.y + L.amp * 0.7);
    mg.addColorStop(0, 'rgba(0,0,0,0)'); mg.addColorStop(1, th.mist);
    g.fillStyle = mg; g.fillRect(0, L.y - L.amp * 0.2, W, L.amp * 0.9 + 40);
  });
  paintGround(g, th, R, seed);
  return c;
}
export function paintGround(g, th, R, seed) {
  g.beginPath(); g.moveTo(0, H); g.lineTo(0, GROUND - 36);
  for (let x = 0; x <= W; x += 20) g.lineTo(x, GROUND - 36 + Math.sin(x * 0.01 + seed) * 5 + R() * 3);
  g.lineTo(W, H); g.closePath();
  const gr = g.createLinearGradient(0, GROUND - 40, 0, H);
  gr.addColorStop(0, th.ground[0]); gr.addColorStop(1, th.ground[1]);
  g.fillStyle = gr; g.fill();
  g.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const y = GROUND - 30 + R() * (H - GROUND + 30), x = R() * W;
    g.globalAlpha = 0.08 + R() * 0.16; g.strokeStyle = R() < 0.5 ? th.gLight : th.gDark; g.lineWidth = 1 + R() * 4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 + R() * 40, y + (R() - 0.5) * 3); g.stroke();
  }
  g.globalAlpha = 1;
  const band = g.createLinearGradient(0, GROUND - 14, 0, GROUND + 18);
  band.addColorStop(0, 'rgba(255,240,210,0)'); band.addColorStop(0.5, 'rgba(255,240,210,0.10)'); band.addColorStop(1, 'rgba(255,240,210,0)');
  g.fillStyle = band; g.fillRect(0, GROUND - 14, W, 32);
}

/* The palace hall: pointed arches, gold light, a long carpet. */
export function makeHall() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); const R = rng(41);
  let gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#3a1a14'); gr.addColorStop(0.6, '#5c2c1c'); gr.addColorStop(1, '#2a120c');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // arches with sky light
  const archW = 180, gap = 120, y0 = 140, y1 = GROUND - 40;
  for (let i = 0; i < 5; i++) {
    const x = 40 + i * (archW + gap) - 60;
    const sky = g.createLinearGradient(0, y0, 0, y1);
    sky.addColorStop(0, '#f4c38e'); sky.addColorStop(0.6, '#f8e2bd'); sky.addColorStop(1, '#d9a070');
    g.fillStyle = sky;
    g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y0 + 80);
    g.quadraticCurveTo(x, y0 + 10, x + archW / 2, y0 - 30); g.quadraticCurveTo(x + archW, y0 + 10, x + archW, y0 + 80);
    g.lineTo(x + archW, y1); g.closePath(); g.fill();
    // distant cypress and domes through the arch
    g.save(); g.clip();
    g.fillStyle = 'rgba(120,90,110,0.55)';
    g.beginPath(); g.arc(x + archW * 0.3, y1 - 40, 40, Math.PI, TAU); g.fill();
    g.fillStyle = 'rgba(60,70,60,0.7)'; ell(g, x + archW * 0.75, y1 - 70, 10, 60);
    g.restore();
    g.strokeStyle = '#d9a441'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y0 + 80);
    g.quadraticCurveTo(x, y0 + 10, x + archW / 2, y0 - 30); g.quadraticCurveTo(x + archW, y0 + 10, x + archW, y0 + 80);
    g.lineTo(x + archW, y1); g.stroke();
    // column between arches
    const cx = x + archW + gap / 2;
    g.fillStyle = '#4a2418'; g.fillRect(cx - 22, 60, 44, y1 - 60);
    g.fillStyle = '#7a4a2a'; g.fillRect(cx - 30, y1 - 20, 60, 24); g.fillRect(cx - 30, 120, 60, 18);
    g.strokeStyle = 'rgba(217,164,65,0.5)'; g.lineWidth = 2;
    for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(cx - 14, 160 + k * 60); g.lineTo(cx + 14, 190 + k * 60); g.stroke(); }
  }
  // light shafts
  for (let i = 0; i < 5; i++) {
    const x = 40 + i * (archW + gap) - 60;
    g.fillStyle = 'rgba(255,220,160,0.06)';
    g.beginPath(); g.moveTo(x, y0 + 40); g.lineTo(x + archW, y0 + 40); g.lineTo(x + archW + 160, H); g.lineTo(x + 160, H); g.closePath(); g.fill();
  }
  // hanging lamps
  for (let i = 0; i < 4; i++) {
    const x = 230 + i * 300, y = 110;
    g.strokeStyle = '#2a140c'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y); g.stroke();
    const lg = g.createRadialGradient(x, y + 14, 0, x, y + 14, 90);
    lg.addColorStop(0, 'rgba(255,200,120,0.45)'); lg.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = lg; g.fillRect(x - 90, y - 76, 180, 180);
    g.fillStyle = '#d9a441'; g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x + 12, y); g.lineTo(x, y + 26); g.closePath(); g.fill();
  }
  // floor and carpet
  g.fillStyle = '#3a1c12'; g.fillRect(0, GROUND - 30, W, H);
  g.fillStyle = '#7d1e1a';
  g.beginPath(); g.moveTo(120, GROUND - 18); g.lineTo(W - 120, GROUND - 18); g.lineTo(W + 80, H); g.lineTo(-80, H); g.closePath(); g.fill();
  g.strokeStyle = '#d9a441'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(150, GROUND - 8); g.lineTo(W - 150, GROUND - 8); g.lineTo(W + 40, H - 10); g.lineTo(-40, H - 10); g.closePath(); g.stroke();
  g.fillStyle = 'rgba(217,164,65,0.55)';
  for (let x = 200; x < W - 150; x += 90) { g.beginPath(); g.moveTo(x, GROUND + 40); g.lineTo(x + 18, GROUND + 58); g.lineTo(x, GROUND + 76); g.lineTo(x - 18, GROUND + 58); g.closePath(); g.fill(); }
  // throne at the right
  g.fillStyle = '#2a140c'; g.fillRect(1080, GROUND - 250, 130, 230);
  g.fillStyle = '#d9a441'; g.beginPath(); g.moveTo(1080, GROUND - 250); g.lineTo(1145, GROUND - 300); g.lineTo(1210, GROUND - 250); g.closePath(); g.fill();
  g.fillStyle = '#8e2b22'; g.fillRect(1095, GROUND - 230, 100, 150);
  // brush texture over everything
  g.lineCap = 'round';
  for (let i = 0; i < 1400; i++) {
    g.globalAlpha = 0.03 + R() * 0.06; g.strokeStyle = R() < 0.5 ? '#f0c090' : '#1a0a06'; g.lineWidth = 2 + R() * 7;
    const x = R() * W, y = R() * H, a = (R() - 0.5) * 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); g.stroke();
  }
  g.globalAlpha = 1;
  return c;
}

/* The cave in the cliffs, at dusk or at night. */
export function makeCaveBg(night) {
  const th = night ? THEMES.night : THEMES.dusk;
  const c = makeBackdrop(th, night ? 77 : 71);
  const g = c.getContext('2d'); const R = rng(night ? 5 : 6);
  // cliff face on the right
  g.fillStyle = night ? '#141218' : '#3a2428';
  g.beginPath(); g.moveTo(640, H); g.lineTo(700, 300); g.lineTo(780, 160); g.lineTo(900, 80); g.lineTo(1100, 40); g.lineTo(W, 20); g.lineTo(W, H); g.closePath(); g.fill();
  for (let i = 0; i < 700; i++) {
    const x = 700 + R() * 580, y = 60 + R() * (GROUND - 60);
    if (x < 700 + (GROUND - y) * 0.1) continue;
    g.globalAlpha = 0.07 + R() * 0.12; g.strokeStyle = R() < 0.5 ? (night ? '#2a2632' : '#5a3a3a') : (night ? '#08070a' : '#1e1214'); g.lineWidth = 2 + R() * 8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 30, y + 20 + R() * 40); g.stroke();
  }
  g.globalAlpha = 1;
  // cave mouth with firelight inside
  const mx = 980, my = GROUND - 10;
  g.fillStyle = '#060404';
  g.beginPath(); g.moveTo(mx - 130, my); g.quadraticCurveTo(mx - 140, my - 250, mx, my - 290); g.quadraticCurveTo(mx + 140, my - 250, mx + 130, my); g.closePath(); g.fill();
  const fg = g.createRadialGradient(mx, my - 60, 10, mx, my - 60, 240);
  fg.addColorStop(0, 'rgba(255,150,60,0.45)'); fg.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = fg; g.fill();
  paintGround(g, th, R, 3);
  return c;
}

/* Palace at dawn, for the opening cards. */
export function makePalaceArt() {
  const c = makeBackdrop(THEMES.dawn, 23);
  const g = c.getContext('2d');
  g.fillStyle = '#3a2f3a';
  // city wall and towers
  g.fillRect(200, 420, 880, 140);
  for (let x = 200; x < 1080; x += 40) g.fillRect(x, 408, 22, 14);
  [[260, 300], [460, 250], [820, 270], [1020, 310]].forEach(([x, y]) => { g.fillRect(x - 28, y, 56, 420 - y); g.beginPath(); g.moveTo(x - 34, y); g.lineTo(x, y - 50); g.lineTo(x + 34, y); g.closePath(); g.fill(); });
  // domes
  [[640, 330, 90], [560, 370, 50], [730, 375, 55]].forEach(([x, y, r]) => { g.fillRect(x - r, y, r * 2, 420 - y); g.beginPath(); g.arc(x, y, r, Math.PI, TAU); g.fill(); g.fillRect(x - 3, y - r - 30, 6, 30); });
  g.fillStyle = 'rgba(255,220,160,0.5)';
  for (let i = 0; i < 18; i++) g.fillRect(240 + i * 46, 470 + (i % 3) * 22, 8, 12);
  const mg = g.createLinearGradient(0, 380, 0, 600);
  mg.addColorStop(0, 'rgba(248,226,196,0)'); mg.addColorStop(1, 'rgba(248,226,196,0.5)');
  g.fillStyle = mg; g.fillRect(0, 380, W, 220);
  return c;
}

export function makePaper() {
  const c = document.createElement('canvas'); c.width = W / 2; c.height = H / 2;
  const g = c.getContext('2d'); const id = g.createImageData(c.width, c.height); const R = rng(7);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = 128 + (R() - 0.5) * 60;
    id.data[i] = v; id.data[i + 1] = v * 0.98; id.data[i + 2] = v * 0.93; id.data[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  for (let i = 0; i < 26; i++) {
    const x = R() * c.width, y = R() * c.height, r = 40 + R() * 120;
    const bg = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = R() < 0.5;
    bg.addColorStop(0, dark ? 'rgba(70,50,30,0.25)' : 'rgba(255,245,225,0.25)'); bg.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = bg; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c;
}
export function makeVignette() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const v = g.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, H * 0.95);
  v.addColorStop(0, 'rgba(10,5,2,0)'); v.addColorStop(1, 'rgba(10,5,2,0.6)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c;
}
export function makeGrass(th) {
  const R = rng(99), back = [], front = [];
  for (let i = 0; i < 160; i++) back.push({ x: R() * W, y: GROUND - 30 + R() * 22, h: 10 + R() * 22, ph: R() * TAU, w: 1 + R() * 2, col: th.grass[Math.floor(R() * th.grass.length)] });
  for (let i = 0; i < 70; i++) front.push({ x: R() * W, y: H - R() * 30 + 10, h: 40 + R() * 70, ph: R() * TAU, w: 2 + R() * 3, col: th.grass[Math.floor(R() * th.grass.length)] });
  return { back, front };
}
export function makeLeaves(n) {
  const a = [];
  for (let i = 0; i < n; i++) a.push({ x: Math.random() * W, y: Math.random() * H * 0.9, vy: 12 + Math.random() * 25, ph: Math.random() * TAU, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 4, s: 2 + Math.random() * 3 });
  return a;
}
export function updateLeaves(list, wind, dt, t) {
  for (const l of list) {
    l.x += (wind * 70 + Math.sin(l.ph + l.y * 0.01) * 20) * dt; l.y += (l.vy + Math.sin(t * 2 + l.ph) * 15) * dt; l.rot += l.vr * dt;
    if (l.x > W + 20) l.x = -20; if (l.y > H) { l.y = -10; l.x = Math.random() * W; }
  }
}
export function drawLeaves(list, col) {
  ctx.fillStyle = col;
  for (const l of list) {
    ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.rot); ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.ellipse(0, 0, l.s * 1.8, l.s, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
export function drawSideGrass(list, t, wind) {
  ctx.lineCap = 'round';
  for (const b of list) {
    const bend = Math.sin(t * 1.6 + b.ph + b.x * 0.004) * b.h * 0.22 + wind * b.h * 0.25;
    ctx.strokeStyle = b.col; ctx.lineWidth = b.w;
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.quadraticCurveTo(b.x + bend * 0.3, b.y - b.h * 0.6, b.x + bend, b.y - b.h); ctx.stroke();
  }
}
export const PAPER = makePaper(), VIGNETTE = makeVignette();
export function finishFrame() {
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.6; ctx.drawImage(PAPER, 0, 0, W, H); ctx.restore();
  ctx.drawImage(VIGNETTE, 0, 0);
}
export function drawFire(x, y, t, s = 1) {
  const gl = ctx.createRadialGradient(x, y - 10, 0, x, y - 10, 160 * s);
  gl.addColorStop(0, 'rgba(255,170,80,0.35)'); gl.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = gl; ctx.fillRect(x - 170 * s, y - 180 * s, 340 * s, 340 * s);
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 22 * s, y + 4); ctx.lineTo(x + 22 * s, y - 4); ctx.moveTo(x - 22 * s, y - 4); ctx.lineTo(x + 22 * s, y + 4); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const h = (34 - i * 8) * s * (0.85 + 0.15 * Math.sin(t * 9 + i * 2)), w = (16 - i * 4) * s;
    ctx.fillStyle = ['#e2552a', '#f39a3a', '#ffe08a'][i];
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x - w * 0.8, y - h * 0.6, x + Math.sin(t * 7 + i) * 3 * s, y - h);
    ctx.quadraticCurveTo(x + w * 0.8, y - h * 0.6, x + w, y); ctx.closePath(); ctx.fill();
  }
}
