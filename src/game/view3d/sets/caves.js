/* The caves: the rock where Tariel and Asmat live (caveDusk, caveNight: the most used place of the story), and the
   caves above the plain where the kings hunt (cavePlain).

   The rock is one sheet of stone facing the camera, bent back at its top and its left flank. Where the mouth of the
   cave is, the sheet is pushed deep into the rock, so the mouth has real depth: its walls catch the light of a fire
   burning inside. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { smoothstep } from '../measure.js';
import { layeredNoise, smoothNoise } from '../noise.js';
import { rockShape } from '../props/camp.js';
import { LIGHT_STEPS, bake, paintedMesh } from '../shapes.js';
import { makeCampfire } from './camp.js';
import { lightFaces } from './parts.js';
import { REED_COLORS, TREE_COLORS, makeGrove, makeReedBed } from './plants.js';
import { openLand } from './openLand.js';

const COLUMNS = 150;
const ROWS = 80;

/* How far inside the mouth a point (x, y) of the face is: 1 well inside, 0 outside. The mouth is a rounded arch
   standing on the ground, `width` wide and `height` tall, its middle at x = 0. */
function insideMouth(x, y, width, height) {
  const across = (x / (width / 2)) ** 2;
  if (across >= 1.4) return 0;
  const top = height * Math.sqrt(Math.max(0, 1 - across)) ** 0.7;
  const fromSide = smoothstep(1.06, 0.9, across);
  const fromTop = smoothstep(top + 0.12, top - 0.2, y);
  return fromSide * fromTop;
}

// the colours of ROCKS, ready to be mixed many times over
function makeRockPaints(colors) {
  const paints = {};
  for (const name in colors) paints[name] = new THREE.Color(colors[name]);
  return paints;
}

/* Where the columns of the sheet stand, from 0 (its left end) to 1. Half of them are crowded round the mouth, whose edge
   has to be sharp. */
function columnShares(from, to, mouth) {
  const shares = [];
  const crowded = mouth ? mouth.width * 0.62 : 0; // metres to each side of the mouth's middle
  const even = mouth ? COLUMNS / 2 : COLUMNS;
  for (let i = 0; i <= even; i++) shares.push(i / even);
  for (let i = 0; mouth && i < COLUMNS / 2; i++) {
    const x = mouth.x + (i / (COLUMNS / 2 - 1) - 0.5) * 2 * crowded;
    shares.push((x - from) / (to - from));
  }
  return shares.sort((left, right) => left - right);
}

/* A cliff of rock.
   from, to    the x it runs between, in metres; face: the z of its face at the stage
   height      how tall, in metres; mouth: { x, width, height, depth } or null
   colors      { rock, rockLight, rockDark, glow, inside }: glow at the mouth, inside at its far end */
function makeCliff({ from, to, face, height, mouth, colors, seed = 3 }) {
  const positions = [];
  const paint = [];
  const indices = [];
  const color = new THREE.Color();
  const width = to - from;
  const columns = columnShares(from, to, mouth);
  const paints = makeRockPaints(colors);
  for (let row = 0; row <= ROWS; row++) {
    const up = row / ROWS;
    for (let column = 0; column <= COLUMNS; column++) {
      const across = columns[column];
      let x = from + across * width;
      const ragged = layeredNoise(x / 6, 3, seed, 3);
      const top = height * (0.75 + ragged * 0.45) * smoothstep(0, 0.22, across) ** 0.6;
      let y = up * top;
      // the face leans back as it rises, bulges in places, and its left end curls away behind
      const bulge = (layeredNoise(x / 4, y / 4, seed + 1, 3) - 0.5) * 2.2;
      const curlAway = (1 - smoothstep(0, 0.25, across)) * 14;
      const wrapForward = smoothstep(0.55, 1, across) * 9;
      let z = face + bulge - up ** 1.8 * height * 0.45 - curlAway + wrapForward;
      let hollow = 0;
      if (mouth) {
        hollow = insideMouth(x - mouth.x, y, mouth.width, mouth.height);
        z -= hollow * mouth.depth;
        // the back of the cave narrows and drops, so its far wall is seen as a shadowed curve
        x += (mouth.x - x) * hollow * 0.25;
        y *= 1 - hollow * 0.12;
      }
      positions.push(x, y, z);
      // layers of stone, and dark cracks running down the face
      const strata = smoothNoise(x / 9, y * 1.3, seed + 4);
      const crack = smoothstep(0.08, 0, Math.abs(smoothNoise(x * 0.9, y * 0.12, seed + 6) - 0.5));
      color.lerpColors(paints.rockDark, paints.rockLight, strata * 0.8 + up * 0.2);
      color.lerp(paints.rock, 0.35);
      color.lerp(paints.rockDark, crack * 0.6);
      if (hollow > 0) {
        // the mouth's walls glow with the fire inside, and the far end is lost in the dark
        color.lerp(paints.glow, smoothstep(0.1, 0.5, hollow));
        color.lerp(paints.inside, smoothstep(0.55, 1, hollow));
      }
      paint.push(color.r, color.g, color.b);
      if (row === ROWS || column === COLUMNS) continue;
      const here = row * (COLUMNS + 1) + column;
      const above = here + COLUMNS + 1;
      indices.push(here, here + 1, above, here + 1, above + 1, above);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap: LIGHT_STEPS,
    side: THREE.DoubleSide,
  });
  // a sheet this large shades itself in stripes when it takes part in the shadows, so it stays out of them
  const cliff = new THREE.Mesh(geometry, material);
  return cliff;
}

