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
   swords. Each wears it over his own colours. The hauberk is mail to the wrists and knees, with a cuirass and shoulder
   guards of laced steel plates over it (view3d/armour.js), laced in each knight's own colour. */
export const MAIL = { cloth: '#8a9098', clothDark: '#5e646c', mail: true };
const deviPlates = lacing => ({ lamellar: { plates: '#a9b0b8', lacing } });
Object.assign(LOOK, {
  avtandilDevi: {
    ...LOOK.avtandil,
    ...MAIL,
    ...deviPlates('#8e2b22'),
    trim: '#d9a441',
    coat: 0.45,
    cape: '#d6a12e',
    hat: 'helm',
    plume: '#f8f4ec',
    blade: '#eef2f6',
  },
  tarielDevi: {
    ...LOOK.tariel,
    ...MAIL,
    ...deviPlates('#3e2414'),
    trim: '#7a4a1e',
    coat: 0.35,
    bareArms: false,
    hat: 'helm',
    blade: '#eef2f6',
  },
  pridonDevi: {
    ...LOOK.pridon,
    ...MAIL,
    ...deviPlates('#2e4a7a'),
    trim: '#d0d8e0',
    coat: 0.45,
    cape: '#3a5a8a',
    hat: 'helm',
    blade: '#eef2f6',
  },
  // Nuradin's herdsmen (1351-1354): sheepskins, bare heads or felt caps, bows and a torch
  herdsman: {
    cloth: '#c8b48a',
    clothDark: '#9a8660',
    trim: '#5a4430',
    leg: '#5a4a3a',
    legDark: '#3e3328',
    skin: '#c08a60',
    hair: '#2a1a10',
    sash: '#5a4430',
    boots: '#4a3424',
    coat: 0.35,
    hat: 'cap',
    capCol: '#5a4430',
    moustache: true,
    noSword: true,
    horse: '#9a7a52',
  },
  herdsman2: {
    cloth: '#8a6a44',
    clothDark: '#5e482e',
    trim: '#c8b48a',
    leg: '#3a3028',
    legDark: '#28201a',
    skin: '#b07850',
    hair: '#1a100a',
    sash: '#c8b48a',
    boots: '#3a2a1c',
    coat: 0.3,
    hat: 'scarf',
    scarf: '#c8b48a',
    beard: true,
    noSword: true,
    horse: '#5a3a22',
  },
  /* the Kajis: men, not demons (1223), banded together; dark iron and oxblood, faces half covered. Their armour is of
     blackened plates laced with red (view3d/armour.js), and their helms of dark iron */
  kajiGuard: {
    cloth: '#3a3236',
    clothDark: '#241e22',
    trim: '#8a2a22',
    leg: '#2a2226',
    legDark: '#1a1416',
    skin: '#b07a58',
    hair: '#120c0a',
    sash: '#8a2a22',
    boots: '#1c1416',
    coat: 0.4,
    hat: 'helm',
    mask: true,
    blade: '#b8bcc0',
    horse: '#2a2226',
    lamellar: { plates: '#46444a', lacing: '#8a2a22' },
    helmCol: '#55545a',
  },
  kajiGuard2: {
    cloth: '#5a2a26',
    clothDark: '#3e1c1a',
    trim: '#3a3236',
    leg: '#2a2226',
    legDark: '#1a1416',
    skin: '#a87050',
    hair: '#120c0a',
    sash: '#3a3236',
    boots: '#1c1416',
    coat: 0.35,
    hat: 'helm',
    beard: true,
    blade: '#b8bcc0',
    lamellar: { plates: '#46444a', lacing: '#8a2a22' },
    helmCol: '#55545a',
  },
  kajiKnight: {
    cloth: '#4a4a52',
    clothDark: '#30303a',
    trim: '#c8a040',
    leg: '#5a2a26',
    legDark: '#3e1c1a',
    skin: '#c08a66',
    hair: '#1a100a',
    sash: '#c8a040',
    boots: '#2a1e16',
    coat: 0.5,
    cape: '#5a2a26',
    hat: 'helm',
    moustache: true,
    blade: '#c8ccd0',
    lamellar: { plates: '#3a383e', lacing: '#c8a040' },
    helmCol: '#4a494f',
  },
  kajiGateCaptain: {
    cloth: '#2a2a30',
    clothDark: '#1a1a20',
    trim: '#c8a040',
    leg: '#7a2a22',
    legDark: '#541c18',
    skin: '#b88058',
    hair: '#1a100a',
    sash: '#c8a040',
    boots: '#1c1416',
    coat: 0.6,
    cape: '#7a2a22',
    hat: 'helm',
    plume: '#7a2a22',
    beard: true,
    blade: '#d8dde2',
    lamellar: { plates: '#3a383e', lacing: '#c8a040' },
    helmCol: '#4a494f',
  },
  kajiPassageCaptain: {
    cloth: '#1e1a1e',
    clothDark: '#120e12',
    trim: '#d9a441',
    leg: '#3a3236',
    legDark: '#241e22',
    skin: '#c08a66',
    hair: '#3a3030',
    sash: '#d9a441',
    boots: '#120e12',
    coat: 0.7,
    cape: '#3a1416',
    hat: 'helm',
    plume: '#d9a441',
    beard: true,
    blade: '#e0e4e8',
    lamellar: { plates: '#3a383e', lacing: '#c8a040' },
    helmCol: '#4a494f',
  },
});
// with his helmet raised: his hair, thrown back, became him well
LOOK.tarielHelmetOff = { ...LOOK.tarielDevi, hat: null };
// Nestan when they find her: she had cut the fringe from her veil, and her hair was bare (1286)
LOOK.nestanFreed = { ...LOOK.nestanCaptive, longHair: true };
delete LOOK.nestanFreed.hat;
delete LOOK.nestanFreed.veil;

