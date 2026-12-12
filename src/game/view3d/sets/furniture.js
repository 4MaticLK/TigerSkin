/* Furniture and things in rooms: thrones, cushions, low tables, couches and beds,
   folding screens, curtains, carpets, fruit and ewers. Each maker returns a model standing on y = 0 at its own middle,
   facing +z (toward the camera), unless it says otherwise. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { bake, clothMaterial, limb, mixColor, paintedMesh } from '../shapes.js';
import { archOutline } from './arches.js';
import { paintCarpet, paintLattice, paintedTexture, surfaceMaterial } from './patterns.js';

const GOLD = '#d9a441';
const WOOD = '#6a4a30';

/* ---------- seats ---------- */
/* A throne: a broad seat with a high back shaped like a pointed arch, arm rests, gilt edges and a cushion.
   colors: { wood, cloth, gold } */
export function throne({
  wood = '#7a2a24',
  cloth = '#b8323a',
  gold = GOLD,
  backKind = 'pointed',
} = {}) {
  const backShape = new THREE.ExtrudeGeometry(
    new THREE.Shape(archOutline({ width: 1.3, spring: 1.4, kind: backKind })),
    { depth: 0.14, bevelEnabled: false },
  );
  const backFrame = new THREE.ExtrudeGeometry(
    new THREE.Shape(archOutline({ width: 1.5, spring: 1.4, kind: backKind })),
    { depth: 0.1, bevelEnabled: false },
  );
  const parts = [
    { shape: new THREE.BoxGeometry(1.5, 0.5, 1.0), color: wood, at: [0, 0.25, 0] },
    { shape: new THREE.BoxGeometry(1.6, 0.08, 1.1), color: gold, at: [0, 0.52, 0] },
    { shape: new THREE.BoxGeometry(1.3, 0.16, 0.85), color: cloth, at: [0, 0.62, 0.04] },
    { shape: backFrame, color: gold, at: [0, 0.5, -0.55] },
    { shape: backShape, color: cloth, at: [0, 0.6, -0.47], size: [0.86, 0.9, 1] },
  ];
  for (const side of [-1, 1]) {
    parts.push({
      shape: new THREE.BoxGeometry(0.14, 0.4, 0.9),
      color: wood,
      at: [side * 0.72, 0.75, 0],
    });
    parts.push({
      shape: new THREE.SphereGeometry(0.11, 8, 6),
      color: gold,
      at: [side * 0.72, 0.98, 0.42],
    });
    parts.push({
      shape: new THREE.CylinderGeometry(0.08, 0.1, 0.5, 6),
      color: gold,
      at: [side * 0.68, 0.25, 0.45],
    });
  }
  parts.push({ shape: new THREE.SphereGeometry(0.12, 8, 6), color: gold, at: [0, 2.45, -0.5] });
  return paintedMesh(bake(parts));
}

// a fat square cushion with a tassel at each corner, `size` metres across
export function cushionParts(x, z, color, { size = 0.6, y = 0, turn = 0 } = {}) {
  const parts = [
    {
      shape: new THREE.SphereGeometry(size / 2, 12, 8),
      color,
      at: [x, y + size * 0.16, z],
      size: [1, 0.36, 1],
      turn: [0, turn + Math.PI / 4, 0],
    },
  ];
  for (let corner = 0; corner < 4; corner++) {
    const angle = turn + (corner / 4) * TAU;
    parts.push({
      shape: new THREE.SphereGeometry(0.035, 5, 4),
      color: GOLD,
      at: [x + Math.cos(angle) * size * 0.5, y + size * 0.1, z + Math.sin(angle) * size * 0.5],
    });
  }
  return parts;
}

// a long round bolster lying along x
export function bolsterParts(x, y, z, length, color) {
  return [
    {
      shape: new THREE.CylinderGeometry(0.16, 0.16, length, 12),
      color,
      at: [x, y, z],
      turn: [0, 0, Math.PI / 2],
    },
    {
      shape: new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12),
      color: GOLD,
      at: [x - length / 2, y, z],
      turn: [0, 0, Math.PI / 2],
    },
    {
      shape: new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12),
      color: GOLD,
      at: [x + length / 2, y, z],
      turn: [0, 0, Math.PI / 2],
    },
  ];
}

/* A couch (takht): a low wide platform on turned legs, a mattress, bolsters along the back and cushions.
   colors: { wood, cloth, cushions: [..] } */
