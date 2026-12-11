import { domeSil, sidePalm, tiles } from '../chapter2/art.js';
import { paintSea } from '../chapter4/art.js';
import { GROUND, H, INK, MOODS, TAU, W, ctx, ell, lerp, rng } from '../../engine/core.js';
import { LOOK } from '../../engine/fighter.js';
import { THEMES, makeBackdrop, makeHall, paintGround } from '../../engine/paint.js';
import { BG_MAKERS, PORTRAIT } from '../../engine/ui.js';
/* Chapter 5 art: Gulansharo, the city of flowers in the Sea Realm. Patman and her household, Usen, the gardener, the
   Chachnagir and his sentries, the sorcerer slave; and Kajeti, the Kajis' castle on its rock, as Patman's slaves
   describe it. Everything here adds to the engine's shared tables (LOOK, PORTRAIT, MOODS, BG_MAKERS). */

export function lookWithout(o, ...keys) { const r = { ...o }; for (const k of keys) delete r[k]; return r; }

Object.assign(LOOK, {
  // dressed as a merchant (stanzas 1036, 1040, 1051): a cloak over his coat, and a coral-red turban
  avtandilMerchant: lookWithout({ ...LOOK.avtandil, cloth: '#2f5a66', clothDark: '#1f3e48', trim: '#d9a441', sash: '#d9a441', coat: 0.9, cape: '#7a3a26', turban: '#e06a4e', noSword: true }, 'plume'),
});
Object.assign(LOOK, {
  avtandilKnife: lookWithout({ ...LOOK.avtandilMerchant, straight: true, blade: '#c8ccd0' }, 'noSword'),
  avtandilMace: lookWithout({ ...LOOK.avtandilMerchant, mace: true }, 'noSword'),   // the mace he takes up at 1087
  avtandilSpar: lookWithout({ ...LOOK.avtandilMerchant, wood: true, blade: '#8a5a2b' }, 'noSword'),
  // "not young but brisk, dark in complexion, plump-faced; a lover of fine gowns and head-dresses" (1055)
  patman: { cloth: '#2f6a6a', clothDark: '#1f4a4a', trim: '#e3b85a', leg: '#5a2a4a', legDark: '#3e1c33', skin: '#b07850', hair: '#1a100a', dress: true, hat: 'veil', veil: '#e8a85a', noSword: true },
  // her husband, the chief of the merchants, "lean and ill-favoured" (1183)
  usen: { cloth: '#8a6a3a', clothDark: '#5e4826', trim: '#2a2a2a', leg: '#3a3028', legDark: '#28201a', skin: '#c08a66', hair: '#4a4038', sash: '#2a2a2a', boots: '#5a3a22', coat: 0.9, hat: 'turban', turban: '#d8c8a0', beard: true, noSword: true },
  gardener: { cloth: '#6a8a4a', clothDark: '#4a6232', trim: '#c8b080', leg: '#5a4a3a', legDark: '#3e3328', skin: '#b88058', hair: '#2a1a12', boots: '#4a3a2a', coat: 0.4, hat: 'scarf', scarf: '#e8dcc0', moustache: true, noSword: true },
  patmanSlave: { cloth: '#7a3a5a', clothDark: '#542840', trim: '#e3b85a', leg: '#3a2a30', legDark: '#281c22', skin: '#a87050', hair: '#1a100a', sash: '#e3b85a', boots: '#3a2a22', coat: 0.3, hat: 'turban', turban: '#e8dcc0', noSword: true },
  // "an elegant youth, high at court" (1077, 1183), and the slave who follows him with sword and shield
  chachnagir: { cloth: '#5a2a6a', clothDark: '#3e1c4a', trim: '#f0c860', leg: '#e8dcc0', legDark: '#b8ac90', skin: '#d0a07a', hair: '#1a100a', sash: '#f0c860', boots: '#c4521f', coat: 0.55, cape: '#2a1a3a', hat: 'turban', turban: '#f2ead8', plume: '#f0c860', moustache: true, blade: '#d8dde2' },
  swordSlave: { cloth: '#3a2a4a', clothDark: '#281c34', trim: '#c9a46a', leg: '#2a2a2a', legDark: '#1c1c1c', skin: '#b07a58', hair: '#1a100a', sash: '#c9a46a', boots: '#1c1c1c', coat: 0.25, hat: 'turban', turban: '#3a2a4a', blade: '#c0c4c8' },
  // the sentries of his palace of red-green stone (1090)
  seaSentry: { cloth: '#8a3a32', clothDark: '#5e2620', trim: '#3a7a5a', leg: '#2a3a30', legDark: '#1c2820', skin: '#c08a66', hair: '#1a100a', sash: '#3a7a5a', boots: '#2a1e16', coat: 0.3, hat: 'helm', moustache: true, blade: '#c0c4c8' },
  seaSentry2: { cloth: '#3a6a4a', clothDark: '#264a32', trim: '#8a3a32', leg: '#4a2a26', legDark: '#321c1a', skin: '#b07a58', hair: '#120c0a', sash: '#8a3a32', boots: '#2a1e16', coat: 0.3, hat: 'scarf', scarf: '#8a3a32', beard: true, blade: '#b8bcc0' },
  cutpurse: { cloth: '#6a5a44', clothDark: '#4a3e2e', trim: '#3a2b1d', leg: '#3b3127', legDark: '#28211a', skin: '#b98560', hair: '#1d1510', boots: '#3a2a1c', hat: 'scarf', scarf: '#8a6a44', straight: true, blade: '#bfc4c8' },
  tiltChamp: { cloth: '#2a5a8a', clothDark: '#1a3e66', trim: '#e3b85a', leg: '#e8dcc0', legDark: '#b8ac90', skin: '#c99470', hair: '#1a100a', sash: '#e3b85a', boots: '#c4521f', coat: 0.3, cape: '#d9a441', hat: 'helm', moustache: true, wood: true, blade: '#8a5a2b' },
  // "black as a raven, long-haired, cloaked"; he puts on a green mantle and is lost to view (1246, 1253, 1255)
  sorcerer: { cloth: '#2f5a3a', clothDark: '#1f3e28', trim: '#9ac08a', leg: '#1f3a24', legDark: '#142818', skin: '#4a3020', hair: '#0e0a08', longHair: true, coat: 0.95, cape: '#3a8a4a', noSword: true },
  // the two men in black who brought Nestan ashore in a chest (1107)
  boatman: { cloth: '#1a1a1e', clothDark: '#0e0e12', trim: '#3a3a40', leg: '#1a1a1e', legDark: '#0e0e12', skin: '#4a3020', hair: '#0e0a08', coat: 0.8, hat: 'scarf', scarf: '#1a1a1e', blade: '#b0b4b8' },
  kajiSlave: { cloth: '#5a4a3a', clothDark: '#3e3328', trim: '#8a6a44', leg: '#3a3028', legDark: '#28201a', skin: '#b07a58', hair: '#1a100a', boots: '#3a2a1c', coat: 0.35, hat: 'cap', capCol: '#3a2a1c', moustache: true, noSword: true },
  // "on her head a black veil, beneath she was clad in green" (1109)
  nestanCaptive: lookWithout({ ...LOOK.nestan, cloth: '#2f7a4a', clothDark: '#1f5432', leg: '#1f5432', legDark: '#143a22', trim: '#d8c890', veil: '#1e1a20' }, 'crown'),
  surkhavi: { cloth: '#2a4a7a', clothDark: '#1a3258', trim: '#f0c860', leg: '#6a3a2a', legDark: '#4a281e', skin: '#d0a07a', hair: '#5a5050', sash: '#f0c860', boots: '#d9a441', coat: 0.95, cape: '#8e2b22', beard: true, crown: true, noSword: true },
  eunuch: { cloth: '#d8c8a0', clothDark: '#a8987a', trim: '#5a2a6a', leg: '#5a4a3a', legDark: '#3e3328', skin: '#c08a66', hair: '#1a100a', sash: '#5a2a6a', boots: '#5a3a22', coat: 0.85, hat: 'turban', turban: '#5a2a6a', noSword: true },
  lady: { cloth: '#c86a4a', clothDark: '#8e4a32', trim: '#f0c860', leg: '#8e4a32', legDark: '#5e3222', skin: '#d4a07a', hair: '#1a100a', dress: true, hat: 'veil', veil: '#f2ead8', noSword: true },
  lady2: { cloth: '#5a6aa0', clothDark: '#3e4a74', trim: '#f0c860', leg: '#3e4a74', legDark: '#2a3250', skin: '#c99470', hair: '#1a100a', dress: true, hat: 'veil', veil: '#f0d8a0', noSword: true },
  townsman: { cloth: '#c8a050', clothDark: '#9a7a38', trim: '#2a5a6a', leg: '#4a3a2a', legDark: '#33281d', skin: '#c99470', hair: '#2a1a12', sash: '#2a5a6a', boots: '#6a2a22', coat: 0.8, hat: 'turban', turban: '#2a5a6a', moustache: true, noSword: true },
});

