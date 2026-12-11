import { GROUND, H, INK, TAU, W, click, ctx, hit, keyText, lerp, rng, sfx, text } from '../../engine/core.js';
import { LOOK, animate, drawFighter, makeFighter, setState } from '../../engine/fighter.js';
import { THEMES, finishFrame, makeBackdrop, makeHall, paintGround } from '../../engine/paint.js';
import { say } from '../../engine/script.js';
import { BG_MAKERS, PORTRAIT, bg } from '../../engine/ui.js';
/* Chapter 4 art: the lion and the panther, the corsairs, the Baghdad merchants and Pridon's people; the reeds, the
   shore by night, Pridon's hall, the open sea and the ship's deck; and the ram on the corsair ship (a small game).
   Everything here adds to the engine's shared tables (LOOK, PORTRAIT, MOODS, BG_MAKERS). */

Object.assign(LOOK, {
  lion: { beast: 'lion', fur: '#c8913e', furDark: '#9a6a2a', belly: '#e8c890', mane: '#6a3a18', maneLight: '#8a5226' },
  panther: { beast: 'panther', fur: '#e6c47c', furDark: '#b8964e', belly: '#f4e6c0', spots: '#2a1a0c' },
  // armed for the corsairs: a mail coat, a helmet and an iron mace (stanza 1020)
  avtandilArmed: { ...LOOK.avtandil, cloth: '#8a9098', clothDark: '#5e646c', trim: '#d9a441', coat: 0.35, hat: 'helm', mace: true },
  corsair: { cloth: '#3a3a44', clothDark: '#26262e', trim: '#8a2a22', leg: '#6a5a4a', legDark: '#4a3e34', skin: '#b07a58', hair: '#120c0a', sash: '#8a2a22', boots: '#2a1e16', coat: 0.2, hat: 'scarf', scarf: '#8a2a22', moustache: true, blade: '#c0c4c8' },
  corsair2: { cloth: '#5a4a2a', clothDark: '#3e321c', trim: '#2a4a6a', leg: '#3a3a44', legDark: '#26262e', skin: '#a87050', hair: '#120c0a', sash: '#2a4a6a', boots: '#2a1e16', coat: 0.25, hat: 'scarf', scarf: '#2a4a6a', beard: true, blade: '#b8bcc0' },
  corsairCaptain: { cloth: '#1e2a3a', clothDark: '#141c28', trim: '#d9a441', leg: '#7a2a22', legDark: '#541c18', skin: '#b07a58', hair: '#120c0a', sash: '#d9a441', boots: '#3a2a1c', coat: 0.5, cape: '#5a1d18', hat: 'turban', turban: '#2a2a2a', beard: true, blade: '#d8dde2' },
  usam: { cloth: '#e8dcc0', clothDark: '#c0b090', trim: '#2a5a4a', leg: '#4a3a2a', legDark: '#33281d', skin: '#c99470', hair: '#5a4a3a', sash: '#2a5a4a', boots: '#6a2a22', coat: 0.95, hat: 'turban', turban: '#ffffff', beard: true, noSword: true },
  bmerchant: { cloth: '#3a6a5a', clothDark: '#284a3e', trim: '#d9a441', leg: '#4a3a2a', legDark: '#33281d', skin: '#c08a66', hair: '#2a1a12', sash: '#d9a441', boots: '#6a2a22', coat: 0.85, hat: 'turban', turban: '#e8dcc0', beard: true, noSword: true },
  sailor: { cloth: '#6a8aa0', clothDark: '#4a6a80', trim: '#e8dcc0', leg: '#e8dcc0', legDark: '#b8ac90', skin: '#b88058', hair: '#2a1a12', coat: 0.1, hat: 'scarf', scarf: '#e8dcc0', moustache: true, noSword: true },
  huntsman: { ...LOOK.pridonMan, noSword: true },
});

