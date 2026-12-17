import { GROUND, H, INK, MOODS, W, ell, rng } from '../../engine/core.js';
import { LOOK } from '../../engine/fighter.js';
import { THEMES, makeBackdrop, paintGround } from '../../engine/paint.js';
import { BG_MAKERS, PORTRAIT } from '../../engine/ui.js';
/* Epilogue art: the King of the Seas and his camp on the shore (1408-1423); a minstrel; Arabia in mourning, its people
   in blue and green (1479); King Rostevan's host on the meadow (1484-1494); the crowned kings; the lord of the hill fort
   in India (an invented fight, after 1570). Everything here adds to the engine's shared tables (LOOK, PORTRAIT, MOODS,
   BG_MAKERS). */

Object.assign(LOOK, {
  // the King of the Seas, who keeps the City of the Seas, Gulansharo: sea-blue robes, a gold crown, a white beard
  kingOfSeas: {
    cloth: '#2a5a7a',
    clothDark: '#1a3e56',
    trim: '#e3b85a',
    leg: '#1a3e56',
    legDark: '#10283a',
    skin: '#c08a66',
    hair: '#d8d4cc',
    sash: '#e3b85a',
    boots: '#d9a441',
    coat: 0.95,
    cape: '#e8dcc0',
    beard: true,
    crown: true,
    noSword: true,
    horse: '#e8e2d6',
  },
  // one of the minstrels who sang at the weddings (1440, 1528)
  minstrel: {
    cloth: '#c86a3a',
    clothDark: '#8a4626',
    trim: '#f4e3a0',
    leg: '#3a5a6a',
    legDark: '#28404c',
    skin: '#c89070',
    hair: '#2a1a10',
    sash: '#3a5a6a',
    boots: '#5a3a22',
    coat: 0.5,
    hat: 'cap',
    capCol: '#3a5a6a',
    moustache: true,
    noSword: true,
  },
  // Arabia in mourning for Avtandil: blue and green, the colours of grief (1479)
  mourner: {
    cloth: '#2a3e6a',
    clothDark: '#1a2a4a',
    trim: '#3a7a5a',
    leg: '#1a2a4a',
    legDark: '#101c32',
    skin: '#d0a07a',
    hair: '#1a100a',
    dress: true,
    hat: 'veil',
    veil: '#3a6a6a',
    noSword: true,
  },
  mourner2: {
    cloth: '#2e5a3e',
    clothDark: '#1e3e2a',
    trim: '#2a3e6a',
    leg: '#2a3e6a',
    legDark: '#1a2a4a',
    skin: '#c08a66',
    hair: '#2a1a10',
    sash: '#2a3e6a',
    boots: '#3a2a1c',
    coat: 0.6,
    hat: 'turban',
    turban: '#2a3e6a',
    beard: true,
    noSword: true,
  },
  // and the same people when he comes home
  reveller: {
    cloth: '#c8405a',
    clothDark: '#8a2a3e',
    trim: '#f0c860',
    leg: '#8a2a3e',
    legDark: '#5a1e2c',
    skin: '#d0a07a',
    hair: '#1a100a',
    dress: true,
    hat: 'veil',
    veil: '#f4e3a0',
    noSword: true,
  },
  reveller2: {
    cloth: '#d9a441',
    clothDark: '#a07a2a',
    trim: '#b02e36',
    leg: '#6a3a2a',
    legDark: '#4a281e',
    skin: '#c08a66',
    hair: '#2a1a10',
    sash: '#b02e36',
    boots: '#5a3a22',
    coat: 0.6,
    hat: 'turban',
    turban: '#f6f0e4',
    beard: true,
    noSword: true,
  },
  // the three kings at the end (1522, 1556, 1569)
  // Tariel is dressed as the prince he was in India, and still wears the hide over it
  tarielKing: {
    ...LOOK.tarielYoung,
    pelt: LOOK.tariel.pelt,
    broad: LOOK.tariel.broad,
    moustache: true,
    coat: 0.85,
    hat: null,
    plume: null,
    crown: true,
  },
  // crowned in the red and gold of Rostevan's court, with his saffron for a cape
  avtandilKing: { ...LOOK.avtandilCourt, crown: true, cape: '#d6a12e' },
  // a lord in the hills of India who would not bow to the new king (invented; the poem says only that those who
  // disputed their rule were put to the sword, 1570), and his men
  hillLord: {
    cloth: '#4a2a3a',
    clothDark: '#301a26',
    trim: '#c8a040',
    leg: '#2a2a2a',
    legDark: '#1a1a1a',
    skin: '#a87050',
    hair: '#1a100a',
    sash: '#c8a040',
    boots: '#1c1416',
    coat: 0.7,
    cape: '#2a1a22',
    hat: 'turban',
    turban: '#2a2226',
    plume: '#8a2a22',
    beard: true,
    blade: '#e0e4e8',
  },
  hillMan: {
    cloth: '#5e5a2a',
    clothDark: '#403d1c',
    trim: '#2a2226',
    leg: '#3a3028',
    legDark: '#28201a',
    skin: '#a87050',
    hair: '#1a100a',
    sash: '#4a2a3a',
    boots: '#2a1e16',
    coat: 0.6,
    hat: 'turban',
    moustache: true,
    blade: '#b8bcc0',
    turban: '#d8c8a8',
    cape: '#3a2a22',
  },
});