Object.assign(PORTRAIT, {
  'The gardener': 'gardener', Patman: 'patman', Usen: 'usen', 'Patman\'s slave': 'patmanSlave', 'The Chachnagir': 'chachnagir',
  'His slave': 'swordSlave', 'A sentry': 'seaSentry', 'A cutpurse': 'cutpurse', 'A fruit-seller': 'poor', 'The tilt-yard champion': 'tiltChamp',
  'The sorcerer slave': 'sorcerer', 'King Melik Surkhavi': 'surkhavi', 'The king': 'surkhavi', 'A townswoman': 'lady', 'A townsman': 'townsman',
  'A eunuch': 'eunuch', 'The Kajis\' slave': 'kajiSlave', 'The city watch': 'watchman', 'A Baghdad merchant': 'bmerchant',
});

Object.assign(MOODS, {
  gulan: { root: 220, scale: [0, 2, 3, 7, 9, 12, 14], gap: [0.45, 1.3], vol: 0.03 },
});

/* ---------- painted scenes ---------- */
export function brushOver5(g, n, light, dark, seed) {
  const R = rng(seed); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    g.globalAlpha = 0.03 + R() * 0.06; g.strokeStyle = R() < 0.5 ? light : dark; g.lineWidth = 2 + R() * 7;
    const x = R() * W, y = R() * H, a = (R() - 0.5) * 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); g.stroke();
  }
  g.globalAlpha = 1;
}
export function glow5(g, x, y, r, a, col = '255,190,110') {
  const lg = g.createRadialGradient(x, y, 0, x, y, r);
  lg.addColorStop(0, `rgba(${col},${a})`); lg.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = lg; g.fillRect(x - r, y - r, r * 2, r * 2);
}
// a pointed arch outline (window or door), from the sill up
export function archPath(g, x, y, w, h) {
  g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h + w * 0.55);
  g.quadraticCurveTo(x, y - h + w * 0.1, x + w / 2, y - h); g.quadraticCurveTo(x + w, y - h + w * 0.1, x + w, y - h + w * 0.55);
  g.lineTo(x + w, y); g.closePath();
}
// a flowering bush, seen from the side
export function bloomBush(g, R, x, base, r, cols) {
  g.fillStyle = '#3a5a2a'; g.beginPath(); g.ellipse(x, base - r * 0.6, r, r * 0.7, 0, 0, TAU); g.fill();
  for (let i = 0; i < r * 1.2; i++) {
    const a = R() * TAU, d = Math.sqrt(R()) * r * 0.9;
    g.fillStyle = cols[Math.floor(R() * cols.length)]; ell(g, x + Math.cos(a) * d, base - r * 0.6 + Math.sin(a) * d * 0.65, 3 + R() * 2.5, 3 + R() * 2.5);
  }
}
export const GULAN_THEME = {
  sky: ['#3a7aa8', '#8ab8d0', '#e0e4d4', '#f4e4c0'], sun: [1060, 130], sunR: 40, sunCol: 'rgba(255,252,236,1)', glow: 'rgba(255,246,210,0.4)', cloud: '#ffffff',
  layers: [], mist: 'rgba(240,230,200,0.4)', ground: ['#c8a878', '#7a5a38'], gLight: '#e0c494', gDark: '#5a4630', grass: ['#7a8a4a'], leaf: '#f2c6c9', leafN: 0, wind: 0.6, trees: '#3a5a2a',
};
export const GULAN_DUSK = { ...GULAN_THEME, sky: ['#1e1a3a', '#5a3a5a', '#c86a5a', '#eaa070', '#f4c890'], sun: [880, 470], sunCol: 'rgba(255,200,140,1)', glow: 'rgba(240,120,80,0.45)', cloud: '#f0a070', ground: ['#7a5a4a', '#2a1a14'], gLight: '#9a7a5a', gDark: '#1a100a' };
export const FLOWER_COLS = ['#f2c6c9', '#e86a7a', '#f4e3a0', '#ffffff', '#e86a4a', '#c86ac8'];

