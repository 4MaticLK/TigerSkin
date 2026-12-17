import { GROUND, H, INK, MOODS, TAU, W, ctx, ell, lerp, rng } from '../../engine/core.js';
import { LOOK } from '../../engine/fighter.js';
import { THEMES, makeBackdrop, makeHall, paintGround } from '../../engine/paint.js';
import { BG_MAKERS, PORTRAIT, Stage } from '../../engine/ui.js';
/* Chapter 2 art: the people of India, Khataeti, Khwarazm and Mulghazanzar; new skies, music modes and painted scenes.
   Everything here adds to the engine's shared tables (LOOK, PORTRAIT, THEMES, MOODS, BG_MAKERS). */

Object.assign(LOOK, {
  // young Tariel at the Indian court, before the panther skin: a prince's coat, a white turban with a feather
  tarielYoung: {
    cloth: '#1f6e6a',
    clothDark: '#144a47',
    trim: '#e3b85a',
    leg: '#b8402a',
    legDark: '#82301e',
    skin: '#c98e64',
    hair: '#140c08',
    sash: '#e3b85a',
    boots: '#d9a441',
    coat: 0.4,
    blade: '#d8dde2',
    hat: 'turban',
    turban: '#f2ead8',
    plume: '#f8f4ec',
    horse: '#1c1714',
  },
  parsadan: {
    cloth: '#c8742a',
    clothDark: '#8e4e1a',
    trim: '#e3b85a',
    leg: '#5a3a22',
    legDark: '#3e2816',
    skin: '#c98e64',
    hair: '#4a4040',
    sash: '#5a2a6a',
    boots: '#d9a441',
    coat: 0.95,
    cape: '#5a2a6a',
    beard: true,
    crown: true,
    noSword: true,
    horse: '#f0ece0',
  },
  queen: {
    cloth: '#6a2a5a',
    clothDark: '#4a1a3e',
    trim: '#e3b85a',
    leg: '#4a1a3e',
    legDark: '#33122b',
    skin: '#d4a07a',
    hair: '#1a100a',
    dress: true,
    hat: 'veil',
    veil: '#f2ead8',
    crown: true,
    noSword: true,
  },
  /* The proud daughter of King Parsadan, in her garden tower. Told apart from Tinatin (purple, ermine, a gold circlet)
     by colour and by shape: a slim saffron gown with a gold girdle, a long rose veil that falls to her knees, pearls
     across her brow and on her breast, and two long black braids tied with gold, after the player's sketches. Her
     captive and freed looks are in chapter5/art.js and chapter6/art.js. */
  nestan: {
    cloth: '#d6952c',
    clothDark: '#97601a',
    trim: '#a8344e',
    leg: '#7e2a3c',
    legDark: '#561c2a',
    skin: '#e2b08c',
    hair: '#140c08',
    sash: '#e3b85a',
    dress: true,
    longHair: true,
    braids: '#e3b85a', // the gold ties at their ends (view3d/drapes.js)
    hat: 'veil',
    veil: '#d98497',
    veilHem: 0.42, // metres above the ground: to the knees
    pearls: '#f4ecd8', // view3d/jewels.js
    noSword: true,
  },
  asmatYoung: {
    cloth: '#6b4a6a',
    clothDark: '#4a3149',
    trim: '#c9a46a',
    leg: '#4a3149',
    legDark: '#33213a',
    skin: '#d8a682',
    hair: '#24160e',
    dress: true,
    hat: 'veil',
    veil: '#e8dcc4',
    noSword: true,
  },
  davar: {
    cloth: '#2a2238',
    clothDark: '#1a1424',
    trim: '#8a7aa0',
    leg: '#1a1424',
    legDark: '#100c16',
    skin: '#c99470',
    hair: '#3a3038',
    dress: true,
    hat: 'veil',
    veil: '#4a3a5a',
    noSword: true,
  },
  courtier: {
    cloth: '#d8c8a0',
    clothDark: '#a8987a',
    trim: '#1f5e5a',
    leg: '#5a4a3a',
    legDark: '#3e3328',
    skin: '#c08860',
    hair: '#1a100a',
    sash: '#1f5e5a',
    boots: '#7a4a2a',
    coat: 0.8,
    hat: 'turban',
    turban: '#e8dcc0',
    moustache: true,
    noSword: true,
  },
  soldier: {
    cloth: '#2a6a62',
    clothDark: '#1a4a44',
    trim: '#c9a46a',
    leg: '#3a3a3a',
    legDark: '#2a2a2a',
    skin: '#c08860',
    hair: '#1a100a',
    sash: '#c9a46a',
    boots: '#5a3a22',
    coat: 0.3,
    hat: 'turban',
    turban: '#d8c8a0',
    blade: '#c0c4c8',
    horse: '#7a5030',
  },
  poor: {
    cloth: '#8a7a64',
    clothDark: '#5e5242',
    trim: '#6a5a44',
    leg: '#4a4034',
    legDark: '#332c24',
    skin: '#b88058',
    hair: '#2a1a12',
    hat: 'scarf',
    scarf: '#a89878',
    noSword: true,
  },
  envoy: {
    cloth: '#4a5a6a',
    clothDark: '#33404c',
    trim: '#c0a060',
    leg: '#2a2a30',
    legDark: '#1c1c22',
    skin: '#c99470',
    hair: '#1a1210',
    sash: '#c0a060',
    boots: '#3a2a22',
    coat: 0.85,
    hat: 'cap',
    beard: true,
    noSword: true,
    horse: '#5a5048',
  },
  /* the Khatavian riders of the steppe: a quilted coat of deep blue and the tall white felt hat with its fur brim
     (view3d/hats.js), so that they are never taken for the Kajis' dark iron or the bandits' sheepskins */
  khatavian: {
    cloth: '#2c3a5e',
    clothDark: '#1c2640',
    trim: '#d8c8a0',
    leg: '#3a3026',
    legDark: '#28201a',
    skin: '#c99470',
    hair: '#120c0a',
    sash: '#a8342a',
    boots: '#2a1c14',
    coat: 0.35,
    hat: 'kalpak',
    moustache: true,
    blade: '#c9ced2',
    horse: '#4a3a2a',
    quilt: true,
    capCol: '#e6dcc4',
    fur: '#5a3a22',
  },
  ramaz: {
    cloth: '#3a4a5a',
    clothDark: '#25313d',
    trim: '#b0b8c0',
    leg: '#22282e',
    legDark: '#161a1e',
    skin: '#c08a66',
    hair: '#2a2a2a',
    sash: '#b0b8c0',
    boots: '#1a1e22',
    coat: 0.35,
    cape: '#202830',
    hat: 'helm',
    beard: true,
    blade: '#d8dde2',
    horse: '#6a6a6a',
  },
  elder: {
    cloth: '#7a6a50',
    clothDark: '#54493a',
    trim: '#a08a60',
    leg: '#4a4034',
    legDark: '#332c24',
    skin: '#c99470',
    hair: '#d8d0c4',
    sash: '#54493a',
    boots: '#4a3a2a',
    coat: 0.9,
    hat: 'cap',
    beard: true,
    noSword: true,
  },
  khwarazm: {
    cloth: '#e8e0c8',
    clothDark: '#b8ae94',
    trim: '#2f8a5a',
    leg: '#3a4a3a',
    legDark: '#26322a',
    skin: '#d4a07a',
    hair: '#1a100a',
    sash: '#2f8a5a',
    boots: '#2f6a4a',
    coat: 0.6,
    cape: '#2f6a4a',
    hat: 'turban',
    turban: '#2f8a5a',
    plume: '#f0ead8',
    blade: '#e0e4e8',
  },
  kguard: {
    cloth: '#2f6a4a',
    clothDark: '#1f4a32',
    trim: '#c9a46a',
    leg: '#2a2a2a',
    legDark: '#1c1c1c',
    skin: '#c99470',
    hair: '#1a100a',
    sash: '#c9a46a',
    boots: '#1c1c1c',
    coat: 0.25,
    hat: 'helm',
    moustache: true,
    blade: '#c0c4c8',
  },
  pridon: {
    cloth: '#3a5a8a',
    clothDark: '#26406a',
    trim: '#d0d8e0',
    leg: '#8a3a2a',
    legDark: '#5e281c',
    skin: '#d6a27c',
    hair: '#5a3a20',
    sash: '#d0d8e0',
    boots: '#c8a050',
    coat: 0.4,
    hat: 'turban',
    turban: '#e8e4dc',
    plume: '#3a5a8a',
    moustache: true,
    blade: '#d8dde2',
    horse: '#1c1714',
  },
  kinsman: {
    cloth: '#6a4a2a',
    clothDark: '#4a321c',
    trim: '#a08050',
    leg: '#2a2018',
    legDark: '#1c1610',
    skin: '#c99470',
    hair: '#2a1a10',
    sash: '#a08050',
    boots: '#2a1c14',
    coat: 0.3,
    cape: '#4a2a1a',
    hat: 'helm',
    beard: true,
    blade: '#c9ced2',
    horse: '#6a4a30',
  },
  pridonMan: {
    cloth: '#4a6a9a',
    clothDark: '#30487a',
    trim: '#d0d8e0',
    leg: '#2a3040',
    legDark: '#1c2030',
    skin: '#d0a07a',
    hair: '#2a1a10',
    sash: '#d0d8e0',
    boots: '#3a2a22',
    coat: 0.3,
    hat: 'turban',
    turban: '#d8d4cc',
    blade: '#c0c4c8',
    horse: '#8a7a6a',
  },
});

