/* What the guards on their rounds (npc.patrol) can see, shown on the ground of a 3D region exactly as the top-down
   map shows it: a soft fan in front of each guard, cut short where a tent, a wall or a cliff stands in the way
   (World.rayLen), as long as World.sightRange says (shorter while the hero creeps, longer when he stands in lamp
   light), and coloured by the guard's alarm: pale gold when calm, deepening to orange as he grows suspicious, red
   when he has raised the cry (World.spotted). Over his head, a ring fills with his alarm, with '?' and then '!'. */
import * as THREE from 'three';
import { H, W, down } from '../engine/core.js';
import { toMetres } from './measure.js';
import { drawOverGrass } from './onTop.js';
import { drawAlarm, drawLamp } from './screenMarks.js';

const HALF_ANGLE = 0.55; // radians, as in World.update
const RAYS = 19; // as the top-down map: 18 steps across the fan
const STEPS_ALONG = 7; // points along each ray, so the fan follows the ground over hills
const LIFT = 0.1; // metres above the ground
const PULL = 0.9; // metres nearer the camera it is drawn, to show over the grass (onTop.js)
const MARK_HEIGHT = 2.55; // metres above the ground: the alarm ring over a guard's head
const WARN_DISTANCE = 400; // map pixels: guards nearer than this are pointed out when the camera does not show them
const SHOWN_STRONGER = 1.25; // the 3D ground is busier than the painted map, so the fan is laid on a little thicker
const SEEN_COLOR = [255, 90, 60];
const CALM_COLOR = [255, 220, 130];

// the fan's colour for a guard's alarm, as World.render picks it
function fanColor(npc, isSpotted) {
  if (isSpotted) return SEEN_COLOR;
  const alert = npc.alert || 0;
  if (alert <= 0.05) return CALM_COLOR;
  return [255, Math.round(220 - 130 * alert), Math.round(130 - 70 * alert)];
}

export class SightFans {
  constructor(scene, land) {
    this.scene = scene;
    this.land = land;
    this.fans = new Map(); // guard -> mesh
    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    this.material = drawOverGrass(material, PULL);
  }

  // a fan of RAYS rays with STEPS_ALONG points each, around one middle point
  makeFan() {
    const count = 1 + RAYS * STEPS_ALONG;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 4), 4));
    const indices = [];
    const at = (ray, step) => 1 + ray * STEPS_ALONG + step;
    for (let ray = 0; ray < RAYS - 1; ray++) {
      indices.push(0, at(ray + 1, 0), at(ray, 0));
      for (let step = 0; step < STEPS_ALONG - 1; step++) {
        indices.push(at(ray, step), at(ray + 1, step), at(ray, step + 1));
        indices.push(at(ray + 1, step), at(ray + 1, step + 1), at(ray, step + 1));
      }
    }
    geometry.setIndex(indices);
    const fan = new THREE.Mesh(geometry, this.material);
    fan.frustumCulled = false;
    fan.renderOrder = 2;
    this.scene.add(fan);
    return fan;
  }

  update(world) {
    this.world = world;
    const guards = world.npcs.filter(npc => npc.patrol && npc.visible);
    for (const [guard, fan] of this.fans) {
      if (guards.includes(guard)) continue;
      this.scene.remove(fan);
      fan.geometry.dispose();
      this.fans.delete(guard);
    }
    const player = world.player;
    const isCreeping = !!down['shift'];
    const isLit = world.isLit(player.x, player.y);
    for (const guard of guards) {
      if (!this.fans.has(guard)) this.fans.set(guard, this.makeFan());
      const range = world.sightRange(guard, isCreeping, isLit);
      this.shape(this.fans.get(guard), guard, range, world);
    }
  }

  // lay the fan on the ground in front of the guard, each ray as long as he can see that way
  shape(fan, guard, range, world) {
    const positions = fan.geometry.attributes.position;
    const colors = fan.geometry.attributes.color;
    const [red, green, blue] = fanColor(guard, world.spotted === guard).map(value => value / 255);
    const strength = (0.32 + 0.15 * (guard.alert || 0)) * SHOWN_STRONGER;
    const put = (index, x, y, opacity) => {
      positions.setXYZ(index, toMetres(x), this.land.heightAt(x, y) + LIFT, toMetres(y));
      colors.setXYZW(index, red, green, blue, opacity);
    };
    put(0, guard.x, guard.y, strength);
    for (let ray = 0; ray < RAYS; ray++) {
      const angle = guard.ang - HALF_ANGLE + (HALF_ANGLE * 2 * ray) / (RAYS - 1);
      const length = world.rayLen(guard.x, guard.y, angle, range);
      for (let step = 0; step < STEPS_ALONG; step++) {
        const share = (step + 1) / STEPS_ALONG;
        const along = length * share;
        // the flat map's gradient fades with the distance from the guard, out to his full range
        const opacity = strength * (1 - along / range);
        const index = 1 + ray * STEPS_ALONG + step;
        put(index, guard.x + Math.cos(angle) * along, guard.y + Math.sin(angle) * along, opacity);
      }
    }
    positions.needsUpdate = true;
    colors.needsUpdate = true;
  }

  /* The alarm ring over each guard who has noticed something; toScreen(x, y, metres) places it on the screen. The
     top-down map shows the ground on every side of the hero, the 3D camera only what is before it: a guard who is
     near but out of the picture gets a small lamp beside the hero, on the side where he is. */
  drawMarks(toScreen) {
    const world = this.world;
    if (!world) return;
    for (const guard of this.fans.keys()) {
      const alert = guard.alert || 0;
      const spot = toScreen(guard.x, guard.y, MARK_HEIGHT);
      const isInPicture =
        spot.isInFront && spot.x > 10 && spot.x < W - 10 && spot.y > 10 && spot.y < H - 10;
      if (isInPicture) {
        if (alert > 0.08) drawAlarm(spot.x, spot.y, alert, world.spotted === guard);
        continue;
      }
      const distance = Math.hypot(guard.x - world.player.x, guard.y - world.player.y);
      if (distance > WARN_DISTANCE) continue;
      const beside = world.besidePlayer(guard.x, guard.y, { metres: 2.6 });
      if (alert > 0.08) drawAlarm(beside.x, beside.y, alert, world.spotted === guard);
      else drawLamp(beside.x, beside.y, 1 - distance / WARN_DISTANCE);
    }
  }

  dispose() {
    for (const fan of this.fans.values()) {
      this.scene.remove(fan);
      fan.geometry.dispose();
    }
    this.fans.clear();
  }
}
