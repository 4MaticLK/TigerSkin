/* Palaces and city walls seen from outside: the palace of Arabia at dawn, the city gate at night, and the domed city of
   India, where the last duel is fought. */
import { rng } from '../../engine/core.js';
import { bake, mixColor, paintedMesh } from '../shapes.js';
import { domeParts, houseParts, minaretParts, towerParts, wallParts } from './buildings.js';
import { makeCrowd } from './crowds.js';
import { archSlab, ball, box, glowingMesh, lightFaces, post } from './parts.js';
import { TREE_COLORS, makeGrove } from './plants.js';
import { openCountry } from './wilds.js';

/* ---------- the palace of Arabia ---------- */
// roads in map pixels (10 to the metre): one across the stage, one from the stage to the palace's gate
const PALACE_ROADS = [
  [
    [-1300, 60],
    [-300, 10],
    [300, 8],
    [1300, -60],
  ],
  [
    [-20, 0],
    [10, -180],
    [0, -520],
  ],
];

function palaceParts(glow) {
  const z = -56;
  const stone = '#c8a088';
  const trim = '#e0bc98';
  const roof = '#7a3f52';
  const parts = wallParts({
    from: -30,
    to: 30,
    z,
    height: 8,
    color: stone,
    trim,
    gateX: 0,
    gateWidth: 4.6,
    y: -1,
  });
  for (const [x, radius, height] of [
    [-30, 2.6, 15],
    [-13, 2.2, 19],
    [13, 2.2, 19],
    [30, 2.6, 15],
  ]) {
    parts.push(...towerParts([x, -1, z], { radius, height, color: stone, trim, roof }));
  }
  for (const x of [-4.4, 4.4]) {
    parts.push(
      ...towerParts([x, -1, z + 0.6], { radius: 1.5, height: 11, color: trim, trim: stone, roof }),
    );
  }
  // the great hall behind the walls, under its dome
  const hall = { width: 20, height: 12, depth: 12, color: mixColor(stone, '#f0d0b0', 0.35), trim };
  parts.push(
    ...houseParts([0, -1, z - 12], { ...hall, windows: 7, door: false, isLit: true, glow }),
  );
  parts.push(
    ...domeParts([0, 11, z - 12], 6.4, '#a85c5c', { kind: 'round', drum: 0.35, drumColor: trim }),
  );
  for (const x of [-8, 8]) {
    parts.push(...domeParts([x, 11, z - 11], 2.2, '#a85c5c', { drum: 0.5, drumColor: trim }));
  }
  for (let x = -26; x <= 26; x += 6.5) {
    if (Math.abs(x) < 7) continue;
    glow.push({ shape: archSlab(0.7, 1.3, 0.1), color: '#ffcf80', at: [x, 3, z + 0.66] });
  }
  return parts;
}

/* ---------- the city gate at night ---------- */
const GATE = { x: -0.6, z: -8.5, width: 3.4 }; // metres

function gateParts(glow) {
  const stone = '#5e5a72';
  const trim = '#7a7490';
  const wall = { z: GATE.z, height: 6.2, color: stone, trim, gateX: GATE.x, gateWidth: GATE.width };
  const parts = wallParts({ from: -42, to: 42, ...wall });
  // courses of stone standing a little out of the wall
  const random = rng(21);
  for (let i = 0; i < 260; i++) {
    const x = (random() - 0.5) * 60;
    if (Math.abs(x - GATE.x) < 3.2) continue;
    const y = 0.3 + Math.floor(random() * 11) * 0.5;
    const color = mixColor(stone, random() < 0.5 ? '#38344c' : '#8a849c', random() * 0.55);
    parts.push({ shape: box(0.6 + random() * 0.6, 0.42, 0.12), color, at: [x, y, GATE.z + 0.62] });
  }
  for (const side of [-1, 1]) {
    const x = GATE.x + side * 3.3;
    parts.push(
      ...towerParts([x, 0, GATE.z + 0.3], {
        radius: 1.5,
        height: 9,
        color: stone,
        trim,
        roof: '#34304a',
        isSquare: true,
      }),
    );
    parts.push({
      shape: post(0.04, 0.04, 0.9, 5),
      color: '#2a2028',
      at: [x - side * 1.1, 3, GATE.z + 2.1],
      turn: [1.2, 0, 0],
    });
    parts.push({
      shape: box(0.4, 0.08, 0.4),
      color: '#2a2028',
      at: [x - side * 1.1, 2.98, GATE.z + 2.5],
    });
    glow.push({ shape: ball(0.17, 8), color: '#ffd080', at: [x - side * 1.1, 2.75, GATE.z + 2.5] });
    glow.push({ shape: archSlab(0.46, 0.9, 0.1), color: '#ffb858', at: [x, 6.2, GATE.z + 1.86] });
  }
  // roofs and domes of the sleeping city
  for (let i = 0; i < 16; i++) {
    const x = -44 + i * 5.8;
    const height = 7 + random() * 3.5;
    const place = [x, 0, GATE.z - 12 - random() * 8];
    const house = {
      width: 5,
      height,
      depth: 5,
      color: '#4a4866',
      trim: '#5c5878',
      windows: 2,
      door: false,
    };
    parts.push(...houseParts(place, { ...house, isLit: random() < 0.45, glow }));
    if (i % 4 === 2) parts.push(...domeParts([x, height, place[2]], 2.2, '#565478'));
  }
  return parts;
}