Object.assign(PORTRAIT, {
  'A herdsman': 'herdsman',
  'The herdsmen': 'herdsman2',
  'A Kaji guard': 'kajiGuard',
  'A Kaji': 'kajiGuard2',
  'A Kaji knight': 'kajiKnight',
  'The captain of the gate': 'kajiGateCaptain',
  'The captain of the passage': 'kajiPassageCaptain',
  "One of Pridon's men": 'pridonMan',
});

Object.assign(MOODS, {
  battle: { root: 147, scale: [0, 1, 3, 5, 7, 8, 10], gap: [0.25, 0.7], vol: 0.035 },
});

/* ---------- painted scenes ---------- */
export function brushOver6(layer, n, light, dark, seed) {
  const random = rng(seed);
  layer.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    layer.globalAlpha = 0.03 + random() * 0.06;
    layer.strokeStyle = random() < 0.5 ? light : dark;
    layer.lineWidth = 2 + random() * 7;
    const x = random() * W;
    const y = random() * H;
    const a = (random() - 0.5) * 0.8;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40);
    layer.stroke();
  }
  layer.globalAlpha = 1;
}
export function glow6(layer, x, y, r, a, color = '255,190,110') {
  const gradient = layer.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, `rgba(${color},${a})`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  layer.fillStyle = gradient;
  layer.fillRect(x - r, y - r, r * 2, r * 2);
}
export function rockWall(layer, random, pts, fill, crack, n) {
  layer.fillStyle = fill;
  layer.strokeStyle = INK;
  layer.lineWidth = 3;
  layer.beginPath();
  layer.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) layer.lineTo(x, y);
  layer.closePath();
  layer.fill();
  layer.stroke();
  layer.save();
  layer.clip();
  for (let i = 0; i < n; i++) {
    const x = random() * W;
    const y = random() * H;
    layer.globalAlpha = 0.08 + random() * 0.14;
    layer.strokeStyle = random() < 0.5 ? crack : 'rgba(0,0,0,0.6)';
    layer.lineWidth = 2 + random() * 7;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + (random() - 0.5) * 30, y + 20 + random() * 40);
    layer.stroke();
  }
  layer.restore();
  layer.globalAlpha = 1;
}
export function torch6(layer, x, y) {
  glow6(layer, x, y - 10, 90, 0.55);
  layer.fillStyle = '#3a2418';
  layer.fillRect(x - 3, y, 6, 26);
  layer.fillStyle = '#ffb050';
  layer.beginPath();
  layer.moveTo(x - 6, y);
  layer.quadraticCurveTo(x, y - 26, x + 6, y);
  layer.closePath();
  layer.fill();
  layer.fillStyle = '#fff0b0';
  ell(layer, x, y - 5, 2.5, 4);
}

