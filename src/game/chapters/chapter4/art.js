import {
  GROUND,
  H,
  INK,
  TAU,
  W,
  click,
  ctx,
  hit,
  hintLine,
  keyText,
  lerp,
  rng,
  sfx,
  text,
} from '../../engine/core.js';
import { Settings } from '../../engine/settings.js';
import { LOOK, animate, drawFighter, makeFighter, setState } from '../../engine/fighter.js';
import { THEMES, finishFrame, makeBackdrop, makeHall, paintGround } from '../../engine/paint.js';
import { BG_MAKERS, PORTRAIT, bg } from '../../engine/ui.js';
import { RamView } from '../../view3d/games/ram.js';
import { canShow3D } from '../../view3d/theatre.js';
/* Chapter 4 art: the lion and the panther, the corsairs, the Baghdad merchants and Pridon's people; the reeds, the
   shore by night, Pridon's hall, the open sea and the ship's deck; and the ram on the corsair ship (a small game).
   Everything here adds to the engine's shared tables (LOOK, PORTRAIT, MOODS, BG_MAKERS). */

Object.assign(LOOK, {
  lion: {
    beast: 'lion',
    fur: '#c8913e',
    furDark: '#9a6a2a',
    belly: '#e8c890',
    mane: '#6a3a18',
    maneLight: '#8a5226',
  },
  panther: {
    beast: 'panther',
    fur: '#e6c47c',
    furDark: '#b8964e',
    belly: '#f4e6c0',
    spots: '#2a1a0c',
  },
  // armed for the corsairs: a mail coat, a helmet and an iron mace (stanza 1020)
  avtandilArmed: {
    ...LOOK.avtandil,
    cloth: '#8a9098',
    clothDark: '#5e646c',
    trim: '#d9a441',
    coat: 0.35,
    hat: 'helm',
    mace: true,
  },
  // the corsairs: bare-armed in short sleeveless tunics of sea colours, a bright cloth round the head and the waist
  corsair: {
    cloth: '#2f5f6a',
    clothDark: '#1f424a',
    trim: '#8a2a22',
    leg: '#6a5a4a',
    legDark: '#4a3e34',
    skin: '#b07a58',
    hair: '#120c0a',
    sash: '#8a2a22',
    boots: '#2a1e16',
    coat: -0.35,
    hat: 'scarf',
    scarf: '#8a2a22',
    moustache: true,
    blade: '#c0c4c8',
    bareArms: true,
  },
  corsair2: {
    cloth: '#9a3a2e',
    clothDark: '#6a261e',
    trim: '#2a4a6a',
    leg: '#3a3a44',
    legDark: '#26262e',
    skin: '#a87050',
    hair: '#120c0a',
    sash: '#2a4a6a',
    boots: '#2a1e16',
    coat: -0.35,
    hat: 'scarf',
    scarf: '#2a4a6a',
    beard: true,
    blade: '#b8bcc0',
    bareArms: true,
  },
  corsairCaptain: {
    cloth: '#1e2a3a',
    clothDark: '#141c28',
    trim: '#d9a441',
    leg: '#7a2a22',
    legDark: '#541c18',
    skin: '#b07a58',
    hair: '#120c0a',
    sash: '#d9a441',
    boots: '#3a2a1c',
    coat: 0.5,
    cape: '#5a1d18',
    hat: 'turban',
    turban: '#2a2a2a',
    beard: true,
    blade: '#d8dde2',
  },
  usam: {
    cloth: '#e8dcc0',
    clothDark: '#c0b090',
    trim: '#2a5a4a',
    leg: '#4a3a2a',
    legDark: '#33281d',
    skin: '#c99470',
    hair: '#5a4a3a',
    sash: '#2a5a4a',
    boots: '#6a2a22',
    coat: 0.95,
    hat: 'turban',
    turban: '#ffffff',
    beard: true,
    noSword: true,
  },
  bmerchant: {
    cloth: '#3a6a5a',
    clothDark: '#284a3e',
    trim: '#d9a441',
    leg: '#4a3a2a',
    legDark: '#33281d',
    skin: '#c08a66',
    hair: '#2a1a12',
    sash: '#d9a441',
    boots: '#6a2a22',
    coat: 0.85,
    hat: 'turban',
    turban: '#e8dcc0',
    beard: true,
    noSword: true,
  },
  sailor: {
    cloth: '#6a8aa0',
    clothDark: '#4a6a80',
    trim: '#e8dcc0',
    leg: '#e8dcc0',
    legDark: '#b8ac90',
    skin: '#b88058',
    hair: '#2a1a12',
    coat: 0.1,
    hat: 'scarf',
    scarf: '#e8dcc0',
    moustache: true,
    noSword: true,
  },
  huntsman: { ...LOOK.pridonMan, noSword: true },
});

