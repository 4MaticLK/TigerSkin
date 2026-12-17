import { GROUND, H, TAU, W, ctx, ell, rng } from './core.js';
/* Painted scenery, all generated in code: side-view backdrops, the palace hall, the cave, paper grain. */

export const THEMES = {
  dawn: {
    sky: ['#24304f', '#6b5577', '#d9886a', '#f4c38e', '#f8e2bd'],
    sun: [960, 360],
    sunR: 46,
    sunCol: 'rgba(255,244,214,1)',
    glow: 'rgba(255,214,160,0.35)',
    cloud: '#fbe3c4',
    layers: [
      { y: 430, amp: 120, f: 0.004, col: '#8d7c96', light: '#a996a8', dark: '#6f6283' },
      { y: 480, amp: 80, f: 0.007, col: '#62607a', light: '#7d7a90', dark: '#4c4a63', trees: true },
      { y: 535, amp: 45, f: 0.011, col: '#3e4a45', light: '#55625a', dark: '#2c3632' },
    ],
    mist: 'rgba(248,226,196,0.55)',
    ground: ['#56663c', '#26301c'],
    gLight: '#7d8c4e',
    gDark: '#1e2716',
    grass: ['#3c4b28', '#56683a', '#6e7f45'],
    leaf: '#f2c6c9',
    leafN: 26,
    wind: 0.6,
    trees: '#2f3b2c',
  },
  road: {
    sky: ['#5e8fbf', '#9fc0d6', '#dfe3d4', '#efe2c2'],
    sun: [240, 120],
    sunR: 40,
    sunCol: 'rgba(255,252,236,1)',
    glow: 'rgba(255,246,210,0.4)',
    cloud: '#ffffff',
    layers: [
      { y: 440, amp: 110, f: 0.0035, col: '#b7a58a', light: '#cdbb9c', dark: '#9a8a70' },
      { y: 490, amp: 70, f: 0.006, col: '#a1835a', light: '#b8996c', dark: '#836a48', trees: true },
      { y: 540, amp: 40, f: 0.01, col: '#7b6343', light: '#937752', dark: '#5f4c33' },
    ],
    mist: 'rgba(239,226,194,0.5)',
    ground: ['#a88b5d', '#5f4b30'],
    gLight: '#c2a676',
    gDark: '#4e3e28',
    grass: ['#7d7040', '#988a52', '#6a5d34'],
    leaf: '#d8c49a',
    leafN: 40,
    wind: 1.0,
    trees: '#5b5a33',
  },
  dusk: {
    sky: ['#170f26', '#3f1f3f', '#8a3442', '#d2603c', '#eaa25a'],
    sun: [700, 455],
    sunR: 70,
    sunCol: 'rgba(255,190,120,1)',
    glow: 'rgba(230,90,50,0.45)',
    cloud: '#f0a070',
    layers: [
      { y: 430, amp: 130, f: 0.0045, col: '#4a2a42', light: '#5e3652', dark: '#371f33' },
      {
        y: 485,
        amp: 85,
        f: 0.0075,
        col: '#2f1c2c',
        light: '#40263a',
        dark: '#21131f',
        trees: true,
      },
      { y: 538, amp: 50, f: 0.012, col: '#1d1219', light: '#2a1a23', dark: '#120b10' },
    ],
    mist: 'rgba(210,96,60,0.35)',
    ground: ['#3a2620', '#120c0a'],
    gLight: '#5a3a2a',
    gDark: '#0d0807',
    grass: ['#2a1a14', '#3d281c', '#4a3220'],
    leaf: '#e0893a',
    leafN: 30,
    wind: 0.8,
    trees: '#140d10',
  },
  night: {
    sky: ['#05060f', '#0e1430', '#1e2a4e', '#2f3c5e'],
    sun: [980, 140],
    sunR: 30,
    sunCol: 'rgba(240,236,220,1)',
    glow: 'rgba(170,190,230,0.25)',
    cloud: '#7b86a8',
    layers: [
      { y: 430, amp: 130, f: 0.0045, col: '#1f2438', light: '#2a3048', dark: '#161a2a' },
      {
        y: 485,
        amp: 85,
        f: 0.0075,
        col: '#161a29',
        light: '#1f2436',
        dark: '#0f121d',
        trees: true,
      },
      { y: 538, amp: 50, f: 0.012, col: '#0e1018', light: '#161924', dark: '#08090e' },
    ],
    stars: true,
    mist: 'rgba(70,80,120,0.3)',
    ground: ['#1c1a1c', '#09080a'],
    gLight: '#2c2830',
    gDark: '#050405',
    grass: ['#141216', '#1d1a20', '#24202a'],
    leaf: '#b07a40',
    leafN: 12,
    wind: 0.5,
    trees: '#07080c',
  },
};

