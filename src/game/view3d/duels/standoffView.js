/* The standoff (standoff.js) in 3D: two men far apart on the set, the wind, and a camera that creeps in while the
   player holds his nerve. The foe's feints and his true strike are his own poses; the true strike carries the gold
   glint, larger than in a duel, as it is the one moment that matters. Then the single cut: a slash of light and
   sparks, in slow time, while the camera turns slowly round the two who have passed each other.
   The letterbox bars and the words stay painted by standoff.js. */
import * as THREE from 'three';
import { THEMES } from '../../engine/paint.js';
import { easeRate, smoothstep, stageHeight, stageX } from '../measure.js';
import { makePetals } from '../puffs.js';
import { Theatre } from '../theatre.js';
import { Glint } from './glint.js';
import { Streaks } from './streaks.js';

const VIEW = 30; // degrees: a little narrower than a duel's, for the long faces of a standoff
const GLINT_SIZE = 1.35;
const WIND = 2.4; // metres a second the dust drifts along the ground, toward +x
const SPARK_SECONDS = 0.8; // as long as standoff.js shows its sparks
const PAST_HIM = 150; // pixels beyond the foe where the hero stops after the cut, with his back to him
const PASSING_SIDE = 0.4; // metres toward the camera that the hero passes the foe, so they do not run through each other

let current = null; // the standoff now shown; a new one closes the last

export class StandoffView {
  // opts: those of makeStandoff; hero and foe: its two fighters
  constructor(opts, hero, foe) {
    if (current) current.close();
    current = this;
    this.hero = hero;
    this.foe = foe;
    // the hero is shown through a stand-in: after the cut standoff.js only puts him near the foe, here he dashes past
    this.heroShown = Object.create(hero);
    this.heroShown.x = hero.x;
    this.heroShown.depth = 0;
    this.startMiddle = (stageX(hero.x) + stageX(foe.x)) / 2; // metres
    this.theme = THEMES[opts.theme] || THEMES.road;
    this.theatre = new Theatre(opts.bg || opts.theme || 'road', { isArmed: true });
    this.glint = new Glint();
    this.light = new Streaks(160);
    this.sparksAside = 0; // metres the painted sparks are moved, to fly from where the foe is
    this.slash = null; // { from, to, age } of the single cut
    this.rig = null;
    this.time = 0;
    this.windClock = 0;
    const petals = makePetals(this.theme.leaf || '#e0893a', this.theatre.set.time, 220);
    for (const part of [this.glint.group, this.light.mesh, petals]) this.theatre.company.add(part);
  }

  /* game: the standoff's state (phase, t, slow, fx, result, strikeAt); realDt in seconds */
  update(game, realDt) {
    const dt = realDt * (game.slow > 0 ? 0.3 : 1);
    this.time += realDt;
    this.moveHero(game, dt);
    this.theatre.showFighters([this.foe, this.heroShown], dt);
    this.noteTheCut(game);
    this.takeShot(game, realDt);
    this.blowDust(dt);
    const foeFigure = this.theatre.figures.get(this.foe);
    const glint = game.phase === 'hold' ? this.foe.glint : null; // standoff.js stops its clock after the cut
    this.glint.update(glint, foeFigure.tip, foeFigure.root.position, GLINT_SIZE);
    this.drawLight(game, dt);
    this.theatre.update(dt);
  }

  moveHero(game, dt) {
    const { hero, foe, heroShown } = this;
    const hasWon = game.phase === 'end' && game.result.win;
    heroShown.x += ((hasWon ? foe.x + PAST_HIM : hero.x) - heroShown.x) * easeRate(26, dt);
    heroShown.depth += ((hasWon ? PASSING_SIDE : 0) - heroShown.depth) * easeRate(26, dt);
  }

  /* ---------- the camera ---------- */

