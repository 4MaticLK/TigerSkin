/* The mosque where Avtandil prays before he leaves. It is night: slim columns and striped horseshoe arches, open on a
   moonlit court at the sides, and in the middle, behind him, the mihrab, a deep niche of green tiles with lamps burning
   before it. The middle aisle is wide, so the mihrab is seen whole. */
import * as THREE from 'three';
import { TAU } from '../../engine/core.js';
import { archFrame, archOutline, archReveal, arcade, archedWall, wallParts } from './arches.js';
import { dust, lightShaft } from './lights.js';
import {
  brushStrokes,
  paintCoffers,
  paintSlabs,
  paintStarTiles,
  paintedTexture,
  surfacePlane,
} from './patterns.js';
import { patternedWall, roomMesh } from './roomPaint.js';
import { bandParts, columnParts, corniceParts, daisParts, roomShell } from './roomParts.js';
import { faceLight, hangLamps, sideWallParts } from './staging.js';
import { openView } from './views.js';

const BACK = -7.5;
const SIDE = 13;
const HEIGHT = 7.2;
const COLORS = {
  wall: '#c8c0d0',
  frame: '#d9a441',
  reveal: '#7a86b8',
  niche: '#2c3c6c',
  green: '#1f7a62',
  deepGreen: '#14503f',
  stone: '#ece4d4',
  red: '#a84a3a',
  wood: '#5a3826',
};

// the arches that run across the mosque before the back wall, from left to right: a wide one in the middle
const AISLES = [-9.6, -6.9, -4.2, 0, 4.2, 6.9, 9.6].map(x => ({
  x,
  width: x === 0 ? 4.6 : 2.2,
  spring: x === 0 ? 2.5 : 2.8,
  kind: 'horseshoe',
}));

function nightMosque(set) {
  set.indoors({
    air: '#0c1024',
    skylight: '#8c98d4',
    groundlight: '#4a3440',
    strength: 0.95,
    key: { color: '#a8bcf4', strength: 1.2, from: [-9, 9, -12] },
  });
  faceLight(set, { color: '#ffd09a', strength: 1.15, from: [5, 4, 9] });
  const mihrab = { x: 0, width: 2.3, spring: 2.7, kind: 'keel' };
  const toCourt = [-9.4, -6.6, -3.8, 3.8, 6.6, 9.4];
  const openings = toCourt.map(x => ({ x, width: 1.9, spring: 2.7, kind: 'pointed' }));
  const parts = wallParts({
    wall: { left: -SIDE, right: SIDE, height: HEIGHT, thickness: 0.5 },
    openings: [mihrab, ...openings],
    colors: COLORS,
    at: [0, 0, BACK],
  });
  const along = { left: -SIDE, right: SIDE, z: BACK };
  const cornice = [COLORS.frame, COLORS.green, COLORS.stone];
  parts.push(
    ...bandParts({ ...along, y: 5.2, height: 0.5, reach: 0.05, color: COLORS.niche }),
    ...corniceParts({ ...along, y: 6.4, colors: cornice }),
    ...sideWalls(),
    ...mihrabFrame(mihrab),
    ...stripedAisles(-4.4),
    ...minbarParts(3.4, BACK + 0.9),
    ...daisParts({
      x: 0,
      z: BACK + 0.7,
      width: 3.2,
      depth: 1.2,
      steps: 1,
      rise: 0.1,
      color: COLORS.stone,
    }),
  );
  set.add(roomMesh(parts, { darkFrom: 3, darkTo: 7, dark: 0.45 }));
  set.add(mihrabNiche(mihrab), 0, 0, BACK);
  ornamentBand(set);
  prayerRugs(set);

  const slabs = paintSlabs({ colorA: '#b8b0c4', colorB: '#8c88a8', joint: '#4a4668' });
  const coffers = paintCoffers({ frame: '#2c2440', panel: '#3a3a6a', gilt: '#c8963c' });
  roomShell(set, {
    size: { left: -SIDE, right: SIDE, back: BACK, front: 9 },
    floor: paintedTexture(256, 256, slabs, { repeat: [8, 6] }),
    ceiling: paintedTexture(256, 256, coffers, { repeat: [7, 5] }),
    ceilingHeight: HEIGHT,
  });
  openView(set, 'night', { from: BACK - 0.6, isPaved: true, trees: 10 });
  lightMosque(set);
}

function sideWalls() {
  const niche = { width: 1.8, spring: 2.5, sill: 0.6, kind: 'pointed' };
  const niches = arcade({ count: 4, pitch: 3.4, ...niche });
  const wall = { wallX: SIDE, from: BACK, to: 9, height: HEIGHT, niches, colors: COLORS };
  return [...sideWallParts({ side: -1, ...wall }), ...sideWallParts({ side: 1, ...wall })];
}

