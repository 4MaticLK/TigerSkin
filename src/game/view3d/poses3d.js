/* What the poses of fighters (POSES in fighter.js) look like in depth. Those were made for a flat view from the side:
   they say how far each limb swings forward and back. Here is the rest: how the hips and shoulders turn into a cut, how
   wide the feet stand, where the other hand goes, and what the hands and the face do in a scene of talk.

   Every figure faces +x with its right side (the sword arm) toward +z. Angles are in radians, places in metres. */
import { MOODS } from './faceMotion.js';

/* hipTurn, chestTurn  the hips and the chest turned around, measured from straight ahead; positive brings the right
                       shoulder forward
   chestRoll           the chest bent sideways, positive toward the right
   rightOut, leftOut   how far each foot stands out from under its hip
   rightToe, leftToe   each foot turned outward
   crouch              how much lower the hips are than the flat pose has them
   swordYaw, offYaw    the plane the arm swings in turned to the left (positive) or the right
   swordBack           how much farther the sword arm and the blade are turned down and back than in the flat pose
   swordOut, offOut    the arm lifted away from the side
   grip                1 when the left hand holds the hilt too
   kneel               1 when the left knee is on the ground
   headNod             the head bent forward */
const FLAT = {
  hipTurn: 0,
  chestTurn: 0,
  chestRoll: 0,
  rightOut: 0.02,
  leftOut: 0.02,
  rightToe: 0.12,
  leftToe: 0.22,
  crouch: 0,
  swordYaw: 0,
  swordBack: 0,
  swordOut: 0.1,
  offYaw: 0,
  offOut: 0.1,
  grip: 0,
  kneel: 0,
  headNod: 0,
};

// a swordsman's feet: the right one forward, pointing at the enemy; the left one behind, turned out
const STANCE = { rightOut: 0.05, leftOut: 0.1, rightToe: 0.05, leftToe: 0.85, crouch: 0.05 };

const DEPTHS = {
  guardHigh: {
    ...STANCE,
    hipTurn: 0.32,
    chestTurn: 0.38,
    swordOut: 0.12,
    offYaw: 0.5,
    offOut: 0.5,
  },
  guardLow: {
    ...STANCE,
    hipTurn: 0.3,
    chestTurn: 0.45,
    crouch: 0.09,
    swordOut: 0.2,
    offYaw: 0.6,
    offOut: 0.55,
  },
  // the blade goes back over the right shoulder, the body coiled away from the enemy, both hands on the hilt
  windHigh: {
    ...STANCE,
    hipTurn: -0.15,
    chestTurn: -0.5,
    chestRoll: 0.08,
    swordYaw: -0.3,
    grip: 1,
  },
  // and comes down across him, the shoulders turning through
  strikeHigh: {
    ...STANCE,
    hipTurn: 0.45,
    chestTurn: 0.75,
    crouch: 0.06,
    swordYaw: 0.16,
    offYaw: -0.4,
    offOut: 0.75,
  },
  windLow: {
    ...STANCE,
    hipTurn: -0.3,
    chestTurn: -0.75,
    crouch: 0.12,
    swordYaw: 0.25,
    swordBack: 0.5, // the blade stands out behind him, clear of his skirts
    swordOut: 0.35,
    offYaw: 0.5,
    offOut: 0.4,
  },
  strikeLow: {
    ...STANCE,
    hipTurn: 0.45,
    chestTurn: 0.85,
    chestRoll: -0.1,
    crouch: 0.14,
    swordYaw: 0.2,
    swordBack: 0.42, // at the legs, where a high cut goes for the head
    offYaw: -0.5,
    offOut: 0.8,
  },
  // the blade upright in front of the face, the left hand steadying it
  parry: { ...STANCE, hipTurn: 0.1, chestTurn: 0.1, crouch: 0.08, swordYaw: 0.12, grip: 1 },
  hurt: {
    hipTurn: -0.1,
    chestTurn: -0.4,
    chestRoll: 0.12,
    leftToe: 0.6,
    offOut: 0.6,
    swordOut: 0.4,
  },
  stagger: {
    hipTurn: -0.25,
    chestTurn: -0.55,
    chestRoll: -0.15,
    rightOut: 0.08,
    leftOut: 0.12,
    leftToe: 0.8,
    offOut: 0.9,
    swordOut: 0.8,
  },
  dodge: {
    ...STANCE,
    hipTurn: 0.3,
    chestTurn: 0.4,
    chestRoll: 0.12,
    crouch: 0.16,
    offOut: 0.6,
  },
  broken: {
    chestTurn: 0.15,
    rightOut: 0.08,
    leftOut: 0.08,
    crouch: 0.07,
    headNod: 0.3,
    swordOut: 0.25,
  },
  kneel: { rightOut: 0.05, leftOut: 0.02, leftToe: 0, kneel: 1, headNod: 0.35, chestTurn: 0.1 },
  stand: { hipTurn: 0.05 },
  gesture: { hipTurn: 0.05 },
  heart: { hipTurn: 0.05, headNod: 0.2 },
  grief: { headNod: 0.25, crouch: 0.02 },
};