/* The devis' treasury in the caves (1341-1345): forty doors broken in, heaps of gold and pearls in the torchlight,
   and the sealed coffer with the writing on it. */
export function makeTreasury() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const layer = canvas.getContext('2d');
  const random = rng(201);
  layer.fillStyle = '#0e0a0a';
  layer.fillRect(0, 0, W, H);
  rockWall(
    layer,
    random,
    [
      [0, 0],
      [W, 0],
      [W, GROUND - 30],
      [0, GROUND - 30],
    ],
    '#2a201c',
    '#5a4434',
    900,
  );
  // the doors, one after another into the dark, some broken
  for (let i = 0; i < 6; i++) {
    const x = 70 + i * 205;
    const w = 110 - i * 4;
    const h = 230 - i * 6;
    const y = GROUND - 36;
    layer.fillStyle = '#060404';
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x, y - h + 40);
    layer.quadraticCurveTo(x + w / 2, y - h - 20, x + w, y - h + 40);
    layer.lineTo(x + w, y);
    layer.closePath();
    layer.fill();
    layer.strokeStyle = '#6a5038';
    layer.lineWidth = 5;
    layer.stroke();
    if (i % 2 === 0) {
      layer.save();
      layer.translate(x + w * 0.7, y - 10);
      layer.rotate(-1.2 + random() * 0.3);
      layer.fillStyle = '#5a3a22';
      layer.fillRect(0, -16, h * 0.7, 32);
      layer.strokeStyle = INK;
      layer.lineWidth = 2;
      layer.strokeRect(0, -16, h * 0.7, 32);
      layer.fillStyle = '#2a2a2a';
      layer.fillRect(h * 0.2, -16, 6, 32);
      layer.restore();
    }
    glow6(layer, x + w / 2, y - h / 2, 80, 0.12, '255,200,120');
  }
  for (const x of [180, 590, 1000]) torch6(layer, x, 220);
  // heaps of gold and pearls
  const heap = (x, w, h, gold) => {
    layer.fillStyle = gold ? '#b8862a' : '#d8d0c0';
    layer.strokeStyle = INK;
    layer.lineWidth = 2;
    layer.beginPath();
    layer.moveTo(x - w, GROUND - 30);
    layer.quadraticCurveTo(x, GROUND - 30 - h * 2, x + w, GROUND - 30);
    layer.closePath();
    layer.fill();
    layer.stroke();
    for (let i = 0; i < w * 1.4; i++) {
      const angle = random() * Math.PI;
      const d = Math.sqrt(random());
      layer.fillStyle = gold
        ? random() < 0.5
          ? '#f0c860'
          : '#e0a83a'
        : random() < 0.5
          ? '#ffffff'
          : '#e8dcc8';
      ell(
        layer,
        x + Math.cos(angle) * w * d * 0.9,
        GROUND - 32 - Math.sin(angle) * h * d * 0.9,
        3,
        3,
      );
    }
    for (let i = 0; i < 4; i++) {
      layer.fillStyle = ['#c82a2a', '#2a8a4a', '#2a4ac8'][Math.floor(random() * 3)];
      ell(layer, x + (random() - 0.5) * w, GROUND - 36 - random() * h * 0.6, 4, 4);
    }
  };
  heap(260, 120, 50, true);
  heap(470, 70, 34, false);
  heap(860, 140, 56, true);
  heap(1120, 80, 30, false);
  glow6(layer, 560, GROUND - 60, 420, 0.22, '255,200,110');
  // the sealed coffer, set on a ledge, emerald green
  layer.fillStyle = '#1e5a3a';
  layer.strokeStyle = INK;
  layer.lineWidth = 3;
  layer.fillRect(620, GROUND - 120, 160, 90);
  layer.strokeRect(620, GROUND - 120, 160, 90);
  layer.fillStyle = '#2f7a4e';
  layer.beginPath();
  layer.moveTo(612, GROUND - 120);
  layer.quadraticCurveTo(700, GROUND - 168, 788, GROUND - 120);
  layer.closePath();
  layer.fill();
  layer.stroke();
  layer.fillStyle = '#d9a441';
  layer.fillRect(690, GROUND - 104, 20, 20);
  layer.fillRect(620, GROUND - 76, 160, 5);
  layer.fillStyle = 'rgba(240,220,170,0.6)';
  for (let i = 0; i < 5; i++) layer.fillRect(632, GROUND - 60 + i * 5, 50 + random() * 80, 1.5);
  layer.fillStyle = '#1a1210';
  layer.fillRect(0, GROUND - 30, W, H);
  layer.fillStyle = 'rgba(255,190,110,0.1)';
  layer.beginPath();
  layer.ellipse(640, GROUND, 520, 60, 0, 0, TAU);
  layer.fill();
  brushOver6(layer, 900, '#e8c890', '#050302', 203);
  return canvas;
}