/* The garden at the water's edge where the caravan's ship ties up (1039-1041): the sea behind, the city of flowers on
   its hill, palms and flowering bushes, a stone bench. At dusk for the parting. */
export function makeGulanGarden(dusk) {
  const c = makeBackdrop(dusk ? GULAN_DUSK : GULAN_THEME, dusk ? 73 : 71), g = c.getContext('2d'), R = rng(dusk ? 74 : 72);
  paintSea(g, R, 400);
  if (dusk) { g.globalAlpha = 0.5; g.fillStyle = '#ffd0a0'; for (let i = 0; i < 70; i++) { const y = 404 + R() * 100, w = 10 + R() * 40; g.fillRect(880 - 140 + R() * 280 - w / 2, y, w, 2); } g.globalAlpha = 1; }
  // the city of flowers on its hill, left
  const hill = dusk ? '#4a3240' : '#a89a74';
  g.fillStyle = hill; g.beginPath(); g.moveTo(-20, 470); g.quadraticCurveTo(220, 300, 560, 400); g.lineTo(620, 470); g.closePath(); g.fill();
  const wall = dusk ? '#6a4a52' : '#efe0c8', dome = dusk ? '#7a5a5a' : '#f6ead2';
  for (const [x, y, w, h] of [[60, 400, 90, 60], [150, 360, 120, 90], [280, 350, 100, 80], [380, 380, 120, 70], [480, 410, 80, 50]]) { g.fillStyle = wall; g.fillRect(x, y, w, h + 40); }
  domeSil(g, 210, 362, 34, dome, 20); domeSil(g, 330, 352, 24, dome, 12); domeSil(g, 110, 400, 18, dome, 8); domeSil(g, 440, 382, 20, dome, 10);
  for (let i = 0; i < 40; i++) { g.fillStyle = FLOWER_COLS[Math.floor(R() * FLOWER_COLS.length)]; g.globalAlpha = 0.7; ell(g, 40 + R() * 540, 400 + R() * 70, 3, 3); }
  g.globalAlpha = 1;
  // the ship, moored with three ropes, right
  const sx = 900, sy = 470;
  g.fillStyle = '#4a3020'; g.beginPath(); g.moveTo(sx - 170, sy - 20); g.quadraticCurveTo(sx, sy + 40, sx + 190, sy - 26); g.lineTo(sx + 170, sy + 10); g.quadraticCurveTo(sx, sy + 56, sx - 150, sy + 10); g.closePath(); g.fill();
  g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = '#5a3e26'; g.fillRect(sx - 6, sy - 260, 10, 250);
  g.fillStyle = dusk ? '#c8a888' : '#efe4c8'; g.strokeStyle = INK; g.lineWidth = 2;
  g.beginPath(); g.moveTo(sx - 120, sy - 230); g.lineTo(sx + 120, sy - 230); g.quadraticCurveTo(sx, sy - 205, sx - 120, sy - 230); g.fill(); g.stroke();
  g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.5;
  for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(sx - 160 + k * 12, sy - 10); g.quadraticCurveTo(sx - 260, sy + 40 + k * 20, sx - 360 + k * 40, GROUND - 40); g.stroke(); }
  // palms and flowering bushes, the garden's front
  const pc = dusk ? '#22301e' : '#2f5a2a';
  sidePalm(g, 640, GROUND - 30, 290, pc, 30); sidePalm(g, 1200, GROUND - 30, 260, pc, -30); sidePalm(g, 40, GROUND - 30, 240, pc, 20);
  tiles(g, GROUND - 36, dusk ? '#7a5a4a' : '#e0c8a0', dusk ? 'rgba(40,24,20,0.35)' : 'rgba(120,90,60,0.3)');
  for (const x of [120, 300, 1060, 1180]) bloomBush(g, R, x, GROUND - 30, 46 + R() * 16, FLOWER_COLS);
  // the stone bench where he sits (1040)
  g.fillStyle = dusk ? '#9a8070' : '#d8c8a8'; g.strokeStyle = INK; g.lineWidth = 2;
  g.fillRect(420, GROUND - 70, 170, 16); g.strokeRect(420, GROUND - 70, 170, 16);
  g.fillRect(432, GROUND - 54, 14, 26); g.fillRect(564, GROUND - 54, 14, 26);
  if (dusk) glow5(g, 880, 470, 300, 0.18, '255,170,110');
  brushOver5(g, 700, '#fff4dc', dusk ? '#1a1018' : '#2a2010', dusk ? 75 : 76);
  return c;
}