Object.assign(PORTRAIT, {
  Usam: 'usam', 'A merchant': 'bmerchant', 'A sailor': 'sailor', 'The survivor': 'poor', 'Pridon\'s slave': 'pridonMan', 'A slave': 'pridonMan',
  'A huntsman': 'huntsman', 'A corsair': 'corsair', 'The corsair captain': 'corsairCaptain', 'The master of archers': 'pridonMan',
});

/* ---------- painted scenes ---------- */
export function brushOver4(g, n, light, dark, seed) {
  const R = rng(seed); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    g.globalAlpha = 0.03 + R() * 0.06; g.strokeStyle = R() < 0.5 ? light : dark; g.lineWidth = 2 + R() * 7;
    const x = R() * W, y = R() * H, a = (R() - 0.5) * 0.8;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); g.stroke();
  }
  g.globalAlpha = 1;
}
// a bank of reeds along the horizon line y, from x0 to x1
export function paintReeds(g, R, x0, x1, y, h, cols) {
  g.lineCap = 'round';
  for (let x = x0; x < x1; x += 3) {
    const hh = h * (0.5 + R() * 0.7), lean = (R() - 0.3) * 14;
    g.strokeStyle = cols[Math.floor(R() * cols.length)]; g.lineWidth = 1.5 + R() * 1.5; g.globalAlpha = 0.85;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.3, y - hh * 0.6, x + lean, y - hh); g.stroke();
    if (R() < 0.12) { g.fillStyle = '#6a4a2a'; g.beginPath(); g.ellipse(x + lean, y - hh - 6, 2.5, 8, lean * 0.03, 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1;
}
export const REED_THEME = {
  sky: ['#5a7aa0', '#a8bcc8', '#ecdcb8', '#f2d8a8'], sun: [1040, 190], sunR: 40, sunCol: 'rgba(255,248,226,1)', glow: 'rgba(255,236,190,0.4)', cloud: '#ffffff',
  layers: [
    { y: 440, amp: 90, f: 0.004, col: '#a8a088', light: '#bcb49a', dark: '#8c8670' },
    { y: 495, amp: 55, f: 0.007, col: '#8a8456', light: '#a09a66', dark: '#6e6a44', trees: true },
    { y: 540, amp: 28, f: 0.011, col: '#6e6a40', light: '#86804e', dark: '#545030' }],
  mist: 'rgba(240,226,190,0.5)', ground: ['#8a7e48', '#4a4226'], gLight: '#a89a5a', gDark: '#3a3420', grass: ['#9a8a4a', '#b0a058', '#827238'], leaf: '#d8c49a', leafN: 20, wind: 0.9, trees: '#4a4a2a',
};
export function makeReeds(late) {
  const th = late ? { ...REED_THEME, sky: ['#3a3a5a', '#8a6a7a', '#d89a7a', '#f0c48e'], sun: [300, 420], sunCol: 'rgba(255,210,150,1)', glow: 'rgba(240,150,90,0.4)', mist: 'rgba(230,160,120,0.4)' } : REED_THEME;
  const c = makeBackdrop(th, late ? 43 : 41), g = c.getContext('2d'), R = rng(late ? 44 : 42);
  paintReeds(g, R, -10, W + 10, GROUND - 34, 90, ['#8a8a4a', '#a8a05a', '#6a6a38', '#c8b878']);
  brushOver4(g, 500, '#fff0d0', '#2a2010', 45);
  return c;
}
/* Reeds in front of everything, for the stage: a thin band at the bottom edge. */
export function drawFrontReeds(t) {
  const R = rng(7); ctx.lineCap = 'round';
  for (let x = -10; x < W + 10; x += 7) {
    const h = 40 + R() * 70, sway = Math.sin(t * 1.4 + x * 0.02) * 6;
    ctx.strokeStyle = ['#5a5a2a', '#7a7a3a', '#4a4a24'][Math.floor(R() * 3)]; ctx.lineWidth = 2 + R() * 2;
    ctx.beginPath(); ctx.moveTo(x, H + 4); ctx.quadraticCurveTo(x + sway * 0.4, H - h * 0.6, x + sway, H - h); ctx.stroke();
  }
}

/* The shore by night: the sea, a lone tree, the place where the brothers parted. */
export function makeShoreNight() {
  const c = makeBackdrop(THEMES.night, 47), g = c.getContext('2d'), R = rng(48);
  const sea = g.createLinearGradient(0, 430, 0, GROUND - 36);
  sea.addColorStop(0, '#2a3458'); sea.addColorStop(1, '#0e1428');
  g.fillStyle = sea; g.fillRect(0, 430, W, GROUND - 36 - 430 + 4);
  g.globalAlpha = 0.5; g.fillStyle = '#e8ecf8';
  for (let i = 0; i < 60; i++) { const y = 436 + R() * 110, w = 6 + R() * 30; g.fillRect(980 - 90 + R() * 180 - w / 2, y, w, 1.5); }
  g.globalAlpha = 1;
  paintGround(g, { ...THEMES.night, ground: ['#2a2620', '#0c0a08'] }, R, 3);
  // a great tree on the left, its roots in the sand
  g.fillStyle = '#0a0a0e';
  g.beginPath(); g.moveTo(150, GROUND - 20); g.quadraticCurveTo(190, 380, 170, 200); g.lineTo(215, 200); g.quadraticCurveTo(230, 400, 290, GROUND - 20); g.closePath(); g.fill();
  for (const [x, y, r] of [[120, 160, 110], [230, 120, 120], [330, 180, 90], [60, 230, 80], [200, 60, 90]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0, 0, TAU); g.fill(); }
  brushOver4(g, 600, '#c8d0f0', '#05060c', 49);
  return c;
}

/* Pridon's hall: Rostevan's hall made blue and silver. */
export function makePridonHall() {
  const c = makeHall(), g = c.getContext('2d');
  g.globalCompositeOperation = 'color'; g.globalAlpha = 0.45;
  g.fillStyle = '#2a4a7a'; g.fillRect(0, 0, W, GROUND - 30);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return c;
}

/* The open sea under a bright sky, for the voyage, the ram and the deck. */
export const SEA_THEME = {
  sky: ['#3a6a9a', '#8ab0c8', '#d8e0d8', '#f0e6cc'], sun: [980, 140], sunR: 38, sunCol: 'rgba(255,252,236,1)', glow: 'rgba(255,246,210,0.4)', cloud: '#ffffff',
  layers: [], mist: 'rgba(240,230,200,0.4)', ground: ['#7a5a3a', '#3a2a1a'], gLight: '#9a7a52', gDark: '#2a1e12', grass: ['#7a5a3a'], leaf: '#ffffff', leafN: 0, wind: 1.0, trees: '#000000',
};
export function paintSea(g, R, top) {
  const sea = g.createLinearGradient(0, top, 0, H);
  sea.addColorStop(0, '#5a8aa8'); sea.addColorStop(0.4, '#2e5a7a'); sea.addColorStop(1, '#173450');
  g.fillStyle = sea; g.fillRect(0, top, W, H - top);
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const y = top + 4 + Math.pow(R(), 1.6) * (H - top), w = 8 + (y - top) * 0.12 + R() * 20;
    g.globalAlpha = 0.15 + R() * 0.25; g.strokeStyle = R() < 0.6 ? '#e8f0f0' : '#0e2236'; g.lineWidth = 1 + (y - top) * 0.006;
    const x = R() * W; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 2, x + w, y); g.stroke();
  }
  g.globalAlpha = 1;
}
export function makeSeaOpen() {
  const c = makeBackdrop(SEA_THEME, 51), g = c.getContext('2d'), R = rng(52);
  paintSea(g, R, 380);
  // a far coast, faint, on the left
  g.fillStyle = 'rgba(120,130,140,0.45)'; g.beginPath(); g.moveTo(0, 380); g.quadraticCurveTo(120, 352, 260, 372); g.lineTo(300, 380); g.closePath(); g.fill();
  brushOver4(g, 400, '#ffffff', '#0a1a2a', 53);
  return c;
}
/* The deck of the merchant ship, for the fight with the corsairs: planks, the rail, the mast and sail, and the corsair
   ship grappled alongside behind. */
