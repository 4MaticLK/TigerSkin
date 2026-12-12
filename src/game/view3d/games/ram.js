/* The corsairs' ram (makeRamGame in chapter4/art.js) in 3D, fought at the far rail of the merchant ship (the shipDeck
   set: its deck is at height 0, its rail runs along x). The rules move the iron tip along one line in pixels; here that
   line runs from the corsairs' prow, out at sea to the right, to our rail beside Avtandil. */
import * as THREE from 'three';
import { clamp } from '../../engine/core.js';
import { FighterFigure } from '../fighterFigure.js';
import { easeRate } from '../measure.js';
import { forgetScene } from '../renderer.js';
import { Theatre } from '../theatre.js';
import { Bits, DrawClock, makeGlow, standIn } from './common.js';
import { corsairHull, makeBeam, makeCorsairShip } from './corsairShip.js';

const HULL_PIXEL = 440; // where the rules have the tip when it strikes, and how many pixels are a metre here
const PIXELS_PER_METRE = 100;
const STRUCK = new THREE.Vector3(4.2, 0.92, -3.98); // the spot on our rail that the ram strikes
const RAM_TURN = 0.5; // radians: how far the ram's line turns away from our rail, out to sea
const AWAY = new THREE.Vector3(Math.cos(RAM_TURN), 0, -Math.sin(RAM_TURN)); // from our rail to the corsairs' prow
const HERO_AT = new THREE.Vector3(3.5, 0, -3.15);
const HERO_TURN = -0.36; // he faces along the rail and a little out to sea
const SEA = -2.2; // the height of the water
const PROW_DISTANCE = 5.5; // metres from our rail to their prow, at rest
const SURGE = 1; // metres their ship comes on with each thrust
const FULL_THRUST = 4.6; // metres the tip travels
const BREAK_AT = 2.1; // metres behind the tip where the beam snaps

const SHOT = {
  position: new THREE.Vector3(1.75, 2.3, 0.9),
  target: new THREE.Vector3(5.1, 1.25, -5),
  view: 48,
};

// where the corsairs stand on their foredeck: [metres behind the prow, to the side]
const CREW_PLACES = [
  [2.1, 0.5],
  [2.9, -0.6],
  [3.9, 0.9],
];

let shown = null; // the view on screen; the one before it is forgotten when a new game begins

export class RamView {
  // hero and crew: the fighters of the rules
  constructor(hero, crew) {
    if (shown) shown.forget();
    shown = this;
    this.theatre = new Theatre('shipDeck', { isArmed: true });
    this.clock = new DrawClock();
    this.hero = hero;
    this.heroFigure = new FighterFigure(hero, { isArmed: true, turnOut: HERO_TURN });
    this.theatre.company.add(this.heroFigure.root);
    this.buildCorsairs(crew);
    this.chips = new Bits([0.26, 0.05, 0.06], '#c89a5c', 40);
    this.glint = makeGlow('#ffd76e');
    this.theatre.company.add(this.chips.mesh, this.glint);
    this.breaking = null; // once the beam is broken: how its front piece falls
    this.wasStruck = false;
    this.lunge = 0; // metres he leans into his blow
  }

  // the ship and its beam run along +x from the prow, so they are turned to lie along AWAY
  buildCorsairs(crew) {
    this.ship = makeCorsairShip();
    this.ship.rotation.y = RAM_TURN;
    this.theatre.furnish(this.ship);
    this.crew = crew.map(member => {
      const figure = new FighterFigure(standIn(member, { scale: 1 }), { isArmed: true });
      this.ship.add(figure.root);
      return figure;
    });
    this.beam = makeBeam({ from: 1, to: 9, hasIron: true });
    this.stub = makeBeam({ from: BREAK_AT, to: 9, hasIron: false, isSnapped: true });
    this.iron = makeBeam({ from: 1, to: BREAK_AT, hasIron: true, isSnapped: true });
    for (const piece of [this.beam, this.stub, this.iron]) {
      piece.rotation.order = 'YXZ';
      piece.rotation.y = RAM_TURN;
      this.theatre.company.add(piece);
    }
  }

