/* Halls by the sea. Pridon's hall at Mulghazanzar, white and grey stone in the Georgian manner: horseshoe arches open on
   a terrace and the sea, stout columns with cube capitals, and a darbazi ceiling, rings of timber stepping in to a smoke
   hole that lets down a shaft of daylight. And the court of King Melik Surkhavi at Gulansharo, the king of the seas: an
   open court of turquoise tiles round a pool, a great iwan with a stepped half-dome behind it. */
import * as THREE from 'three';
import { TAU } from '../../engine/core.js';
import { mixColor } from '../shapes.js';
import { arcade, archFrame, wallParts } from './arches.js';
import { carpet, ewerParts, fruitParts, throne } from './furniture.js';
import { dust, lightShaft } from './lights.js';
import { paintSlabs, paintStarTiles, paintedTexture, surfacePlane } from './patterns.js';
import { roomMesh } from './roomPaint.js';
import { bandParts, columnParts, corniceParts, daisParts, roomShell } from './roomParts.js';
import { dado, hangLamps, sideWallParts } from './staging.js';
import { openView, panorama } from './views.js';

/* ---------- Pridon's hall ---------- */
function pridonHall(set) {
  const colors = {
    wall: '#efece2',
    frame: '#a8a294',
    reveal: '#bdb6a6',
    niche: '#8a8578',
    column: '#e6e2d6',
    trim: '#9a9284',
    timber: '#6a4c34',
  };
  set.indoors({
    air: '#222630',
    skylight: '#eef4f8',
    groundlight: '#5a5448',
    strength: 2.3,
    key: { color: '#fff6e6', strength: 2.7, from: [-6, 13, 10] },
  });
  const back = -7;
  const arches = arcade({ count: 3, pitch: 5.2, width: 3.4, spring: 2.9, kind: 'horseshoe' });
  const parts = wallParts({
    wall: { left: -12, right: 12, height: 6.2, thickness: 0.8 },
    openings: arches,
    colors,
    at: [0, 0, back],
    band: 0.22,
  });
  for (const pier of [-2.6, 2.6, -7.8, 7.8]) {
    parts.push(
      ...columnParts({
        x: pier,
        z: back + 0.45,
        height: 4.6,
        radius: 0.3,
        manner: 'georgian',
        color: colors.column,
        trim: colors.trim,
      }),
    );
  }
  parts.push(...braidBand(-12, 12, 5.6, back, colors.trim));
  for (const side of [-1, 1]) {
    const niches = arcade({
      count: 3,
      pitch: 4.6,
      width: 1.4,
      spring: 2.6,
      kind: 'round',
      sill: 1.2,
    });
    parts.push(
      ...sideWallParts({ side, wallX: 12, from: back, to: 12, height: 6.2, niches, colors }),
    );
  }
  parts.push(...darbaziCeiling(0, -1.5, 6.2, back, colors.timber));
  // the feast table behind the stage, with jugs, drinking horns and fruit
  parts.push({
    shape: new THREE.BoxGeometry(6.4, 0.08, 1.1),
    color: colors.timber,
    at: [-0.6, 0.74, -3.9],
  });
  parts.push({
    shape: new THREE.BoxGeometry(6.6, 0.04, 1.3),
    color: '#efe6d0',
    at: [-0.6, 0.79, -3.9],
  });
  for (const legX of [-3.6, 2.4]) {
    parts.push({
      shape: new THREE.BoxGeometry(0.12, 0.72, 0.9),
      color: colors.timber,
      at: [legX, 0.36, -3.9],
    });
  }
  parts.push(
    ...ewerParts(-2.8, 0.8, -3.9, '#b07a3a', 0.45),
    ...ewerParts(1.4, 0.8, -3.7, '#c8a040', 0.4),
  );
  parts.push(...fruitParts(-0.8, 0.8, -3.9, 2), ...fruitParts(0.6, 0.8, -4.1, 5));
  for (let i = 0; i < 4; i++) {
    parts.push({
      shape: new THREE.ConeGeometry(0.06, 0.36, 7),
      color: '#e8dcb8',
      at: [-2 + i * 1.1, 0.95, -3.7],
      turn: [0, 0, 1.2],
    });
  }
  parts.push(
    ...daisParts({
      x: 6.2,
      z: -4.8,
      width: 2.6,
      depth: 1.8,
      steps: 1,
      rise: 0.22,
      color: colors.trim,
    }),
  );
  set.add(roomMesh(parts));
  set.add(
    throne({ wood: colors.timber, cloth: '#3a5a8a', gold: '#c8a040', backKind: 'round' }),
    6.2,
    0.22,
    -5.1,
  );
  const floor = paintedTexture(
    512,
    512,
    paintSlabs({ colorA: '#e2ded2', colorB: '#bfc4c6', joint: '#6e685c', slabs: 4 }),
    {
      repeat: [6, 5],
    },
  );
  roomShell(set, { size: { left: -12, right: 12, back, front: 12 }, floor });
  const rug = carpet(
    9.5,
    3.8,
    {
      field: '#6a2a2a',
      border: '#1e2e4e',
      medallion: '#c8a040',
      accent: '#e8d8b0',
      pale: '#3a5a8a',
    },
    7,
  );
  set.add(rug, -0.4, 0, 0.1);
  hangingKilims(set);
  smokeHole(set, 0, -1.5, 9.4);
  openView(set, 'sea', { from: back - 1, to: back - 5, isPaved: true, trees: 0 });
  set.add(roomMesh(parapet(back - 5)));
  // the shaft of daylight from the smoke hole, falling on the middle of the stage
  set.add(
    lightShaft([0, 9.8, -1.5], [0.4, 0, 0.2], { width: 2.4, color: '#f4faff', strength: 0.2 }),
  );
  set.add(dust([0.2, 3.5, -0.6], [2.2, 7, 2.2], { count: 80, color: '#ffffff' }));
  set.lamp(0, 5, -0.8, { color: '#f0f6ff', strength: 6, reach: 10, flicker: 0 });
  hangLamps(
    set,
    [
      [-5.5, -3],
      [5.5, -2],
    ],
    { ceiling: 6.2, drop: 2.6, glass: '#ffd890', size: 0.8 },
  );
}

