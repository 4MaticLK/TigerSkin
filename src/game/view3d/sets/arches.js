/* Arches and the walls they are cut in. An arch is an outline in the x-y plane: two upright sides from the sill to the
   springing, and a head over them. The heads, by manner:
     pointed   - two arcs that meet at a point (Arab, Persian)
     keel      - a lower, flatter pointed head with a short point (Persian iwans)
     horseshoe - a round head wider than the sides below it (Moorish, Georgian)
     lobed     - a pointed head cut into small round lobes (Indian, Moorish)
     round     - a half circle (Georgian windows)
     square    - flat (doors, cells)
   Everything is in metres. */
import * as THREE from 'three';
import { bake } from '../shapes.js';

const HEAD_POINTS = 24; // points along each half of a head

/* The head of an arch from the left springing (-halfWidth, spring) over the top to (halfWidth, spring), as [x, y]. */
function archHead(kind, halfWidth, spring) {
  if (kind === 'square') {
    return [
      [-halfWidth, spring],
      [halfWidth, spring],
    ];
  }
  if (kind === 'round') return circleHead(halfWidth, spring, 0);
  if (kind === 'horseshoe') return circleHead(halfWidth, spring, 0.38);
  const lean = kind === 'keel' ? 0.12 : 0.32; // how far each arc's centre sits past the middle, as a share of the width
  const head = pointedHead(halfWidth, spring, lean);
  return kind === 'lobed' ? cutLobes(head, halfWidth, spring) : head;
}

// a round head; `overhang` lifts the centre, so the circle bulges out past the sides (a horseshoe)
function circleHead(halfWidth, spring, overhang) {
  const lift = halfWidth * overhang;
  const radius = Math.hypot(halfWidth, lift);
  const start = Math.PI + Math.atan2(lift, halfWidth);
  const end = -Math.atan2(lift, halfWidth);
  const points = [];
  for (let i = 0; i <= HEAD_POINTS * 2; i++) {
    const angle = start + ((end - start) * i) / (HEAD_POINTS * 2);
    points.push([Math.cos(angle) * radius, spring + lift + Math.sin(angle) * radius]);
  }
  return points;
}

// two arcs, each centred `lean` of the width past the middle, meeting at a point
function pointedHead(halfWidth, spring, lean) {
  const offset = halfWidth * lean;
  const radius = halfWidth + offset;
  const top = Math.acos(-offset / radius); // the angle, seen from the centre of the left half's arc, of the point
  const left = [];
  for (let i = 0; i <= HEAD_POINTS; i++) {
    const angle = Math.PI - (Math.PI - top) * (i / HEAD_POINTS);
    left.push([offset + Math.cos(angle) * radius, spring + Math.sin(angle) * radius]);
  }
  const right = left
    .slice(0, -1)
    .reverse()
    .map(([x, y]) => [-x, y]);
  return [...left, ...right];
}

// five round lobes: each point of the head is pulled toward the opening's middle, most at the cusps between lobes
function cutLobes(head, halfWidth, spring) {
  const lobes = 5;
  const depth = halfWidth * 0.16;
  const middleY = spring + halfWidth * 0.2;
  return head.map(([x, y], i) => {
    const along = i / (head.length - 1);
    const pull = depth * (1 - Math.abs(Math.sin(Math.PI * lobes * along)));
    const toMiddle = Math.hypot(x, y - middleY) || 1;
    return [x - (x / toMiddle) * pull, y - ((y - middleY) / toMiddle) * pull];
  });
}

/* The whole outline of an opening at x (its middle), from the sill up the left side, over the head and down the right.
   opening: { x, width, spring (height where the head starts), sill (bottom, default 0), kind } */
export function archOutline({ x = 0, width, spring, sill = 0, kind = 'pointed' }) {
  const halfWidth = width / 2;
  const head = archHead(kind, halfWidth, spring);
  const points = [[-halfWidth, sill], ...head, [halfWidth, sill]];
  return points.map(([pointX, pointY]) => new THREE.Vector2(x + pointX, pointY));
}

/* ---------- walls ---------- */
/* A wall from x = left to right, `height` tall and `thickness` deep (its face at z = 0, its back at -thickness), with
   the openings cut through it. */
