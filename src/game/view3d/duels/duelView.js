/* A duel in 3D. Duel (duel.js) runs the fight and its rules; this shows it: the set, the two fighters with their
   footwork (footwork.js), the fighting camera (duelCamera.js) and the light and dust of the fight (duelEffects.js).
   The words of the fight (bars, hints, "Parry!", the guard mark) stay painted by duel.js, placed with toScreen. */
import * as THREE from 'three';
import { GROUND, H, W } from '../../engine/core.js';
import { STAGE_PIXELS_PER_METRE } from '../measure.js';
import { Theatre } from '../theatre.js';
import { DuelCamera } from './duelCamera.js';
import { DuelEffects } from './duelEffects.js';
import { Footwork } from './footwork.js';

const ABOVE_HEAD = 0.3; // metres between the top of the foe's head and his guard mark

export class DuelView {
  // fight is the entry of DUELS (or one made up in the field): its bg or theme names the set
  constructor(fight) {
    this.theatre = new Theatre(fight.bg || fight.theme, { isArmed: true });
    this.camera = new DuelCamera(this.theatre.stageCamera, this.theatre.set.cameraLimits);
    this.effects = new DuelEffects(this.theatre, fight);
    this.footwork = new Map(); // fighter -> Footwork
  }

  /* state: { player, foe, scene: 'intro' | 'fight' | 'end', sceneT, slowT, shake, endInfo, particles }, from duel.js.
     dt: game seconds (slowed when the fight is); realDt: seconds */
  update(state, dt, realDt = dt) {
    const fighters = [state.player, state.foe];
    const steps = fighters.map(fighter => this.footworkOf(fighter));
    steps.forEach((footwork, i) => {
      const isFootDown = footwork.beforePose(dt, state.endInfo);
      if (isFootDown) this.effects.dust(this.figureX(fighters[i]), footwork.standIn.depth, 1);
    });
    this.theatre.showFighters(
      steps.map(footwork => footwork.standIn),
      dt,
    );
    const shown = steps.map(footwork => ({
      fighter: footwork.fighter,
      figure: this.theatre.figures.get(footwork.standIn),
    }));
    for (const [i, { figure }] of shown.entries()) {
      steps[i].afterPose(figure, state.endInfo, dt);
      tellPlaces(steps[i]);
    }
    this.camera.update(state, realDt);
    this.effects.update(state, shown, dt, realDt);
    this.theatre.update(dt);
  }

  footworkOf(fighter) {
    if (!this.footwork.has(fighter)) this.footwork.set(fighter, new Footwork(fighter));
    return this.footwork.get(fighter);
  }

  figureX(fighter) {
    return (fighter.x - W / 2) / STAGE_PIXELS_PER_METRE;
  }

  // where a point of the stage, in stage pixels, is in the picture
  toScreen(pixelX, pixelY) {
    return this.theatre.toScreen(pixelX, pixelY);
  }

  // the point in the picture just above the foe's head, for his guard mark; null if he is behind the camera
  guardMarkAt(foe) {
    const footwork = this.footwork.get(foe);
    const figure = footwork && this.theatre.figures.get(footwork.standIn);
    if (!figure) return null;
    const headHeight = (GROUND - foe.headY) / STAGE_PIXELS_PER_METRE;
    const point = new THREE.Vector3(
      figure.root.position.x,
      headHeight + ABOVE_HEAD,
      figure.root.position.z,
    );
    point.project(this.theatre.camera);
    if (point.z > 1) return null;
    return { x: (point.x * 0.5 + 0.5) * W, y: (0.5 - point.y * 0.5) * H };
  }

  render() {
    this.theatre.render();
  }

  close() {
    this.effects.dispose();
    this.theatre.close();
  }
}

// the figure works out where the blade tip, the hand and the head are; duel.js reads them from the real fighter
function tellPlaces(footwork) {
  const { fighter, standIn } = footwork;
  fighter.tipW = standIn.tipW;
  fighter.handW = standIn.handW;
  fighter.headY = standIn.headY;
}