Object.assign(PORTRAIT, {
  'Tariel, now': 'tariel',
  'King Parsadan': 'parsadan',
  Parsadan: 'parsadan',
  'The queen': 'queen',
  'Nestan-Darejan': 'nestan',
  Nestan: 'nestan',
  Davar: 'davar',
  Courtier: 'courtier',
  Huntsman: 'soldier',
  Captain: 'soldier',
  Scout: 'soldier',
  Soldier: 'soldier',
  'A beggar': 'poor',
  'Khatavian envoy': 'envoy',
  'Khatavian captain': 'khatavian',
  'King Ramaz': 'ramaz',
  'Village elder': 'elder',
  'Khwarazmian prince': 'khwarazm',
  'Khwarazmian guard': 'kguard',
  Guard: 'kguard',
  'Khatavian messenger': 'envoy',
  "Cousins' champion": 'kinsman',
  Pridon: 'pridon',
  'Nuradin-Pridon': 'pridon',
  "Pridon's cousin": 'kinsman',
  "Pridon's man": 'pridonMan',
  Avtandil: 'avtandil',
});

Object.assign(MOODS, {
  india: { root: 207.6, scale: [0, 1, 4, 5, 7, 8, 11, 12], gap: [0.6, 1.5], vol: 0.032 },
  war: { root: 155.6, scale: [0, 2, 3, 7, 8, 10, 12], gap: [0.35, 0.95], vol: 0.03 },
  night: { root: 138.6, scale: [0, 1, 5, 7, 8, 12], gap: [1.2, 2.6], vol: 0.03 },
  sea: { root: 185, scale: [0, 2, 4, 7, 9, 12], gap: [1.0, 2.4], vol: 0.032 },
});