// A blank canvas the size of the screen and its drawing layer.
function newLayer() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  return { canvas, layer: canvas.getContext('2d') };
}

// The sky: its gradient, stars at night, the sun with its glow, and soft long clouds.
function paintSky(layer, theme, random) {
  const gradient = layer.createLinearGradient(0, 0, 0, GROUND);
  theme.sky.forEach((color, i) => gradient.addColorStop(i / (theme.sky.length - 1), color));
  layer.fillStyle = gradient;
  layer.fillRect(0, 0, W, H);
  if (theme.stars) {
    for (let i = 0; i < 220; i++) {
      layer.globalAlpha = 0.3 + random() * 0.7;
      layer.fillStyle = '#f4f0e0';
      layer.fillRect(random() * W, random() * 380, 1.5, 1.5);
    }
    layer.globalAlpha = 1;
  }
  const [sunX, sunY] = theme.sun;
  const skyGradient = layer.createRadialGradient(sunX, sunY, 0, sunX, sunY, theme.sunR * 6);
  skyGradient.addColorStop(0, theme.glow);
  skyGradient.addColorStop(1, 'rgba(0,0,0,0)');
  layer.fillStyle = skyGradient;
  layer.fillRect(0, 0, W, H);
  layer.fillStyle = theme.sunCol;
  layer.beginPath();
  layer.arc(sunX, sunY, theme.sunR, 0, TAU);
  layer.fill();
  layer.fillStyle = theme.cloud;
  for (let i = 0; i < 46; i++) {
    layer.globalAlpha = 0.04 + random() * 0.08;
    layer.beginPath();
    layer.ellipse(
      random() * W,
      40 + random() * 280,
      80 + random() * 220,
      6 + random() * 16,
      0,
      0,
      TAU,
    );
    layer.fill();
  }
  layer.globalAlpha = 1;
}

// The skyline of one ridge: points every 8 pixels, three sine waves with a little noise.
function ridgePoints(ridge, random) {
  const phases = [random() * TAU, random() * TAU, random() * TAU];
  const points = [];
  for (let x = -20; x <= W + 20; x += 8) {
    const y =
      ridge.y -
      ridge.amp *
        (0.5 * Math.sin(x * ridge.f + phases[0]) +
          0.3 * Math.sin(x * ridge.f * 2.3 + phases[1]) +
          0.2 * Math.sin(x * ridge.f * 5.1 + phases[2])) -
      random() * ridge.amp * 0.05;
    points.push([x, y]);
  }
  return points;
}

// Hundreds of short brush strokes below the skyline, light and dark, so the hill is not flat.
function paintRidgeStrokes(layer, ridge, points, random) {
  layer.lineCap = 'round';
  for (let i = 0; i < 320; i++) {
    const point = points[Math.floor(random() * points.length)];
    const x = point[0] + (random() - 0.5) * 20;
    const y = point[1] + 4 + random() * 90;
    layer.globalAlpha = 0.06 + random() * 0.12;
    layer.strokeStyle = random() < 0.5 ? ridge.light : ridge.dark;
    layer.lineWidth = 2 + random() * 6;
    const len = 10 + random() * 40;
    const angle = -0.35 + random() * 0.7 + (random() < 0.5 ? 0 : Math.PI);
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len * 0.5);
    layer.stroke();
  }
  layer.globalAlpha = 1;
}

