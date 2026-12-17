import { domeSil, sidePalm, tiles } from '../chapter2/art.js';
import { paintSea } from '../chapter4/art.js';
import { GROUND, H, INK, MOODS, TAU, W, ctx, ell, lerp, rng } from '../../engine/core.js';
import { LOOK } from '../../engine/fighter.js';
import { THEMES, makeBackdrop, makeHall, paintGround } from '../../engine/paint.js';
import { BG_MAKERS, PORTRAIT } from '../../engine/ui.js';
/* Chapter 5 art: Gulansharo, the city of flowers in the Sea Realm. Patman and her household, Usen, the gardener, the
   Chachnagir and his sentries, the sorcerer slave; and Kajeti, the Kajis' castle on its rock, as Patman's slaves
   describe it. Everything here adds to the engine's shared tables (LOOK, PORTRAIT, MOODS, BG_MAKERS). */

export function lookWithout(o, ...keys) {
  const r = { ...o };
  for (const k of keys) delete r[k];
  return r;
}

Object.assign(LOOK, {
  // dressed as a merchant (stanzas 1036, 1040, 1051): a cloak over his coat, and a coral-red turban
  avtandilMerchant: lookWithout(
    {
      ...LOOK.avtandil,
      cloth: '#2f5a66',
      clothDark: '#1f3e48',
      trim: '#d9a441',
      sash: '#d9a441',
      coat: 0.9,
      cape: '#7a3a26',
      turban: '#e06a4e',
      noSword: true,
    },
    'plume',
  ),
});
Object.assign(LOOK, {
  avtandilKnife: lookWithout(
    { ...LOOK.avtandilMerchant, straight: true, blade: '#c8ccd0' },
    'noSword',
  ),
  avtandilMace: lookWithout({ ...LOOK.avtandilMerchant, mace: true }, 'noSword'), // the mace he takes up at 1087
  avtandilSpar: lookWithout({ ...LOOK.avtandilMerchant, wood: true, blade: '#8a5a2b' }, 'noSword'),
  /* "not young but brisk, dark in complexion, plump-faced; a lover of fine gowns and head-dresses" (1055). After the
     player's sketches: a pale gold gown woven with paler flowers, a long string of pearls and a pearl girdle
     (view3d/jewels.js), and a pink veil under a wound pink head-dress (view3d/hats.js). Nestan, who is also in gold and
     rose, is told from her by her deep saffron, her long veil and braids and the pearls across her brow. */
  patman: {
    cloth: '#d9bd78',
    clothDark: '#a68a4c',
    trim: '#f2e6c4',
    embroidery: '#f4e6b8',
    leg: '#a68a4c',
    legDark: '#7a6434',
    skin: '#b07850',
    hair: '#1a100a',
    dress: true,
    hat: 'veil',
    veil: '#e7a7b4',
    headWrap: '#d27f95',
    longPearls: '#f4ecd8',
    noSword: true,
  },
  // her husband, the chief of the merchants, "lean and ill-favoured" (1183)
  usen: {
    cloth: '#8a6a3a',
    clothDark: '#5e4826',
    trim: '#2a2a2a',
    leg: '#3a3028',
    legDark: '#28201a',
    skin: '#c08a66',
    hair: '#4a4038',
    sash: '#2a2a2a',
    boots: '#5a3a22',
    coat: 0.9,
    hat: 'turban',
    turban: '#d8c8a0',
    beard: true,
    noSword: true,
  },
  gardener: {
    cloth: '#6a8a4a',
    clothDark: '#4a6232',
    trim: '#c8b080',
    leg: '#5a4a3a',
    legDark: '#3e3328',
    skin: '#b88058',
    hair: '#2a1a12',
    boots: '#4a3a2a',
    coat: 0.4,
    hat: 'scarf',
    scarf: '#e8dcc0',
    moustache: true,
    noSword: true,
  },
  patmanSlave: {
    cloth: '#7a3a5a',
    clothDark: '#542840',
    trim: '#e3b85a',
    leg: '#3a2a30',
    legDark: '#281c22',
    skin: '#a87050',
    hair: '#1a100a',
    sash: '#e3b85a',
    boots: '#3a2a22',
    coat: 0.3,
    hat: 'turban',
    turban: '#e8dcc0',
    noSword: true,
  },
  // "an elegant youth, high at court" (1077, 1183), and the slave who follows him with sword and shield
  chachnagir: {
    cloth: '#5a2a6a',
    clothDark: '#3e1c4a',
    trim: '#f0c860',
    leg: '#e8dcc0',
    legDark: '#b8ac90',
    skin: '#d0a07a',
    hair: '#1a100a',
    sash: '#f0c860',
    boots: '#c4521f',
    coat: 0.55,
    cape: '#2a1a3a',
    hat: 'turban',
    turban: '#f2ead8',
    plume: '#f0c860',
    moustache: true,
    blade: '#d8dde2',
  },
  swordSlave: {
    cloth: '#3a2a4a',
    clothDark: '#281c34',
    trim: '#c9a46a',
    leg: '#2a2a2a',
    legDark: '#1c1c1c',
    skin: '#b07a58',
    hair: '#1a100a',
    sash: '#c9a46a',
    boots: '#1c1c1c',
    coat: 0.25,
    hat: 'turban',
    turban: '#3a2a4a',
    blade: '#c0c4c8',
  },
  // the sentries of his palace of red-green stone (1090)
  seaSentry: {
    cloth: '#8a3a32',
    clothDark: '#5e2620',
    trim: '#3a7a5a',
    leg: '#2a3a30',
    legDark: '#1c2820',
    skin: '#c08a66',
    hair: '#1a100a',
    sash: '#3a7a5a',
    boots: '#2a1e16',
    coat: 0.3,
    hat: 'helm',
    moustache: true,
    blade: '#c0c4c8',
  },
  seaSentry2: {
    cloth: '#3a6a4a',
    clothDark: '#264a32',
    trim: '#8a3a32',
    leg: '#4a2a26',
    legDark: '#321c1a',
    skin: '#b07a58',
    hair: '#120c0a',
    sash: '#8a3a32',
    boots: '#2a1e16',
    coat: 0.3,
    hat: 'scarf',
    scarf: '#8a3a32',
    beard: true,
    blade: '#b8bcc0',
  },
  cutpurse: {
    cloth: '#6a5a44',
    clothDark: '#4a3e2e',
    trim: '#3a2b1d',
    leg: '#3b3127',
    legDark: '#28211a',
    skin: '#b98560',
    hair: '#1d1510',
    boots: '#3a2a1c',
    hat: 'scarf',
    scarf: '#8a6a44',
    straight: true,
    blade: '#bfc4c8',
  },
  tiltChamp: {
    cloth: '#2a5a8a',
    clothDark: '#1a3e66',
    trim: '#e3b85a',
    leg: '#e8dcc0',
    legDark: '#b8ac90',
    skin: '#c99470',
    hair: '#1a100a',
    sash: '#e3b85a',
    boots: '#c4521f',
    coat: 0.3,
    cape: '#d9a441',
    hat: 'helm',
    moustache: true,
    wood: true,
    blade: '#8a5a2b',
  },
  // "black as a raven, long-haired, cloaked"; he puts on a green mantle and is lost to view (1246, 1253, 1255)
  sorcerer: {
    cloth: '#2f5a3a',
    clothDark: '#1f3e28',
    trim: '#9ac08a',
    leg: '#1f3a24',
    legDark: '#142818',
    skin: '#4a3020',
    hair: '#0e0a08',
    longHair: true,
    coat: 0.95,
    cape: '#3a8a4a',
    noSword: true,
  },
  // the two men in black who brought Nestan ashore in a chest (1107)
  boatman: {
    cloth: '#1a1a1e',
    clothDark: '#0e0e12',
    trim: '#3a3a40',
    leg: '#1a1a1e',
    legDark: '#0e0e12',
    skin: '#4a3020',
    hair: '#0e0a08',
    coat: 0.8,
    hat: 'scarf',
    scarf: '#1a1a1e',
    blade: '#b0b4b8',
  },
  kajiSlave: {
    cloth: '#5a4a3a',
    clothDark: '#3e3328',
    trim: '#8a6a44',
    leg: '#3a3028',
    legDark: '#28201a',
    skin: '#b07a58',
    hair: '#1a100a',
    boots: '#3a2a1c',
    coat: 0.35,
    hat: 'cap',
    capCol: '#3a2a1c',
    moustache: true,
    noSword: true,
  },
  // "on her head a black veil, beneath she was clad in green" (1109); a captive, without her pearls or her gold girdle
  nestanCaptive: lookWithout(
    {
      ...LOOK.nestan,
      cloth: '#2f7a4a',
      clothDark: '#1f5432',
      leg: '#1f5432',
      legDark: '#143a22',
      trim: '#d8c890',
      veil: '#1e1a20',
      braids: '#3a2a22', // tied with plain cord
    },
    'crown',
    'pearls',
    'sash',
  ),
  surkhavi: {
    cloth: '#2a4a7a',
    clothDark: '#1a3258',
    trim: '#f0c860',
    leg: '#6a3a2a',
    legDark: '#4a281e',
    skin: '#d0a07a',
    hair: '#5a5050',
    sash: '#f0c860',
    boots: '#d9a441',
    coat: 0.95,
    cape: '#8e2b22',
    beard: true,
    crown: true,
    noSword: true,
  },
  eunuch: {
    cloth: '#d8c8a0',
    clothDark: '#a8987a',
    trim: '#5a2a6a',
    leg: '#5a4a3a',
    legDark: '#3e3328',
    skin: '#c08a66',
    hair: '#1a100a',
    sash: '#5a2a6a',
    boots: '#5a3a22',
    coat: 0.85,
    hat: 'turban',
    turban: '#5a2a6a',
    noSword: true,
  },
  lady: {
    cloth: '#c86a4a',
    clothDark: '#8e4a32',
    trim: '#f0c860',
    leg: '#8e4a32',
    legDark: '#5e3222',
    skin: '#d4a07a',
    hair: '#1a100a',
    dress: true,
    hat: 'veil',
    veil: '#f2ead8',
    noSword: true,
  },
  lady2: {
    cloth: '#5a6aa0',
    clothDark: '#3e4a74',
    trim: '#f0c860',
    leg: '#3e4a74',
    legDark: '#2a3250',
    skin: '#c99470',
    hair: '#1a100a',
    dress: true,
    hat: 'veil',
    veil: '#f0d8a0',
    noSword: true,
  },
  townsman: {
    cloth: '#c8a050',
    clothDark: '#9a7a38',
    trim: '#2a5a6a',
    leg: '#4a3a2a',
    legDark: '#33281d',
    skin: '#c99470',
    hair: '#2a1a12',
    sash: '#2a5a6a',
    boots: '#6a2a22',
    coat: 0.8,
    hat: 'turban',
    turban: '#2a5a6a',
    moustache: true,
    noSword: true,
  },
});

