/* Which way the keys send the hero in a duel. They go by the picture, as on the map: W up it, away from the camera, S down
   it, A and D to its left and right, from whichever side the camera looks. Two things make that easy in a fight:
     - a key that points nearly at the foe, or nearly straight round or away from him, means exactly that;
     - a key that is held keeps its meaning while the camera swings after him, so that he goes on round his foe instead
       of turning off. Another key, or a dodge, and the picture counts again.

   A way is given as a turn in radians from the line to the foe: 0 is toward him, PI / 2 to the hero's right and round
   the foe, PI straight away from him. */
import { angleBetween } from '../view3d/measure.js';
import { readSteps } from '../view3d/walking.js';

const QUARTER = Math.PI / 2;
const STRAIGHTENED = 0.52; // radians: a key this near to one of the four ways means it

export class Steering {
  constructor() {
    this.keys = ''; // the arrows and letters held, as 'forward,aside'
    this.kept = null; // the way the held keys keep, once it is one of the four
  }

  // after a dodge everything may lie on the other side
  forget() {
    this.kept = null;
  }

  /* The way the held keys ask for, or null when none is held. toFoe: the heading from the hero to his foe; toCamera: the
     heading from the fighters to the camera (DuelView.bearing). In the painted version he has only his line (isLine). */
  wantedWay(down, toFoe, toCamera, isLine) {
    const { forward, aside } = readSteps(down);
    if (isLine) return wayOnLine(aside, toFoe);
    const keys = `${forward},${aside}`;
    if (keys !== this.keys) this.kept = null;
    this.keys = keys;
    if (!forward && !aside) return null;
    if (this.kept !== null) return this.kept;
    const heading = toCamera + Math.PI + Math.atan2(aside, forward);
    const way = angleBetween(toFoe, heading);
    if (forward && aside) return way; // two keys together give the ways between
    const { turn, isStraight } = straighten(way);
    if (isStraight) this.kept = turn;
    return turn;
  }
}

function wayOnLine(aside, toFoe) {
  if (!aside) return null;
  const isToFoe = aside > 0 === Math.cos(toFoe) > 0;
  return isToFoe ? 0 : Math.PI;
}

/* To the nearest of the four ways if it is close to it. A way between them is drawn a little toward the nearest, the
   more the closer it is, so that nothing jumps when the camera moves. */
function straighten(way) {
  const nearest = Math.round(way / QUARTER) * QUARTER;
  const off = way - nearest;
  const isStraight = Math.abs(off) < STRAIGHTENED;
  if (isStraight) return { turn: nearest, isStraight };
  const halfway = QUARTER / 2;
  const share = (Math.abs(off) - STRAIGHTENED) / (halfway - STRAIGHTENED);
  return { turn: nearest + Math.sign(off) * share * halfway, isStraight };
}
