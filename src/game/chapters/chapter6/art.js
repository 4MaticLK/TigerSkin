import { tiles } from '../chapter2/art.js';
import { archPath } from '../chapter5/art.js';
import { GROUND, H, INK, MOODS, TAU, W, ell, lerp, rng } from '../../engine/core.js';
import { LOOK } from '../../engine/fighter.js';
import { THEMES, makeBackdrop, paintGround } from '../../engine/paint.js';
import { BG_MAKERS, PORTRAIT } from '../../engine/ui.js';
/* Chapter 6 art: the devis' treasury and the three suits of armour (1341-1347); Nuradin's herdsmen; the Kajis and their
   city on the rock, at dawn, at the gate and in the passage up to the castle (1367-1396); Nestan freed.
   Everything here adds to the engine's shared tables (LOOK, PORTRAIT, MOODS, BG_MAKERS). */

/* the armour from the sealed coffer (1344-1346): a chain helmet and a hauberk nothing could dent, and steel-cutting
   swords. Each wears it over his own colours. */
export const MAIL = { cloth: '#8a9098', clothDark: '#5e646c', mail: true };
Object.assign(LOOK, {
  avtandilDevi: { ...LOOK.avtandil, ...MAIL, trim: '#d9a441', coat: 0.45, cape: '#d6a12e', hat: 'helm', plume: '#f8f4ec', blade: '#eef2f6' },
  tarielDevi: { ...LOOK.tariel, ...MAIL, trim: '#7a4a1e', coat: 0.5, cape: '#e4cf9a', panther: true, hat: 'helm', blade: '#eef2f6' },
  pridonDevi: { ...LOOK.pridon, ...MAIL, trim: '#d0d8e0', coat: 0.45, cape: '#3a5a8a', hat: 'helm', blade: '#eef2f6' },
  // Nuradin's herdsmen (1351-1354): sheepskins, bare heads or felt caps, bows and a torch
  herdsman: { cloth: '#c8b48a', clothDark: '#9a8660', trim: '#5a4430', leg: '#5a4a3a', legDark: '#3e3328', skin: '#c08a60', hair: '#2a1a10', sash: '#5a4430', boots: '#4a3424', coat: 0.35, hat: 'cap', capCol: '#5a4430', moustache: true, noSword: true, horse: '#9a7a52' },
  herdsman2: { cloth: '#8a6a44', clothDark: '#5e482e', trim: '#c8b48a', leg: '#3a3028', legDark: '#28201a', skin: '#b07850', hair: '#1a100a', sash: '#c8b48a', boots: '#3a2a1c', coat: 0.3, hat: 'scarf', scarf: '#c8b48a', beard: true, noSword: true, horse: '#5a3a22' },
  // the Kajis: men, not demons (1223), banded together; dark iron and oxblood, faces half covered
  kajiGuard: { cloth: '#3a3236', clothDark: '#241e22', trim: '#8a2a22', leg: '#2a2226', legDark: '#1a1416', skin: '#b07a58', hair: '#120c0a', sash: '#8a2a22', boots: '#1c1416', coat: 0.4, hat: 'helm', mask: true, blade: '#b8bcc0', horse: '#2a2226' },
  kajiGuard2: { cloth: '#5a2a26', clothDark: '#3e1c1a', trim: '#3a3236', leg: '#2a2226', legDark: '#1a1416', skin: '#a87050', hair: '#120c0a', sash: '#3a3236', boots: '#1c1416', coat: 0.35, hat: 'helm', beard: true, blade: '#b8bcc0' },
  kajiKnight: { cloth: '#4a4a52', clothDark: '#30303a', trim: '#c8a040', leg: '#5a2a26', legDark: '#3e1c1a', skin: '#c08a66', hair: '#1a100a', sash: '#c8a040', boots: '#2a1e16', coat: 0.5, cape: '#5a2a26', hat: 'helm', moustache: true, blade: '#c8ccd0' },
  kajiGateCaptain: { cloth: '#2a2a30', clothDark: '#1a1a20', trim: '#c8a040', leg: '#7a2a22', legDark: '#541c18', skin: '#b88058', hair: '#1a100a', sash: '#c8a040', boots: '#1c1416', coat: 0.6, cape: '#7a2a22', hat: 'helm', plume: '#7a2a22', beard: true, blade: '#d8dde2' },
  kajiPassageCaptain: { cloth: '#1e1a1e', clothDark: '#120e12', trim: '#d9a441', leg: '#3a3236', legDark: '#241e22', skin: '#c08a66', hair: '#3a3030', sash: '#d9a441', boots: '#120e12', coat: 0.7, cape: '#3a1416', hat: 'helm', plume: '#d9a441', beard: true, blade: '#e0e4e8' },
});
// Nestan when they find her: she had cut the fringe from her veil, and her hair was bare (1286)
LOOK.nestanFreed = { ...LOOK.nestanCaptive, longHair: true };
delete LOOK.nestanFreed.hat; delete LOOK.nestanFreed.veil;