/* The people of the invented errands in the city: the harbourmaster and his porters, a sea captain who buys silk, and
   the boy who runs over the roofs. Each is a townsman or the cutpurse in other colours. */
Object.assign(LOOK, {
  harbourMaster: {
    ...LOOK.townsman,
    cloth: '#2a4a6a',
    clothDark: '#1a3048',
    trim: '#d9a441',
    sash: '#d9a441',
    turban: '#efe0c8',
    beard: true,
  },
  porter: {
    ...LOOK.townsman,
    cloth: '#a88a62',
    clothDark: '#7a6444',
    trim: '#5a4630',
    sash: '#7a2a1e',
    coat: 0.3,
    hat: 'scarf',
    scarf: '#c8b088',
    skin: '#a87048',
  },
  headPorter: {
    ...LOOK.townsman,
    cloth: '#7a5a3a',
    clothDark: '#553e28',
    trim: '#3a2a1c',
    sash: '#c84a3a',
    coat: 0.35,
    hat: 'scarf',
    scarf: '#c84a3a',
    skin: '#9a6440',
    beard: true,
  },
  seaCaptain: {
    ...LOOK.townsman,
    cloth: '#1e4a7a',
    clothDark: '#123256',
    trim: '#efe0c8',
    sash: '#c84a3a',
    turban: '#c84a3a',
    beard: true,
  },
  roofThief: lookWithout(
    {
      ...LOOK.cutpurse,
      cloth: '#8a4a2a',
      clothDark: '#5e321c',
      scarf: '#e3b85a',
      coat: 0.25,
      noSword: true,
    },
    'straight',
    'blade',
  ),
});

