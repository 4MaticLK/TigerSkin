/* The fixed parts of a room: columns in four manners, stepped cornices like muqarnas, beams, steps and daises, and the
   shell of a room (floor, ceiling, side walls). Most return parts for `bake`, so a whole colonnade is one mesh.
   Everything is in metres, standing on y = 0. */
import * as THREE from 'three';
import { TAU } from '../../engine/core.js';
import { bake, mixColor, paintedMesh } from '../shapes.js';
import { surfacePlane } from './patterns.js';

const lathe = (profile, sides = 12) =>
  new THREE.LatheGeometry(
    profile.map(([radius, height]) => new THREE.Vector2(radius, height)),
    sides,
  );

/* ---------- columns ----------
   manner:
     persian  - a slim shaft on a bell base, a capital of stepped rings that widen like a muqarnas
     arab     - a plain shaft with a ringed neck and a square block on top
     indian   - a square foot, a many-sided shaft, a cushion capital with brackets that reach out to carry the beam
     georgian - a stout round shaft, a cube capital with a carved band, a square plinth
   Returns parts for bake, the column standing at (x, 0, z), `height` metres tall up to the bottom of what it carries. */
export function columnParts({
  x = 0,
  z = 0,
  height,
  radius = 0.22,
  manner = 'persian',
  color,
  trim,
}) {
  const at = [x, 0, z];
  const shaftColor = color;
  const trimColor = trim || mixColor(color, '#d9a441', 0.6);
  if (manner === 'indian') return indianColumn(at, height, radius, shaftColor, trimColor);
  if (manner === 'georgian') return georgianColumn(at, height, radius, shaftColor, trimColor);
  if (manner === 'arab') return arabColumn(at, height, radius, shaftColor, trimColor);
  return persianColumn(at, height, radius, shaftColor, trimColor);
}

function persianColumn(at, height, radius, color, trim) {
  const base = lathe([
    [0, 0],
    [radius * 1.9, 0],
    [radius * 1.9, 0.12],
    [radius * 1.5, 0.2],
    [radius * 1.2, 0.36],
    [radius, 0.42],
  ]);
  const capitalStart = height - 0.7;
  const capital = lathe([
    [radius, 0],
    [radius * 1.15, 0.12],
    [radius * 1.15, 0.2],
    [radius * 1.5, 0.3],
    [radius * 1.5, 0.4],
    [radius * 1.95, 0.52],
    [radius * 1.95, 0.6],
    [radius * 2.3, 0.62],
    [radius * 2.3, 0.7],
    [0, 0.7],
  ]);
  return [
    { shape: base, color: trim, at },
    {
      shape: new THREE.CylinderGeometry(radius * 0.92, radius, capitalStart - 0.42, 12),
      color,
      at: offset(at, 0, (capitalStart + 0.42) / 2),
    },
    { shape: capital, color: trim, at: offset(at, 0, capitalStart) },
  ];
}

function arabColumn(at, height, radius, color, trim) {
  const neck = height - 0.55;
  return [
    {
      shape: new THREE.BoxGeometry(radius * 3, 0.24, radius * 3),
      color: trim,
      at: offset(at, 0, 0.12),
    },
    {
      shape: new THREE.CylinderGeometry(radius * 1.25, radius * 1.4, 0.16, 12),
      color: trim,
      at: offset(at, 0, 0.32),
    },
    {
      shape: new THREE.CylinderGeometry(radius * 0.9, radius, neck - 0.4, 12),
      color,
      at: offset(at, 0, (neck + 0.4) / 2),
    },
    {
      shape: new THREE.TorusGeometry(radius * 0.95, 0.04, 5, 14),
      color: trim,
      at: offset(at, 0, neck),
      turn: [Math.PI / 2, 0, 0],
    },
    {
      shape: new THREE.CylinderGeometry(radius * 1.45, radius * 0.92, 0.32, 12),
      color: trim,
      at: offset(at, 0, neck + 0.18),
    },
    {
      shape: new THREE.BoxGeometry(radius * 3.2, 0.22, radius * 3.2),
      color: trim,
      at: offset(at, 0, height - 0.11),
    },
  ];
}

function indianColumn(at, height, radius, color, trim) {
  const capitalStart = height - 0.62;
  const parts = [
    {
      shape: new THREE.BoxGeometry(radius * 3, 0.5, radius * 3),
      color: trim,
      at: offset(at, 0, 0.25),
    },
    {
      shape: new THREE.CylinderGeometry(radius * 1.2, radius * 1.45, 0.2, 8),
      color,
      at: offset(at, 0, 0.6),
    },
    {
      shape: new THREE.CylinderGeometry(radius * 0.85, radius, capitalStart - 0.7, 16),
      color,
      at: offset(at, 0, (capitalStart + 0.7) / 2),
    },
    {
      shape: new THREE.SphereGeometry(radius * 1.35, 16, 8),
      color: trim,
      at: offset(at, 0, capitalStart + 0.1),
      size: [1, 0.45, 1],
    },
    {
      shape: new THREE.BoxGeometry(radius * 2.4, 0.16, radius * 2.4),
      color,
      at: offset(at, 0, capitalStart + 0.3),
    },
  ];
  // brackets that reach out on either side under the beam, each a stack of three blocks, longer at the top
  for (let step = 0; step < 3; step++) {
    parts.push({
      shape: new THREE.BoxGeometry(radius * (2.6 + step * 1.4), 0.1, radius * 1.4),
      color: step % 2 ? color : trim,
      at: offset(at, 0, capitalStart + 0.42 + step * 0.1),
    });
  }
  return parts;
}