// A few dark tree shapes standing on the skyline.
function paintRidgeTrees(layer, theme, points, random) {
  layer.fillStyle = theme.trees;
  for (let i = 0; i < 9; i++) {
    const point = points[Math.floor(random() * points.length)];
    const height = 50 + random() * 70;
    const width = 8 + random() * 8;
    layer.globalAlpha = 0.55 + random() * 0.3;
    layer.beginPath();
    layer.ellipse(point[0], point[1] - height / 2 + 10, width, height / 2, 0, 0, TAU);
    layer.fill();
  }
  layer.globalAlpha = 1;
}

// One ridge of hills: its fill, brush strokes, trees if it has them, and the mist at its foot.
function paintRidge(layer, theme, ridge, random) {
  const points = ridgePoints(ridge, random);
  layer.fillStyle = ridge.col;
  layer.beginPath();
  layer.moveTo(-20, H);
  points.forEach(point => layer.lineTo(point[0], point[1]));
  layer.lineTo(W + 20, H);
  layer.closePath();
  layer.fill();
  paintRidgeStrokes(layer, ridge, points, random);
  if (ridge.trees) paintRidgeTrees(layer, theme, points, random);
  const mist = layer.createLinearGradient(
    0,
    ridge.y - ridge.amp * 0.2,
    0,
    ridge.y + ridge.amp * 0.7,
  );
  mist.addColorStop(0, 'rgba(0,0,0,0)');
  mist.addColorStop(1, theme.mist);
  layer.fillStyle = mist;
  layer.fillRect(0, ridge.y - ridge.amp * 0.2, W, ridge.amp * 0.9 + 40);
}

// A painted backdrop for a theme (see THEMES): sky, ridges of hills, then the ground. The same seed paints the same one.
export function makeBackdrop(theme, seed) {
  const { canvas, layer } = newLayer();
  const random = rng(seed);
  paintSky(layer, theme, random);
  theme.layers.forEach(ridge => paintRidge(layer, theme, ridge, random));
  paintGround(layer, theme, random, seed);
  return canvas;
}
export function paintGround(layer, theme, random, seed) {
  layer.beginPath();
  layer.moveTo(0, H);
  layer.lineTo(0, GROUND - 36);
  for (let x = 0; x <= W; x += 20) {
    layer.lineTo(x, GROUND - 36 + Math.sin(x * 0.01 + seed) * 5 + random() * 3);
  }
  layer.lineTo(W, H);
  layer.closePath();
  const gradient = layer.createLinearGradient(0, GROUND - 40, 0, H);
  gradient.addColorStop(0, theme.ground[0]);
  gradient.addColorStop(1, theme.ground[1]);
  layer.fillStyle = gradient;
  layer.fill();
  layer.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const y = GROUND - 30 + random() * (H - GROUND + 30);
    const x = random() * W;
    layer.globalAlpha = 0.08 + random() * 0.16;
    layer.strokeStyle = random() < 0.5 ? theme.gLight : theme.gDark;
    layer.lineWidth = 1 + random() * 4;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + 14 + random() * 40, y + (random() - 0.5) * 3);
    layer.stroke();
  }
  layer.globalAlpha = 1;
  const band = layer.createLinearGradient(0, GROUND - 14, 0, GROUND + 18);
  band.addColorStop(0, 'rgba(255,240,210,0)');
  band.addColorStop(0.5, 'rgba(255,240,210,0.10)');
  band.addColorStop(1, 'rgba(255,240,210,0)');
  layer.fillStyle = band;
  layer.fillRect(0, GROUND - 14, W, 32);
}

const HALL_ARCH = { width: 180, gap: 120, top: 140 }; // pixels: five arches along the wall, `top` is where they curve
const HALL_ARCH_COUNT = 5;

// The left edge of arch number i.
function hallArchX(i) {
  return 40 + i * (HALL_ARCH.width + HALL_ARCH.gap) - 60;
}

