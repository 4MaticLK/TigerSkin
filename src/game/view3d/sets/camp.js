/* Camps and hosts for the outdoor sets: rows of tents with lit doorways, fires, and lines of banners on poles.
   The tent and the fire themselves are the region's (CAMP_PROPS in props/camp.js). Sizes are in metres. */
import * as THREE from 'three';
import { rng } from '../../engine/core.js';
import { CAMP_PROPS } from '../props/camp.js';
import { bake, paintedMesh } from '../shapes.js';
import { ball, box, glowingMesh, makeFlag, post } from './parts.js';

const TENT_COLORS = ['#8e2b22', '#2c4a8a', '#2e6a44', '#b8862a', '#6a2a5a'];

// one pavilion; colors[0] is its cloth, size 1 is about five metres across
export function makeTent({ colors = TENT_COLORS, size = 1, door = 0.3 } = {}) {
  const tent = CAMP_PROPS.tent({ col: colors[0], door });
  tent.scale.setScalar(size);
  return tent;
}

// a burning campfire with its own flickering light and smoke
export function makeCampfire() {
  return CAMP_PROPS.fire({ x: 0, y: 0 }, {});
}

/* A row of tents across the back of a camp, from x = from to x = to at about z = depth. At night their doorways glow
   (the glow is painted, not a light, so a whole camp costs nothing). */
export function makeTentRow({
  heightAt,
  from,
  to,
  depth,
  seed = 1,
  isNight = false,
  spacing = 7.5,
}) {
  const random = rng(seed);
  const row = new THREE.Group();
  const glows = [];
  for (let x = from; x <= to; x += spacing * (0.85 + random() * 0.3)) {
    if (Math.abs(x) < 4) continue; // the middle stays open, so the far land shows behind the actors
    const z = depth - random() * 6;
    const color = TENT_COLORS[Math.floor(random() * TENT_COLORS.length)];
    const tent = CAMP_PROPS.tent({ col: color, door: Math.PI / 2 + (random() - 0.5) * 0.6 });
    const size = 0.85 + random() * 0.3;
    tent.scale.setScalar(size);
    tent.position.set(x, heightAt(x, z), z);
    row.add(tent);
    if (isNight) {
      glows.push({
        shape: box(1.2, 1.5, 0.05),
        color: '#ffb050',
        at: [x, heightAt(x, z) + 0.8 * size, z + 2.45 * size],
      });
    }
  }
  if (glows.length) row.add(glowingMesh(glows));
  return row;
}

/* Banners on tall poles in a line from [x, z] to [x, z], as a host or a hunting ring shows from far off. */
export function makeBannerLine({
  from,
  to,
  count,
  heightAt,
  colors = ['#c8302c', '#f0e4c8'],
  height = 4.2,
}) {
  const line = new THREE.Group();
  const poles = [];
  for (let i = 0; i < count; i++) {
    const share = count > 1 ? i / (count - 1) : 0;
    const x = from[0] + (to[0] - from[0]) * share;
    const z = from[1] + (to[1] - from[1]) * share;
    const y = heightAt(x, z);
    poles.push({
      shape: post(0.04, 0.05, height, 5),
      color: '#5a3a24',
      at: [x, y + height / 2, z],
    });
    poles.push({ shape: ball(0.09, 6), color: '#d9a441', at: [x, y + height, z] });
    // the men who hold them: dark, simple shapes, for they are far off
    poles.push({
      shape: post(0.18, 0.26, 1.5, 6),
      color: i % 2 ? '#4a3a30' : '#5a4434',
      at: [x + 0.35, y + 0.75, z],
    });
    poles.push({ shape: ball(0.16, 6), color: '#c89a78', at: [x + 0.35, y + 1.65, z] });
    const flag = makeFlag(colors[i % colors.length], 1.2, 0.7, 0.7);
    flag.position.set(x, y + height - 0.45, z);
    line.add(flag);
  }
  line.add(paintedMesh(bake(poles)));
  return line;
}