/* Kajeti from the plain at first light: the city on its high rock, the passage climbing to the castle, the walls and
   three gates; the morning they ride in (1388-1390). */
export function makeKajetiDawn() {
  const canvas = makeBackdrop(THEMES.dawn, 211);
  const layer = canvas.getContext('2d');
  const random = rng(212);
  rockWall(
    layer,
    random,
    [
      [330, GROUND - 36],
      [400, 380],
      [450, 210],
      [520, 120],
      [700, 100],
      [800, 150],
      [850, 300],
      [900, 440],
      [960, GROUND - 36],
    ],
    '#5a4a5a',
    '#a08a90',
    500,
  );
  layer.fillStyle = '#3a3040';
  for (const [x, w, h] of [
    [520, 60, 110],
    [590, 110, 80],
    [700, 50, 130],
    [560, 40, 150],
  ]) {
    layer.fillRect(x, 110 - h, w, h + 10);
    for (let k = 0; k < w; k += 14) layer.fillRect(x + k, 104 - h, 8, 8);
  }
  layer.strokeStyle = 'rgba(60,40,50,0.6)';
  layer.lineWidth = 4;
  layer.beginPath();
  layer.moveTo(640, GROUND - 60);
  for (let i = 0; i < 9; i++) layer.lineTo(i % 2 ? 560 : 720, GROUND - 60 - (i + 1) * 42);
  layer.stroke();
  layer.fillStyle = '#4a3e4a';
  layer.fillRect(0, GROUND - 130, W, 100);
  layer.strokeStyle = INK;
  layer.lineWidth = 3;
  layer.strokeRect(-2, GROUND - 130, W + 4, 100);
  for (let x = 0; x < W; x += 24) layer.fillRect(x, GROUND - 142, 14, 14);
  for (const gx of [180, 640, 1100]) {
    layer.fillStyle = '#1a1418';
    archPath(layer, gx - 40, GROUND - 30, 80, 90);
    layer.fill();
  }
  for (let i = 0; i < 50; i++) {
    const x = random() * W;
    layer.fillStyle = '#2a2026';
    layer.fillRect(x, GROUND - 150 - random() * 6, 3, 8);
  }
  for (const x of [120, 300, 980, 1180]) {
    layer.fillStyle = '#7a2a22';
    layer.fillRect(x, GROUND - 200, 3, 60);
    layer.beginPath();
    layer.moveTo(x + 3, GROUND - 200);
    layer.lineTo(x + 34, GROUND - 190);
    layer.lineTo(x + 3, GROUND - 180);
    layer.fill();
  }
  paintGround(layer, THEMES.dawn, random, 7);
  brushOver6(layer, 600, '#f8e2bd', '#24304f', 213);
  return canvas;
}