Object.assign(PORTRAIT, {
  'A herdsman': 'herdsman', 'The herdsmen': 'herdsman2', 'A Kaji guard': 'kajiGuard', 'A Kaji': 'kajiGuard2', 'A Kaji knight': 'kajiKnight',
  'The captain of the gate': 'kajiGateCaptain', 'The captain of the passage': 'kajiPassageCaptain', 'One of Pridon\'s men': 'pridonMan',
});

Object.assign(MOODS, {
  battle: { root: 147, scale: [0, 1, 3, 5, 7, 8, 10], gap: [0.25, 0.7], vol: 0.035 },
});

/* ---------- painted scenes ---------- */
export function brushOver6(g, n, light, dark, seed) {
  const R = rng(seed); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    g.globalAlpha = 0.03 + R() * 0.06; g.strokeStyle = R() < 0.5 ? light : dark; g.lineWidth = 2 + R() * 7;
    const x = R() * W, y = R() * H, a = (R() - 0.5) * 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); g.stroke();
  }
  g.globalAlpha = 1;
}
export function glow6(g, x, y, r, a, col = '255,190,110') {
  const lg = g.createRadialGradient(x, y, 0, x, y, r);
  lg.addColorStop(0, `rgba(${col},${a})`); lg.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = lg; g.fillRect(x - r, y - r, r * 2, r * 2);
}
export function rockWall(g, R, pts, fill, crack, n) {
  g.fillStyle = fill; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) g.lineTo(x, y); g.closePath(); g.fill(); g.stroke();
  g.save(); g.clip();
  for (let i = 0; i < n; i++) {
    const x = R() * W, y = R() * H; g.globalAlpha = 0.08 + R() * 0.14; g.strokeStyle = R() < 0.5 ? crack : 'rgba(0,0,0,0.6)'; g.lineWidth = 2 + R() * 7;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 30, y + 20 + R() * 40); g.stroke();
  }
  g.restore(); g.globalAlpha = 1;
}
export function torch6(g, x, y) {
  glow6(g, x, y - 10, 90, 0.55);
  g.fillStyle = '#3a2418'; g.fillRect(x - 3, y, 6, 26);
  g.fillStyle = '#ffb050'; g.beginPath(); g.moveTo(x - 6, y); g.quadraticCurveTo(x, y - 26, x + 6, y); g.closePath(); g.fill();
  g.fillStyle = '#fff0b0'; ell(g, x, y - 5, 2.5, 4);
}

/* The devis' treasury in the caves (1341-1345): forty doors broken in, heaps of gold and pearls in the torchlight,
   and the sealed coffer with the writing on it. */
