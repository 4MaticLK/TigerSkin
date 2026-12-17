/* Ships and boats, seen from outside (on the sea of a coast set) and from their own deck (shipDeck, where a duel is
   fought on the planks). All sizes are in metres; a ship's length runs along x, its bow toward +x. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { smoothstep } from '../measure.js';
import { bake, clothMaterial, mixColor, paintVertices, paintedMesh } from '../shapes.js';
import { makeFloor } from './ground.js';
import { addSea } from './sea.js';
import { ball, box, lowerMountains, post, tube } from './parts.js';

const WOOD = {
  hull: '#4a2c1c',
  deck: '#9a7450',
  trim: '#c8962e',
  dark: '#2a1a12',
  mast: '#6a4a2c',
};

/* ---------- a hull ---------- */
/* The side outline of a hull: a curved keel and a sheer that rises to a tall bow and a high stern, length long and
   `height` from keel to deck at its middle. */
function hullOutline(length, height) {
  const half = length / 2;
  const outline = new THREE.Shape();
  outline.moveTo(-half, height * 0.75);
  outline.lineTo(-half + 0.4, -height * 0.25);
  outline.quadraticCurveTo(-half * 0.3, -height, half * 0.5, -height * 0.7);
  outline.quadraticCurveTo(half * 0.95, -height * 0.4, half + 0.5, height * 1.2);
  outline.lineTo(half - 0.2, height * 0.9);
  outline.quadraticCurveTo(0, -0.2 * height, -half + 0.3, height * 0.5);
  outline.lineTo(-half, height * 0.75);
  return outline;
}

/* A hull `length` long and `beam` wide, narrowing to its ends and toward the keel. The top is its deck. */
function makeHull(length, beam, height, colors = WOOD) {
  const hull = new THREE.ExtrudeGeometry(hullOutline(length, height), {
    depth: beam,
    bevelEnabled: false,
    curveSegments: 14,
    steps: 4,
  });
  hull.translate(0, 0, -beam / 2);
  hull.deleteAttribute('uv');
  const points = hull.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i);
    const y = points.getY(i);
    const toEnd = Math.min(1, Math.abs(x) / (length / 2));
    const narrowing = (1 - toEnd ** 2.4 * 0.9) * (0.5 + 0.5 * smoothstep(-height, height * 0.2, y));
    points.setZ(i, points.getZ(i) * narrowing);
  }
  hull.computeVertexNormals();
  paintVertices(hull, colors.hull);
  const paint = hull.attributes.color;
  const normals = hull.attributes.normal;
  const color = new THREE.Color();
  for (let i = 0; i < points.count; i++) {
    const isDeck = normals.getY(i) > 0.75;
    const isBand = !isDeck && points.getY(i) > height * 0.05 && points.getY(i) < height * 0.3;
    if (!isDeck && !isBand) continue;
    color.set(isDeck ? colors.deck : colors.trim);
    paint.setXYZ(i, color.r, color.g, color.b);
  }
  return hull;
}

/* A sail on a yard, bellied by the wind: a lateen (a tall triangle on a slanting yard) or a square sail. Its update
   lets it breathe. */
export function makeSail({ width, height, color = '#efe2c4', isLateen = true }) {
  const cloth = new THREE.PlaneGeometry(1, 1, 8, 8);
  const points = cloth.attributes.position;
  const shapeSail = time => {
    for (let i = 0; i < points.count; i++) {
      const across = (i % 9) / 8;
      const up = Math.floor(i / 9) / 8;
      const narrowing = isLateen ? 1 - up * 0.92 : 1;
      const x = (across - 0.5) * width * narrowing + (isLateen ? up * width * 0.45 : 0);
      const belly =
        Math.sin(Math.PI * across) * Math.sin(Math.PI * (0.15 + up * 0.85)) * width * 0.18;
      points.setXYZ(i, x, (up - 0.5) * height, belly * (1 + Math.sin(time * 1.3) * 0.08));
    }
    points.needsUpdate = true;
    cloth.computeVertexNormals();
  };
  shapeSail(0);
  const sail = new THREE.Mesh(paintVertices(cloth, color), clothMaterial);
  sail.castShadow = true;
  sail.userData.update = shapeSail;
  return sail;
}