/* The streets of Gulansharo, side-on: house fronts with arched doors, striped awnings over the stalls. 'bazaar' by day,
   'dusk' with lamps lit, 'tilt' the open square where the young men ride and tilt (1044). */
export function makeGulanStreet(kind) {
  const dusk = kind === 'dusk';
  const c = makeBackdrop(dusk ? GULAN_DUSK : GULAN_THEME, kind === 'tilt' ? 81 : dusk ? 83 : 85), g = c.getContext('2d'), R = rng(kind === 'tilt' ? 82 : dusk ? 84 : 86);
  const walls = dusk ? ['#7a5a5a', '#6a4a52', '#8a6a5a'] : ['#efe0c8', '#f2d8c0', '#e8d4b0', '#f4e4d0'];
  const back = kind === 'tilt' ? 430 : 300;
  // distant domes and a minaret
  domeSil(g, 260, back + 60, 40, dusk ? '#5a4248' : '#e8dcc4', 30); domeSil(g, 980, back + 70, 52, dusk ? '#5a4248' : '#e8dcc4', 40);
  g.fillStyle = dusk ? '#5a4248' : '#e8dcc4'; g.fillRect(1160, back - 120, 22, 200); domeSil(g, 1171, back - 120, 14, dusk ? '#5a4248' : '#e8dcc4', 6);
  if (kind === 'tilt') {
    // the stands and banners round the tilt-yard; the crowd watching
    g.fillStyle = '#8a5a3a'; g.fillRect(0, 470, W, 70);
    g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(-2, 470, W + 4, 70);
    for (let x = 30; x < W; x += 15) { g.fillStyle = ['#c86a4a', '#2f6a6a', '#e3b85a', '#5a6aa0', '#efe0c8'][Math.floor(R() * 5)]; ell(g, x + R() * 6, 478 + R() * 20, 6, 7); g.fillRect(x - 5 + R() * 6, 486 + R() * 20, 10, 16); }
    for (let x = 60; x < W; x += 210) { g.fillStyle = '#5a3e26'; g.fillRect(x, 360, 6, 120); g.fillStyle = (x / 210) % 2 < 1 ? '#c86a4a' : '#2f6a6a'; g.beginPath(); g.moveTo(x + 6, 362); g.lineTo(x + 60, 376); g.lineTo(x + 6, 392); g.closePath(); g.fill(); }
    // the tilting barrier down the middle
    g.fillStyle = '#c8a878'; g.fillRect(0, GROUND - 60, W, 10); for (let x = 20; x < W; x += 90) g.fillRect(x, GROUND - 60, 8, 30);
  } else {
    let x = -30;
    while (x < W + 30) {
      const w = 160 + R() * 120, h = 200 + R() * 110, top = GROUND - 36 - h;
      g.fillStyle = walls[Math.floor(R() * walls.length)]; g.fillRect(x, top, w, h);
      g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(x, top, w, h);
      g.fillStyle = dusk ? '#c8964a' : '#d9a441'; g.fillRect(x, top, w, 8);
      // an arched door and a window or two
      g.fillStyle = dusk ? '#2a1a1a' : '#5a3a2a'; archPath(g, x + w * 0.35, GROUND - 36, w * 0.3, h * 0.55); g.fill();
      for (let k = 0; k < 2; k++) if (R() < 0.7) {
        const wx = x + 14 + k * (w - 54);
        g.fillStyle = dusk ? '#f0b060' : '#4a3a3a'; archPath(g, wx, top + h * 0.45, 26, 50); g.fill();
        if (dusk) glow5(g, wx + 13, top + h * 0.35, 60, 0.35);
      }
      // a striped awning over a stall, with goods beneath
      if (R() < 0.75) {
        const aw = w * 0.9, ax = x + w * 0.05, ay = GROUND - 150;
        for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#efe4c8' : ['#c84a3a', '#2f6a6a', '#d9a441'][Math.floor(x) % 3 < 0 ? 0 : Math.floor(Math.abs(x)) % 3]; g.beginPath(); g.moveTo(ax + k * aw / 8, ay); g.lineTo(ax + (k + 1) * aw / 8, ay); g.lineTo(ax + (k + 1) * aw / 8 + 6, ay + 40); g.lineTo(ax + k * aw / 8 + 6, ay + 40); g.closePath(); g.fill(); }
        g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + aw, ay); g.lineTo(ax + aw + 6, ay + 40); g.lineTo(ax + 6, ay + 40); g.closePath(); g.stroke();
        for (let k = 0; k < 6; k++) { g.fillStyle = ['#e86a4a', '#f4e3a0', '#8aa04e', '#c86ac8', '#d9a441'][Math.floor(R() * 5)]; ell(g, ax + 20 + R() * (aw - 40), GROUND - 52 - R() * 10, 9, 7); }
        g.fillStyle = '#6a4a2c'; g.fillRect(ax + 6, GROUND - 46, aw - 6, 10);
      }
      if (dusk && R() < 0.6) { g.strokeStyle = '#2a140c'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w, top + 30); g.lineTo(x + w, top + 60); g.stroke(); glow5(g, x + w, top + 70, 90, 0.5); g.fillStyle = '#d9a441'; ell(g, x + w, top + 70, 6, 8); }
      x += w + 10 + R() * 30;
    }
  }
  tiles(g, GROUND - 36, dusk ? '#6a5048' : '#d8c09a', dusk ? 'rgba(30,18,14,0.35)' : 'rgba(120,90,60,0.3)');
  if (kind === 'tilt') { g.fillStyle = dusk ? '#5a4030' : '#c8a878'; g.fillRect(0, GROUND - 36, W, H); g.globalAlpha = 0.25; for (let i = 0; i < 300; i++) { g.fillStyle = R() < 0.5 ? '#8a6a44' : '#e0c494'; ell(g, R() * W, GROUND - 30 + R() * (H - GROUND + 30), 6 + R() * 20, 2); } g.globalAlpha = 1; }
  brushOver5(g, 700, '#fff4dc', dusk ? '#1a1018' : '#2a2010', kind === 'tilt' ? 87 : dusk ? 88 : 89);
  return c;
}

