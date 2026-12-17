/* A set: the place a duel, a scene or a mini-game is played in. The makers in SETS (index.js) fill one by calling the
   methods here.

   Everything is in metres. The actors stand on the line z = 0, on a floor at height 0, between x = -6.4 (the left edge
   of the painted stage) and 6.4. +z is toward the camera. The camera stands between z = 3 and z = 11, 0.5 to 4 metres
   up, always looks toward -z, and may turn up to 35 degrees to either side, so:
     - nothing taller than half a metre may stand between z = 1 and z = 11, unless it is off to the side (beyond
       x = -7 or 7);
     - the place must carry on far enough to the sides to fill the picture when the camera turns.
   The camera of a duel goes right round the fighters, so a set where duels are fought has to look whole from every side
   (tools/setround.js shows it), and says with giveRoom what they and the camera must keep clear of. */
import * as THREE from 'three';
import { H, rng } from '../../engine/core.js';
import { GraphicsQuality } from '../graphicsQuality.js';
import { Land, makeRiver } from '../land.js';
import { Meadow } from '../meadow.js';
import { toMetres } from '../measure.js';
import { PROP_MAKERS } from '../props/index.js';
import { Puffs } from '../puffs.js';
import { Sky } from '../sky.js';
import { plantTrees } from '../trees.js';

/* The room a duel has, in metres from the middle of the stage: where the two fighters may stand, and (camera) how far
   out the camera may go, which swings right round them. This is how it is in open land; a closed place, or one with
   something in the way, gives its own (StageSet.giveRoom). */
export const OPEN_ROOM = {
  left: -6.5,
  right: 6.5,
  back: -5,
  front: 5,
  camera: { left: -14, right: 14, back: -12, front: 14, top: 4 },
};

const SHADOW_REACH = 15; // metres around the middle of the stage
const SHADOW_PICTURE = 2048;

export class StageSet {
  constructor() {
    this.scene = new THREE.Scene();
    this.time = { value: 0 }; // seconds; shared with the shaders that move grass, leaves and water
    this.moving = []; // models with a userData.update to call every frame
    this.puffs = new Puffs(H);
    this.scene.add(this.puffs.mesh);
    this.lamps = [];
    this.waters = [];
    this.sky = null;
    this.meadow = null;
    this.land = null;
    this.middle = new THREE.Vector3(0, 0, 0);
    this.fightRoom = OPEN_ROOM;
  }

  /* ---------- for the makers ---------- */

  // less room for a duel than in open land: the sides that differ from OPEN_ROOM
  giveRoom({ camera = {}, ...fighters }) {
    this.fightRoom = {
      ...OPEN_ROOM,
      ...fighters,
      camera: { ...OPEN_ROOM.camera, ...camera },
    };
  }

  // put a model somewhere; turn is in radians around the upright axis. Its userData.update(time, dt, puffs) is called
  add(model, x = 0, y = 0, z = 0, turn = 0) {
    model.position.set(x, y, z);
    model.rotation.y = turn;
    this.scene.add(model);
    model.traverse(part => {
      if (part.userData.update) this.moving.push(part);
    });
    return model;
  }

  /* Open air: one of SKIES (skies.js), with its sun, haze and mountains. The sun stands behind the camera's left
     shoulder, so faces are lit; pass another sunTurn (-1.57 is straight behind the actors) for a scene against the light */
  outdoors(skyName, { sunTurn = 2.1 } = {}) {
    this.sky = new Sky(this.scene, skyName, { shadowReach: SHADOW_REACH, sunTurn });
    this.scene.add(this.sky.group);
    this.sky.follow(this.middle, this.middle);
  }