// The outline of a pointed arch standing on `floorY`, as a path (the caller fills or strokes it).
function traceArch(layer, x, floorY) {
  const { width, top } = HALL_ARCH;
  layer.beginPath();
  layer.moveTo(x, floorY);
  layer.lineTo(x, top + 80);
  layer.quadraticCurveTo(x, top + 10, x + width / 2, top - 30);
  layer.quadraticCurveTo(x + width, top + 10, x + width, top + 80);
  layer.lineTo(x + width, floorY);
}

// One arch with the evening sky in it, distant cypress and domes through it, and a gold edge.
function paintHallArch(layer, x, floorY) {
  const { width, top } = HALL_ARCH;
  const sky = layer.createLinearGradient(0, top, 0, floorY);
  sky.addColorStop(0, '#f4c38e');
  sky.addColorStop(0.6, '#f8e2bd');
  sky.addColorStop(1, '#d9a070');
  layer.fillStyle = sky;
  traceArch(layer, x, floorY);
  layer.closePath();
  layer.fill();
  layer.save();
  layer.clip();
  layer.fillStyle = 'rgba(120,90,110,0.55)';
  layer.beginPath();
  layer.arc(x + width * 0.3, floorY - 40, 40, Math.PI, TAU);
  layer.fill();
  layer.fillStyle = 'rgba(60,70,60,0.7)';
  ell(layer, x + width * 0.75, floorY - 70, 10, 60);
  layer.restore();
  layer.strokeStyle = '#d9a441';
  layer.lineWidth = 6;
  traceArch(layer, x, floorY);
  layer.stroke();
}

// The column between one arch and the next, with its base, its capital and gold braiding.
function paintHallColumn(layer, x, floorY) {
  const centerX = x + HALL_ARCH.width + HALL_ARCH.gap / 2;
  layer.fillStyle = '#4a2418';
  layer.fillRect(centerX - 22, 60, 44, floorY - 60);
  layer.fillStyle = '#7a4a2a';
  layer.fillRect(centerX - 30, floorY - 20, 60, 24);
  layer.fillRect(centerX - 30, 120, 60, 18);
  layer.strokeStyle = 'rgba(217,164,65,0.5)';
  layer.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    layer.beginPath();
    layer.moveTo(centerX - 14, 160 + k * 60);
    layer.lineTo(centerX + 14, 190 + k * 60);
    layer.stroke();
  }
}

// Faint slanted beams of light falling from each arch onto the floor.
function paintLightShafts(layer) {
  for (let i = 0; i < HALL_ARCH_COUNT; i++) {
    const x = hallArchX(i);
    layer.fillStyle = 'rgba(255,220,160,0.06)';
    layer.beginPath();
    layer.moveTo(x, HALL_ARCH.top + 40);
    layer.lineTo(x + HALL_ARCH.width, HALL_ARCH.top + 40);
    layer.lineTo(x + HALL_ARCH.width + 160, H);
    layer.lineTo(x + 160, H);
    layer.closePath();
    layer.fill();
  }
}

// Four gold lamps hanging on cords, each with a warm glow.
function paintHangingLamps(layer) {
  for (let i = 0; i < 4; i++) {
    const x = 230 + i * 300;
    const y = 110;
    layer.strokeStyle = '#2a140c';
    layer.lineWidth = 2;
    layer.beginPath();
    layer.moveTo(x, 0);
    layer.lineTo(x, y);
    layer.stroke();
    const glow = layer.createRadialGradient(x, y + 14, 0, x, y + 14, 90);
    glow.addColorStop(0, 'rgba(255,200,120,0.45)');
    glow.addColorStop(1, 'rgba(255,200,120,0)');
    layer.fillStyle = glow;
    layer.fillRect(x - 90, y - 76, 180, 180);
    layer.fillStyle = '#d9a441';
    layer.beginPath();
    layer.moveTo(x - 12, y);
    layer.lineTo(x + 12, y);
    layer.lineTo(x, y + 26);
    layer.closePath();
    layer.fill();
  }
}

