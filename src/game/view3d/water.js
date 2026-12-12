/* Water: rivers that wind across a map, and the sea, which reaches from the beach to the horizon. */
import * as THREE from 'three';
import { alongPoly } from '../engine/world.js';
import { toMetres } from './measure.js';
import { NOISE_SHADER } from './noise.js';

/* ---------- the shore ----------
   A sea is a wide `water` line along one edge of the map (the maps of the ports and coasts). Its shore is the edge of
   that band nearest the land; everything beyond it, out past the edge of the map, is sea. */
export class Shore {
  constructor(water, edges) {
    this.points = water.pts;
    this.halfWidth = water.w / 2;
    this.side = nearestSide(water.pts, edges);
    // along the shore: x for a sea at the top or bottom of the map, y for one at its left or right
    this.isAcross = this.side === 'top' || this.side === 'bottom';
    this.towardSea = this.side === 'bottom' || this.side === 'right' ? 1 : -1;
    const ordered = water.pts.map(([x, y]) => (this.isAcross ? [x, y] : [y, x]));
    this.line = ordered.sort((a, b) => a[0] - b[0]);
  }

  // where the middle of the band lies across the map at a point along the shore (held flat past its ends)
  middleAt(along) {
    const line = this.line;
    if (along <= line[0][0]) return line[0][1];
    for (let i = 1; i < line.length; i++) {
      const [startAlong, startAcross] = line[i - 1];
      const [endAlong, endAcross] = line[i];
      if (along > endAlong) continue;
      const share = (along - startAlong) / (endAlong - startAlong || 1);
      return startAcross + (endAcross - startAcross) * share;
    }
    return line.at(-1)[1];
  }

  // map pixels past the shore: positive at sea, negative on land
  seaward(x, y) {
    const along = this.isAcross ? x : y;
    const across = this.isAcross ? y : x;
    const shore = this.middleAt(along) - this.towardSea * this.halfWidth;
    return (across - shore) * this.towardSea;
  }

  // the map point `out` pixels past the shore at a point `along` it
  pointAt(along, out) {
    const across = this.middleAt(along) - this.towardSea * this.halfWidth + out * this.towardSea;
    return this.isAcross ? [along, across] : [across, along];
  }
}

function nearestSide(points, edges) {
  const middleX = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const middleY = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  const gaps = {
    top: middleY - edges.top,
    bottom: edges.bottom - middleY,
    left: middleX - edges.left,
    right: edges.right - middleX,
  };
  return Object.keys(gaps).reduce((best, side) => (gaps[side] < gaps[best] ? side : best));
}

/* ---------- the sea ----------
   One sheet of water from a little inside the shore to far past the horizon. Near the land its points are close
   together and carry the depth of the water under them, which colours it and moves the breakers; out at sea they are
   far apart. */
const NEAR_STEP = 30; // map pixels between points of the sheet near the land
const FAR_REACH = 40000; // map pixels: how far the sea reaches past the land on every side

function seaSteps(from, to, step) {
  const steps = [];
  for (let value = from; value < to; value += step) steps.push(value);
  steps.push(to);
  return steps;
}

// steps that widen as they go out, for the open sea
function widening(from, direction, count) {
  const steps = [];
  for (let i = 1; i <= count; i++) steps.push(from + direction * FAR_REACH * (i / count) ** 2);
  return steps;
}

