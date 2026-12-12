/* Sizes shared by the 3D view. The map keeps its own coordinates (x to the right, y down, in map pixels), so stories,
   saves and collisions do not change. The 3D scene measures in metres: map x becomes scene x, map y becomes scene z,
   and scene y is the height. */
import { GROUND, W } from '../engine/core.js';

// One map pixel is ten centimetres: the 2400-pixel hunt map is 240 metres long.
export const METRES_PER_PIXEL = 0.1;

// The top-down map draws people about three times too big for its ground, so speeds written for it (a servant who
// walks 100 pixels a second) are too fast once people have their true size. Scripted walks and deer use this share.
export const WALK_SCALE = 0.5;

export const toMetres = pixels => pixels * METRES_PER_PIXEL;
export const toPixels = metres => metres / METRES_PER_PIXEL;

// 0 below `from`, 1 above `to`, and an even curve in between
export function smoothstep(from, to, value) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

// how far to move toward a goal in dt seconds, so that the easing does not depend on the frame rate
export const easeRate = (rate, dt) => 1 - Math.exp(-rate * dt);

// the shortest way to turn from one angle to another, in radians (-PI to PI)
export function angleBetween(from, to) {
  let turn = (to - from) % (Math.PI * 2);
  if (turn > Math.PI) turn -= Math.PI * 2;
  if (turn < -Math.PI) turn += Math.PI * 2;
  return turn;
}

/* Duels, scenes and mini-games are played on a stage: the engine moves everyone along a line in screen pixels, feet at
   GROUND. In 3D the middle of that line is the point (0, 0, 0), 100 pixels are one metre, and +z is toward the camera. */
export const STAGE_PIXELS_PER_METRE = 100;
export const stageX = pixelX => (pixelX - W / 2) / STAGE_PIXELS_PER_METRE;
export const stageHeight = pixelY => (GROUND - pixelY) / STAGE_PIXELS_PER_METRE;
export const pixelsFromStage = (x, height) => ({
  x: W / 2 + x * STAGE_PIXELS_PER_METRE,
  y: GROUND - height * STAGE_PIXELS_PER_METRE,
});