export function makeShipDeck() {
  const c = makeBackdrop(SEA_THEME, 55), g = c.getContext('2d'), R = rng(56);
  paintSea(g, R, 380);
  // the corsair ship alongside, behind the rail
  g.fillStyle = '#2a1e18'; g.beginPath(); g.moveTo(560, 470); g.lineTo(W + 20, 450); g.lineTo(W + 20, 540); g.lineTo(600, 540); g.closePath(); g.fill();
  g.strokeStyle = '#4a3428'; g.lineWidth = 3; for (let y = 482; y < 540; y += 12) { g.beginPath(); g.moveTo(590, y); g.lineTo(W + 20, y - 8); g.stroke(); }
  g.fillStyle = '#1a1410'; g.fillRect(980, 120, 12, 340);
  g.fillStyle = '#3a2a2a'; g.beginPath(); g.moveTo(992, 140); g.quadraticCurveTo(1120, 230, 992, 400); g.closePath(); g.fill();
  g.fillStyle = '#8a2a22'; g.beginPath(); g.moveTo(992, 120); g.lineTo(1040, 132); g.lineTo(992, 146); g.closePath(); g.fill();
  // our mast and sail, on the left
  g.fillStyle = '#5a3e26'; g.fillRect(170, 40, 16, GROUND - 76);
  g.fillStyle = '#efe4c8'; g.strokeStyle = INK; g.lineWidth = 2;
  g.beginPath(); g.moveTo(186, 70); g.quadraticCurveTo(360, 170, 186, 330); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#c8b898'; g.lineWidth = 1.5; for (let y = 110; y < 320; y += 40) { g.beginPath(); g.moveTo(186, y); g.quadraticCurveTo(270, y + 10, 186 + 60, y + 30); g.stroke(); }
  // the rail behind the deck
  g.fillStyle = '#6a4a2c'; g.fillRect(0, GROUND - 96, W, 12);
  g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(-2, GROUND - 96, W + 4, 12);
  for (let x = 20; x < W; x += 64) { g.fillStyle = '#5a3e26'; g.fillRect(x, GROUND - 84, 10, 50); }
  // the deck planks
  const dg = g.createLinearGradient(0, GROUND - 36, 0, H);
  dg.addColorStop(0, '#a07a4e'); dg.addColorStop(1, '#5a3e24');
  g.fillStyle = dg; g.fillRect(0, GROUND - 36, W, H - GROUND + 36);
  g.strokeStyle = 'rgba(40,24,12,0.5)'; g.lineWidth = 2;
  for (let y = GROUND - 26; y < H; y += 18 + (y - GROUND) * 0.15) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  for (let i = 0; i < 40; i++) { const y = GROUND - 30 + R() * (H - GROUND + 30), x = R() * W; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 10); g.stroke(); }
  brushOver4(g, 500, '#ffffff', '#1a1008', 57);
  return c;
}
/* The plain below the caves, for the hunt with Tariel. */
export function makeCavePlain() {
  const c = makeBackdrop(REED_THEME, 59), g = c.getContext('2d'), R = rng(60);
  // the cliffs of the caves on the right
  g.fillStyle = '#6a5a4a'; g.beginPath(); g.moveTo(W, 120); g.quadraticCurveTo(1060, 200, 1020, 400); g.lineTo(990, GROUND - 30); g.lineTo(W, GROUND - 30); g.closePath(); g.fill();
  g.fillStyle = '#1a120c'; g.beginPath(); g.ellipse(1150, 380, 36, 50, 0, 0, TAU); g.fill();
  paintReeds(g, R, 0, 700, GROUND - 34, 60, ['#8a8a4a', '#a8a05a', '#6a6a38']);
  brushOver4(g, 500, '#fff0d0', '#2a2010', 61);
  return c;
}
/* Pridon's ring hunt: the plain, his riders strung round its edge, and his party on a hill. */
export function makeHuntRing() {
  const c = makeBackdrop(THEMES.steppe, 63), g = c.getContext('2d'), R = rng(64);
  for (let i = 0; i < 60; i++) {
    const x = 20 + i * 21 + R() * 8, y = 520 + Math.sin(i * 0.4) * 6;
    g.fillStyle = 'rgba(40,30,30,0.75)';
    g.beginPath(); g.ellipse(x, y, 7, 3.5, 0, 0, TAU); g.fill(); g.fillRect(x - 1, y - 10, 3, 8);
    if (i % 6 === 0) { g.fillStyle = i % 12 ? '#3a5a8a' : '#d0d8e0'; g.fillRect(x + 1, y - 22, 1.5, 12); g.fillRect(x + 2, y - 22, 8, 5); }
  }
  // the hill with Pridon's party
  g.fillStyle = '#9a8458'; g.beginPath(); g.moveTo(900, 520); g.quadraticCurveTo(1010, 440, 1140, 520); g.closePath(); g.fill();
  g.fillStyle = 'rgba(30,24,30,0.85)'; for (let i = 0; i < 9; i++) { const x = 975 + i * 12; g.fillRect(x, 462 - Math.sin(i / 8 * Math.PI) * 6, 3, 10); }
  g.fillStyle = '#3a5a8a'; g.fillRect(1022, 436, 2, 22); g.fillRect(1024, 436, 14, 8);
  brushOver4(g, 500, '#fff4dc', '#3a2a10', 65);
  return c;
}

