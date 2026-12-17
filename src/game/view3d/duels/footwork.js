/* How the fighters' bodies move over the ground in a 3D duel. The engine moves each fighter over the ground, turns him
   to his foe and picks his pose; the figure steps the way he goes (FighterFigure). This adds what a flat picture could
   not show: a dodge toward the foe or round him is a roll, curled up and turned the way he rolls; a dodge back is a low
   hop; a heavy blow throws the body back, and a foe who is finished falls.

   It works from outside the figure: each fighter is shown through a stand-in, an object whose prototype is the real
   fighter, so it reads everything live but carries its own place, heading and trail. After the figure has taken its
   pose, the body is tipped and lifted by turning the figure's root. */
import { clamp, lerp } from '../../engine/core.js';
import { speedBack } from '../../engine/duelGround.js';
import { POSES, POSE_KEYS } from '../../engine/fighter.js';
import { STAGE_PIXELS_PER_METRE, easeRate } from '../measure.js';

const ROLL_SECONDS = 0.3; // the dodge in duel.js
const ROLL_MIDDLE = 0.45; // metres above the ground that a body rolls around
const KNEEL_ASIDE = 0.35; // metres toward the camera that a beaten foe sinks, clear of the hero's legs
const LAST_CUT = { raise: 0.35, strike: 0.75 }; // seconds after the choice: the blade is up, the cut is done
// the states in which the ground he covers is covered in steps, and not in a lunge or a roll
const STEPPING = ['idle', 'block', 'switch', 'guardHit', 'hurt', 'parried'];

// curled up small, for the roll: knees to the chest, head down, the blade held out of the way (angles as in POSES)
const CURLED = {
  lean: 1.1,
  fT: 2.2,
  fS: 0.1,
  bT: 1.9,
  bS: -0.3,
  sU: 0.5,
  sF: 1.9,
  sw: 1.4,
  oU: 0.7,
  oF: 2.0,
};

export class Footwork {
  constructor(fighter) {
    this.fighter = fighter;
    this.standIn = Object.create(fighter);
    this.standIn.trail = []; // FighterFigure keeps a painted trail here; the 3D swoosh does not need it
    this.roll = null; // { share, isHop } during a dodge: how much of it is done, and whether it goes back
    this.tip = 0; // radians the body leans back (+) or over (-), from blows and falls
    this.fall = 0; // 0 standing to 1 lying, after the finishing blow
    this.aside = 0; // metres he has sunk toward the camera
    this.hasKnelt = false; // the foe only: he was beaten, and stands again only if he is spared
    this.sinceFall = 0; // the foe only: seconds since the player chose to finish him
    this.lastStep = 0;
    this.curl = 0; // 0 to 1: how far curled up in a roll
    this.sinceFinish = null; // the hero only: seconds since the player chose to finish the foe
  }

  /* before the figure is posed. endInfo is from duel.js; toCamera is the heading from the line between the two toward
     the camera */
  beforePose(dt, endInfo, toCamera) {
    const { fighter, standIn } = this;
    const isFinishing = endInfo && endInfo.choice === 'finish' && fighter.state !== 'kneel';
    this.sinceFinish = isFinishing ? (this.sinceFinish || 0) + dt : null;
    this.followRoll();
    this.changePose(dt, endInfo);
    if (fighter.state === 'kneel') this.hasKnelt = true;
    this.aside = lerp(this.aside, this.hasKnelt ? KNEEL_ASIDE : 0, easeRate(10, dt));
    standIn.x = fighter.x + Math.cos(toCamera) * this.aside * STAGE_PIXELS_PER_METRE;
    standIn.depth = fighter.z / STAGE_PIXELS_PER_METRE + Math.sin(toCamera) * this.aside;
    standIn.heading = this.isRolling() ? fighter.dodge.heading : fighter.heading;
    standIn.walking = STEPPING.includes(fighter.state);
  }

  isRolling() {
    return !!this.roll && !this.roll.isHop;
  }

