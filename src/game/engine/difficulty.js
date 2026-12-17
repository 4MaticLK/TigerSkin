/* What each difficulty changes, in one table. Normal is the game exactly as it was designed: every factor is 1 and
   every offset is 0. The game reads this each time it needs a number (never once at the start of a duel), so changing
   the difficulty in the settings takes effect at once, and it never touches the save.

   Other code reads it like this:
     Difficulty.effects().foeDamage      the row of the player's current difficulty, for example 0.6 on Story */

import { Settings } from './settings.js';

/* A "factor" multiplies a number the game already has; an "offset" is added to it. */
const EFFECTS = {
  story: {
    foeDamage: 0.6, // factor on the harm of the foe's light and heavy blows, and on what a block lets through
    foeWindup: 1.3, // factor on the wait before a blow: more is slower, so he also strikes less often
    glintLead: 0.12, // offset in seconds: the gold or red flash comes this much earlier before the blow lands
    foeAggression: 0.75, // factor on his chance to attack when you are in reach (the chance never goes over 1)
    foeRead: 0.5, // factor on how often a wary foe turns your cut aside (foes who never do, never will)
    foeOpenTime: 1.25, // factor on how long he stays open after a parry or a broken guard
    foeComboPace: 1.2, // factor on the wind-up of follow-up blows in a combination: more is slower
    foeCompRegen: 0.7, // factor on the composure he wins back each second
    compBreak: 1.4, // factor on how much of his composure each of your cuts, parries and blocks takes away
    guardSightRange: 0.8, // factor on how far a night guard sees
    guardAlertRate: 0.7, // factor on how fast a guard's alarm grows while he sees you
    targetSpeed: 0.8, // factor on the speed of the beasts in the archery
  },
  normal: {
    foeDamage: 1,
    foeWindup: 1,
    glintLead: 0,
    foeAggression: 1,
    foeRead: 1,
    foeOpenTime: 1,
    foeComboPace: 1,
    foeCompRegen: 1,
    compBreak: 1,
    guardSightRange: 1,
    guardAlertRate: 1,
    targetSpeed: 1,
  },
  hard: {
    foeDamage: 1.2,
    foeWindup: 0.95,
    glintLead: -0.03,
    foeAggression: 1.15,
    foeRead: 1.25,
    foeOpenTime: 0.9,
    foeComboPace: 0.92,
    foeCompRegen: 1.15,
    compBreak: 0.9,
    guardSightRange: 1.25,
    guardAlertRate: 1.4,
    targetSpeed: 1.2,
  },
};

export const Difficulty = {
  // the row of the difficulty the player has chosen now
  effects() {
    return EFFECTS[Settings.get('difficulty')];
  },
};
