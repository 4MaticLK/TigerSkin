/* The open sea of the coast and ship sets: one skin of water from the shore to the horizon, with waves, foam where it is
   shallow, streaks of light and a lane of glitter under the sun or the moon. */
import * as THREE from 'three';
import { NOISE_SHADER } from '../noise.js';

const COLUMNS = 150;
const ROWS = 130;

/* The three looks of the water. deep and shallow are its colours, light the streaks on it, horizon the colour it fades
   into far away, glitter the sun's or moon's light on it. */
export const SEAS = {
  day: {
    deep: '#1f6f93',
    shallow: '#58b0ae',
    light: '#a5dbd9',
    horizon: '#6fb0c4',
    glitter: '#fff6d8',
    foam: '#f6f8f0',
  },
  sunset: {
    deep: '#35486f',
    shallow: '#7b7c95',
    light: '#d98f78',
    horizon: '#7a5468',
    glitter: '#ffd890',
    foam: '#f4d8c4',
  },
  night: {
    deep: '#14224a',
    shallow: '#2c4470',
    light: '#3f5c90',
    horizon: '#1e2d58',
    glitter: '#dfe8ff',
    foam: '#8fa2cc',
  },
};

/* look       one of SEAS
   level      the height of the water in metres
   heightAt   (x, z) -> the height of the ground, for the foam along the shore; leave it out on the open sea
   near       where the water starts, in metres toward the camera
   waves      how high they are, in metres
   The set must already have its sky. */
export function addSea(set, { look = 'day', level = -1, heightAt, near = 20, waves = 0.12 }) {
  const colors = SEAS[look];
  const { sunDirection } = set.sky;
  const positions = [];
  const depths = [];
  const indices = [];
  for (let row = 0; row <= ROWS; row++) {
    const z = near - (row / ROWS) ** 3.2 * 1300 - row * 0.42;
    for (let column = 0; column <= COLUMNS; column++) {
      const share = (column / COLUMNS) * 2 - 1;
      const x = Math.sign(share) * Math.abs(share) ** 2.6 * 1250 + share * 30;
      positions.push(x, level, z);
      depths.push(heightAt ? level - heightAt(x, z) : 9);
      if (row === ROWS || column === COLUMNS) continue;
      const here = row * (COLUMNS + 1) + column;
      const beyond = here + COLUMNS + 1;
      indices.push(here, here + 1, beyond, here + 1, beyond + 1, beyond);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('waterDepth', new THREE.Float32BufferAttribute(depths, 1));
  geometry.setIndex(indices);
  const sunLane = new THREE.Vector2(sunDirection.x, sunDirection.z).normalize();
  const sea = new THREE.Mesh(geometry, makeSeaMaterial(colors, waves, sunLane));
  sea.frustumCulled = false;
  set.scene.add(sea);
  set.waters.push(sea); // StageSet moves the time of all its waters
  return sea;
}

const asColor = color => ({ value: new THREE.Color(color) });

function makeSeaMaterial(colors, waves, sunLane) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      time: { value: 0 },
      waves: { value: waves },
      sunLane: { value: sunLane },
      deepColor: asColor(colors.deep),
      shallowColor: asColor(colors.shallow),
      lightColor: asColor(colors.light),
      horizonColor: asColor(colors.horizon),
      glitterColor: asColor(colors.glitter),
      foamColor: asColor(colors.foam),
    },
    vertexShader: `
      uniform float time;
      uniform float waves;
      attribute float waterDepth;
      varying float depthHere;
      varying float lift;
      varying vec3 place;
      void main() {
        place = position;
        float away = distance(position, cameraPosition);
        lift = sin(position.x * 0.31 + position.z * 0.5 + time * 0.9) * 0.5;
        lift += sin(position.x * -0.47 + position.z * 0.83 + time * 1.3) * 0.3;
        lift += sin(position.x * 1.1 + position.z * 1.7 - time * 1.9) * 0.2;
        float share = waves * smoothstep(0.0, 1.2, waterDepth) + 0.03;
        place.y += lift * share * (1.0 - smoothstep(60.0, 220.0, away));
        depthHere = waterDepth + lift * 0.06;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.0);
      }`,
    /* The noise is read at a scale that grows with the distance, so streaks keep about the same size on the screen: big
       enough near the horizon not to shimmer. */
    fragmentShader: `
      uniform float time;
      uniform vec2 sunLane;
      uniform vec3 deepColor;
      uniform vec3 shallowColor;
      uniform vec3 lightColor;
      uniform vec3 horizonColor;
      uniform vec3 glitterColor;
      uniform vec3 foamColor;
      varying float depthHere;
      varying float lift;
      varying vec3 place;
      ${NOISE_SHADER}
      float streaks(float size, float shift) {
        vec2 spot = vec2(place.x / size, place.z / (size * (0.35 + size * 0.22)));
        return smoothRandom(spot * vec2(1.1, 2.6) + vec2(time * 0.22 + shift, time * 0.35));
      }
      float scaled(float away, float shift) {
        float octave = max(0.0, log2(away / 9.0));
        float size = exp2(floor(octave));
        return mix(streaks(size, shift), streaks(size * 2.0, shift), fract(octave));
      }
      void main() {
        float away = distance(place, cameraPosition);
        float deep = smoothstep(0.05, 1.7, depthHere);
        vec3 color = mix(shallowColor, deepColor, deep);
        float first = scaled(away, 0.0);
        float second = scaled(away * 0.6, 17.0);
        color = mix(color, color * 0.8, smoothstep(0.42, 0.36, second) * 0.6);
        color = mix(color, lightColor, smoothstep(0.64, 0.7, first) * 0.45);
        color = mix(color, lightColor, smoothstep(0.25, 0.9, lift) * 0.18);
        color = mix(color, horizonColor, smoothstep(25.0, 420.0, away) * 0.85);
        // the lane of light: sparks that thicken toward its middle
        vec2 look = normalize(place.xz - cameraPosition.xz);
        float toSun = max(dot(look, sunLane), 0.0);
        float lane = pow(toSun, 70.0) * 0.33 + pow(toSun, 700.0) * 0.22;
        float spark = smoothstep(0.0, 0.05, second + lane - 0.9 + first * 0.16);
        color = mix(color, glitterColor, spark * 0.9 * step(0.02, lane));
        // foam: a line that runs up the sand and back, and lace behind it
        float surge = sin(time * 0.7 + place.x * 0.12) * 0.07;
        float lace = smoothRandom(place.xz * 2.3 + vec2(time * 0.1, 0.0));
        float shoreline = depthHere + surge + (lace - 0.5) * 0.2;
        float foam = smoothstep(0.2, 0.1, shoreline);
        float breaker = smoothstep(0.06, 0.0, abs(shoreline - 0.42 - surge)) * smoothstep(0.35, 0.6, lace);
        color = mix(color, foamColor, max(foam * 0.9, breaker * 0.75));
        float edge = smoothstep(-0.02, 0.05, shoreline);
        gl_FragColor = vec4(color, edge * mix(0.8, 1.0, deep));
        #include <colorspace_fragment>
      }`,
  });
}