// a carved band of interlacing, the Georgian braid: two rows of linked rings along a wall
function braidBand(left, right, y, z, color) {
  const parts = bandParts({
    left,
    right,
    y,
    z,
    height: 0.42,
    reach: 0.06,
    color: mixColor(color, '#ffffff', 0.3),
  });
  for (let x = left + 0.2; x < right; x += 0.32) {
    for (const row of [-1, 1]) {
      parts.push({
        shape: new THREE.TorusGeometry(0.1, 0.025, 4, 10),
        color,
        at: [x + (row > 0 ? 0.16 : 0), y + row * 0.09, z + 0.07],
      });
    }
  }
  return parts;
}

/* The darbazi: square rings of timber, each smaller than the one below and turned 45 degrees from it, rising to an
   open smoke hole. Its foot is a flat ceiling of boards at `height` (the room runs from x = -12 to 12, z = back to 12),
   with the hole over (x, z). */
function darbaziCeiling(x, z, height, back, timber) {
  const parts = [];
  const footSize = 7.5;
  const rings = 6;
  for (let ring = 0; ring < rings; ring++) {
    const size = footSize * 0.74 ** ring;
    const turn = ring % 2 ? Math.PI / 4 : 0;
    const shade = mixColor(timber, '#f0d8b0', ring * 0.07);
    for (let side = 0; side < 4; side++) {
      const angle = turn + (side / 4) * TAU;
      parts.push({
        shape: new THREE.BoxGeometry(size + 0.3, 0.34, 0.3),
        color: shade,
        at: [
          x + (Math.cos(angle) * size) / 2,
          height + ring * 0.5 + 0.17,
          z + (Math.sin(angle) * size) / 2,
        ],
        turn: [0, -angle - Math.PI / 2, 0],
      });
    }
  }
  const half = footSize / 2;
  const boards = [
    [24, z - half - back, 0, (back + z - half) / 2],
    [24, 12 - z - half, 0, (12 + z + half) / 2],
    [12 - half, footSize, (-12 - half) / 2, z],
    [12 - half, footSize, (12 + half) / 2, z],
  ];
  for (const [width, depth, atX, atZ] of boards) {
    parts.push({
      shape: new THREE.BoxGeometry(width, 0.2, depth),
      color: timber,
      at: [atX, height + 0.1, atZ],
    });
  }
  return parts;
}

// the sky seen up through the smoke hole
function smokeHole(set, x, z, y) {
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 2.2),
    new THREE.MeshBasicMaterial({ color: '#e8f4ff', fog: false }),
  );
  sky.rotation.x = Math.PI / 2;
  sky.position.set(x, y, z);
  set.scene.add(sky);
}

// woven hangings on the side walls, long strips of red, blue and cream
function hangingKilims(set) {
  const stripes = ['#8a2a2a', '#e8d8b0', '#2e4a6e', '#c8a040', '#8a2a2a'];
  const texture = paintedTexture(64, 256, (ctx, width, height) => {
    stripes.forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, (i * height) / stripes.length, width, height / stripes.length);
    });
    ctx.fillStyle = '#1e1a18';
    for (let y = 8; y < height; y += 24) {
      ctx.beginPath();
      ctx.moveTo(width / 2, y);
      ctx.lineTo(width / 2 + 10, y + 10);
      ctx.lineTo(width / 2, y + 20);
      ctx.lineTo(width / 2 - 10, y + 10);
      ctx.fill();
    }
  });
  for (const side of [-1, 1]) {
    for (const z of [-2.2, 2.4]) {
      const kilim = surfacePlane(1.3, 3.2, texture);
      kilim.position.set(side * 11.95, 2.6, z);
      kilim.rotation.y = (side * -Math.PI) / 2;
      set.scene.add(kilim);
    }
  }
}

