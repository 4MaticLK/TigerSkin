/* The mountains on the horizon: chains of peaks in rings around the map, painted in facets of light and shade, their
   feet lost in the haze. Toward the open sea they sink away. */
import * as THREE from 'three';
import { TAU } from '../engine/core.js';
import { mixColor } from './shapes.js';
import { NOISE_SHADER, layeredNoise } from './noise.js';

const STEPS = 420; // points around one ring
const FOOT = -30; // metres: the rings start this far below the map, so no gap shows over a hill

/* One chain, an entry of a sky's `ridges`: [distance, height, colour, snow]. `haze` is the colour its foot fades into.
   `sea` is shared by all chains: { value: Vector3 } whose x and z point out to sea, 0 where there is none. */
export function makeRidge([distance, height, color, snow], haze, sea) {
  const positions = [];
  const rises = [];
  const indices = [];
  for (let i = 0; i <= STEPS; i++) {
    const angle = (i / STEPS) * TAU;
    // the noise is read along a circle, so the ring closes without a step
    const aroundX = Math.cos(angle) * 5 + 40;
    const aroundY = Math.sin(angle) * 5 + 40;
    const broad = layeredNoise(aroundX * 0.9, aroundY * 0.9, distance, 2);
    const jagged = layeredNoise(aroundX * 5, aroundY * 5, distance + 3, 4);
    const peak = height * (0.25 + broad * 0.75) * (0.62 + jagged * 0.6);
    for (const [level, rise] of [
      [FOOT, 0],
      [peak, 1],
    ]) {
      // prettier-ignore
      positions.push(Math.cos(angle) * distance, level, Math.sin(angle) * distance);
      rises.push(rise);
    }
    if (i === STEPS) continue;
    const here = i * 2;
    indices.push(here, here + 1, here + 2, here + 2, here + 1, here + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('rise', new THREE.Float32BufferAttribute(rises, 1));
  geometry.setIndex(indices);
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      haze: { value: new THREE.Color(haze) },
      rock: { value: new THREE.Color(color) },
      shadedRock: { value: new THREE.Color(mixColor(color, '#3c4a62', 0.24)) },
      snow: { value: new THREE.Color(snow || color) },
      // the height above which snow lies, in metres; far above the peaks for a chain without any
      snowLine: { value: snow ? height * 0.46 : 1e6 },
      sea,
      size: { value: height },
    },
    vertexShader: `
      attribute float rise;
      uniform vec3 sea;
      varying float riseHere;
      varying vec3 pointHere;
      void main() {
        riseHere = rise;
        pointHere = position;
        vec3 placed = position;
        float seaward = dot(normalize(position.xz), sea.xz);
        float sunken = length(sea.xz) * smoothstep(-0.3, 0.15, seaward);
        placed.y = mix(placed.y, ${FOOT.toFixed(1)}, sunken);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(placed, 1.0);
      }`,
    // facets: two slanting grains of noise crossed, so the light breaks along the shoulders of the mountain
    fragmentShader: `
      uniform vec3 haze;
      uniform vec3 rock;
      uniform vec3 shadedRock;
      uniform vec3 snow;
      uniform float snowLine;
      uniform float size;
      varying float riseHere;
      varying vec3 pointHere;
      ${NOISE_SHADER}
      void main() {
        float around = atan(pointHere.z, pointHere.x) * length(pointHere.xz) / size;
        float up = pointHere.y / size;
        float left = smoothRandom(vec2(around * 4.0 + up * 5.0, up * 1.6 + 11.0));
        float right = smoothRandom(vec2(around * 4.0 - up * 5.0, up * 1.6 + 47.0));
        float lit = smoothstep(-0.05, 0.05, left - right);
        vec3 color = mix(shadedRock, rock, lit);
        float ragged = (left + right - 1.0) * size * 0.3;
        float snowy = smoothstep(-0.02, 0.06, (pointHere.y + ragged - snowLine) / size);
        color = mix(color, mix(mix(shadedRock, snow, 0.62), snow, lit), snowy);
        color = mix(haze, color, smoothstep(0.0, 0.85, riseHere));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const ridge = new THREE.Mesh(geometry, material);
  ridge.frustumCulled = false;
  return ridge;
}
