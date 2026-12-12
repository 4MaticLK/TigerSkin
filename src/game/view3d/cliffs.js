/* Cliffs and walls: the `cliffs` lines of a region's map. A line without `wall` is a ridge of rock, built from rounded,
   stacked crags in the manner of the painted rocks of Persian books: a broad base, ledges, peaks, and fallen boulders
   at its foot. A line with `wall` is a built wall with towers at its ends and corners; a thin one (narrower than
   two metres) is a gate between two towers.

   World.blocked() in world.js stops everyone within half the line's width (plus their own radius) of its middle, so
   the rock and the walls stand on exactly that band: nobody walks into stone, and nobody is stopped by air. */
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, lerp, rng } from '../engine/core.js';
import { buildWalls } from './walls.js';
import { smoothstep, toMetres } from './measure.js';
import { NOISE_SHADER, layeredNoise, smoothNoise } from './noise.js';
import { LIGHT_STEPS, inkMaterial, mixColor } from './shapes.js';

export function makeCliffs(land) {
  const group = new THREE.Group();
  const rocks = land.cliffs.filter(cliff => !cliff.isWall);
  const walls = land.cliffs.filter(cliff => cliff.isWall);
  if (rocks.length) group.add(buildRocks(land, rocks));
  if (walls.length) group.add(buildWalls(land, walls, makeStoneMaterial(true)));
  return group;
}

/* ---------- the material ----------
   Toon light in steps, with the stone's own pattern painted on by its height in the world: for rock, layers of
   sandstone and their dark seams; for a wall, courses of masonry with their joints. Flat tops are left plain. */