export function makeTreasury() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), R = rng(201);
  g.fillStyle = '#0e0a0a'; g.fillRect(0, 0, W, H);
  rockWall(g, R, [[0, 0], [W, 0], [W, GROUND - 30], [0, GROUND - 30]], '#2a201c', '#5a4434', 900);
  // the doors, one after another into the dark, some broken
  for (let i = 0; i < 6; i++) {
    const x = 70 + i * 205, w = 110 - i * 4, h = 230 - i * 6, y = GROUND - 36;
    g.fillStyle = '#060404'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h + 40); g.quadraticCurveTo(x + w / 2, y - h - 20, x + w, y - h + 40); g.lineTo(x + w, y); g.closePath(); g.fill();
    g.strokeStyle = '#6a5038'; g.lineWidth = 5; g.stroke();
    if (i % 2 === 0) { g.save(); g.translate(x + w * 0.7, y - 10); g.rotate(-1.2 + R() * 0.3); g.fillStyle = '#5a3a22'; g.fillRect(0, -16, h * 0.7, 32); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(0, -16, h * 0.7, 32); g.fillStyle = '#2a2a2a'; g.fillRect(h * 0.2, -16, 6, 32); g.restore(); }
    glow6(g, x + w / 2, y - h / 2, 80, 0.12, '255,200,120');
  }
  for (const x of [180, 590, 1000]) torch6(g, x, 220);
  // heaps of gold and pearls
  const heap = (x, w, h, gold) => {
    g.fillStyle = gold ? '#b8862a' : '#d8d0c0'; g.strokeStyle = INK; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x - w, GROUND - 30); g.quadraticCurveTo(x, GROUND - 30 - h * 2, x + w, GROUND - 30); g.closePath(); g.fill(); g.stroke();
    for (let i = 0; i < w * 1.4; i++) { const a = R() * Math.PI, d = Math.sqrt(R()); g.fillStyle = gold ? (R() < 0.5 ? '#f0c860' : '#e0a83a') : (R() < 0.5 ? '#ffffff' : '#e8dcc8'); ell(g, x + Math.cos(a) * w * d * 0.9, GROUND - 32 - Math.sin(a) * h * d * 0.9, 3, 3); }
    for (let i = 0; i < 4; i++) { g.fillStyle = ['#c82a2a', '#2a8a4a', '#2a4ac8'][Math.floor(R() * 3)]; ell(g, x + (R() - 0.5) * w, GROUND - 36 - R() * h * 0.6, 4, 4); }
  };
  heap(260, 120, 50, true); heap(470, 70, 34, false); heap(860, 140, 56, true); heap(1120, 80, 30, false);
  glow6(g, 560, GROUND - 60, 420, 0.22, '255,200,110');
  // the sealed coffer, set on a ledge, emerald green
  g.fillStyle = '#1e5a3a'; g.strokeStyle = INK; g.lineWidth = 3; g.fillRect(620, GROUND - 120, 160, 90); g.strokeRect(620, GROUND - 120, 160, 90);
  g.fillStyle = '#2f7a4e'; g.beginPath(); g.moveTo(612, GROUND - 120); g.quadraticCurveTo(700, GROUND - 168, 788, GROUND - 120); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#d9a441'; g.fillRect(690, GROUND - 104, 20, 20); g.fillRect(620, GROUND - 76, 160, 5);
  g.fillStyle = 'rgba(240,220,170,0.6)'; for (let i = 0; i < 5; i++) g.fillRect(632, GROUND - 60 + i * 5, 50 + R() * 80, 1.5);
  g.fillStyle = '#1a1210'; g.fillRect(0, GROUND - 30, W, H);
  g.fillStyle = 'rgba(255,190,110,0.1)'; g.beginPath(); g.ellipse(640, GROUND, 520, 60, 0, 0, TAU); g.fill();
  brushOver6(g, 900, '#e8c890', '#050302', 203);
  return c;
}

/* Kajeti from the plain at first light: the city on its high rock, the passage climbing to the castle, the walls and
   three gates; the morning they ride in (1388-1390). */