// The dark floor and the long red carpet with its gold border and diamonds.
function paintHallFloor(layer) {
  layer.fillStyle = '#3a1c12';
  layer.fillRect(0, GROUND - 30, W, H);
  layer.fillStyle = '#7d1e1a';
  layer.beginPath();
  layer.moveTo(120, GROUND - 18);
  layer.lineTo(W - 120, GROUND - 18);
  layer.lineTo(W + 80, H);
  layer.lineTo(-80, H);
  layer.closePath();
  layer.fill();
  layer.strokeStyle = '#d9a441';
  layer.lineWidth = 4;
  layer.beginPath();
  layer.moveTo(150, GROUND - 8);
  layer.lineTo(W - 150, GROUND - 8);
  layer.lineTo(W + 40, H - 10);
  layer.lineTo(-40, H - 10);
  layer.closePath();
  layer.stroke();
  layer.fillStyle = 'rgba(217,164,65,0.55)';
  for (let x = 200; x < W - 150; x += 90) {
    layer.beginPath();
    layer.moveTo(x, GROUND + 40);
    layer.lineTo(x + 18, GROUND + 58);
    layer.lineTo(x, GROUND + 76);
    layer.lineTo(x - 18, GROUND + 58);
    layer.closePath();
    layer.fill();
  }
}

function paintThrone(layer) {
  layer.fillStyle = '#2a140c';
  layer.fillRect(1080, GROUND - 250, 130, 230);
  layer.fillStyle = '#d9a441';
  layer.beginPath();
  layer.moveTo(1080, GROUND - 250);
  layer.lineTo(1145, GROUND - 300);
  layer.lineTo(1210, GROUND - 250);
  layer.closePath();
  layer.fill();
  layer.fillStyle = '#8e2b22';
  layer.fillRect(1095, GROUND - 230, 100, 150);
}

// Light and dark brush strokes over the whole picture, so it looks painted.
function paintBrushTexture(layer, random) {
  layer.lineCap = 'round';
  for (let i = 0; i < 1400; i++) {
    layer.globalAlpha = 0.03 + random() * 0.06;
    layer.strokeStyle = random() < 0.5 ? '#f0c090' : '#1a0a06';
    layer.lineWidth = 2 + random() * 7;
    const x = random() * W;
    const y = random() * H;
    const angle = (random() - 0.5) * 0.8;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + Math.cos(angle) * 40, y + Math.sin(angle) * 40);
    layer.stroke();
  }
  layer.globalAlpha = 1;
}

/* The palace hall: pointed arches, gold light, a long carpet. */
export function makeHall() {
  const { canvas, layer } = newLayer();
  const random = rng(41);
  const wall = layer.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, '#3a1a14');
  wall.addColorStop(0.6, '#5c2c1c');
  wall.addColorStop(1, '#2a120c');
  layer.fillStyle = wall;
  layer.fillRect(0, 0, W, H);
  const floorY = GROUND - 40; // where the arches and columns meet the floor
  for (let i = 0; i < HALL_ARCH_COUNT; i++) {
    paintHallArch(layer, hallArchX(i), floorY);
    paintHallColumn(layer, hallArchX(i), floorY);
  }
  paintLightShafts(layer);
  paintHangingLamps(layer);
  paintHallFloor(layer);
  paintThrone(layer);
  paintBrushTexture(layer, random);
  return canvas;
}

