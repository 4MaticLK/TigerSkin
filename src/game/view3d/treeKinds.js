/* The kinds of tree: each is one shape, about one metre in radius and two or three high, standing at the origin, that
   trees.js plants many times over at different sizes. TREE_KINDS names them; a region's mix of them is in
   regionViews.js. The colours come from the region's palette. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, rng } from '../engine/core.js';
import { limb, mixColor, paintVertices } from './shapes.js';

const OPAQUE_SPOT = [0.03, 0.03]; // a corner of the leaf picture that is solid, for trunks

/* One tree, about one metre in radius and two high, standing at the origin; each planted tree is scaled from it.
   The crown is a dark core with many leaf cards around it. The cards are lit as if they were the skin of a ball, which
   gives the soft, painted shading. */
function makeLeafyTree({
  random,
  crownHeight,
  crownRadius,
  stretch,
  dark,
  middle,
  light,
  trunk,
  cardCount = 56,
  cardSize = 0.95,
}) {
  const parts = [];
  const wood = limb(
    [
      [0, 0.06, 0.06],
      [crownHeight * 0.55, 0.08, 0.08],
      [crownHeight * 0.95, 0.11, 0.11],
      [crownHeight + 0.15, 0.17, 0.17],
    ],
    6,
  );
  wood.translate(0, crownHeight, 0);
  parts.push(withLeafSpots(paintVertices(wood.toNonIndexed(), trunk)));
  const core = new THREE.IcosahedronGeometry(crownRadius * 0.74, 1);
  core.scale(1, stretch, 1);
  core.translate(0, crownHeight, 0);
  parts.push(withLeafSpots(paintVertices(core, dark)));
  for (let i = 0; i < cardCount; i++) {
    // spread evenly over a ball, then pushed about a little
    const up = 1 - (2 * (i + 0.5)) / cardCount;
    const around = i * 2.39996 + random() * 0.5;
    const ring = Math.sqrt(1 - up * up);
    const outward = new THREE.Vector3(Math.cos(around) * ring, up, Math.sin(around) * ring);
    const distance = crownRadius * (0.72 + random() * 0.3);
    const card = new THREE.PlaneGeometry(cardSize, cardSize).toNonIndexed();
    card.rotateZ(random() * TAU);
    const facing = outward.clone();
    facing.x += (random() - 0.5) * 1.1;
    facing.y += (random() - 0.5) * 1.1;
    facing.z += (random() - 0.5) * 1.1;
    const turn = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      facing.normalize(),
    );
    card.applyQuaternion(turn);
    card.translate(
      outward.x * distance,
      crownHeight + outward.y * distance * stretch,
      outward.z * distance,
    );
    const shade = 0.5 + up * 0.5 + (random() - 0.5) * 0.35;
    const color =
      shade < 0.5 ? mixColor(dark, middle, shade * 2) : mixColor(middle, light, shade * 2 - 1);
    paintVertices(card, color);
    avoidSolidCorner(card);
    const normals = card.attributes.normal;
    for (let k = 0; k < normals.count; k++) {
      normals.setXYZ(k, outward.x, outward.y, outward.z);
    }
    parts.push(card);
  }
  return mergeGeometries(parts);
}

// leaf cards show the leaf picture without its solid corner
function avoidSolidCorner(card) {
  const spots = card.attributes.uv;
  for (let i = 0; i < spots.count; i++) {
    spots.setXY(i, 0.08 + spots.getX(i) * 0.92, 0.08 + spots.getY(i) * 0.92);
  }
}

// solid shapes share the leaf picture too, so they all point at its solid corner
function withLeafSpots(geometry) {
  const count = geometry.attributes.position.count;
  const spots = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) spots.set(OPAQUE_SPOT, i * 2);
  geometry.setAttribute('uv', new THREE.BufferAttribute(spots, 2));
  return geometry;
}