Object.assign(THEMES, {
  india: {
    sky: ['#3d5a7a', '#8fb0c0', '#f0d8a8', '#f6e6c0'],
    sun: [880, 170],
    sunR: 44,
    sunCol: 'rgba(255,250,230,1)',
    glow: 'rgba(255,236,190,0.4)',
    cloud: '#ffffff',
    layers: [
      { y: 440, amp: 70, f: 0.004, col: '#9aa890', light: '#b0bca2', dark: '#7f8c78' },
      { y: 490, amp: 50, f: 0.007, col: '#5f7a50', light: '#78935e', dark: '#4a6240', trees: true },
      { y: 535, amp: 30, f: 0.012, col: '#3e5a34', light: '#527040', dark: '#2c4426' },
    ],
    mist: 'rgba(246,230,192,0.5)',
    ground: ['#a8804e', '#5a3e24'],
    gLight: '#c8a070',
    gDark: '#4a3220',
    grass: ['#4a6a2a', '#5e7e34', '#78963e'],
    leaf: '#f4a8c0',
    leafN: 16,
    wind: 0.4,
    trees: '#2f4a2a',
  },
  steppe: {
    sky: ['#4a78a8', '#9cbcd0', '#e6dcc0', '#f0dcb0'],
    sun: [300, 140],
    sunR: 42,
    sunCol: 'rgba(255,250,232,1)',
    glow: 'rgba(255,240,200,0.4)',
    cloud: '#ffffff',
    layers: [
      { y: 450, amp: 60, f: 0.003, col: '#b8a890', light: '#ccbca2', dark: '#9a8c76' },
      { y: 500, amp: 40, f: 0.006, col: '#a89060', light: '#c0a872', dark: '#8a744c' },
      { y: 545, amp: 22, f: 0.01, col: '#8a7448', light: '#a08a58', dark: '#6a5838' },
    ],
    mist: 'rgba(236,220,186,0.5)',
    ground: ['#b09a62', '#6a5634'],
    gLight: '#ccb47a',
    gDark: '#584628',
    grass: ['#9a8a4a', '#b0a058', '#827238'],
    leaf: '#d8c49a',
    leafN: 36,
    wind: 1.2,
    trees: '#6a6438',
  },
  sea: {
    sky: ['#1e2a4a', '#4a5a7a', '#c07a6a', '#eab07a', '#f4d4a0'],
    sun: [640, 440],
    sunR: 58,
    sunCol: 'rgba(255,210,150,1)',
    glow: 'rgba(240,140,90,0.45)',
    cloud: '#f0b088',
    layers: [{ y: 440, amp: 40, f: 0.004, col: '#5a4a5a', light: '#6a5a6a', dark: '#4a3c4a' }],
    mist: 'rgba(240,170,120,0.3)',
    ground: ['#c8a878', '#6a5438'],
    gLight: '#e0c494',
    gDark: '#5a4630',
    grass: ['#7a7a4a', '#8a8a54', '#6a6a3e'],
    leaf: '#f0d8b0',
    leafN: 10,
    wind: 0.9,
    trees: '#3a3040',
  },
});

