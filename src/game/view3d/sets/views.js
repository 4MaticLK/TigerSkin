/* What is seen through the arches and windows of a room: a painted panorama far behind it (sky, hills, a city, the sea,
   the moon), and a strip of real garden close outside (grass, cypresses, orange trees), so the view moves as the
   camera turns. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { bake, mixColor, paintedMesh } from '../shapes.js';
import { brushStrokes, paintedTexture, surfacePlane } from './patterns.js';

/* The kinds of view. Colours top to bottom: sky, the horizon, the far hills; then what stands before them.
   lightAt is the place of the sun or moon in the painting: its share from the right and from the top. */
export const VIEWS = {
  arabia: {
    lightAt: [0.68, 0.3],
    skyTop: '#9fb8c8',
    horizon: '#f6d9a2',
    hills: '#c9a77c',
    city: '#d8c098',
    trees: '#5c7a3a',
    sun: '#fff1c4',
  },
  india: {
    lightAt: [0.68, 0.3],
    skyTop: '#a9c8c0',
    horizon: '#eef0cf',
    hills: '#8fae8a',
    city: '#e8e0c8',
    trees: '#3f6e3a',
    sun: '#fffbe0',
  },
  sea: {
    lightAt: [0.68, 0.3],
    skyTop: '#86b6dc',
    horizon: '#f4f4e6',
    hills: '#9cb0c0',
    sea: '#3a86aa',
    trees: '#5c7a4a',
    sun: '#ffffff',
  },
  gulan: {
    lightAt: [0.68, 0.3],
    skyTop: '#8fb0d0',
    horizon: '#f3e4c4',
    hills: '#a8a090',
    sea: '#3f7896',
    city: '#e6d2aa',
    trees: '#4f7040',
  },
  night: {
    lightAt: [0.46, 0.5],
    skyTop: '#0e1428',
    horizon: '#2a3352',
    hills: '#1a2034',
    city: '#26283a',
    trees: '#121a1c',
    moon: '#f4f0dc',
  },
  seaNight: {
    lightAt: [0.4, 0.5],
    skyTop: '#0c1226',
    horizon: '#2c3a5c',
    hills: '#161c30',
    sea: '#18284a',
    trees: '#10161c',
    moon: '#f4f0dc',
  },
};

const PANORAMA_RADIUS = 42;

