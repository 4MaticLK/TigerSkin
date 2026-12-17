/* The 3D view of a region. How it looks is in REGION_VIEWS (regionViews.js); everything else about it (its people,
   scenes, paths and saves) is the same as for the top-down map, and World in world.js still runs it. When the browser
   has no WebGL, or the region has no entry in REGION_VIEWS, the painted top-down map is used instead. */
import * as THREE from 'three';
import { Footsteps, H, W, clamp, pressed, sfx } from '../engine/core.js';
import { Field } from '../engine/field.js';
import { Script } from '../engine/script.js';
import { Dialog } from '../engine/ui.js';
import { FieldLife } from './fieldLife.js';
import { makeFigure } from './figures.js';
import { FollowCamera } from './followCamera.js';
import { Land, makeRiver } from './land.js';
import { finish, workOn } from './longJobs.js';
import { Meadow } from './meadow.js';
import { WALK_SCALE, angleBetween, easeRate, toMetres, toPixels } from './measure.js';
import { NightLights } from './nightLights.js';
import { makeScroll, makeSpring } from './props/camp.js';
import { PROP_MAKERS } from './props/index.js';
import { Puffs, makePetals } from './puffs.js';
import { REGION_VIEWS } from './regionViews.js';
import { drawPicture, forgetScene, getRenderer, lastDrawCost, warmUpInSteps } from './renderer.js';
import { GALLOP, LOOSE_REINS, makeRide, readReins, updateRide } from './riding.js';
import { SightFans } from './sightFans.js';
import { Sky } from './sky.js';
import { Steed } from './steed.js';
import { plantTrees } from './trees.js';
import {
  FOOT_SCALE,
  STAND_STILL,
  WATCHED_FOOT_SCALE,
  makeWalk,
  readSteps,
  updateWalk,
} from './walking.js';
import { easedPace, paceScale } from './pace.js';

const TALK_DISTANCE = 150; // map pixels within which the camera frames a conversation

const STAGES_KEPT = 2; // built regions held in memory; each takes about 100 MB of graphics memory
const PREPARING_TIME = 8; // milliseconds of every frame spent on a region that is being got ready

export const View3D = {
  stage: null, // the RegionStage on show, or null while the top-down map is used
  stages: new Map(), // stages already built, 'chapter/region' -> RegionStage, the last one shown at the end
  coming: null, // the region being got ready: { stage, job }, job being what is left to do (see longJobs.js)

  // can this region be shown in 3D? `id` is 'chapter/region'
  canShow(id) {
    return !!REGION_VIEWS[id] && !!getRenderer();
  },
  // show a region in 3D; `region` is what buildRegion made
  open(id, region) {
    this.stage = null;
    if (!this.canShow(id)) return;
    const prepared = this.takeComing(id);
    const stage = this.stages.get(id) || prepared || new RegionStage(id, region);
    stage.finishBuilding();
    this.stages.delete(id);
    this.stages.set(id, stage);
    this.forgetOldStages(STAGES_KEPT);
    this.stage = stage;
    this.stage.enter();
  },
  forgetOldStages(kept) {
    for (const [id, stage] of this.stages) {
      if (this.stages.size <= kept) return;
      stage.forget();
      this.stages.delete(id);
    }
  },

  /* Start getting a region ready that will be opened soon. people are those who will be there, as npcs of World, the
     hero first: { look, mounted, ... }. */
  prepare(id, region, people) {
    const isComing = this.coming && this.coming.stage.id === id;
    if (this.stages.has(id) || isComing) return;
    this.takeComing(null);
    this.forgetOldStages(STAGES_KEPT - 1); // make room first
    const stage = new RegionStage(id, region);
    this.coming = { stage, job: stage.prepareInSteps(people) };
  },
  // every frame: go on with the region that is being got ready
  keepPreparing() {
    if (!this.coming || !workOn(this.coming.job, PREPARING_TIME)) return;
    const { stage } = this.coming;
    this.coming = null;
    // the last in the list is the one on show, so the new one goes before it and is the first to be forgotten
    const shown = [...this.stages];
    this.stages.clear();
    this.stages.set(stage.id, stage);
    for (const [id, other] of shown) this.stages.set(id, other);
  },
  // end the preparing: returns the stage, as far as it has come, if it is the one asked for, and forgets it otherwise
  takeComing(id) {
    if (!this.coming) return null;
    const { stage } = this.coming;
    this.coming = null;
    if (stage.id === id) return stage;
    stage.forget();
    return null;
  },
  get isOn() {
    return !!this.stage;
  },
  // what the last frame cost the graphics card, for tools/ride3d.js
  get drawn() {
    return lastDrawCost();
  },
  // how much slower fleeing deer run when they are drawn at their true size
  get walkScale() {
    return this.stage ? WALK_SCALE : 1;
  },
  // how fast the guards' time passes: slowed as everyone on foot is (see updateGuards in world.js)
  get watchPace() {
    return this.stage ? this.stage.footScale : 1;
  },
};