  // game: the game of makeRamGame
  draw(game) {
    const dt = this.clock.tick();
    const { theatre } = this;
    const time = theatre.set.time.value;
    const reach = (game.tip - HULL_PIXEL) / PIXELS_PER_METRE; // metres from our rail to the iron
    this.moveShip(game, reach, time, dt);
    this.moveBeam(game, reach, time, dt);
    this.moveHero(time, dt);
    this.showGlint(game);
    this.throwSpray(game, reach, dt);
    theatre.stageCamera.take(SHOT, dt, { isCut: true });
    this.shakeCamera(game, time);
    theatre.update(dt);
    theatre.render();
  }

  // a point on the ram's line, `distance` metres out from our rail
  onLine(distance, height = STRUCK.y) {
    return STRUCK.clone().addScaledVector(AWAY, distance).setY(height);
  }

  moveShip(game, reach, time, dt) {
    const thrust = game.mode === 'broken' ? 0 : 1 - reach / FULL_THRUST;
    const drift = game.mode === 'broken' ? Math.min(2, game.modeT * 0.8) : 0;
    this.ship.position.copy(this.onLine(PROW_DISTANCE - SURGE * thrust + drift, SEA));
    this.ship.position.y += Math.sin(time * 1.1 + 1) * 0.12;
    this.ship.rotation.z = Math.sin(time * 0.9) * 0.025 - thrust * 0.03;
    this.crew.forEach((figure, i) => {
      const [back, side] = CREW_PLACES[i];
      figure.update(time, dt);
      figure.root.position.set(back, corsairHull.deckHeight(back / 14), side);
      figure.root.rotation.y = Math.PI + side * 0.3;
    });
  }

  // out at sea the beam rides a little higher and sways with their ship; it comes down onto our rail
  moveBeam(game, reach, time, dt) {
    const isBroken = game.mode === 'broken';
    this.beam.visible = !isBroken;
    this.stub.visible = isBroken;
    this.iron.visible = isBroken;
    const out = clamp(reach / FULL_THRUST, 0, 1);
    const height = STRUCK.y + out * (0.12 + Math.sin(time * 1.1 + 1) * 0.1);
    if (!isBroken) {
      this.beam.position.copy(this.onLine(reach, height));
      this.beam.rotation.z = 0.03 * out;
      return;
    }
    if (!this.breaking) this.breakBeam(reach);
    this.stub.position.copy(this.onLine(reach + game.modeT * 1.4, height - 0.1));
    this.stub.rotation.z = Math.sin(game.modeT * 9) * 0.06 * Math.exp(-game.modeT * 2) - 0.04;
    this.dropIron(dt);
  }

  breakBeam(reach) {
    this.breaking = { speed: AWAY.clone().multiplyScalar(0.8).setY(1.5), hasSplashed: false };
    this.iron.position.copy(this.onLine(reach));
    this.flash = 0.2;
  }

  dropIron(dt) {
    const { speed } = this.breaking;
    speed.y -= 9 * dt;
    this.iron.position.addScaledVector(speed, dt);
    this.iron.rotation.z += 2.4 * dt;
    this.iron.rotation.x += 1.5 * dt;
    if (this.iron.position.y > SEA || this.breaking.hasSplashed) return;
    this.breaking.hasSplashed = true;
    this.splash(this.iron.position, 16, 7);
  }

  // he throws his weight forward into the blow
  moveHero(time, dt) {
    const { hero, heroFigure } = this;
    const wanted = hero.state === 'strike' ? 0.4 : hero.state === 'windup' ? -0.12 : 0;
    this.lunge += (wanted - this.lunge) * easeRate(hero.state === 'strike' ? 26 : 8, dt);
    heroFigure.update(time, dt);
    heroFigure.root.position.copy(HERO_AT).addScaledVector(AWAY, this.lunge);
  }