/* In the gateway: the city wall side-on with the great gate thrown open, smoke and dawn light, Kaji banners (1390-1392). */
export function makeKajetiGate() {
  const canvas = makeBackdrop(THEMES.dawn, 221);
  const layer = canvas.getContext('2d');
  const random = rng(222);
  // the wall and its gate tower
  layer.fillStyle = '#5a4e52';
  layer.fillRect(0, 150, W, GROUND - 150);
  layer.strokeStyle = INK;
  layer.lineWidth = 3;
  layer.strokeRect(-2, 150, W + 4, GROUND - 150);
  for (let x = 0; x < W; x += 34) {
    layer.fillRect(x, 126, 22, 26);
    layer.strokeRect(x, 126, 22, 26);
  }
  layer.strokeStyle = 'rgba(0,0,0,0.3)';
  layer.lineWidth = 2;
  for (let y = 180, r = 0; y < GROUND; y += 40, r++) {
    layer.beginPath();
    layer.moveTo(0, y);
    layer.lineTo(W, y);
    layer.stroke();
    for (let x = (r % 2) * 40; x < W; x += 80) {
      layer.beginPath();
      layer.moveTo(x, y);
      layer.lineTo(x, y + 40);
      layer.stroke();
    }
  }
  // the gateway, open, with the city beyond in the light
  const gx = 470;
  const gw = 340;
  layer.save();
  archPath(layer, gx, GROUND - 30, gw, 380);
  layer.clip();
  const sky = layer.createLinearGradient(0, GROUND - 420, 0, GROUND);
  sky.addColorStop(0, '#f4c38e');
  sky.addColorStop(1, '#d9886a');
  layer.fillStyle = sky;
  layer.fillRect(gx, GROUND - 420, gw, 420);
  layer.fillStyle = '#6a5866';
  for (const [x, w, h] of [
    [gx, 80, 140],
    [gx + 90, 60, 200],
    [gx + 160, 100, 120],
    [gx + 270, 70, 170],
  ]) {
    layer.fillRect(x, GROUND - 30 - h, w, h);
  }
  layer.fillStyle = '#5a4a5a';
  layer.beginPath();
  layer.moveTo(gx + 120, GROUND - 230);
  layer.lineTo(gx + 170, GROUND - 400);
  layer.lineTo(gx + 240, GROUND - 410);
  layer.lineTo(gx + 280, GROUND - 230);
  layer.closePath();
  layer.fill();
  layer.restore();
  layer.strokeStyle = '#2a2226';
  layer.lineWidth = 14;
  archPath(layer, gx, GROUND - 30, gw, 380);
  layer.stroke();
  // the gate leaves, thrown wide
  for (const [x, dir] of [
    [gx - 10, -1],
    [gx + gw + 10, 1],
  ]) {
    layer.fillStyle = '#4a2e1c';
    layer.strokeStyle = INK;
    layer.lineWidth = 3;
    layer.beginPath();
    layer.moveTo(x, GROUND - 30);
    layer.lineTo(x + dir * 70, GROUND - 60);
    layer.lineTo(x + dir * 70, GROUND - 330);
    layer.lineTo(x, GROUND - 360);
    layer.closePath();
    layer.fill();
    layer.stroke();
    layer.fillStyle = '#2a2a2a';
    for (const y of [GROUND - 110, GROUND - 230]) {
      layer.beginPath();
      layer.moveTo(x, y);
      layer.lineTo(x + dir * 70, y + 10);
      layer.lineTo(x + dir * 70, y + 22);
      layer.lineTo(x, y + 12);
      layer.fill();
    }
  }
  // banners of the Kajis, and smoke
  for (const x of [200, 1080]) {
    layer.fillStyle = '#7a2a22';
    layer.strokeStyle = INK;
    layer.lineWidth = 2;
    layer.fillRect(x, 160, 60, 150);
    layer.strokeRect(x, 160, 60, 150);
    layer.fillStyle = '#c8a040';
    layer.beginPath();
    layer.arc(x + 30, 220, 14, 0, TAU);
    layer.fill();
  }
  for (let i = 0; i < 14; i++) {
    layer.globalAlpha = 0.08 + random() * 0.1;
    layer.fillStyle = '#3a3036';
    ell(layer, 300 + random() * 700, 60 + random() * 200, 60 + random() * 80, 30 + random() * 40);
  }
  layer.globalAlpha = 1;
  paintGround(layer, { ...THEMES.dawn, ground: ['#6a5a50', '#2a2420'] }, random, 8);
  tiles(layer, GROUND - 36, '#7a6a60', 'rgba(30,20,20,0.35)');
  brushOver6(layer, 700, '#f8e2bd', '#1a1418', 223);
  return canvas;
}

/* The passage cut up through the rock to the castle (1221, 1394-1396): rock on both sides, torches, steps climbing
   into the dark, and the castle gate at the top. After Tariel has passed, its leaves lie in pieces. */
