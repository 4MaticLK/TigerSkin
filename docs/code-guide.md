# A guide to the code

This page is a map of the game's code for someone reading it for the first time. The README says how to run it.

## Where to start reading

1. `src/components/GameCanvas.jsx`: React puts the game's canvas on the page and calls `startGame()`.
2. `src/game/engine/main.js`: the game loop. Every frame calls `update(dt)`, then `render()`.
3. `src/game/engine/script.js`: how scenes are told, how chapters are loaded, and the save.
4. Any chapter's `story.js`, for example `src/game/chapters/chapter1/story.js`: the story itself.
5. `world.js` (the top-down map) and `duel.js` (the side-view sword fights), the two places you spend the game in.

## One frame

`main.js` decides what the player is looking at, in this order, and only that thing updates:

| What                        | Module                                             |
| --------------------------- | -------------------------------------------------- |
| the title screen            | `main.js` (`updateTitle`, `renderTitle`)           |
| the gear or merchant screen | `kit.js` (`KitUI`)                                 |
| the pause menu or ledger    | `ui.js` (`Overlay`)                                |
| a mini-game (archery, ram)  | `mini.js` (`Mini`)                                 |
| a duel                      | `duel.js` (`Duel`)                                 |
| a stage scene (close-up)    | `ui.js` (`Stage`)                                  |
| the map                     | `world.js` (`World`) and `field.js` (camps, lairs) |

Dialogue boxes, story cards and verse puzzles (`Dialog`, `Card`, `Shairi` in `ui.js`) draw on top of any of these.

`dt` is always the seconds since the last frame. All drawing goes to one 1280 × 720 canvas (`W` × `H` in `core.js`).

## A chapter

Each `chapters/chapterN/story.js` registers itself:

```js
Chapters.define(1, () => {
  const REGIONS = { ... };  // the maps of this chapter
  const DUELS = [ ... ];    // its sword fights
  const CHAPTER = { ... };  // its hero, opening scene and hooks
  return { REGIONS, DUELS, CHAPTER };
});
```

`Chapters.load(n)` makes chapter n's three tables the live ones. The game is one continuous story, so when a chapter's
last scene calls `Story.nextChapter()`, the next chapter loads.

The engine asks the chapter what to do through these hooks on `CHAPTER`:

| Hook                                           | Answers                                                                                  |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `intro`                                        | the scene that opens the chapter                                                         |
| `resume(flags)`                                | where a saved game picks up: `{ region, scene }`                                         |
| `populate(flags, add, regionKey)`              | who stands on the map right now (`add(npc)` each one)                                    |
| `trigger(flags, regionKey, near, player)`      | a scene that should start now, or `null`                                                 |
| `objective(flags, regionKey)`                  | where the gold star points: `{ text, x, y }`                                             |
| `side(flags, regionKey)`                       | where the white feather points (optional things to do)                                   |
| `renderGround(regionKey, cameraX, cameraY, t)` | optional: draws the chapter's own things on the map's ground (Chapter 5's drifted bales) |

`flags` is the chapter's memory of what has happened (`flags.banditDone`, `flags.herdSeen`...). Scenes set them
with `Story.flag('name')` and read them with `Story.has('name')`.

`art.js` next to a chapter's story adds that chapter's characters (`LOOK`), portraits, backdrops and music.

## Scenes

A scene is a generator function. Each `yield` hands the script runner one command and waits until it is done:

```js
function* sceneAmbush() {
  yield say('Road bandit', 'That is a fine horse, stranger.');
  const choice = yield choose('Avtandil', 'I am in no mood for this.', [
    'Draw your sword.',
    'Offer him your purse.',
  ]);
  if (choice === 1) yield say('Road bandit', 'Your purse? Ha!');
  const result = yield duel(1); // fight DUELS[1]; result.mercy is 'spare' or 'finish'
  yield act(() => Story.flag('banditDone')); // act runs plain code
}
```

The commands live in `script.js`: `say`, `narrate`, `choose`, `card`, `wait`, `fade`, `walk`, `walkAll`, `duel`,
`mini`, `shairi`, `act`, and the stage ones (`stageWalk`, `focusOn`, `stagePose`).

## The save

One save in the browser's localStorage (`'tigersSkin.game'`) holds the whole journey: the chapter, its flags, the
oath ledger of every chapter so far, each hero's earned health and gear. `Story.save()` writes it; `Story.readSave()`
reads it. Test tools must replace `Story.save` with a function that does nothing, so a test never overwrites a
player's game.

## Duels

`duel.js` runs one fight between the player and a foe, both made by `makeFighter` in `fighter.js` (each field of a
fighter is explained there). A duel is an entry of the chapter's `DUELS` (its foe, his look, health and `ai`), or an
object made on the spot for fights in the field.

- The player: A/D move, J high cut, K low cut, L parry (tap) or block (hold), Space dodge.
- The foe's blade glints before a blow: gold can be parried, red (a heavy blow) must be dodged.
- Cuts wear down his composure (`comp`); at zero his guard breaks and he is open.
- How a foe fights is set by his `ai` fields, listed above `updateFoe` in `duel.js`.
- Gear changes the player's numbers (`gear.dmg`, `gear.speed`...): see `Kit.stats` in `kit.js`.

Figures are drawn as a skeleton of joint angles (a pose) with painted limbs over it. The pose keys are explained at
the top of `fighter.js`.

## The map

A region in `REGIONS` is a description of a map: size (`w`, `h`), a random `seed`, where you start (`spawn`), colours
(`pal`), `paths`, `water`, `cliffs`, clearings (`clear`), `groves`, `trees` and `props` (tents, fires, rocks,
buildings...). `buildRegion` in `world.js` paints it once into layers, and `World` moves the riders, people and deer
over it every frame. Night regions have guards with a line of sight, for the stealth parts.

`field.js` adds the things to do between story scenes: bandit camps, beast lairs, scrolls of sayings and warm springs
(`FIELD` lists them per region). `kit.js` holds the gear, the shops and the gear screen. `lang.js` and
`src/game/lang/ka/` hold the Georgian translation.

## Mini-games

A mini-game is an object with `update(dt)` and `render()` that sets `done` to true when it is over and leaves its
score in `result`. A scene plays one with `const result = yield mini(game)`. `mini.js` holds the archery of the
hunts, and two helpers every mini-game can use: `drawMiniIntro` (the title that fades in at the start) and
`drawMiniEnd` (the closing screen with "Enter: continue"). A game that only one chapter uses lives beside that
chapter's story: Chapter 5 has `market.js` (haggling at the silk stall), `harbour.js` (the porters' loading race)
and `rooftops.js` (the chase over the roofs).

## Names you will see often

Most names say what they are. A few stay short because they are used everywhere:

| Name                    | Means                                                                    |
| ----------------------- | ------------------------------------------------------------------------ |
| `W`, `H`                | the canvas size, 1280 × 720                                              |
| `GROUND`                | the y of the ground line in duels and stage scenes                       |
| `ctx`                   | the screen's drawing context                                             |
| `layer`                 | the drawing context of an offscreen canvas (a backdrop or a map layer)   |
| `x`, `y`, `dx`, `dy`    | positions and differences in pixels                                      |
| `t`, `dt`               | a time in seconds, and the seconds since the last frame                  |
| `r`                     | a radius                                                                 |
| `i`, `j`, `k`           | loop counters                                                            |
| `hit['j']`, `down['j']` | key J was pressed this frame / is held down                              |
| `random()`              | a seeded random number, so a map looks the same every time (`rng(seed)`) |
| `tr(text)`              | the text in the player's language                                        |

## Keeping the code readable

- `npm run format` formats every file (Prettier).
- `npm run lint` checks for mistakes and the style rules; `npm run lint:fix` fixes what it can by itself.
- `npm run check` runs both checks without changing anything.

The rules the project follows are written down in `CLAUDE.md`.
