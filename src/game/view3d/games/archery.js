/* The archery of the hunt (makeArchery in engine/mini.js) in 3D. The rules aim, fly arrows and test hits in screen
   pixels; this keeps every one of those pixels. Each beast is placed in the landscape where it is seen at its screen
   point: the lower it runs on the screen, the nearer it is (12 to 30 metres), the camera standing on a rise above the
   ground. Arrows fly in 3D along the straight line that is seen on the screen; the bow and the hunter's hands are in
   the foreground, turned to the aim. */
import * as THREE from 'three';
import { clamp, lerp } from '../../engine/core.js';
import { LOOK } from '../../engine/fighter.js';
import { Deer } from '../animals.js';
import { Theatre } from '../theatre.js';
import { HuntersBow } from './bow.js';
import { DrawClock, pointAtPixel } from './common.js';
import { Eagle, Goat, Hare } from './wildBeasts.js';

/* The camera stands CAMERA_HEIGHT metres up, looks along -z and a little up, VIEW degrees from top to bottom. A beast
   that runs at the top of the ground (base 470 pixels) is then about 30 metres away, one at the bottom (585) about 13. */
const CAMERA_HEIGHT = 3.2;
const CAMERA_Z = 8;
const VIEW = 36;
const HORIZON_Y = 382; // the screen row of the horizon, in pixels
const NEAREST = 11;
const FARTHEST = 34;
const EAGLE_DEPTH = 22;

/* Painted, a beast looks the same size near or far; in 3D, nearer ones look bigger. They are scaled toward the painted
   size by this share (0 none, 1 all the way), so that the hit, which is a circle of the same size near or far, still
   fits each one well. */
const SIZE_SHARE = 0.5;
const PAINTED_LENGTH = { deer: 60, goat: 55, hare: 36, eagle: 104 }; // pixels long (wingspan for the eagle)
const TRUE_LENGTH = { deer: 1.15, goat: 1.05, hare: 0.5, eagle: 2.05 }; // metres
const BODY_HEIGHT = { deer: 0.8, goat: 0.72, hare: 0.22, eagle: 0 }; // metres from the ground to the middle of the body

/* Where a place has reeds or a crag that would hide the farther beasts, they are drawn no farther than this (metres),
   made smaller by as much, so they look the same on the screen but pass in front. */
const CLEAR_DEPTH = { cavePlain: 13.5 };
const GRASS_SHARE = 0.6; // how high the grass stands, against the set's own
const ARROW_SPEED = 1500; // pixels per second, as in the rules
const BOW_PIXEL = { x: 150, y: 640 }; // where the hunter's arrows leave the bow, as in the rules
const RIVAL_PIXEL = { x: 1160, y: 650 };
const BOW_DEPTH = 3.4; // metres in front of the eye that the bow is held: far enough that it stays a small corner

let shown = null; // the view on screen; the one before it is forgotten when a new hunt begins

/* Give back the graphics memory of a model whose shapes are its own, as the bow's and the arrows' are. Their materials
   are shared with other figures, so they are kept. */
function disposeShapes(model) {
  model.traverse(part => {
    if (part.geometry) part.geometry.dispose();
  });
}

export class ArcheryView {
  // opts: those of makeArchery
  constructor(opts) {
    if (shown) shown.forget();
    shown = this;
    this.theatre = new Theatre(opts.bg);
    this.clearDepth = CLEAR_DEPTH[opts.bg] || FARTHEST;
    this.clock = new DrawClock();
    this.beasts = new Map(); // beast of the rules -> { model, kind, depth, scale }
    this.arrows = new Map(); // arrow of the rules -> { model, trail, from, aimDistance, nearDepth, farDepth }
    this.bow = new HuntersBow(LOOK.avtandil);
    this.theatre.furnish(this.bow.root);
    this.shot = this.makeShot();
  }

  makeShot() {
    const lookUp = ((HORIZON_Y - 360) / 360) * Math.tan(THREE.MathUtils.degToRad(VIEW / 2));
    return {
      position: new THREE.Vector3(0, CAMERA_HEIGHT, CAMERA_Z),
      target: new THREE.Vector3(0, CAMERA_HEIGHT + lookUp * 100, CAMERA_Z - 100),
      view: VIEW,
    };
  }

  get camera() {
    return this.theatre.camera;
  }