export function makeKajetiPassage(broken) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const layer = canvas.getContext('2d');
  const random = rng(broken ? 232 : 231);
  const sky = layer.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, '#6b5577');
  sky.addColorStop(1, '#f4c38e');
  layer.fillStyle = sky;
  layer.fillRect(0, 0, W, H);
  // the steps climbing up between the rock walls
  layer.fillStyle = '#4a3e44';
  layer.beginPath();
  layer.moveTo(380, GROUND - 30);
  layer.lineTo(560, 120);
  layer.lineTo(720, 120);
  layer.lineTo(900, GROUND - 30);
  layer.closePath();
  layer.fill();
  layer.strokeStyle = 'rgba(0,0,0,0.35)';
  layer.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    const y = lerp(GROUND - 40, 130, t);
    const w = lerp(520, 160, t);
    layer.beginPath();
    layer.moveTo(640 - w / 2, y);
    layer.lineTo(640 + w / 2, y);
    layer.stroke();
  }
  // the castle gate at the top
  layer.fillStyle = '#2a2026';
  layer.fillRect(560, 30, 160, 100);
  layer.strokeStyle = INK;
  layer.lineWidth = 3;
  layer.strokeRect(560, 30, 160, 100);
  for (let x = 560; x < 720; x += 20) layer.fillRect(x, 18, 12, 14);
  layer.fillStyle = broken ? '#f4c38e' : '#0a0808';
  archPath(layer, 610, 130, 60, 80);
  layer.fill();
  rockWall(
    layer,
    random,
    [
      [0, 0],
      [560, 0],
      [560, 120],
      [380, GROUND - 30],
      [0, GROUND - 30],
    ],
    '#3a3038',
    '#7a6870',
    700,
  );
  rockWall(
    layer,
    random,
    [
      [W, 0],
      [720, 0],
      [720, 120],
      [900, GROUND - 30],
      [W, GROUND - 30],
    ],
    '#3a3038',
    '#7a6870',
    700,
  );
  for (const [x, y] of [
    [300, 260],
    [980, 260],
    [470, 170],
    [810, 170],
  ]) {
    torch6(layer, x, y);
  }
  layer.fillStyle = '#2a2226';
  layer.fillRect(0, GROUND - 30, W, H);
  if (broken) {
    // the gate's leaves flung aside, a bank of shattered armour, broken blades (1394-1395)
    for (const [x, a] of [
      [220, -0.3],
      [1040, 0.25],
    ]) {
      layer.save();
      layer.translate(x, GROUND - 40);
      layer.rotate(a);
      layer.fillStyle = '#4a2e1c';
      layer.strokeStyle = INK;
      layer.lineWidth = 3;
      layer.fillRect(-90, -24, 180, 48);
      layer.strokeRect(-90, -24, 180, 48);
      layer.fillStyle = '#2a2a2a';
      layer.fillRect(-60, -24, 8, 48);
      layer.fillRect(40, -24, 8, 48);
      layer.restore();
    }
    for (let i = 0; i < 60; i++) {
      const x = 120 + random() * 1040;
      const y = GROUND - 30 - random() * 14;
      const angle = random() * Math.PI;
      layer.strokeStyle = random() < 0.5 ? '#9aa0a8' : '#6a6e74';
      layer.lineWidth = 2 + random() * 3;
      layer.beginPath();
      layer.moveTo(x, y);
      layer.lineTo(x + Math.cos(angle) * (10 + random() * 24), y - Math.sin(angle) * 8);
      layer.stroke();
    }
    for (let i = 0; i < 12; i++) {
      layer.fillStyle = random() < 0.5 ? '#5a5e66' : '#3a3236';
      layer.strokeStyle = INK;
      layer.lineWidth = 1.5;
      layer.beginPath();
      layer.ellipse(140 + random() * 1000, GROUND - 34, 14, 7, random(), 0, TAU);
      layer.fill();
      layer.stroke();
    }
  }
  brushOver6(layer, 800, '#f4c38e', '#0a0608', broken ? 234 : 233);
  return canvas;
}

Object.assign(BG_MAKERS, {
  treasury: () => makeTreasury(),
  kajetiDawn: () => makeKajetiDawn(),
  kajetiGate: () => makeKajetiGate(),
  kajetiPassage: () => makeKajetiPassage(false),
  kajetiPassageBroken: () => makeKajetiPassage(true),
});