/* The cave in the cliffs, at dusk or at night. */
export function makeCaveBg(night) {
  const th = night ? THEMES.night : THEMES.dusk;
  const canvas = makeBackdrop(th, night ? 77 : 71);
  const layer = canvas.getContext('2d');
  const random = rng(night ? 5 : 6);
  // cliff face on the right
  layer.fillStyle = night ? '#141218' : '#3a2428';
  layer.beginPath();
  layer.moveTo(640, H);
  layer.lineTo(700, 300);
  layer.lineTo(780, 160);
  layer.lineTo(900, 80);
  layer.lineTo(1100, 40);
  layer.lineTo(W, 20);
  layer.lineTo(W, H);
  layer.closePath();
  layer.fill();
  for (let i = 0; i < 700; i++) {
    const x = 700 + random() * 580;
    const y = 60 + random() * (GROUND - 60);
    if (x < 700 + (GROUND - y) * 0.1) continue;
    layer.globalAlpha = 0.07 + random() * 0.12;
    layer.strokeStyle =
      random() < 0.5 ? (night ? '#2a2632' : '#5a3a3a') : night ? '#08070a' : '#1e1214';
    layer.lineWidth = 2 + random() * 8;
    layer.beginPath();
    layer.moveTo(x, y);
    layer.lineTo(x + (random() - 0.5) * 30, y + 20 + random() * 40);
    layer.stroke();
  }
  layer.globalAlpha = 1;
  // cave mouth with firelight inside
  const mx = 980;
  const my = GROUND - 10;
  layer.fillStyle = '#060404';
  layer.beginPath();
  layer.moveTo(mx - 130, my);
  layer.quadraticCurveTo(mx - 140, my - 250, mx, my - 290);
  layer.quadraticCurveTo(mx + 140, my - 250, mx + 130, my);
  layer.closePath();
  layer.fill();
  const glow = layer.createRadialGradient(mx, my - 60, 10, mx, my - 60, 240);
  glow.addColorStop(0, 'rgba(255,150,60,0.45)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  layer.fillStyle = glow;
  layer.fill();
  paintGround(layer, th, random, 3);
  return canvas;
}

/* Palace at dawn, for the opening cards. */
export function makePalaceArt() {
  const canvas = makeBackdrop(THEMES.dawn, 23);
  const layer = canvas.getContext('2d');
  layer.fillStyle = '#3a2f3a';
  // city wall and towers
  layer.fillRect(200, 420, 880, 140);
  for (let x = 200; x < 1080; x += 40) layer.fillRect(x, 408, 22, 14);
  [
    [260, 300],
    [460, 250],
    [820, 270],
    [1020, 310],
  ].forEach(([x, y]) => {
    layer.fillRect(x - 28, y, 56, 420 - y);
    layer.beginPath();
    layer.moveTo(x - 34, y);
    layer.lineTo(x, y - 50);
    layer.lineTo(x + 34, y);
    layer.closePath();
    layer.fill();
  });
  // domes
  [
    [640, 330, 90],
    [560, 370, 50],
    [730, 375, 55],
  ].forEach(([x, y, r]) => {
    layer.fillRect(x - r, y, r * 2, 420 - y);
    layer.beginPath();
    layer.arc(x, y, r, Math.PI, TAU);
    layer.fill();
    layer.fillRect(x - 3, y - r - 30, 6, 30);
  });
  layer.fillStyle = 'rgba(255,220,160,0.5)';
  for (let i = 0; i < 18; i++) layer.fillRect(240 + i * 46, 470 + (i % 3) * 22, 8, 12);
  const mg = layer.createLinearGradient(0, 380, 0, 600);
  mg.addColorStop(0, 'rgba(248,226,196,0)');
  mg.addColorStop(1, 'rgba(248,226,196,0.5)');
  layer.fillStyle = mg;
  layer.fillRect(0, 380, W, 220);
  return canvas;
}

export function makePaper() {
  const canvas = document.createElement('canvas');
  canvas.width = W / 2;
  canvas.height = H / 2;
  const layer = canvas.getContext('2d');
  const id = layer.createImageData(canvas.width, canvas.height);
  const random = rng(7);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = 128 + (random() - 0.5) * 60;
    id.data[i] = v;
    id.data[i + 1] = v * 0.98;
    id.data[i + 2] = v * 0.93;
    id.data[i + 3] = 255;
  }
  layer.putImageData(id, 0, 0);
  for (let i = 0; i < 26; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const r = 40 + random() * 120;
    const bg = layer.createRadialGradient(x, y, 0, x, y, r);
    const dark = random() < 0.5;
    bg.addColorStop(0, dark ? 'rgba(70,50,30,0.25)' : 'rgba(255,245,225,0.25)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    layer.fillStyle = bg;
    layer.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return canvas;
}
export function makeVignette() {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const layer = canvas.getContext('2d');
  const v = layer.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, H * 0.95);
  v.addColorStop(0, 'rgba(10,5,2,0)');
  v.addColorStop(1, 'rgba(10,5,2,0.6)');
  layer.fillStyle = v;
  layer.fillRect(0, 0, W, H);
  return canvas;
}
export function makeGrass(theme) {
  const random = rng(99);
  const back = [];
  const front = [];
  for (let i = 0; i < 160; i++) {
    back.push({
      x: random() * W,
      y: GROUND - 30 + random() * 22,
      h: 10 + random() * 22,
      ph: random() * TAU,
      w: 1 + random() * 2,
      col: theme.grass[Math.floor(random() * theme.grass.length)],
    });
  }
  for (let i = 0; i < 70; i++) {
    front.push({
      x: random() * W,
      y: H - random() * 30 + 10,
      h: 40 + random() * 70,
      ph: random() * TAU,
      w: 2 + random() * 3,
      col: theme.grass[Math.floor(random() * theme.grass.length)],
    });
  }
  return { back, front };
}
export function makeLeaves(n) {
  const a = [];
  for (let i = 0; i < n; i++) {
    a.push({
      x: Math.random() * W,
      y: Math.random() * H * 0.9,
      vy: 12 + Math.random() * 25,
      ph: Math.random() * TAU,
      rot: Math.random() * TAU,
      vr: (Math.random() - 0.5) * 4,
      s: 2 + Math.random() * 3,
    });
  }
  return a;
}
export function updateLeaves(list, wind, dt, t) {
  for (const leaf of list) {
    leaf.x += (wind * 70 + Math.sin(leaf.ph + leaf.y * 0.01) * 20) * dt;
    leaf.y += (leaf.vy + Math.sin(t * 2 + leaf.ph) * 15) * dt;
    leaf.rot += leaf.vr * dt;
    if (leaf.x > W + 20) leaf.x = -20;
    if (leaf.y > H) {
      leaf.y = -10;
      leaf.x = Math.random() * W;
    }
  }
}
export function drawLeaves(list, color) {
  ctx.fillStyle = color;
  for (const leaf of list) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.rot);
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.s * 1.8, leaf.s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
export function drawSideGrass(list, t, wind) {
  ctx.lineCap = 'round';
  for (const b of list) {
    const bend = Math.sin(t * 1.6 + b.ph + b.x * 0.004) * b.h * 0.22 + wind * b.h * 0.25;
    ctx.strokeStyle = b.col;
    ctx.lineWidth = b.w;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.quadraticCurveTo(b.x + bend * 0.3, b.y - b.h * 0.6, b.x + bend, b.y - b.h);
    ctx.stroke();
  }
}
export const PAPER = makePaper();
export const VIGNETTE = makeVignette();
export function finishFrame() {
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = 0.6;
  ctx.drawImage(PAPER, 0, 0, W, H);
  ctx.restore();
  ctx.drawImage(VIGNETTE, 0, 0);
}
export function drawFire(x, y, t, scale = 1) {
  const glow = ctx.createRadialGradient(x, y - 10, 0, x, y - 10, 160 * scale);
  glow.addColorStop(0, 'rgba(255,170,80,0.35)');
  glow.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 170 * scale, y - 180 * scale, 340 * scale, 340 * scale);
  ctx.strokeStyle = '#2a1a10';
  ctx.lineWidth = 6 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 22 * scale, y + 4);
  ctx.lineTo(x + 22 * scale, y - 4);
  ctx.moveTo(x - 22 * scale, y - 4);
  ctx.lineTo(x + 22 * scale, y + 4);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const h = (34 - i * 8) * scale * (0.85 + 0.15 * Math.sin(t * 9 + i * 2));
    const w = (16 - i * 4) * scale;
    ctx.fillStyle = ['#e2552a', '#f39a3a', '#ffe08a'][i];
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.quadraticCurveTo(x - w * 0.8, y - h * 0.6, x + Math.sin(t * 7 + i) * 3 * scale, y - h);
    ctx.quadraticCurveTo(x + w * 0.8, y - h * 0.6, x + w, y);
    ctx.closePath();
    ctx.fill();
  }
}