/* Patman's house: the engine's hall, recoloured rose and teal, with a low divan; lamplit at night. */
export function makePatmanHall(night) {
  const c = makeHall(), g = c.getContext('2d');
  g.globalCompositeOperation = 'color'; g.globalAlpha = 0.45; g.fillStyle = night ? '#3a2a5a' : '#2f6a6a'; g.fillRect(0, 0, W, GROUND - 30);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  // the divan, left, heaped with cushions
  g.fillStyle = '#6a2a3a'; g.strokeStyle = INK; g.lineWidth = 2.5;
  g.fillRect(60, GROUND - 80, 300, 50); g.strokeRect(60, GROUND - 80, 300, 50);
  g.fillStyle = '#e3b85a'; g.fillRect(60, GROUND - 84, 300, 8);
  for (const [x, col] of [[90, '#2f6a6a'], [150, '#e8a85a'], [300, '#c86a8a']]) { g.fillStyle = col; g.beginPath(); g.ellipse(x, GROUND - 98, 30, 20, 0, 0, TAU); g.fill(); g.stroke(); }
  if (night) {
    g.fillStyle = 'rgba(8,8,26,0.62)'; g.fillRect(0, 0, W, H);
    for (const x of [230, 530, 830, 1130]) glow5(g, x, 124, 190, 0.42);
    glow5(g, 210, GROUND - 120, 220, 0.35);
  }
  return c;
}
/* Melik Surkhavi's court, in Patman's telling: the hall in blue and gold. */
export function makeGulanCourt() {
  const c = makeHall(), g = c.getContext('2d');
  g.globalCompositeOperation = 'color'; g.globalAlpha = 0.45; g.fillStyle = '#1e4a7a'; g.fillRect(0, 0, W, GROUND - 30);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return c;
}

