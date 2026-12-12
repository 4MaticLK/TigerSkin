/* Soft round puffs that drift and fade: dust under the hooves, splashes, smoke and steam. And the petals that blow
   across the whole scene. */
import * as THREE from 'three';

const MOST_PUFFS = 220;

export class Puffs {
  constructor(viewHeight) {
    this.puffs = [];
    this.positions = new Float32Array(MOST_PUFFS * 3);
    this.colors = new Float32Array(MOST_PUFFS * 4); // red, green, blue, strength
    this.sizes = new Float32Array(MOST_PUFFS);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute('puffColor', new THREE.BufferAttribute(this.colors, 4));
    geometry.setAttribute('puffSize', new THREE.BufferAttribute(this.sizes, 1));
    this.mesh = new THREE.Points(geometry, makePuffMaterial(viewHeight));
    this.mesh.frustumCulled = false;
    this.paint = new THREE.Color();
  }

  /* One puff: at [x, y, z] in metres, speed [x, y, z] in metres per second, life in seconds, size and growth in
     metres (and metres per second), a colour, and strength from 0 to 1. `weight` pulls it down (splashes). */
  add(puff) {
    if (this.puffs.length >= MOST_PUFFS) this.puffs.shift();
    this.puffs.push({ weight: 0, ...puff, age: 0, at: [...puff.at], speed: [...puff.speed] });
  }

  update(dt) {
    this.puffs = this.puffs.filter(puff => puff.age + dt < puff.life);
    this.puffs.forEach((puff, i) => {
      puff.age += dt;
      puff.speed[1] -= puff.weight * dt;
      for (let axis = 0; axis < 3; axis++) puff.at[axis] += puff.speed[axis] * dt;
      const fade = 1 - puff.age / puff.life;
      const appear = Math.min(1, puff.age / 0.12);
      this.paint.set(puff.color);
      this.positions.set(puff.at, i * 3);
      const { r, g, b } = this.paint;
      this.colors.set([r, g, b, puff.strength * fade * appear], i * 4);
      this.sizes[i] = puff.size + puff.growth * puff.age;
    });
    const geometry = this.mesh.geometry;
    geometry.setDrawRange(0, this.puffs.length);
    for (const name of ['position', 'puffColor', 'puffSize']) {
      geometry.attributes[name].needsUpdate = true;
    }
  }
}

function makePuffMaterial(viewHeight) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { viewHeight: { value: viewHeight } },
    vertexShader: `
      uniform float viewHeight;
      attribute vec4 puffColor;
      attribute float puffSize;
      varying vec4 paint;
      void main() {
        paint = puffColor;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = puffSize * viewHeight * projectionMatrix[1][1] * 0.5 / max(0.1, -seen.z);
      }`,
    fragmentShader: `
      varying vec4 paint;
      void main() {
        float fromMiddle = length(gl_PointCoord - 0.5) * 2.0;
        float soft = 1.0 - smoothstep(0.45, 1.0, fromMiddle);
        gl_FragColor = vec4(paint.rgb, paint.a * soft);
        #include <colorspace_fragment>
      }`,
  });
}

/* ---------- petals ----------
   A box of petals that always surrounds the camera: one that blows out of a side comes back in at the other. */
const PETAL_BOX = [34, 13, 34]; // metres

export function makePetals(color, time, count = 260) {
  const petal = new THREE.PlaneGeometry(0.11, 0.07);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = petal.index;
  geometry.setAttribute('position', petal.attributes.position);
  const starts = new Float32Array(count * 4);
  for (let i = 0; i < starts.length; i++) starts[i] = Math.random();
  geometry.setAttribute('start', new THREE.InstancedBufferAttribute(starts, 4));
  geometry.instanceCount = count;
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      time,
      color: { value: new THREE.Color(color) },
      box: { value: new THREE.Vector3(...PETAL_BOX) },
    },
    vertexShader: `
      uniform float time;
      uniform vec3 box;
      attribute vec4 start;
      varying float shade;
      void main() {
        vec3 drift = vec3(1.9 + start.w, -0.55 - start.w * 0.3, 0.5) * time;
        vec3 at = start.xyz * box + drift;
        at += vec3(sin(time * 1.3 + start.w * 40.0), sin(time * 1.9 + start.x * 30.0) * 0.4, cos(time + start.y * 30.0));
        vec3 corner = cameraPosition - box * vec3(0.5, 0.35, 0.5);
        at = corner + mod(at - corner, box);
        float spin = time * (2.0 + start.w * 3.0) + start.x * 20.0;
        vec3 shape = position;
        shape.yz = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * shape.yz;
        shape.xy = mat2(cos(spin * 0.7), sin(spin * 0.7), -sin(spin * 0.7), cos(spin * 0.7)) * shape.xy;
        shade = 0.82 + 0.18 * sin(spin);
        // petals right in front of the camera would fill the picture, so they shrink away
        shape *= smoothstep(1.5, 5.0, distance(at, cameraPosition));
        gl_Position = projectionMatrix * viewMatrix * vec4(at + shape, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 color;
      varying float shade;
      void main() {
        gl_FragColor = vec4(color * shade, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const petals = new THREE.Mesh(geometry, material);
  petals.frustumCulled = false;
  return petals;
}