/* A whole ship seen from outside: hull, deck house, one or two masts with sails, and a pennant. It rocks gently. */
export function makeShip({
  length = 14,
  sails = 1,
  sailColor = '#efe2c4',
  colors = WOOD,
  seed = 1,
} = {}) {
  const random = rng(seed);
  const ship = new THREE.Group();
  const rocking = new THREE.Group(); // everything that rides the waves
  ship.add(rocking);
  const beam = length * 0.24;
  const height = length * 0.12;
  const parts = [{ shape: makeHull(length, beam, height, colors), color: colors.hull }];
  parts.push({
    shape: box(length * 0.2, height * 0.8, beam * 0.6),
    color: colors.dark,
    at: [-length * 0.3, height * 0.75, 0],
  });
  const masts = sails === 2 ? [length * 0.12, -length * 0.15] : [length * 0.05];
  const mastHeight = length * 0.75;
  for (const x of masts) {
    parts.push({
      shape: post(0.08, 0.14, mastHeight, 6),
      color: colors.mast,
      at: [x, mastHeight / 2, 0],
    });
  }
  rocking.add(paintedMesh(bake(parts)));
  masts.forEach((x, i) => {
    const sail = makeSail({ width: length * 0.42, height: mastHeight * 0.75, color: sailColor });
    sail.position.set(x + length * 0.05, mastHeight * 0.55, 0.1);
    sail.rotation.y = 0.4 + i * 0.1;
    rocking.add(sail);
  });
  const beat = random() * 6;
  ship.userData.update = time => {
    rocking.rotation.x = Math.sin(time * 0.8 + beat) * 0.03;
    rocking.rotation.z = Math.sin(time * 0.55 + beat) * 0.02;
    rocking.position.y = Math.sin(time * 0.9 + beat) * 0.1;
  };
  return ship;
}

/* Nestan's boat: a low dark boat with a chest under a gold band amidships and two cloaked boatmen at the oars. */
export function makeNestanBoat() {
  const boat = new THREE.Group();
  const parts = [
    {
      shape: makeHull(6, 1.7, 0.6, { ...WOOD, hull: '#1e161c', deck: '#3a2a26' }),
      color: '#1e161c',
    },
  ];
  parts.push({ shape: box(1.4, 0.7, 1), color: '#6a4a2a', at: [0, 0.65, 0] });
  parts.push({ shape: box(1.42, 0.1, 1.02), color: WOOD.trim, at: [0, 0.8, 0] });
  for (const x of [-1.9, 1.9]) {
    parts.push({ shape: post(0.17, 0.3, 1.1, 7), color: '#121014', at: [x, 0.85, 0] });
    parts.push({ shape: ball(0.17, 7), color: '#4a3020', at: [x, 1.55, 0] });
    parts.push({
      shape: tube(
        [
          [x, 1, 0.2],
          [x + 0.3, 0.4, 0.9],
          [x + 0.6, -0.3, 1.3],
        ],
        0.03,
        3,
        4,
      ),
      color: WOOD.mast,
    });
  }
  boat.add(paintedMesh(bake(parts)));
  return boat;
}

/* ---------- the deck of a ship, for a set ---------- */
const PLANKS = { colors: ['#a07a4e', '#8e6a42', '#b08a58', '#987248'], joint: '#4a3020' };
const DECK = { left: -17, right: 17, back: -3.8, front: 3.3 }; // metres

// the bulwark along the far side of the deck, and a low one along the near side (it must not hide the actors' feet)
function bulwarkParts() {
  const parts = [];
  const length = DECK.right - DECK.left;
  parts.push({ shape: box(length, 1.0, 0.16), color: WOOD.hull, at: [0, 0.5, DECK.back] });
  parts.push({ shape: box(length, 0.1, 0.3), color: WOOD.trim, at: [0, 1.05, DECK.back] });
  parts.push({ shape: box(length, 0.38, 0.16), color: WOOD.hull, at: [0, 0.19, DECK.front] });
  parts.push({ shape: box(length, 0.08, 0.28), color: WOOD.trim, at: [0, 0.4, DECK.front] });
  // the hull's side below the near rail, down to the water
  parts.push({
    shape: box(length, 2.6, 0.2),
    color: mixColor(WOOD.hull, '#000000', 0.15),
    at: [0, -1.3, DECK.front + 0.1],
  });
  for (let x = DECK.left + 0.6; x < DECK.right; x += 1.6) {
    parts.push({ shape: box(0.14, 1.15, 0.14), color: WOOD.dark, at: [x, 0.55, DECK.back + 0.12] });
  }
  return parts;
}

