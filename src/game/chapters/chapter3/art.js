import { GROUND, H, MOODS, W, ell, rng } from '../../engine/core.js';
import { LOOK } from '../../engine/fighter.js';
import { THEMES, makeBackdrop, makeHall } from '../../engine/paint.js';
import { BG_MAKERS, PORTRAIT } from '../../engine/ui.js';
/* Chapter 3 art: the vizier Sograt, the lords and soldiers of Arabia, the night watch; Avtandil's chamber,
   the vizier's house and the mosque. Everything here adds to the engine's shared tables
   (LOOK, PORTRAIT, MOODS, BG_MAKERS). */

Object.assign(LOOK, {
  vizier: { cloth: '#2f5a3a', clothDark: '#1f3e28', trim: '#d9a441', leg: '#3a3028', legDark: '#28201a', skin: '#d0a07a', hair: '#d8d0c4', sash: '#d9a441', boots: '#d9a441', coat: 0.95, cape: '#6a4a2a', hat: 'turban', turban: '#f0e8d8', beard: true, noSword: true, horse: '#c8c0b0' },
  magnate: { cloth: '#7a2a3a', clothDark: '#541c28', trim: '#e3b85a', leg: '#3a2a22', legDark: '#2a1d17', skin: '#d4a07a', hair: '#2a1a12', sash: '#e3b85a', boots: '#c4521f', coat: 0.85, hat: 'turban', turban: '#e8dcc0', plume: '#e3b85a', beard: true, noSword: true, horse: '#9a7a5a' },
  arabSoldier: { cloth: '#8e2b22', clothDark: '#5e1a15', trim: '#c9a46a', leg: '#3a2a22', legDark: '#2a1d17', skin: '#c99470', hair: '#1a100a', sash: '#c9a46a', boots: '#5a3a22', coat: 0.25, hat: 'helm', moustache: true, blade: '#c0c4c8', horse: '#7a5030' },
  arabCaptain: { cloth: '#2d3b5e', clothDark: '#1e2840', trim: '#d9a441', leg: '#6a4a8a', legDark: '#4a3266', skin: '#c08a66', hair: '#1a100a', sash: '#8e2b22', boots: '#c4521f', coat: 0.35, cape: '#8e2b22', hat: 'helm', beard: true, blade: '#d8dde2', horse: '#5a3a24' },
  watchman: { cloth: '#3a3428', clothDark: '#26221a', trim: '#8a7a50', leg: '#2a2620', legDark: '#1c1a16', skin: '#c99470', hair: '#1a100a', sash: '#8a7a50', boots: '#1c1a16', coat: 0.35, hat: 'helm', moustache: true, blade: '#b0b4b8' },
  poor: { cloth: '#8a7a64', clothDark: '#5e5242', trim: '#6a5a44', leg: '#4a4034', legDark: '#332c24', skin: '#b88058', hair: '#2a1a12', hat: 'scarf', scarf: '#a89878', noSword: true },
  merchant: { cloth: '#c8a050', clothDark: '#9a7a38', trim: '#6a2a22', leg: '#4a3a2a', legDark: '#33281d', skin: '#c99470', hair: '#2a1a12', sash: '#6a2a22', boots: '#6a2a22', coat: 0.85, hat: 'turban', turban: '#6a2a22', beard: true, noSword: true },
});

LOOK.avtandilUnarmed = { ...LOOK.avtandil, noSword: true };

Object.assign(PORTRAIT, {
  'Vizier Sograt': 'vizier', Sograt: 'vizier', 'A lord': 'magnate', 'A soldier': 'arabSoldier', 'The captain': 'arabCaptain',
  Watchman: 'watchman', 'A widow': 'poor', 'An orphan boy': 'poor', 'A merchant': 'merchant', 'Tinatin\'s slave': 'servant',
});

Object.assign(MOODS, {
  night: { root: 138.6, scale: [0, 1, 5, 7, 8, 12], gap: [1.2, 2.6], vol: 0.03 },
});

/* ---------- painted scenes ---------- */
export function brushOver3(g, n, light, dark, seed) {
  const R = rng(seed); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    g.globalAlpha = 0.03 + R() * 0.06; g.strokeStyle = R() < 0.5 ? light : dark; g.lineWidth = 2 + R() * 7;
    const x = R() * W, y = R() * H, a = (R() - 0.5) * 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); g.stroke();
  }
  g.globalAlpha = 1;
}
export function lampGlow(g, x, y, r, a) {
  const lg = g.createRadialGradient(x, y, 0, x, y, r);
  lg.addColorStop(0, `rgba(255,190,110,${a})`); lg.addColorStop(1, 'rgba(255,190,110,0)');
  g.fillStyle = lg; g.fillRect(x - r, y - r, r * 2, r * 2);
}

/* Rostevan's hall recoloured: green for the vizier's house; dark, with lamps, for Avtandil's chamber at night. */
export function makeArabRoom(kind) {
  const c = makeHall(), g = c.getContext('2d');
  g.globalCompositeOperation = 'color'; g.globalAlpha = 0.4;
  g.fillStyle = kind === 'vizier' ? '#2f5a3a' : '#5a2a1a'; g.fillRect(0, 0, W, GROUND - 30);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (kind === 'night') {
    g.fillStyle = 'rgba(6,8,26,0.72)'; g.fillRect(0, 0, W, H);
    for (const x of [530, 830]) lampGlow(g, x, 124, 200, 0.42);
    // a low writing table with a lamp, on the left
    g.fillStyle = '#3a2216'; g.fillRect(90, GROUND - 62, 180, 16); g.fillRect(104, GROUND - 46, 10, 40); g.fillRect(246, GROUND - 46, 10, 40);
    g.fillStyle = '#efe2c4'; g.fillRect(150, GROUND - 70, 70, 8);
    g.fillStyle = '#d9a441'; ell(g, 120, GROUND - 70, 9, 5);
    lampGlow(g, 120, GROUND - 84, 170, 0.6);
  }
  return c;
}