Object.assign(PORTRAIT, {
  Usam: 'usam',
  'A merchant': 'bmerchant',
  'A sailor': 'sailor',
  'The survivor': 'poor',
  "Pridon's slave": 'pridonMan',
  'A slave': 'pridonMan',
  'A huntsman': 'huntsman',
  'A corsair': 'corsair',
  'The corsair captain': 'corsairCaptain',
  'The master of archers': 'pridonMan',
});

/* ---------- painted scenes ---------- */
export function brushOver4(layer, n, light, dark, seed) {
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
// a bank of reeds along the horizon line y, from x0 to x1
export function paintReeds(layer, random, x0, x1, y, h, cols) {
  layer.lineCap = 'round';
  for (let x = x0; x < x1; x += 3) {
    const hh = h * (0.5 + random() * 0.7);
    const lean = (random() - 0.3) * 14;
    layer.strokeStyle = cols[Math.floor(random() * cols.length)];
    layer.lineWidth = 1.5 + random() * 1.5;
    layer.globalAlpha = 0.85;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.quadraticCurveTo(x + lean * 0.3, y - hh * 0.6, x + lean, y - hh);
    layer.stroke();
    if (random() < 0.12) {
      layer.fillStyle = '#6a4a2a';
      layer.beginPath();
      layer.ellipse(x + lean, y - hh - 6, 2.5, 8, lean * 0.03, 0, TAU);
      layer.fill();
    }
  }
  layer.globalAlpha = 1;
}
export const REED_THEME = {
  sky: ['#5a7aa0', '#a8bcc8', '#ecdcb8', '#f2d8a8'],
  sun: [1040, 190],
  sunR: 40,
  sunCol: 'rgba(255,248,226,1)',
  glow: 'rgba(255,236,190,0.4)',
  cloud: '#ffffff',
  layers: [
    { y: 440, amp: 90, f: 0.004, col: '#a8a088', light: '#bcb49a', dark: '#8c8670' },
    { y: 495, amp: 55, f: 0.007, col: '#8a8456', light: '#a09a66', dark: '#6e6a44', trees: true },
    { y: 540, amp: 28, f: 0.011, col: '#6e6a40', light: '#86804e', dark: '#545030' },
  ],
  mist: 'rgba(240,226,190,0.5)',
  ground: ['#8a7e48', '#4a4226'],
  gLight: '#a89a5a',
  gDark: '#3a3420',
  grass: ['#9a8a4a', '#b0a058', '#827238'],
  leaf: '#d8c49a',
  leafN: 20,
  wind: 0.9,
  trees: '#4a4a2a',
};
export function makeReeds(late) {
  const th = late
    ? {
        ...REED_THEME,
        sky: ['#3a3a5a', '#8a6a7a', '#d89a7a', '#f0c48e'],
        sun: [300, 420],
        sunCol: 'rgba(255,210,150,1)',
        glow: 'rgba(240,150,90,0.4)',
        mist: 'rgba(230,160,120,0.4)',
      }
    : REED_THEME;
  const canvas = makeBackdrop(th, late ? 43 : 41);
  const layer = canvas.getContext('2d');
  const random = rng(late ? 44 : 42);
  paintReeds(layer, random, -10, W + 10, GROUND - 34, 90, [
    '#8a8a4a',
    '#a8a05a',
    '#6a6a38',
    '#c8b878',
  ]);
  brushOver4(layer, 500, '#fff0d0', '#2a2010', 45);
  return canvas;
}
/* Reeds in front of everything, for the stage: a thin band at the bottom edge. */
export function drawFrontReeds(t) {
  const random = rng(7);
  ctx.lineCap = 'round';
  for (let x = -10; x < W + 10; x += 7) {
    const h = 40 + random() * 70;
    const sway = Math.sin(t * 1.4 + x * 0.02) * 6;
    ctx.strokeStyle = ['#5a5a2a', '#7a7a3a', '#4a4a24'][Math.floor(random() * 3)];
    ctx.lineWidth = 2 + random() * 2;
    ctx.beginPath();
    ctx.moveTo(x, H + 4);
    ctx.quadraticCurveTo(x + sway * 0.4, H - h * 0.6, x + sway, H - h);
    ctx.stroke();
  }
}

/* The shore by night: the sea, a lone tree, the place where the brothers parted. */
export function makeShoreNight() {
  const canvas = makeBackdrop(THEMES.night, 47);
  const layer = canvas.getContext('2d');
  const random = rng(48);
  const sea = layer.createLinearGradient(0, 430, 0, GROUND - 36);
  sea.addColorStop(0, '#2a3458');
  sea.addColorStop(1, '#0e1428');
  layer.fillStyle = sea;
  layer.fillRect(0, 430, W, GROUND - 36 - 430 + 4);
  layer.globalAlpha = 0.5;
  layer.fillStyle = '#e8ecf8';
  for (let i = 0; i < 60; i++) {
    const y = 436 + random() * 110;
    const w = 6 + random() * 30;
    layer.fillRect(980 - 90 + random() * 180 - w / 2, y, w, 1.5);
  }
  layer.globalAlpha = 1;
  paintGround(layer, { ...THEMES.night, ground: ['#2a2620', '#0c0a08'] }, random, 3);
  // a great tree on the left, its roots in the sand
  layer.fillStyle = '#0a0a0e';
  layer.beginPath();
  layer.moveTo(150, GROUND - 20);
  layer.quadraticCurveTo(190, 380, 170, 200);
  layer.lineTo(215, 200);
  layer.quadraticCurveTo(230, 400, 290, GROUND - 20);
  layer.closePath();
  layer.fill();
  for (const [x, y, r] of [
    [120, 160, 110],
    [230, 120, 120],
    [330, 180, 90],
    [60, 230, 80],
    [200, 60, 90],
  ]) {
    layer.beginPath();
    layer.ellipse(x, y, r, r * 0.7, 0, 0, TAU);
    layer.fill();
  }
  brushOver4(layer, 600, '#c8d0f0', '#05060c', 49);
  return canvas;
}

/* Pridon's hall: Rostevan's hall made blue and silver. */
export function makePridonHall() {
  const canvas = makeHall();
  const layer = canvas.getContext('2d');
  layer.globalCompositeOperation = 'color';
  layer.globalAlpha = 0.45;
  layer.fillStyle = '#2a4a7a';
  layer.fillRect(0, 0, W, GROUND - 30);
  layer.globalCompositeOperation = 'source-over';
  layer.globalAlpha = 1;
  return canvas;
}

/* The open sea under a bright sky, for the voyage, the ram and the deck. */
export const SEA_THEME = {
  sky: ['#3a6a9a', '#8ab0c8', '#d8e0d8', '#f0e6cc'],
  sun: [980, 140],
  sunR: 38,
  sunCol: 'rgba(255,252,236,1)',
  glow: 'rgba(255,246,210,0.4)',
  cloud: '#ffffff',
  layers: [],
  mist: 'rgba(240,230,200,0.4)',
  ground: ['#7a5a3a', '#3a2a1a'],
  gLight: '#9a7a52',
  gDark: '#2a1e12',
  grass: ['#7a5a3a'],
  leaf: '#ffffff',
  leafN: 0,
  wind: 1.0,
  trees: '#000000',
};
export function paintSea(layer, random, top) {
  const sea = layer.createLinearGradient(0, top, 0, H);
  sea.addColorStop(0, '#5a8aa8');
  sea.addColorStop(0.4, '#2e5a7a');
  sea.addColorStop(1, '#173450');
  layer.fillStyle = sea;
  layer.fillRect(0, top, W, H - top);
  layer.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const y = top + 4 + Math.pow(random(), 1.6) * (H - top);
    const w = 8 + (y - top) * 0.12 + random() * 20;
    layer.globalAlpha = 0.15 + random() * 0.25;
    layer.strokeStyle = random() < 0.6 ? '#e8f0f0' : '#0e2236';
    layer.lineWidth = 1 + (y - top) * 0.006;
    const x = random() * W;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.quadraticCurveTo(x + w / 2, y - 2, x + w, y);
    layer.stroke();
  }
  layer.globalAlpha = 1;
}
export function makeSeaOpen() {
  const canvas = makeBackdrop(SEA_THEME, 51);
  const layer = canvas.getContext('2d');
  const random = rng(52);
  paintSea(layer, random, 380);
  // a far coast, faint, on the left
  layer.fillStyle = 'rgba(120,130,140,0.45)';
  layer.beginPath();
  layer.moveTo(0, 380);
  layer.quadraticCurveTo(120, 352, 260, 372);
  layer.lineTo(300, 380);
  layer.closePath();
  layer.fill();
  brushOver4(layer, 400, '#ffffff', '#0a1a2a', 53);
  return canvas;
}
/* The deck of the merchant ship, for the fight with the corsairs: planks, the rail, the mast and sail, and the corsair
   ship grappled alongside behind. */
