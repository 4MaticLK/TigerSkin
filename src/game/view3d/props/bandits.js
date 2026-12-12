/* The gear of a bandit camp in the open field, and the gold coin that floats over a merchant's head. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { bake, limb, paintedMesh } from '../shapes.js';
import { CAMP_PROPS, rockShape } from './camp.js';
import { makeBanner } from './festival.js';
import { WOOD } from './masonry.js';
import { makeBedroll } from './wild.js';

const CAMP_RADIUS = 4.5; // metres
const BANNER_RED = '#a8221e';
const IRON = '#34302e';
const BLANKETS = ['#6a3a2e', '#54604a', '#7a6238', '#4a4456'];

/* ---------- the camp ---------- */
/* About nine metres across, the fire in the middle. userData.setCleared(true) puts the fire out and takes the banner
   down, once the bandits are beaten; setCleared(false) sets both up again. */
export function makeBanditCamp(seed) {
  const random = rng(seed);
  const camp = new THREE.Group();
  const fire = CAMP_PROPS.fire();
  const ashes = makeAshes();
  const banner = makeSpearBanner(seed);
  const fallenSpear = makeFallenSpear();
  camp.add(makeTrampledRing(random));
  camp.add(makeGear(random));
  camp.add(ashes);
  camp.add(fallenSpear);
  camp.add(fire);
  camp.add(banner);
  addBedrolls(camp, random);
  const showFire = fire.userData.update;
  const campPlace = new THREE.Vector3();
  // the fire gives its smoke from where it stands in the world, not from its place in the camp
  const puffsFrom = puffs => ({
    add: puff => {
      fire.getWorldPosition(campPlace);
      puffs.add({ ...puff, at: [campPlace.x, campPlace.y + 1.2, campPlace.z] });
    },
  });
  fire.userData.update = (time, dt, puffs) => {
    if (fire.visible) showFire(time, dt, puffsFrom(puffs));
  };
  camp.userData.setCleared = isCleared => {
    fire.visible = !isCleared;
    banner.visible = !isCleared;
    ashes.visible = isCleared;
    fallenSpear.visible = isCleared;
  };
  camp.userData.setCleared(false);
  return camp;
}

// bare trodden earth with a ragged edge that fades out, laid just over the ground
function makeTrampledRing(random) {
  const ring = new THREE.CircleGeometry(CAMP_RADIUS + 0.8, 28);
  const points = ring.attributes.position;
  const colors = new Float32Array(points.count * 4);
  const earth = new THREE.Color('#8a6e4a');
  for (let i = 0; i < points.count; i++) {
    const isMiddle = i === 0;
    const raggedness = isMiddle ? 1 : 0.86 + random() * 0.2;
    points.setXY(i, points.getX(i) * raggedness, points.getY(i) * raggedness);
    colors.set([earth.r, earth.g, earth.b, isMiddle ? 1 : 0], i * 4);
  }
  ring.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  ring.rotateX(-Math.PI / 2);
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(ring, material);
  mesh.position.y = 0.06;
  mesh.receiveShadow = true;
  return mesh;
}

function addBedrolls(camp, random) {
  for (let i = 0; i < 3; i++) {
    const angle = 0.5 + i * 1.15 + random() * 0.3;
    const color = BLANKETS[Math.floor(random() * BLANKETS.length)];
    const bedroll = makeBedroll({ col: color, a: angle });
    bedroll.position.set(Math.cos(angle) * 3, 0.05, Math.sin(angle) * 3);
    camp.add(bedroll);
  }
}

// packs and sacks, a heap of stolen chests, and the pot on its three legs beside the fire
function makeGear(random) {
  const parts = [...potParts()];
  for (let i = 0; i < 4; i++) {
    const angle = 3.9 + i * 0.28;
    parts.push({
      shape: new THREE.SphereGeometry(0.42, 8, 6),
      color: ['#b89a68', '#8a6a44', '#a08050', '#6a4a30'][i],
      at: [Math.cos(angle) * 3.7, 0.3, Math.sin(angle) * 3.7],
      turn: [0, random() * TAU, 0],
      size: [1, 0.85 + random() * 0.3, 0.8],
    });
  }
  const chestAt = [-3.4, 0.3, 0.6];
  parts.push({
    shape: new THREE.BoxGeometry(0.7, 0.6, 1.1),
    color: WOOD,
    at: chestAt,
    turn: [0, 0.4, 0],
  });
  for (const side of [-0.32, 0.32]) {
    const [x, y, z] = chestAt;
    parts.push({
      shape: new THREE.BoxGeometry(0.76, 0.66, 0.1),
      color: '#c8a050',
      at: [x + Math.sin(0.4) * side, y, z + Math.cos(0.4) * side],
      turn: [0, 0.4, 0],
    });
  }
  parts.push({ shape: rockShape(5), color: '#8a8378', at: [-1.9, 0.15, 1.6], size: 0.45 });
  return paintedMesh(bake(parts));
}