/* ---------- palms ---------- */
// a leaning, ringed trunk with a crown of feathered fronds and bunches of dates under it
function makePalm({ dark, middle, light, trunk, random }) {
  const parts = [];
  const height = 2.5;
  const lean = 0.28;
  const rings = [];
  for (let i = 0; i <= 8; i++) {
    const up = i / 8;
    const thickness = 0.085 - up * 0.03 + (i % 2) * 0.012;
    rings.push([up * height, thickness, thickness]);
  }
  const wood = limb(rings, 6);
  wood.rotateX(Math.PI); // limbs hang down; a trunk stands up
  bendTrunk(wood, height, lean);
  parts.push(withLeafSpots(paintVertices(wood.toNonIndexed(), mixColor(trunk, '#a08058', 0.4))));
  const heart = new THREE.Vector3(lean, height, 0);
  const frondCount = 15;
  for (let i = 0; i < frondCount; i++) {
    const around = i * 2.39996;
    const rise = 0.85 - (i / frondCount) * 1.15; // the young fronds stand up, the old ones hang
    const color = mixColor(i % 2 ? dark : middle, light, random() * 0.45);
    parts.push(makeFrond(heart, around, rise, 1.05 + random() * 0.25, color, light));
  }
  const dates = new THREE.IcosahedronGeometry(0.13, 0);
  dates.translate(lean + 0.12, height - 0.16, 0.08);
  parts.push(withLeafSpots(paintVertices(dates, '#a8642c')));
  return mergeGeometries(parts);
}

function bendTrunk(wood, height, lean) {
  const position = wood.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const up = position.getY(i) / height;
    position.setX(i, position.getX(i) + lean * up * up);
  }
}

// one frond: a curved rib with pointed leaflets down both sides, like a feather
function makeFrond(heart, around, rise, length, color, tipColor) {
  const positions = [];
  const colors = [];
  const base = new THREE.Color(color);
  const tip = new THREE.Color(tipColor);
  const outX = Math.cos(around);
  const outZ = Math.sin(around);
  const ribAt = share => [
    heart.x + outX * length * share,
    heart.y + Math.sin(rise) * length * share - 0.85 * length * share * share,
    heart.z + outZ * length * share,
  ];
  const leaflets = 9;
  for (let i = 0; i < leaflets; i++) {
    const share = (i + 0.2) / leaflets;
    const start = ribAt(share);
    const end = ribAt(Math.min(1, share + 0.17));
    const spread = 0.34 * Math.sin(Math.PI * (0.18 + share * 0.78));
    for (const side of [-1, 1]) {
      const reach = ribAt(Math.min(1.08, share + 0.24));
      positions.push(...start, ...end);
      positions.push(
        reach[0] - outZ * spread * side,
        reach[1] - spread * 0.42,
        reach[2] + outX * spread * side,
      );
      const shade = base.clone().lerp(tip, share * 0.6 + (side > 0 ? 0.15 : 0));
      for (let k = 0; k < 3; k++) colors.push(shade.r, shade.g, shade.b);
    }
  }
  const frond = new THREE.BufferGeometry();
  frond.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  frond.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < normals.length; i += 3) normals.set([outX * 0.45, 0.85, outZ * 0.45], i);
  frond.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return withLeafSpots(frond);
}

/* ---------- pines ---------- */
// skirts of needles one above the other, ragged at the hem; snow lies on their upper side when `snow` is given
function makePine({ dark, middle, light, trunk, random, snow = null }) {
  const parts = [];
  const wood = limb([[0, 0.05, 0.05], [0.9, 0.09, 0.09]], 5); // prettier-ignore
  wood.translate(0, 0.9, 0);
  parts.push(withLeafSpots(paintVertices(wood.toNonIndexed(), trunk)));
  const skirts = 6;
  for (let i = 0; i < skirts; i++) {
    const share = i / (skirts - 1);
    const hem = 0.5 + share * 2.05;
    const radius = 0.92 * (1 - share * 0.82);
    const color = mixColor(dark, middle, 0.3 + share * 0.6);
    parts.push(
      makeSkirt({
        hem,
        radius,
        height: 0.78 - share * 0.16,
        color,
        tip: snow || light,
        isSnowy: !!snow,
        random,
      }),
    );
  }
  return mergeGeometries(parts);
}

