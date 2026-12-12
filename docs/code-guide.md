# A guide to the code

This page is a map of the game's code for someone reading it for the first time. The README says how to run it.

## Where to start reading

1. `src/components/GameCanvas.jsx`: React puts the game's canvas on the page and calls `startGame()`.
2. `src/game/engine/main.js`: the game loop. Every frame calls `update(dt)`, then `render()`.
3. `src/game/engine/script.js`: how scenes are told, how chapters are loaded, and the save.
4. Any chapter's `story.js`, for example `src/game/chapters/chapter1/story.js`: the story itself.
5. `world.js` (the map) and `duel.js` (the side-view sword fights), the two places you spend the game in.
6. `src/game/view3d/view3d.js`: how a map is ridden, walked and drawn in 3D; `theatre.js` beside it shows scenes and fights.

## One frame

`main.js` decides what the player is looking at, in this order, and only that thing updates:

| What                        | Module                                             |
| --------------------------- | -------------------------------------------------- |
| the title screen            | `main.js` (`updateTitle`, `renderTitle`)           |
| the gear or merchant screen | `kit.js` (`KitUI`)                                 |
| the pause menu or ledger    | `ui.js` (`Overlay`), `pauseMenu.js` (its drawing)  |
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
| `groundItems(regionKey)`                       | optional: the list of those things, `{ type, x, y, i, glint }`, for the 3D view          |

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
`mini`, `shairi`, `act`, and the stage ones (`stageWalk`, `focusOn`, `stagePose`). `focusOn(x, y, id)` turns the map's
camera to a place; the optional `id` is the person there whom a 3D map's camera should frame and follow.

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

A duel is shown in 3D by `src/game/view3d/duels/`; `duel.js` still runs every rule on its flat line, in stage pixels,
and writes the words. Without WebGL it paints the fight itself, as it used to (`paintFight`).

| File                                        | Holds                                                                          |
| ------------------------------------------- | ------------------------------------------------------------------------------ |
| `duelView.js`                               | `DuelView`: one duel on its set, and where the words over it belong            |
| `duelCamera.js`                             | the fighting camera and its moments: title, parry, kneeling foe, lost fight    |
| `footwork.js`                               | steps that match the ground covered, rolls, knock-backs, the fall              |
| `duelEffects.js`, `glint.js`, `swooshes.js` | sparks, dust and flashes; the glint that warns of a blow; the trail of a blade |
| `streaks.js`                                | strips of light, which sparks and trails are made of                           |
| `standoffView.js`                           | `StandoffView`: the standoff of `standoff.js` in 3D                            |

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

## A map in 3D