// the depth of a pose by its name, every field filled in
export const POSE_DEPTH = Object.fromEntries(
  Object.entries(DEPTHS).map(([name, depth]) => [name, { ...FLAT, ...depth }]),
);
export const DEPTH_KEYS = Object.keys(FLAT);
export const flatDepth = () => ({ ...FLAT });

/* ---------- hands that go to a place ----------
   Where the middle of a hand is, from the middle of the waist: [forward, up, to the right]; roll, how far the palm is
   turned around the forearm from facing inward; nod, how far it is bent at the wrist. */
const hand = (x, y, z, roll = 0, nod = 0) => ({ at: [x, y, z], roll, nod });

export const HAND_PLACES = {
  // laid flat on the breast, inward across the chest
  heart: { right: hand(0.162, 0.36, -0.05, -0.3, -0.2) },
  // the face buried in both hands
  grief: { right: hand(0.155, 0.6, 0.06, -1.3), left: hand(0.155, 0.605, -0.06, 1.3) },
};

/* How people hold their hands while they stand and listen. Each person keeps one way, chosen by idleHands. */
const CLASPED = { right: hand(0.2, 0.1, 0.015, -1.1), left: hand(0.185, 0.08, -0.02, 1.1) };
const ON_HILT = { left: hand(0.235, 0.17, -0.2, 0.5) };
const ON_SASH = { left: hand(0.155, 0.14, -0.09, 0.9) };
const BEHIND = { right: hand(-0.2, 0.0, 0.03, 1.2), left: hand(-0.19, 0.03, -0.03, -1.2) };
const HIGH_CLASP = { right: hand(0.19, 0.19, 0.02, -1.2), left: hand(0.18, 0.165, -0.015, 1.2) };

// seed is any whole number that stays with the person
export function idleHands(look, seed) {
  if (look.dress) return seed % 3 === 0 ? HIGH_CLASP : CLASPED;
  if (!look.noSword) return seed % 2 ? ON_HILT : {};
  const ways = look.cape || look.pelt ? [ON_SASH, BEHIND, {}] : [CLASPED, {}, ON_SASH, BEHIND];
  return ways[seed % ways.length];
}

/* What the hands say while someone speaks; one follows another every two seconds or so. */
const GESTURES = [
  { right: hand(0.34, 0.2, 0.2, 0.7) }, // an open hand offered
  { right: hand(0.3, 0.17, 0.27, 0.9), left: hand(0.3, 0.17, -0.27, -0.9) }, // both hands opened
  { right: hand(0.3, 0.36, 0.2, 0.3) }, // a hand raised for attention
  { left: hand(0.33, 0.22, -0.17, -0.7) },
  { right: hand(0.19, 0.31, 0.02, -0.5) }, // toward one's own heart
  { right: hand(0.27, 0.18, 0.045, 0.2), left: hand(0.25, 0.12, -0.04, 0.9) }, // counting on the palm
  {},
];
const GESTURE_TIME = 2.1; // seconds

// clock is in seconds; seed keeps two people from moving together
export function talkingHands(clock, seed, resting) {
  const turn = Math.floor(clock / GESTURE_TIME + seed * 0.37);
  const chance = Math.abs(Math.floor(Math.sin(turn * 12.9898 + seed * 4.1) * 43758.5));
  const gesture = GESTURES[chance % GESTURES.length];
  return gesture.right || gesture.left ? gesture : resting;
}

/* ---------- faces ---------- */
const STATE_MOODS = {
  windup: MOODS.fierce,
  strike: MOODS.shout,
  overextended: MOODS.fierce,
  recover: MOODS.fierce,
  block: MOODS.fierce,
  switch: MOODS.fierce,
  idle: MOODS.fierce,
  hurt: MOODS.pain,
  guardHit: MOODS.pain,
  stagger: MOODS.pain,
  parried: MOODS.pain,
  broken: MOODS.pain,
  heart: MOODS.tender,
  grief: MOODS.grief,
  down: MOODS.lost,
};

export function moodFor(fighter) {
  if (fighter.state === 'kneel') return fighter.hp <= 0 ? MOODS.lost : MOODS.tender;
  return STATE_MOODS[fighter.state] || MOODS.calm;
}