function georgianColumn(at, height, radius, color, trim) {
  const capitalStart = height - 0.55;
  return [
    {
      shape: new THREE.BoxGeometry(radius * 2.8, 0.3, radius * 2.8),
      color,
      at: offset(at, 0, 0.15),
    },
    {
      shape: new THREE.CylinderGeometry(radius * 1.15, radius * 1.3, 0.18, 14),
      color: trim,
      at: offset(at, 0, 0.39),
    },
    {
      shape: new THREE.CylinderGeometry(radius, radius * 1.05, capitalStart - 0.48, 14),
      color,
      at: offset(at, 0, (capitalStart + 0.48) / 2),
    },
    {
      shape: new THREE.CylinderGeometry(radius * 1.6, radius, 0.36, 4, 1),
      color,
      at: offset(at, 0, capitalStart + 0.18),
      turn: [0, Math.PI / 4, 0],
    },
    {
      shape: new THREE.BoxGeometry(radius * 2.5, 0.08, radius * 2.5),
      color: trim,
      at: offset(at, 0, capitalStart + 0.1),
    },
    {
      shape: new THREE.BoxGeometry(radius * 2.6, 0.19, radius * 2.6),
      color: trim,
      at: offset(at, 0, height - 0.095),
    },
  ];
}

const offset = (at, dx, dy, dz = 0) => [at[0] + dx, at[1] + dy, at[2] + dz];

/* ---------- cornices ----------
   A cornice along a wall from x = left to right at height `y`, standing out from the face (z = 0) toward +z: rows of
   small cells, each row a little further out and higher than the one below, the way muqarnas step out. */
export function corniceParts({ left, right, y, z = 0, rows = 3, cell = 0.36, colors }) {
  const parts = [];
  const count = Math.round((right - left) / cell);
  const step = (right - left) / count;
  for (let row = 0; row < rows; row++) {
    const color = colors[row % colors.length];
    const height = 0.16;
    const rowY = y + row * height;
    const reach = 0.08 + row * 0.1;
    const shift = row % 2 ? step / 2 : 0;
    for (let i = 0; i < count; i++) {
      const cellX = left + step * (i + 0.5) + shift;
      if (cellX > right) continue;
      // a little pointed niche hanging under each cell
      parts.push({
        shape: new THREE.ConeGeometry(step * 0.42, height, 4, 1),
        color,
        at: [cellX, rowY + height / 2, z + reach],
        turn: [Math.PI, Math.PI / 4, 0],
        size: [1, 1, 0.55],
      });
    }
    parts.push({
      shape: new THREE.BoxGeometry(right - left, 0.05, reach * 2 + 0.04),
      color: colors[(row + 1) % colors.length],
      at: [(left + right) / 2, rowY + height, z],
    });
  }
  return parts;
}

// a plain moulding along a wall: a box `height` tall standing `reach` out
export function bandParts({ left, right, y, z = 0, height = 0.12, reach = 0.08, color }) {
  return [
    {
      shape: new THREE.BoxGeometry(right - left, height, reach * 2),
      color,
      at: [(left + right) / 2, y, z],
    },
  ];
}

/* ---------- steps ---------- */
// a dais of `steps` steps, each `rise` high, its top `width` x `depth`, centred at (x, z)
export function daisParts({ x, z, width, depth, steps = 2, rise = 0.16, color, edge }) {
  const parts = [];
  for (let step = 0; step < steps; step++) {
    const grow = (steps - 1 - step) * 0.5;
    parts.push({
      shape: new THREE.BoxGeometry(width + grow * 2, rise, depth + grow),
      color: step % 2 ? color : edge || color,
      at: [x, rise * (step + 0.5), z + grow / 2],
    });
  }
  return parts;
}

/* ---------- the shell of a room ----------
   A floor (a texture laid flat), a ceiling (painted, or none), and the two side walls. size: { left, right, back,
   front } in metres (back is the z of the back wall, front how far toward the camera the floor and side walls come).
   The back wall is the maker's own. frontWall: { pattern: a texture, every: metres for one repeat, height }, for a room
   where duels are fought, whose camera looks every way; the camera of a scene, outside it, looks through it. */
export function roomShell(
  set,
  { size, floor, ceiling = null, ceilingHeight = 7, sideWalls = null, frontWall = null },
) {
  const { left, right, back, front } = size;
  const width = right - left;
  const depth = front - back;
  const floorPlane = surfacePlane(width, depth, floor);
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.set((left + right) / 2, 0, (back + front) / 2);
  set.scene.add(floorPlane);
  if (ceiling) {
    const ceilingPlane = surfacePlane(width, depth, ceiling);
    ceilingPlane.rotation.x = Math.PI / 2;
    ceilingPlane.position.set((left + right) / 2, ceilingHeight, (back + front) / 2);
    set.scene.add(ceilingPlane);
  }
  if (sideWalls) set.add(paintedMesh(bake(sideWalls)));
  if (frontWall) {
    const { pattern, every, height } = frontWall;
    pattern.repeat.set(width / every, height / every);
    const wall = surfacePlane(width, height, pattern); // painted on one side only: from behind it is not there
    wall.rotation.y = Math.PI;
    wall.position.set((left + right) / 2, height / 2, front);
    set.scene.add(wall);
  }
}

// a ring of `count` points round a centre, for things set in a circle
export function around(count, radius, phase = 0) {
  const points = [];
  for (let i = 0; i < count; i++) {
    const angle = phase + (i / count) * TAU;
    points.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
  }
  return points;
}
