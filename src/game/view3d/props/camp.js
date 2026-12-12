/* Tents, campfires and rocks, and the scrolls and warm springs of the open field. */
import * as THREE from 'three';
import { TAU, lerp, rng } from '../../engine/core.js';
import { toMetres } from '../measure.js';
import { bake, clothMaterial, limb, mixColor, paintedMesh } from '../shapes.js';

const GOLD = '#d9a441';
const WOOD = '#6a4a30';
const CREAM = '#f0e4c8';

/* ---------- tents ---------- */
const TENT_SIDES = 16;

/* Striped cloth stretched over rings: [height, radius] from the bottom up. Every second strip is the second colour.
   `open` leaves out the strips of the doorway. */
export function stripedCloth(rings, colorA, colorB, open = []) {
  const positions = [];
  const colors = [];
  const paintA = new THREE.Color(colorA);
  const paintB = new THREE.Color(colorB);
  const pointOn = ([height, radius], side) => {
    const angle = ((side - 0.5) / TENT_SIDES) * TAU;
    return [Math.cos(angle) * radius, height, Math.sin(angle) * radius];
  };
  for (let side = 0; side < TENT_SIDES; side++) {
    if (open.includes(side)) continue;
    const paint = side % 2 ? paintB : paintA;
    for (let i = 0; i < rings.length - 1; i++) {
      const lowLeft = pointOn(rings[i], side);
      const lowRight = pointOn(rings[i], side + 1);
      const highLeft = pointOn(rings[i + 1], side);
      const highRight = pointOn(rings[i + 1], side + 1);
      positions.push(...lowLeft, ...highLeft, ...lowRight);
      positions.push(...lowRight, ...highLeft, ...highRight);
      for (let k = 0; k < 6; k++) colors.push(paint.r, paint.g, paint.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// a round hunting pavilion: straight walls, a sweeping roof, a scalloped edge and a pennant
function makeTent(prop) {
  const color = prop.col || '#8e2b22';
  const pale = mixColor(color, CREAM, 0.82);
  const doorway = [0, 1];
  const tent = new THREE.Group();
  const walls = stripedCloth(
    [
      [0, 2.5],
      [1.1, 2.42],
      [2.05, 2.36],
    ],
    pale,
    color,
    doorway,
  );
  const roof = stripedCloth(
    [
      [2.0, 2.75],
      [2.55, 1.7],
      [3.2, 0.85],
      [4.2, 0.1],
    ],
    color,
    pale,
  );
  for (const cloth of [walls, roof]) {
    const mesh = new THREE.Mesh(cloth, clothMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    tent.add(mesh);
  }
  const trim = [];
  for (let side = 0; side < TENT_SIDES; side++) {
    const angle = (side / TENT_SIDES) * TAU;
    trim.push({
      shape: new THREE.ConeGeometry(0.5, 0.42, 4),
      color: side % 2 ? GOLD : mixColor(color, '#000000', 0.25),
      at: [Math.cos(angle) * 2.68, 1.88, Math.sin(angle) * 2.68],
      turn: [Math.PI, -angle + Math.PI / 4, 0],
      size: [0.7, 1, 0.7],
    });
  }
  trim.push({
    shape: new THREE.TorusGeometry(2.72, 0.045, 5, 32),
    color: GOLD,
    at: [0, 2.04, 0],
    turn: [Math.PI / 2, 0, 0],
  });
  trim.push({
    shape: new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6),
    color: WOOD,
    at: [0, 4.7, 0],
  });
  trim.push({ shape: new THREE.SphereGeometry(0.12, 8, 6), color: GOLD, at: [0, 5.42, 0] });
  // the dark inside, seen through the doorway
  trim.push({
    shape: new THREE.CylinderGeometry(2.0, 2.2, 1.95, 12),
    color: mixColor(color, '#120a08', 0.8),
    at: [0, 0.98, 0],
  });
  // the door cloths, tied back
  for (const side of [-1, 1]) {
    trim.push({
      shape: limb(
        [
          [0, 0.1, 0.3],
          [0.9, 0.09, 0.1],
          [1.9, 0.12, 0.24],
        ],
        6,
      ),
      color: pale,
      at: [2.38, 1.98, 0.38 + side * 0.72],
    });
  }
  tent.add(paintedMesh(bake(trim)));
  tent.add(makePennant(color, 5.05));
  tent.rotation.y = -(prop.door ?? 0.3);
  return tent;
}

// a little flag; `update` ripples it
export function makePennant(color, height) {
  const cloth = new THREE.PlaneGeometry(1.1, 0.42, 8, 1);
  cloth.translate(0.55, 0, 0);
  const points = cloth.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const along = points.getX(i) / 1.1;
    points.setY(i, points.getY(i) * (1 - along * 0.85));
  }
  const colors = new Float32Array(points.count * 3);
  const paint = new THREE.Color(color);
  for (let i = 0; i < points.count; i++) colors.set([paint.r, paint.g, paint.b], i * 3);
  cloth.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const flag = new THREE.Mesh(cloth, clothMaterial);
  flag.position.y = height;
  flag.rotation.y = -0.4;
  flag.userData.update = time => {
    for (let i = 0; i < points.count; i++) {
      const along = points.getX(i);
      points.setZ(i, Math.sin(along * 6 - time * 7) * 0.12 * along);
    }
    points.needsUpdate = true;
  };
  return flag;
}

/* ---------- fire ---------- */
function makeFire() {
  const fire = new THREE.Group();
  const parts = [];
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * TAU;
    parts.push({
      shape: new THREE.IcosahedronGeometry(0.2, 0),
      color: i % 2 ? '#8a8378' : '#6a6458',
      at: [Math.cos(angle) * 0.85, 0.08, Math.sin(angle) * 0.85],
      turn: [i, i * 2, 0],
    });
  }
  for (let i = 0; i < 4; i++) {
    parts.push({
      shape: new THREE.CylinderGeometry(0.08, 0.1, 1.1, 6),
      color: mixColor(WOOD, '#1a100a', 0.4),
      at: [0, 0.22, 0],
      turn: [Math.PI / 2 - 0.35, (i / 4) * Math.PI, 0, 'YXZ'], // lean first, then turn around
    });
  }
  fire.add(paintedMesh(bake(parts)));
  const flames = ['#e2552a', '#f39a3a', '#ffe08a'].map((color, i) => {
    const shape = new THREE.ConeGeometry(0.42 - i * 0.11, 1.15 - i * 0.28, 7);
    shape.translate(0, 0.57 - i * 0.14, 0);
    // the outer flames show only their far side, so that the brighter ones inside can be seen
    const side = i < 2 ? THREE.BackSide : THREE.FrontSide;
    const flame = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color, side }));
    flame.position.y = 0.15;
    fire.add(flame);
    return flame;
  });
  const glow = new THREE.PointLight('#ff9a4a', 14, 13, 1.6);
  glow.position.y = 1.2;
  fire.add(glow);
  let smokeIn = 0;
  fire.userData.update = (time, dt, puffs) => {
    flames.forEach((flame, i) => {
      const flicker = Math.sin(time * 11 + i * 2.1) * 0.14 + Math.sin(time * 17 + i) * 0.08;
      flame.scale.set(1 - flicker * 0.5, 1 + flicker, 1 - flicker * 0.5);
      flame.rotation.set(Math.sin(time * 6 + i) * 0.1, time * 1.5 + i, Math.cos(time * 5) * 0.1);
    });
    glow.intensity = 14 + Math.sin(time * 13) * 2.5;
    smokeIn -= dt;
    if (smokeIn > 0) return;
    smokeIn = 0.28;
    puffs.add({
      at: [fire.position.x, fire.position.y + 1.2, fire.position.z],
      speed: [0.5 + Math.random() * 0.3, 1.5, 0.15],
      life: 4.5,
      size: 0.5,
      growth: 0.75,
      color: '#a89c90',
      strength: 0.3,
    });
  };
  return fire;
}