/* ---------- painted scenes ---------- */
export function brushOver(layer, n, light, dark, seed) {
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
export function sidePalm(layer, x, base, h, color, lean = 0) {
  layer.strokeStyle = color;
  layer.lineWidth = 9;
  layer.lineCap = 'round';
  const tx = x + lean;
  const ty = base - h;
  layer.beginPath();
  layer.moveTo(x, base);
  layer.quadraticCurveTo(x + lean * 0.2, base - h * 0.5, tx, ty);
  layer.stroke();
  layer.fillStyle = color;
  for (let i = 0; i < 7; i++) {
    const angle = -Math.PI / 2 + (i - 3) * 0.48;
    const L = 70 + (i % 2) * 18;
    const ex = tx + Math.cos(angle) * L;
    const ey = ty + Math.sin(angle) * L * 0.55 + 30;
    layer.beginPath();
    layer.moveTo(tx, ty);
    layer.quadraticCurveTo(
      tx + Math.cos(angle) * L * 0.5,
      ty + Math.sin(angle) * L * 0.6 - 14,
      ex,
      ey,
    );
    layer.quadraticCurveTo(
      tx + Math.cos(angle) * L * 0.5,
      ty + Math.sin(angle) * L * 0.6 - 2,
      tx,
      ty,
    );
    layer.fill();
  }
}
export function domeSil(layer, x, base, r, color, h = 60) {
  layer.fillStyle = color;
  layer.fillRect(x - r, base - h, r * 2, h);
  layer.beginPath();
  layer.moveTo(x - r, base - h);
  layer.quadraticCurveTo(x - r, base - h - r * 1.3, x, base - h - r * 1.6);
  layer.quadraticCurveTo(x + r, base - h - r * 1.3, x + r, base - h);
  layer.fill();
  layer.fillRect(x - 2, base - h - r * 1.6 - 24, 4, 24);
}
export function tiles(layer, y0, col1, col2) {
  layer.fillStyle = col1;
  layer.fillRect(0, y0, W, H - y0);
  layer.strokeStyle = col2;
  layer.lineWidth = 2;
  for (let i = -20; i < 40; i++) {
    layer.beginPath();
    layer.moveTo(W / 2 + i * 70, y0);
    layer.lineTo(W / 2 + i * 150, H);
    layer.stroke();
  }
  for (let y = y0 + 14, k = 0; y < H; y += 14 + k * 6, k++) {
    layer.beginPath();
    layer.moveTo(0, y);
    layer.lineTo(W, y);
    layer.stroke();
  }
}

/* Nestan's garden: a terrace, palms, and her pavilion on the right with a curtain. */
export function makeGarden(dusk) {
  const th = dusk
    ? {
        ...THEMES.india,
        sky: ['#2a2040', '#6a3a5a', '#c86a5a', '#eaa070', '#f4c890'],
        sun: [300, 470],
        sunCol: 'rgba(255,200,140,1)',
        glow: 'rgba(240,120,80,0.4)',
        mist: 'rgba(230,140,110,0.4)',
      }
    : THEMES.india;
  const canvas = makeBackdrop(th, dusk ? 53 : 51);
  const layer = canvas.getContext('2d');
  const sil = dusk ? '#3a2232' : '#c9b498';
  domeSil(layer, 200, 470, 50, sil, 70);
  domeSil(layer, 330, 470, 30, sil, 40);
  const pc = dusk ? '#2a1a24' : '#2f4a2a';
  sidePalm(layer, 90, 560, 260, pc, 30);
  sidePalm(layer, 560, 560, 230, pc, -20);
  sidePalm(layer, 640, 560, 290, pc, 25);
  // hedges
  layer.fillStyle = dusk ? '#22301e' : '#3a5a2a';
  for (let x = -20; x < W; x += 46) {
    layer.beginPath();
    layer.arc(x, 548, 30, Math.PI, TAU);
    layer.fill();
  }
  tiles(
    layer,
    GROUND - 36,
    dusk ? '#7a5a4a' : '#d8c09a',
    dusk ? 'rgba(40,24,20,0.35)' : 'rgba(120,90,60,0.35)',
  );
  // the pavilion: plinth, slender columns, dome
  const px = 860;
  const pw = 380;
  const top = 170;
  layer.fillStyle = dusk ? '#a8907a' : '#efe0c4';
  layer.fillRect(px - 20, GROUND - 40, pw + 40, 30);
  layer.strokeStyle = INK;
  layer.lineWidth = 3;
  layer.strokeRect(px - 20, GROUND - 40, pw + 40, 30);
  layer.fillStyle = dusk ? 'rgba(60,30,40,0.55)' : 'rgba(120,70,60,0.25)';
  layer.fillRect(px, top + 120, pw, GROUND - 40 - top - 120);
  for (let i = 0; i <= 3; i++) {
    const x = px + (i * pw) / 3;
    layer.fillStyle = dusk ? '#c8b09a' : '#f6ead2';
    layer.fillRect(x - 9, top + 100, 18, GROUND - 40 - top - 100);
    layer.strokeRect(x - 9, top + 100, 18, GROUND - 40 - top - 100);
  }
  layer.fillStyle = dusk ? '#c8b09a' : '#f6ead2';
  layer.fillRect(px - 30, top + 80, pw + 60, 30);
  layer.strokeRect(px - 30, top + 80, pw + 60, 30);
  layer.fillStyle = '#d9a441';
  for (let x = px - 20; x < px + pw + 30; x += 26) ell(layer, x, top + 95, 4, 4);
  layer.fillStyle = dusk ? '#a8505a' : '#c86a6a';
  layer.beginPath();
  layer.moveTo(px - 10, top + 80);
  layer.quadraticCurveTo(px + pw / 2, top - 150, px + pw + 10, top + 80);
  layer.closePath();
  layer.fill();
  layer.stroke();
  layer.fillStyle = '#d9a441';
  layer.fillRect(px + pw / 2 - 3, top - 70, 6, 40);
  if (dusk) {
    const gradient = layer.createRadialGradient(
      px + pw / 2,
      top + 220,
      0,
      px + pw / 2,
      top + 220,
      300,
    );
    gradient.addColorStop(0, 'rgba(255,190,110,0.35)');
    gradient.addColorStop(1, 'rgba(255,190,110,0)');
    layer.fillStyle = gradient;
    layer.fillRect(px - 200, top - 100, pw + 400, 600);
  }
  brushOver(layer, 900, '#fff0d8', '#2a1a10', dusk ? 4 : 3);
  return canvas;
}
/* The curtain in front of the pavilion, drawn over the actors; Stage.curtain runs 0 (closed) to 1 (open). */
export function drawCurtain(t) {
  const k = Stage.curtain == null ? 1 : Stage.curtain;
  const px = 860;
  const pw = 380;
  const top = 290;
  const bottom = GROUND - 40;
  const half = (pw / 2) * (1 - k * 0.85);
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? px : px + pw;
    const x1 = x0 - side * half;
    ctx.fillStyle = 'rgba(214,170,190,0.92)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(x1, top);
    ctx.quadraticCurveTo(x1 + Math.sin(t * 1.5) * 6, (top + bottom) / 2, x1 - side * 8, bottom);
    ctx.lineTo(x0, bottom);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(140,80,110,0.5)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      const xx = lerp(x0, x1, i / 6);
      ctx.beginPath();
      ctx.moveTo(xx, top + 4);
      ctx.lineTo(xx + Math.sin(t + i) * 3, bottom - 4);
      ctx.stroke();
    }
  }
}