export function makeSea(land, shore, time) {
  const alongFrom = shore.isAcross ? land.left : land.top;
  const alongTo = shore.isAcross ? land.left + land.width : land.top + land.height;
  const alongs = [
    ...widening(alongFrom, -1, 6).reverse(),
    ...seaSteps(alongFrom, alongTo, NEAR_STEP),
    ...widening(alongTo, 1, 6),
  ];
  const nearOut = 1200; // map pixels from the shore that carry their true depth
  const outs = [-120, ...seaSteps(-90, nearOut, NEAR_STEP), ...widening(nearOut, 1, 10)];
  const positions = [];
  const depths = [];
  const shoreDistances = [];
  const indices = [];
  for (const along of alongs) {
    for (const out of outs) {
      const [x, y] = shore.pointAt(along, out);
      positions.push(toMetres(x), land.waterLevel, toMetres(y));
      const isNear = out <= nearOut && along >= alongFrom && along <= alongTo;
      depths.push(isNear ? land.waterLevel - land.heightAt(x, y) : 8);
      shoreDistances.push(toMetres(out));
    }
  }
  for (let i = 0; i < alongs.length - 1; i++) {
    for (let k = 0; k < outs.length - 1; k++) {
      const here = i * outs.length + k;
      const next = here + outs.length;
      indices.push(here, here + 1, next, here + 1, next + 1, next);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('waterDepth', new THREE.Float32BufferAttribute(depths, 1));
  geometry.setAttribute('shoreDistance', new THREE.Float32BufferAttribute(shoreDistances, 1));
  geometry.setIndex(indices);
  const sea = new THREE.Mesh(geometry, makeSeaMaterial(land.spec.pal, time));
  sea.frustumCulled = false;
  sea.receiveShadow = false;
  sea.onBeforeRender = catchSkyLight;
  return sea;
}

// the water is lit by the sky over it: sky.js keeps the sun's direction and the strength of the light in userData
function catchSkyLight(renderer, scene, camera, geometry, material) {
  const { sunDirection, waterLight } = scene.userData;
  if (sunDirection && material.uniforms.sunDirection) {
    material.uniforms.sunDirection.value.copy(sunDirection);
  }
  if (waterLight) material.uniforms.skyLight.value.copy(waterLight);
}

function makeSeaMaterial(palette, time) {
  return new THREE.ShaderMaterial({
    transparent: true,
    fog: true,
    side: THREE.DoubleSide, // its points run one way or the other, by the side of the map the sea lies on
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      time,
      deepColor: { value: new THREE.Color(palette.water) },
      shallowColor: { value: new THREE.Color(palette.shallow || palette.waterLight) },
      lightColor: { value: new THREE.Color(palette.waterLight) },
      sunDirection: { value: new THREE.Vector3(0, 1, 0) },
      skyLight: { value: new THREE.Color('#ffffff') },
    },
    vertexShader: `
      attribute float waterDepth;
      attribute float shoreDistance;
      uniform float time;
      varying float depthHere;
      varying float fromShore;
      varying vec3 worldPoint;
      #include <fog_pars_vertex>
      void main() {
        depthHere = waterDepth;
        fromShore = shoreDistance;
        vec3 moved = position;
        // a slow swell, flattened where the water is thin
        moved.y += sin(position.x * 0.21 + time * 1.1) * cos(position.z * 0.17 + time * 0.7) * 0.06 * clamp(waterDepth, 0.0, 1.0);
        worldPoint = (modelMatrix * vec4(moved, 1.0)).xyz;
        vec4 mvPosition = modelViewMatrix * vec4(moved, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    /* Bands of colour from the pale shallows to the deep, lines of breakers running in to the beach along the lines of
       equal depth, a fringe of foam where the water runs out on the sand, and flecks of sun glitter. */
    fragmentShader: `
      uniform float time;
      uniform vec3 deepColor;
      uniform vec3 shallowColor;
      uniform vec3 lightColor;
      uniform vec3 skyLight;
      uniform vec3 sunDirection;
      varying float depthHere;
      varying float fromShore;
      varying vec3 worldPoint;
      #include <fog_pars_fragment>
      ${NOISE_SHADER}
      void main() {
        vec2 spot = worldPoint.xz;
        float ripple = smoothRandom(spot * 0.35 + vec2(time * 0.25, time * 0.1));
        float broad = smoothRandom(spot * 0.04 + vec2(time * 0.02, 0.0));
        float deep = smoothstep(0.15, 3.2, depthHere + (ripple - 0.5) * 0.4);
        vec3 color = mix(shallowColor, deepColor, deep);
        color = mix(color, deepColor * 0.82, smoothstep(0.4, 0.9, broad) * 0.5 * deep);
        // breakers: lines that roll in to the shore, strongest in the shallows
        float roll = fract(depthHere * 0.9 + time * 0.16 + ripple * 0.25);
        float breaker = smoothstep(0.86, 0.93, roll) * (1.0 - smoothstep(0.95, 1.0, roll));
        breaker *= smoothstep(2.4, 0.5, depthHere) * smoothstep(0.02, 0.2, depthHere);
        color = mix(color, vec3(0.96, 0.97, 0.93), breaker * 0.85);
        // the wash: foam where the water runs thin over the sand, going and coming with the waves
        float wash = 0.12 + 0.08 * sin(time * 0.9 + spot.x * 0.05);
        float foam = smoothstep(wash + 0.1, wash - 0.02, depthHere + (ripple - 0.5) * 0.12);
        color = mix(color, vec3(0.97, 0.97, 0.94), foam * 0.9);
        // streaks of light on the open water
        float streak = smoothRandom(vec2(spot.x * 0.05 + ripple * 1.5, spot.y * 0.5 - time * 0.2));
        color = mix(color, lightColor, smoothstep(0.72, 0.8, streak) * 0.45 * deep);
        // sun glitter: small bright flecks where the rippled water turns the sun toward the eye
        vec3 toEye = normalize(cameraPosition - worldPoint);
        float tilt = smoothRandom(spot * 1.7 + vec2(time * 0.6, -time * 0.45)) - 0.5;
        float tiltOther = smoothRandom(spot * 1.9 + vec2(-time * 0.5, time * 0.55) + 17.0) - 0.5;
        vec3 surface = normalize(vec3(tilt * 0.9, 1.0, tiltOther * 0.9));
        float glint = pow(max(dot(reflect(-toEye, surface), sunDirection), 0.0), 60.0);
        float sparkle = step(0.55, glint) * step(0.55, smoothRandom(spot * 5.0 + time * 1.5));
        color *= skyLight;
        color += vec3(1.0, 0.96, 0.86) * sparkle * 0.85 * max(sunDirection.y, 0.15) * deep;
        float edge = smoothstep(-0.03, 0.05, depthHere);
        gl_FragColor = vec4(color, edge * mix(0.8, 1.0, deep));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/* ---------- rivers ---------- */
const ACROSS = 10; // strips from bank to bank

export function makeRiver(land, river) {
  const points = alongPoly(river.points, 12); // [x, y, angle] every 1.2 metres
  const positions = [];
  const flow = [];
  const depths = [];
  const indices = [];
  const halfWidth = river.halfWidth + 20;
  points.forEach(([x, y], i) => {
    const before = points[Math.max(0, i - 4)];
    const after = points[Math.min(points.length - 1, i + 4)];
    const angle = Math.atan2(after[1] - before[1], after[0] - before[0]);
    for (let strip = 0; strip <= ACROSS; strip++) {
      const offset = (strip / ACROSS - 0.5) * 2 * halfWidth;
      const pointX = x - Math.sin(angle) * offset;
      const pointY = y + Math.cos(angle) * offset;
      positions.push(toMetres(pointX), land.waterLevel, toMetres(pointY));
      flow.push(i * 1.2, toMetres(offset));
      depths.push(land.waterLevel - land.heightAt(pointX, pointY));
      if (i === points.length - 1 || strip === ACROSS) continue;
      const here = i * (ACROSS + 1) + strip;
      const next = here + ACROSS + 1;
      indices.push(here, here + 1, next, here + 1, next + 1, next);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(flow, 2));
  geometry.setAttribute('waterDepth', new THREE.Float32BufferAttribute(depths, 1));
  geometry.setIndex(indices);
  const water = new THREE.Mesh(geometry, makeRiverMaterial(land.spec.pal));
  water.onBeforeRender = catchSkyLight;
  return water;
}

function makeRiverMaterial(palette) {
  return new THREE.ShaderMaterial({
    transparent: true,
    fog: true,
    side: THREE.DoubleSide,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      time: { value: 0 },
      deepColor: { value: new THREE.Color(palette.water) },
      shallowColor: { value: new THREE.Color(palette.shallow || palette.waterLight) },
      lightColor: { value: new THREE.Color(palette.waterLight) },
      skyLight: { value: new THREE.Color('#ffffff') },
    },
    vertexShader: `
      attribute float waterDepth;
      varying float depthHere;
      varying vec2 flow;
      #include <fog_pars_vertex>
      void main() {
        depthHere = waterDepth;
        flow = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    // flat bands of colour with long streaks of light drifting downstream, and foam where the water is thin
    fragmentShader: `
      uniform float time;
      uniform vec3 deepColor;
      uniform vec3 shallowColor;
      uniform vec3 lightColor;
      uniform vec3 skyLight;
      varying float depthHere;
      varying vec2 flow;
      #include <fog_pars_fragment>
        ${NOISE_SHADER}
      void main() {
        float ripple = smoothRandom(vec2(flow.x * 0.5 - time * 0.9, flow.y * 2.2 + time * 0.15));
        float streak = smoothRandom(vec2(flow.x * 0.22 - time * 0.55, flow.y * 3.4 + ripple));
        float deep = smoothstep(0.1, 0.8, depthHere + ripple * 0.15);
        vec3 color = mix(shallowColor, deepColor, deep);
        color = mix(color, lightColor, smoothstep(0.66, 0.7, streak) * 0.75);
        float foam = smoothstep(0.16, 0.05, depthHere + (ripple - 0.5) * 0.16);
        color = mix(color, vec3(0.95, 0.96, 0.9), foam * 0.8);
        color *= skyLight;
        float edge = smoothstep(-0.02, 0.06, depthHere);
        gl_FragColor = vec4(color, edge * mix(0.75, 0.94, deep));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}
