/* Kajeti, the fortress of the Kajis: a city wall round the foot of a great crag, a way cut in zigzags up the rock, and
   the castle where Nestan is held on its top. By night (kajetiRock), at dawn (kajetiDawn), and its main gate broken
   open (kajetiGate, where the duels of the assault are fought). */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { smoothstep } from '../measure.js';
import { layeredNoise, smoothNoise } from '../noise.js';
import {
  LIGHT_STEPS,
  bake,
  clothMaterial,
  mixColor,
  paintVertices,
  paintedMesh,
} from '../shapes.js';
import { houseParts, towerParts, wallParts } from './buildings.js';
import { makeFloor, makeGround } from './ground.js';
import { archSlab, ball, box, glowingMesh, lightFaces, makeFlag, post, tube } from './parts.js';
import { openCountry } from './wilds.js';

const CRAG = { x: 0, z: -92, foot: 24, top: 10, height: 23 }; // metres: the radius at its foot and its top

const PAINTS = {
  night: {
    rock: '#4a4460',
    rockLight: '#6a6284',
    rockDark: '#2c283e',
    wall: '#4e4862',
    trim: '#666080',
    way: '#8a7c8c',
  },
  dawn: {
    rock: '#7a6478',
    rockLight: '#a88890',
    rockDark: '#4c3c54',
    wall: '#80687a',
    trim: '#a08690',
    way: '#d0a894',
  },
};

/* ---------- the crag ---------- */
// how far the rock reaches out from its middle, at a share of its height (0 foot, 1 top) and a direction
function cragRadius(up, angle) {
  const { foot, top } = CRAG;
  const taper = foot + (top - foot) * up ** 0.75;
  const lumps =
    layeredNoise(Math.cos(angle) * 3 + 20, Math.sin(angle) * 3 + up * 3 + 20, 5, 3) - 0.5;
  return taper * (1 + lumps * 0.42);
}

function makeCrag(paint) {
  const around = 110;
  const rows = 34;
  const positions = [];
  const colors = [];
  const indices = [];
  const color = new THREE.Color();
  for (let row = 0; row <= rows + 1; row++) {
    const isLid = row > rows;
    const up = Math.min(1, row / rows);
    for (let column = 0; column <= around; column++) {
      const angle = (column / around) * TAU;
      const radius = isLid ? 0 : cragRadius(up, column === around ? 0 : angle);
      positions.push(Math.cos(angle) * radius, up * CRAG.height, Math.sin(angle) * radius);
      const strata = smoothNoise(Math.cos(angle) * 4 + 9, up * 13 + Math.sin(angle) * 3, 8);
      color.set(mixColor(paint.rockDark, paint.rockLight, strata * 0.75 + up * 0.25));
      colors.push(color.r, color.g, color.b);
      if (isLid || column === around) continue;
      const here = row * (around + 1) + column;
      const above = here + around + 1;
      indices.push(here, above, here + 1, here + 1, above, above + 1);
    }
  }
  const smooth = new THREE.BufferGeometry();
  smooth.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  smooth.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  smooth.setIndex(indices);
  const facets = smooth.toNonIndexed(); // each face flat, as cut stone
  facets.computeVertexNormals();
  const material = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: LIGHT_STEPS });
  const crag = new THREE.Mesh(facets, material);
  return crag;
}

// the way up the rock: a ledge in six zigzags on the side that faces the stage, with a torch at each turn
function zigzagWay(paint, torches) {
  const parts = [];
  const spot = (up, side) => {
    const angle = Math.PI / 2 - side * 0.36;
    const radius = cragRadius(up, angle) + 0.5;
    return [Math.cos(angle) * radius, up * CRAG.height, Math.sin(angle) * radius];
  };
  const legs = 6;
  for (let leg = 0; leg < legs; leg++) {
    const side = leg % 2 ? -1 : 1;
    const from = 0.12 + (leg / legs) * 0.86;
    const to = 0.12 + ((leg + 1) / legs) * 0.86;
    const points = [];
    for (let i = 0; i <= 8; i++) {
      points.push(spot(from + ((to - from) * i) / 8, side * (1 - i / 4)));
    }
    parts.push({ shape: tube(points, 0.36, 24, 5), color: paint.way });
    for (const i of [0, 4]) {
      const [x, y, z] = points[i];
      torches.push([x, y + 1.6, z + 0.6]);
    }
  }
  return parts;
}

function castleParts(paint, glow) {
  const parts = [];
  const y = CRAG.height - 0.5;
  for (const [x, z, radius, height] of [
    [-7, 3.6, 2.1, 7],
    [7, 3.6, 2.1, 7],
    [-3.6, -3, 2, 10.5],
    [4, -2, 1.8, 9],
    [0, -1, 2.7, 13.5],
  ]) {
    const tower = { radius, height, color: paint.wall, trim: paint.trim, roof: paint.rockDark };
    parts.push(...towerParts([x, y, z], tower));
    glow.push({
      shape: archSlab(0.8, 1.5, 0.1),
      color: '#ffb858',
      at: [x, y + height * 0.72, z + radius + 0.1],
    });
  }
  parts.push(
    ...wallParts({ from: -7, to: 7, z: 4.6, height: 4, color: paint.wall, trim: paint.trim, y }),
  );
  return parts;
}

