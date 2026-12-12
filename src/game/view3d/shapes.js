/* Building blocks for the 3D figures and scenery: lofts (a skin stretched over a row of rings), vertex colours,
   and the two shared materials that give everything its painted look (stepped light and an ink outline). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { INK } from '../engine/core.js';

/* ---------- lofts ----------
   A loft is a list of rings along a line in the x-y plane. Each ring is [x, y, halfDepth, halfWidth, color]:
   its centre, its half size across the line, its half size in z, and (optional) the colour painted there. */
export function loft(rings, sides = 10) {
  const positions = [];
  const colors = [];
  const indices = [];
  const color = new THREE.Color();
  rings.forEach((ring, i) => {
    const [x, y, halfDepth, halfWidth, ringColor] = ring;
    const before = rings[Math.max(0, i - 1)];
    const after = rings[Math.min(rings.length - 1, i + 1)];
    const length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
    // at right angles to the line the rings follow
    const acrossX = -(after[1] - before[1]) / length;
    const acrossY = (after[0] - before[0]) / length;
    color.set(ringColor || '#ffffff');
    for (let side = 0; side < sides; side++) {
      const angle = (side / sides) * Math.PI * 2;
      const depth = Math.cos(angle) * halfDepth;
      positions.push(x + acrossX * depth, y + acrossY * depth, Math.sin(angle) * halfWidth);
      colors.push(color.r, color.g, color.b);
    }
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let side = 0; side < sides; side++) {
      const here = i * sides + side;
      const beside = i * sides + ((side + 1) % sides);
      indices.push(here, beside, here + sides);
      indices.push(beside, beside + sides, here + sides);
    }
  }
  closeEnd(positions, colors, indices, rings[0], 0, sides, false);
  closeEnd(positions, colors, indices, rings.at(-1), (rings.length - 1) * sides, sides, true);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (rings.some(ring => ring[4])) {
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// a fan of triangles over the open end of a loft
function closeEnd(positions, colors, indices, ring, firstIndex, sides, isLastRing) {
  const centre = positions.length / 3;
  positions.push(ring[0], ring[1], 0);
  const color = new THREE.Color(ring[4] || '#ffffff');
  colors.push(color.r, color.g, color.b);
  for (let side = 0; side < sides; side++) {
    const here = firstIndex + side;
    const beside = firstIndex + ((side + 1) % sides);
    if (isLastRing) indices.push(here, beside, centre);
    else indices.push(here, centre, beside);
  }
}

// a limb that hangs straight down from its joint at (0, 0): [distance down, halfDepth, halfWidth, color] per ring
export function limb(rings, sides = 8) {
  return loft(
    rings.map(([down, halfDepth, halfWidth, color]) => [0, -down, halfDepth, halfWidth, color]),
    sides,
  );
}

/* ---------- colour ---------- */
export function paintVertices(geometry, color) {
  const paint = new THREE.Color(color);
  const count = geometry.attributes.position.count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = paint.r;
    colors[i * 3 + 1] = paint.g;
    colors[i * 3 + 2] = paint.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// a colour part of the way between two others, mixed as they look to the eye
export function mixColor(from, to, share) {
  const start = new THREE.Color(from).convertLinearToSRGB();
  const end = new THREE.Color(to).convertLinearToSRGB();
  return '#' + start.lerp(end, share).convertSRGBToLinear().getHexString();
}

// how light a colour looks, 0 (black) to 1 (white)
export function lightness(color) {
  const { r, g, b } = new THREE.Color(color).convertLinearToSRGB();
  return 0.3 * r + 0.59 * g + 0.11 * b;
}

/* ---------- baking ----------
   Joins many small shapes into one, so a head with its hat, beard and eyes is drawn in one go.
   A part is { shape, color, at: [x, y, z], turn: [x, y, z] in radians, size: number or [x, y, z] }. */
export function bake(parts) {
  return mergeGeometries(parts.map(bakePart));
}

function bakePart(part) {
  // toNonIndexed warns when there is nothing to do, so shapes without an index are only copied
  const geometry = part.shape.index ? part.shape.toNonIndexed() : part.shape.clone();
  geometry.deleteAttribute('uv');
  if (!geometry.attributes.color) paintVertices(geometry, part.color || '#ffffff');
  const size = part.size || 1;
  const place = new THREE.Matrix4().compose(
    new THREE.Vector3(...(part.at || [0, 0, 0])),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...(part.turn || [0, 0, 0]))),
    Array.isArray(size) ? new THREE.Vector3(...size) : new THREE.Vector3(size, size, size),
  );
  return geometry.applyMatrix4(place);
}

/* ---------- materials ---------- */
// light falls in four flat steps, the way the painted figures are shaded, instead of fading smoothly
function makeLightSteps() {
  const steps = new Uint8Array([105, 165, 225, 255]);
  const texture = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}
export const LIGHT_STEPS = makeLightSteps();

export const paintedMaterial = new THREE.MeshToonMaterial({
  vertexColors: true,
  gradientMap: LIGHT_STEPS,
});
// the same paint for thin cloth, which is seen from both sides
export const clothMaterial = new THREE.MeshToonMaterial({
  vertexColors: true,
  gradientMap: LIGHT_STEPS,
  side: THREE.DoubleSide,
});

/* The ink outline: each shape is drawn a second time in ink, inside out and slightly swollen, so only its rim shows.
   The swelling grows with the distance to the camera, which keeps the line about as thick on the screen. */
const INK_WIDTH = 0.0016;
export const inkMaterial = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
inkMaterial.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    `vec3 transformed = vec3(position);
    float inkDistance = distance(cameraPosition, (modelMatrix * vec4(position, 1.0)).xyz);
    transformed += normalize(normal) * min(inkDistance, 30.0) * ${INK_WIDTH};`,
  );
};

// a painted shape with its ink outline, ready to add to a figure
export function paintedMesh(geometry) {
  const mesh = new THREE.Mesh(geometry, paintedMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.add(new THREE.Mesh(geometry, inkMaterial));
  return mesh;
}

// an empty joint at a point: turning it turns everything added to it
export function joint(x, y, z = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  return group;
}
