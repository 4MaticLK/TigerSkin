/* How the fighters' bodies move over the ground in a 3D duel. The engine slides each fighter along his line and
   picks his pose; this makes the steps match the ground covered, forward or back, with the body kept facing the
   foe, and adds what a flat picture could not show: a roll toward the foe swings out round him, a dodge back is a
   low hop, a heavy blow throws the body back, and a foe who is finished falls.

   It works from outside the figure (FighterFigure): each fighter is shown through a stand-in, an object whose
   prototype is the real fighter, so it reads everything live but carries its own walk phase, depth and trail. After
   the figure has taken its pose, the body is tipped and lifted by turning the figure's root. */
import { clamp, lerp } from '../../engine/core.js';
import { POSES, POSE_KEYS } from '../../engine/fighter.js';
import { easeRate } from '../measure.js';

const STEP_LENGTH = 0.5; // metres covered by one half-swing of the legs (a walk phase of PI) in FighterFigure
const ROLL_SECONDS = 0.3; // the dodge in duel.js
const ROLL_OUT = 0.75; // metres toward the camera that a roll past the foe swings out
const ROLL_MIDDLE = 0.45; // metres above the ground that a body rolls around
// metres toward the camera that a beaten foe sinks, clear of the hero's legs, and walks off if he is spared
const KNEEL_ASIDE = 0.35;
const LEAVE_ASIDE = 0.7;
const PIXELS_PER_METRE = 100;
const LAST_CUT = { raise: 0.35, strike: 0.75 }; // seconds after the choice: the blade is up, the cut is done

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
    this.standIn.walk = 0;
    this.standIn.depth = 0;
    this.standIn.trail = []; // FighterFigure keeps a painted trail here; the 3D swoosh does not need it
    this.lastX = fighter.x;
    this.roll = null; // { forward, turns } during a dodge
    this.tip = 0; // radians the body leans back (+) or over (-), from blows and falls
    this.fall = 0; // 0 standing to 1 lying, after the finishing blow
    this.hasKnelt = false; // the foe only: he was beaten, and stands again only if he is spared
    this.sinceFall = 0; // the foe only: seconds since the player chose to finish him
    this.lastStep = 0;
    this.curl = 0; // 0 to 1: how far curled up in a roll
    this.sinceFinish = null; // the hero only: seconds since the player chose to finish the foe
  }

  /* before the figure is posed: the walk phase from the ground covered, the swing out of a roll. Returns true on the
     frame a foot comes down, for a puff of dust. */
  beforePose(dt, endInfo) {
    const { fighter, standIn } = this;
    const isFinishing = endInfo && endInfo.choice === 'finish' && fighter.state !== 'kneel';
    this.sinceFinish = isFinishing ? (this.sinceFinish || 0) + dt : null;
    const moved = (fighter.x - this.lastX) / PIXELS_PER_METRE;
    this.lastX = fighter.x;
    this.followRoll();
    this.changePose(dt, endInfo);
    let restDepth = 0;
    if (fighter.state === 'kneel') {
      this.hasKnelt = true;
      restDepth = KNEEL_ASIDE;
    } else if (this.hasKnelt) {
      restDepth = LEAVE_ASIDE;
    }
    standIn.depth = this.roll ? this.roll.depth : lerp(standIn.depth, restDepth, easeRate(10, dt));
    const isStepping =
      !this.roll &&
      ['idle', 'block', 'switch', 'guardHit', 'hurt', 'parried'].includes(fighter.state);
    if (isStepping && Math.abs(moved) > 0.0005) {
      standIn.walk += ((moved * fighter.facing) / STEP_LENGTH) * Math.PI;
    } else {
      const settled = Math.round(standIn.walk / Math.PI) * Math.PI;
      standIn.walk = lerp(standIn.walk, settled, easeRate(10, dt));
    }
    const step = Math.floor(standIn.walk / Math.PI);
    const isFootDown = step !== this.lastStep;
    this.lastStep = step;
    return isFootDown && isStepping;
  }

  /* The stand-in's own pose, where it differs from the one the engine eases: curled up in a roll, and the hero's last
     cut when the player has chosen to finish the foe. When he has spared him, both lower their swords. */
  changePose(dt, endInfo) {
    const { fighter, standIn } = this;
    const isRolling = this.roll && this.roll.forward && this.roll.share < 0.8;
    this.curl += ((isRolling ? 1 : 0) - this.curl) * easeRate(isRolling ? 34 : 16, dt);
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

  // a dodge toward the foe is a roll that swings out round him; a dodge away is a low hop
  followRoll() {
    const { fighter } = this;
    if (fighter.state !== 'dodge') {
      this.roll = null;
      return;
    }
    const share = clamp(fighter.t / ROLL_SECONDS, 0, 1);
    if (!this.roll) this.roll = { forward: Math.sign(fighter.vx) === fighter.facing };
    const roll = this.roll;
    roll.share = share;
    roll.depth = roll.forward
      ? Math.sin(share * Math.PI) * ROLL_OUT
      : Math.sin(share * Math.PI) * 0.2;
  }

  /* after the figure is posed: tip, roll and lift its root. figure is the FighterFigure; endInfo from duel.js */
  afterPose(figure, endInfo, dt) {
    const { fighter } = this;
    const root = figure.root;
    const wantedTip = this.wantedTip();
    this.tip += (wantedTip - this.tip) * easeRate(9, dt);
    const isFinished = endInfo && endInfo.choice === 'finish' && fighter.state === 'kneel';
    if (isFinished) this.sinceFall += dt;
    const isFalling = isFinished && this.sinceFall > LAST_CUT.raise + 0.05; // as the last cut lands
    this.fall += ((isFalling ? 1 : 0) - this.fall) * easeRate(3.2, dt);
    let turn = this.tip + this.fall * 1.35;
    let lift = 0;
    if (this.roll && this.roll.forward) turn -= this.roll.share * Math.PI * 2;
    if (this.roll && !this.roll.forward) lift = Math.sin(this.roll.share * Math.PI) * 0.22;
    turnAboutMiddle(root, turn, fighter.facing, lift, this.roll ? ROLL_MIDDLE : 0.05);
  }

  // leaning back as he is driven back: harder from a heavy blow
  wantedTip() {
    const { fighter } = this;
    const pushed = clamp((-fighter.vx * fighter.facing) / 320, 0, 1);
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
function turnAboutMiddle(root, turn, facing, lift, middle) {
  root.rotation.z = turn;
  const back = Math.sin(turn) * middle; // how far the turning point would move back, undone here
  const up = (1 - Math.cos(turn)) * middle;
  root.position.x += back * facing * root.scale.x;
  root.position.y += (up + lift) * root.scale.y;
}
