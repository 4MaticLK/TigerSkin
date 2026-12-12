/* A theatre: a set, the figures of those who are on it, and a camera. The scenes of talk (Stage in ui.js), the title
   screen, the duels and the mini-games each open one of their own; the sets are shared between them. */
import * as THREE from 'three';
import { H, W } from '../engine/core.js';
import { FighterFigure } from './fighterFigure.js';
import { stageHeight, stageX } from './measure.js';
import { CAMP_PROPS } from './props/camp.js';
import { makePetals } from './puffs.js';
import { drawPicture, getRenderer } from './renderer.js';
import { SCENERY, openSet } from './sets/index.js';
import { StageCamera, groupShot, titleShot } from './stageCamera.js';

export const canShow3D = () => !!getRenderer();

const SCENE_TURN_OUT = 0.42; // radians: in a scene everyone turns a little toward the audience

export class Theatre {
  // isArmed: blades are drawn (a fight); turnOut: see FighterFigure
  constructor(setKey, { isArmed = false, turnOut = isArmed ? 0 : SCENE_TURN_OUT } = {}) {
    this.set = openSet(setKey);
    this.figureOptions = { isArmed, turnOut };
    this.figures = new Map(); // fighter -> FighterFigure
    this.company = new THREE.Group(); // everything that belongs to this play and not to the set
    this.moving = [];
    this.stageCamera = new StageCamera();
  }

  get camera() {
    return this.stageCamera.camera;
  }

  // bring in a model for this play only, at a place on the stage in metres
  furnish(model, x = 0, y = 0, z = 0) {
    model.position.set(x, y, z);
    this.company.add(model);
    model.traverse(part => {
      if (part.userData.update) this.moving.push(part);
    });
    return model;
  }

  // show exactly these fighters, each with a figure that follows him
  showFighters(fighters, dt) {
    for (const [fighter, figure] of this.figures) {
      if (fighters.includes(fighter) && figure.stillFits(fighter)) continue;
      this.company.remove(figure.root);
      figure.dispose();
      this.figures.delete(fighter);
    }
    for (const fighter of fighters) {
      if (!this.figures.has(fighter)) {
        const figure = new FighterFigure(fighter, this.figureOptions);
        this.figures.set(fighter, figure);
        this.company.add(figure.root);
      }
      this.figures.get(fighter).update(this.set.time.value, dt);
    }
  }

  // move the set on; take the camera's shot (stageCamera.take) before this
  update(dt) {
    this.set.update(dt, this.camera);
    const { time, puffs } = this.set;
    for (const part of this.moving) part.userData.update(time.value, dt, puffs);
  }

  // the company is only on the set while its picture is taken, as another play may use the same set
  render() {
    this.set.scene.add(this.company);
    drawPicture(this.set.scene, this.camera);
    this.set.scene.remove(this.company);
  }

  // where a point of the stage (in stage pixels, and metres toward the camera) is on the screen
  toScreen(pixelX, pixelY, depth = 0) {
    const point = new THREE.Vector3(stageX(pixelX), stageHeight(pixelY), depth);
    point.project(this.camera);
    return { x: (point.x * 0.5 + 0.5) * W, y: (0.5 - point.y * 0.5) * H };
  }

  close() {
    for (const figure of this.figures.values()) figure.dispose();
    this.figures.clear();
  }
}

/* ---------- a scene of talk ---------- */
export class SceneTheatre extends Theatre {
  // options: those of Stage.open in ui.js, and `stage`, the Stage itself
  constructor(setKey, options = {}) {
    super(setKey);
    const { fire, leaves, leafCol, scenery = [], stage } = options;
    if (Array.isArray(fire)) this.lightFire(stageX(fire[0]));
    for (const name of scenery) {
      if (SCENERY[name]) this.furnish(SCENERY[name](this.set, stage));
    }
    if (leaves) {
      this.company.add(makePetals(leafCol || '#e0893a', this.set.time, leaves * 5));
    }
  }

  // a campfire between the actors, a step behind them
  lightFire(x) {
    this.furnish(CAMP_PROPS.fire({ x: 0, y: 0 }, {}), x, 0, -0.7);
    const light = new THREE.PointLight('#ffa04a', 14, 10, 1.5);
    light.position.set(x, 0.8, -0.4);
    this.company.add(light);
  }

  play(actors, speaker, dt) {
    this.showFighters(actors, dt);
    const isInPicture = actor => actor.alpha > 0.5 && actor.x > 0 && actor.x < W;
    const places = actors.filter(isInPicture).map(actor => stageX(actor.x));
    const talker = actors.find(actor => actor.name === speaker && isInPicture(actor));
    const shot = groupShot(places, talker ? stageX(talker.x) : null, this.set.time.value);
    this.stageCamera.take(shot, dt);
    this.update(dt);
  }
}

/* ---------- the title screen ---------- */
export class TitleTheatre extends SceneTheatre {
  play(actors, dt) {
    this.showFighters(actors, dt);
    this.stageCamera.take(titleShot(this.set.time.value), dt);
    this.update(dt);
  }
}

/* ---------- a place with nobody in it ----------
   Behind narration cards. The same theatre is kept while the same place is asked for. */
const STEP = 1 / 60; // cards only draw, so the place moves on by one frame each time it is drawn
let empty = null; // { key, theatre }

export function drawEmptyPlace(setKey) {
  if (!empty || empty.key !== setKey) empty = { key: setKey, theatre: new Theatre(setKey) };
  const { theatre } = empty;
  const turn = Math.sin(theatre.set.time.value * 0.05) * 0.16; // a slow drift from side to side
  const shot = {
    position: new THREE.Vector3(Math.sin(turn) * 9, 2.1, Math.cos(turn) * 9),
    target: new THREE.Vector3(0, 1.9, 0),
    view: 42,
  };
  theatre.stageCamera.take(shot, STEP);
  theatre.update(STEP);
  theatre.render();
}