// boulders fallen at the foot of the rock: [x, z, size] in metres
function makeBoulders(places, colors, seed = 1) {
  const random = rng(seed);
  const stones = places.map(([x, z, size], i) => ({
    shape: rockShape(seed * 31 + i),
    color: random() < 0.5 ? colors.rock : colors.rockDark,
    at: [x, size * 0.35, z],
    size,
    turn: [0, random() * 6, 0],
  }));
  return paintedMesh(bake(stones));
}

const ROCKS = {
  dusk: {
    rock: '#6a4a3e',
    rockLight: '#9a6a52',
    rockDark: '#3e2a28',
    glow: '#b05a28',
    inside: '#3a180a',
  },
  night: {
    rock: '#4a4048',
    rockLight: '#6a5e66',
    rockDark: '#2a2430',
    glow: '#b86428',
    inside: '#4a200c',
  },
  day: {
    rock: '#8a7a6a',
    rockLight: '#b8a68a',
    rockDark: '#5a4c44',
    glow: '#4a3a2e',
    inside: '#1a120c',
  },
};

const LANDS = {
  dusk: {
    grass: ['#5a5a3a', '#6a6440', '#4a4a34'],
    light: '#b08a5a',
    dark: '#2e2a24',
    path: '#a88a68',
    pathDark: '#6a5040',
    bank: '#5a4a3a',
    tree: ['#3a4434', '#4a5038', '#56583c'],
    trunk: '#3a2820',
    flowers: ['#c84a4a', '#e8b878'],
  },
  night: {
    grass: ['#34443e', '#3e5046', '#2e3c36'],
    light: '#64767a',
    dark: '#1a2224',
    path: '#6e6a66',
    pathDark: '#44404a',
    bank: '#3a3a40',
    tree: ['#22342c', '#2a4036', '#344a40'],
    trunk: '#2a2420',
  },
  plain: {
    grass: ['#8a9050', '#9aa05a', '#78803e'],
    light: '#cac884',
    dark: '#4e5a30',
    path: '#c8b088',
    pathDark: '#8a7450',
    bank: '#6a6440',
    tree: ['#5a6a3a', '#6a7a40', '#7a8a48'],
    trunk: '#5a4430',
  },
};

// the path that leads from the left into the cave's mouth, in map pixels
const CAVE_PATH = [
  [-1200, 60],
  [-400, 20],
  [0, 0],
  [380, -40],
  [460, -70],
];

/* The rock with the cave, the land before it and the fire inside. look: 'dusk' or 'night' */
function caveOfTariel(set, look) {
  const isNight = look === 'night';
  set.outdoors(isNight ? 'night' : 'dusk', { sunTurn: isNight ? 2.3 : -2.2 });
  const random = rng(4);
  const trees = [];
  for (let i = 0; i < 16; i++) {
    trees.push({ x: -300 - random() * 900, y: -250 - random() * 700, r: 24 + random() * 20 });
  }
  const land = openLand(
    set,
    { seed: isNight ? 17 : 13, pal: LANDS[look], paths: [CAVE_PATH], trees },
    { hills: 5 },
  );
  const heightAt = (x, z) => land.heightAt(x * 10, z * 10);
  const colors = ROCKS[look];
  const mouth = { x: 4.6, width: 5, height: 4.6, depth: 6 };
  set.add(makeCliff({ from: -2.5, to: 46, face: -6.8, height: 17, mouth, colors }));
  set.add(
    makeBoulders(
      [
        [0.9, -6, 0.9],
        [0.1, -5.1, 0.5],
        [8.8, -5.6, 1.1],
        [9.6, -4.8, 0.6],
        [12, -3, 1.4],
        [-14, -12, 1.2],
      ],
      colors,
    ),
  );
  // the fire in the mouth, which lights its walls and the ground in front of it
  set.add(makeCampfire(), mouth.x - 0.4, 0, -6.4);
  set.add(
    makeGrove(
      set.time,
      'cypress',
      isNight ? TREE_COLORS.cypressDusk : TREE_COLORS.cypress,
      [
        [-9, -16, 1.1],
        [-11, -19, 1.3],
        [-24, -30, 1.2],
        [-30, -26, 1],
      ],
      heightAt,
    ),
  );
  // the sky's light comes from behind; the faces need their own
  lightFaces(set, isNight ? '#a0b0e0' : '#ffb888', isNight ? 1.2 : 1.6);
}

export const CAVE_SETS = {
  caveDusk(set) {
    caveOfTariel(set, 'dusk');
  },
  caveNight(set) {
    caveOfTariel(set, 'night');
  },
  // the caves above the hunting plain: a round crag on the right, reeds and the plain to the left
  cavePlain(set) {
    set.outdoors('day');
    const land = openLand(
      set,
      { seed: 19, pal: LANDS.plain, paths: [CAVE_PATH], trees: [] },
      { hills: 4 },
    );
    const heightAt = (x, z) => land.heightAt(x * 10, z * 10);
    const colors = ROCKS.day;
    set.add(
      makeCliff({
        from: 1,
        to: 46,
        face: -9,
        height: 13,
        mouth: { x: 8, width: 2.4, height: 2.6, depth: 4 },
        colors,
        seed: 8,
      }),
    );
    set.add(
      makeBoulders(
        [
          [3, -8, 0.8],
          [11.5, -7.4, 1.2],
          [-12, -10, 1],
        ],
        colors,
        2,
      ),
    );
    const keepClear = (x, z) => z > -8 || x > -2;
    set.add(
      makeReedBed(
        set.time,
        REED_COLORS.summer,
        { left: -60, right: 0, back: -40, front: -6 },
        { count: 500, heightAt, keepClear },
      ),
    );
  },
};