export function couch({
  width = 2.6,
  depth = 1.0,
  wood = WOOD,
  cloth = '#8e2b3a',
  cushions = ['#2a6a6a', '#e0a040', '#c8607a'],
} = {}) {
  const parts = [
    { shape: new THREE.BoxGeometry(width, 0.14, depth), color: wood, at: [0, 0.32, 0] },
    {
      shape: new THREE.BoxGeometry(width + 0.06, 0.04, depth + 0.06),
      color: GOLD,
      at: [0, 0.4, 0],
    },
    {
      shape: new THREE.BoxGeometry(width - 0.1, 0.14, depth - 0.08),
      color: cloth,
      at: [0, 0.48, 0],
    },
  ];
  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) {
      parts.push({
        shape: new THREE.CylinderGeometry(0.06, 0.04, 0.26, 6),
        color: wood,
        at: [sideX * (width / 2 - 0.1), 0.13, sideZ * (depth / 2 - 0.1)],
      });
    }
  }
  parts.push(
    ...bolsterParts(0, 0.68, -depth / 2 + 0.18, width - 0.3, mixColor(cloth, '#000000', 0.2)),
  );
  cushions.forEach((color, i) => {
    const x = (i - (cushions.length - 1) / 2) * (width / cushions.length);
    parts.push(...cushionParts(x, -depth / 2 + 0.38, color, { size: 0.55, y: 0.52 }));
  });
  return paintedMesh(bake(parts));
}

/* A bed: a couch under a canopy on four slim posts, with curtains tied back at the front posts. */
export function canopyBed({
  width = 2.4,
  depth = 1.6,
  wood = WOOD,
  cloth = '#5a2a4a',
  curtain = '#c89aa8',
} = {}) {
  const bed = couch({
    width,
    depth,
    wood,
    cloth,
    cushions: [mixColor(curtain, '#ffffff', 0.3), curtain],
  });
  const parts = [];
  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) {
      parts.push({
        shape: new THREE.CylinderGeometry(0.045, 0.05, 2.5, 6),
        color: GOLD,
        at: [sideX * (width / 2), 1.25, sideZ * (depth / 2)],
      });
    }
  }
  parts.push({
    shape: new THREE.BoxGeometry(width + 0.3, 0.16, depth + 0.3),
    color: curtain,
    at: [0, 2.5, 0],
  });
  parts.push({
    shape: new THREE.ConeGeometry(Math.hypot(width, depth) * 0.55, 0.6, 4),
    color: mixColor(curtain, '#000000', 0.15),
    at: [0, 2.88, 0],
    turn: [0, Math.PI / 4, 0],
    size: [width / depth, 1, 1],
  });
  parts.push({ shape: new THREE.SphereGeometry(0.08, 8, 6), color: GOLD, at: [0, 3.2, 0] });
  // the curtains, gathered and tied back at each post
  for (const sideX of [-1, 1]) {
    for (const sideZ of [-1, 1]) {
      parts.push({
        shape: limb(
          [
            [0, 0.04, 0.28],
            [0.9, 0.08, 0.08],
            [1.5, 0.1, 0.16],
            [2.35, 0.14, 0.3],
          ],
          7,
        ),
        color: curtain,
        at: [sideX * (width / 2 + 0.05), 2.45, sideZ * (depth / 2)],
      });
    }
  }
  bed.add(paintedMesh(bake(parts)));
  return bed;
}

/* ---------- tables and vessels ---------- */
// a low eight-sided table on short legs, with whatever is set on it (parts on its top at y = 0)
export function lowTable({ radius = 0.45, wood = WOOD, top = [] } = {}) {
  const height = 0.36;
  const parts = [
    { shape: new THREE.CylinderGeometry(radius, radius, 0.05, 8), color: wood, at: [0, height, 0] },
    {
      shape: new THREE.CylinderGeometry(radius + 0.02, radius + 0.02, 0.02, 8),
      color: GOLD,
      at: [0, height + 0.03, 0],
    },
  ];
  for (let leg = 0; leg < 4; leg++) {
    const angle = (leg / 4) * TAU + Math.PI / 8;
    parts.push({
      shape: new THREE.CylinderGeometry(0.035, 0.03, height, 6),
      color: wood,
      at: [Math.cos(angle) * radius * 0.75, height / 2, Math.sin(angle) * radius * 0.75],
    });
  }
  for (const part of top) {
    parts.push({ ...part, at: [part.at[0], part.at[1] + height + 0.04, part.at[2]] });
  }
  return paintedMesh(bake(parts));
}