/* The whole fortress as it is seen from the plain. Torches and lit windows glow; they are painted, not lights. */
function makeFortress(look) {
  const paint = PAINTS[look];
  const fortress = new THREE.Group();
  const glow = [];
  const torches = [];
  const onRock = [...zigzagWay(paint, torches), ...castleParts(paint, glow)];
  const rock = new THREE.Group();
  rock.add(makeCrag(paint), paintedMesh(bake(onRock)));
  for (const at of torches) glow.push({ shape: ball(0.36, 6), color: '#ffc870', at });
  rock.add(glowingMesh(glow));
  rock.position.set(CRAG.x, -1, CRAG.z);
  fortress.add(rock);
  fortress.add(makeCityWall(paint));
  return fortress;
}

// the wall round the foot of the crag: three gates, towers between them, watchfires over each gate and red pennants
function makeCityWall(paint) {
  const wall = new THREE.Group();
  const z = -56;
  const y = -1;
  const look = { height: 8, color: paint.wall, trim: paint.trim, gateWidth: 4.4, y, z };
  const parts = [];
  const glow = [];
  const edges = [-75, -17, 17, 75];
  [-34, 0, 34].forEach((gateX, i) => {
    parts.push(...wallParts({ ...look, from: edges[i], to: edges[i + 1], gateX }));
    for (const side of [-1, 1]) {
      const x = gateX + side * 4.4;
      parts.push(
        ...towerParts([x, y, z + 0.6], {
          radius: 1.7,
          height: 11,
          color: paint.wall,
          trim: paint.trim,
        }),
      );
      glow.push({ shape: ball(0.42, 7), color: '#ffc060', at: [x - side * 1.4, 4.6, z + 2.4] });
    }
    const flag = makeFlag('#a8282c', 3, 1.5, 0.8);
    flag.position.set(gateX, 12.6, z);
    wall.add(flag);
    parts.push({ shape: post(0.09, 0.12, 6.5, 6), color: '#3a2a28', at: [gateX, 10.2, z] });
  });
  const random = rng(14);
  for (let i = 0; i < 30; i++) {
    const x = -66 + i * 4.6;
    const house = {
      width: 4.4,
      depth: 4,
      height: 8 + random() * 5,
      color: mixColor(paint.wall, paint.rockDark, random() * 0.6),
      trim: paint.rockDark,
    };
    parts.push(
      ...houseParts([x, y, z - 5 - random() * 4], {
        ...house,
        door: false,
        windows: 2,
        isLit: random() < 0.4,
        glow,
      }),
    );
  }
  wall.add(paintedMesh(bake(parts)), glowingMesh(glow));
  return wall;
}

/* ---------- the broken gate ---------- */
const GATE = { z: -6.2, width: 5.6, height: 5.4, wallHeight: 8.5 }; // metres

// half the width of the gate's opening at a height: straight sides, then a pointed arch
function gateHalfWidth(y) {
  const spring = GATE.height * 0.55;
  if (y < spring) return GATE.width / 2;
  const share = Math.min(1, (y - spring) / (GATE.height - spring));
  return (GATE.width / 2) * Math.sqrt(1 - share ** 1.7);
}

// the wall, laid stone by stone around the opening
function gateWallParts() {
  const random = rng(77);
  const parts = [];
  const course = 0.58;
  for (let row = 0; row * course < GATE.wallHeight; row++) {
    const y = (row + 0.5) * course;
    const halfOpening = y < GATE.height ? gateHalfWidth(y) : 0;
    for (const side of [-1, 1]) {
      let x = halfOpening;
      while (x < 24) {
        const width = 0.8 + random() * 0.6;
        const color = mixColor('#6c5c6c', random() < 0.5 ? '#4c4054' : '#8c7a84', random() * 0.7);
        const depth = 1.5 + random() * 0.14;
        parts.push({
          shape: box(width - 0.05, course - 0.05, depth),
          color,
          at: [side * (x + width / 2), y, GATE.z],
        });
        x += width;
      }
    }
  }
  // the wedge stones of the arch, and the merlons
  for (let i = 0; i <= 12; i++) {
    const y = GATE.height * (0.5 + (i / 12) * 0.5);
    const half = gateHalfWidth(y) + 0.16;
    for (const side of [-1, 1]) {
      parts.push({
        shape: box(0.55, 0.42, 1.8),
        color: i % 2 ? '#9a8890' : '#84727e',
        at: [side * half, y, GATE.z],
        turn: [0, 0, side * -i * 0.1],
      });
    }
  }
  for (let x = -23; x <= 23; x += 1.5) {
    parts.push({
      shape: box(0.8, 0.9, 0.9),
      color: '#6c5c6c',
      at: [x, GATE.wallHeight + 0.6, GATE.z + 0.3],
    });
  }
  return parts;
}