/* ---------- rocks ---------- */
// a lump of stone with flat faces; `seed` gives each its own shape
export function rockShape(seed) {
  const random = rng(seed);
  const rock = new THREE.IcosahedronGeometry(1, 1);
  rock.deleteAttribute('uv');
  const points = rock.attributes.position;
  const pushes = new Map(); // corners shared by several faces must move together
  for (let i = 0; i < points.count; i++) {
    const key = [points.getX(i), points.getY(i), points.getZ(i)].map(v => v.toFixed(3)).join();
    if (!pushes.has(key)) pushes.set(key, 0.74 + random() * 0.42);
    const push = pushes.get(key);
    points.setXYZ(i, points.getX(i) * push, points.getY(i) * push * 0.78, points.getZ(i) * push);
  }
  rock.computeVertexNormals();
  return rock;
}

function makeRock(prop, palette) {
  const stones = [
    { shape: rockShape(prop.x), color: palette.rock, size: 1 },
    {
      shape: rockShape(prop.y),
      color: palette.rockDark,
      at: [0.85, -0.2, 0.5],
      size: 0.5,
    },
  ];
  const rock = paintedMesh(bake(stones));
  rock.scale.setScalar(toMetres(prop.r) * 0.95);
  rock.rotation.y = prop.x;
  return rock;
}