Object.assign(PORTRAIT, {
  'The harbourmaster': 'harbourMaster',
  'The head porter': 'headPorter',
  'A porter': 'porter',
  'A spice merchant': 'bmerchant',
  'A sea captain': 'seaCaptain',
  'A steward of the palace': 'eunuch',
  'A poor woman': 'poor',
  Usam: 'usam',
  'A pearl-seller': 'lady2',
  'The boy': 'roofThief',
});

Object.assign(PORTRAIT, {
  'The gardener': 'gardener',
  Patman: 'patman',
  Usen: 'usen',
  "Patman's slave": 'patmanSlave',
  'The Chachnagir': 'chachnagir',
  'His slave': 'swordSlave',
  'A sentry': 'seaSentry',
  'A cutpurse': 'cutpurse',
  'A fruit-seller': 'poor',
  'The tilt-yard champion': 'tiltChamp',
  'The sorcerer slave': 'sorcerer',
  'King Melik Surkhavi': 'surkhavi',
  'The king': 'surkhavi',
  'A townswoman': 'lady',
  'A townsman': 'townsman',
  'A eunuch': 'eunuch',
  "The Kajis' slave": 'kajiSlave',
  'The city watch': 'watchman',
  'A Baghdad merchant': 'bmerchant',
});

Object.assign(MOODS, {
  gulan: { root: 220, scale: [0, 2, 3, 7, 9, 12, 14], gap: [0.45, 1.3], vol: 0.03 },
});