/* The mosque by night: pointed arches, hanging lamps, carpets, and the prayer niche at the centre. */
export function makeMosque() {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); const R = rng(97);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#12182a'); gr.addColorStop(0.6, '#1e2438'); gr.addColorStop(1, '#0c0e18');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const pointed = (x, w, top, bottom) => {
    g.beginPath(); g.moveTo(x, bottom); g.lineTo(x, top + w * 0.55);
    g.quadraticCurveTo(x, top + w * 0.1, x + w / 2, top - w * 0.25); g.quadraticCurveTo(x + w, top + w * 0.1, x + w, top + w * 0.55);
    g.lineTo(x + w, bottom); g.closePath();
  };
  // the arcade
  for (let i = 0; i < 7; i++) {
    const x = -40 + i * 200, w = 150;
    if (i === 3) continue;
    pointed(x, w, 200, GROUND - 40); g.fillStyle = '#0a0d1c'; g.fill();
    g.strokeStyle = '#c9a46a'; g.lineWidth = 4; g.stroke();
    // a glimpse of night sky and stars through the arch
    g.save(); pointed(x, w, 200, GROUND - 40); g.clip();
    g.fillStyle = '#1a2448'; g.fillRect(x, 150, w, 220);
    g.fillStyle = '#f0ecd8'; for (let k = 0; k < 6; k++) ell(g, x + R() * w, 170 + R() * 160, 1.2, 1.2);
    g.restore();
    g.fillStyle = '#2a2e44'; g.fillRect(x + w + 10, 130, 30, GROUND - 170);
  }
  // the prayer niche, tiled
  const mx = 560, mw = 160;
  pointed(mx, mw, 170, GROUND - 40); g.fillStyle = '#1f5e5a'; g.fill(); g.strokeStyle = '#d9a441'; g.lineWidth = 6; g.stroke();
  g.save(); pointed(mx + 16, mw - 32, 200, GROUND - 40); g.fillStyle = '#143e3b'; g.fill(); g.clip();
  g.strokeStyle = 'rgba(217,164,65,0.45)'; g.lineWidth = 2;
  for (let y = 210; y < GROUND; y += 22) for (let x = mx; x < mx + mw; x += 22) { g.beginPath(); g.moveTo(x, y + 11); g.lineTo(x + 11, y); g.lineTo(x + 22, y + 11); g.lineTo(x + 11, y + 22); g.closePath(); g.stroke(); }
  g.restore();
  // a band of script-like ornament
  g.fillStyle = '#c9a46a'; g.fillRect(0, 96, W, 6); g.fillRect(0, 128, W, 3);
  g.strokeStyle = 'rgba(201,164,106,0.7)'; g.lineWidth = 2;
  for (let x = 10; x < W; x += 36) { g.beginPath(); g.moveTo(x, 122); g.quadraticCurveTo(x + 9, 104, x + 18, 120); g.lineTo(x + 26, 108); g.stroke(); }
  // hanging lamps
  for (const x of [200, 440, 840, 1080]) {
    g.strokeStyle = '#6a5a40'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 236); g.stroke();
    g.fillStyle = '#d9a441'; g.beginPath(); g.moveTo(x - 14, 236); g.lineTo(x + 14, 236); g.lineTo(x + 6, 262); g.lineTo(x - 6, 262); g.closePath(); g.fill();
    lampGlow(g, x, 250, 190, 0.38);
  }
  // carpets on the floor
  g.fillStyle = '#3a1418'; g.fillRect(0, GROUND - 40, W, H - GROUND + 40);
  for (let i = 0; i < 6; i++) {
    const x = 20 + i * 214;
    g.fillStyle = i % 2 ? '#7a1f2a' : '#6a2a1a'; g.fillRect(x, GROUND - 28, 190, 60);
    g.strokeStyle = '#d9a441'; g.lineWidth = 2; g.strokeRect(x + 6, GROUND - 22, 178, 48);
  }
  brushOver3(g, 700, '#e0d8f0', '#05060c', 98);
  return c;
}

/* The west gate of the royal city at night, for the cards of the flight. */
export function makeGateNight() {
  const c = makeBackdrop(THEMES.night, 101), g = c.getContext('2d');
  g.fillStyle = '#0c0e18';
  g.fillRect(0, 380, W, 180);
  for (let x = 0; x < W; x += 40) g.fillRect(x, 368, 22, 14);
  g.fillRect(500, 250, 90, 310); g.fillRect(690, 250, 90, 310);
  for (const x of [500, 690]) { g.beginPath(); g.moveTo(x - 8, 250); g.lineTo(x + 45, 200); g.lineTo(x + 98, 250); g.closePath(); g.fill(); }
  // the arch, open onto the dark plain
  g.fillStyle = '#1c2440'; g.beginPath(); g.moveTo(590, 560); g.lineTo(590, 430); g.quadraticCurveTo(640, 360, 690, 430); g.lineTo(690, 560); g.closePath(); g.fill();
  lampGlow(g, 470, 420, 120, 0.35);
  return c;
}

Object.assign(BG_MAKERS, {
  vizierHouse: () => makeArabRoom('vizier'), avtChamber: () => makeArabRoom('night'),
  mosque: () => makeMosque(), gateNight: () => makeGateNight(),
});