/* The Chachnagir's palace by night: red and green stone, terrace hanging over terrace above the sea (1090). */
export function makeSeaPalace() {
  const c = makeBackdrop(THEMES.night, 91), g = c.getContext('2d'), R = rng(92);
  const sea = g.createLinearGradient(0, 430, 0, GROUND - 36);
  sea.addColorStop(0, '#24305a'); sea.addColorStop(1, '#0c1226'); g.fillStyle = sea; g.fillRect(0, 430, W, GROUND - 36 - 430 + 4);
  g.globalAlpha = 0.5; g.fillStyle = '#e8ecf8'; for (let i = 0; i < 50; i++) { const y = 436 + R() * 110, w = 6 + R() * 30; g.fillRect(1000 - 80 + R() * 160 - w / 2, y, w, 1.5); } g.globalAlpha = 1;
  // the terraces: each narrower and higher, striped red and green
  const tiers = [[80, 840, 430, 180], [150, 700, 300, 130], [230, 540, 200, 100], [310, 380, 110, 90]];
  tiers.forEach(([x, w, top, h], i) => {
    g.fillStyle = i % 2 ? '#3a5a44' : '#6a2e2a'; g.fillRect(x, top - (i ? 0 : 0), w, h + (i === 0 ? GROUND - 36 - top - h : 0));
    g.fillStyle = i % 2 ? '#6a2e2a' : '#3a5a44'; for (let y = top + 10; y < top + h; y += 22) g.fillRect(x, y, w, 6);
    g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(x, top, w, i === 0 ? GROUND - 36 - top : h);
    g.fillStyle = '#c8a878'; g.fillRect(x - 10, top - 8, w + 20, 10);
    for (let k = 0; k < Math.floor(w / 70); k++) {
      const wx = x + 24 + k * 70, lit = R() < 0.35;
      g.fillStyle = lit ? '#f0b060' : '#120c10'; archPath(g, wx, top + h - 16, 26, 52); g.fill();
      if (lit) glow5(g, wx + 13, top + h - 40, 70, 0.4);
    }
  });
  // the door at the foot, between two lamps
  g.fillStyle = '#120c10'; archPath(g, 470, GROUND - 36, 90, 170); g.fill();
  g.strokeStyle = '#c8a878'; g.lineWidth = 4; archPath(g, 470, GROUND - 36, 90, 170); g.stroke();
  for (const x of [440, 590]) { glow5(g, x, 400, 110, 0.5); g.fillStyle = '#d9a441'; ell(g, x, 400, 6, 9); }
  paintGround(g, { ...THEMES.night, ground: ['#2a2428', '#0c0a0c'] }, R, 5);
  tiles(g, GROUND - 36, '#3a3036', 'rgba(10,8,10,0.45)');
  brushOver5(g, 600, '#c8d0f0', '#05060c', 93);
  return c;
}
/* His chamber: dark, a low bed, a window over the moonlit sea (he is thrown from it, 1094). */
export function makeChachChamber() {
  const c = makeHall(), g = c.getContext('2d'), R = rng(95);
  g.globalCompositeOperation = 'color'; g.globalAlpha = 0.5; g.fillStyle = '#4a1e4a'; g.fillRect(0, 0, W, GROUND - 30);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = 'rgba(6,6,22,0.72)'; g.fillRect(0, 0, W, H);
  // the window, right, with the sea and the moon
  const wx = 960, wy = 430;
  g.save(); archPath(g, wx, wy, 220, 300); g.clip();
  const sky = g.createLinearGradient(0, wy - 300, 0, wy); sky.addColorStop(0, '#0e1430'); sky.addColorStop(1, '#2f3c5e'); g.fillStyle = sky; g.fillRect(wx, wy - 300, 220, 300);
  g.fillStyle = '#1a2648'; g.fillRect(wx, wy - 80, 220, 80);
  g.fillStyle = '#f0ece0'; ell(g, wx + 150, wy - 220, 18, 18);
  g.globalAlpha = 0.5; g.fillStyle = '#e8ecf8'; for (let i = 0; i < 20; i++) g.fillRect(wx + 110 + R() * 80, wy - 76 + R() * 70, 8 + R() * 16, 1.5); g.globalAlpha = 1;
  g.restore();
  g.strokeStyle = '#8a6a4a'; g.lineWidth = 6; archPath(g, wx, wy, 220, 300); g.stroke();
  glow5(g, wx + 110, wy - 120, 260, 0.12, '170,190,240');
  // the low bed, left
  g.fillStyle = '#3a1e30'; g.strokeStyle = INK; g.lineWidth = 2; g.fillRect(80, GROUND - 70, 340, 40); g.strokeRect(80, GROUND - 70, 340, 40);
  g.fillStyle = '#5a2a4a'; g.beginPath(); g.ellipse(120, GROUND - 82, 34, 16, 0, 0, TAU); g.fill(); g.stroke();
  glow5(g, 470, GROUND - 160, 160, 0.3);
  g.fillStyle = '#d9a441'; ell(g, 470, GROUND - 150, 7, 9);
  return c;
}
/* Patman's garden mansion over the sea at evening, where she watched the boat come in (1103-1113): a terrace with a
   balustrade, two slender columns, the sunset sea. The boat itself is drawn by drawNestanBoat, so it can move. */