// a brass dish heaped with fruit: pomegranates, oranges, grapes
export function fruitParts(x, y, z, seed = 1) {
  const random = rng(seed);
  const parts = [
    { shape: new THREE.CylinderGeometry(0.22, 0.12, 0.07, 12), color: GOLD, at: [x, y + 0.035, z] },
  ];
  const fruitColors = ['#b8283a', '#e8902a', '#7a3a6a', '#d8b040', '#b8283a'];
  for (let i = 0; i < 9; i++) {
    const angle = random() * TAU;
    const reach = random() * 0.13;
    const isGrape = i % 3 === 2;
    parts.push({
      shape: new THREE.SphereGeometry(isGrape ? 0.035 : 0.065, 7, 5),
      color: fruitColors[i % fruitColors.length],
      at: [
        x + Math.cos(angle) * reach,
        y + 0.1 + (0.13 - reach) * 0.5,
        z + Math.sin(angle) * reach,
      ],
    });
  }
  return parts;
}

// a tall-necked ewer, `tall` metres high
export function ewerParts(x, y, z, color = GOLD, tall = 0.4) {
  const profile = [
    [0, 0],
    [0.09, 0],
    [0.12, 0.12],
    [0.1, 0.24],
    [0.04, 0.32],
    [0.035, 0.42],
    [0.06, 0.5],
  ].map(([radius, height]) => new THREE.Vector2(radius * (tall / 0.5), height * (tall / 0.5)));
  return [
    { shape: new THREE.LatheGeometry(profile, 10), color, at: [x, y, z] },
    {
      shape: new THREE.TorusGeometry(0.07 * (tall / 0.5), 0.012, 4, 8, Math.PI),
      color,
      at: [x - 0.1 * (tall / 0.5), y + 0.3 * (tall / 0.5), z],
      turn: [0, 0, Math.PI / 2],
    },
  ];
}

/* ---------- screens, curtains and carpets ---------- */
// a folding screen of `panels` lattice panels, set in a zigzag; frame and lattice colours
export function foldingScreen({
  panels = 4,
  width = 0.6,
  height = 1.9,
  frame = WOOD,
  lattice = '#8a5a34',
} = {}) {
  const group = new THREE.Group();
  const texture = paintedTexture(
    128,
    256,
    paintLattice({ color: lattice, kind: 'star', holes: 4 }),
  );
  const material = surfaceMaterial(texture, { isSeeThrough: true, sides: THREE.DoubleSide });
  const frameParts = [];
  let x = -((panels - 1) * width * 0.9) / 2;
  for (let panel = 0; panel < panels; panel++) {
    const turn = panel % 2 ? -0.45 : 0.45;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, height - 0.2), material);
    sheet.position.set(x, height / 2, 0);
    sheet.rotation.y = turn;
    sheet.castShadow = true;
    group.add(sheet);
    for (const side of [-1, 1]) {
      frameParts.push({
        shape: new THREE.BoxGeometry(0.05, height, 0.05),
        color: frame,
        at: [
          x + Math.cos(turn) * side * width * 0.5,
          height / 2,
          -Math.sin(turn) * side * width * 0.5,
        ],
      });
    }
    frameParts.push({
      shape: new THREE.BoxGeometry(width, 0.06, 0.05),
      color: frame,
      at: [x, height - 0.05, 0],
      turn: [0, turn, 0],
    });
    frameParts.push({
      shape: new THREE.BoxGeometry(width, 0.06, 0.05),
      color: frame,
      at: [x, 0.08, 0],
      turn: [0, turn, 0],
    });
    x += width * 0.9;
  }
  group.add(paintedMesh(bake(frameParts)));
  return group;
}

/* A hanging curtain `width` x `height`, gathered in folds, swaying gently. It hangs from its top edge at y = height,
   in the x-y plane. colour and a darker shade for the folds. `drawn` (0 to 1) gathers it toward its left side. */
