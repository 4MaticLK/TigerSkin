/* Skinned figures: a whole person or beast baked into one shape that bends on a skeleton of bones, so it is drawn in
   two calls (paint and ink) however many parts it is made of, and cloth and limbs bend smoothly at the joints.

   A part is as in bake() of shapes.js ({ shape, color, at, turn, size }), placed where it is when every bone is
   unturned (the bind pose), in the figure's own metres, and it says which bones move it:
     bone    the name of the one bone that carries it, or
     weigh   a function of a point (x, y, z) that returns { boneName: share, ... }, for cloth and skin that bend
     ink     false for small painted marks (eyes, brows) that would drown in their own outline
   and, if it has any, how it is woven (weaves.js) and hung (figureMaterials.js):
     weave   { kind: one of WEAVES, color: the pattern's colour, place: (x, y, z) => [u, v] }
     border  { color, distance: (x, y, z) => distance from the edge, 1 at the width of the border }
     drape   { spread, floor } for the skirt of a coat or a gown */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shadowMaterial } from './figureMaterials.js';
import { paintVertices } from './shapes.js';
import { WEAVES } from './weaves.js';

const MOST_BONES_PER_POINT = 4; // what the skinning shader reads
const NO_BORDER = 9;

function placePart(part) {
  // every shape keeps an index, so that the many shared corners of a figure are stored once
  const geometry = part.shape.clone();
  if (!geometry.index) {
    geometry.setIndex([...Array(geometry.attributes.position.count).keys()]);
  }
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

// the four largest shares of a point, as bone numbers and weights that add up to 1
function strongestShares(shares, boneNumber) {
  const ranked = Object.entries(shares)
    .filter(([, share]) => share > 0.001)
    .sort((first, second) => second[1] - first[1])
    .slice(0, MOST_BONES_PER_POINT);
  const total = ranked.reduce((sum, [, share]) => sum + share, 0) || 1;
  const numbers = [0, 0, 0, 0];
  const weights = [0, 0, 0, 0];
  ranked.forEach(([name, share], i) => {
    const number = boneNumber.get(name);
    if (number === undefined) throw new Error(`no bone named ${name}`);
    numbers[i] = number;
    weights[i] = share / total;
  });
  if (!ranked.length) weights[0] = 1;
  return { numbers, weights };
}

function addSkinning(geometry, part, boneNumber) {
  const points = geometry.attributes.position;
  const count = points.count;
  const numbers = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const shares = part.weigh
      ? part.weigh(points.getX(i), points.getY(i), points.getZ(i))
      : { [part.bone]: 1 };
    const strongest = strongestShares(shares, boneNumber);
    numbers.set(strongest.numbers, i * 4);
    weights.set(strongest.weights, i * 4);
  }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(numbers, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  return geometry;
}

// the same numbers for every corner of a shape, or numbers worked out from where the corner is
function addNumbers(geometry, name, size, numbersAt) {
  const points = geometry.attributes.position;
  const numbers = new Float32Array(points.count * size);
  for (let i = 0; i < points.count; i++) {
    numbers.set(numbersAt(points.getX(i), points.getY(i), points.getZ(i)), i * size);
  }
  geometry.setAttribute(name, new THREE.BufferAttribute(numbers, size));
}

function addFabric(geometry, { weave, border, drape }) {
  const kind = weave ? WEAVES[weave.kind] : 0;
  const mark = new THREE.Color(weave ? weave.color : '#000000').toArray();
  const edge = new THREE.Color(border ? border.color : '#000000').toArray();
  const hang = drape ? [1, drape.spread, drape.floor] : [0, 0, 0];
  addNumbers(geometry, 'weave', 3, (x, y, z) =>
    weave ? [...weave.place(x, y, z), kind] : [0, 0, 0],
  );
  addNumbers(geometry, 'mark', 3, () => mark);
  addNumbers(geometry, 'border', 4, (x, y, z) => {
    return [...edge, border ? border.distance(x, y, z) : NO_BORDER];
  });
  addNumbers(geometry, 'drape', 3, () => hang);
  return geometry;
}

/* { paint, ink }: the baked shapes of a figure. boneNames lists the bones in the order of the skeleton. Both are the
   same corners; the triangles of the ink shape leave out the parts marked ink: false. */
export function bakeSkinned(parts, boneNames) {
  const boneNumber = new Map(boneNames.map((name, i) => [name, i]));
  const placed = parts.map(part => addFabric(addSkinning(placePart(part), part, boneNumber), part));
  const paint = mergeGeometries(placed);
  const ink = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(paint.attributes)) {
    ink.setAttribute(name, attribute);
  }
  const triangles = [];
  let firstCorner = 0;
  placed.forEach((geometry, i) => {
    if (parts[i].ink !== false) {
      for (const corner of geometry.index.array) triangles.push(corner + firstCorner);
    }
    firstCorner += geometry.attributes.position.count;
  });
  ink.setIndex(triangles);
  return { paint, ink };
}

/* Bones from a table of { name: [parentName or null, x, y, z] }, the place of each bone measured from its parent.
   Returns { bones: { name: Bone }, list: [Bone], names: [name], top: [Bones without a parent] }. */
export function makeBones(table) {
  const bones = {};
  const top = [];
  for (const [name, [parentName, x, y, z]] of Object.entries(table)) {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.set(x, y, z);
    bones[name] = bone;
    if (parentName) bones[parentName].add(bone);
    else top.push(bone);
  }
  const names = Object.keys(table);
  return { bones, list: names.map(name => bones[name]), names, top };
}

/* The two skinned meshes of a figure, bound to its bones. The root must hold the top bones already and be unturned at
   the origin while they are bound. */
export function skinnedMeshes(root, shapes, boneList, materials) {
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(boneList);
  const paint = new THREE.SkinnedMesh(shapes.paint, materials.paint);
  const ink = new THREE.SkinnedMesh(shapes.ink, materials.ink);
  for (const mesh of [paint, ink]) {
    root.add(mesh);
    mesh.bind(skeleton);
    // the bones move the shape far from where it was baked, so its bounds cannot be trusted
    mesh.frustumCulled = false;
  }
  paint.castShadow = true;
  paint.customDepthMaterial = shadowMaterial;
  paint.receiveShadow = true;
  return { paint, ink, skeleton };
}

// a share that grows from 0 below `from` to 1 above `to`, smoothly
export function ramp(from, to, value) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// shares between two bones: all to `lower` below `from`, all to `upper` above `to`
export function blendDown(lowerBone, upperBone, from, to) {
  return (x, y) => {
    const share = ramp(from, to, y);
    return { [lowerBone]: 1 - share, [upperBone]: share };
  };
}