  // game: the game of makeArchery
  draw(game) {
    const dt = this.clock.tick();
    const theatre = this.theatre;
    theatre.stageCamera.take(this.shot, dt, { isCut: true });
    const time = theatre.set.time.value;
    this.showBeasts(game.beasts, time, dt);
    this.showArrows(game);
    this.bow.aimAt(this.camera, BOW_PIXEL, game.ret, this.depthAtPixel(game.ret.y, 0.6), BOW_DEPTH);
    const isDrawn = game.phase === 'play' && game.cool <= 0.15 && game.left > 0;
    this.bow.draw(isDrawn, dt);
    theatre.update(dt);
    this.renderWithShortGrass();
  }

  // the long grass of some fields would hide a hare, so it stands lower while the hunt lasts (the set is shared)
  renderWithShortGrass() {
    const { meadow } = this.theatre.set;
    if (meadow) meadow.group.scale.y = GRASS_SHARE;
    this.theatre.render();
    if (meadow) meadow.group.scale.y = 1;
  }

  /* How far away the ground is that is seen at a screen row, for something whose middle is `height` metres above it:
     where the line of sight through that row meets that height. Above the horizon, as far as the farthest beast. */
  depthAtPixel(screenY, height) {
    const below = Math.atan(((screenY - 360) / 360) * Math.tan(THREE.MathUtils.degToRad(VIEW / 2)));
    const lookUp = Math.atan(
      ((HORIZON_Y - 360) / 360) * Math.tan(THREE.MathUtils.degToRad(VIEW / 2)),
    );
    const angle = below - lookUp; // radians below the horizontal
    if (angle <= 0.001) return FARTHEST;
    const along = (CAMERA_HEIGHT - height) / Math.tan(angle);
    return clamp(along * Math.cos(lookUp), NEAREST, FARTHEST);
  }

  /* ---------- the beasts ---------- */
  showBeasts(beasts, time, dt) {
    for (const [beast, shown] of this.beasts) {
      if (beasts.includes(beast)) continue;
      this.theatre.company.remove(shown.model.root);
      shown.model.dispose();
      this.beasts.delete(beast);
    }
    for (const beast of beasts) {
      if (!this.beasts.has(beast)) this.beasts.set(beast, this.makeBeast(beast));
      this.placeBeast(beast, this.beasts.get(beast), time, dt);
    }
  }

  makeBeast(beast) {
    const models = {
      deer: () => new Deer({ antlers: beast.antlers }),
      goat: () => new Goat(),
      hare: () => new Hare(),
      eagle: () => new Eagle(),
    };
    const model = (models[beast.kind] || models.deer)();
    this.theatre.company.add(model.root);
    // its depth comes from the line it runs along (its base), so it keeps one depth however it leaps
    if (beast.kind === 'eagle') {
      return {
        model,
        kind: beast.kind,
        depth: EAGLE_DEPTH,
        scale: this.sizeAt('eagle', EAGLE_DEPTH),
      };
    }
    const firstDepth = this.depthAtPixel(beast.base, BODY_HEIGHT[beast.kind]);
    const scale = this.sizeAt(beast.kind, firstDepth);
    // a bigger beast carries its body higher, so the depth is found again for its new height
    const depth = this.depthAtPixel(beast.base, BODY_HEIGHT[beast.kind] * scale);
    return { model, kind: beast.kind, ...this.broughtForward(model, depth, scale) };
  }

  // see CLEAR_DEPTH; a beast brought forward hangs above the ground there, so its shadow would fall in the wrong place
  broughtForward(model, depth, scale) {
    if (depth <= this.clearDepth) return { depth, scale };
    model.root.traverse(part => {
      part.castShadow = false;
    });
    return { depth: this.clearDepth, scale: (scale * this.clearDepth) / depth };
  }

  // how much to scale a beast at this depth, so that it is near the size it is painted
  sizeAt(kind, depth) {
    const pixelsPerMetre = 360 / (depth * Math.tan(THREE.MathUtils.degToRad(VIEW / 2)));
    const natural = TRUE_LENGTH[kind] * pixelsPerMetre;
    return Math.pow(PAINTED_LENGTH[kind] / natural, SIZE_SHARE);
  }

  placeBeast(beast, shown, time, dt) {
    const { model, depth, scale } = shown;
    const middle = pointAtPixel(this.camera, beast.x, beast.y, depth);
    const root = model.root;
    root.scale.setScalar(scale);
    root.rotation.set(0, beast.dir > 0 ? 0 : Math.PI, 0);
    const pixelsPerMetre = 360 / (depth * Math.tan(THREE.MathUtils.degToRad(VIEW / 2)));
    const speed = beast.dead ? 0 : beast.v / pixelsPerMetre / scale;
    if (beast.kind === 'eagle') {
      root.position.copy(middle);
      model.pose(speed, beast.t, dt, { flap: beast.dead ? 0 : 1, folded: beast.dead ? 1 : 0 });
      if (beast.dead) root.rotation.z = -Math.min(1.4, beast.fall * 3) * beast.dir;
      return;
    }
    root.position.copy(middle);
    root.position.y -= BODY_HEIGHT[beast.kind] * scale;
    model.pose(speed, time, dt);
    if (beast.dead) this.fell(beast, root, scale);
  }