  // wide and low under the title; creeping in and round behind the hero while he holds; turning slowly after the cut
  wantedRig(game) {
    const heroX = stageX(this.heroShown.x);
    const foeX = stageX(this.foe.x);
    const middle = (heroX + foeX) / 2;
    if (game.phase === 'intro') {
      const share = smoothstep(0, 2.5, game.t);
      return {
        aimX: middle,
        aimHeight: 1.75, // the two men stand in the lower half, below the title
        distance: 9.5 - share * 0.8,
        turn: 0.05 + share * 0.1,
        height: 1.1,
      };
    }
    if (game.phase === 'hold') {
      const creep = smoothstep(0, 6, game.t);
      const strike = game.strikeAt != null ? 1 : 0;
      return {
        aimX: this.startMiddle + creep * 0.15, // it does not follow his rush, so the hero stays in the picture
        aimHeight: 1.6,
        distance: 8.9 - creep * 1.6 - strike * 0.3,
        turn: 0.15 + creep * 0.2,
        height: 1.15 + creep * 0.3,
      };
    }
    const won = game.result && game.result.win;
    // after the pass they stand apart, the hero beyond the kneeling foe: seen low, from the hero's side
    return {
      aimX: won ? middle : heroX + 0.8,
      aimHeight: won ? 1.4 : 1.35,
      distance: won ? 6.8 : 6.4,
      turn: won ? -0.28 : 0.35,
      height: won ? 0.9 : 1.4,
    };
  }

  takeShot(game, realDt) {
    const wanted = this.wantedRig(game);
    const rate = game.phase === 'end' ? 1.5 : 1.4;
    if (!this.rig) this.rig = { ...wanted };
    for (const key in wanted) {
      this.rig[key] += (wanted[key] - this.rig[key]) * easeRate(rate, realDt);
    }
    const { rig } = this;
    const across = Math.max(3, Math.cos(rig.turn) * rig.distance);
    const sway = Math.sin(this.time * 0.7) * 0.05;
    const shot = {
      position: new THREE.Vector3(
        rig.aimX - Math.tan(rig.turn) * across + sway,
        rig.height,
        across,
      ),
      target: new THREE.Vector3(rig.aimX, rig.aimHeight, 0),
      view: VIEW,
    };
    this.theatre.stageCamera.take(shot, realDt, { isCut: true });
  }

  /* ---------- wind, the cut and its sparks ---------- */

  // dust that the wind carries low along the ground, a puff now and then
  blowDust(dt) {
    this.windClock += dt;
    if (this.windClock < 0.12) return;
    this.windClock = 0;
    const seed = this.time * 37.1;
    const x = -9 + (Math.sin(seed) * 0.5 + 0.5) * 12;
    const z = -1.5 + (Math.sin(seed * 1.7) * 0.5 + 0.5) * 3;
    this.theatre.set.puffs.add({
      at: [x, 0.1, z],
      speed: [WIND, 0.15, 0],
      life: 2.4,
      size: 0.5,
      growth: 0.6,
      color: this.theme.gLight || '#c8b48a',
      strength: 0.22,
    });
  }

  // the moment the standoff ends: a slash of light across whoever was cut
  noteTheCut(game) {
    if (game.phase !== 'end' || this.slash) return;
    const cut = game.result.win ? this.foe : this.hero;
    const x = stageX(cut.x);
    this.sparksAside = x - stageX(880); // standoff.js throws its sparks from there, the foe may be elsewhere
    this.slash = {
      from: new THREE.Vector3(x - 0.7, 1.75, 0.2),
      to: new THREE.Vector3(x + 0.7, 0.75, 0.2),
      age: 0,
    };
  }

  drawLight(game, dt) {
    const cameraPosition = this.theatre.camera.position;
    this.light.begin();
    for (const spark of game.fx) {
      if (spark.t >= SPARK_SECONDS) continue;
      const at = new THREE.Vector3(stageX(spark.x) + this.sparksAside, stageHeight(spark.y), 0);
      const speed = new THREE.Vector3(spark.vx / 100, -spark.vy / 100, 0);
      const tail = at.clone().addScaledVector(speed, -0.04);
      this.light.line(at, tail, 0.03, '#fff0d2', 1 - spark.t / SPARK_SECONDS, 0, cameraPosition);
    }
    if (this.slash) {
      this.slash.age += dt;
      const share = Math.min(1, this.slash.age / 0.6);
      const drawn = Math.min(1, this.slash.age / 0.08);
      const end = this.slash.from.clone().lerp(this.slash.to, drawn);
      const width = 0.08 * (1 - share) + 0.015;
      this.light.line(this.slash.from, end, width, '#fff8e8', 1 - share, 1 - share, cameraPosition);
    }
    this.light.end();
  }

  render() {
    this.theatre.render();
  }

  close() {
    this.glint.dispose();
    this.light.dispose();
    this.theatre.close();
    if (current === this) current = null;
  }
}