function potParts() {
  const [x, z] = [1.0, -1.5];
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * TAU;
    const leg = new THREE.CylinderGeometry(0.035, 0.045, 1.9, 5);
    leg.translate(0, -0.95, 0); // hangs from the point where the three legs meet
    parts.push({ shape: leg, color: WOOD, at: [x, 1.75, z], turn: [0.42, angle, 0, 'YXZ'] });
  }
  parts.push({
    shape: new THREE.CylinderGeometry(0.012, 0.012, 0.9, 4),
    color: IRON,
    at: [x, 1.3, z],
  });
  const pot = limb(
    [
      [0, 0.3, 0.3],
      [0.08, 0.26, 0.26],
      [0.26, 0.34, 0.34],
      [0.48, 0.16, 0.16],
    ],
    10,
  );
  parts.push({ shape: pot, color: IRON, at: [x, 0.92, z] });
  return parts;
}

// a tall spear stuck in the ground with the band's red flag on it
function makeSpearBanner(seed) {
  const banner = makeBanner({ col: BANNER_RED, x: seed % 100, y: 0 });
  const blade = new THREE.ConeGeometry(0.12, 0.6, 4);
  banner.add(
    paintedMesh(bake([{ shape: blade, color: '#c8ccd0', at: [0, 5.55, 0], size: [1, 1, 0.4] }])),
  );
  banner.position.set(-1.6, 0, -2.9);
  return banner;
}

// what is left when the camp is cleared
function makeFallenSpear() {
  const lying = [0, 0.5, Math.PI / 2];
  const spear = paintedMesh(
    bake([
      {
        shape: new THREE.CylinderGeometry(0.05, 0.06, 4.2, 6),
        color: WOOD,
        at: [-1.4, 0.12, -2.9],
        turn: lying,
      },
      {
        shape: new THREE.BoxGeometry(1.3, 0.05, 0.8),
        color: BANNER_RED,
        at: [-2.3, 0.1, -2.1],
        turn: [0, 0.8, 0],
      },
    ]),
  );
  return spear;
}

function makeAshes() {
  const parts = [
    { shape: new THREE.CylinderGeometry(0.55, 0.7, 0.12, 12), color: '#3a3430', at: [0, 0.08, 0] },
  ];
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * TAU;
    parts.push({
      shape: rockShape(i + 20),
      color: i % 2 ? '#8a8378' : '#6a6458',
      at: [Math.cos(angle) * 0.85, 0.08, Math.sin(angle) * 0.85],
      size: 0.2,
    });
  }
  for (const angle of [0.3, 1.9]) {
    parts.push({
      shape: new THREE.CylinderGeometry(0.07, 0.09, 1, 6),
      color: '#1e1814',
      at: [0, 0.18, 0],
      turn: [Math.PI / 2 - 0.12, angle, 0, 'YXZ'],
    });
  }
  return paintedMesh(bake(parts));
}

/* ---------- the coin ---------- */
const COIN_RADIUS = 0.175; // metres
const COIN_HEIGHT = 2.35; // of its middle over the ground: above the head of someone standing

// a stamped gold coin that floats and turns over a merchant, so the player can find him; place it at his feet
export function makeCoinMark() {
  const mark = new THREE.Group();
  const shine = [
    { shape: new THREE.CylinderGeometry(COIN_RADIUS, COIN_RADIUS, 0.035, 24), color: '#f2b83a' },
  ];
  for (const side of [-1, 1]) {
    shine.push({
      shape: new THREE.TorusGeometry(COIN_RADIUS * 0.88, 0.014, 5, 24),
      color: '#ffe08a',
      at: [0, side * 0.018, 0],
      turn: [Math.PI / 2, 0, 0],
    });
    shine.push({
      shape: new THREE.CylinderGeometry(COIN_RADIUS * 0.5, COIN_RADIUS * 0.5, 0.014, 4),
      color: '#b87a1c',
      at: [0, side * 0.02, 0],
    });
  }
  const coin = paintedMesh(bake(shine));
  coin.rotation.order = 'YXZ';
  coin.rotation.x = Math.PI / 2; // on its edge
  mark.add(coin);
  mark.userData.update = time => {
    coin.position.y = COIN_HEIGHT + Math.sin(time * 2.2) * 0.06;
    coin.rotation.y = time * 1.8;
  };
  mark.userData.update(0);
  return mark;
}