Object.assign(PORTRAIT, {
  'The King of the Seas': 'kingOfSeas',
  'A minstrel': 'minstrel',
  'A woman of Arabia': 'mourner',
  'A man of Arabia': 'mourner2',
  'The lord of the hill fort': 'hillLord',
  'One of his men': 'hillMan',
  "One of Rostevan's men": 'arabSoldier',
});

Object.assign(MOODS, {
  feast: { root: 233, scale: [0, 2, 4, 7, 9, 12, 14], gap: [0.35, 0.9], vol: 0.032 },
});

/* ---------- painted scenes ---------- */
export function brushOver7(layer, n, light, dark, seed) {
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
// a side-on pavilion: a peaked roof on poles, a striped skirt, a dark doorway
export function pavilion7(layer, x, y, w, h, color, stripe) {
  layer.strokeStyle = INK;
  layer.lineWidth = 3;
  layer.fillStyle = color;
  layer.fillRect(x - w / 2, y - h * 0.6, w, h * 0.6);
  layer.strokeRect(x - w / 2, y - h * 0.6, w, h * 0.6);
  layer.fillStyle = stripe;
  for (let k = 0; k < w; k += 28) layer.fillRect(x - w / 2 + k, y - h * 0.6, 12, h * 0.6);
  layer.fillStyle = '#1a120c';
  layer.beginPath();
  layer.moveTo(x - w * 0.12, y);
  layer.lineTo(x - w * 0.12, y - h * 0.4);
  layer.quadraticCurveTo(x, y - h * 0.52, x + w * 0.12, y - h * 0.4);
  layer.lineTo(x + w * 0.12, y);
  layer.closePath();
  layer.fill();
  layer.fillStyle = color;
  layer.beginPath();
  layer.moveTo(x - w / 2 - 14, y - h * 0.6);
  layer.quadraticCurveTo(x - w * 0.2, y - h * 0.72, x, y - h);
  layer.quadraticCurveTo(x + w * 0.2, y - h * 0.72, x + w / 2 + 14, y - h * 0.6);
  layer.closePath();
  layer.fill();
  layer.stroke();
  layer.fillStyle = '#e3b85a';
  layer.fillRect(x - 2, y - h - 26, 4, 28);
  layer.beginPath();
  layer.moveTo(x + 2, y - h - 26);
  layer.lineTo(x + 30, y - h - 19);
  layer.lineTo(x + 2, y - h - 12);
  layer.fill();
}
export function banner7(layer, x, y, h, color) {
  layer.fillStyle = '#3a2a1c';
  layer.fillRect(x, y - h, 3, h);
  layer.fillStyle = color;
  layer.beginPath();
  layer.moveTo(x + 3, y - h);
  layer.lineTo(x + 34, y - h + 10);
  layer.lineTo(x + 3, y - h + 22);
  layer.fill();
}

/* The King of the Seas' camp on the shore, where he made their wedding feast for seven days (1409-1416): pavilions,
   carpets of gold brocade, coins underfoot thick as a bridge, his ships waiting on the sea. */
export function makeSeaCamp() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const layer = canvas.getContext('2d');
  const random = rng(701);
  const sky = layer.createLinearGradient(0, 0, 0, 380);
  sky.addColorStop(0, '#5e8fbf');
  sky.addColorStop(0.6, '#a8c8dc');
  sky.addColorStop(1, '#f0e4c8');
  layer.fillStyle = sky;
  layer.fillRect(0, 0, W, 380);
  layer.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 7; i++) {
    const x = random() * W;
    const y = 60 + random() * 160;
    ell(layer, x, y, 60 + random() * 60, 14 + random() * 8);
  }
  // the sea, with the king's ships
  const sea = layer.createLinearGradient(0, 360, 0, 470);
  sea.addColorStop(0, '#5a9ab8');
  sea.addColorStop(1, '#2e6a88');
  layer.fillStyle = sea;
  layer.fillRect(0, 360, W, 110);
  layer.strokeStyle = 'rgba(255,255,255,0.35)';
  layer.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const x = random() * W;
    const y = 370 + random() * 95;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + 14 + random() * 26, y);
    layer.stroke();
  }
  for (const [x, s] of [
    [180, 0.8],
    [980, 1],
    [1160, 0.6],
  ]) {
    layer.save();
    layer.translate(x, 400);
    layer.scale(s, s);
    layer.fillStyle = '#5a3a22';
    layer.strokeStyle = INK;
    layer.lineWidth = 2.5;
    layer.beginPath();
    layer.moveTo(-70, 0);
    layer.lineTo(70, 0);
    layer.lineTo(52, 22);
    layer.lineTo(-52, 22);
    layer.closePath();
    layer.fill();
    layer.stroke();
    layer.fillStyle = '#3a2a1c';
    layer.fillRect(-2, -90, 4, 90);
    layer.fillStyle = '#efe4cc';
    layer.beginPath();
    layer.moveTo(2, -86);
    layer.quadraticCurveTo(46, -50, 2, -10);
    layer.closePath();
    layer.fill();
    layer.stroke();
    layer.fillStyle = '#2a5a7a';
    layer.beginPath();
    layer.moveTo(2, -90);
    layer.lineTo(24, -84);
    layer.lineTo(2, -78);
    layer.fill();
    layer.restore();
  }
  // the sand, and the camp on it
  const sand = layer.createLinearGradient(0, 460, 0, GROUND);
  sand.addColorStop(0, '#e4d0a0');
  sand.addColorStop(1, '#c8ac78');
  layer.fillStyle = sand;
  layer.fillRect(0, 460, W, GROUND - 440);
  pavilion7(layer, 300, GROUND - 60, 220, 220, '#2a5a7a', '#e8dcc0');
  pavilion7(layer, 900, GROUND - 60, 260, 250, '#b02e36', '#f0c860');
  pavilion7(layer, 1180, GROUND - 70, 140, 150, '#2e5a3e', '#e8dcc0');
  for (const x of [80, 560, 640, 1100]) {
    banner7(layer, x, GROUND - 60, 120, random() < 0.5 ? '#2a5a7a' : '#e3b85a');
  }
  paintGround(
    layer,
    { ground: ['#d8c090', '#8a7048'], gLight: '#f0dcb0', gDark: '#7a6040' },
    random,
    3,
  );
  // the carpet of gold brocade, and coins thrown on it
  layer.fillStyle = '#c89a3a';
  layer.strokeStyle = INK;
  layer.lineWidth = 2;
  layer.beginPath();
  layer.moveTo(300, GROUND - 26);
  layer.lineTo(980, GROUND - 26);
  layer.lineTo(1060, H);
  layer.lineTo(220, H);
  layer.closePath();
  layer.fill();
  layer.stroke();
  layer.strokeStyle = '#8a2a22';
  layer.lineWidth = 4;
  layer.beginPath();
  layer.moveTo(320, GROUND - 18);
  layer.lineTo(960, GROUND - 18);
  layer.stroke();
  for (let i = 0; i < 160; i++) {
    layer.fillStyle = random() < 0.7 ? '#f4d070' : '#fff0b0';
    ell(
      layer,
      240 + random() * 800,
      GROUND - 20 + random() * (H - GROUND + 20),
      3 + random() * 2,
      2,
    );
  }
  brushOver7(layer, 600, '#fff4dc', '#2e6a88', 702);
  return canvas;
}

