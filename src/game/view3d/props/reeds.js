/* A bed of reeds: tall pale stalks in clumps, some with brown heads, swaying in the wind. They block no one and part
   for no one, as on the painted map. One instanced mesh for the whole bed. */
import * as THREE from 'three';
import { TAU, rng } from '../../engine/core.js';
import { toMetres } from '../measure.js';
import { mixColor } from '../shapes.js';

const STALK_COLORS = ['#c8b878', '#a8a05a', '#8a8a4a', '#d8c88a']; // as the map paints them
const HEAD_COLOR = '#6a4a2a';
const BLADES = 7; // stalks in a clump
const CLUMPS_PER_TUFT = 6; // the map's tufts are small: a bed in 3D needs more of them to look thick

// one clump: thin tapering blades leaning out from the middle, two of them with a cattail head
function makeClump() {
  const positions = [];
  const colors = [];
  const random = rng(7);
  const paint = new THREE.Color();
  const pushPoint = (x, y, z, color) => {
    positions.push(x, y, z);
    paint.set(color);
    colors.push(paint.r, paint.g, paint.b);
  };
  for (let blade = 0; blade < BLADES; blade++) {
    const angle = (blade / BLADES) * TAU + random();
    const lean = 0.1 + random() * 0.25;
    const height = 1.7 + random() * 1.1;
    const width = 0.075;
    const color = STALK_COLORS[blade % STALK_COLORS.length];
    const foot = mixColor(color, '#3a3a1a', 0.5);
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const sideX = -dz * width;
    const sideZ = dx * width;
    const bottom = [dx * 0.08, 0, dz * 0.08];
    const top = [bottom[0] + dx * lean * height, height, bottom[2] + dz * lean * height];
    pushPoint(bottom[0] - sideX, 0, bottom[2] - sideZ, foot);
    pushPoint(bottom[0] + sideX, 0, bottom[2] + sideZ, foot);
    pushPoint(top[0], top[1], top[2], color);
    if (blade % 4 !== 0) continue;
    // a cattail: a little brown spindle near the top of the stalk
    const headAt = [top[0] * 0.9, height * 0.9, top[2] * 0.9];
    const thick = 0.06;
    for (const [ax, az] of [
      [thick, 0],
      [0, thick],
    ]) {
      pushPoint(headAt[0] - ax, headAt[1] - 0.2, headAt[2] - az, HEAD_COLOR);
      pushPoint(headAt[0] + ax, headAt[1] - 0.2, headAt[2] + az, HEAD_COLOR);
      pushPoint(headAt[0] + ax, headAt[1] + 0.2, headAt[2] + az, HEAD_COLOR);
      pushPoint(headAt[0] - ax, headAt[1] - 0.2, headAt[2] - az, HEAD_COLOR);
      pushPoint(headAt[0] + ax, headAt[1] + 0.2, headAt[2] + az, HEAD_COLOR);
      pushPoint(headAt[0] - ax, headAt[1] + 0.2, headAt[2] - az, HEAD_COLOR);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  // stalks lit from above whichever way they face, as the grass of meadow.js is
  const normals = new Float32Array(positions.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return geometry;
}

// the stalks sway with the shared clock: the higher up, the more
function makeReedMaterial(time) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    shader.uniforms.time = time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float time;')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = vec3(position);
      vec3 clumpAt = (modelMatrix * instanceMatrix[3]).xyz;
      float bendable = position.y * position.y * 0.06;
      float gust = sin(time * 1.3 + clumpAt.x * 0.17 + clumpAt.z * 0.11);
      float flutter = sin(time * 3.7 + clumpAt.x * 1.3 + clumpAt.z * 1.9) * 0.3;
      vec2 push = vec2(0.35 + 0.45 * gust + flutter, 0.15 * gust) * bendable;
      mat2 clumpTurn = mat2(instanceMatrix[0].xz, instanceMatrix[2].xz);
      transformed.xz += push * clumpTurn / max(0.2, length(instanceMatrix[0].xz));`,
      );
  };
  return material;
}

let sharedClump = null;

export function makeReeds(prop, palette, place) {
  sharedClump ||= makeClump();
  const random = rng(prop.x * 5 + prop.y);
  const count = (prop.n || 140) * CLUMPS_PER_TUFT;
  const radius = prop.r;
  const squash = prop.squash || 0.7;
  const land = place?.land;
  const groundHere = land ? land.heightAt(prop.x, prop.y) : 0;
  const reeds = new THREE.InstancedMesh(
    sharedClump,
    makeReedMaterial(place?.time || { value: 0 }),
    count,
  );
  const place3d = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) {
    const angle = random() * TAU;
    const distance = Math.sqrt(random()) * radius;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance * squash;
    const ground = land ? land.heightAt(prop.x + x, prop.y + y) - groundHere : 0;
    // thinner and shorter toward the edge of the bed
    const size = (0.65 + random() * 0.5) * (1 - 0.35 * (distance / radius));
    turn.setFromAxisAngle(up, random() * TAU);
    place3d.compose(
      new THREE.Vector3(toMetres(x), ground, toMetres(y)),
      turn,
      new THREE.Vector3(size, size, size),
    );
    reeds.setMatrixAt(i, place3d);
  }
  reeds.castShadow = false;
  reeds.receiveShadow = true;
  reeds.computeBoundingSphere(); // around every clump, so that the bed is not culled by its first clump's bounds
  return reeds;
}
