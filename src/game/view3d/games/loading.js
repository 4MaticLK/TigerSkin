/* The porters' wager (makeLoading in chapter5/harbour.js) in 3D, on the quay of Gulansharo (the gulanGarden set: the
   quay is the floor at height 0, its edge runs along x at z = -7, and the water is 1.4 m below). A merchant ship lies at
   the quay. Each man has a pile of bales behind him and heaves them, over the edge, onto his own heap on her deck, so
   the two heaps show who is ahead. A bale rises in Avtandil's hands with every key pressed right. */
import * as THREE from 'three';
import { clamp, lerp } from '../../engine/core.js';
import { POSES } from '../../engine/fighter.js';
import { FighterFigure } from '../fighterFigure.js';
import { easeRate } from '../measure.js';
import { forgetScene } from '../renderer.js';
import { bake, inkMaterial, paintedMaterial, paintedMesh } from '../shapes.js';
import { Theatre } from '../theatre.js';
import { DrawClock, baleParts, easePose, makeBale, pixelOf, standIn } from './common.js';
import { Hull, makeBellySail } from './hulls.js';

const WATER = -1.4;
const SHIP_AT = [-6.5, WATER, -10]; // her prow; she lies along x, and the quay's edge is at z = -7
const THROW_TIME = 0.55; // seconds a bale is in the air, as in the rules
const ARC = 1.5; // metres a bale rises above the straight line of its flight
const BALE = { length: 0.6, height: 0.41, depth: 0.46 }; // the room one takes in a heap
const MOST_BALES = 48; // in one heap
const RIVALS_LIFT = 1.5; // seconds the head porter takes over a bale

// each man on the quay, facing the ship, his pile beside him, and the near left corner of his heap on the deck
const PLACES = {
  hero: { at: [0.7, 0, -4.7], pile: [-0.75, 0, -3.9], heap: [0.5, -8.9] },
  rival: { at: [4.6, 0, -4.7], pile: [6.1, 0, -4.1], heap: [4.6, -8.9] },
};

const SHOT = {
  position: new THREE.Vector3(-1.9, 3.35, 1.9),
  target: new THREE.Vector3(3.1, 1.15, -7.4),
  view: 43,
};

// how a man stands: bent over the bale, with it at his chest, with it over his head, and as it leaves his hands
const BENT = {
  ...POSES.stand,
  lean: 0.5,
  fT: 1.15,
  fS: -0.5,
  bT: 0.8,
  bS: -0.95,
  sU: 0.7,
  sF: 0.8,
  oU: 0.7,
  oF: 0.8,
};
const AT_CHEST = {
  ...POSES.stand,
  lean: 0.02,
  fT: 0.3,
  bT: -0.1,
  sU: 0.5,
  sF: 1.75,
  oU: 0.5,
  oF: 1.75,
};
const OVERHEAD = {
  ...POSES.stand,
  lean: -0.2,
  fT: 0.35,
  bT: -0.4,
  bS: -0.35,
  sU: 2.5,
  sF: 2.9,
  oU: 2.5,
  oF: 2.9,
};
const THROWN = {
  ...POSES.stand,
  lean: 0.35,
  fT: 0.6,
  bT: -0.45,
  bS: -0.5,
  sU: 1.7,
  sF: 1.6,
  oU: 1.7,
  oF: 1.6,
};

let shown = null; // the view on screen; the one before it is forgotten when a new game begins

export class LoadingView {
  // opts: those of makeLoading; hero and rival: the fighters of the rules
  constructor(opts, hero, rival) {
    if (shown) shown.forget();
    shown = this;
    this.opts = opts;
    this.theatre = new Theatre(opts.bg);
    this.clock = new DrawClock();
    this.ship = makeMerchantShip();
    this.theatre.furnish(this.ship.model, ...SHIP_AT);
    this.hero = this.addPorter(hero, PLACES.hero);
    this.rival = this.addPorter(rival, PLACES.rival);
    this.flying = new Map(); // a bale of the rules -> its model
  }

  addPorter(fighter, place) {
    const pose = { ...POSES.stand };
    const figure = new FighterFigure(standIn(fighter, { pose }));
    const pile = makePile();
    this.theatre.furnish(pile, ...place.pile);
    const heap = new Heap(place.heap, this.ship.deckAt);
    const bale = makeBale();
    this.theatre.company.add(figure.root, heap.group, bale);
    return { figure, pose, place, heap, bale, lift: 0 };
  }