/* The meadow in Arabia where Rostevan rode out to meet them (1484-1494): the king's host under red banners, dust over
   the plain, and on this side the little tent where Avtandil waited, ashamed. */
export function makeMeadowHost() {
  const canvas = makeBackdrop(THEMES.road, 711);
  const layer = canvas.getContext('2d');
  const random = rng(712);
  // the host, rank on rank, far off
  for (let row = 0; row < 3; row++) {
    const y = 470 + row * 22;
    const s = 0.5 + row * 0.12;
    for (let x = 560 + row * 10; x < W + 20; x += 26 - row * 2) {
      layer.fillStyle = row === 2 ? '#4a2e22' : '#5a3e2e';
      layer.fillRect(x, y - 30 * s, 10 * s, 30 * s);
      ell(layer, x + 5 * s, y - 34 * s, 5 * s, 5 * s);
      layer.fillStyle = '#3a2618';
      layer.fillRect(x - 8 * s, y - 14 * s, 26 * s, 12 * s);
      if (random() < 0.18) {
        banner7(layer, x + 4, y - 26 * s, 60 * s + 20, '#b02e36');
      } else if (random() < 0.4) {
        layer.strokeStyle = '#d8dde2';
        layer.lineWidth = 1.5;
        layer.beginPath();
        layer.moveTo(x + 5, y - 30 * s);
        layer.lineTo(x + 5, y - 70 * s);
        layer.stroke();
      }
    }
  }
  // the dust they raise
  for (let i = 0; i < 40; i++) {
    layer.fillStyle = `rgba(220,200,160,${0.05 + random() * 0.1})`;
    ell(layer, 560 + random() * 720, 420 + random() * 90, 60 + random() * 90, 18 + random() * 20);
  }
  // Avtandil's tent, on the near side
  pavilion7(layer, 170, GROUND - 40, 150, 160, '#d6a12e', '#efe4cc');
  paintGround(layer, THEMES.road, random, 5);
  brushOver7(layer, 500, '#efe2c2', '#5f4b30', 713);
  return canvas;
}

Object.assign(BG_MAKERS, {
  seaCamp: () => makeSeaCamp(),
  meadowHost: () => makeMeadowHost(),
});