export function makeShipDeck() {
  const canvas = makeBackdrop(SEA_THEME, 55);
  const layer = canvas.getContext('2d');
  const random = rng(56);
  paintSea(layer, random, 380);
  // the corsair ship alongside, behind the rail
  layer.fillStyle = '#2a1e18';
  layer.beginPath();
  layer.moveTo(560, 470);
  layer.lineTo(W + 20, 450);
  layer.lineTo(W + 20, 540);
  layer.lineTo(600, 540);
  layer.closePath();
  layer.fill();
  layer.strokeStyle = '#4a3428';
  layer.lineWidth = 3;
  for (let y = 482; y < 540; y += 12) {
    layer.beginPath();
    layer.moveTo(590, y);
    layer.lineTo(W + 20, y - 8);
    layer.stroke();
  }
  layer.fillStyle = '#1a1410';
  layer.fillRect(980, 120, 12, 340);
  layer.fillStyle = '#3a2a2a';
  layer.beginPath();
  layer.moveTo(992, 140);
  layer.quadraticCurveTo(1120, 230, 992, 400);
  layer.closePath();
  layer.fill();
  layer.fillStyle = '#8a2a22';
  layer.beginPath();
  layer.moveTo(992, 120);
  layer.lineTo(1040, 132);
  layer.lineTo(992, 146);
  layer.closePath();
  layer.fill();
  // our mast and sail, on the left
  layer.fillStyle = '#5a3e26';
  layer.fillRect(170, 40, 16, GROUND - 76);
  layer.fillStyle = '#efe4c8';
  layer.strokeStyle = INK;
  layer.lineWidth = 2;
  layer.beginPath();
  layer.moveTo(186, 70);
  layer.quadraticCurveTo(360, 170, 186, 330);
  layer.closePath();
  layer.fill();
  layer.stroke();
  layer.strokeStyle = '#c8b898';
  layer.lineWidth = 1.5;
  for (let y = 110; y < 320; y += 40) {
    layer.beginPath();
    layer.moveTo(186, y);
    layer.quadraticCurveTo(270, y + 10, 186 + 60, y + 30);
    layer.stroke();
  }
  // the rail behind the deck
  layer.fillStyle = '#6a4a2c';
  layer.fillRect(0, GROUND - 96, W, 12);
  layer.strokeStyle = INK;
  layer.lineWidth = 2;
  layer.strokeRect(-2, GROUND - 96, W + 4, 12);
  for (let x = 20; x < W; x += 64) {
    layer.fillStyle = '#5a3e26';
    layer.fillRect(x, GROUND - 84, 10, 50);
  }
  // the deck planks
  const dg = layer.createLinearGradient(0, GROUND - 36, 0, H);
  dg.addColorStop(0, '#a07a4e');
  dg.addColorStop(1, '#5a3e24');
  layer.fillStyle = dg;
  layer.fillRect(0, GROUND - 36, W, H - GROUND + 36);
  layer.strokeStyle = 'rgba(40,24,12,0.5)';
  layer.lineWidth = 2;
  for (let y = GROUND - 26; y < H; y += 18 + (y - GROUND) * 0.15) {
    layer.beginPath();
    layer.moveTo(0, y);
    layer.lineTo(W, y);
    layer.stroke();
  }
  for (let i = 0; i < 40; i++) {
    const y = GROUND - 30 + random() * (H - GROUND + 30);
    const x = random() * W;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x, y + 10);
    layer.stroke();
  }
  brushOver4(layer, 500, '#ffffff', '#1a1008', 57);
  return canvas;
}
/* The plain below the caves, for the hunt with Tariel. */
export function makeCavePlain() {
  const canvas = makeBackdrop(REED_THEME, 59);
  const layer = canvas.getContext('2d');
  const random = rng(60);
  // the cliffs of the caves on the right
  layer.fillStyle = '#6a5a4a';
  layer.beginPath();
  layer.moveTo(W, 120);
  layer.quadraticCurveTo(1060, 200, 1020, 400);
  layer.lineTo(990, GROUND - 30);
  layer.lineTo(W, GROUND - 30);
  layer.closePath();
  layer.fill();
  layer.fillStyle = '#1a120c';
  layer.beginPath();
  layer.ellipse(1150, 380, 36, 50, 0, 0, TAU);
  layer.fill();
  paintReeds(layer, random, 0, 700, GROUND - 34, 60, ['#8a8a4a', '#a8a05a', '#6a6a38']);
  brushOver4(layer, 500, '#fff0d0', '#2a2010', 61);
  return canvas;
}
/* Pridon's ring hunt: the plain, his riders strung round its edge, and his party on a hill. */
export function makeHuntRing() {
  const canvas = makeBackdrop(THEMES.steppe, 63);
  const layer = canvas.getContext('2d');
  const random = rng(64);
  for (let i = 0; i < 60; i++) {
    const x = 20 + i * 21 + random() * 8;
    const y = 520 + Math.sin(i * 0.4) * 6;
    layer.fillStyle = 'rgba(40,30,30,0.75)';
    layer.beginPath();
    layer.ellipse(x, y, 7, 3.5, 0, 0, TAU);
    layer.fill();
    layer.fillRect(x - 1, y - 10, 3, 8);
    if (i % 6 === 0) {
      layer.fillStyle = i % 12 ? '#3a5a8a' : '#d0d8e0';
      layer.fillRect(x + 1, y - 22, 1.5, 12);
      layer.fillRect(x + 2, y - 22, 8, 5);
    }
  }
  // the hill with Pridon's party
  layer.fillStyle = '#9a8458';
  layer.beginPath();
  layer.moveTo(900, 520);
  layer.quadraticCurveTo(1010, 440, 1140, 520);
  layer.closePath();
  layer.fill();
  layer.fillStyle = 'rgba(30,24,30,0.85)';
  for (let i = 0; i < 9; i++) {
    const x = 975 + i * 12;
    layer.fillRect(x, 462 - Math.sin((i / 8) * Math.PI) * 6, 3, 10);
  }
  layer.fillStyle = '#3a5a8a';
  layer.fillRect(1022, 436, 2, 22);
  layer.fillRect(1024, 436, 14, 8);
  brushOver4(layer, 500, '#fff4dc', '#3a2a10', 65);
  return canvas;
}