/* The far painting, on the inside of a wide band round the stage behind z = 0. */
export function panorama(kind) {
  const look = VIEWS[kind];
  const texture = paintedTexture(1024, 512, (ctx, width, height) =>
    paintView(ctx, width, height, look),
  );
  texture.wrapS = THREE.ClampToEdgeWrapping;
  const band = new THREE.CylinderGeometry(
    PANORAMA_RADIUS,
    PANORAMA_RADIUS,
    44,
    40,
    1,
    true,
    Math.PI * 0.6,
    Math.PI * 0.8,
  );
  const mesh = new THREE.Mesh(
    band,
    new THREE.MeshBasicMaterial({
      map: texture,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  mesh.position.y = 7.3; // so the painted horizon (62% down the picture) is at eye height
  mesh.renderOrder = -1;
  return mesh;
}

function paintView(ctx, width, height, look) {
  const random = rng(17);
  const horizonY = height * 0.62;
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  sky.addColorStop(0, look.skyTop);
  sky.addColorStop(1, look.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  if (look.moon) paintStars(ctx, width, horizonY, random);
  paintClouds(ctx, width, horizonY, look, random);
  const light = look.sun || look.moon;
  if (light) {
    const glowSize = look.moon ? 26 : 60;
    const halo = ctx.createRadialGradient(
      width * look.lightAt[0],
      height * look.lightAt[1],
      0,
      width * look.lightAt[0],
      height * look.lightAt[1],
      glowSize * 3,
    );
    halo.addColorStop(0, light);
    halo.addColorStop(0.2, mixColor(light, look.horizon, 0.4));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
    if (look.moon) {
      ctx.fillStyle = look.moon;
      ctx.beginPath();
      ctx.arc(width * look.lightAt[0], height * look.lightAt[1], 14, 0, TAU);
      ctx.fill();
    }
  }
  paintHills(ctx, width, horizonY, look.hills, random);
  if (look.sea) paintSea(ctx, width, height, horizonY, look);
  if (look.city && look.sea) {
    // the strip of shore the harbour city stands on
    ctx.fillStyle = mixColor(look.city, '#4a3a2a', 0.35);
    ctx.fillRect(0, horizonY - 3, width, 9);
  }
  if (look.city) paintCity(ctx, width, horizonY, look.city, random);
  if (look.sea) paintSails(ctx, width, horizonY, look, random);
  else paintTreeLine(ctx, width, height, horizonY, look.trees, random);
  brushStrokes(ctx, width, height, look.horizon, { count: 260, length: 30, strength: 0.05 });
}

function paintStars(ctx, width, bottom, random) {
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 160; i++) {
    ctx.globalAlpha = 0.3 + random() * 0.6;
    ctx.fillRect(random() * width, random() * bottom * 0.9, 1.5, 1.5);
  }
  ctx.globalAlpha = 1;
}

function paintClouds(ctx, width, bottom, look, random) {
  ctx.fillStyle = mixColor(look.horizon, '#ffffff', look.moon ? 0.05 : 0.5);
  for (let i = 0; i < 9; i++) {
    const x = random() * width;
    const y = bottom * (0.2 + random() * 0.55);
    ctx.globalAlpha = look.moon ? 0.12 : 0.35;
    for (let puff = 0; puff < 5; puff++) {
      ctx.beginPath();
      ctx.ellipse(
        x + puff * 22 - 44,
        y + (random() - 0.5) * 6,
        30 + random() * 20,
        7 + random() * 4,
        0,
        0,
        TAU,
      );
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function paintHills(ctx, width, horizonY, color, random) {
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer ? color : mixColor(color, '#ffffff', 0.3);
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= width; x += 16) {
      const rise =
        Math.sin(x * 0.006 + layer * 2) * 18 + Math.sin(x * 0.021 + layer) * 8 + random() * 3;
      ctx.lineTo(x, horizonY - 22 - layer * -10 - rise);
    }
    ctx.lineTo(width, horizonY);
    ctx.fill();
  }
}

function paintSea(ctx, width, height, horizonY, look) {
  const water = ctx.createLinearGradient(0, horizonY, 0, height);
  water.addColorStop(0, mixColor(look.sea, look.horizon, 0.4));
  water.addColorStop(1, look.sea);
  ctx.fillStyle = water;
  ctx.fillRect(0, horizonY - 4, width, height - horizonY + 4);
  const glint = look.moon || look.sun;
  ctx.strokeStyle = glint;
  for (let i = 0; i < 70; i++) {
    const y = horizonY + 4 + ((i * 37) % (height - horizonY));
    const nearMoon = Math.abs(((i * 131) % width) - width * look.lightAt[0]) < 90;
    ctx.globalAlpha = nearMoon ? 0.5 : 0.12;
    ctx.lineWidth = 1.5;
    const x = nearMoon ? width * look.lightAt[0] + (((i * 53) % 160) - 80) : (i * 131) % width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 14 + (i % 5) * 4, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// domes, towers and flat roofs, standing on the horizon; at night some windows are lit
function paintCity(ctx, width, horizonY, color, random) {
  const shade = mixColor(color, '#000000', 0.18);
  for (let x = 30; x < width - 30; x += 40 + random() * 50) {
    const tall = 18 + random() * 40;
    ctx.fillStyle = random() < 0.5 ? color : shade;
    ctx.fillRect(x, horizonY - tall, 34, tall + 4);
    if (random() < 0.4) {
      ctx.beginPath();
      ctx.ellipse(x + 17, horizonY - tall, 15, 18, 0, Math.PI, 0);
      ctx.fill();
    }
    if (random() < 0.25) {
      ctx.fillRect(x + 28, horizonY - tall - 40, 6, 40);
      ctx.beginPath();
      ctx.moveTo(x + 26, horizonY - tall - 40);
      ctx.lineTo(x + 31, horizonY - tall - 52);
      ctx.lineTo(x + 36, horizonY - tall - 40);
      ctx.fill();
    }
  }
}

// ships far out, with a lantern at night
function paintSails(ctx, width, horizonY, look, random) {
  const sail = look.moon ? mixColor(look.sea, '#000000', 0.45) : '#fff6e0';
  for (let i = 0; i < 7; i++) {
    const x = (i + 0.2 + random() * 0.6) * (width / 7);
    const size = 10 + random() * 14;
    const y = horizonY + size * 0.5;
    ctx.fillStyle = mixColor(look.sea, '#1a0e08', 0.6);
    ctx.fillRect(x - size * 0.6, y, size * 1.2, size * 0.2);
    ctx.fillStyle = sail;
    ctx.beginPath();
    ctx.moveTo(x, y - size * 1.6);
    ctx.quadraticCurveTo(x + size * 0.9, y - size * 0.7, x + size * 0.6, y - 1);
    ctx.lineTo(x, y - 1);
    ctx.fill();
    if (!look.moon) continue;
    ctx.fillStyle = '#ffc870';
    ctx.fillRect(x - size * 0.5, y - 3, 3, 3);
  }
}

function paintTreeLine(ctx, width, height, horizonY, color, random) {
  for (let x = 0; x < width; x += 10 + random() * 26) {
    const isCypress = random() < 0.45;
    ctx.fillStyle = mixColor(color, '#000000', random() * 0.25);
    ctx.beginPath();
    if (isCypress) {
      const tall = 40 + random() * 40;
      ctx.ellipse(x, horizonY + 10 - tall / 2, 7, tall / 2, 0, 0, TAU);
    } else {
      ctx.ellipse(x, horizonY + 6, 18 + random() * 14, 14 + random() * 8, 0, 0, TAU);
    }
    ctx.fill();
  }
  ctx.fillStyle = mixColor(color, '#000000', 0.2);
  ctx.fillRect(0, horizonY + 12, width, height);
}

/* ---------- the garden close outside ----------
   Grass (or paving) from z = from back to z = to, with `trees` cypresses and round trees in it; kind names a VIEWS entry. */
export function nearGarden(
  kind,
  { from = -9, to = -30, left = -26, right = 26, seed = 5, isPaved = false, trees = 26 } = {},
) {
  const look = VIEWS[kind];
  const random = rng(seed);
  const group = new THREE.Group();
  const groundColor = isPaved
    ? mixColor(look.horizon, '#8a7a68', 0.6)
    : mixColor(look.trees, '#c8b878', 0.35);
  const ground = surfacePlane(
    right - left,
    from - to,
    paintedTexture(
      256,
      256,
      (ctx, width, height) => {
        ctx.fillStyle = groundColor;
        ctx.fillRect(0, 0, width, height);
        brushStrokes(ctx, width, height, groundColor, {
          count: 500,
          length: 16,
          strength: 0.14,
          seed,
        });
      },
      { repeat: [6, 3] },
    ),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((left + right) / 2, -0.02, (from + to) / 2);
  group.add(ground);
  const parts = [];
  for (let i = 0; i < trees; i++) {
    const x = left + random() * (right - left);
    const z = from - 2 - random() * (from - to - 4);
    const green = mixColor(look.trees, '#000000', random() * 0.3);
    if (random() < 0.55) {
      const tall = 4 + random() * 4;
      parts.push({
        shape: new THREE.ConeGeometry(0.7, tall, 8),
        color: green,
        at: [x, tall / 2 + 0.3, z],
        size: [1, 1, 1],
      });
      parts.push({
        shape: new THREE.SphereGeometry(0.7, 8, 6),
        color: green,
        at: [x, 0.9, z],
        size: [1, 1.4, 1],
      });
    } else {
      const crown = 1.2 + random() * 0.8;
      parts.push({
        shape: new THREE.CylinderGeometry(0.1, 0.14, 1.6, 6),
        color: '#5a3f28',
        at: [x, 0.8, z],
      });
      parts.push({
        shape: new THREE.IcosahedronGeometry(crown, 1),
        color: green,
        at: [x, 1.6 + crown * 0.8, z],
      });
      if (kind !== 'night' && kind !== 'seaNight') {
        for (let fruit = 0; fruit < 5; fruit++) {
          const angle = random() * TAU;
          parts.push({
            shape: new THREE.SphereGeometry(0.09, 6, 4),
            color: '#e8902a',
            at: [
              x + Math.cos(angle) * crown * 0.9,
              1.6 + crown * (0.5 + random() * 0.6),
              z + Math.sin(angle) * crown * 0.9,
            ],
          });
        }
      }
    }
  }
  if (parts.length) group.add(paintedMesh(bake(parts)));
  return group;
}

/* The whole view out of a room: the panorama, the garden close outside (from z = from backward), and a haze of the
   horizon's colour instead of the room's dark air, so the garden does not fade into brown. */
export function openView(set, kind, gardenOptions = {}) {
  set.scene.add(panorama(kind));
  set.scene.add(nearGarden(kind, gardenOptions));
  set.scene.fog = new THREE.Fog(VIEWS[kind].horizon, 30, 90);
}
