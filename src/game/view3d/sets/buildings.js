/* Buildings for the outdoor sets, as lists of parts to bake (see `bake` in shapes.js): domes, pavilions, towers,
   walls with gates, houses with arched doors, minarets and balustrades. Each maker takes a place and returns parts,
   so a whole skyline can be baked into one mesh. Sizes are in metres; a building's front faces +z (the camera). */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { mixColor } from '../shapes.js';
import { archSlab, ball, box, post, turned } from './parts.js';

const at = (place, dx, dy, dz) => [place[0] + dx, place[1] + dy, place[2] + dz];

/* An onion or round dome standing on a drum: radius in metres. kind: 'onion' bulges and ends in a point, 'round' is a
   half ball. */
export function domeParts(
  place,
  radius,
  color,
  { kind = 'onion', drum = 0.5, drumColor, finial = '#d9a441' } = {},
) {
  const profile =
    kind === 'onion'
      ? [
          [radius * 0.92, 0],
          [radius * 1.08, radius * 0.35],
          [radius * 1.02, radius * 0.7],
          [radius * 0.7, radius * 1.05],
          [radius * 0.3, radius * 1.32],
          [radius * 0.06, radius * 1.55],
          [0, radius * 1.62],
        ]
      : [
          [radius, 0],
          [radius * 0.97, radius * 0.25],
          [radius * 0.87, radius * 0.5],
          [radius * 0.66, radius * 0.75],
          [radius * 0.36, radius * 0.93],
          [0, radius],
        ];
  const top = kind === 'onion' ? radius * 1.62 : radius;
  return [
    {
      shape: post(radius * 0.95, radius * 0.95, radius * drum, 20),
      color: drumColor || mixColor(color, '#f0e4d0', 0.5),
      at: at(place, 0, (radius * drum) / 2, 0),
    },
    { shape: turned(profile, 22), color, at: at(place, 0, radius * drum, 0) },
    {
      shape: post(0.03, 0.05, radius * 0.5, 5),
      color: finial,
      at: at(place, 0, radius * drum + top + radius * 0.2, 0),
    },
    {
      shape: ball(radius * 0.08, 6),
      color: finial,
      at: at(place, 0, radius * drum + top + radius * 0.1, 0),
    },
  ];
}

// a row of merlons along the top of a wall: width along x, standing on height y
function merlons(place, width, color, size = 0.5) {
  const parts = [];
  const count = Math.floor(width / (size * 2));
  for (let i = 0; i < count; i++) {
    const x = -width / 2 + size + i * size * 2;
    parts.push({
      shape: box(size, size * 1.1, size * 1.1),
      color,
      at: at(place, x, size * 0.55, 0),
    });
  }
  return parts;
}

/* A plain block house or palace wing: width x height x depth, flat roof with a parapet, arched doors or windows dark
   on its front. windows: how many across; isLit: the windows glow (they are listed in `glow`). */
export function houseParts(
  place,
  {
    width,
    height,
    depth,
    color,
    trim,
    windows = 2,
    door = true,
    crenels = false,
    glow,
    isLit = false,
  },
) {
  const parts = [{ shape: box(width, height, depth), color, at: at(place, 0, height / 2, 0) }];
  parts.push({
    shape: box(width + 0.2, 0.18, depth + 0.2),
    color: trim,
    at: at(place, 0, height, 0),
  });
  const front = depth / 2 + 0.02;
  if (crenels) {
    parts.push(...merlons(at(place, 0, height + 0.09, front - 0.3), width, color, 0.35));
  } else {
    parts.push({
      shape: box(width, 0.4, 0.2),
      color,
      at: at(place, 0, height + 0.25, front - 0.1),
    });
  }
  if (door) {
    parts.push({ shape: archSlab(1.2, 2.2, 0.1), color: '#2a1a14', at: at(place, 0, 0, front) });
    parts.push({
      shape: archSlab(1.45, 2.4, 0.06),
      color: trim,
      at: at(place, 0, 0, front - 0.02),
    });
  }
  for (let i = 0; i < windows; i++) {
    const x = ((i + 0.5) / windows - 0.5) * width * 0.8;
    if (door && Math.abs(x) < 1) continue;
    const window = {
      shape: archSlab(0.55, 1, 0.08),
      color: '#2a1a14',
      at: at(place, x, height * 0.55, front),
    };
    if (isLit && glow) glow.push({ ...window, color: '#ffc060' });
    else parts.push(window);
  }
  return parts;
}