  /* The stand-in's own pose, where it differs from the one the engine eases: curled up in a roll, and the hero's last
     cut when the player has chosen to finish the foe. When he has spared him, both lower their swords. */
  changePose(dt, endInfo) {
    const { fighter, standIn } = this;
    const isCurling = this.isRolling() && this.roll.share < 0.8;
    this.curl += ((isCurling ? 1 : 0) - this.curl) * easeRate(isCurling ? 34 : 16, dt);
    if (this.sinceFinish !== null) {
      this.poseLastCut(dt);
    } else if (endInfo && endInfo.choice === 'spare') {
      standIn.pose = mixPoses(standIn.pose, POSES.stand, easeRate(5, dt));
    } else {
      standIn.pose = mixPoses(fighter.pose, CURLED, this.curl);
    }
  }

  poseLastCut(dt) {
    const { standIn, sinceFinish } = this;
    let wanted = POSES.guardLow;
    let rate = 5;
    if (sinceFinish < LAST_CUT.raise) {
      wanted = POSES.windHigh;
      rate = 12;
    } else if (sinceFinish < LAST_CUT.strike) {
      wanted = POSES.strikeHigh;
      rate = 34;
    }
    standIn.pose = mixPoses(standIn.pose, wanted, easeRate(rate, dt));
  }

  followRoll() {
    const { fighter } = this;
    if (fighter.state !== 'dodge') {
      this.roll = null;
      return;
    }
    this.roll = {
      share: clamp(fighter.t / ROLL_SECONDS, 0, 1),
      isHop: fighter.dodge.way === 'back',
    };
  }

  /* after the figure is posed: tip, roll and lift its root. figure is the FighterFigure; endInfo from duel.js. Returns
     true on the frame a foot comes down, for a puff of dust. */
  afterPose(figure, endInfo, dt) {
    const { fighter, roll } = this;
    const wantedTip = this.wantedTip();
    this.tip += (wantedTip - this.tip) * easeRate(9, dt);
    const isFinished = endInfo && endInfo.choice === 'finish' && fighter.state === 'kneel';
    if (isFinished) this.sinceFall += dt;
    const isFalling = isFinished && this.sinceFall > LAST_CUT.raise + 0.05; // as the last cut lands
    this.fall += ((isFalling ? 1 : 0) - this.fall) * easeRate(3.2, dt);
    let turn = this.tip + this.fall * 1.35;
    let lift = 0;
    if (this.isRolling()) turn -= roll.share * Math.PI * 2;
    else if (roll) lift = Math.sin(roll.share * Math.PI) * 0.22;
    turnAboutMiddle(figure, turn, lift, roll ? ROLL_MIDDLE : 0.05);
    return this.isFootDown(figure);
  }

  isFootDown(figure) {
    const step = Math.floor(figure.stridesDone() * 2); // a foot comes down twice in a stride
    const isNew = step !== this.lastStep;
    this.lastStep = step;
    return isNew && this.standIn.walking;
  }

  // leaning back as he is driven back: harder from a heavy blow
  wantedTip() {
    const { fighter } = this;
    const pushed = clamp(speedBack(fighter) / 320, 0, 1);
    if (fighter.state === 'stagger') return 0.22 + pushed * 0.2;
    if (fighter.state === 'hurt' || fighter.state === 'parried') return 0.08 + pushed * 0.15;
    return 0;
  }
}

function mixPoses(from, to, share) {
  const mixed = {};
  for (const key of POSE_KEYS) mixed[key] = lerp(from[key], to[key], share);
  return mixed;
}

/* Turn a figure's root about its own side-to-side axis (back for +turn), around a point `middle` metres up, so a
   roll turns about the belly and a fall about the knees. lift raises it. */
function turnAboutMiddle({ root, heading }, turn, lift, middle) {
  root.rotation.z = turn;
  const back = Math.sin(turn) * middle * root.scale.x; // how far the turning point would move back, undone here
  const up = (1 - Math.cos(turn)) * middle;
  root.position.x += back * Math.cos(heading);
  root.position.z += back * Math.sin(heading);
  root.position.y += (up + lift) * root.scale.y;
}