// barrels, crates and a coil of rope, along the far rail and beyond the ends of the stage
function cargoParts(random) {
  const parts = [];
  const barrel = post(0.32, 0.3, 0.85, 12);
  for (const [x, z] of [
    [-5.6, -3.2],
    [-4.9, -3.3],
    [4.6, -3.25],
    [8.2, 2.2],
    [-8.6, 2.4],
    [-8.1, 1.7],
  ]) {
    parts.push({
      shape: barrel,
      color: mixColor('#7a5434', '#5a3a22', random()),
      at: [x, 0.43, z],
    });
    parts.push({ shape: post(0.33, 0.33, 0.06, 12), color: '#3a2a20', at: [x, 0.62, z] });
  }
  parts.push({ shape: box(1, 0.8, 0.8), color: '#8a6a44', at: [9.4, 0.4, 1.6], turn: [0, 0.3, 0] });
  parts.push({
    shape: box(0.8, 0.6, 0.7),
    color: '#7a5a3a',
    at: [9.5, 1.1, 1.5],
    turn: [0, -0.2, 0],
  });
  parts.push({
    shape: new THREE.TorusGeometry(0.35, 0.1, 6, 14),
    color: '#c8b088',
    at: [2.6, 0.08, -3.2],
    turn: [Math.PI / 2, 0, 0],
  });
  return parts;
}

// the raised deck at the stern (left, beyond the stage) and the bowsprit (right)
function sternAndBowParts() {
  return [
    { shape: box(6, 2.2, 7.4), color: WOOD.hull, at: [DECK.left + 1.2, 1.1, -0.25] },
    { shape: box(6.1, 0.14, 7.5), color: WOOD.deck, at: [DECK.left + 1.2, 2.25, -0.25] },
    { shape: box(6.1, 0.12, 0.2), color: WOOD.trim, at: [DECK.left + 1.2, 2.9, DECK.back] },
    { shape: box(1.2, 2, 0.1), color: WOOD.dark, at: [DECK.left + 3.4, 1, 1.2] },
    {
      shape: post(0.14, 0.2, 9, 8),
      color: WOOD.mast,
      at: [DECK.right + 2.5, 2.6, -0.2],
      turn: [0, 0, -1.15],
    },
  ];
}

// the masts behind the stage, and the ropes from their tops to the rails
function rigging(deck) {
  const parts = [];
  const masts = [
    { x: 1.2, z: -2.6, height: 15 },
    { x: -10, z: -2.2, height: 11 },
  ];
  for (const { x, z, height } of masts) {
    parts.push({ shape: post(0.14, 0.24, height, 10), color: WOOD.mast, at: [x, height / 2, z] });
    parts.push({ shape: box(0.6, 0.5, 0.6), color: WOOD.dark, at: [x, height * 0.82, z] });
    for (const side of [-1, 1]) {
      parts.push({
        shape: tube(
          [
            [x, height * 0.8, z],
            [x + side * 5, 1.05, DECK.back],
          ],
          0.025,
          2,
          4,
        ),
        color: '#3a2a1a',
      });
    }
    parts.push({
      shape: tube(
        [
          [x, height * 0.95, z],
          [x + 9, 1.05, DECK.back],
        ],
        0.02,
        2,
        4,
      ),
      color: '#3a2a1a',
    });
    const sail = makeSail({ width: height * 0.7, height: height * 0.45, isLateen: false });
    sail.position.set(x, height * 0.6 + 1.6, z - 0.5);
    sail.rotation.y = 0.12;
    deck.add(sail);
    parts.push({
      shape: post(0.07, 0.07, height * 0.8, 6),
      color: WOOD.mast,
      at: [x, height * 0.85, z - 0.4],
      turn: [0, 0, Math.PI / 2],
    });
  }
  return parts;
}

/* The ship around the stage: plank deck at height 0, rails, masts and sails, and the sea all round, which rises and
   falls a little so the ship seems to ride it (the deck itself must stay still, under the actors' feet). */
export function buildShipDeck(set) {
  // all stay in front of the masts; the camera may hang over the sea and look in over the rail
  set.giveRoom({ back: -2, front: 2.4, camera: { left: -9.4, right: 13, back: -2, front: 9 } });
  set.outdoors('sea');
  lowerMountains(set);
  const deck = new THREE.Group();
  deck.add(
    makeFloor('planks', PLANKS, {
      from: [DECK.left, DECK.back],
      to: [DECK.right, DECK.front],
      size: 5,
    }),
  );
  const random = rng(8);
  deck.add(
    paintedMesh(
      bake([...bulwarkParts(), ...cargoParts(random), ...sternAndBowParts(), ...rigging(deck)]),
    ),
  );
  set.add(deck);
  const sea = addSea(set, { look: 'day', level: -2.2, near: 30, waves: 0.3 });
  const swell = new THREE.Object3D();
  swell.userData.update = time => {
    sea.position.y = Math.sin(time * 0.6) * 0.25;
    sea.rotation.z = Math.sin(time * 0.45) * 0.012;
    sea.rotation.x = Math.sin(time * 0.33) * 0.006;
  };
  set.add(swell);
  const far = makeShip({ length: 16, sails: 2, seed: 3 });
  set.add(far, -70, -2.2, -190, 0.4);
  return deck;
}