/* Parsadan's audience hall: the engine's hall, recoloured in teal and gold. */
export function makeIndiaHall(night) {
  const canvas = makeHall();
  const layer = canvas.getContext('2d');
  layer.globalCompositeOperation = 'color';
  layer.fillStyle = night ? '#1e3a5a' : '#1f6a64';
  layer.globalAlpha = 0.45;
  layer.fillRect(0, 0, W, GROUND - 30);
  layer.globalCompositeOperation = 'source-over';
  layer.globalAlpha = 1;
  if (night) {
    layer.fillStyle = 'rgba(8,10,30,0.5)';
    layer.fillRect(0, 0, W, H);
    for (const x of [230, 530, 830]) {
      const gradient = layer.createRadialGradient(x, 124, 0, x, 124, 200);
      gradient.addColorStop(0, 'rgba(255,190,110,0.4)');
      gradient.addColorStop(1, 'rgba(255,190,110,0)');
      layer.fillStyle = gradient;
      layer.fillRect(x - 200, 0, 400, 400);
    }
  }
  return canvas;
}
/* India's royal city, for title cards. */
export function makeIndiaCity() {
  const canvas = makeBackdrop(THEMES.india, 61);
  const layer = canvas.getContext('2d');
  layer.fillStyle = '#c9b498';
  layer.fillRect(160, 430, 960, 130);
  [
    [300, 70, 90],
    [640, 120, 120],
    [980, 80, 90],
    [470, 45, 60],
    [810, 45, 60],
  ].forEach(([x, r, h]) => domeSil(layer, x, 430, r * 0.7, '#d8c4a6', h));
  for (const x of [220, 1080]) {
    layer.fillStyle = '#c9b498';
    layer.fillRect(x - 14, 250, 28, 180);
    domeSil(layer, x, 250, 16, '#d8c4a6', 10);
  }
  layer.fillStyle = 'rgba(80,60,40,0.4)';
  for (let i = 0; i < 22; i++) layer.fillRect(200 + i * 42, 470 + (i % 3) * 22, 8, 14);
  sidePalm(layer, 90, 590, 260, '#2f4a2a', 20);
  sidePalm(layer, 1190, 590, 230, '#2f4a2a', -25);
  return canvas;
}
/* The Khwarazmian camp at night, for the duel in the bridegroom's tent and its cards. */
export function makeCampNight() {
  const canvas = makeBackdrop(THEMES.night, 67);
  const layer = canvas.getContext('2d');
  const random = rng(68);
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 150 + random() * 40;
    const h = 90 + random() * 70;
    const w = 120 + random() * 60;
    const base = 552;
    layer.fillStyle = '#0e1a18';
    layer.beginPath();
    layer.moveTo(x - w / 2, base);
    layer.lineTo(x, base - h);
    layer.lineTo(x + w / 2, base);
    layer.closePath();
    layer.fill();
    layer.fillStyle = '#d9a441';
    layer.fillRect(x - 1.5, base - h - 16, 3, 16);
    if (random() < 0.6) {
      const gradient = layer.createRadialGradient(
        x + w * 0.3,
        base - 20,
        0,
        x + w * 0.3,
        base - 20,
        60,
      );
      gradient.addColorStop(0, 'rgba(255,190,100,0.5)');
      gradient.addColorStop(1, 'rgba(255,190,100,0)');
      layer.fillStyle = gradient;
      layer.fillRect(x + w * 0.3 - 60, base - 80, 120, 120);
    }
  }
  return canvas;
}
/* The headland over the sea at sunset. */
export function makeSeaCliff(withBoat) {
  const canvas = makeBackdrop(THEMES.sea, 71);
  const layer = canvas.getContext('2d');
  const random = rng(72);
  const sea = layer.createLinearGradient(0, 440, 0, GROUND - 36);
  sea.addColorStop(0, '#c87a6a');
  sea.addColorStop(0.25, '#5a5a7a');
  sea.addColorStop(1, '#2a3a5a');
  layer.fillStyle = sea;
  layer.fillRect(0, 440, W, GROUND - 36 - 440 + 4);
  layer.globalAlpha = 0.6;
  layer.fillStyle = '#ffd8a0';
  for (let i = 0; i < 70; i++) {
    const y = 444 + random() * 100;
    const w = 10 + random() * 50 * (1 - (y - 440) / 120);
    layer.fillRect(640 - 150 + random() * 300 - w / 2, y, w, 2);
  }
  layer.globalAlpha = 0.25;
  layer.fillStyle = '#ffffff';
  for (let i = 0; i < 60; i++) {
    layer.fillRect(random() * W, 470 + random() * 80, 20 + random() * 40, 1.5);
  }
  layer.globalAlpha = 1;
  if (withBoat) {
    const bx = 1010;
    const by = 452;
    layer.fillStyle = '#1a1420';
    layer.beginPath();
    layer.moveTo(bx - 20, by);
    layer.quadraticCurveTo(bx, by + 7, bx + 22, by);
    layer.closePath();
    layer.fill();
    layer.fillRect(bx - 1, by - 22, 2, 22);
    layer.beginPath();
    layer.moveTo(bx + 1, by - 22);
    layer.lineTo(bx + 14, by - 6);
    layer.lineTo(bx + 1, by - 4);
    layer.fill();
  }
  // the headland rock in the foreground, left
  layer.fillStyle = '#3a2a2e';
  layer.beginPath();
  layer.moveTo(0, 360);
  layer.quadraticCurveTo(200, 380, 330, 470);
  layer.lineTo(420, GROUND - 30);
  layer.lineTo(0, GROUND - 30);
  layer.closePath();
  layer.fill();
  paintGround(layer, THEMES.sea, random, 7);
  brushOver(layer, 700, '#ffe0c0', '#1a1018', 9);
  return canvas;
}
/* A plain shore for the duel with Pridon's kinsmen. */
export function makeShore() {
  const c = makeSeaCliff(false);
  return c;
}

Object.assign(BG_MAKERS, {
  garden: () => makeGarden(false),
  gardenDusk: () => makeGarden(true),
  indiaHall: () => makeIndiaHall(false),
  chamber: () => makeIndiaHall(true),
  indiaCity: () => makeIndiaCity(),
  steppe: () => makeBackdrop(THEMES.steppe, 21),
  campNight: () => makeCampNight(),
  seaCliff: () => makeSeaCliff(false),
  seaBoat: () => makeSeaCliff(true),
  shore: () => makeShore(),
});
