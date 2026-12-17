/* What the automatic tests (tools/ci/playthrough.mjs, `npm test`) expect of the fights and the night sneaking.
   The numbers were set in December 2026 a little below what the game gave then, so that a change which makes a duel
   much harder, lets a player win without fencing, or walls off a night route fails the test. When a fight is made
   harder or easier on purpose, run `npm test`, read the new numbers it prints, and change these to match. */

// tools/duelsim.js: how often each bot (see SKILLS there) must win every duel of every chapter, out of DUEL_TRIALS
export const DUEL_TRIALS = 40;
export const DUEL_LIMITS = {
  casual: { atLeast: 0.5 }, // a careless player wins most fights (0.72 or more in December 2026)
  average: { atLeast: 0.9 }, // an ordinary player wins nearly all of them (0.97 or more)
  good: { atLeast: 0.95 }, // a good player wins them all (1.0)
  runner: { atMost: 0.5 }, // running round the foe and cutting, never parrying, must not be a way to win (0.3 or less)
};
// duels a limit does not apply to, with the reason: 'chapter.duel' (the duel's index in that chapter's DUELS)
export const DUEL_EXCEPTIONS = {
  '1.0': {
    runner: 'Shermadin is a friendly sparring bout that teaches the keys; anyone may win it',
  },
};

/* tools/stealthsim.js: a bot creeps along each route at night, STEALTH_TRIALS times, with the guards starting at
   random points of their rounds. start is [x, y, facing] on the map (pixels, radians), route a list of [x, y].
   Every trial must reach the end, at least `clean` of them without being seen, and the bot may be seen at most
   `caught` times a trial on average. */
export const STEALTH_TRIALS = 10;
export const STEALTH_ROUTES = [
  {
    name: "Chapter 2: to the bridegroom's tent",
    chapter: 2,
    region: 'tents',
    start: [650, 1000, 0],
    route: [
      [850, 1000],
      [1100, 880],
      [1450, 620],
      [1450, 392],
    ],
    clean: 2,
    caught: 2.5,
  },
  {
    name: 'Chapter 3: to the mosque',
    chapter: 3,
    region: 'cityNight',
    start: [2300, 880, 0],
    route: [
      [2300, 870],
      [1990, 870],
      [1990, 425],
    ],
    clean: 2,
    caught: 2.5,
  },
  {
    name: "Chapter 5: to the Chachnagir's palace door",
    chapter: 5,
    region: 'gulanNight',
    start: [2025, 770, 0],
    route: [[2025, 1150]],
    clean: 2,
    caught: 2.5,
  },
  {
    name: 'Chapter 6: to the north wall',
    chapter: 6,
    region: 'kajetiNight',
    start: [810, 800, 0],
    route: [[1440, 420]],
    clean: 2,
    caught: 2.5,
  },
  {
    name: 'Chapter 6: to the gate',
    chapter: 6,
    region: 'kajetiNight',
    start: [810, 800, 0],
    route: [[1435, 800]],
    clean: 2,
    caught: 2.5,
  },
  {
    name: 'Chapter 6: to the south wall',
    chapter: 6,
    region: 'kajetiNight',
    start: [810, 800, 0],
    route: [[1440, 1180]],
    clean: 2,
    caught: 2.5,
  },
];