/* A round or square tower with a crown of merlons and, if asked, a pointed roof. */
export function towerParts(place, { radius, height, color, trim, roof = null, isSquare = false }) {
  const body = isSquare
    ? box(radius * 2, height, radius * 2)
    : post(radius * 0.92, radius, height, 14);
  const parts = [{ shape: body, color, at: at(place, 0, height / 2, 0) }];
  parts.push({
    shape: isSquare
      ? box(radius * 2.3, 0.3, radius * 2.3)
      : post(radius * 1.12, radius * 1.12, 0.3, 14),
    color: trim,
    at: at(place, 0, height, 0),
  });
  const crownCount = isSquare ? 0 : 8;
  for (let i = 0; i < crownCount; i++) {
    const angle = (i / crownCount) * Math.PI * 2;
    parts.push({
      shape: box(0.4, 0.5, 0.4),
      color,
      at: at(place, Math.cos(angle) * radius, height + 0.4, Math.sin(angle) * radius),
    });
  }
  if (isSquare) {
    parts.push(...merlons(at(place, 0, height + 0.15, radius), radius * 2.2, color, 0.4));
  }
  if (roof) {
    parts.push({
      shape: new THREE.ConeGeometry(radius * 1.1, radius * 2.2, 12),
      color: roof,
      at: at(place, 0, height + 0.3 + radius * 1.1, 0),
    });
  }
  parts.push({
    shape: archSlab(0.45, 0.9, 0.06),
    color: '#2a1a14',
    at: at(place, 0, height * 0.7, radius * (isSquare ? 1 : 0.97) + 0.02),
  });
  return parts;
}

// a slender minaret with two balconies and a small onion top
export function minaretParts(place, { height, color, trim, top }) {
  return [
    { shape: post(0.38, 0.5, height, 12), color, at: at(place, 0, height / 2, 0) },
    { shape: post(0.62, 0.5, 0.3, 12), color: trim, at: at(place, 0, height * 0.6, 0) },
    { shape: post(0.6, 0.5, 0.3, 12), color: trim, at: at(place, 0, height * 0.88, 0) },
    {
      shape: post(0.3, 0.36, height * 0.12, 10),
      color,
      at: at(place, 0, height + height * 0.06, 0),
    },
    ...domeParts(at(place, 0, height * 1.12, 0), 0.42, top, { drum: 0.1 }),
  ];
}

/* A long wall with merlons, from x = from to x = to at z, `height` tall. A gate in it at gateX if given. */
export function wallParts({
  from,
  to,
  z,
  height,
  color,
  trim,
  gateX = null,
  gateWidth = 3,
  y = 0,
}) {
  const parts = [];
  const pieces =
    gateX === null
      ? [[from, to]]
      : [
          [from, gateX - gateWidth / 2],
          [gateX + gateWidth / 2, to],
        ];
  for (const [left, right] of pieces) {
    const width = right - left;
    const middle = (left + right) / 2;
    parts.push({ shape: box(width, height, 1.2), color, at: [middle, y + height / 2, z] });
    parts.push({ shape: box(width, 0.2, 1.4), color: trim, at: [middle, y + height, z] });
    parts.push(...merlons([middle, y + height + 0.1, z + 0.4], width, color, 0.45));
  }
  if (gateX !== null) {
    // the arch over the gate, and the dark passage under it
    parts.push({
      shape: box(gateWidth + 0.2, height - gateWidth * 1.1, 1.3),
      color,
      at: [gateX, y + height - (height - gateWidth * 1.1) / 2, z],
    });
    parts.push({
      shape: archSlab(gateWidth, gateWidth * 1.15, 1.3),
      color: '#1a120e',
      at: [gateX, y, z],
    });
    parts.push({
      shape: archSlab(gateWidth + 0.5, gateWidth * 1.15 + 0.3, 1.0),
      color: trim,
      at: [gateX, y, z + 0.12],
    });
  }
  return parts;
}