/* One region's scene: the land and all that grows and stands on it, and a figure for everyone in World.
   A new stage is empty. It is built by finishBuilding, all at once, or by prepareInSteps, a little at a time. */
class RegionStage {
  constructor(id, region) {
    this.id = id; // 'chapter/region'
    this.region = region;
    this.look = REGION_VIEWS[id];
    this.spec = region.spec;
    this.time = { value: 0 }; // seconds; shared with the shaders that move grass, leaves and petals
    this.scene = new THREE.Scene();
    this.figures = new Map(); // person or deer in World -> Figure
    this.finds = new Map(); // scroll or spring in Field -> its model
    this.moving = []; // models with a userData.update to call every frame
    this.ride = makeRide();
    this.walk = makeWalk();
    this.hero = null; // World's player
    this.partner = null; // who the hero is speaking to
    this.standIn = null; // a figure only used while the stage is prepared
    this.isSpreadOut = false; // is it built over many frames, before the hero comes?
    this.building = this.buildInSteps(); // what is left of the building
  }

  /* ---------- building ---------- */
  // build whatever is not there yet, at once
  finishBuilding() {
    finish(this.building);
  }

  *buildInSteps() {
    const { scene, region, spec } = this;
    this.land = new Land(spec, this.look, { measureLater: true });
    yield* this.land.measureInSteps();
    yield* this.buildLandInSteps();
    yield* this.placePropsInSteps();
    this.lights = spec.pal.night ? new NightLights(scene, this.land, region.lights) : null;
    this.fans = new SightFans(scene, this.land);
    this.field = new FieldLife(this);
    this.puffs = new Puffs(H);
    scene.add(this.puffs.mesh);
    this.scatterPetals();
    this.view = new FollowCamera(this.land, W, H);
  }

  *buildLandInSteps() {
    const { land, scene, region } = this;
    this.sky = new Sky(scene, this.look.sky);
    this.sky.centreOn(toMetres(this.spec.w / 2), toMetres(this.spec.h / 2));
    scene.add(this.sky.group);
    yield;
    scene.add(yield* land.makeGroundInSteps(region.trees, { isSpreadOut: this.isSpreadOut }));
    yield;
    scene.add(land.makeRocks(this.time));
    this.sky.meet(land);
    this.rivers = land.rivers.map(river => makeRiver(land, river));
    for (const river of this.rivers) scene.add(river);
    yield;
    scene.add(plantTrees(land, region.trees, this.time));
    this.meadow = new Meadow(land, this.time, { sowLater: true });
    yield* this.meadow.sowInSteps(land);
    scene.add(this.meadow.group);
  }

  /* Build the stage and get the graphics card ready for it, all before the hero comes (people: see View3D.prepare). A
     figure like the hero stands in for everyone, so that the materials of people and horses are ready too; it has to be
     kept, hidden, because they would be given up with the last figure that uses them. */
  *prepareInSteps(people) {
    this.isSpreadOut = true;
    yield* this.building;
    yield;
    this.field.setUpEarly();
    yield* this.dressInSteps(people);
    const [x, y] = this.spec.spawn;
    const spawn = new THREE.Vector3(toMetres(x), this.land.heightAt(x, y), toMetres(y));
    this.standIn = makeFigure(people[0], false);
    this.standIn.root.position.copy(spawn);
    this.scene.add(this.standIn.root);
    const { camera } = this.view;
    camera.position.copy(spawn).add(new THREE.Vector3(0, 2, 6));
    this.sky.follow(spawn, camera.position);
    this.meadow.update(camera.position, spawn); // only the grass near the hero is needed at once
    yield* warmUpInSteps(this.scene, camera);
    this.standIn.root.visible = false;
  }

