/* Smooth random numbers over a plane, for hills, ridges and patches of colour, and the same for the shaders. */
import { lerp } from '../engine/core.js';

// a fixed random number from 0 to 1 for each whole-number point
function latticeValue(column, row, seed) {
  let hash = Math.imul(column, 374761393) + Math.imul(row, 668265263) + Math.imul(seed, 1274126177);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967295;
}

// 0 to 1, changing smoothly; features are about one unit across
export function smoothNoise(x, y, seed = 1) {
  const column = Math.floor(x);
  const row = Math.floor(y);
  const alongX = x - column;
  const alongY = y - row;
  const blendX = alongX * alongX * (3 - 2 * alongX);
  const blendY = alongY * alongY * (3 - 2 * alongY);
  const top = lerp(latticeValue(column, row, seed), latticeValue(column + 1, row, seed), blendX);
  const bottom = lerp(
    latticeValue(column, row + 1, seed),
    latticeValue(column + 1, row + 1, seed),
    blendX,
  );
  return lerp(top, bottom, blendY);
}

// several sizes of noise added together: big shapes with smaller ones on them (0 to 1)
export function layeredNoise(x, y, seed = 1, layers = 3) {
  let total = 0;
  let strength = 1;
  let strengthSum = 0;
  let frequency = 1;
  for (let i = 0; i < layers; i++) {
    total += smoothNoise(x * frequency, y * frequency, seed + i * 17) * strength;
    strengthSum += strength;
    strength *= 0.5;
    frequency *= 2.1;
  }
  return total / strengthSum;
}

/* The shaders' own smoothNoise: smoothRandom(point), 0 to 1. Its random numbers come from products, not from the
   usual sine of a large number, which some graphics cards round differently from one use to the next. */
export const NOISE_SHADER = `
  float randomAt(vec2 point) {
    vec3 mixed = fract(vec3(point.xyx) * 0.1031);
    mixed += dot(mixed, mixed.yzx + 33.33);
    return fract((mixed.x + mixed.y) * mixed.z);
  }
  float smoothRandom(vec2 point) {
    vec2 cell = floor(point);
    vec2 within = fract(point);
    within = within * within * (3.0 - 2.0 * within);
    return mix(
      mix(randomAt(cell), randomAt(cell + vec2(1.0, 0.0)), within.x),
      mix(randomAt(cell + vec2(0.0, 1.0)), randomAt(cell + vec2(1.0, 1.0)), within.x),
      within.y);
  }`;