  /* Real land around the stage, made the way a region's is. spec is like a region's (pal, paths, water, props, seed),
     in map pixels (10 to the metre) with (0, 0) at the middle of the stage and +y toward the camera. The stage is kept
     level and at height 0 (spec.level). `trees` is a list of { x, y, r }, or a number to scatter behind the stage.
     Water lies at spec.waterLevel, by default 0.7 m below the stage. */
  landscape(spec, view = {}) {
    const full = { w: 700, h: 500, waterLevel: -0.7, level: [0, 0, 120], ...spec };
    full.left = -full.w / 2;
    full.top = -full.h / 2;
    const land = new Land(full, { hills: 4, ...view });
    this.land = land;
    const trees = Array.isArray(full.trees) ? full.trees : scatterTrees(land, full.trees || 0);
    this.scene.add(land.makeGround(trees));
    this.scene.add(land.makeRocks(this.time));
    if (this.sky) this.sky.meet(land);
    this.waters = land.rivers.map(river => makeRiver(land, river));
    for (const water of this.waters) this.scene.add(water);
    this.scene.add(plantTrees(land, trees, this.time));
    this.meadow = new Meadow(land, this.time);
    this.scene.add(this.meadow.group);
    for (const prop of full.props || []) this.placeProp(prop, full.pal);
    return land;
  }

  placeProp(prop, palette) {
    const { land } = this;
    const make = PROP_MAKERS[prop.type];
    if (!make) return;
    const model = make(prop, palette, { land, time: this.time });
    const height = model.userData.floats ? land.waterLevel : land.heightAt(prop.x, prop.y);
    this.add(model, toMetres(prop.x), height, toMetres(prop.y), model.rotation.y);
  }

  /* Indoors: no sky. `air` is the colour seen where there is nothing, and far corners fade into it. `key` is the main
     light, which throws the shadows: { color, strength, from: [x, y, z] }. */
  indoors({
    air = '#1c120c',
    skylight = '#ffe2b4',
    groundlight = '#5a3a28',
    strength = 1.5,
    key = null,
  }) {
    this.scene.background = new THREE.Color(air);
    this.scene.fog = new THREE.Fog(air, 14, 60);
    this.scene.add(new THREE.HemisphereLight(skylight, groundlight, strength));
    if (!key) return;
    const light = new THREE.DirectionalLight(key.color, key.strength);
    light.position.set(...key.from);
    light.castShadow = true;
    const shadowPicture = GraphicsQuality.shadowPicture(SHADOW_PICTURE);
    light.shadow.mapSize.set(shadowPicture, shadowPicture);
    const view = light.shadow.camera;
    view.left = -SHADOW_REACH;
    view.right = SHADOW_REACH;
    view.top = SHADOW_REACH;
    view.bottom = -SHADOW_REACH;
    view.far = 80;
    light.shadow.bias = -0.0006;
    light.shadow.normalBias = 0.04;
    this.scene.add(light);
  }

  // a flickering light without a flame of its own: a lamp, a brazier, a fire. Few of them: each costs every surface
  lamp(x, y, z, { color = '#ffb45a', strength = 12, reach = 9, flicker = 0.12 } = {}) {
    const light = new THREE.PointLight(color, strength, reach, 1.6);
    light.position.set(x, y, z);
    this.scene.add(light);
    this.lamps.push({ light, strength, flicker, beat: this.lamps.length * 2.3 });
    return light;
  }

  /* ---------- every frame ---------- */
  update(dt, camera) {
    this.time.value += dt;
    const time = this.time.value;
    for (const part of this.moving) part.userData.update(time, dt, this.puffs);
    for (const water of this.waters) water.material.uniforms.time.value = time;
    for (const { light, strength, flicker, beat } of this.lamps) {
      const wave = Math.sin(time * 9 + beat) * 0.6 + Math.sin(time * 23 + beat * 2) * 0.4;
      light.intensity = strength * (1 + wave * flicker);
    }
    this.puffs.update(dt);
    if (this.sky) {
      this.sky.update(time);
      this.sky.follow(this.middle, camera.position);
    }
    if (this.meadow) this.meadow.update(camera.position, this.middle);
  }
}

// trees behind and beside the stage, never in front of it
function scatterTrees(land, count) {
  const random = rng(land.seed + 11);
  const { left, top, right } = land.edges;
  const trees = [];
  for (let tries = 0; trees.length < count && tries < count * 12; tries++) {
    const x = left + random() * (right - left);
    const y = top * random();
    const isOnStage = y > -55 && Math.abs(x) < 130;
    const { river, distance } = land.nearestRiver(x, y);
    const isInWater = river && distance < river.halfWidth + 40;
    if (isOnStage || isInWater || land.pathDistance(x, y) < 40) continue;
    trees.push({ x, y, r: 26 + random() * 24 });
  }
  return trees;
}