/* ---------- the city of India ---------- */
function indiaCityParts() {
  const z = -44;
  const stone = '#dcc69e';
  const trim = '#c89a58';
  const dome = '#e6d6b4';
  const parts = wallParts({
    from: -38,
    to: 38,
    z,
    height: 7,
    color: stone,
    trim,
    gateX: 0,
    gateWidth: 4.4,
    y: -1,
  });
  for (let x = -35; x <= 35; x += 5) {
    if (Math.abs(x) < 4) continue;
    parts.push({
      shape: archSlab(2.2, 3.6, 0.2),
      color: mixColor(stone, '#a8784a', 0.45),
      at: [x, 0.2, z + 0.62],
    });
    parts.push({ shape: archSlab(0.6, 1.1, 0.2), color: '#4a2e22', at: [x, 1.2, z + 0.74] });
  }
  for (const [x, back, radius, height] of [
    [0, 10, 6.6, 12],
    [-13.5, 8, 3.2, 9],
    [13.5, 8, 3.2, 9],
    [-25, 9, 4.6, 9],
    [25, 9, 4.6, 9],
  ]) {
    const base = {
      width: radius * 2.5,
      height,
      depth: radius * 2,
      color: mixColor(stone, '#fff0d0', 0.25),
      trim,
    };
    parts.push(...houseParts([x, -1, z - back], { ...base, windows: 4, door: false }));
    parts.push(
      ...domeParts([x, height - 1, z - back], radius, dome, { drum: 0.4, drumColor: stone }),
    );
  }
  for (const x of [-33, 33, -7.5, 7.5]) {
    const isTall = Math.abs(x) > 20;
    parts.push(
      ...minaretParts([x, -1, z - 2], { height: isTall ? 19 : 13, color: stone, trim, top: dome }),
    );
  }
  return parts;
}

export const CITY_SETS = {
  palace(set) {
    const heightAt = openCountry(set, {
      land: 'green',
      sky: 'dawn',
      seed: 91,
      trees: 0,
      hills: 1,
      sunTurn: -0.9,
      faceLight: ['#ffd8b0', 1.7],
      paths: PALACE_ROADS,
    });
    const glow = [];
    set.add(paintedMesh(bake(palaceParts(glow))));
    set.add(glowingMesh(glow));
    const trees = [
      [-10, -24, 1],
      [10.5, -25, 1.05],
      [-11, -33, 1.1],
      [11.5, -35, 1.1],
      [-22, -30, 1.2],
      [24, -28, 1.2],
      [-38, -40, 1.4],
      [40, -42, 1.4],
    ];
    set.add(makeGrove(set.time, 'cypress', TREE_COLORS.cypress, trees, heightAt));
  },
  gateNight(set) {
    openCountry(set, {
      land: 'night',
      sky: 'night',
      seed: 43,
      trees: 0,
      hills: 0.5,
      paths: PALACE_ROADS,
    });
    const glow = [];
    set.add(paintedMesh(bake(gateParts(glow))));
    set.add(glowingMesh(glow));
    set.lamp(GATE.x - 2.2, 2.8, GATE.z + 3, { strength: 26, reach: 12 });
    set.lamp(GATE.x + 2.2, 2.8, GATE.z + 3, { strength: 26, reach: 12 });
    lightFaces(set, '#ffcf9c', 1.2, [-2, 3, 8]);
  },
  indiaCity(set) {
    const heightAt = openCountry(set, {
      land: 'indiaRoad',
      sky: 'india',
      seed: 57,
      trees: 0,
      hills: 1,
      paths: PALACE_ROADS,
    });
    set.add(paintedMesh(bake(indiaCityParts())));
    const palms = [
      [-9, -12, 1.2],
      [-12, -16, 1],
      [9.5, -11, 1.1],
      [13, -15, 1.25],
      [-22, -24, 1.3],
      [21, -26, 1.2],
      [-30, -34, 1.3],
      [32, -35, 1.3],
    ];
    set.add(makeGrove(set.time, 'palm', TREE_COLORS.palm, palms, heightAt));
    const people = [];
    const random = rng(6);
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * (2.6 + random() * 12);
      const z = -22 - random() * 16;
      people.push({ x, z, y: heightAt(x, z), turn: (random() - 0.5) * 1.5 });
    }
    set.add(makeCrowd(people, { seed: 4 }));
  },
};
