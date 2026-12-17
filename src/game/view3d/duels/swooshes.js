/* The swoosh behind a blade in a strike: a ribbon through the last places of the blade, from near the hand out to the
   tip, fading toward its oldest end. A great cat has no blade: its blow leaves three claw marks along the line it
   strikes (high or low). */
import * as THREE from 'three';
import { Streaks } from './streaks.js';

const KEPT = 8; // places of the blade kept, one a frame, as in the painted trail
const FROM_HAND = 0.45; // the ribbon starts this share of the way from the hand to the tip
const COLORS = { hero: '#fff4d6', foe: '#ffd6be', heavy: '#ff9a7a' };
const CLAW = {
  reach: 0.95,
  width: 0.07,
  spacing: 0.17,
  seconds: 0.4,
  drawn: 0.1,
  heights: { high: 1.35, low: 0.5 },
  before: 0.55, // metres in front of the cat's middle
};

/* where a cat's claws strike or threaten to, in metres: high at a man's face, low at his knees. middle is the point
   on the ground under the cat */
export function clawsAt(fighter, middle) {
  const line = fighter.atk ? fighter.atk.line : 'high';
  const before = CLAW.before * fighter.scale;
  return new THREE.Vector3(
    middle.x + Math.cos(fighter.heading) * before,
    CLAW.heights[line] * fighter.scale,
    middle.z + Math.sin(fighter.heading) * before,
  );
}

export class Swooshes {
  constructor() {
    this.streaks = new Streaks(80, { isGlowing: false });
    this.mesh = this.streaks.mesh;
    this.paths = new Map(); // figure -> [{ tip, hand }]
    this.claw = null; // { center, heading, age }
    this.wasStriking = false;
  }

  // shown: [{ fighter, figure }]; foe: the foe fighter (for a heavy blow's colour)
  update(shown, foe, cameraPosition, dt = 1 / 60) {
    this.streaks.begin();
    shown.forEach(({ fighter, figure }, i) => {
      if (figure.isBeast) {
        this.followClaws(fighter, figure, dt, cameraPosition);
        return;
      }
      const path = this.followBlade(fighter, figure);
      const isHeavy = fighter === foe && fighter.atk && fighter.atk.heavy;
      const color = i === 0 ? COLORS.hero : isHeavy ? COLORS.heavy : COLORS.foe;
      this.drawRibbon(path, color);
    });
    this.streaks.end();
  }

  followBlade(fighter, figure) {
    let path = this.paths.get(figure);
    if (!path) {
      path = [];
      this.paths.set(figure, path);
    }
    if (fighter.state === 'strike') {
      path.push({ tip: figure.tip.clone(), hand: figure.hand.clone() });
      if (path.length > KEPT) path.shift();
    } else {
      path.splice(0, 2);
    }
    return path;
  }

  drawRibbon(path, color) {
    for (let i = 1; i < path.length; i++) {
      const older = path[i - 1];
      const newer = path[i];
      const corners = [
        older.tip,
        newer.tip,
        newer.hand.clone().lerp(newer.tip, FROM_HAND),
        older.hand.clone().lerp(older.tip, FROM_HAND),
      ];
      const strengthOlder = 0.12 + (0.4 * (i - 1)) / path.length;
      const strengthNewer = 0.12 + (0.4 * i) / path.length;
      this.streaks.quad(corners, color, strengthOlder, color, strengthNewer);
    }
  }

  /* ---------- the claws of a great cat ---------- */

  followClaws(fighter, figure, dt, cameraPosition) {
    const isStriking = fighter.state === 'strike';
    if (isStriking && !this.wasStriking) {
      const center = clawsAt(fighter, figure.root.position);
      this.claw = { center, heading: fighter.heading, age: 0 };
    }
    this.wasStriking = isStriking;
    if (!this.claw) return;
    this.claw.age += dt;
    if (this.claw.age > CLAW.seconds) {
      this.claw = null;
      return;
    }
    this.drawClaws(this.claw, cameraPosition);
  }

  // three curved marks, one above the other, raked down and forward across the line of the blow
  drawClaws(claw, cameraPosition) {
    const drawn = Math.min(1, claw.age / CLAW.drawn);
    const fade = 1 - Math.max(0, (claw.age - CLAW.drawn) / (CLAW.seconds - CLAW.drawn));
    const pieces = 6;
    const aheadX = Math.cos(claw.heading);
    const aheadZ = Math.sin(claw.heading);
    for (let mark = -1; mark <= 1; mark++) {
      let last = null;
      for (let i = 0; i <= pieces * drawn; i++) {
        const angle = 0.9 - (1.8 * i) / pieces; // from above-behind to below-in-front, radians
        const ahead = Math.cos(angle) * CLAW.reach * 0.6;
        const aside = mark * 0.06;
        const point = new THREE.Vector3(
          claw.center.x + aheadX * ahead - aheadZ * aside,
          claw.center.y + Math.sin(angle) * CLAW.reach * 0.5 + mark * CLAW.spacing,
          claw.center.z + aheadZ * ahead + aheadX * aside,
        );
        if (last) {
          this.streaks.line(
            last,
            point,
            CLAW.width,
            '#fff0e0',
            fade * 0.9,
            fade * 0.9,
            cameraPosition,
          );
        }
        last = point;
      }
    }
  }

  dispose() {
    this.streaks.dispose();
  }
}