  // game: the game of makeLoading
  draw(game) {
    const dt = this.clock.tick();
    const { theatre, hero, rival } = this;
    const isPlaying = game.phase === 'play';
    const heroLift = isPlaying ? game.at / game.row.length : 0;
    const rivalLift = isPlaying ? clamp(1 - game.rivalT / RIVALS_LIFT, 0, 1) : 0;
    this.movePorter(hero, heroLift, game.heroThrowT, dt, game.fumble > 0);
    this.movePorter(rival, rivalLift, game.rivalThrowT, dt);
    this.moveFlying(game);
    const inAir = who => game.flying.filter(bale => bale.who === who).length;
    hero.heap.show(game.mine - inAir('you'));
    rival.heap.show(game.rival - inAir('rival'));
    theatre.stageCamera.take(SHOT, dt, { isCut: true });
    theatre.update(dt);
    theatre.render();
  }

  // lift: how far up the bale is, 0 on the ground to 1 over his head; throwAge: seconds since he last threw
  movePorter(porter, lift, throwAge, dt, isFumbling = false) {
    const { figure, pose, place, bale } = porter;
    const isThrowing = throwAge < 0.22;
    porter.lift += (lift - porter.lift) * easeRate(isFumbling ? 20 : 13, dt);
    easePose(pose, isThrowing ? THROWN : liftPose(porter.lift), isThrowing ? 30 : 16, dt);
    figure.update(this.theatre.set.time.value, dt);
    figure.root.position.set(...place.at);
    figure.root.rotation.y = Math.PI / 2 - 0.15; // toward the ship
    bale.visible = !isThrowing;
    const handHeight = lerp(0.22, 2.05, smoothLift(porter.lift));
    const reach = 0.5 - 0.42 * Math.max(0, porter.lift - 0.4);
    bale.position.set(place.at[0] - 0.02, handHeight, place.at[2] - reach);
    bale.rotation.set(0, 0.1, isFumbling ? Math.sin(throwAge * 30) * 0.12 : 0);
  }

  moveFlying(game) {
    for (const [flight, model] of this.flying) {
      if (game.flying.includes(flight)) continue;
      this.theatre.company.remove(model);
      model.geometry.dispose();
      this.flying.delete(flight);
    }
    for (const flight of game.flying) {
      const porter = flight.who === 'you' ? this.hero : this.rival;
      if (!this.flying.has(flight)) this.flying.set(flight, this.startFlight(porter, flight, game));
      this.placeFlight(this.flying.get(flight), flight.t / THROW_TIME);
    }
  }

  // it will land where the heap's next free place is
  startFlight(porter, flight, game) {
    const model = makeBale();
    const loaded = flight.who === 'you' ? game.mine : game.rival;
    const [x, , z] = porter.place.at;
    model.userData.from = new THREE.Vector3(x, 2.0, z - 0.35);
    model.userData.to = porter.heap.placeOf(loaded - 1);
    this.theatre.company.add(model);
    return model;
  }

  placeFlight(model, share) {
    const { from, to } = model.userData;
    model.position.lerpVectors(from, to, share);
    model.position.y += Math.sin(share * Math.PI) * ARC;
    model.rotation.set(-share * Math.PI * 2, 0.1 * (1 - share), 0);
  }

  // the screen point over Avtandil's head, in pixels, for the keys of the bale in his hands
  overHerosHead() {
    const [x, , z] = PLACES.hero.at;
    return pixelOf(this.theatre.camera, new THREE.Vector3(x, 2.75, z));
  }

  forget() {
    this.hero.figure.dispose();
    this.rival.figure.dispose();
    forgetScene(this.theatre.company);
    this.theatre.close();
  }
}

// up to the chest in the first half of the lift, then over the head
const smoothLift = lift => lift * lift * (3 - 2 * lift);
function liftPose(lift) {
  const pose = {};
  const share = lift < 0.5 ? lift * 2 : lift * 2 - 1;
  const [from, to] = lift < 0.5 ? [BENT, AT_CHEST] : [AT_CHEST, OVERHEAD];
  for (const key in from) pose[key] = lerp(from[key], to[key], share);
  return pose;
}

/* ---------- bales ---------- */
// the pile still to be loaded: it never runs out
function makePile() {
  const parts = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let column = 0; column < 3 - layer; column++) {
      for (let row = 0; row < 2; row++) {
        const x = (column - (2 - layer) / 2) * 0.62;
        const turn = ((column + row + layer) % 3) * 0.06 - 0.06;
        parts.push(...baleParts([x, layer * 0.4, row * 0.5], turn));
      }
    }
  }
  return paintedMesh(bake(parts));
}

