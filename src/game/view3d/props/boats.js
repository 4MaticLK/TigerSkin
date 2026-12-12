/* Wooden boats lying on the water, rocking gently: rowing boats with a furled sail, and the merchants' ships of the
   story, larger and with the sail set. `a` turns a boat as on the map, its bow toward +x before turning. */
import * as THREE from 'three';
import { bake, clothMaterial, mixColor, paintedMesh } from '../shapes.js';
import { GOLD } from './masonry.js';

const LENGTH = 6.8; // metres, the map's boat
const HALF_BEAM = 1.1; // half the width amidships
const STATIONS = 14; // slices along the hull
const HALF_RIBS = 7; // points across the hull, from rail to rail

/* Boats that are ships in the story, by their place on the map: the ship that brings Avtandil to Gulansharo (chapter 5)
   and the caravan's ships (4/caravanShore). */
const SHIPS = new Set(['470,1500', '2150,1130', '2330,1150']);
const SHIP_SCALE = 2.1;

// how high the rail is at a share of the length (0 stern, 1 bow), over the water
const railHeight = share => 0.45 + Math.pow(Math.abs(share - 0.48) * 2, 2.6) * 0.75;
const halfWidth = share => HALF_BEAM * Math.pow(Math.sin(Math.PI * (0.03 + share * 0.95)), 0.65);

/* The hull: at each station one closed ring of points, down the outside from rail to keel and up again, then back over
   the inside, so that the boat is open and has a dark floor. */