function makeSkirt({ hem, radius, height, color, tip, isSnowy, random }) {
  const positions = [];
  const colors = [];
  const normals = [];
  const low = new THREE.Color(color);
  const high = new THREE.Color(color).lerp(new THREE.Color(tip), isSnowy ? 0.9 : 0.35);
  const under = new THREE.Color(color).multiplyScalar(0.45);
  const points = 16;
  const turn = random() * TAU;
  const hemPoint = i => {
    const angle = turn + ((i % points) / points) * TAU;
    const isTip = i % 2 === 0;
    const reach = radius * (isTip ? 1 : 0.7);
    return [Math.cos(angle) * reach, hem - (isTip ? 0.16 : 0), Math.sin(angle) * reach];
  };
  const add = (corners, paints) => {
    corners.forEach((corner, i) => {
      positions.push(...corner);
      colors.push(paints[i].r, paints[i].g, paints[i].b);
      const length = Math.hypot(corner[0], corner[2]) || 1;
      normals.push((corner[0] / length) * 0.8, 0.6, (corner[2] / length) * 0.8);
    });
  };
  for (let i = 0; i < points; i++) {
    add([[0, hem + height, 0], hemPoint(i + 1), hemPoint(i)], [high, low, low]);
    add([[0, hem + 0.12, 0], hemPoint(i), hemPoint(i + 1)], [under, under, under]);
  }
  const skirt = new THREE.BufferGeometry();
  skirt.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  skirt.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  skirt.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return withLeafSpots(skirt);
}

/* ---------- twisted trees ---------- */
// a crooked trunk that forks again and again; `leafiness` is the share of its twigs that still carry leaves
function makeTwisted({ dark, middle, trunk, random, leafiness }) {
  const parts = [];
  const bark = mixColor(trunk, '#3a302c', 0.5);
  const grow = (from, direction, length, thickness, forks) => {
    const to = from.clone().addScaledVector(direction, length);
    parts.push(makeBough(from, to, thickness, thickness * 0.62, bark));
    if (!forks) {
      if (random() < leafiness) {
        parts.push(makeLeafCard(to, direction, 0.85, random() < 0.5 ? dark : middle, random));
      }
      return;
    }
    const count = forks > 2 ? 2 : 2 + Math.floor(random() * 2);
    for (let i = 0; i < count; i++) {
      const next = direction.clone();
      next.x += (random() - 0.5) * 1.7;
      next.y += (random() - 0.35) * 0.8;
      next.z += (random() - 0.5) * 1.7;
      grow(to, next.normalize(), length * (0.62 + random() * 0.22), thickness * 0.62, forks - 1);
    }
  };
  grow(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0.25, 1, 0.1).normalize(), 0.85, 0.16, 4);
  return mergeGeometries(parts);
}

function makeBough(from, to, startThickness, endThickness, color) {
  const length = from.distanceTo(to);
  const bough = new THREE.CylinderGeometry(
    endThickness,
    startThickness,
    length,
    5,
    1,
    true,
  ).toNonIndexed();
  bough.translate(0, length / 2, 0);
  const along = to.clone().sub(from).normalize();
  bough.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along),
  );
  bough.translate(from.x, from.y, from.z);
  return withLeafSpots(paintVertices(bough, color));
}

function makeLeafCard(at, outward, size, color, random) {
  const card = new THREE.PlaneGeometry(size, size).toNonIndexed();
  card.rotateZ(random() * TAU);
  card.rotateY(random() * TAU);
  card.rotateX((random() - 0.5) * 1.4);
  card.translate(at.x, at.y, at.z);
  avoidSolidCorner(card);
  const normals = card.attributes.normal;
  for (let k = 0; k < normals.count; k++) normals.setXYZ(k, outward.x, outward.y, outward.z);
  return paintVertices(card, color);
}

/* ---------- the table ----------
   Each kind is made from the region's tree colours: { dark, middle, light, trunk, random, leaf }. */