Object.assign(BG_MAKERS, {
  reeds: () => makeReeds(false), reedsLate: () => makeReeds(true), shoreNight: () => makeShoreNight(), pridonHall: () => makePridonHall(),
  seaOpen: () => makeSeaOpen(), shipDeck: () => makeShipDeck(), cavePlain: () => makeCavePlain(), huntRing: () => makeHuntRing(),
});

/* ---------- the ram (stanzas 1016-1021) ----------
   The corsair ship drives its long beam, shod with an iron plough, at the merchant ship's side, again and again.
   Avtandil stands at the head of the ship with his mace: strike ({J}) as the iron glints within his reach. A blow
   too early meets the air; too late, the ram strikes the hull. One true blow breaks the beam. */
export function makeRamGame() {
  const hero = makeFighter({ name: 'Avtandil', look: 'avtandilArmed', x: 380, facing: 1, state: 'idle' });
  const crew = [0, 1, 2].map(i => makeFighter({ name: 'A corsair', look: i % 2 ? 'corsair2' : 'corsair', x: 960 + i * 90, facing: -1, scale: 0.62, state: 'idle' }));
  const OUT = 900, HULL = 440, ZONE = [HULL, 600];   // in reach from the moment it glints until it bites the hull
  const g = {
    done: false, result: null, phase: 'intro', t: 0, tip: OUT, mode: 'wait', modeT: 1.2, tries: 0, cool: 0, shake: 0, msg: '', msgT: 0, glint: 0, glinted: false, chips: [], hint: 0,
  };
  const say = (m, d = 2.2) => { g.msg = m; g.msgT = d; };
  // the first thrust comes in slowly, and so does every one after three misses
  function swing() {
    if (g.cool > 0 || g.mode === 'broken') return;
    setState(hero, 'windup'); hero.line = 'high'; hero.swingT = 0.11; g.cool = 0.65;
  }
  function blow() {
    setState(hero, 'strike'); sfx('swish');
    if (g.mode === 'thrust' && g.tip >= ZONE[0] && g.tip <= ZONE[1]) {
      g.mode = 'broken'; g.modeT = 0; sfx('break'); g.shake = 14;
      for (let i = 0; i < 26; i++) g.chips.push({ x: g.tip + 20, y: 470, vx: (Math.random() - 0.2) * 420, vy: -Math.random() * 420, t: 0 });
      say('The beam is broken!', 3);
    } else if (g.mode === 'thrust') say(g.tip > ZONE[1] ? 'Too soon: the iron is not yet in reach.' : 'Too late!');
    else say('Wait for the ram to come in.');
  }
  g.update = function (dt) {
    g.t += dt; g.msgT -= dt; g.shake = Math.max(0, g.shake - dt * 40); g.cool = Math.max(0, g.cool - dt); g.glint = Math.max(0, g.glint - dt);
    for (const f of [hero, ...crew]) { f.t += dt; animate(f, dt); }
    for (const f of crew) if (f.state === 'idle' && Math.random() < dt * 0.4) { setState(f, 'windup'); f.atk = { line: 'high', heavy: false }; }
    for (const f of crew) if (f.state === 'windup' && f.t > 0.4) setState(f, 'idle');
    for (const ch of g.chips) { ch.t += dt; ch.x += ch.vx * dt; ch.y += ch.vy * dt; ch.vy += 900 * dt; }
    if (hero.state === 'windup' && hero.t >= hero.swingT) blow();
    if (hero.state === 'strike' && hero.t >= 0.18) setState(hero, 'recover');
    if (hero.state === 'recover' && hero.t >= 0.25) setState(hero, 'idle');
    if (g.phase === 'intro') { if (g.t > 2.4 || hit['enter']) { g.phase = 'play'; g.t = 0; } return; }
    if (g.phase === 'end') { if (g.t > 0.5 && (hit['enter'] || click)) g.done = true; return; }
    if (hit['j'] || hit['k'] || hit[' '] || click) swing();
    if (g.mode === 'wait') g.modeT -= dt;
    if (g.mode === 'wait' && g.modeT <= 0) { g.mode = 'thrust'; g.modeT = 0; g.tries++; g.glinted = false; g.thrustDur = g.tries === 1 || g.tries > 3 ? 1.6 : 1.1 + Math.random() * 0.3; sfx('warn'); }
    else if (g.mode === 'thrust') {
      g.modeT += dt; const k = Math.min(1, g.modeT / g.thrustDur);
      g.tip = lerp(OUT, HULL, 1 - (1 - k) * (1 - k));   // driven hard, slowing as it bites: the iron lingers in reach
      if (!g.glinted && g.tip <= ZONE[1] + 10) { g.glinted = true; g.glint = 0.4; sfx('glint'); }
      if (k >= 1) { g.mode = 'back'; g.modeT = 0; sfx('hit'); g.shake = 12; say('The ram strikes the hull! The ship shudders.'); g.hint++; }
    } else if (g.mode === 'back') {
      g.modeT += dt; g.tip = lerp(HULL, OUT, Math.min(1, g.modeT / 0.9));
      if (g.modeT >= 0.9) { g.mode = 'wait'; g.modeT = 0.8 + Math.random() * 1.0; }
    } else if (g.mode === 'broken') {
      g.modeT += dt;
      if (g.modeT > 2.2) { g.phase = 'end'; g.t = 0; g.result = { tries: g.tries }; }
    }
  };
  g.render = function () {
    ctx.save();
    if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
    ctx.drawImage(bg('seaOpen'), 0, 0);
    const bob = Math.sin(g.t * 1.3) * 4, bob2 = Math.sin(g.t * 1.1 + 1) * 5;
    // the corsair ship, its bow toward us, and its crew
    ctx.fillStyle = '#2a1e18'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(830, 470 + bob2); ctx.quadraticCurveTo(860, 560 + bob2, 960, 580 + bob2); ctx.lineTo(W + 30, 580 + bob2); ctx.lineTo(W + 30, 470 + bob2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a1410'; ctx.fillRect(1120, 160 + bob2, 12, 310);
    ctx.fillStyle = '#3a2a2a'; ctx.beginPath(); ctx.moveTo(1132, 180 + bob2); ctx.quadraticCurveTo(1240, 270 + bob2, 1132, 420 + bob2); ctx.closePath(); ctx.fill();
    for (const f of crew) drawFighter(f, 472 + bob2);
    // the beam and its iron plough
    if (g.mode !== 'broken') {
      const ty = 482 + bob2 * 0.5;
      ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(900, 486 + bob2); ctx.lineTo(g.tip + 30, ty); ctx.stroke();
      ctx.strokeStyle = '#7a5434'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(900, 486 + bob2); ctx.lineTo(g.tip + 30, ty); ctx.stroke();
      ctx.fillStyle = '#6a6e74'; ctx.beginPath(); ctx.moveTo(g.tip + 40, ty - 14); ctx.lineTo(g.tip - 12, ty); ctx.lineTo(g.tip + 40, ty + 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (g.glint > 0) {
        const k = g.glint / 0.4, R = 40 * (0.4 + k);
        const rg = ctx.createRadialGradient(g.tip, ty, 0, g.tip, ty, R * 1.6);
        rg.addColorStop(0, `rgba(255,215,110,${0.9 * k})`); rg.addColorStop(1, 'rgba(255,215,110,0)');
        ctx.fillStyle = rg; ctx.fillRect(g.tip - R * 2, ty - R * 2, R * 4, R * 4);
      }
    } else {
      ctx.strokeStyle = '#7a5434'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(900, 486 + bob2); ctx.lineTo(760, 500 + bob2 + g.modeT * 40); ctx.stroke();
    }
    for (const ch of g.chips) { ctx.fillStyle = '#7a5434'; ctx.fillRect(ch.x, ch.y, 6, 3); }
    // our ship's bow, and Avtandil at its head
    ctx.fillStyle = '#7a5434'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30, GROUND - 36 + bob); ctx.lineTo(470, GROUND - 36 + bob); ctx.quadraticCurveTo(500, 640 + bob, 420, H + 20); ctx.lineTo(-30, H + 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,24,12,0.5)'; ctx.lineWidth = 2; for (let y = GROUND - 16; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(-30, y + bob); ctx.lineTo(470 - (y - GROUND) * 0.3, y + bob); ctx.stroke(); }
    drawFighter(hero, GROUND - 36 + bob);
    finishFrame();
    ctx.restore();
    if (g.msgT > 0) text(g.msg, W / 2, 150, 26, '#fbe9c2', 'center', true);
    if (g.phase === 'play' && g.mode !== 'broken') {
      ctx.fillStyle = 'rgba(18,10,6,0.45)'; ctx.beginPath(); ctx.roundRect(W / 2 - 330, H - 54, 660, 34, 10); ctx.fill();
      keyText(g.hint >= 2 ? 'Strike the moment the iron glints gold: {J}' : 'Strike the ram with your mace: {J} (or click)', W / 2, H - 37, 17, '#efe2c8');
    }
    if (g.phase === 'intro') {
      const a = Math.max(0, Math.min(1, g.t * 3, (2.4 - g.t) * 3));
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(12,7,4,0.55)'; ctx.fillRect(0, 250, W, 190);
      text('The Corsair\'s Ram', W / 2, 315, 48, '#f6e2b0', 'center', true, '600');
      text('Break the beam before it breaks the ship. Strike as the iron glints gold.', W / 2, 375, 21, '#ecd9b6', 'center', true);
      ctx.globalAlpha = 1;
    }
    if (g.phase === 'end') {
      ctx.fillStyle = `rgba(12,7,4,${Math.min(0.6, g.t)})`; ctx.fillRect(0, 0, W, H);
      text('The beam is broken', W / 2, 260, 50, '#f6e2b0', 'center', true, '600');
      text('The lion\'s arm did not swerve. The corsairs look for shelter, and find none.', W / 2, 330, 22, '#ecd9b6', 'center', true);
      text('Enter: continue', W / 2, 560, 22, '#d9a441', 'center', true);
    }
  };
  return g;
}