function hullShape(color) {
  const outside = new THREE.Color(color);
  const wale = new THREE.Color(mixColor(color, '#f0d8a8', 0.3));
  const inside = new THREE.Color(mixColor(color, '#140a06', 0.45));
  const positions = [];
  const colors = [];
  const indices = [];
  const pushPoint = (x, y, z, paint) => {
    positions.push(x, y, z);
    colors.push(paint.r, paint.g, paint.b);
  };
  for (let i = 0; i <= STATIONS; i++) {
    const share = i / STATIONS;
    const x = (share - 0.5) * LENGTH;
    const rail = railHeight(share);
    const width = halfWidth(share);
    for (let k = 0; k <= HALF_RIBS; k++) {
      const angle = (k / HALF_RIBS) * Math.PI;
      const drop = (rail + 0.5) * Math.pow(Math.sin(angle), 0.7);
      pushPoint(x, rail - drop, -Math.cos(angle) * width, k % HALF_RIBS ? outside : wale);
    }
    for (let k = HALF_RIBS; k >= 0; k--) {
      const angle = (k / HALF_RIBS) * Math.PI;
      const drop = Math.min(rail - 0.05, 0.6) * Math.pow(Math.sin(angle), 0.4);
      pushPoint(
        x * 0.97,
        rail - drop,
        -Math.cos(angle) * width * 0.86,
        k % HALF_RIBS ? inside : wale,
      );
    }
  }
  const around = (HALF_RIBS + 1) * 2;
  for (let i = 0; i < STATIONS; i++) {
    for (let k = 0; k < around; k++) {
      const here = i * around + k;
      const beside = i * around + ((k + 1) % around);
      indices.push(here, beside, here + around);
      indices.push(beside, beside + around, here + around);
    }
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  hull.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  hull.setIndex(indices);
  hull.computeVertexNormals();
  return hull;
}

function mastParts(dark, height) {
  return [
    {
      shape: new THREE.CylinderGeometry(0.05, 0.08, height, 6),
      color: dark,
      at: [0.7, height / 2, 0],
    },
    { shape: new THREE.SphereGeometry(0.08, 6, 4), color: GOLD, at: [0.7, height + 0.05, 0] },
  ];
}

function rowingBoatParts(dark) {
  const parts = mastParts(dark, 3.2);
  for (const side of [-1, 1]) {
    parts.push({
      shape: new THREE.CylinderGeometry(0.035, 0.035, 3.2, 5),
      color: '#a08058',
      at: [-0.6, 0.5, side * 0.5],
      turn: [0, side * 0.12, Math.PI / 2 - 0.05],
    });
  }
  parts.push({
    shape: new THREE.CylinderGeometry(0.13, 0.13, 2.7, 8),
    color: '#e8dcc0',
    at: [0.5, 2.5, 0],
    turn: [0, 0, Math.PI / 2 - 0.35],
  });
  return parts;
}

// bales and jars amidships, and a cabin at the stern
function shipParts(color, dark) {
  const parts = mastParts(dark, 5.2);
  const cargo = ['#b04a34', '#c8a050', '#3f6a78', '#d8c498'];
  for (let i = 0; i < 4; i++) {
    parts.push({
      shape: new THREE.BoxGeometry(0.5, 0.36, 0.5),
      color: cargo[i],
      at: [-0.7 + i * 0.58, 0.25, i % 2 ? 0.32 : -0.3],
      turn: [0, i, 0],
    });
  }
  parts.push({ shape: new THREE.BoxGeometry(1.1, 0.7, 1.3), color, at: [-2.2, 0.6, 0] });
  parts.push({
    shape: new THREE.BoxGeometry(1.35, 0.1, 1.5),
    color: '#8e2b22',
    at: [-2.2, 1.0, 0],
  });
  parts.push({
    shape: new THREE.CylinderGeometry(0.035, 0.05, 5.6, 6),
    color: dark,
    at: [0.55, 3.5, 0.08],
    turn: [0, 0, -0.95],
  });
  return parts;
}

// the three-cornered sail of the Arab seas, hanging from its slanting yard and filled by the wind
function makeSail() {
  const cloth = new THREE.PlaneGeometry(1, 1, 8, 8);
  const points = cloth.attributes.position;
  const colors = [];
  const cream = new THREE.Color('#f0e4c8');
  const yardFoot = [2.75, 1.95];
  const yardTop = [-1.65, 5.05];
  const sheet = [-1.9, 1.25]; // the loose corner
  for (let i = 0; i < points.count; i++) {
    const along = points.getX(i) + 0.5;
    const down = (points.getY(i) + 0.5) * along; // the plane is pinched to a point at the yard's foot
    const yardX = yardFoot[0] + (yardTop[0] - yardFoot[0]) * along;
    const yardY = yardFoot[1] + (yardTop[1] - yardFoot[1]) * along;
    const x = yardX + (sheet[0] - yardTop[0]) * down;
    const y = yardY + (sheet[1] - yardTop[1]) * down;
    const belly = Math.sin(Math.PI * Math.min(1, along)) * 0.5 + down * 0.25;
    points.setXYZ(i, x, y, 0.15 + belly);
    colors.push(cream.r, cream.g, cream.b);
  }
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  cloth.computeVertexNormals();
  const sail = new THREE.Mesh(cloth, clothMaterial);
  sail.castShadow = true;
  return sail;
}

export function makeBoat(prop) {
  const color = prop.col || '#6a4428';
  const dark = mixColor(color, '#1a0e08', 0.4);
  const isShip = SHIPS.has(`${prop.x},${prop.y}`);
  const parts = [
    { shape: hullShape(color) },
    ...(isShip ? shipParts(color, dark) : rowingBoatParts(dark)),
  ];
  for (const x of [-1.5, 0, 1.6]) {
    parts.push({
      shape: new THREE.BoxGeometry(0.3, 0.07, HALF_BEAM * 1.75),
      color: dark,
      at: [x, 0.32, 0],
    });
  }
  const boat = new THREE.Group();
  boat.add(paintedMesh(bake(parts)));
  if (isShip) boat.add(makeSail());
  if (isShip) boat.scale.setScalar(SHIP_SCALE);
  const holder = new THREE.Group();
  holder.add(boat);
  holder.rotation.y = -(prop.a || 0);
  holder.userData.floats = true;
  const phase = prop.x * 0.07;
  const sway = isShip ? 0.6 : 1; // a ship rocks less
  holder.userData.update = time => {
    boat.rotation.x = Math.sin(time * 1.1 * sway + phase) * 0.045 * sway;
    boat.rotation.z = Math.sin(time * 0.8 * sway + phase * 1.3) * 0.025;
    boat.position.y = Math.sin(time * 1.4 * sway + phase) * 0.05;
  };
  return holder;
}