export function makePatmanTerrace() {
  const th = { ...THEMES.sea };
  const c = makeBackdrop(th, 97), g = c.getContext('2d'), R = rng(98);
  const sea = g.createLinearGradient(0, 440, 0, GROUND - 36);
  sea.addColorStop(0, '#c87a6a'); sea.addColorStop(0.25, '#5a5a7a'); sea.addColorStop(1, '#2a3a5a');
  g.fillStyle = sea; g.fillRect(0, 440, W, GROUND - 36 - 440 + 4);
  g.globalAlpha = 0.6; g.fillStyle = '#ffd8a0'; for (let i = 0; i < 70; i++) { const y = 444 + R() * 100, w = 10 + R() * 50 * (1 - (y - 440) / 120); g.fillRect(640 - 150 + R() * 300 - w / 2, y, w, 2); }
  g.globalAlpha = 1;
  // the beach below, right, where the boat comes ashore
  g.fillStyle = '#c8a878'; g.beginPath(); g.moveTo(700, GROUND - 36); g.quadraticCurveTo(1000, 520, W, 530); g.lineTo(W, GROUND - 36); g.closePath(); g.fill();
  // the terrace on the left: columns and a balustrade
  tiles(g, GROUND - 36, '#e0c8a0', 'rgba(120,90,60,0.3)');
  for (const x of [40, 600]) { g.fillStyle = '#f6ead2'; g.strokeStyle = INK; g.lineWidth = 2; g.fillRect(x, 80, 26, GROUND - 116); g.strokeRect(x, 80, 26, GROUND - 116); }
  g.fillStyle = '#f6ead2'; g.fillRect(0, 60, 660, 30); g.strokeRect(-2, 60, 662, 30);
  g.fillStyle = '#c86a6a'; g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(330, -40, 660, 60); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#efe0c4'; g.fillRect(0, GROUND - 96, 660, 12); g.strokeRect(-2, GROUND - 96, 662, 12);
  for (let x = 14; x < 650; x += 26) { g.fillStyle = '#efe0c4'; g.beginPath(); g.ellipse(x, GROUND - 62, 6, 24, 0, 0, TAU); g.fill(); g.stroke(); }
  brushOver5(g, 700, '#ffe0c0', '#1a1018', 99);
  return c;
}
/* The boat with two men in black and a chest, coming in over the evening sea; k runs 0 (far out) to 1 (beached). */
export function drawNestanBoat(k) {
  const x = lerp(1180, 980, k), y = lerp(452, 540, k), s = lerp(0.25, 1, k);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#1a1420'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-90, -6); ctx.quadraticCurveTo(0, 26, 96, -10); ctx.lineTo(80, 8); ctx.quadraticCurveTo(0, 30, -80, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-20, -26, 46, 22); ctx.strokeRect(-20, -26, 46, 22);
  ctx.fillStyle = '#d9a441'; ctx.fillRect(-20, -18, 46, 3);
  for (const bx of [-58, 58]) { ctx.fillStyle = '#121014'; ctx.fillRect(bx - 7, -50, 14, 36); ctx.fillStyle = '#4a3020'; ctx.beginPath(); ctx.arc(bx, -56, 8, 0, TAU); ctx.fill(); }
  ctx.restore();
}

/* Kajeti by night, as Patman's sorcerer slaves describe it (1220-1221): a city on a high rock, a passage cut up
   through the rock, the castle on top, three gates, and watch-fires everywhere. */