  // a beast that is hit falls on its side and, at the last, sinks into the grass as the rules take it away
  fell(beast, root, scale) {
    const over = Math.min(1.4, beast.fall * 3);
    root.rotation.x = -over;
    root.position.y = Math.max(0, root.position.y) - Math.max(0, beast.fall - 1) * 1.4 * scale;
  }

  /* ---------- the arrows ----------
     An arrow's screen point moves along a straight line. Seen from the eye, a straight line in the scene moves with
     its nearness (one over its depth) changing evenly with the screen distance, so the arrow is placed so: from the bow
     to the depth of what was aimed at, and on beyond it. */
  showArrows(game) {
    for (const [arrow, shown] of this.arrows) {
      if (game.arrows.includes(arrow)) continue;
      this.theatre.company.remove(shown.model);
      disposeShapes(shown.model);
      this.arrows.delete(arrow);
    }
    for (const arrow of game.arrows) {
      if (!this.arrows.has(arrow)) this.arrows.set(arrow, this.makeArrow(arrow, game));
      this.placeArrow(arrow, this.arrows.get(arrow));
    }
  }

  makeArrow(arrow, game) {
    const isYours = arrow.who === 'you';
    const from = isYours ? BOW_PIXEL : RIVAL_PIXEL;
    let aim = isYours ? game.ret : this.rivalsMark(arrow, from, game.beasts);
    if (!aim) aim = { x: from.x + Math.cos(arrow.a) * 700, y: from.y + Math.sin(arrow.a) * 700 };
    const model = this.bow.makeFlyingArrow(isYours);
    this.theatre.company.add(model);
    return {
      model,
      from,
      aimDistance: Math.max(80, Math.hypot(aim.x - from.x, aim.y - from.y)),
      nearDepth: BOW_DEPTH,
      farDepth: aim.depth || this.depthAtPixel(aim.y, 0.6),
    };
  }

  // the beast the companion shot at: the one nearest the line of his arrow
  rivalsMark(arrow, from, beasts) {
    let best = null;
    let bestMiss = Infinity;
    for (const beast of beasts) {
      if (beast.dead) continue;
      const dx = beast.x - from.x;
      const dy = beast.y - from.y;
      const along = dx * Math.cos(arrow.a) + dy * Math.sin(arrow.a);
      const miss = Math.abs(-dx * Math.sin(arrow.a) + dy * Math.cos(arrow.a));
      if (along > 0 && miss < bestMiss) {
        bestMiss = miss;
        const shown = this.beasts.get(beast);
        best = { x: beast.x, y: beast.y, depth: shown ? shown.depth : null };
      }
    }
    return best;
  }

  placeArrow(arrow, shown) {
    const travelled = screenDistance => this.arrowPoint(arrow, shown, screenDistance);
    const distance = Math.hypot(arrow.x - shown.from.x, arrow.y - shown.from.y);
    const here = travelled(distance);
    const ahead = travelled(distance + 30);
    shown.model.position.copy(here);
    shown.model.lookAt(ahead);
    const behind = travelled(Math.max(0, distance - ARROW_SPEED * 0.07));
    shown.model.userData.trailFrom(behind);
  }

  // the point of the scene where an arrow is when it has gone `screenDistance` pixels along its line
  arrowPoint(arrow, shown, screenDistance) {
    const share = screenDistance / shown.aimDistance;
    const nearness = lerp(1 / shown.nearDepth, 1 / shown.farDepth, share);
    const depth = 1 / Math.max(1 / 200, nearness);
    const x = shown.from.x + Math.cos(arrow.a) * screenDistance;
    const y = shown.from.y + Math.sin(arrow.a) * screenDistance;
    return pointAtPixel(this.camera, x, y, depth);
  }

  forget() {
    for (const { model } of this.beasts.values()) {
      this.theatre.company.remove(model.root);
      model.dispose();
    }
    this.beasts.clear();
    for (const { model } of this.arrows.values()) {
      this.theatre.company.remove(model);
      disposeShapes(model);
    }
    this.arrows.clear();
    disposeShapes(this.bow.root);
    this.theatre.close();
  }
}