export function makeKajetiDawn() {
  const c = makeBackdrop(THEMES.dawn, 211), g = c.getContext('2d'), R = rng(212);
  rockWall(g, R, [[330, GROUND - 36], [400, 380], [450, 210], [520, 120], [700, 100], [800, 150], [850, 300], [900, 440], [960, GROUND - 36]], '#5a4a5a', '#a08a90', 500);
  g.fillStyle = '#3a3040';
  for (const [x, w, h] of [[520, 60, 110], [590, 110, 80], [700, 50, 130], [560, 40, 150]]) { g.fillRect(x, 110 - h, w, h + 10); for (let k = 0; k < w; k += 14) g.fillRect(x + k, 104 - h, 8, 8); }
  g.strokeStyle = 'rgba(60,40,50,0.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(640, GROUND - 60);
  for (let i = 0; i < 9; i++) g.lineTo(i % 2 ? 560 : 720, GROUND - 60 - (i + 1) * 42); g.stroke();
  g.fillStyle = '#4a3e4a'; g.fillRect(0, GROUND - 130, W, 100); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(-2, GROUND - 130, W + 4, 100);
  for (let x = 0; x < W; x += 24) g.fillRect(x, GROUND - 142, 14, 14);
  for (const gx of [180, 640, 1100]) { g.fillStyle = '#1a1418'; archPath(g, gx - 40, GROUND - 30, 80, 90); g.fill(); }
  for (let i = 0; i < 50; i++) { const x = R() * W; g.fillStyle = '#2a2026'; g.fillRect(x, GROUND - 150 - R() * 6, 3, 8); }
  for (const x of [120, 300, 980, 1180]) { g.fillStyle = '#7a2a22'; g.fillRect(x, GROUND - 200, 3, 60); g.beginPath(); g.moveTo(x + 3, GROUND - 200); g.lineTo(x + 34, GROUND - 190); g.lineTo(x + 3, GROUND - 180); g.fill(); }
  paintGround(g, THEMES.dawn, R, 7);
  brushOver6(g, 600, '#f8e2bd', '#24304f', 213);
  return c;
}

/* In the gateway: the city wall side-on with the great gate thrown open, smoke and dawn light, Kaji banners (1390-1392). */
export function makeKajetiGate() {
  const c = makeBackdrop(THEMES.dawn, 221), g = c.getContext('2d'), R = rng(222);
  // the wall and its gate tower
  g.fillStyle = '#5a4e52'; g.fillRect(0, 150, W, GROUND - 150); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(-2, 150, W + 4, GROUND - 150);
  for (let x = 0; x < W; x += 34) { g.fillRect(x, 126, 22, 26); g.strokeRect(x, 126, 22, 26); }
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2;
  for (let y = 180, r = 0; y < GROUND; y += 40, r++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (r % 2) * 40; x < W; x += 80) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 40); g.stroke(); } }
  // the gateway, open, with the city beyond in the light
  const gx = 470, gw = 340;
  g.save(); archPath(g, gx, GROUND - 30, gw, 380); g.clip();
  const sky = g.createLinearGradient(0, GROUND - 420, 0, GROUND); sky.addColorStop(0, '#f4c38e'); sky.addColorStop(1, '#d9886a'); g.fillStyle = sky; g.fillRect(gx, GROUND - 420, gw, 420);
  g.fillStyle = '#6a5866'; for (const [x, w, h] of [[gx, 80, 140], [gx + 90, 60, 200], [gx + 160, 100, 120], [gx + 270, 70, 170]]) g.fillRect(x, GROUND - 30 - h, w, h);
  g.fillStyle = '#5a4a5a'; g.beginPath(); g.moveTo(gx + 120, GROUND - 230); g.lineTo(gx + 170, GROUND - 400); g.lineTo(gx + 240, GROUND - 410); g.lineTo(gx + 280, GROUND - 230); g.closePath(); g.fill();
  g.restore();
  g.strokeStyle = '#2a2226'; g.lineWidth = 14; archPath(g, gx, GROUND - 30, gw, 380); g.stroke();
  // the gate leaves, thrown wide
  for (const [x, dir] of [[gx - 10, -1], [gx + gw + 10, 1]]) {
    g.fillStyle = '#4a2e1c'; g.strokeStyle = INK; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x, GROUND - 30); g.lineTo(x + dir * 70, GROUND - 60); g.lineTo(x + dir * 70, GROUND - 330); g.lineTo(x, GROUND - 360); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#2a2a2a'; for (const y of [GROUND - 110, GROUND - 230]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + dir * 70, y + 10); g.lineTo(x + dir * 70, y + 22); g.lineTo(x, y + 12); g.fill(); }
  }
  // banners of the Kajis, and smoke
  for (const x of [200, 1080]) { g.fillStyle = '#7a2a22'; g.strokeStyle = INK; g.lineWidth = 2; g.fillRect(x, 160, 60, 150); g.strokeRect(x, 160, 60, 150); g.fillStyle = '#c8a040'; g.beginPath(); g.arc(x + 30, 220, 14, 0, TAU); g.fill(); }
  for (let i = 0; i < 14; i++) { g.globalAlpha = 0.08 + R() * 0.1; g.fillStyle = '#3a3036'; ell(g, 300 + R() * 700, 60 + R() * 200, 60 + R() * 80, 30 + R() * 40); }
  g.globalAlpha = 1;
  paintGround(g, { ...THEMES.dawn, ground: ['#6a5a50', '#2a2420'] }, R, 8);
  tiles(g, GROUND - 36, '#7a6a60', 'rgba(30,20,20,0.35)');
  brushOver6(g, 700, '#f8e2bd', '#1a1418', 223);
  return c;
}

