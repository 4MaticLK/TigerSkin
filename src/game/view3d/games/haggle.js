/* The haggling at the silk stall (makeHaggle in chapter5/market.js) in 3D: Avtandil at one end of his counter, the buyer
   walking up to the other, and the camera moving a little toward whoever has the word. The buyer's mood shows in how he
   stands; what he buys, he carries off under his arm. */
import * as THREE from 'three';
import { POSES } from '../../engine/fighter.js';
import { FighterFigure } from '../fighterFigure.js';
import { forgetScene } from '../renderer.js';
import { Theatre } from '../theatre.js';
import { Bits, DrawClock, easePose, pixelOf, standIn } from './common.js';
import { COUNTER_TOP, makeSilkStall } from './silkStall.js';

const STALL_Z = -0.2;
const SELLER_PLACE = { x: -1.42, z: -0.62, turn: 0.35 }; // turn: radians from facing along x toward the camera
const BUYER_PLACE = { x: 1.5, z: -0.5, turn: 0.4 };
const BUYER_PIXEL = 890; // where the rules stand him at the stall; 100 pixels are a metre
const COIN_TIME = 0.8; // seconds the coins are in the air
const COINS = 9;

// the ways a buyer stands, as joint angles (see POSES in fighter.js)
const THROWN_UP_HANDS = { ...POSES.stand, lean: -0.14, sU: 1.35, sF: 2.7, oU: 1.1, oF: 2.5 };
const HANDS_ON_HIPS = { ...POSES.stand, lean: -0.05, sU: -0.55, sF: 1.0, oU: -0.55, oF: 1.0 };
const REACHING = { ...POSES.stand, lean: 0.16, sU: 1.0, sF: 1.35, oU: 0.3, oF: 0.7 };
const LAUGHING = { ...POSES.stand, lean: -0.2, sU: 0.45, sF: 2.1, oU: 0.45, oF: 2.1 };
const FEELING_THE_SILK = { ...POSES.stand, lean: 0.22, sU: 0.7, sF: 1.1, oU: 0.1, oF: 0.3 };
const CARRYING = { ...POSES.stand, sU: 0.1, sF: 1.6, oU: 0, oF: 0.2 };
const MOODS = { offended: THROWN_UP_HANDS, sold: REACHING, cheap: LAUGHING, left: THROWN_UP_HANDS };

const SHOTS = {
  both: { position: [0.5, 1.75, 5.7], target: [0.1, 1.2, -0.6], view: 37 },
  seller: { position: [1.15, 1.65, 5.2], target: [-0.35, 1.22, -0.6], view: 36 },
  buyer: { position: [-0.75, 1.65, 5.2], target: [0.6, 1.22, -0.6], view: 36 },
};

let shown = null; // the view on screen; the one before it is forgotten when a new game begins

export class HaggleView {
  // opts: those of makeHaggle; seller: his fighter
  constructor(opts, seller) {
    if (shown) shown.forget();
    shown = this;
    this.theatre = new Theatre(opts.bg);
    this.clock = new DrawClock();
    const { model, bolts } = makeSilkStall();
    this.theatre.furnish(model, 0, 0, STALL_Z);
    this.bolts = bolts;
    this.seller = this.addFigure(seller);
    this.buyer = null; // the figure of the buyer at the stall
    this.coins = new Bits([0.045, 0.045, 0.012], '#ffd35a', COINS);
    this.theatre.company.add(this.coins.mesh);
    this.coinTime = COIN_TIME;
    this.salesSeen = 0;
  }

  // a figure whose pose is the view's own, so that his mood can show in it
  addFigure(fighter) {
    const pose = { ...POSES.stand };
    const figure = new FighterFigure(standIn(fighter, { pose }));
    figure.pose = pose;
    this.theatre.company.add(figure.root);
    return figure;
  }

  // game: the game of makeHaggle
  draw(game) {
    const dt = this.clock.tick();
    const { theatre } = this;
    this.placeFigure(this.seller, SELLER_PLACE, this.sellersPose(game), 1, dt);
    this.followBuyer(game, dt);
    this.followSales(game, dt);
    theatre.stageCamera.take(this.shotFor(game), dt, { rate: 2.2 });
    theatre.update(dt);
    theatre.render();
  }