// the two leaves of the gate, thrown open toward the stage: planks, iron bands and a broken edge
function gateLeafParts(side) {
  const random = rng(side + 9);
  const parts = [];
  const width = 2.6;
  for (let i = 0; i < 7; i++) {
    const height = 4.3 - random() * (i > 4 ? 1.6 : 0.3);
    parts.push({
      shape: box(width / 7 - 0.02, height, 0.16),
      color: i % 2 ? '#5a3a24' : '#6a462c',
      at: [(side * ((i + 0.5) * width)) / 7, height / 2, 0],
    });
  }
  for (const y of [0.8, 2.2, 3.4]) {
    parts.push({
      shape: box(width - 0.5, 0.18, 0.24),
      color: '#2e2a30',
      at: [(side * (width - 0.5)) / 2, y, 0],
    });
  }
  return parts;
}

function makeGateLeaf(side) {
  const leaf = paintedMesh(bake(gateLeafParts(side)));
  leaf.position.set((side * GATE.width) / 2, 0, GATE.z + 0.8);
  leaf.rotation.y = side * -0.85;
  return leaf;
}

// a long red banner with a gold disc, hanging on the wall
function makeWallBanner(x) {
  const banner = new THREE.Group();
  const cloth = new THREE.Mesh(
    paintVertices(new THREE.PlaneGeometry(1.5, 3.6), '#a02a2c'),
    clothMaterial,
  );
  cloth.position.set(x, 5, GATE.z + 0.9);
  const gold = paintedMesh(
    bake([
      {
        shape: post(0.42, 0.42, 0.05, 18),
        color: '#d9a441',
        at: [x, 5.5, GATE.z + 0.94],
        turn: [Math.PI / 2, 0, 0],
      },
      { shape: box(1.8, 0.1, 0.1), color: '#d9a441', at: [x, 6.82, GATE.z + 0.94] },
      { shape: box(1.5, 0.14, 0.04), color: '#d9a441', at: [x, 3.3, GATE.z + 0.93] },
    ]),
  );
  banner.add(cloth, gold);
  return banner;
}

// the street behind the gate, climbing to the foot of the crag
function streetBehindGate() {
  const random = rng(33);
  const parts = [];
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    const row = Math.floor(i / 2);
    const place = [side * (5.6 + random() * 1.6 - row * 0.2), 0, -13 - row * 7];
    const house = {
      width: 4.6,
      depth: 5,
      height: 4.5 + random() * 4,
      color: mixColor('#8a6a78', '#b8808a', random()),
      trim: '#5c4458',
    };
    parts.push(...houseParts(place, { ...house, windows: 2, door: false }));
  }
  return parts;
}

export const KAJETI_SETS = {
  // night on the plain before the fortress, its watchfires burning
  kajetiRock(set) {
    openCountry(set, { land: 'night', sky: 'night', seed: 47, trees: 0, hills: 0.6 });
    set.add(makeFortress('night'));
    lightFaces(set, '#b4c0f0', 1.5);
  },
  kajetiDawn(set) {
    openCountry(set, {
      land: 'green',
      sky: 'dusk',
      seed: 49,
      trees: 0,
      cypress: 0,
      hills: 0.6,
      sunTurn: -0.95,
      faceLight: ['#ffc8a4', 1.8],
    });
    set.add(makeFortress('dawn'));
  },
  kajetiGate(set) {
    set.giveRoom({ back: -2.8, camera: { back: -5 } }); // the open leaves of the gate and its wall
    set.outdoors('dusk', { sunTurn: -1.5 });
    const slope = (x, z) => -0.05 + smoothstep(-20, -60, z) * 3;
    set.add(makeGround({ heightAt: slope, colorAt: () => '#7c6870' }));
    const stones = { colors: ['#877680', '#7c6c78', '#93828a', '#74646f'], joint: '#4a3e4a' };
    set.add(makeFloor('flagstones', stones, { from: [-30, -30], to: [30, 26], size: 8 }));
    set.add(paintedMesh(bake(gateWallParts())));
    set.add(paintedMesh(bake(streetBehindGate())));
    const far = makeFortress('dawn');
    far.children[1].visible = false; // its city wall is the one we stand at
    set.add(far, 2, 0, 14);
    for (const side of [-1, 1]) {
      set.scene.add(makeGateLeaf(side));
      set.add(makeWallBanner(side * 5.8));
    }
    lightFaces(set, '#ffd0b0', 2);
  },
};