// the low wall at the edge of the terrace, over the sea
function parapet(z) {
  const parts = [
    { shape: new THREE.BoxGeometry(40, 0.9, 0.4), color: '#d6d0c2', at: [0, 0.45, z] },
  ];
  for (let x = -19.5; x < 20; x += 1.5) {
    parts.push({ shape: new THREE.BoxGeometry(0.5, 0.2, 0.5), color: '#bdb6a6', at: [x, 1.0, z] });
  }
  return parts;
}

/* ---------- the court of the king of the seas, Gulansharo ----------
   Under the open sky: turquoise and white tiles, a pool with a fountain behind the stage, two storeys of arcades on
   either side, and at the back a great iwan, a keel arch round a stepped half-dome, where the king's seat stands. */
function seaKingCourt(set) {
  const colors = {
    wall: '#efe6d2',
    frame: '#2a8a9a',
    reveal: '#1e6a86',
    niche: '#235a78',
    tile: '#2a8a9a',
    gold: '#d9a441',
  };
  set.outdoors('sea', { sunTurn: 2.3 });
  const back = -9;
  const iwan = { x: 0, width: 6.4, spring: 5.2, kind: 'keel' };
  const parts = wallParts({
    wall: { left: -14, right: 14, height: 11, thickness: 1.0 },
    openings: [
      iwan,
      ...arcade({ count: 2, pitch: 3.2, width: 2.0, spring: 2.6, kind: 'keel', middle: -7.5 }),
      ...arcade({ count: 2, pitch: 3.2, width: 2.0, spring: 2.6, kind: 'keel', middle: 7.5 }),
    ],
    colors,
    at: [0, 0, back],
    band: 0.3,
  });
  // the outer frame of the iwan: a tiled rectangle round the arch, the pishtaq
  parts.push({
    shape: new THREE.BoxGeometry(10, 0.5, 0.3),
    color: colors.tile,
    at: [0, 10.2, back + 0.1],
  });
  for (const side of [-1, 1]) {
    parts.push({
      shape: new THREE.BoxGeometry(0.5, 10.4, 0.3),
      color: colors.tile,
      at: [side * 4.8, 5.2, back + 0.1],
    });
    // little minaret-like turrets at the corners of the pishtaq
    parts.push({
      shape: new THREE.CylinderGeometry(0.3, 0.34, 12, 10),
      color: colors.wall,
      at: [side * 5.3, 6, back + 0.3],
    });
    parts.push({
      shape: new THREE.ConeGeometry(0.45, 1.2, 10),
      color: colors.tile,
      at: [side * 5.3, 12.6, back + 0.3],
    });
  }
  parts.push(...iwanHood(iwan, back, colors));
  parts.push(
    ...daisParts({
      x: 0,
      z: back - 1.8,
      width: 4,
      depth: 2.4,
      steps: 2,
      rise: 0.2,
      color: colors.reveal,
      edge: colors.gold,
    }),
  );
  for (const side of [-1, 1]) {
    parts.push(...courtArcade(side, back, colors));
  }
  parts.push(...poolParts(0, -5.4, colors));
  set.add(roomMesh(parts));
  set.add(
    throne({ wood: '#1e5a7a', cloth: '#e8dcb8', gold: colors.gold, backKind: 'keel' }),
    0,
    0.4,
    back - 2.2,
  );
  const floor = paintedTexture(
    512,
    512,
    paintStarTiles({
      ground: '#f2ecdc',
      star: '#2a8a9a',
      line: '#1e5a6a',
      dot: '#d9a441',
      tiles: 2,
    }),
    {
      repeat: [10, 9],
    },
  );
  const ground = surfacePlane(30, 26, floor);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 3);
  set.scene.add(ground);
  const rug = carpet(
    7.5,
    3.4,
    {
      field: '#1e4a6a',
      border: '#8a2a2a',
      medallion: '#e8dcb8',
      accent: '#d9a441',
      pale: '#f2ecdc',
    },
    9,
  );
  set.add(rug, 0.6, 0, 0.2);
  for (const side of [-1, 1]) {
    const tiles = paintStarTiles({ ground: '#1e5a6a', star: '#f2ecdc', dot: '#d9a441' });
    dado(set, {
      left: side < 0 ? -14 : 5,
      right: side < 0 ? -5 : 14,
      z: back + 0.02,
      height: 0.9,
      tiles: paintedTexture(256, 256, tiles),
    });
  }
  set.scene.add(panorama('gulan'));
  set.sky.drawFirst();
}

