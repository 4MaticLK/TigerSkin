/* What gives light in a room, and how light is seen in the air: flames, candles, hanging lamps, wall torches,
   braziers, shafts of light from a window and the dust that drifts in them. None of these lights anything by itself:
   the set's few real lights (StageSet.lamp) stand beside the brightest of them. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { bake, limb, mixColor, paintedMesh } from '../shapes.js';
import { getGlowTexture, paintShaft, paintedTexture } from './patterns.js';

const BRASS = '#c89a42';
const IRON = '#3a302a';
const WAX = '#f2e6c8';
const WOOD = '#5a3c26';

/* ---------- flame and glow ---------- */
// a soft halo that always faces the camera; size in metres
export function glow(color, size, strength = 0.8) {
  const material = new THREE.SpriteMaterial({
    map: getGlowTexture(),
    color,
    transparent: true,
    opacity: strength,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.setScalar(size);
  return sprite;
}

/* A flame `height` metres tall standing at (0, 0, 0), with its halo; it flickers on its own. `beat` keeps two flames
   from flickering together. */
export function flame(height = 0.12, { color = '#ffb347', halo = height * 6, beat = 0 } = {}) {
  const group = new THREE.Group();
  const outer = new THREE.ConeGeometry(height * 0.32, height, 7);
  outer.translate(0, height / 2, 0);
  const inner = new THREE.ConeGeometry(height * 0.17, height * 0.62, 6);
  inner.translate(0, height * 0.31, 0);
  const outerFlame = new THREE.Mesh(outer, new THREE.MeshBasicMaterial({ color, fog: false }));
  const innerFlame = new THREE.Mesh(
    inner,
    new THREE.MeshBasicMaterial({ color: '#fff2c0', fog: false }),
  );
  innerFlame.position.z = height * 0.05;
  group.add(outerFlame, innerFlame);
  const haloSprite = glow(color, halo, 0.55);
  haloSprite.position.y = height * 0.5;
  group.add(haloSprite);
  group.userData.update = time => {
    const flicker = Math.sin(time * 13 + beat) * 0.12 + Math.sin(time * 29 + beat * 3) * 0.07;
    group.scale.set(1 - flicker * 0.4, 1 + flicker, 1 - flicker * 0.4);
    group.rotation.z = Math.sin(time * 4 + beat) * 0.08;
    haloSprite.material.opacity = 0.5 + flicker * 0.6;
  };
  return group;
}

/* ---------- candles ---------- */
// a candle on a brass stick; `tall` is the candle's own height
export function candle(tall = 0.22, beat = 0) {
  const group = new THREE.Group();
  const parts = [
    { shape: new THREE.CylinderGeometry(0.07, 0.09, 0.03, 10), color: BRASS, at: [0, 0.015, 0] },
    { shape: new THREE.CylinderGeometry(0.018, 0.025, 0.12, 6), color: BRASS, at: [0, 0.09, 0] },
    { shape: new THREE.CylinderGeometry(0.05, 0.04, 0.025, 10), color: BRASS, at: [0, 0.16, 0] },
    {
      shape: new THREE.CylinderGeometry(0.028, 0.03, tall, 8),
      color: WAX,
      at: [0, 0.17 + tall / 2, 0],
    },
  ];
  group.add(paintedMesh(bake(parts)));
  const fire = flame(0.07, { halo: 0.7, beat });
  fire.position.y = 0.17 + tall + 0.01;
  group.add(fire);
  return group;
}

/* ---------- hanging lamps ----------
   A mosque lamp: a brass crown on three chains, a glass body lit from inside, a brass foot. It hangs from `drop`
   metres above its own bottom. glass: the colour the light comes through. */
export function hangingLamp({ drop = 2.5, glass = '#ffc46a', size = 1, beat = 0 } = {}) {
  const group = new THREE.Group();
  const parts = [];
  const crownHeight = 0.5 * size;
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * TAU;
    const lean = new THREE.Vector3(
      Math.cos(angle) * 0.16 * size,
      crownHeight,
      Math.sin(angle) * 0.16 * size,
    );
    parts.push({
      shape: new THREE.CylinderGeometry(0.008, 0.008, lean.length(), 4),
      color: IRON,
      at: [lean.x / 2, 0.42 * size + crownHeight / 2, lean.z / 2],
      turn: [-Math.atan2(lean.z, crownHeight), 0, Math.atan2(lean.x, crownHeight)],
    });
  }
  parts.push({
    shape: new THREE.CylinderGeometry(0.01, 0.01, drop - crownHeight - 0.42 * size, 4),
    color: IRON,
    at: [0, (drop + crownHeight + 0.42 * size) / 2, 0],
  });
  const body = [
    [0, 0.02],
    [0.05, 0.0],
    [0.1, 0.08],
    [0.2, 0.2],
    [0.24, 0.3],
    [0.18, 0.38],
    [0.16, 0.44],
  ].map(([radius, height]) => new THREE.Vector2(radius * size, height * size));
  parts.push({
    shape: new THREE.CylinderGeometry(0.17 * size, 0.15 * size, 0.04, 12),
    color: BRASS,
    at: [0, 0.44 * size, 0],
  });
  parts.push({
    shape: new THREE.SphereGeometry(0.035 * size, 8, 6),
    color: BRASS,
    at: [0, 0.92 * size, 0],
  });
  group.add(paintedMesh(bake(parts)));
  const lit = new THREE.Mesh(
    new THREE.LatheGeometry(body, 14),
    new THREE.MeshBasicMaterial({ color: mixColor(glass, '#ffffff', 0.25), fog: false }),
  );
  group.add(lit);
  const bands = paintedMesh(
    bake([
      {
        shape: new THREE.TorusGeometry(0.235 * size, 0.012, 4, 20),
        color: BRASS,
        at: [0, 0.27 * size, 0],
        turn: [Math.PI / 2, 0, 0],
      },
      {
        shape: new THREE.TorusGeometry(0.2 * size, 0.01, 4, 20),
        color: BRASS,
        at: [0, 0.18 * size, 0],
        turn: [Math.PI / 2, 0, 0],
      },
    ]),
  );
  group.add(bands);
  const halo = glow(glass, 1.6 * size, 0.6);
  halo.position.y = 0.25 * size;
  group.add(halo);
  group.userData.update = time => {
    halo.material.opacity =
      0.55 + Math.sin(time * 7 + beat) * 0.06 + Math.sin(time * 19 + beat) * 0.04;
    group.rotation.z = Math.sin(time * 0.5 + beat) * 0.012;
  };
  return group;
}

/* ---------- torches and braziers ---------- */
// an iron ring on the wall holding a burning torch that leans out into the room (+z)
export function wallTorch(beat = 0) {
  const group = new THREE.Group();
  const parts = [
    { shape: new THREE.BoxGeometry(0.12, 0.3, 0.04), color: IRON, at: [0, -0.05, 0.02] },
    {
      shape: new THREE.CylinderGeometry(0.015, 0.015, 0.28, 5),
      color: IRON,
      at: [0, -0.04, 0.16],
      turn: [Math.PI / 2, 0, 0],
    },
    {
      shape: new THREE.TorusGeometry(0.06, 0.014, 4, 10),
      color: IRON,
      at: [0, 0, 0.28],
      turn: [Math.PI / 2, 0, 0],
    },
    {
      shape: new THREE.CylinderGeometry(0.045, 0.03, 0.6, 6),
      color: WOOD,
      at: [0, 0.05, 0.3],
      turn: [0.25, 0, 0],
    },
    {
      shape: new THREE.CylinderGeometry(0.07, 0.05, 0.14, 7),
      color: '#2a1a10',
      at: [0, 0.33, 0.37],
      turn: [0.25, 0, 0],
    },
  ];
  group.add(paintedMesh(bake(parts)));
  const fire = flame(0.38, { color: '#ff9a3a', halo: 2.6, beat });
  fire.position.set(0, 0.38, 0.39);
  group.add(fire);
  return group;
}

// a bowl of coals on three legs, burning
export function brazier(beat = 0) {
  const group = new THREE.Group();
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * TAU;
    parts.push({
      shape: limb(
        [
          [0, 0.025, 0.025],
          [0.75, 0.02, 0.02],
          [0.85, 0.04, 0.04],
        ],
        5,
      ),
      color: BRASS,
      at: [Math.cos(angle) * 0.22, 0.85, Math.sin(angle) * 0.22],
      turn: [Math.sin(angle) * 0.25, 0, -Math.cos(angle) * 0.25],
    });
  }
  const bowl = [
    [0.05, 0],
    [0.3, 0.06],
    [0.42, 0.22],
    [0.44, 0.26],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  parts.push({ shape: new THREE.LatheGeometry(bowl, 14), color: BRASS, at: [0, 0.78, 0] });
  parts.push({
    shape: new THREE.CylinderGeometry(0.4, 0.4, 0.04, 14),
    color: '#3a1a10',
    at: [0, 1.0, 0],
  });
  group.add(paintedMesh(bake(parts)));
  const fire = flame(0.5, { color: '#ff8a32', halo: 3, beat });
  fire.position.y = 1.0;
  fire.scale.x = 1.6;
  group.add(fire);
  return group;
}

/* ---------- shafts of light and dust ----------
   A shaft of light from a window: a glowing sheet, `width` wide, leaning from the window at `from` toward `to` (both
   [x, y, z]). It turns around its own length to face the camera, so it never shows its edge. */
let shaftTexture = null;
export function lightShaft(from, to, { width = 1.6, color = '#ffe0a0', strength = 0.22 } = {}) {
  if (!shaftTexture) shaftTexture = paintedTexture(64, 128, paintShaft);
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const length = start.distanceTo(end);
  const material = new THREE.MeshBasicMaterial({
    map: shaftTexture,
    color,
    transparent: true,
    opacity: strength,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const group = new THREE.Group();
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, length), material);
  sheet.position.y = -length / 2;
  const eye = new THREE.Vector3();
  sheet.onBeforeRender = (renderer, scene, camera) => {
    eye.setFromMatrixPosition(camera.matrixWorld);
    group.worldToLocal(eye);
    sheet.rotation.y = Math.atan2(eye.x, eye.z);
    sheet.updateMatrixWorld();
  };
  group.add(sheet);
  group.position.copy(start);
  // the sheets hang down (-y) from the window; turn them so that down points at `to`
  group.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, -1, 0),
    end.clone().sub(start).normalize(),
  );
  return group;
}

/* Motes of dust that drift slowly in a box of air ([x, y, z] of its middle, [width, height, depth]), catching the
   light. */
export function dust(middle, size, { count = 90, color = '#fff0c8', seed = 3 } = {}) {
  const random = rng(seed);
  const homes = [];
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    homes.push([random() - 0.5, random() - 0.5, random() - 0.5, random() * TAU]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    map: getGlowTexture(),
    color,
    size: 0.05,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const motes = new THREE.Points(geometry, material);
  motes.position.set(...middle);
  motes.frustumCulled = false;
  motes.userData.update = time => {
    homes.forEach(([x, y, z, phase], i) => {
      const drift = time * 0.04 + phase;
      positions[i * 3] = (x + Math.sin(drift * 1.3) * 0.08) * size[0];
      positions[i * 3 + 1] = (((y + 0.5 + time * 0.006) % 1) - 0.5) * size[1];
      positions[i * 3 + 2] = (z + Math.cos(drift) * 0.08) * size[2];
    });
    geometry.attributes.position.needsUpdate = true;
  };
  motes.userData.update(0);
  return motes;
}