export function curtain({
  width = 3,
  height = 4,
  color = '#8e2b3a',
  folds = 9,
  sway = 0.04,
  drawn = 0,
  beat = 0,
} = {}) {
  const across = 36;
  const down = 10;
  const geometry = new THREE.PlaneGeometry(width, height, across, down);
  geometry.translate(0, height / 2, 0);
  const points = geometry.attributes.position;
  const rest = Float32Array.from(points.array);
  const colors = new Float32Array(points.count * 3);
  const paint = new THREE.Color();
  for (let i = 0; i < points.count; i++) {
    const along = (rest[i * 3] + width / 2) / width;
    const fold = Math.sin(along * folds * TAU);
    paint.set(mixColor(color, '#1a0a08', 0.25 - fold * 0.25));
    colors.set([paint.r, paint.g, paint.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, clothMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const gather = 1 - drawn * 0.7;
  mesh.userData.update = time => {
    for (let i = 0; i < points.count; i++) {
      const x = rest[i * 3];
      const y = rest[i * 3 + 1];
      const along = (x + width / 2) / width;
      const hang = 1 - y / height; // 0 at the rod, 1 at the hem
      const fold = Math.sin(along * folds * TAU) * 0.09;
      const wave = Math.sin(time * 0.9 + along * 5 + beat) * sway * hang;
      points.setXYZ(i, -width / 2 + along * width * gather, y, fold + wave);
    }
    points.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  mesh.userData.update(0);
  return mesh;
}

// a carpet `width` x `length` lying on the floor, its long side across the stage (x)
export function carpet(width, length, colors, seed = 1) {
  const pixels = 512;
  const texture = paintedTexture(
    pixels,
    Math.round((pixels * length) / width),
    paintCarpet(colors, seed),
  );
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.02, length), surfaceMaterial(texture));
  mesh.position.y = 0.01;
  mesh.receiveShadow = true;
  return mesh;
}

// a little low writing desk with a scroll, an ink pot and a pen
export function writingDesk({ wood = WOOD } = {}) {
  const parts = [
    {
      shape: new THREE.BoxGeometry(0.9, 0.05, 0.5),
      color: wood,
      at: [0, 0.32, 0],
      turn: [0.15, 0, 0],
    },
    { shape: new THREE.BoxGeometry(0.08, 0.3, 0.4), color: wood, at: [-0.38, 0.15, 0] },
    { shape: new THREE.BoxGeometry(0.08, 0.3, 0.4), color: wood, at: [0.38, 0.15, 0] },
    {
      shape: new THREE.BoxGeometry(0.45, 0.01, 0.3),
      color: '#efe2c2',
      at: [-0.05, 0.36, 0.02],
      turn: [0.15, 0, 0],
    },
    {
      shape: new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8),
      color: '#e6d6b0',
      at: [-0.05, 0.37, -0.15],
      turn: [0, 0, Math.PI / 2],
    },
    {
      shape: new THREE.CylinderGeometry(0.04, 0.05, 0.06, 8),
      color: '#1a1a2a',
      at: [0.3, 0.37, 0.05],
    },
    {
      shape: new THREE.CylinderGeometry(0.004, 0.004, 0.22, 4),
      color: '#c8b088',
      at: [0.27, 0.43, 0.05],
      turn: [0, 0, 0.5],
    },
  ];
  return paintedMesh(bake(parts));
}

// scrolls and books on a shelf in a niche, as parts: the shelf from x - width/2 to x + width/2 at height y
export function shelfParts(x, y, z, width, seed = 1) {
  const random = rng(seed);
  const parts = [{ shape: new THREE.BoxGeometry(width, 0.04, 0.35), color: WOOD, at: [x, y, z] }];
  let along = x - width / 2 + 0.06;
  while (along < x + width / 2 - 0.12) {
    const isScroll = random() < 0.5;
    const color = isScroll
      ? '#e8d8b0'
      : ['#7a2a2a', '#2a4a6a', '#5a6a2a', '#6a4a2a'][Math.floor(random() * 4)];
    if (isScroll) {
      parts.push({
        shape: new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6),
        color,
        at: [along + 0.04, y + 0.06, z],
        turn: [Math.PI / 2, 0, 0],
      });
      along += 0.09;
    } else {
      const tall = 0.18 + random() * 0.1;
      parts.push({
        shape: new THREE.BoxGeometry(0.06, tall, 0.24),
        color,
        at: [along + 0.03, y + tall / 2 + 0.02, z],
        turn: [0, 0, (random() - 0.5) * 0.2],
      });
      along += 0.07;
    }
  }
  return parts;
}
