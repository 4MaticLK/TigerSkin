/* Things of feasts, camps and streets: banners on poles that wave, lanterns on posts, and the king's great tent.
   A lantern glows by itself, with a soft halo, but casts no light of its own: the lighting of nights is done elsewhere. */
import * as THREE from 'three';
import { TAU } from '../../engine/core.js';
import { bake, clothMaterial, mixColor, paintedMesh } from '../shapes.js';
import { makePennant, stripedCloth } from './camp.js';
import { GOLD, WOOD } from './masonry.js';

const IRON = '#2e2824';
const CREAM = '#efe4cc';
const FLAME = '#ffc46a';

/* ---------- a banner ---------- */
// a tall pole with a swallow-tailed flag, as the map paints it: the flag flies toward the map's right
export function makeBanner(prop) {
  const color = prop.col || '#8e2b22';
  const banner = new THREE.Group();
  const height = 5.2;
  banner.add(
    paintedMesh(
      bake([
        {
          shape: new THREE.CylinderGeometry(0.06, 0.08, height, 6),
          color: WOOD,
          at: [0, height / 2, 0],
        },
        { shape: new THREE.SphereGeometry(0.13, 8, 6), color: GOLD, at: [0, height + 0.08, 0] },
        { shape: new THREE.CylinderGeometry(0.2, 0.26, 0.3, 8), color: IRON, at: [0, 0.15, 0] },
      ]),
    ),
  );
  const flag = makeFlag(color, 2.5, 1.1);
  flag.position.y = height - 0.65;
  banner.add(flag);
  // a seeded turn, so that a row of banners does not wave as one
  const phase = (prop.x * 0.37 + prop.y * 0.11) % TAU;
  const points = flag.geometry.attributes.position;
  const rest = Float32Array.from(points.array);
  banner.userData.update = time => {
    for (let i = 0; i < points.count; i++) {
      const along = rest[i * 3];
      const wave =
        Math.sin(along * 2.4 - time * 5 + phase) + 0.4 * Math.sin(along * 5.1 - time * 8.3 + phase);
      points.setZ(i, wave * 0.13 * along);
      points.setY(i, rest[i * 3 + 1] - along * along * 0.03 * (1.2 + Math.sin(time * 1.3 + phase)));
    }
    points.needsUpdate = true;
    flag.geometry.computeVertexNormals();
  };
  return banner;
}

// a cloth from the pole outward along +x, a gold band at the hoist and a notched tail
function makeFlag(color, length, width) {
  const cloth = new THREE.PlaneGeometry(length, width, 14, 4);
  cloth.translate(length / 2, 0, 0);
  const points = cloth.attributes.position;
  const colors = new Float32Array(points.count * 3);
  const main = new THREE.Color(color);
  const band = new THREE.Color(GOLD);
  for (let i = 0; i < points.count; i++) {
    const along = points.getX(i) / length;
    const across = points.getY(i) / (width / 2); // -1 to 1
    const notch = Math.max(0, along - 0.7) / 0.3; // 0 to 1 over the last third
    points.setX(i, points.getX(i) - notch * (1 - Math.abs(across)) * length * 0.28);
    const paint = along < 0.08 ? band : main;
    colors.set([paint.r, paint.g, paint.b], i * 3);
  }
  cloth.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  cloth.computeVertexNormals();
  return new THREE.Mesh(cloth, clothMaterial);
}

/* ---------- a lantern ---------- */
let haloTexture = null;

// a soft round glow, painted once
export function getHaloTexture() {
  if (haloTexture) return haloTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, 'rgba(255,220,150,1)');
  glow.addColorStop(0.3, 'rgba(255,170,80,0.45)');
  glow.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 64, 64);
  haloTexture = new THREE.CanvasTexture(canvas);
  return haloTexture;
}