/* ---------- painted scenes ---------- */
export function brushOver5(layer, n, light, dark, seed) {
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
export function glow5(layer, x, y, r, a, color = '255,190,110') {
  const gradient = layer.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, `rgba(${color},${a})`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  layer.fillStyle = gradient;
  layer.fillRect(x - r, y - r, r * 2, r * 2);
}
// a pointed arch outline (window or door), from the sill up
export function archPath(layer, x, y, w, h) {
  layer.beginPath();
  layer.moveTo(x, y);
  layer.lineTo(x, y - h + w * 0.55);
  layer.quadraticCurveTo(x, y - h + w * 0.1, x + w / 2, y - h);
  layer.quadraticCurveTo(x + w, y - h + w * 0.1, x + w, y - h + w * 0.55);
  layer.lineTo(x + w, y);
  layer.closePath();
}
// a flowering bush, seen from the side
export function bloomBush(layer, random, x, base, r, cols) {
  layer.fillStyle = '#3a5a2a';
  layer.beginPath();
  layer.ellipse(x, base - r * 0.6, r, r * 0.7, 0, 0, TAU);
  layer.fill();
  for (let i = 0; i < r * 1.2; i++) {
    const angle = random() * TAU;
    const d = Math.sqrt(random()) * r * 0.9;
    layer.fillStyle = cols[Math.floor(random() * cols.length)];
    ell(
      layer,
      x + Math.cos(angle) * d,
      base - r * 0.6 + Math.sin(angle) * d * 0.65,
      3 + random() * 2.5,
      3 + random() * 2.5,
    );
  }
}
export const GULAN_THEME = {
  sky: ['#3a7aa8', '#8ab8d0', '#e0e4d4', '#f4e4c0'],
  sun: [1060, 130],
  sunR: 40,
  sunCol: 'rgba(255,252,236,1)',
  glow: 'rgba(255,246,210,0.4)',
  cloud: '#ffffff',
  layers: [],
  mist: 'rgba(240,230,200,0.4)',
  ground: ['#c8a878', '#7a5a38'],
  gLight: '#e0c494',
  gDark: '#5a4630',
  grass: ['#7a8a4a'],
  leaf: '#f2c6c9',
  leafN: 0,
  wind: 0.6,
  trees: '#3a5a2a',
};
export const GULAN_DUSK = {
  ...GULAN_THEME,
  sky: ['#1e1a3a', '#5a3a5a', '#c86a5a', '#eaa070', '#f4c890'],
  sun: [880, 470],
  sunCol: 'rgba(255,200,140,1)',
  glow: 'rgba(240,120,80,0.45)',
  cloud: '#f0a070',
  ground: ['#7a5a4a', '#2a1a14'],
  gLight: '#9a7a5a',
  gDark: '#1a100a',
};
export const FLOWER_COLS = ['#f2c6c9', '#e86a7a', '#f4e3a0', '#ffffff', '#e86a4a', '#c86ac8'];

/* The garden at the water's edge where the caravan's ship ties up (1039-1041): the sea behind, the city of flowers on
   its hill, palms and flowering bushes, a stone bench. At dusk for the parting. */
export function makeGulanGarden(dusk) {
  const canvas = makeBackdrop(dusk ? GULAN_DUSK : GULAN_THEME, dusk ? 73 : 71);
  const layer = canvas.getContext('2d');
  const random = rng(dusk ? 74 : 72);
  paintSea(layer, random, 400);
  if (dusk) {
    layer.globalAlpha = 0.5;
    layer.fillStyle = '#ffd0a0';
    for (let i = 0; i < 70; i++) {
      const y = 404 + random() * 100;
      const w = 10 + random() * 40;
      layer.fillRect(880 - 140 + random() * 280 - w / 2, y, w, 2);
    }
    layer.globalAlpha = 1;
  }
  // the city of flowers on its hill, left
  const hill = dusk ? '#4a3240' : '#a89a74';
  layer.fillStyle = hill;
  layer.beginPath();
  layer.moveTo(-20, 470);
  layer.quadraticCurveTo(220, 300, 560, 400);
  layer.lineTo(620, 470);
  layer.closePath();
  layer.fill();
  const wall = dusk ? '#6a4a52' : '#efe0c8';
  const dome = dusk ? '#7a5a5a' : '#f6ead2';
  for (const [x, y, w, h] of [
    [60, 400, 90, 60],
    [150, 360, 120, 90],
    [280, 350, 100, 80],
    [380, 380, 120, 70],
    [480, 410, 80, 50],
  ]) {
    layer.fillStyle = wall;
    layer.fillRect(x, y, w, h + 40);
  }
  domeSil(layer, 210, 362, 34, dome, 20);
  domeSil(layer, 330, 352, 24, dome, 12);
  domeSil(layer, 110, 400, 18, dome, 8);
  domeSil(layer, 440, 382, 20, dome, 10);
  for (let i = 0; i < 40; i++) {
    layer.fillStyle = FLOWER_COLS[Math.floor(random() * FLOWER_COLS.length)];
    layer.globalAlpha = 0.7;
    ell(layer, 40 + random() * 540, 400 + random() * 70, 3, 3);
  }
  layer.globalAlpha = 1;
  // the ship, moored with three ropes, right
  const sx = 900;
  const sy = 470;
  layer.fillStyle = '#4a3020';
  layer.beginPath();
  layer.moveTo(sx - 170, sy - 20);
  layer.quadraticCurveTo(sx, sy + 40, sx + 190, sy - 26);
  layer.lineTo(sx + 170, sy + 10);
  layer.quadraticCurveTo(sx, sy + 56, sx - 150, sy + 10);
  layer.closePath();
  layer.fill();
  layer.strokeStyle = INK;
  layer.lineWidth = 2.5;
  layer.stroke();
  layer.fillStyle = '#5a3e26';
  layer.fillRect(sx - 6, sy - 260, 10, 250);
  layer.fillStyle = dusk ? '#c8a888' : '#efe4c8';
  layer.strokeStyle = INK;
  layer.lineWidth = 2;
  layer.beginPath();
  layer.moveTo(sx - 120, sy - 230);
  layer.lineTo(sx + 120, sy - 230);
  layer.quadraticCurveTo(sx, sy - 205, sx - 120, sy - 230);
  layer.fill();
  layer.stroke();
  layer.strokeStyle = '#3a2a1a';
  layer.lineWidth = 1.5;
  for (const k of [0, 1, 2]) {
    layer.beginPath();
    layer.moveTo(sx - 160 + k * 12, sy - 10);
    layer.quadraticCurveTo(sx - 260, sy + 40 + k * 20, sx - 360 + k * 40, GROUND - 40);
    layer.stroke();
  }
  // palms and flowering bushes, the garden's front
  const pc = dusk ? '#22301e' : '#2f5a2a';
  sidePalm(layer, 640, GROUND - 30, 290, pc, 30);
  sidePalm(layer, 1200, GROUND - 30, 260, pc, -30);
  sidePalm(layer, 40, GROUND - 30, 240, pc, 20);
  tiles(
    layer,
    GROUND - 36,
    dusk ? '#7a5a4a' : '#e0c8a0',
    dusk ? 'rgba(40,24,20,0.35)' : 'rgba(120,90,60,0.3)',
  );
  for (const x of [120, 300, 1060, 1180]) {
    bloomBush(layer, random, x, GROUND - 30, 46 + random() * 16, FLOWER_COLS);
  }
  // the stone bench where he sits (1040)
  layer.fillStyle = dusk ? '#9a8070' : '#d8c8a8';
  layer.strokeStyle = INK;
  layer.lineWidth = 2;
  layer.fillRect(420, GROUND - 70, 170, 16);
  layer.strokeRect(420, GROUND - 70, 170, 16);
  layer.fillRect(432, GROUND - 54, 14, 26);
  layer.fillRect(564, GROUND - 54, 14, 26);
  if (dusk) glow5(layer, 880, 470, 300, 0.18, '255,170,110');
  brushOver5(layer, 700, '#fff4dc', dusk ? '#1a1018' : '#2a2010', dusk ? 75 : 76);
  return canvas;
}

/* The streets of Gulansharo, side-on: house fronts with arched doors, striped awnings over the stalls. 'bazaar' by day,
   'dusk' with lamps lit, 'tilt' the open square where the young men ride and tilt (1044). */
export function makeGulanStreet(kind) {
  const dusk = kind === 'dusk';
  const canvas = makeBackdrop(
    dusk ? GULAN_DUSK : GULAN_THEME,
    kind === 'tilt' ? 81 : dusk ? 83 : 85,
  );
  const layer = canvas.getContext('2d');
  const random = rng(kind === 'tilt' ? 82 : dusk ? 84 : 86);
  const walls = dusk
    ? ['#7a5a5a', '#6a4a52', '#8a6a5a']
    : ['#efe0c8', '#f2d8c0', '#e8d4b0', '#f4e4d0'];
  const back = kind === 'tilt' ? 430 : 300;
  // distant domes and a minaret
  domeSil(layer, 260, back + 60, 40, dusk ? '#5a4248' : '#e8dcc4', 30);
  domeSil(layer, 980, back + 70, 52, dusk ? '#5a4248' : '#e8dcc4', 40);
  layer.fillStyle = dusk ? '#5a4248' : '#e8dcc4';
  layer.fillRect(1160, back - 120, 22, 200);
  domeSil(layer, 1171, back - 120, 14, dusk ? '#5a4248' : '#e8dcc4', 6);
  if (kind === 'tilt') {
    // the stands and banners round the tilt-yard; the crowd watching
    layer.fillStyle = '#8a5a3a';
    layer.fillRect(0, 470, W, 70);
    layer.strokeStyle = INK;
    layer.lineWidth = 2;
    layer.strokeRect(-2, 470, W + 4, 70);
    for (let x = 30; x < W; x += 15) {
      layer.fillStyle = ['#c86a4a', '#2f6a6a', '#e3b85a', '#5a6aa0', '#efe0c8'][
        Math.floor(random() * 5)
      ];
      ell(layer, x + random() * 6, 478 + random() * 20, 6, 7);
      layer.fillRect(x - 5 + random() * 6, 486 + random() * 20, 10, 16);
    }
    for (let x = 60; x < W; x += 210) {
      layer.fillStyle = '#5a3e26';
      layer.fillRect(x, 360, 6, 120);
      layer.fillStyle = (x / 210) % 2 < 1 ? '#c86a4a' : '#2f6a6a';
      layer.beginPath();
      layer.moveTo(x + 6, 362);
      layer.lineTo(x + 60, 376);
      layer.lineTo(x + 6, 392);
      layer.closePath();
      layer.fill();
    }
    // the tilting barrier down the middle
    layer.fillStyle = '#c8a878';
    layer.fillRect(0, GROUND - 60, W, 10);
    for (let x = 20; x < W; x += 90) layer.fillRect(x, GROUND - 60, 8, 30);
  } else {
    let x = -30;
    while (x < W + 30) {
      const w = 160 + random() * 120;
      const h = 200 + random() * 110;
      const top = GROUND - 36 - h;
      layer.fillStyle = walls[Math.floor(random() * walls.length)];
      layer.fillRect(x, top, w, h);
      layer.strokeStyle = INK;
      layer.lineWidth = 2.5;
      layer.strokeRect(x, top, w, h);
      layer.fillStyle = dusk ? '#c8964a' : '#d9a441';
      layer.fillRect(x, top, w, 8);
      // an arched door and a window or two
      layer.fillStyle = dusk ? '#2a1a1a' : '#5a3a2a';
      archPath(layer, x + w * 0.35, GROUND - 36, w * 0.3, h * 0.55);
      layer.fill();
      for (let k = 0; k < 2; k++) {
        if (random() < 0.7) {
          const wx = x + 14 + k * (w - 54);
          layer.fillStyle = dusk ? '#f0b060' : '#4a3a3a';
          archPath(layer, wx, top + h * 0.45, 26, 50);
          layer.fill();
          if (dusk) glow5(layer, wx + 13, top + h * 0.35, 60, 0.35);
        }
      }
      // a striped awning over a stall, with goods beneath
      if (random() < 0.75) {
        const aw = w * 0.9;
        const ax = x + w * 0.05;
        const ay = GROUND - 150;
        for (let k = 0; k < 8; k++) {
          layer.fillStyle =
            k % 2
              ? '#efe4c8'
              : ['#c84a3a', '#2f6a6a', '#d9a441'][
                  Math.floor(x) % 3 < 0 ? 0 : Math.floor(Math.abs(x)) % 3
                ];
          layer.beginPath();
          layer.moveTo(ax + (k * aw) / 8, ay);
          layer.lineTo(ax + ((k + 1) * aw) / 8, ay);
          layer.lineTo(ax + ((k + 1) * aw) / 8 + 6, ay + 40);
          layer.lineTo(ax + (k * aw) / 8 + 6, ay + 40);
          layer.closePath();
          layer.fill();
        }
        layer.strokeStyle = INK;
        layer.lineWidth = 2;
        layer.beginPath();
        layer.moveTo(ax, ay);
        layer.lineTo(ax + aw, ay);
        layer.lineTo(ax + aw + 6, ay + 40);
        layer.lineTo(ax + 6, ay + 40);
        layer.closePath();
        layer.stroke();
        for (let k = 0; k < 6; k++) {
          layer.fillStyle = ['#e86a4a', '#f4e3a0', '#8aa04e', '#c86ac8', '#d9a441'][
            Math.floor(random() * 5)
          ];
          ell(layer, ax + 20 + random() * (aw - 40), GROUND - 52 - random() * 10, 9, 7);
        }
        layer.fillStyle = '#6a4a2c';
        layer.fillRect(ax + 6, GROUND - 46, aw - 6, 10);
      }
      if (dusk && random() < 0.6) {
        layer.strokeStyle = '#2a140c';
        layer.lineWidth = 2;
        layer.beginPath();
        layer.moveTo(x + w, top + 30);
        layer.lineTo(x + w, top + 60);
        layer.stroke();
        glow5(layer, x + w, top + 70, 90, 0.5);
        layer.fillStyle = '#d9a441';
        ell(layer, x + w, top + 70, 6, 8);
      }
      x += w + 10 + random() * 30;
    }
  }
  tiles(
    layer,
    GROUND - 36,
    dusk ? '#6a5048' : '#d8c09a',
    dusk ? 'rgba(30,18,14,0.35)' : 'rgba(120,90,60,0.3)',
  );
  if (kind === 'tilt') {
    layer.fillStyle = dusk ? '#5a4030' : '#c8a878';
    layer.fillRect(0, GROUND - 36, W, H);
    layer.globalAlpha = 0.25;
    for (let i = 0; i < 300; i++) {
      layer.fillStyle = random() < 0.5 ? '#8a6a44' : '#e0c494';
      ell(layer, random() * W, GROUND - 30 + random() * (H - GROUND + 30), 6 + random() * 20, 2);
    }
    layer.globalAlpha = 1;
  }
  brushOver5(
    layer,
    700,
    '#fff4dc',
    dusk ? '#1a1018' : '#2a2010',
    kind === 'tilt' ? 87 : dusk ? 88 : 89,
  );
  return canvas;
}

/* Patman's house: the engine's hall, recoloured rose and teal, with a low divan; lamplit at night. */
export function makePatmanHall(night) {
  const canvas = makeHall();
  const layer = canvas.getContext('2d');
  layer.globalCompositeOperation = 'color';
  layer.globalAlpha = 0.45;
  layer.fillStyle = night ? '#3a2a5a' : '#2f6a6a';
  layer.fillRect(0, 0, W, GROUND - 30);
  layer.globalCompositeOperation = 'source-over';
  layer.globalAlpha = 1;
  // the divan, left, heaped with cushions
  layer.fillStyle = '#6a2a3a';
  layer.strokeStyle = INK;
  layer.lineWidth = 2.5;
  layer.fillRect(60, GROUND - 80, 300, 50);
  layer.strokeRect(60, GROUND - 80, 300, 50);
  layer.fillStyle = '#e3b85a';
  layer.fillRect(60, GROUND - 84, 300, 8);
  for (const [x, color] of [
    [90, '#2f6a6a'],
    [150, '#e8a85a'],
    [300, '#c86a8a'],
  ]) {
    layer.fillStyle = color;
    layer.beginPath();
    layer.ellipse(x, GROUND - 98, 30, 20, 0, 0, TAU);
    layer.fill();
    layer.stroke();
  }
  if (night) {
    layer.fillStyle = 'rgba(8,8,26,0.62)';
    layer.fillRect(0, 0, W, H);
    for (const x of [230, 530, 830, 1130]) glow5(layer, x, 124, 190, 0.42);
    glow5(layer, 210, GROUND - 120, 220, 0.35);
  }
  return canvas;
}
/* Melik Surkhavi's court, in Patman's telling: the hall in blue and gold. */
export function makeGulanCourt() {
  const canvas = makeHall();
  const layer = canvas.getContext('2d');
  layer.globalCompositeOperation = 'color';
  layer.globalAlpha = 0.45;
  layer.fillStyle = '#1e4a7a';
  layer.fillRect(0, 0, W, GROUND - 30);
  layer.globalCompositeOperation = 'source-over';
  layer.globalAlpha = 1;
  return canvas;
}

/* The Chachnagir's palace by night: red and green stone, terrace hanging over terrace above the sea (1090). */
export function makeSeaPalace() {
  const canvas = makeBackdrop(THEMES.night, 91);
  const layer = canvas.getContext('2d');
  const random = rng(92);
  const sea = layer.createLinearGradient(0, 430, 0, GROUND - 36);
  sea.addColorStop(0, '#24305a');
  sea.addColorStop(1, '#0c1226');
  layer.fillStyle = sea;
  layer.fillRect(0, 430, W, GROUND - 36 - 430 + 4);
  layer.globalAlpha = 0.5;
  layer.fillStyle = '#e8ecf8';
  for (let i = 0; i < 50; i++) {
    const y = 436 + random() * 110;
    const w = 6 + random() * 30;
    layer.fillRect(1000 - 80 + random() * 160 - w / 2, y, w, 1.5);
  }
  layer.globalAlpha = 1;
  // the terraces: each narrower and higher, striped red and green
  const tiers = [
    [80, 840, 430, 180],
    [150, 700, 300, 130],
    [230, 540, 200, 100],
    [310, 380, 110, 90],
  ];
  tiers.forEach(([x, w, top, h], i) => {
    layer.fillStyle = i % 2 ? '#3a5a44' : '#6a2e2a';
    layer.fillRect(x, top - (i ? 0 : 0), w, h + (i === 0 ? GROUND - 36 - top - h : 0));
    layer.fillStyle = i % 2 ? '#6a2e2a' : '#3a5a44';
    for (let y = top + 10; y < top + h; y += 22) layer.fillRect(x, y, w, 6);
    layer.strokeStyle = INK;
    layer.lineWidth = 2.5;
    layer.strokeRect(x, top, w, i === 0 ? GROUND - 36 - top : h);
    layer.fillStyle = '#c8a878';
    layer.fillRect(x - 10, top - 8, w + 20, 10);
    for (let k = 0; k < Math.floor(w / 70); k++) {
      const wx = x + 24 + k * 70;
      const lit = random() < 0.35;
      layer.fillStyle = lit ? '#f0b060' : '#120c10';
      archPath(layer, wx, top + h - 16, 26, 52);
      layer.fill();
      if (lit) glow5(layer, wx + 13, top + h - 40, 70, 0.4);
    }
  });
  // the door at the foot, between two lamps
  layer.fillStyle = '#120c10';
  archPath(layer, 470, GROUND - 36, 90, 170);
  layer.fill();
  layer.strokeStyle = '#c8a878';
  layer.lineWidth = 4;
  archPath(layer, 470, GROUND - 36, 90, 170);
  layer.stroke();
  for (const x of [440, 590]) {
    glow5(layer, x, 400, 110, 0.5);
    layer.fillStyle = '#d9a441';
    ell(layer, x, 400, 6, 9);
  }
  paintGround(layer, { ...THEMES.night, ground: ['#2a2428', '#0c0a0c'] }, random, 5);
  tiles(layer, GROUND - 36, '#3a3036', 'rgba(10,8,10,0.45)');
  brushOver5(layer, 600, '#c8d0f0', '#05060c', 93);
  return canvas;
}
/* His chamber: dark, a low bed, a window over the moonlit sea (he is thrown from it, 1094). */
export function makeChachChamber() {
  const canvas = makeHall();
  const layer = canvas.getContext('2d');
  const random = rng(95);
  layer.globalCompositeOperation = 'color';
  layer.globalAlpha = 0.5;
  layer.fillStyle = '#4a1e4a';
  layer.fillRect(0, 0, W, GROUND - 30);
  layer.globalCompositeOperation = 'source-over';
  layer.globalAlpha = 1;
  layer.fillStyle = 'rgba(6,6,22,0.72)';
  layer.fillRect(0, 0, W, H);
  // the window, right, with the sea and the moon
  const wx = 960;
  const wy = 430;
  layer.save();
  archPath(layer, wx, wy, 220, 300);
  layer.clip();
  const sky = layer.createLinearGradient(0, wy - 300, 0, wy);
  sky.addColorStop(0, '#0e1430');
  sky.addColorStop(1, '#2f3c5e');
  layer.fillStyle = sky;
  layer.fillRect(wx, wy - 300, 220, 300);
  layer.fillStyle = '#1a2648';
  layer.fillRect(wx, wy - 80, 220, 80);
  layer.fillStyle = '#f0ece0';
  ell(layer, wx + 150, wy - 220, 18, 18);
  layer.globalAlpha = 0.5;
  layer.fillStyle = '#e8ecf8';
  for (let i = 0; i < 20; i++) {
    layer.fillRect(wx + 110 + random() * 80, wy - 76 + random() * 70, 8 + random() * 16, 1.5);
  }
  layer.globalAlpha = 1;
  layer.restore();
  layer.strokeStyle = '#8a6a4a';
  layer.lineWidth = 6;
  archPath(layer, wx, wy, 220, 300);
  layer.stroke();
  glow5(layer, wx + 110, wy - 120, 260, 0.12, '170,190,240');
  // the low bed, left
  layer.fillStyle = '#3a1e30';
  layer.strokeStyle = INK;
  layer.lineWidth = 2;
  layer.fillRect(80, GROUND - 70, 340, 40);
  layer.strokeRect(80, GROUND - 70, 340, 40);
  layer.fillStyle = '#5a2a4a';
  layer.beginPath();
  layer.ellipse(120, GROUND - 82, 34, 16, 0, 0, TAU);
  layer.fill();
  layer.stroke();
  glow5(layer, 470, GROUND - 160, 160, 0.3);
  layer.fillStyle = '#d9a441';
  ell(layer, 470, GROUND - 150, 7, 9);
  return canvas;
}
/* Patman's garden mansion over the sea at evening, where she watched the boat come in (1103-1113): a terrace with a
   balustrade, two slender columns, the sunset sea. The boat itself is drawn by drawNestanBoat, so it can move. */
export function makePatmanTerrace() {
  const th = { ...THEMES.sea };
  const canvas = makeBackdrop(th, 97);
  const layer = canvas.getContext('2d');
  const random = rng(98);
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
  layer.globalAlpha = 1;
  // the beach below, right, where the boat comes ashore
  layer.fillStyle = '#c8a878';
  layer.beginPath();
  layer.moveTo(700, GROUND - 36);
  layer.quadraticCurveTo(1000, 520, W, 530);
  layer.lineTo(W, GROUND - 36);
  layer.closePath();
  layer.fill();
  // the terrace on the left: columns and a balustrade
  tiles(layer, GROUND - 36, '#e0c8a0', 'rgba(120,90,60,0.3)');
  for (const x of [40, 600]) {
    layer.fillStyle = '#f6ead2';
    layer.strokeStyle = INK;
    layer.lineWidth = 2;
    layer.fillRect(x, 80, 26, GROUND - 116);
    layer.strokeRect(x, 80, 26, GROUND - 116);
  }
  layer.fillStyle = '#f6ead2';
  layer.fillRect(0, 60, 660, 30);
  layer.strokeRect(-2, 60, 662, 30);
  layer.fillStyle = '#c86a6a';
  layer.beginPath();
  layer.moveTo(0, 60);
  layer.quadraticCurveTo(330, -40, 660, 60);
  layer.closePath();
  layer.fill();
  layer.stroke();
  layer.fillStyle = '#efe0c4';
  layer.fillRect(0, GROUND - 96, 660, 12);
  layer.strokeRect(-2, GROUND - 96, 662, 12);
  for (let x = 14; x < 650; x += 26) {
    layer.fillStyle = '#efe0c4';
    layer.beginPath();
    layer.ellipse(x, GROUND - 62, 6, 24, 0, 0, TAU);
    layer.fill();
    layer.stroke();
  }
  brushOver5(layer, 700, '#ffe0c0', '#1a1018', 99);
  return canvas;
}
/* The boat with two men in black and a chest, coming in over the evening sea; k runs 0 (far out) to 1 (beached). */
export function drawNestanBoat(k) {
  const x = lerp(1180, 980, k);
  const y = lerp(452, 540, k);
  const s = lerp(0.25, 1, k);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#1a1420';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-90, -6);
  ctx.quadraticCurveTo(0, 26, 96, -10);
  ctx.lineTo(80, 8);
  ctx.quadraticCurveTo(0, 30, -80, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6a4a2a';
  ctx.fillRect(-20, -26, 46, 22);
  ctx.strokeRect(-20, -26, 46, 22);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(-20, -18, 46, 3);
  for (const bx of [-58, 58]) {
    ctx.fillStyle = '#121014';
    ctx.fillRect(bx - 7, -50, 14, 36);
    ctx.fillStyle = '#4a3020';
    ctx.beginPath();
    ctx.arc(bx, -56, 8, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/* Kajeti by night, as Patman's sorcerer slaves describe it (1220-1221): a city on a high rock, a passage cut up
   through the rock, the castle on top, three gates, and watch-fires everywhere. */
export function makeKajetiRock() {
  const canvas = makeBackdrop(THEMES.night, 101);
  const layer = canvas.getContext('2d');
  const random = rng(102);
  // the rock
  layer.fillStyle = '#2a2630';
  layer.strokeStyle = INK;
  layer.lineWidth = 3;
  layer.beginPath();
  layer.moveTo(330, GROUND - 36);
  layer.lineTo(400, 380);
  layer.lineTo(450, 210);
  layer.lineTo(520, 120);
  layer.lineTo(700, 100);
  layer.lineTo(800, 150);
  layer.lineTo(850, 300);
  layer.lineTo(900, 440);
  layer.lineTo(960, GROUND - 36);
  layer.closePath();
  layer.fill();
  layer.stroke();
  layer.strokeStyle = 'rgba(120,110,140,0.35)';
  layer.lineWidth = 3;
  for (let i = 0; i < 30; i++) {
    const x = 420 + random() * 440;
    const y = 140 + random() * 380;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + (random() - 0.5) * 30, y + 20 + random() * 40);
    layer.stroke();
  }
  // the castle on top
  layer.fillStyle = '#1a1820';
  for (const [x, w, h] of [
    [520, 60, 110],
    [590, 110, 80],
    [700, 50, 130],
    [560, 40, 150],
  ]) {
    layer.fillRect(x, 110 - h, w, h + 10);
    for (let k = 0; k < w; k += 14) layer.fillRect(x + k, 104 - h, 8, 8);
  }
  for (const [x, y] of [
    [548, 60],
    [620, 60],
    [716, 20],
    [572, -10],
    [640, 40],
  ]) {
    layer.fillStyle = '#f0b060';
    layer.fillRect(x, y, 6, 10);
    glow5(layer, x + 3, y + 5, 30, 0.5);
  }
  // the passage climbing the rock: a zigzag of torches
  let px = 640;
  let py = GROUND - 60;
  for (let i = 0; i < 9; i++) {
    const nx = i % 2 ? 560 : 720;
    const ny = py - 42;
    layer.strokeStyle = 'rgba(240,176,96,0.35)';
    layer.lineWidth = 3;
    layer.beginPath();
    layer.moveTo(px, py);
    layer.lineTo(nx, ny);
    layer.stroke();
    glow5(layer, nx, ny, 26, 0.55);
    px = nx;
    py = ny;
  }
  // the city wall at the foot, with three gates
  layer.fillStyle = '#1e1c24';
  layer.fillRect(0, GROUND - 130, W, 100);
  layer.strokeStyle = INK;
  layer.strokeRect(-2, GROUND - 130, W + 4, 100);
  for (let x = 0; x < W; x += 24) layer.fillRect(x, GROUND - 142, 14, 14);
  for (const gx of [180, 640, 1100]) {
    layer.fillStyle = '#080608';
    archPath(layer, gx - 40, GROUND - 30, 80, 90);
    layer.fill();
    for (const tx of [gx - 56, gx + 56]) {
      glow5(layer, tx, GROUND - 120, 60, 0.6);
      layer.fillStyle = '#ffb060';
      ell(layer, tx, GROUND - 120, 4, 7);
    }
  }
  // the many guards: little points of light along the wall
  for (let i = 0; i < 40; i++) {
    const x = random() * W;
    const y = GROUND - 136 + random() * 6;
    layer.fillStyle = '#ffcf80';
    layer.globalAlpha = 0.6 + random() * 0.4;
    layer.fillRect(x, y, 2, 2);
  }
  layer.globalAlpha = 1;
  paintGround(layer, { ...THEMES.night, ground: ['#1a181c', '#060506'] }, random, 6);
  brushOver5(layer, 600, '#c8d0f0', '#05060c', 103);
  return canvas;
}
/* Nestan's room high in the castle: grey stone, a lamp, a tall window over the far-off lights below (1277). */
export function makeKajetiTower() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const layer = canvas.getContext('2d');
  const random = rng(105);
  const wall = layer.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, '#1a1c26');
  wall.addColorStop(1, '#2a2a34');
  layer.fillStyle = wall;
  layer.fillRect(0, 0, W, H);
  // stone courses
  layer.strokeStyle = 'rgba(0,0,0,0.35)';
  layer.lineWidth = 2;
  for (let y = 20, r = 0; y < GROUND; y += 46, r++) {
    layer.beginPath();
    layer.moveTo(0, y);
    layer.lineTo(W, y);
    layer.stroke();
    for (let x = (r % 2) * 60; x < W; x += 120) {
      layer.beginPath();
      layer.moveTo(x, y);
      layer.lineTo(x, y + 46);
      layer.stroke();
    }
  }
  // the window, with the night and the lights far below
  const wx = 820;
  const wy = 440;
  layer.save();
  archPath(layer, wx, wy, 240, 340);
  layer.clip();
  const sky = layer.createLinearGradient(0, wy - 340, 0, wy);
  sky.addColorStop(0, '#05060f');
  sky.addColorStop(1, '#1e2a4e');
  layer.fillStyle = sky;
  layer.fillRect(wx, wy - 340, 240, 340);
  for (let i = 0; i < 40; i++) {
    layer.fillStyle = '#f4f0e0';
    layer.globalAlpha = 0.4 + random() * 0.6;
    layer.fillRect(wx + random() * 240, wy - 340 + random() * 200, 1.5, 1.5);
  }
  layer.globalAlpha = 1;
  layer.fillStyle = '#f0ece0';
  ell(layer, wx + 70, wy - 270, 16, 16);
  for (let i = 0; i < 26; i++) {
    layer.fillStyle = '#ffb060';
    layer.globalAlpha = 0.5 + random() * 0.5;
    layer.fillRect(wx + random() * 240, wy - 60 + random() * 56, 2, 2);
  }
  layer.globalAlpha = 1;
  layer.restore();
  layer.strokeStyle = '#4a4656';
  layer.lineWidth = 10;
  archPath(layer, wx, wy, 240, 340);
  layer.stroke();
  glow5(layer, wx + 120, wy - 150, 300, 0.1, '170,190,240');
  // a lamp on a ledge, left, and a little writing-board
  glow5(layer, 240, GROUND - 200, 240, 0.45);
  layer.fillStyle = '#3a2a22';
  layer.fillRect(170, GROUND - 180, 140, 12);
  layer.fillStyle = '#d9a441';
  ell(layer, 240, GROUND - 190, 7, 9);
  layer.fillStyle = '#26242c';
  layer.fillRect(0, GROUND - 30, W, H);
  layer.fillStyle = 'rgba(255,190,110,0.08)';
  layer.beginPath();
  layer.ellipse(240, GROUND, 360, 60, 0, 0, TAU);
  layer.fill();
  brushOver5(layer, 900, '#c8c8e0', '#05060c', 107);
  return canvas;
}

/* The sky over the roofs of Gulansharo, for the rooftop chase (rooftops.js): far-off domes and minarets in the haze,
   and the city's pale haze below them, which shows down the alleys between the roofs drawn over it. With withRoof, a
   flat roof to stand on across the bottom, for the scene once the thief is caught. */
export function makeGulanRoofs(withRoof) {
  const canvas = makeBackdrop(GULAN_THEME, 91);
  const layer = canvas.getContext('2d');
  const random = rng(92);
  const haze = '#d8c8a8';
  for (let x = 40; x < W; x += 150 + random() * 120) {
    domeSil(layer, x, 420, 26 + random() * 30, '#cfc2a6', 40 + random() * 60);
  }
  layer.fillStyle = '#cfc2a6';
  layer.fillRect(700, 230, 20, 190);
  domeSil(layer, 710, 232, 13, '#cfc2a6', 6);
  layer.fillStyle = haze;
  layer.fillRect(0, 410, W, H - 410);
  if (withRoof) {
    layer.fillStyle = '#f2dcc4';
    layer.fillRect(0, GROUND - 4, W, H - GROUND + 4);
    layer.fillStyle = '#d9a441';
    layer.fillRect(0, GROUND - 10, W, 8);
    layer.strokeStyle = INK;
    layer.lineWidth = 2;
    layer.beginPath();
    layer.moveTo(0, GROUND - 10);
    layer.lineTo(W, GROUND - 10);
    layer.stroke();
    // a chimney and a few jars, so it reads as a roof
    layer.fillStyle = '#d8b890';
    layer.fillRect(1040, GROUND - 90, 60, 82);
    layer.strokeRect(1040, GROUND - 90, 60, 82);
    layer.fillStyle = '#b85a3a';
    ell(layer, 230, GROUND - 26, 16, 20);
    ell(layer, 262, GROUND - 20, 12, 14);
  }
  return canvas;
}

Object.assign(BG_MAKERS, {
  gulanRoofs: () => makeGulanRoofs(false),
  gulanRoofTop: () => makeGulanRoofs(true),
  gulanGarden: () => makeGulanGarden(false),
  gulanGardenDusk: () => makeGulanGarden(true),
  gulanBazaar: () => makeGulanStreet('bazaar'),
  gulanDusk: () => makeGulanStreet('dusk'),
  gulanTilt: () => makeGulanStreet('tilt'),
  patmanHall: () => makePatmanHall(false),
  patmanNight: () => makePatmanHall(true),
  gulanCourt: () => makeGulanCourt(),
  seaPalace: () => makeSeaPalace(),
  chachChamber: () => makeChachChamber(),
  patmanTerrace: () => makePatmanTerrace(),
  kajetiRock: () => makeKajetiRock(),
  kajetiTower: () => makeKajetiTower(),
});