export function archedWall({ left, right, height, thickness = 0.5, openings = [], bottom = 0 }) {
  const shape = new THREE.Shape([
    new THREE.Vector2(left, bottom),
    new THREE.Vector2(right, bottom),
    new THREE.Vector2(right, height),
    new THREE.Vector2(left, height),
  ]);
  for (const opening of openings) {
    // a hole may not touch the edge of the shape: the sill is lifted a hair over the bottom
    const sill = Math.max(opening.sill || 0, bottom + 0.001);
    shape.holes.push(new THREE.Path(archOutline({ ...opening, sill })));
  }
  const wall = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  wall.translate(0, 0, -thickness);
  return wall;
}

/* A flat band around an opening (a moulding, a gilt frame, a tile border), `band` wide, `depth` proud of the wall.
   Its legs come down to the sill. */
export function archFrame(opening, band = 0.18, depth = 0.08) {
  const inner = archOutline(opening);
  const outer = archOutline({ ...opening, width: opening.width + band * 2 });
  const outline = [...outer, ...inner.reverse()];
  const frame = new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth, bevelEnabled: false });
  return frame;
}

/* The reveal of an opening: the inside of the cut, seen when looking through at a slant. Made as a thin skin along
   the outline, `depth` deep, so it can take its own colour. */
export function archReveal(opening, depth) {
  // a hair narrower than the cut itself, so the skin lies over the stone and not in it
  const outline = archOutline({ ...opening, width: opening.width - 0.012 });
  const positions = [];
  for (let i = 0; i < outline.length - 1; i++) {
    const here = outline[i];
    const next = outline[i + 1];
    positions.push(here.x, here.y, 0, here.x, here.y, -depth, next.x, next.y, 0);
    positions.push(next.x, next.y, 0, here.x, here.y, -depth, next.x, next.y, -depth);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// a flat panel the shape of an opening: a blind arch, a niche's back, a window's glass or lattice
export function archPanel(opening) {
  const panel = new THREE.ShapeGeometry(new THREE.Shape(archOutline(opening)));
  return panel;
}

/* A net of slanting bars across an opening, `gap` metres apart and `thick` wide: a real lattice, whose shadow falls on
   the floor. One shape, in the plane z = 0. */
export function latticeFor(opening, gap = 0.22, thick = 0.035) {
  const outline = archOutline(opening);
  const box = new THREE.Box2().setFromPoints(outline);
  const bar = new THREE.BoxGeometry(gap * Math.SQRT2, thick, thick);
  const bars = [];
  for (let y = box.min.y + gap / 2; y < box.max.y; y += gap) {
    for (let x = box.min.x + gap / 2; x < box.max.x; x += gap) {
      if (!isInside(outline, x, y)) continue;
      bars.push({ shape: bar, at: [x, y, 0], turn: [0, 0, Math.PI / 4] });
      bars.push({ shape: bar, at: [x, y, 0], turn: [0, 0, -Math.PI / 4] });
    }
  }
  return bake(bars);
}

// whether a point lies within an outline: a line from it to the right crosses the outline an odd number of times
function isInside(outline, x, y) {
  let inside = false;
  let before = outline.at(-1);
  for (const corner of outline) {
    const isCrossed = corner.y > y !== before.y > y;
    const share = (y - corner.y) / (before.y - corner.y);
    if (isCrossed && x < corner.x + (before.x - corner.x) * share) inside = !inside;
    before = corner;
  }
  return inside;
}

/* A row of equal openings across a wall: `count` of them, `pitch` metres apart, centred on x = middle. */
export function arcade({ count, pitch, middle = 0, ...opening }) {
  const openings = [];
  for (let i = 0; i < count; i++) {
    openings.push({ ...opening, x: middle + (i - (count - 1) / 2) * pitch });
  }
  return openings;
}

/* A wall with its openings, their frames and their reveals, as baked parts ready to paint.
   colors: { wall, frame, reveal } (frame and reveal may be left out). Returns a list of parts for bake. */
export function wallParts({ wall, openings, colors, at = [0, 0, 0], turn = 0, band = 0.16 }) {
  const thickness = wall.thickness ?? 0.5;
  const parts = [
    { shape: archedWall({ ...wall, openings }), color: colors.wall, at, turn: [0, turn, 0] },
  ];
  for (const opening of openings) {
    if (colors.frame) {
      parts.push({ shape: archFrame(opening, band), color: colors.frame, at, turn: [0, turn, 0] });
    }
    if (colors.reveal) {
      parts.push({
        shape: archReveal(opening, thickness),
        color: colors.reveal,
        at,
        turn: [0, turn, 0],
      });
    }
  }
  return parts;
}