  // sew the costume of everyone who will be there; it is kept (dress.js), so the figures themselves are made quickly
  *dressInSteps(people) {
    const dressed = new Set();
    for (const person of people) {
      if (dressed.has(person.look)) continue;
      dressed.add(person.look);
      yield;
      makeFigure(person, false).remove(this.scene);
    }
  }

  // give back all its graphics memory; it cannot be shown again
  forget() {
    for (const figure of this.figures.values()) figure.remove(this.scene);
    if (this.standIn) this.standIn.remove(this.scene);
    forgetScene(this.scene);
  }

  // the petals, leaves or dust that the painted maps let drift over the screen; a clear colour means none
  scatterPetals() {
    const { leaf, leafN = 24 } = this.spec.pal;
    const isClear = !leaf || leaf === 'transparent' || /, ?0\)$/.test(leaf);
    if (!isClear) this.scene.add(makePetals(leaf, this.time, leafN * 10));
  }

  *placePropsInSteps() {
    const place = { land: this.land, time: this.time, region: this.region };
    for (const prop of this.spec.props || []) {
      yield;
      const make = PROP_MAKERS[prop.type];
      if (make) this.standOnLand(make(prop, this.spec.pal, place), prop.x, prop.y);
    }
  }

  standOnLand(model, x, y) {
    const height = model.userData.floats ? this.land.waterLevel : this.land.heightAt(x, y);
    model.position.set(toMetres(x), height, toMetres(y));
    this.scene.add(model);
    model.traverse(part => {
      if (part.userData.update) this.moving.push(part);
    });
    return model;
  }

  // the hero has just come into the region
  enter() {
    if (this.standIn) this.standIn.root.visible = false;
    this.sky.forgetShadows();
    this.ride = makeRide();
    this.walk = makeWalk();
    this.partner = null;
    // Field lays out new scrolls and springs on every visit
    for (const model of this.finds.values()) this.scene.remove(model);
    this.moving = this.moving.filter(part => !part.userData.isFind);
    this.finds.clear();
  }

  // the story has put the hero down somewhere: he stands still, and the camera is behind him at once
  snapCamera(player) {
    this.ride = makeRide();
    this.walk = makeWalk();
    this.view.snap(player);
  }

  // the hero has got off his horse
  startWalking() {
    this.ride = makeRide();
    this.walk = makeWalk();
  }

  // the trees that lie across the roads (engine/fallenTrees.js)
  get fallenTrees() {
    return this.region.fallenTrees;
  }

  // the share of the map's speeds that people on foot keep here: larger where guards are on their rounds (pace.js)
  get footScale() {
    return this.spec.watched ? WATCHED_FOOT_SCALE : FOOT_SCALE;
  }

  // how fast World may move someone this frame (see pace.js)
  paceOf(entity, speed, distance, now, dt) {
    const depth = this.land.waterDepthAt(entity.x, entity.y);
    return easedPace(entity, speed, distance, depth, now, this.footScale, dt);
  }

  /* ---------- every frame ---------- */
  // move the hero by the keys (control true), or bring him to a stop (control false): on horseback or on foot
  updateHero(player, down, control, isBlocked, dt) {
    if (!player.mounted) {
      const steps = control ? readSteps(down) : STAND_STILL;
      const isInTheWay = (x, y, radius) => isBlocked(x, y, radius, true); // he climbs over fallen trees
      updateWalk(this.walk, player, steps, this.view.looking, isInTheWay, this.footScale, dt);
      Footsteps.follow(this.figures.get(player)?.model.phase * 2, steps.creep); // two steps a stride (paces.js)
      this.ride.speed = 0;
      this.tellVelocity(player, this.walk.speed);
      return;
    }
    const isFree = control && !Steed.isGettingOff;
    const reins = isFree ? readReins(down, pressed) : LOOSE_REINS;
    updateRide(this.ride, player, reins, this.land, isBlocked, dt);
    player.moving = Math.abs(this.ride.speed) > 0.3;
    this.tellVelocity(player, this.ride.speed);
    if (this.ride.isSpurred) sfx('snort');
    if (this.ride.leap === 0) sfx('leap'); // it left the ground this frame (leaping.js)
    if (this.ride.landed.length === 4) sfx('landing'); // all four hooves come down at once only after a leap
    for (const leg of this.ride.landed) this.landHoof(player, this.ride, leg);
  }

  // some stories ask how fast the hero goes (vx, vy), in the top-down map's speeds
  tellVelocity(player, speed) {
    const mapSpeed = toPixels(speed) / paceScale(player, this.footScale);
    player.vx = Math.cos(player.ang) * mapSpeed;
    player.vy = Math.sin(player.ang) * mapSpeed;
  }

  // a hoof of a horse at a map position comes down: a sound, and dust or a splash where it landed
  landHoof(horse, ride, leg) {
    const { speed, depth } = ride;
    const pace = clamp(speed / GALLOP, 0, 1);
    sfx('hoof', { pace, depth });
    const isFore = leg % 2 === 1;
    const along = isFore ? 0.7 : -0.6;
    const aside = leg < 2 ? -0.16 : 0.16;
    const x = toMetres(horse.x) + Math.cos(horse.ang) * along - Math.sin(horse.ang) * aside;
    const z = toMetres(horse.y) + Math.sin(horse.ang) * along + Math.cos(horse.ang) * aside;
    const ground = this.land.heightAt(horse.x, horse.y);
    if (depth > 0.05) this.splash(x, z, pace);
    else if (pace > 0.2) this.raiseDust(horse, x, ground, z, pace);
  }

  splash(x, z, pace) {
    for (let i = 0; i < 5; i++) {
      const angle = Math.random() * Math.PI * 2;
      const push = 0.6 + Math.random() * 1.2;
      this.puffs.add({
        at: [x, 0.05, z],
        speed: [Math.cos(angle) * push, 1.6 + Math.random() * 1.8, Math.sin(angle) * push],
        life: 0.6,
        size: 0.14 + pace * 0.2,
        growth: 0.25,
        color: '#f2f8f4',
        strength: 0.75,
        weight: 7,
      });
    }
  }

  raiseDust(horse, x, y, z, pace) {
    const isOnPath = this.land.pathDistance(horse.x, horse.y) < 26;
    this.puffs.add({
      at: [x, y + 0.1, z],
      speed: [(Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8],
      life: 0.7 + pace * 0.7,
      size: 0.3 + pace * 0.25,
      growth: 0.9 + pace * 0.7,
      color: isOnPath ? '#d8c496' : '#b4ac74',
      strength: (isOnPath ? 0.5 : 0.26) * pace,
    });
  }

  // isBlocked(x, y, radius): is anything at a map point; isSolid: a wall, tent, cliff or tree, not counting people
  update(world, isBlocked, isSolid, dt) {
    this.time.value += dt;
    const time = this.time.value;
    this.choosePartner(world, dt);
    this.updateFigures(world, dt);
    this.updateFinds();
    for (const part of this.moving) part.userData.update(time, dt, this.puffs);
    for (const river of this.rivers) river.material.uniforms.time.value = time;
    this.puffs.update(dt);
    const focus = world.focus;
    const subject = focus && focus.onWhom ? world.npc(focus.onWhom) : null;
    const scene = { focus, subject, partner: this.partner };
    const motion = world.player.mounted ? this.ride : { ...this.walk, isWalking: true };
    this.view.update(world.player, motion, scene, isBlocked, isSolid, dt);
    this.fans.update(world);
    this.field.update(world, dt);
    if (this.lights) this.lights.update(world.player, this.torchFlames(), time);
    const hero = this.figures.get(world.player);
    this.sky.update(time);
    this.sky.follow(hero.root.position, this.view.camera.position);
    this.meadow.update(this.view.camera.position, hero.root.position);
  }

  // while a scene plays, the one being spoken to: whoever has the last word that is not the hero's, if he is near
  choosePartner(world, dt) {
    if (!Script.active || world.focus) {
      this.partner = null;
      return;
    }
    const player = world.player;
    const distanceTo = npc => Math.hypot(npc.x - player.x, npc.y - player.y);
    const isNear = npc => npc.visible && !npc.spot && distanceTo(npc) < TALK_DISTANCE;
    const speaker = Dialog.cur && Dialog.cur.speaker;
    if (!this.partner || (speaker && this.partner.name !== speaker)) {
      const speakers = world.npcs.filter(npc => npc.name === speaker && isNear(npc));
      speakers.sort((a, b) => distanceTo(a) - distanceTo(b));
      if (speakers.length) this.partner = speakers[0];
    }
    const { partner } = this;
    if (!partner || partner.moving || partner.mounted || partner.weeping) return;
    const toward = Math.atan2(player.y - partner.y, player.x - partner.x);
    partner.ang += angleBetween(partner.ang, toward) * easeRate(4, dt);
  }

  /* ---------- the figures ---------- */
  updateFigures(world, dt) {
    const people = world.npcs.filter(npc => npc.visible && !npc.spot);
    this.hero = world.player;
    const present = new Set([world.player, ...people, ...world.deer]);
    for (const [entity, figure] of this.figures) {
      if (present.has(entity)) continue;
      figure.remove(this.scene);
      this.figures.delete(entity);
    }
    for (const entity of present) {
      this.figureFor(entity, world).update(entity, this, entity === world.player, dt);
    }
  }

  // where the guards' torches burn, in metres, for the night's lights
  torchFlames() {
    const flames = [];
    for (const figure of this.figures.values()) {
      if (!figure.torch || !figure.root.visible) continue;
      const flame = figure.torch.localToWorld(
        new THREE.Vector3(0, figure.torch.userData.flameHeight, 0),
      );
      flames.push(flame);
    }
    return flames;
  }

  // the model of someone in World, built again when they mount, dismount, change clothes or lie down
  figureFor(entity, world) {
    const existing = this.figures.get(entity);
    if (existing && existing.stillFits(entity)) return existing;
    if (existing) existing.remove(this.scene);
    const figure = makeFigure(entity, world.deer.includes(entity));
    figure.lastX = entity.x;
    figure.lastY = entity.y;
    this.scene.add(figure.root);
    this.figures.set(entity, figure);
    return figure;
  }

  // the scrolls and springs of the open field, until they have been found
  updateFinds() {
    if (!Field.cur) return;
    const show = (find, isLeft, makeModel) => {
      const model = this.finds.get(find);
      if (isLeft && !model) {
        const made = makeModel();
        made.traverse(part => {
          part.userData.isFind = true;
        });
        this.finds.set(find, this.standOnLand(made, find.x, find.y));
      } else if (model) {
        model.visible = isLeft;
      }
    };
    Field.cur.scrolls.forEach((scroll, i) => show(scroll, !Field.done('scroll', i), makeScroll));
    Field.cur.springs.forEach(spring => show(spring, true, () => makeSpring(this.spec.pal)));
  }

  /* ---------- the picture ---------- */
  // the picture, and over it the marks painted on the screen: the alarm rings of guards, camps and beasts, and glints
  render() {
    drawPicture(this.scene, this.view.camera);
    const toScreen = (x, y, height) => this.toScreen(x, y, height);
    this.fans.drawMarks(toScreen);
    this.field.drawMarks(toScreen, this.time.value);
  }

  // where a map point (and a height above its ground, in metres) is on the screen
  toScreen(x, y, height = 0) {
    const point = new THREE.Vector3(toMetres(x), this.land.heightAt(x, y) + height, toMetres(y));
    const isInFront = point.clone().applyMatrix4(this.view.camera.matrixWorldInverse).z < -0.3;
    point.project(this.view.camera);
    return {
      x: (point.x * 0.5 + 0.5) * W,
      y: (0.5 - point.y * 0.5) * H,
      isInFront,
    };
  }
}