export const CAMP_PROPS = { tent: makeTent, fire: makeFire, rock: makeRock };

/* ---------- the open field's finds (field.js) ---------- */
// a soft pillar of light over something worth riding to
function makeLightPillar(color, height, radius) {
  const shape = new THREE.CylinderGeometry(radius * 1.6, radius, height, 16, 1, true);
  shape.translate(0, height / 2, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { color: { value: new THREE.Color(color) }, strength: { value: 0.4 } },
    vertexShader: `
      varying float climb;
      void main() {
        climb = uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 color;
      uniform float strength;
      varying float climb;
      void main() {
        gl_FragColor = vec4(color, strength * pow(1.0 - climb, 1.8));
      }`,
  });
  return new THREE.Mesh(shape, material);
}

export function makeScroll() {
  const scroll = new THREE.Group();
  const roll = paintedMesh(
    bake([
      {
        shape: new THREE.CylinderGeometry(0.13, 0.13, 0.75, 10),
        color: '#efe0b8',
        turn: [Math.PI / 2, 0, 0],
      },
      {
        shape: new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10),
        color: '#8e2b22',
        turn: [Math.PI / 2, 0, 0],
      },
      {
        shape: new THREE.SphereGeometry(0.09, 8, 6),
        color: GOLD,
        at: [0, 0, 0.43],
      },
      {
        shape: new THREE.SphereGeometry(0.09, 8, 6),
        color: GOLD,
        at: [0, 0, -0.43],
      },
    ]),
  );
  scroll.add(roll);
  const pillar = makeLightPillar('#ffd98a', 7, 0.35);
  scroll.add(pillar);
  scroll.userData.update = time => {
    roll.position.y = 0.95 + Math.sin(time * 2) * 0.12;
    roll.rotation.y = time * 0.9;
    pillar.material.uniforms.strength.value = 0.34 + Math.sin(time * 2.6) * 0.08;
  };
  return scroll;
}

export function makeSpring(palette) {
  const spring = new THREE.Group();
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(2.1, 24),
    new THREE.MeshLambertMaterial({ color: palette.waterLight, emissive: '#1f4a50' }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.2;
  spring.add(water);
  const stones = [];
  for (let i = 0; i < 15; i++) {
    const angle = (i / 15) * TAU;
    const random = rng(i + 40);
    stones.push({
      shape: rockShape(i + 60),
      color: i % 3 ? palette.rock : palette.rockDark,
      at: [Math.cos(angle) * 2.2, 0.08, Math.sin(angle) * 2.2],
      size: lerp(0.32, 0.6, random()),
    });
  }
  spring.add(paintedMesh(bake(stones)));
  let steamIn = 0;
  spring.userData.update = (time, dt, puffs) => {
    water.material.emissiveIntensity = 0.8 + Math.sin(time * 1.7) * 0.25;
    steamIn -= dt;
    if (steamIn > 0) return;
    steamIn = 0.35;
    const { x, y, z } = spring.position;
    puffs.add({
      at: [x + (Math.random() - 0.5) * 2.6, y + 0.4, z + (Math.random() - 0.5) * 2.6],
      speed: [0.25, 0.55, 0.05],
      life: 3.2,
      size: 0.55,
      growth: 0.4,
      color: '#ffffff',
      strength: 0.26,
    });
  };
  return spring;
}

/* ---------- a stone to sit on, for people who sit by the water ---------- */
export function makeSeatStone() {
  const stone = paintedMesh(bake([{ shape: rockShape(9), color: '#8a8378' }]));
  stone.scale.set(0.5, 0.52, 0.5);
  stone.position.y = 0.06;
  return stone;
}