/* The passage cut up through the rock to the castle (1221, 1394-1396): rock on both sides, torches, steps climbing
   into the dark, and the castle gate at the top. After Tariel has passed, its leaves lie in pieces. */
export function makeKajetiPassage(broken) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), R = rng(broken ? 232 : 231);
  const sky = g.createLinearGradient(0, 0, 0, 300); sky.addColorStop(0, '#6b5577'); sky.addColorStop(1, '#f4c38e');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // the steps climbing up between the rock walls
  g.fillStyle = '#4a3e44'; g.beginPath(); g.moveTo(380, GROUND - 30); g.lineTo(560, 120); g.lineTo(720, 120); g.lineTo(900, GROUND - 30); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
  for (let i = 0; i < 18; i++) { const t = i / 18, y = lerp(GROUND - 40, 130, t), w = lerp(520, 160, t); g.beginPath(); g.moveTo(640 - w / 2, y); g.lineTo(640 + w / 2, y); g.stroke(); }
  // the castle gate at the top
  g.fillStyle = '#2a2026'; g.fillRect(560, 30, 160, 100); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(560, 30, 160, 100);
  for (let x = 560; x < 720; x += 20) g.fillRect(x, 18, 12, 14);
  g.fillStyle = broken ? '#f4c38e' : '#0a0808'; archPath(g, 610, 130, 60, 80); g.fill();
  rockWall(g, R, [[0, 0], [560, 0], [560, 120], [380, GROUND - 30], [0, GROUND - 30]], '#3a3038', '#7a6870', 700);
  rockWall(g, R, [[W, 0], [720, 0], [720, 120], [900, GROUND - 30], [W, GROUND - 30]], '#3a3038', '#7a6870', 700);
  for (const [x, y] of [[300, 260], [980, 260], [470, 170], [810, 170]]) torch6(g, x, y);
  g.fillStyle = '#2a2226'; g.fillRect(0, GROUND - 30, W, H);
  if (broken) {
    // the gate's leaves flung aside, a bank of shattered armour, broken blades (1394-1395)
    for (const [x, a] of [[220, -0.3], [1040, 0.25]]) { g.save(); g.translate(x, GROUND - 40); g.rotate(a); g.fillStyle = '#4a2e1c'; g.strokeStyle = INK; g.lineWidth = 3; g.fillRect(-90, -24, 180, 48); g.strokeRect(-90, -24, 180, 48); g.fillStyle = '#2a2a2a'; g.fillRect(-60, -24, 8, 48); g.fillRect(40, -24, 8, 48); g.restore(); }
    for (let i = 0; i < 60; i++) {
      const x = 120 + R() * 1040, y = GROUND - 30 - R() * 14, a = R() * Math.PI;
      g.strokeStyle = R() < 0.5 ? '#9aa0a8' : '#6a6e74'; g.lineWidth = 2 + R() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (10 + R() * 24), y - Math.sin(a) * 8); g.stroke();
    }
    for (let i = 0; i < 12; i++) { g.fillStyle = R() < 0.5 ? '#5a5e66' : '#3a3236'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.ellipse(140 + R() * 1000, GROUND - 34, 14, 7, R(), 0, TAU); g.fill(); g.stroke(); }
  }
  brushOver6(g, 800, '#f4c38e', '#0a0608', broken ? 234 : 233);
  return c;
}

Object.assign(BG_MAKERS, {
  treasury: () => makeTreasury(), kajetiDawn: () => makeKajetiDawn(), kajetiGate: () => makeKajetiGate(),
  kajetiPassage: () => makeKajetiPassage(false), kajetiPassageBroken: () => makeKajetiPassage(true),
});