A region with an entry in `REGION_VIEWS` (`regionViews.js`) is seen from behind the hero, on horseback or on foot, in 3D. The entry names its
sky (one of `SKIES` in `skies.js`), the height of its hills, its kind of ground and its trees. Nothing else about the region changes:
`World` still runs its people, collisions, scenes and saves, in map pixels. `src/game/view3d/` draws that same world with
[three.js](https://threejs.org), where one map pixel is 0.1 metre, the map's x stays x, and its y becomes z.

The 3D picture is drawn on a canvas of its own and copied onto the game's canvas, so dialogue, menus and the guiding
star are painted over it as usual. In a browser without WebGL the region is simply the top-down map again.

| File                                               | Holds                                                                                  |
| -------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `view3d.js`                                        | `View3D` (which region is on show) and the stage that keeps figures in step            |
| `riding.js`                                        | the hero's horse: speed, turning, water, hills, getting round trees                    |
| `gaits.js`                                         | the table of gaits (walk, trot, canter, gallop): when each foot lands                  |
| `walking.js`                                       | the hero on foot: the keys point away from the camera or toward it; Shift creeps       |
| `pace.js`                                          | how fast everyone else goes: what share of the map's speeds is kept in 3D, and why     |
| `followCamera.js`                                  | the camera's shots (riding, walking, talking, looking at something), kept out of walls |
| `figures.js`, `carried.js`                         | a model for each person, horse, deer and beast in `World`; torches and tears           |
| `nightLights.js`, `sightFans.js`                   | the lamp light of the night regions; what each guard can see, drawn on the ground      |
| `fieldLife.js`, `fieldProps.js`                    | camps and their smoke, dens, merchants' coins, a chapter's `groundItems`               |
| `screenMarks.js`                                   | marks painted over the picture: alarm rings, glints, the lamp of a guard out of view   |
| `people.js`, `poses3d.js`, `steps.js`              | a person: how he stands, walks, rides, fights and talks                                |
| `fighterFigure.js`, `beastFigure.js`               | a fighter of the engine shown as a person or as a lion or panther                      |
| `dress.js` and the files it imports                | what people look like, made from the same `LOOK` table as the flat version             |
| `fourLegged.js`, `horse.js`, `deer.js`             | the horse and the deer                                                                 |
| `rig.js`, `figureMaterials.js`, `weaves.js`        | one shape bending on bones; fading, cloth over legs, patterns of cloth                 |
| `portraits.js`                                     | the speaker beside his words, and the hero on the gear screen                          |
| `land.js`, `pads.js`, `farLand.js`                 | the shape of the ground, the level places under buildings, the far country             |
| `groundPaint.js`, `townPaint.js`, `groundGrain.js` | the colours of the ground: grass, sand, snow, paved streets                            |
| `water.js`, `cliffs.js`, `walls.js`                | rivers and the sea; rock cliffs; city walls, towers and gates                          |
| `trees.js`, `treeKinds.js`, `meadow.js`            | where each kind of tree grows, their shapes, grass and flowers                         |
| `sky.js`, `mountains.js`, `puffs.js`               | sky, sun, clouds and fog; the horizon; dust, splashes and drifting petals              |
| `shapes.js`, `noise.js`, `measure.js`              | helpers: building painted shapes, smooth random numbers, pixels to metres              |

To tune how the horse feels, change the numbers at the top of `riding.js`. `tools/ride3d.js` jumps straight into
any region in the dev server, holds keys down and looks at the hero from any side.

The guards' clock runs slower in 3D, by the share that people on foot are slowed (`updateGuards` in `world.js`), so a
guard is as hard to pass as on the painted map. `tools/stealthsim.js` measures that with a bot, in 3D or without.

Cliffs and walls are built on exactly the band that `World.blocked` keeps people out of, so a cliff line in a region's
description needs nothing more. Water at least 300 pixels wide is a sea and reaches the horizon.

## Scenes, fights and the title in 3D

Scenes of talk, duels, mini-games, narration cards and the title screen each open a `Theatre` (`view3d/theatre.js`): a
set, a figure for each fighter on it, and a camera. The engine still moves everyone in the old flat stage pixels (100 to
the metre, feet at `GROUND`), and the theatre only shows it. `canShow3D()` is false in a browser without WebGL; then each
of them draws its older painted version, which is why both are still in the code.

| Folder or file (in `view3d/`)  | Holds                                                                            |
| ------------------------------ | -------------------------------------------------------------------------------- |
| `theatre.js`, `stageCamera.js` | the theatre, and the camera's shots for talk and for the title                   |
| `sets/index.js`                | every set by the key its scene asks for, such as `hall`, and the scenery pieces  |
| `sets/stageSet.js`             | what all sets share; its first comment says where a set may build                |
| `sets/` (the rest)             | the sets, grouped by kind: `palaces.js`, `shores.js`, `caves.js`, `kajeti.js`... |
| `duels/`                       | the fighting camera, footwork, sparks, trails and warning glints                 |
| `games/`                       | how each mini-game looks; its rules stay with the game                           |
| `props/`                       | the models that stand on maps: houses, boats, caves, tents                       |

To add a place for a scene, write a function that fills a `StageSet` and list it in `SETS` under the key you pass to
`Stage.open`. A key without a set falls back to the dawn meadow and says so in the console.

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