  // the gold flash on the iron that says: now. And a white one as the beam breaks
  showGlint(game) {
    const share = game.glint / 0.4;
    this.glint.visible = share > 0 || this.flash > 0;
    if (this.flash > 0) {
      this.flash -= 1 / 60;
      this.glint.material.color.set('#fff4d8');
      this.glint.position.copy(this.iron.position);
      this.glint.scale.setScalar(2.6);
      return;
    }
    this.glint.material.color.set('#ffcf4a');
    this.glint.material.opacity = Math.min(1, share * 1.6);
    this.glint.position.copy(this.beam.position).add(new THREE.Vector3(-0.1, 0.05, 0.25));
    this.glint.scale.setScalar(0.7 + share * 1.5);
  }

  /* ---------- water and wood ---------- */
  throwSpray(game, reach, dt) {
    const { puffs } = this.theatre.set;
    const isThrusting = game.mode === 'thrust';
    if (Math.random() < dt * (isThrusting ? 50 : 14)) {
      const at = this.ship.position.clone().addScaledVector(AWAY, 0.6 + Math.random());
      const force = isThrusting ? 1 : 0.45;
      puffs.add({
        at: [at.x, SEA + 0.1, at.z + (Math.random() - 0.5) * 2],
        speed: [-1.2 * force, (5 + Math.random() * 4.5) * force, (Math.random() - 0.3) * 2.4],
        life: 0.9,
        size: 0.25,
        growth: 0.9,
        color: '#f2f8f8',
        strength: 0.75,
        weight: 6,
      });
    }
    const isStruck = game.mode === 'back';
    if (isStruck && !this.wasStruck) {
      this.splash(this.onLine(0.3, SEA), 22, 8.5);
      this.splinterRail();
    }
    this.wasStruck = isStruck;
    this.chips.scatter(game.chips.map((chip, i) => this.placeOfChip(chip, i)));
  }

  // the rules fling the chips about in pixels, from the height of the beam at 470
  placeOfChip(chip, i) {
    const place = this.onLine((chip.x - HULL_PIXEL) / PIXELS_PER_METRE);
    const aside = ((i % 7) - 3) * chip.t * 0.5;
    return {
      x: place.x,
      y: STRUCK.y + (470 - chip.y) / PIXELS_PER_METRE,
      z: place.z + aside,
      t: chip.t,
    };
  }

  splash(at, count, height) {
    for (let i = 0; i < count; i++) {
      const around = (i / count) * Math.PI * 2;
      this.theatre.set.puffs.add({
        at: [at.x, SEA + 0.1, at.z],
        speed: [
          Math.cos(around) * 1.1,
          height * (0.6 + Math.random() * 0.5),
          Math.sin(around) * 1.1,
        ],
        life: 1.1,
        size: 0.3,
        growth: 1.1,
        color: '#f6fafa',
        strength: 0.85,
        weight: 7,
      });
    }
  }

  splinterRail() {
    for (let i = 0; i < 8; i++) {
      this.theatre.set.puffs.add({
        at: [STRUCK.x, STRUCK.y, STRUCK.z + 0.2],
        speed: [(Math.random() - 0.5) * 2.4, 1 + Math.random() * 1.6, Math.random() * 1.6],
        life: 0.7,
        size: 0.14,
        growth: 0.5,
        color: '#d8b888',
        strength: 0.8,
        weight: 4,
      });
    }
  }

  // the ship rides the swell, and shudders when it is struck
  shakeCamera(game, time) {
    const { camera } = this.theatre;
    const jolt = () => (Math.random() - 0.5) * game.shake * 0.012;
    camera.position.x += jolt();
    camera.position.y += jolt() + Math.sin(time * 0.8) * 0.04;
    camera.rotateZ(Math.sin(time * 0.55) * 0.012);
    camera.updateMatrixWorld();
  }

  forget() {
    this.heroFigure.dispose();
    for (const figure of this.crew) figure.dispose();
    forgetScene(this.theatre.company);
    this.theatre.close();
  }
}