export function makeStoneMaterial(isMasonry) {
  const material = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: LIGHT_STEPS });
  // the sunny side throws the shadow; the far side, three.js's own choice, left stripes of light on walls in shade
  material.shadowSide = THREE.FrontSide;
  // three.js would take both kinds for one, as they are changed by the same code below
  material.customProgramCacheKey = () => (isMasonry ? 'masonry' : 'strata');
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 stonePoint;\nvarying float stoneUp;',
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        stonePoint = (modelMatrix * vec4(transformed, 1.0)).xyz;
        stoneUp = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz).y;`,
      );
    const pattern = isMasonry ? MASONRY_PATTERN : STRATA_PATTERN;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 stonePoint;\nvarying float stoneUp;\n${NOISE_SHADER}`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${pattern}`);
  };
  return material;
}

const STRATA_PATTERN = `
  float side = 1.0 - smoothstep(0.55, 0.85, abs(stoneUp));
  float strata = stonePoint.y * 0.9 + smoothRandom(stonePoint.xz * 0.09) * 2.4;
  float seam = fract(strata);
  float seamShade = smoothstep(0.8, 0.88, seam) * (1.0 - smoothstep(0.92, 0.99, seam));
  diffuseColor.rgb *= 1.0 - side * (0.07 * step(0.5, fract(strata * 0.5)) + 0.3 * seamShade);
  diffuseColor.rgb *= 0.9 + 0.2 * smoothRandom(stonePoint.xz * 0.45 + stonePoint.y * 0.6);`;

const MASONRY_PATTERN = `
  float side = 1.0 - smoothstep(0.55, 0.85, abs(stoneUp));
  float course = stonePoint.y / 0.55;
  float along = (stonePoint.x + stonePoint.z) / 1.1 + floor(course) * 0.5;
  float joint = max(smoothstep(0.9, 0.97, fract(course)), smoothstep(0.92, 0.98, fract(along)));
  diffuseColor.rgb *= 1.0 - side * 0.2 * joint;
  diffuseColor.rgb *= 0.93 + 0.1 * smoothRandom(floor(vec2(along, course)) * 1.7);`;

/* ---------- rock ---------- */
// three tiers of crags, from the broad base to the peaks: size across (a share of the line's half width), height (a
// share of the cliff's height) at their middle and their top, how far apart (a share of their size across), how
// many are left out, and how fine their shape is
const TIERS = [
  { across: 1, middle: 0, top: 0.5, flatAt: 0.84, spacing: 0.55, gaps: 0, detail: 2 },
  { across: 0.72, middle: 0.42, top: 0.78, flatAt: 0.82, spacing: 0.6, gaps: 0.12, detail: 2 },
  { across: 0.44, middle: 0.68, top: 1, flatAt: 2, spacing: 0.85, gaps: 0.3, detail: 1 },
];
const BASE_REACH = 7; // map pixels the foot of the rock reaches past half the line's width (everyone is 14 to 18 wide)

function buildRocks(land, cliffs) {
  const palette = land.spec.pal;
  const random = rng(land.seed + 900);
  const solids = [];
  const outlines = [];
  const ledge = ledgeColor(land);
  for (const cliff of cliffs) {
    const line = measureLine(cliff.points);
    const isInside = [line.points[0], line.points.at(-1)].map(
      point => land.distanceOutside(...point) < 1,
    );
    const halfMetres = toMetres(cliff.halfWidth + BASE_REACH);
    TIERS.forEach((tier, tierIndex) => {
      const step = cliff.halfWidth * tier.across * tier.spacing;
      for (let along = 0; along <= line.length; along += step * (0.8 + random() * 0.4)) {
        if (random() < tier.gaps) continue;
        const toStart = isInside[0] ? along : Infinity;
        const toEnd = isInside[1] ? line.length - along : Infinity;
        const ending = smoothstep(0, cliff.halfWidth * (1.5 + tierIndex), Math.min(toStart, toEnd));
        if (tierIndex === 2 && ending < 0.7) continue;
        const [x, y, angle] = line.pointAt(along);
        const height = cliffHeight(land, cliff, along) * (tierIndex ? ending : 0.6 + 0.4 * ending);
        const aside = tierIndex ? (random() - 0.5) * 0.3 * cliff.halfWidth : 0;
        const across = halfMetres * tier.across * (tierIndex ? 0.9 + random() * 0.2 : 1);
        const ground = land.heightAt(x, y) - 0.4;
        const lump = makeCrag(random, tier.detail, {
          across,
          along: across * (1 + random() * 0.35 * ending),
          up: height * (tier.top - tier.middle),
          flatAt: tier.flatAt,
          colors: cragColors(palette, ledge, random),
        });
        const place = new THREE.Matrix4().compose(
          new THREE.Vector3(
            toMetres(x - Math.sin(angle) * aside),
            ground + height * tier.middle,
            toMetres(y + Math.cos(angle) * aside),
          ),
          new THREE.Quaternion().setFromAxisAngle(
            new THREE.Vector3(0, 1, 0),
            -angle + (random() - 0.5) * 0.5,
          ),
          new THREE.Vector3(1, 1, 1),
        );
        solids.push(lump.solid.applyMatrix4(place));
        outlines.push(lump.outline.applyMatrix4(place));
      }
    });
    scatterBoulders(land, cliff, line, random, solids, ledge);
  }
  const rock = new THREE.Mesh(mergeGeometries(solids), makeStoneMaterial(false));
  rock.castShadow = true;
  rock.receiveShadow = true;
  rock.add(new THREE.Mesh(mergeGeometries(outlines), inkMaterial));
  return rock;
}

// how high the cliff stands at a distance along its line, in metres: about three times its half width
function cliffHeight(land, cliff, along) {
  const swell = layeredNoise(along / 260, cliff.halfWidth / 40, land.seed + 31, 2);
  return toMetres(cliff.halfWidth) * (2.5 + swell * 1.7) * (cliff.tallness || 1);
}

// what grows or lies on the flat tops of the rock
function ledgeColor(land) {
  const palette = land.spec.pal;
  if (land.ground === 'snow') return '#eef1f4';
  if (land.ground === 'desert') return palette.sand || palette.light;
  return mixColor(palette.grass[0], palette.dark, 0.25);
}

function cragColors(palette, ledge, random) {
  const face = mixColor(palette.rock, palette.rockDark, random() * 0.45);
  return { face, top: mixColor(face, ledge, 0.75), foot: mixColor(face, palette.rockDark, 0.5) };
}

// boulders fallen at the foot of the rock, inside the band nobody can walk into
function scatterBoulders(land, cliff, line, random, solids, ledge) {
  for (let along = 0; along <= line.length; along += 14) {
    if (random() < 0.45) continue;
    const [x, y, angle] = line.pointAt(along);
    const side = random() < 0.5 ? -1 : 1;
    const size = 0.5 + random() * 0.9;
    const out = side * (cliff.halfWidth + BASE_REACH + 2 - size * 11 - random() * 4);
    const boulderX = x - Math.sin(angle) * out;
    const boulderY = y + Math.cos(angle) * out;
    const boulder = makeCrag(random, 1, {
      across: size,
      along: size * (1 + random() * 0.5),
      up: size * 0.8,
      flatAt: 2,
      colors: cragColors(land.spec.pal, ledge, random),
    });
    const place = new THREE.Matrix4().compose(
      new THREE.Vector3(
        toMetres(boulderX),
        land.heightAt(boulderX, boulderY) - size * 0.25,
        toMetres(boulderY),
      ),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), random() * TAU),
      new THREE.Vector3(1, 1, 1),
    );
    solids.push(boulder.solid.applyMatrix4(place));
  }
}

/* One crag: a ball pushed out into a rounded block with steep sides (a superellipsoid), roughened by noise, its top cut
   flat into a ledge at flatAt of its height. Its middle is at the origin, x along the cliff, z across it.
   Returns the painted shape (flat faces) and the shape for its ink outline (smooth, so the line does not break). */
function makeCrag(random, detail, { across, along, up, flatAt, colors }) {
  const ball = new THREE.IcosahedronGeometry(1, detail);
  ball.deleteAttribute('normal');
  ball.deleteAttribute('uv');
  const shape = mergeVertices(ball);
  const seed = Math.floor(random() * 1000);
  const buttresses = 7 + (seed % 4);
  const position = shape.attributes.position;
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    const rise = point.y;
    const ring = Math.hypot(point.x, point.z) || 1;
    // steep sides: the ring at each height is wider than a ball's
    const width = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(rise), 3.2)), 1 / 3.2);
    // upright buttresses with clefts between them, the same from foot to top
    const sector = Math.floor((Math.atan2(point.z, point.x) / TAU + 0.5) * buttresses);
    const buttress = 0.84 + 0.16 * smoothNoise(sector * 7.3 + 0.5, seed, 5);
    const grain = smoothNoise(point.x * 1.6 + seed, point.y * 1.6 + point.z * 1.3, seed);
    const rough = buttress * (0.86 + 0.28 * grain);
    const reach = width * Math.min(1, rough); // never past the band that blocks the way
    const x = (point.x / ring) * reach * along;
    const z = (point.z / ring) * reach * across;
    let y = rise * up * (0.92 + 0.16 * smoothNoise(point.x * 2.3 + seed, point.z * 2.3, seed + 1));
    if (y > up * flatAt) y = lerp(up * flatAt, y, 0.12);
    position.setXYZ(i, x, y, z);
  }
  shape.computeVertexNormals();
  const solid = shape.toNonIndexed();
  solid.computeVertexNormals();
  paintCrag(solid, colors, up);
  return { solid, outline: shape };
}

// faces that look up are the ledge's colour, the rest the rock's, darker toward the foot
function paintCrag(geometry, colors, up) {
  const normals = geometry.attributes.normal;
  const positions = geometry.attributes.position;
  const face = new THREE.Color(colors.face);
  const top = new THREE.Color(colors.top);
  const foot = new THREE.Color(colors.foot);
  const paint = new THREE.Color();
  const values = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i += 3) {
    const facingUp = (normals.getY(i) + normals.getY(i + 1) + normals.getY(i + 2)) / 3;
    const height = (positions.getY(i) + positions.getY(i + 1) + positions.getY(i + 2)) / 3;
    paint.copy(foot).lerp(face, smoothstep(-up, up * 0.3, height));
    paint.lerp(top, smoothstep(0.7, 0.85, facingUp));
    for (let k = 0; k < 3; k++) values.set([paint.r, paint.g, paint.b], (i + k) * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(values, 3));
}

/* ---------- lines ---------- */
// a line of map points that can be walked along: pointAt(distance) is [x, y, angle of the line there]
export function measureLine(points) {
  const starts = [0];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    starts.push(starts[i - 1] + Math.hypot(bx - ax, by - ay));
  }
  const length = starts.at(-1);
  const pointAt = distance => {
    const along = Math.max(0, Math.min(length, distance));
    let i = 1;
    while (i < points.length - 1 && starts[i] < along) i++;
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const share = (along - starts[i - 1]) / (starts[i] - starts[i - 1] || 1);
    return [lerp(ax, bx, share), lerp(ay, by, share), Math.atan2(by - ay, bx - ax)];
  };
  return { points, length, pointAt };
}