  placeFigure(figure, { x, z, turn }, pose, facing, dt) {
    easePose(figure.pose, pose, 7, dt);
    figure.update(this.theatre.set.time.value, dt);
    figure.root.position.set(x, 0, z);
    figure.root.rotation.y = facing > 0 ? -turn : Math.PI + turn;
  }

  sellersPose(game) {
    if (game.phase === 'call') return POSES.gesture;
    if (game.phase === 'reply' && game.outcome === 'sold') return REACHING;
    return POSES.stand;
  }

  followBuyer(game, dt) {
    const fighter = game.buyer;
    if (this.buyerFighter !== fighter) {
      if (this.buyer) this.dismissBuyer();
      this.buyerFighter = fighter;
      if (fighter) this.buyer = this.addFigure(fighter);
    }
    if (!this.buyer) return;
    const away = (fighter.x - BUYER_PIXEL) / 100; // metres from his place at the stall
    // he comes in from the square, a little toward the camera
    const place = {
      x: BUYER_PLACE.x + away,
      z: BUYER_PLACE.z + Math.min(1.1, away * 0.5),
      turn: BUYER_PLACE.turn,
    };
    if (fighter.walking) place.turn = 0.2;
    this.placeFigure(this.buyer, place, this.buyersPose(game), fighter.facing, dt);
  }

  buyersPose(game) {
    if (game.phase === 'reply') return MOODS[game.outcome];
    if (game.phase === 'leave') return game.outcome === 'left' ? POSES.stand : CARRYING;
    if (game.phase === 'arrive') return game.buyer.walking ? POSES.stand : FEELING_THE_SILK;
    return game.deal && game.deal.patience <= 1 ? HANDS_ON_HIPS : FEELING_THE_SILK;
  }

  dismissBuyer() {
    this.theatre.company.remove(this.buyer.root);
    this.buyer.dispose();
    this.buyer = null;
  }

  // a sale: the coins fly to the chest, and the bolt goes under the buyer's arm
  followSales(game, dt) {
    if (game.sales.length > this.salesSeen) {
      const sale = game.sales[this.salesSeen];
      const bolt = this.bolts[this.salesSeen];
      this.salesSeen++;
      if (sale.price > 0) {
        this.coinTime = 0;
        this.sold = bolt;
      }
    }
    if (this.sold && game.phase === 'leave') {
      this.sold.position.set(0.2, 1.12, 0.22);
      this.sold.rotation.set(0.25, Math.PI / 2, 0);
      this.buyer.root.add(this.sold);
      this.sold = null;
    }
    this.coinTime += dt;
    const places = [];
    for (let i = 0; i < COINS; i++) {
      const share = this.coinTime / COIN_TIME - i * 0.05;
      if (share < 0 || share > 1) continue;
      const x = 1.0 - share * 2.15;
      const height = COUNTER_TOP + 0.35 + Math.sin(share * Math.PI) * 0.5 - share * 0.7;
      places.push({ x, y: height, z: -0.5 - share * 0.9, t: this.coinTime * 1.5 });
    }
    this.coins.scatter(places);
  }

  shotFor(game) {
    const shots = { call: 'seller', reply: 'buyer', arrive: game.t > 1 ? 'buyer' : 'both' };
    const { position, target, view } = SHOTS[shots[game.phase]] || SHOTS.both;
    return {
      position: new THREE.Vector3(...position),
      target: new THREE.Vector3(...target),
      view,
    };
  }

  // the screen point just over the buyer's head, in pixels, for his speech bubble
  overBuyersHead() {
    if (!this.buyer) return null;
    const head = this.buyer.root.position.clone();
    head.y = 2.02;
    return pixelOf(this.theatre.camera, head);
  }

  forget() {
    this.seller.dispose();
    if (this.buyer) this.dismissBuyer();
    forgetScene(this.theatre.company);
    this.theatre.close();
  }
}