export const TREE_KINDS = {
  round: look => makeLeafyTree({ ...look, crownHeight: 1.45, crownRadius: 0.95, stretch: 0.86 }),
  tall: look =>
    makeLeafyTree({
      ...look,
      crownHeight: 1.75,
      crownRadius: 0.82,
      stretch: 1.2,
      dark: mixColor(look.dark, '#2a4a38', 0.4),
      middle: mixColor(look.middle, '#3f6a48', 0.4),
      light: mixColor(look.light, '#a8bc5c', 0.35),
    }),
  poplar: look =>
    makeLeafyTree({
      ...look,
      crownHeight: 2.35,
      crownRadius: 0.5,
      stretch: 3.6,
      dark: mixColor(look.dark, '#223c2c', 0.5),
      light: mixColor(look.light, '#9db860', 0.4),
    }),
  // the dark flame of the Persian garden
  cypress: look =>
    makeLeafyTree({
      ...look,
      crownHeight: 1.95,
      crownRadius: 0.36,
      stretch: 4.6,
      cardCount: 48,
      cardSize: 0.62,
      dark: '#1c3a2c',
      middle: mixColor(look.dark, '#2c5440', 0.6),
      light: mixColor(look.middle, '#5c8458', 0.6),
    }),
  blossom: look =>
    makeLeafyTree({
      ...look,
      crownHeight: 1.3,
      crownRadius: 0.95,
      stretch: 0.86,
      dark: mixColor(look.leaf, '#8a4a5a', 0.55),
      middle: look.leaf,
      light: mixColor(look.leaf, '#ffffff', 0.55),
    }),
  // autumn: one wood in gold, one in deep red
  gold: look =>
    makeLeafyTree({
      ...look,
      crownHeight: 1.65,
      crownRadius: 0.8,
      stretch: 1.15,
      dark: mixColor(look.dark, '#a8702a', 0.6),
      middle: '#cf9a38',
      light: '#efcb62',
    }),
  crimson: look =>
    makeLeafyTree({
      ...look,
      crownHeight: 1.4,
      crownRadius: 0.92,
      stretch: 0.8,
      dark: '#5a1e1a',
      middle: '#983424',
      light: '#cc6238',
    }),
  // the flat-topped thorn tree of dry country
  thorn: look =>
    makeLeafyTree({
      ...look,
      crownHeight: 1.5,
      crownRadius: 1.05,
      stretch: 0.3,
      cardCount: 40,
      cardSize: 0.75,
      middle: mixColor(look.middle, '#9a9458', 0.4),
      light: mixColor(look.light, '#c8c080', 0.4),
    }),
  // a low bush without a trunk
  scrub: look =>
    makeLeafyTree({
      ...look,
      crownHeight: 0.22,
      crownRadius: 0.5,
      stretch: 0.62,
      cardCount: 26,
      cardSize: 0.6,
      middle: mixColor(look.middle, '#8a8450', 0.45),
      light: mixColor(look.light, '#c0b478', 0.45),
    }),
  palm: makePalm,
  pine: look => makePine({ ...look, dark: mixColor(look.dark, '#1c3c34', 0.5) }),
  snowPine: look =>
    makePine({ ...look, dark: mixColor(look.dark, '#1c3c34', 0.5), snow: '#eef2f6' }),
  twisted: look => makeTwisted({ ...look, leafiness: 0.5 }),
  dead: look => makeTwisted({ ...look, leafiness: 0 }),
};

// the shape of a kind of tree in a region's colours
export function makeTreeKind(name, palette) {
  // the map's tree colours are for crowns seen from above in full sun; from below they need more light
  const middle = mixColor(palette.tree[1], palette.tree[2], 0.35);
  return TREE_KINDS[name]({
    dark: mixColor(palette.tree[0], middle, 0.35),
    middle,
    light: mixColor(palette.tree[2], '#d8d878', 0.3),
    trunk: palette.trunk,
    leaf: isOpaqueColor(palette.leaf) ? palette.leaf : '#f2c6c9',
    random: rng(77),
  });
}

// the maps write a clear colour (rgba with no alpha) for "no leaves in the air"
export const isOpaqueColor = color => !!color && color.startsWith('#');