/* A man's heap on the deck: rows of four, three deep, each layer laid a little across the one below. All its bales are
   one instanced shape. */
class Heap {
  // corner: [x, z] of its near left bale; deckAt(x): the height of the deck there
  constructor([x, z], deckAt) {
    this.x = x;
    this.z = z;
    this.deckAt = deckAt;
    this.group = new THREE.Group();
    const shape = bake(baleParts([0, -0.2, 0]));
    this.meshes = [paintedMaterial, inkMaterial].map(material => {
      const mesh = new THREE.InstancedMesh(shape, material, MOST_BALES);
      mesh.frustumCulled = false;
      mesh.count = 0;
      this.group.add(mesh);
      return mesh;
    });
    this.meshes[0].castShadow = true;
    this.meshes[0].receiveShadow = true;
    const place = new THREE.Matrix4();
    for (let i = 0; i < MOST_BALES; i++) {
      place.makeRotationY(((i * 7) % 5) * 0.05 - 0.1);
      place.setPosition(this.placeOf(i));
      for (const mesh of this.meshes) mesh.setMatrixAt(i, place);
    }
  }

  // where the middle of the heap's i-th bale lies, in metres
  placeOf(i) {
    const layer = Math.floor(i / 12);
    const column = i % 4;
    const row = Math.floor((i % 12) / 4);
    const shift = layer % 2 ? 0.14 : 0;
    return new THREE.Vector3(
      this.x + column * BALE.length + shift,
      this.deckAt(this.x) + BALE.height * (layer + 0.5),
      this.z - row * BALE.depth - shift,
    );
  }

  show(count) {
    for (const mesh of this.meshes) mesh.count = clamp(count, 0, MOST_BALES);
  }
}

/* ---------- the merchant ship at the quay ---------- */
const hull = new Hull({
  length: 17,
  beam: 5.4,
  side: 2.75,
  prowRise: 1.5,
  sternRise: 1.3,
  draft: 1,
  bulwark: 0.4,
});

// { model, deckAt }: deckAt(x) is the height of her deck at a place along the quay
function makeMerchantShip() {
  const model = hull.makeModel({
    wood: '#8a5a34',
    dark: '#5a3820',
    band: '#2f6a6a',
    deck: '#b08a5c',
  });
  const top = hull.railHeight(0);
  const pole = (radius, length) => new THREE.CylinderGeometry(radius * 0.75, radius, length, 8);
  const parts = [
    {
      shape: new THREE.BoxGeometry(0.2, 2.4, 0.2),
      color: '#5a3820',
      at: [-0.05, top - 0.8, 0],
      turn: [0, 0, 0.14],
    },
    { shape: new THREE.SphereGeometry(0.24, 10, 8), color: '#d9a441', at: [-0.22, top + 0.5, 0] },
    { shape: pole(0.2, 9.5), color: '#6a4428', at: [9.9, 6.2, -0.6] },
    // the yard, with the sail furled along it
    { shape: pole(0.09, 8.5), color: '#6a4428', at: [9.9, 8.4, -0.5], turn: [0, 0.1, Math.PI / 2] },
    // the cabin at the stern
    { shape: new THREE.BoxGeometry(2.6, 1.5, 3), color: '#7a4c2a', at: [14.9, 3.1, 0] },
    { shape: new THREE.BoxGeometry(2.9, 0.14, 3.3), color: '#d9a441', at: [14.9, 3.9, 0] },
    { shape: new THREE.BoxGeometry(0.06, 0.9, 0.7), color: '#2a1a12', at: [13.58, 2.95, 0.3] },
  ];
  for (let i = 0; i < 9; i++) {
    const roll = new THREE.SphereGeometry(0.28, 8, 6);
    parts.push({
      shape: roll,
      color: '#efe2c4',
      at: [6.2 + i * 0.92, 8.2, -0.5 + (i - 4) * -0.09],
      size: [1.9, 0.9, 0.9],
    });
  }
  model.add(paintedMesh(bake(parts)));
  const flag = makeBellySail({
    width: 0.7,
    height: 1.4,
    belly: 0.1,
    color: '#c84a3a',
    second: '#e3b85a',
    stripe: 5,
  });
  flag.position.set(10.5, 11, -0.6);
  flag.rotation.z = Math.PI / 2;
  model.add(flag);
  const deckAt = x => WATER + hull.deckHeight((x - SHIP_AT[0]) / hull.measures.length);
  return { model, deckAt };
}