Object.assign(BG_MAKERS, {
  reeds: () => makeReeds(false),
  reedsLate: () => makeReeds(true),
  shoreNight: () => makeShoreNight(),
  pridonHall: () => makePridonHall(),
  seaOpen: () => makeSeaOpen(),
  shipDeck: () => makeShipDeck(),
  cavePlain: () => makeCavePlain(),
  huntRing: () => makeHuntRing(),
});

/* ---------- the ram (stanzas 1016-1021) ----------
   The corsair ship drives its long beam, shod with an iron plough, at the merchant ship's side, again and again.
   Avtandil stands at the head of the ship with his mace: strike ({J}) as the iron glints within his reach. A blow
   too early meets the air; too late, the ram strikes the hull. One true blow breaks the beam. */
export function makeRamGame() {
  const hero = makeFighter({
    name: 'Avtandil',
    look: 'avtandilArmed',
    x: 380,
    facing: 1,
    state: 'idle',
  });
  const crew = [0, 1, 2].map(i =>
    makeFighter({
      name: 'A corsair',
      look: i % 2 ? 'corsair2' : 'corsair',
      x: 960 + i * 90,
      facing: -1,
      scale: 0.62,
      state: 'idle',
    }),
  );
  const OUT = 900;
  const HULL = 440;
  const ZONE = [HULL, 600]; // in reach from the moment it glints until it bites the hull
  const game = {
    done: false,
    result: null,
    phase: 'intro',
    t: 0,
    tip: OUT,
    mode: 'wait',
    modeT: 1.2,
    tries: 0,
    cool: 0,
    shake: 0,
    msg: '',
    msgT: 0,
    glint: 0,
    glinted: false,
    chips: [],
    hint: 0,
  };
  const say = (m, d = 2.2) => {
    game.msg = m;
    game.msgT = d;
  };
  // the first thrust comes in slowly, and so does every one after three misses
  function swing() {
    if (game.cool > 0 || game.mode === 'broken') return;
    setState(hero, 'windup');
    hero.line = 'high';
    hero.swingT = 0.11;
    game.cool = 0.65;
  }
  function blow() {
    setState(hero, 'strike');
    sfx('swish');
    if (game.mode === 'thrust' && game.tip >= ZONE[0] && game.tip <= ZONE[1]) {
      game.mode = 'broken';
      game.modeT = 0;
      sfx('break');
      game.shake = 14;
      for (let i = 0; i < 26; i++) {
        game.chips.push({
          x: game.tip + 20,
          y: 470,
          vx: (Math.random() - 0.2) * 420,
          vy: -Math.random() * 420,
          t: 0,
        });
      }
      say('The beam is broken!', 3);
    } else if (game.mode === 'thrust') {
      say(game.tip > ZONE[1] ? 'Too soon: the iron is not yet in reach.' : 'Too late!');
    } else {
      say('Wait for the ram to come in.');
    }
  }
  game.update = function (dt) {
    game.t += dt;
    game.msgT -= dt;
    game.shake = Math.max(0, game.shake - dt * 40);
    game.cool = Math.max(0, game.cool - dt);
    game.glint = Math.max(0, game.glint - dt);
    for (const f of [hero, ...crew]) {
      f.t += dt;
      animate(f, dt);
    }
    for (const f of crew) {
      if (f.state === 'idle' && Math.random() < dt * 0.4) {
        setState(f, 'windup');
        f.atk = { line: 'high', heavy: false };
      }
    }
    for (const f of crew) if (f.state === 'windup' && f.t > 0.4) setState(f, 'idle');
    for (const ch of game.chips) {
      ch.t += dt;
      ch.x += ch.vx * dt;
      ch.y += ch.vy * dt;
      ch.vy += 900 * dt;
    }
    if (hero.state === 'windup' && hero.t >= hero.swingT) blow();
    if (hero.state === 'strike' && hero.t >= 0.18) setState(hero, 'recover');
    if (hero.state === 'recover' && hero.t >= 0.25) setState(hero, 'idle');
    if (game.phase === 'intro') {
      if (game.t > 2.4 || hit['enter']) {
        game.phase = 'play';
        game.t = 0;
      }
      return;
    }
    if (game.phase === 'end') {
      if (game.t > 0.5 && (hit['enter'] || click)) game.done = true;
      return;
    }
    if (hit['j'] || hit['k'] || hit[' '] || click) swing();
    if (game.mode === 'wait') game.modeT -= dt;
    if (game.mode === 'wait' && game.modeT <= 0) {
      game.mode = 'thrust';
      game.modeT = 0;
      game.tries++;
      game.glinted = false;
      game.thrustDur = game.tries === 1 || game.tries > 3 ? 1.6 : 1.1 + Math.random() * 0.3;
      sfx('warn');
    } else if (game.mode === 'thrust') {
      game.modeT += dt;
      const k = Math.min(1, game.modeT / game.thrustDur);
      game.tip = lerp(OUT, HULL, 1 - (1 - k) * (1 - k)); // driven hard, slowing as it bites: the iron lingers in reach
      if (!game.glinted && game.tip <= ZONE[1] + 10) {
        game.glinted = true;
        game.glint = 0.4;
        sfx('glint');
      }
      if (k >= 1) {
        game.mode = 'back';
        game.modeT = 0;
        sfx('hit');
        game.shake = 12;
        say('The ram strikes the hull! The ship shudders.');
        game.hint++;
      }
    } else if (game.mode === 'back') {
      game.modeT += dt;
      game.tip = lerp(HULL, OUT, Math.min(1, game.modeT / 0.9));
      if (game.modeT >= 0.9) {
        game.mode = 'wait';
        game.modeT = 0.8 + Math.random() * 1.0;
      }
    } else if (game.mode === 'broken') {
      game.modeT += dt;
      if (game.modeT > 2.2) {
        game.phase = 'end';
        game.t = 0;
        game.result = { tries: game.tries };
      }
    }
  };
  let view = null; // the 3D view (view3d/games/ram.js), made when the game is first drawn in 3D
  game.render = function () {
    if (canShow3D()) {
      if (!view) view = new RamView(hero, crew);
      view.draw(game);
      finishFrame();
    } else {
      drawPaintedSea();
    }
    drawWords();
  };
  // the painted ships, for a browser without 3D
  function drawPaintedSea() {
    ctx.save();
    if (Settings.get('screenShake') && game.shake > 0) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }
    ctx.drawImage(bg('seaOpen'), 0, 0);
    const bob = Math.sin(game.t * 1.3) * 4;
    const bob2 = Math.sin(game.t * 1.1 + 1) * 5;
    // the corsair ship, its bow toward us, and its crew
    ctx.fillStyle = '#2a1e18';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(830, 470 + bob2);
    ctx.quadraticCurveTo(860, 560 + bob2, 960, 580 + bob2);
    ctx.lineTo(W + 30, 580 + bob2);
    ctx.lineTo(W + 30, 470 + bob2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1a1410';
    ctx.fillRect(1120, 160 + bob2, 12, 310);
    ctx.fillStyle = '#3a2a2a';
    ctx.beginPath();
    ctx.moveTo(1132, 180 + bob2);
    ctx.quadraticCurveTo(1240, 270 + bob2, 1132, 420 + bob2);
    ctx.closePath();
    ctx.fill();
    for (const f of crew) drawFighter(f, 472 + bob2);
    // the beam and its iron plough
    if (game.mode !== 'broken') {
      const ty = 482 + bob2 * 0.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(900, 486 + bob2);
      ctx.lineTo(game.tip + 30, ty);
      ctx.stroke();
      ctx.strokeStyle = '#7a5434';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(900, 486 + bob2);
      ctx.lineTo(game.tip + 30, ty);
      ctx.stroke();
      ctx.fillStyle = '#6a6e74';
      ctx.beginPath();
      ctx.moveTo(game.tip + 40, ty - 14);
      ctx.lineTo(game.tip - 12, ty);
      ctx.lineTo(game.tip + 40, ty + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (game.glint > 0) {
        const k = game.glint / 0.4;
        const R = 40 * (0.4 + k);
        const glow = ctx.createRadialGradient(game.tip, ty, 0, game.tip, ty, R * 1.6);
        glow.addColorStop(0, `rgba(255,215,110,${0.9 * k})`);
        glow.addColorStop(1, 'rgba(255,215,110,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(game.tip - R * 2, ty - R * 2, R * 4, R * 4);
      }
    } else {
      ctx.strokeStyle = '#7a5434';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(900, 486 + bob2);
      ctx.lineTo(760, 500 + bob2 + game.modeT * 40);
      ctx.stroke();
    }
    for (const ch of game.chips) {
      ctx.fillStyle = '#7a5434';
      ctx.fillRect(ch.x, ch.y, 6, 3);
    }
    // our ship's bow, and Avtandil at its head
    ctx.fillStyle = '#7a5434';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, GROUND - 36 + bob);
    ctx.lineTo(470, GROUND - 36 + bob);
    ctx.quadraticCurveTo(500, 640 + bob, 420, H + 20);
    ctx.lineTo(-30, H + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,24,12,0.5)';
    ctx.lineWidth = 2;
    for (let y = GROUND - 16; y < H; y += 20) {
      ctx.beginPath();
      ctx.moveTo(-30, y + bob);
      ctx.lineTo(470 - (y - GROUND) * 0.3, y + bob);
      ctx.stroke();
    }
    drawFighter(hero, GROUND - 36 + bob);
    finishFrame();
    ctx.restore();
  }
  // what is painted over the fight in 3D too: what happened, the key, and the cards
  function drawWords() {
    if (game.msgT > 0) text(game.msg, W / 2, 150, 26, '#fbe9c2', 'center', true);
    if (game.phase === 'play' && game.mode !== 'broken') {
      ctx.fillStyle = 'rgba(18,10,6,0.45)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 330, H - 54, 660, 34, 10);
      ctx.fill();
      keyText(
        game.hint >= 2
          ? 'Strike the moment the iron glints gold: {J}'
          : 'Strike the ram with your mace: {J} (or click)',
        W / 2,
        H - 37,
        17,
        '#efe2c8',
      );
    }
    if (game.phase === 'intro') {
      const a = Math.max(0, Math.min(1, game.t * 3, (2.4 - game.t) * 3));
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(12,7,4,0.55)';
      ctx.fillRect(0, 250, W, 190);
      text("The Corsair's Ram", W / 2, 315, 48, '#f6e2b0', 'center', true, '600');
      text(
        'Break the beam before it breaks the ship. Strike as the iron glints gold.',
        W / 2,
        375,
        21,
        '#ecd9b6',
        'center',
        true,
      );
      ctx.globalAlpha = 1;
    }
    if (game.phase === 'end') {
      ctx.fillStyle = `rgba(12,7,4,${Math.min(0.6, game.t)})`;
      ctx.fillRect(0, 0, W, H);
      text('The beam is broken', W / 2, 260, 50, '#f6e2b0', 'center', true, '600');
      text(
        "The lion's arm did not swerve. The corsairs look for shelter, and find none.",
        W / 2,
        330,
        22,
        '#ecd9b6',
        'center',
        true,
      );
      text(hintLine('Enter: continue'), W / 2, 560, 22, '#d9a441', 'center', true);
    }
  }
  return game;
}