export function makeKajetiRock() {
  const c = makeBackdrop(THEMES.night, 101), g = c.getContext('2d'), R = rng(102);
  // the rock
  g.fillStyle = '#2a2630'; g.strokeStyle = INK; g.lineWidth = 3;
  g.beginPath(); g.moveTo(330, GROUND - 36); g.lineTo(400, 380); g.lineTo(450, 210); g.lineTo(520, 120); g.lineTo(700, 100); g.lineTo(800, 150); g.lineTo(850, 300); g.lineTo(900, 440); g.lineTo(960, GROUND - 36); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(120,110,140,0.35)'; g.lineWidth = 3; for (let i = 0; i < 30; i++) { const x = 420 + R() * 440, y = 140 + R() * 380; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 30, y + 20 + R() * 40); g.stroke(); }
  // the castle on top
  g.fillStyle = '#1a1820';
  for (const [x, w, h] of [[520, 60, 110], [590, 110, 80], [700, 50, 130], [560, 40, 150]]) { g.fillRect(x, 110 - h, w, h + 10); for (let k = 0; k < w; k += 14) g.fillRect(x + k, 104 - h, 8, 8); }
  for (const [x, y] of [[548, 60], [620, 60], [716, 20], [572, -10], [640, 40]]) { g.fillStyle = '#f0b060'; g.fillRect(x, y, 6, 10); glow5(g, x + 3, y + 5, 30, 0.5); }
  // the passage climbing the rock: a zigzag of torches
  let px = 640, py = GROUND - 60;
  for (let i = 0; i < 9; i++) { const nx = i % 2 ? 560 : 720, ny = py - 42; g.strokeStyle = 'rgba(240,176,96,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); glow5(g, nx, ny, 26, 0.55); px = nx; py = ny; }
  // the city wall at the foot, with three gates
  g.fillStyle = '#1e1c24'; g.fillRect(0, GROUND - 130, W, 100); g.strokeStyle = INK; g.strokeRect(-2, GROUND - 130, W + 4, 100);
  for (let x = 0; x < W; x += 24) g.fillRect(x, GROUND - 142, 14, 14);
  for (const gx of [180, 640, 1100]) { g.fillStyle = '#080608'; archPath(g, gx - 40, GROUND - 30, 80, 90); g.fill(); for (const tx of [gx - 56, gx + 56]) { glow5(g, tx, GROUND - 120, 60, 0.6); g.fillStyle = '#ffb060'; ell(g, tx, GROUND - 120, 4, 7); } }
  // the many guards: little points of light along the wall
  for (let i = 0; i < 40; i++) { const x = R() * W, y = GROUND - 136 + R() * 6; g.fillStyle = '#ffcf80'; g.globalAlpha = 0.6 + R() * 0.4; g.fillRect(x, y, 2, 2); }
  g.globalAlpha = 1;
  paintGround(g, { ...THEMES.night, ground: ['#1a181c', '#060506'] }, R, 6);
  brushOver5(g, 600, '#c8d0f0', '#05060c', 103);
  return c;
}
/* Nestan's room high in the castle: grey stone, a lamp, a tall window over the far-off lights below (1277). */
export function makeKajetiTower() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), R = rng(105);
  const wall = g.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, '#1a1c26'); wall.addColorStop(1, '#2a2a34');
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  // stone courses
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
  for (let y = 20, r = 0; y < GROUND; y += 46, r++) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (r % 2) * 60; x < W; x += 120) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 46); g.stroke(); } }
  // the window, with the night and the lights far below
  const wx = 820, wy = 440;
  g.save(); archPath(g, wx, wy, 240, 340); g.clip();
  const sky = g.createLinearGradient(0, wy - 340, 0, wy); sky.addColorStop(0, '#05060f'); sky.addColorStop(1, '#1e2a4e'); g.fillStyle = sky; g.fillRect(wx, wy - 340, 240, 340);
  for (let i = 0; i < 40; i++) { g.fillStyle = '#f4f0e0'; g.globalAlpha = 0.4 + R() * 0.6; g.fillRect(wx + R() * 240, wy - 340 + R() * 200, 1.5, 1.5); }
  g.globalAlpha = 1; g.fillStyle = '#f0ece0'; ell(g, wx + 70, wy - 270, 16, 16);
  for (let i = 0; i < 26; i++) { g.fillStyle = '#ffb060'; g.globalAlpha = 0.5 + R() * 0.5; g.fillRect(wx + R() * 240, wy - 60 + R() * 56, 2, 2); }
  g.globalAlpha = 1; g.restore();
  g.strokeStyle = '#4a4656'; g.lineWidth = 10; archPath(g, wx, wy, 240, 340); g.stroke();
  glow5(g, wx + 120, wy - 150, 300, 0.1, '170,190,240');
  // a lamp on a ledge, left, and a little writing-board
  glow5(g, 240, GROUND - 200, 240, 0.45);
  g.fillStyle = '#3a2a22'; g.fillRect(170, GROUND - 180, 140, 12); g.fillStyle = '#d9a441'; ell(g, 240, GROUND - 190, 7, 9);
  g.fillStyle = '#26242c'; g.fillRect(0, GROUND - 30, W, H);
  g.fillStyle = 'rgba(255,190,110,0.08)'; g.beginPath(); g.ellipse(240, GROUND, 360, 60, 0, 0, TAU); g.fill();
  brushOver5(g, 900, '#c8c8e0', '#05060c', 107);
  return c;
}

Object.assign(BG_MAKERS, {
  gulanGarden: () => makeGulanGarden(false), gulanGardenDusk: () => makeGulanGarden(true),
  gulanBazaar: () => makeGulanStreet('bazaar'), gulanDusk: () => makeGulanStreet('dusk'), gulanTilt: () => makeGulanStreet('tilt'),
  patmanHall: () => makePatmanHall(false), patmanNight: () => makePatmanHall(true), gulanCourt: () => makeGulanCourt(),
  seaPalace: () => makeSeaPalace(), chachChamber: () => makeChachChamber(), patmanTerrace: () => makePatmanTerrace(),
  kajetiRock: () => makeKajetiRock(), kajetiTower: () => makeKajetiTower(),
});