// a post with an arm, and a pierced brass lamp hanging from it; at night the halo is large and bright
export function makeLantern(prop, palette, place) {
  const isNight = palette.mood === 'night' || place?.land?.view?.sky === 'night';
  const lantern = new THREE.Group();
  const lampAt = [0.55, 2.35, 0];
  lantern.add(
    paintedMesh(
      bake([
        { shape: new THREE.CylinderGeometry(0.07, 0.1, 2.9, 6), color: IRON, at: [0, 1.45, 0] },
        { shape: new THREE.CylinderGeometry(0.2, 0.26, 0.35, 8), color: IRON, at: [0, 0.17, 0] },
        { shape: new THREE.BoxGeometry(0.75, 0.06, 0.06), color: IRON, at: [0.3, 2.85, 0] },
        { shape: new THREE.CylinderGeometry(0.01, 0.01, 0.3, 4), color: IRON, at: [0.55, 2.7, 0] },
        { shape: new THREE.ConeGeometry(0.24, 0.3, 6), color: GOLD, at: [0.55, 2.6, 0] },
        { shape: new THREE.CylinderGeometry(0.2, 0.15, 0.08, 6), color: GOLD, at: [0.55, 2.13, 0] },
      ]),
    ),
  );
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.14, 0.38, 6),
    new THREE.MeshBasicMaterial({ color: isNight ? FLAME : mixColor(FLAME, '#8a6a4a', 0.4) }),
  );
  glass.position.set(...lampAt);
  lantern.add(glass);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getHaloTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: isNight ? 0.85 : 0.18,
    }),
  );
  const haloSize = isNight ? 2.6 : 1.0;
  halo.scale.setScalar(haloSize);
  halo.position.set(...lampAt);
  lantern.add(halo);
  const phase = prop.x * 0.13;
  lantern.userData.update = time => {
    const flicker = 1 + Math.sin(time * 9 + phase) * 0.05 + Math.sin(time * 23 + phase) * 0.03;
    halo.scale.setScalar(haloSize * flicker);
  };
  return lantern;
}

/* ---------- the king's great tent ---------- */
// a great round tent in two colours, tall walls and a high pointed roof, its door toward the bottom of the map
export function makeBigTent(prop) {
  const color = prop.col || '#2f6a4a';
  const tent = new THREE.Group();
  const scale = 2.7; // the hunting tent of camp.js, made this many times larger: the map's 74 px circle
  const walls = stripedCloth(
    [
      [0, 2.5],
      [1.1, 2.42],
      [1.5, 2.38],
    ],
    CREAM,
    color,
    [4, 5],
  );
  const roof = stripedCloth(
    [
      [1.45, 2.7],
      [2.0, 1.9],
      [2.8, 0.95],
      [3.6, 0.1],
    ],
    color,
    CREAM,
  );
  for (const cloth of [walls, roof]) {
    const mesh = new THREE.Mesh(cloth, clothMaterial);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.scale.setScalar(scale);
    tent.add(mesh);
  }
  const trim = [];
  for (let side = 0; side < 16; side++) {
    const angle = (side / 16) * TAU;
    trim.push({
      shape: new THREE.ConeGeometry(0.5, 0.42, 4),
      color: side % 2 ? GOLD : mixColor(color, '#000000', 0.25),
      at: [Math.cos(angle) * 2.66, 1.34, Math.sin(angle) * 2.66],
      turn: [Math.PI, -angle + Math.PI / 4, 0],
      size: [0.7, 1, 0.7],
    });
  }
  trim.push({
    shape: new THREE.CylinderGeometry(2.3, 2.4, 1.45, 16),
    color: mixColor(color, '#120a08', 0.8),
    at: [0, 0.72, 0],
  });
  trim.push({
    shape: new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6),
    color: WOOD,
    at: [0, 3.9, 0],
  });
  trim.push({ shape: new THREE.SphereGeometry(0.1, 8, 6), color: GOLD, at: [0, 4.28, 0] });
  const decoration = paintedMesh(bake(trim));
  decoration.scale.setScalar(scale);
  tent.add(decoration);
  tent.add(makePennant(color, 4.2 * scale));
  return tent;
}

export const FESTIVAL_PROPS = { banner: makeBanner, lantern: makeLantern, bigtent: makeBigTent };