function lightMosque(set) {
  const places = [
    [-4.2, -3],
    [-1.5, -5],
    [1.5, -5],
    [4.2, -3],
    [0, -2.4],
  ];
  hangLamps(set, places, { ceiling: HEIGHT, drop: 4, glass: '#ffc060', size: 0.9 });
  set.lamp(0, 3.2, -5.6, { strength: 12, reach: 8 });
  set.lamp(-4.2, 3.2, -2.4, { strength: 8, reach: 8 });
  set.lamp(4.2, 3.2, -2.4, { strength: 8, reach: 8 });
  for (const x of [-6.6, -3.8]) {
    const shaft = { width: 1.6, color: '#b0c4ff', strength: 0.18 };
    set.add(lightShaft([x, 3.6, BACK], [x + 2.6, 0, BACK + 5.5], shaft));
  }
  set.add(dust([-3, 2, -4], [6, 3.5, 4], { count: 80, color: '#c8d4ff' }));
}

/* ---------- the mihrab ---------- */
// gold bands and a tall tiled border around the niche
function mihrabFrame(mihrab) {
  const { green, frame, stone } = COLORS;
  const wall = [0, 0, BACK];
  const parts = [
    { shape: archFrame({ ...mihrab, width: 2.5 }, 0.3, 0.14), color: green, at: wall },
    { shape: archFrame({ ...mihrab, width: 3.1 }, 0.08, 0.18), color: frame, at: wall },
    { shape: new THREE.BoxGeometry(4.2, 0.3, 0.2), color: green, at: [0, 4.75, BACK + 0.1] },
  ];
  const border = new THREE.BoxGeometry(0.3, 4.6, 0.2);
  const edge = new THREE.BoxGeometry(0.06, 4.9, 0.24);
  for (const side of [-1, 1]) {
    parts.push(
      { shape: border, color: green, at: [side * 1.95, 2.3, BACK + 0.1] },
      { shape: edge, color: frame, at: [side * 2.13, 2.45, BACK + 0.1] },
      ...columnParts({
        x: side * 1.28,
        z: BACK + 0.2,
        height: 2.7,
        radius: 0.08,
        manner: 'arab',
        color: stone,
        trim: frame,
      }),
    );
  }
  return parts;
}

// the hollow of the mihrab: half a drum of star tiles, narrowing upward to the point of the arch
function mihrabNiche(mihrab) {
  const outline = archOutline(mihrab);
  const toPoint = outline.slice(0, Math.ceil(outline.length / 2)); // from the left foot up to the top
  const across = 14;
  const positions = [];
  const places = []; // where each corner lies on the picture of the tiles, in metres
  const addCorner = ({ x, y }, i) => {
    const angle = (i / across) * Math.PI;
    positions.push(Math.cos(angle) * x, y, Math.sin(angle) * x * 0.8 - 0.02);
    places.push(i * 0.26, y);
  };
  for (let row = 0; row < toPoint.length - 1; row++) {
    for (let i = 0; i < across; i++) {
      const low = toPoint[row];
      const high = toPoint[row + 1];
      addCorner(low, i);
      addCorner(low, i + 1);
      addCorner(high, i);
      addCorner(low, i + 1);
      addCorner(high, i + 1);
      addCorner(high, i);
    }
  }
  const hollow = new THREE.BufferGeometry();
  hollow.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  hollow.setAttribute('uv', new THREE.Float32BufferAttribute(places, 2));
  hollow.computeVertexNormals();
  const tiles = paintStarTiles({
    ground: COLORS.deepGreen,
    star: '#2a9a78',
    line: '#d9a441',
    dot: '#f0e0b0',
  });
  const picture = paintedTexture(256, 256, tiles);
  return patternedWall(hollow, picture, 0.9, { side: THREE.DoubleSide, dark: 0.8 });
}

/* ---------- the striped arches ---------- */
/* The arches that run across at z on slim columns, their wedge stones cream and red in turn. The wall they carry begins
   at the height where the arches do. */
function stripedAisles(z) {
  const bottom = 2.4;
  const wall = archedWall({
    left: -SIDE,
    right: SIDE,
    height: HEIGHT,
    thickness: 0.4,
    openings: AISLES,
    bottom,
  });
  const parts = [{ shape: wall, color: COLORS.wall, at: [0, 0, z] }];
  const feet = [];
  for (const aisle of AISLES) {
    parts.push(...wedgeStones(aisle, z));
    const reveal = archReveal({ ...aisle, sill: bottom }, 0.4);
    parts.push({ shape: reveal, color: COLORS.reveal, at: [0, 0, z] });
    feet.push(aisle.x - aisle.width / 2 - 0.25, aisle.x + aisle.width / 2 + 0.25);
  }
  // where two arches share a column, their feet meet, and one column is enough
  const columns = feet.filter((foot, i) => i === 0 || foot - feet[i - 1] > 0.45);
  const look = { radius: 0.13, manner: 'arab', color: COLORS.stone, trim: COLORS.frame };
  for (const x of columns) parts.push(...columnParts({ x, z: z - 0.2, height: 2.5, ...look }));
  return parts;
}