/* A garden pavilion: eight slender columns on a stepped plinth, a cornice and a dome. radius in metres. */
export function pavilionParts(
  place,
  { radius = 2.4, height = 3.2, stone = '#efe4cc', trim = '#c8a060', dome = '#c4544a' },
) {
  const parts = [
    {
      shape: post(radius + 0.5, radius + 0.6, 0.25, 8),
      color: mixColor(stone, '#8a7a6a', 0.3),
      at: at(place, 0, 0.12, 0),
    },
    { shape: post(radius + 0.2, radius + 0.25, 0.25, 8), color: stone, at: at(place, 0, 0.37, 0) },
  ];
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    parts.push({
      shape: post(0.11, 0.13, height, 8),
      color: stone,
      at: at(place, x, 0.5 + height / 2, z),
    });
    parts.push({ shape: box(0.34, 0.2, 0.34), color: trim, at: at(place, x, 0.5 + height, z) });
  }
  parts.push({
    shape: post(radius + 0.35, radius + 0.35, 0.35, 8),
    color: stone,
    at: at(place, 0, 0.7 + height, 0),
  });
  parts.push({
    shape: post(radius + 0.45, radius + 0.45, 0.12, 8),
    color: trim,
    at: at(place, 0, 0.55 + height, 0),
  });
  parts.push(
    ...domeParts(at(place, 0, 0.85 + height, 0), radius * 0.95, dome, {
      kind: 'round',
      drum: 0.12,
      drumColor: stone,
    }),
  );
  return parts;
}

/* A low balustrade from x = from to x = to at z: a rail on rows of turned balusters. */
export function balustradeParts({ from, to, z, height = 0.85, color = '#efe4cc', y = 0 }) {
  const parts = [
    { shape: box(to - from, 0.14, 0.34), color, at: [(from + to) / 2, y + height, z] },
    { shape: box(to - from, 0.12, 0.38), color, at: [(from + to) / 2, y + 0.06, z] },
  ];
  const baluster = turned(
    [
      [0.09, 0],
      [0.06, 0.12],
      [0.1, height * 0.4],
      [0.05, height * 0.75],
      [0.08, height - 0.07],
      [0.0, height - 0.07],
    ],
    8,
  );
  for (let x = from + 0.2; x < to; x += 0.3) parts.push({ shape: baluster, color, at: [x, y, z] });
  return parts;
}

/* A skyline of a city far off: houses, domes and minarets of varied sizes along a band. Pale colours, as the haze will
   soften them further. area: { from, to, z, depth } in metres. */
export function skylineParts(area, { colors, dome, seed = 1 }) {
  const random = rng(seed);
  const parts = [];
  for (let x = area.from; x < area.to; x += 4 + random() * 5) {
    const z = area.z - random() * area.depth;
    const width = 4 + random() * 6;
    const height = 3 + random() * 7;
    const color = colors[Math.floor(random() * colors.length)];
    parts.push({ shape: box(width, height, 4 + random() * 4), color, at: [x, height / 2, z] });
    const roll = random();
    if (roll < 0.25) {
      parts.push(...domeParts([x, height, z], width * 0.3, dome, { drum: 0.3 }));
    } else if (roll < 0.35) {
      parts.push(
        ...minaretParts([x + width * 0.4, height, z], {
          height: 9,
          color,
          trim: colors[0],
          top: dome,
        }),
      );
    }
  }
  return parts;
}