// the half-dome inside the iwan: rows of little niches stepping in and up, like muqarnas, and the dark back wall
function iwanHood(iwan, back, colors) {
  const depth = 2.6;
  const parts = [
    {
      shape: new THREE.BoxGeometry(iwan.width + 0.4, 9, 0.3),
      color: colors.niche,
      at: [0, 4.5, back - depth],
    },
    {
      shape: new THREE.BoxGeometry(0.3, 9, depth),
      color: colors.wall,
      at: [-iwan.width / 2 - 0.1, 4.5, back - depth / 2],
    },
    {
      shape: new THREE.BoxGeometry(0.3, 9, depth),
      color: colors.wall,
      at: [iwan.width / 2 + 0.1, 4.5, back - depth / 2],
    },
    {
      shape: new THREE.BoxGeometry(iwan.width + 0.4, 0.2, depth),
      color: colors.reveal,
      at: [0, 0.1, back - depth / 2],
    },
  ];
  const rows = 6;
  for (let row = 0; row < rows; row++) {
    const ring = 1 - row / rows;
    const radius = (iwan.width / 2) * ring;
    const cells = 4 + rows - row;
    for (let cell = 0; cell < cells; cell++) {
      const angle = Math.PI * ((cell + 0.5) / cells);
      parts.push({
        shape: new THREE.ConeGeometry(0.34 * ring + 0.12, 0.5, 4),
        color: row % 2 ? colors.wall : colors.tile,
        at: [
          Math.cos(angle) * radius,
          5.2 + row * 0.55,
          back - depth + 0.3 + Math.sin(angle) * radius * 0.7,
        ],
        turn: [Math.PI, angle, 0],
      });
    }
  }
  // an arched window high in the back of the iwan, lit
  parts.push({
    shape: archFrame({ x: 0, width: 1.4, spring: 3.4, sill: 2.2, kind: 'keel' }, 0.12),
    color: colors.gold,
    at: [0, 0, back - depth + 0.16],
  });
  return parts;
}

// two storeys of arches down one side of the court, from the back wall forward
function courtArcade(side, back, colors) {
  const length = 14;
  const niches = arcade({ count: 4, pitch: 3.2, width: 2.2, spring: 2.4, kind: 'keel' });
  const upper = arcade({ count: 4, pitch: 3.2, width: 1.8, spring: 5.9, sill: 4.4, kind: 'keel' });
  const turn = (side * -Math.PI) / 2;
  const middle = back + length / 2;
  const parts = wallParts({
    wall: { left: -length / 2, right: length / 2, height: 7.6, thickness: 0.6 },
    openings: [...niches, ...upper],
    colors,
    at: [side * 11, 0, middle],
    turn,
  });
  // the dark rooms behind the arches
  parts.push({
    shape: new THREE.BoxGeometry(0.2, 7.6, length),
    color: colors.niche,
    at: [side * 13.2, 3.8, middle],
  });
  parts.push(
    ...corniceParts({
      left: -length / 2,
      right: length / 2,
      y: 7.6,
      z: 0,
      rows: 2,
      colors: [colors.tile, colors.gold],
    }).map(part => ({
      ...part,
      at: [side * (11 - part.at[2]), part.at[1], middle - side * part.at[0]],
      turn: [0, turn, 0],
    })),
  );
  return parts;
}

// an eight-sided pool with a raised rim, and a fountain basin in its middle
function poolParts(x, z, colors) {
  const parts = [
    {
      shape: new THREE.CylinderGeometry(1.9, 1.9, 0.3, 8),
      color: colors.wall,
      at: [x, 0.15, z],
      turn: [0, Math.PI / 8, 0],
    },
    {
      shape: new THREE.CylinderGeometry(1.7, 1.7, 0.32, 8),
      color: '#3f9ab0',
      at: [x, 0.17, z],
      turn: [0, Math.PI / 8, 0],
    },
    { shape: new THREE.CylinderGeometry(0.16, 0.22, 0.9, 8), color: colors.wall, at: [x, 0.6, z] },
    { shape: new THREE.CylinderGeometry(0.7, 0.3, 0.2, 12), color: colors.tile, at: [x, 1.05, z] },
    { shape: new THREE.ConeGeometry(0.09, 0.7, 6), color: '#d8f2f4', at: [x, 1.5, z] },
  ];
  return parts;
}

export const SEA_HALL_SETS = {
  pridonHall,
  gulanCourt: seaKingCourt,
};