// the ring of stones around an arch, standing a little out of the wall
function wedgeStones(aisle, z) {
  const outline = archOutline(aisle).slice(1, -1);
  const stones = 17;
  const reach = 0.36; // metres from the inside of the ring to its outside
  const pointAt = share => outline[Math.round(share * (outline.length - 1))];
  const parts = [];
  for (let i = 0; i < stones; i++) {
    const here = pointAt(i / stones);
    const next = pointAt((i + 1) / stones);
    const slope = Math.atan2(next.y - here.y, next.x - here.x);
    const x = (here.x + next.x) / 2 - Math.sin(slope) * reach * 0.5;
    const y = (here.y + next.y) / 2 + Math.cos(slope) * reach * 0.5;
    parts.push({
      shape: new THREE.BoxGeometry(here.distanceTo(next) * 1.12, reach, 0.1),
      color: i % 2 ? COLORS.red : COLORS.stone,
      at: [x, y, z + 0.02],
      turn: [0, 0, slope],
    });
  }
  return parts;
}

/* ---------- the pulpit ----------
   Steep steps up to a little seat under a pointed roof, climbing along the wall from x to the right. */
function minbarParts(x, z) {
  const { wood, frame, green } = COLORS;
  const parts = [];
  const steps = 7;
  for (let step = 0; step < steps; step++) {
    const height = 0.26 * (step + 1);
    const stepX = x + step * 0.3;
    const block = new THREE.BoxGeometry(0.31, height, 0.8);
    parts.push({ shape: block, color: wood, at: [stepX, height / 2, z] });
    const edge = new THREE.BoxGeometry(0.33, 0.03, 0.84);
    parts.push({ shape: edge, color: frame, at: [stepX, height, z] });
  }
  const seatX = x + steps * 0.3 + 0.2;
  parts.push(
    { shape: new THREE.BoxGeometry(0.9, 1.9, 0.85), color: wood, at: [seatX, 0.95, z] },
    { shape: new THREE.ConeGeometry(0.72, 0.95, 8), color: green, at: [seatX, 3.6, z] },
    { shape: new THREE.SphereGeometry(0.08, 8, 6), color: frame, at: [seatX, 4.15, z] },
  );
  const post = new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6);
  for (const dx of [-0.4, 0.4]) {
    for (const dz of [-0.38, 0.38]) {
      parts.push({ shape: post, color: frame, at: [seatX + dx, 2.5, z + dz] });
    }
  }
  return parts;
}

/* ---------- painted strips ---------- */
// a long band of blue above the arches with a running ornament in gold
function ornamentBand(set) {
  const paint = (ctx, width, height) => {
    ctx.fillStyle = COLORS.niche;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#e0b860';
    ctx.lineWidth = 5;
    const step = width / 4;
    for (let i = 0; i < 4; i++) {
      const x = (i + 0.5) * step;
      ctx.beginPath();
      ctx.arc(x, height * 0.5, height * 0.24, 0.4, TAU - 0.9);
      ctx.moveTo(x - step / 2, height * 0.82);
      ctx.quadraticCurveTo(x, height * 0.98, x + step / 2, height * 0.82);
      ctx.stroke();
    }
    brushStrokes(ctx, width, height, COLORS.niche, { count: 40, length: 16 });
  };
  const band = surfacePlane(SIDE * 2, 0.46, paintedTexture(256, 64, paint, { repeat: [14, 1] }));
  band.position.set(0, 5.2, BACK + 0.07);
  set.scene.add(band);
}

// rows of prayer rugs, each with its own niche, all pointing to the mihrab
function prayerRugs(set) {
  const grounds = ['#8e2a34', '#1f5a4c', '#6a2c50', '#9a4a2a'];
  const rugs = grounds.map(ground => paintedTexture(96, 160, rugPainter(ground)));
  const rows = [0.1, -2.2, -4.6]; // the z of each row
  rows.forEach((z, row) => {
    for (let i = -5; i <= 5; i++) {
      const rug = surfacePlane(1.25, 2.1, rugs[(i + 8 + row) % rugs.length]);
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(i * 1.45, 0.015, z);
      set.scene.add(rug);
    }
  });
}

function rugPainter(ground) {
  return (ctx, width, height) => {
    const frames = [
      ['#e8d4a0', 0],
      [ground, 5],
      ['#e0a848', 13],
      ['#2a2a4e', 16],
    ];
    for (const [color, inset] of frames) {
      ctx.fillStyle = color;
      ctx.fillRect(inset, inset, width - inset * 2, height - inset * 2);
    }
    ctx.fillStyle = ground;
    ctx.strokeStyle = '#e0a848';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, height - 20);
    ctx.lineTo(22, height * 0.42);
    ctx.quadraticCurveTo(26, height * 0.26, width / 2, height * 0.14);
    ctx.quadraticCurveTo(width - 26, height * 0.26, width - 22, height * 0.42);
    ctx.lineTo(width - 22, height - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // a lamp hanging in the niche
    ctx.beginPath();
    ctx.moveTo(width / 2, height * 0.14);
    ctx.lineTo(width / 2, height * 0.34);
    ctx.stroke();
    ctx.fillStyle = '#ffd070';
    ctx.beginPath();
    ctx.ellipse(width / 2, height * 0.4, 8, 11, 0, 0, TAU);
    ctx.fill();
    brushStrokes(ctx, width, height, ground, { count: 60, length: 10 });
  };
}

export const MOSQUE_SETS = { mosque: nightMosque };
