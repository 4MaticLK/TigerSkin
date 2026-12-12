/* The lamps and fires of a night region in 3D (region.lights: { x, y, r } in map pixels, fires and lanterns).

   Every lamp paints a pool of warm light on the ground. The pool is brightest out to 0.55 of its radius, where the
   rules (World.isLit) say the ground is lit and a guard sees the hero from further off, and fades beyond it: so the
   edge of lit ground can be read at a glance. A few real lights (POOL_SIZE) are moved each frame to the lamps and
   guards' torches nearest the hero, so walls, tents and people near him are lit from the right side; each real light
   costs every surface, which is why there are so few. */
import * as THREE from 'three';
import { smoothstep, toMetres } from './measure.js';
import { drawOverGrass } from './onTop.js';

const POOL_SIZE = 6;
const LAMP_COLOR = '#ffb45c';
const GLOW_COLOR = '#ffb866';
const GLOW_STRENGTH = 0.13; // the brightness added to the ground at the middle of a pool, 0 to 1
const LIT_SHARE = 0.55; // as in World.isLit
const RINGS = 14;
const SEGMENTS = 28;
const LAMP_HEIGHT = 1.6; // metres above the ground: a fire's flames, a lantern on its post
const LAMP_REACH = 0.7; // a real light reaches this share of the lamp's radius
const POOL_PULL = 0.7; // metres nearer the camera the pools are drawn, to show over the grass (onTop.js)
const TORCH_RADIUS = 80; // map pixels a torch's light reaches

export class NightLights {
  /* scene: the region's scene; land: its Land; lamps: region.lights */
  constructor(scene, land, lamps) {
    this.land = land;
    this.lamps = lamps;
    this.group = new THREE.Group();
    this.group.add(this.makePools());
    this.pool = [];
    for (let i = 0; i < POOL_SIZE; i++) {
      const light = new THREE.PointLight(LAMP_COLOR, 0, 10, 2);
      this.group.add(light);
      this.pool.push(light);
    }
    scene.add(this.group);
    this.dimOtherLights(scene);
  }

  // the fires carry lights of their own for the day; at night the pool lights them instead, so the cost stays fixed
  dimOtherLights(scene) {
    scene.traverse(part => {
      if (part.isPointLight && !this.pool.includes(part)) part.visible = false;
    });
  }

  // one mesh holding a pool of light for every lamp, lying on the ground and added onto its colour
  makePools() {
    const positions = [];
    const colors = [];
    const indices = [];
    const glow = new THREE.Color(GLOW_COLOR);
    for (const lamp of this.lamps) {
      const first = positions.length / 3;
      const radius = lamp.r;
      for (let ring = 0; ring <= RINGS; ring++) {
        const share = ring / RINGS;
        // full out to the edge of lit ground, then a quick fall to a faint rim, and nothing at the radius
        const rim = 1 - smoothstep(LIT_SHARE * 0.85, LIT_SHARE * 1.15, share) * 0.75;
        const fade = GLOW_STRENGTH * rim * (1 - smoothstep(LIT_SHARE * 1.15, 1, share));
        const points = ring === 0 ? 1 : SEGMENTS;
        for (let k = 0; k < points; k++) {
          const angle = (k / SEGMENTS) * Math.PI * 2;
          const x = lamp.x + Math.cos(angle) * radius * share;
          const y = lamp.y + Math.sin(angle) * radius * share;
          positions.push(toMetres(x), this.land.heightAt(x, y) + 0.07, toMetres(y));
          colors.push(glow.r * fade, glow.g * fade, glow.b * fade);
        }
      }
      // the middle point, then rings of SEGMENTS points each
      const ringStart = ring => first + (ring === 0 ? 0 : 1 + (ring - 1) * SEGMENTS);
      for (let k = 0; k < SEGMENTS; k++) {
        const next = (k + 1) % SEGMENTS;
        indices.push(first, ringStart(1) + next, ringStart(1) + k);
        for (let ring = 1; ring < RINGS; ring++) {
          const inner = ringStart(ring);
          const outer = ringStart(ring + 1);
          indices.push(inner + k, inner + next, outer + k);
          indices.push(inner + next, outer + next, outer + k);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const pools = new THREE.Mesh(geometry, drawOverGrass(material, POOL_PULL));
    pools.renderOrder = 1;
    return pools;
  }

  /* Move the real lights to the lamps nearest `near` (a map point, the hero). torches are the world positions of the
     guards' flames, in metres. */
  update(near, torches, time) {
    const candidates = this.lamps.map(lamp => ({
      x: toMetres(lamp.x),
      y: this.land.heightAt(lamp.x, lamp.y) + LAMP_HEIGHT,
      z: toMetres(lamp.y),
      reach: toMetres(lamp.r) * LAMP_REACH,
      strength: 10,
      seed: lamp.x,
    }));
    for (const torch of torches) {
      candidates.push({ ...torch, reach: toMetres(TORCH_RADIUS), strength: 3, seed: torch.x * 7 });
    }
    const nearX = toMetres(near.x);
    const nearZ = toMetres(near.y);
    const distance = spot => Math.hypot(spot.x - nearX, spot.z - nearZ);
    candidates.sort((a, b) => distance(a) - distance(b));
    // the last lights fade as they come to the edge of the pool, so a light does not pop on or off as the hero moves
    const farthest = candidates.length > POOL_SIZE ? distance(candidates[POOL_SIZE]) : Infinity;
    this.pool.forEach((light, i) => {
      const spot = candidates[i];
      if (!spot) {
        light.intensity = 0;
        return;
      }
      const edge = 1 - smoothstep(farthest * 0.75, farthest, distance(spot));
      const flicker =
        1 + Math.sin(time * 9 + spot.seed) * 0.06 + Math.sin(time * 15.3 + spot.seed) * 0.04;
      light.position.set(spot.x, spot.y, spot.z);
      light.distance = spot.reach;
      light.intensity = spot.strength * edge * flicker;
    });
  }
}
