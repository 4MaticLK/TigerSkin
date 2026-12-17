# A guide to the code

This page is a map of the game's code for someone reading it for the first time. The README says how to run it.

## Where to start reading

1. `src/components/GameCanvas.jsx`: React puts the game's canvas on the page and calls `startGame()`.
2. `src/game/engine/main.js`: the game loop. Every frame calls `update(dt)`, then `render()`.
3. `src/game/engine/script.js`: how scenes are told, how chapters are loaded, and the save.
4. Any chapter's `story.js`, for example `src/game/chapters/chapter1/story.js`: the story itself.
5. `world.js` (the map) and `duel.js` (the sword fights), the two places you spend the game in.
6. `src/game/view3d/view3d.js`: how a map is ridden, walked and drawn in 3D; `theatre.js` beside it shows scenes and fights.

## One frame

`main.js` decides what the player is looking at, in this order, and only that thing updates:

| What                         | Module                                                                        |
| ---------------------------- | ----------------------------------------------------------------------------- |
| the title screen             | `main.js` (`updateTitle`, `renderTitle`)                                      |
| the gear or merchant screen  | `kit.js` (`KitUI`)                                                            |
| the pause menu or ledger     | `ui.js` (`Overlay`), `pauseMenu.js` (its drawing)                             |
| the settings or saves screen | `settingsMenu.js`, `savesScreen.js` (opened from the pause menu or the title) |
| a mini-game (archery, ram)   | `mini.js` (`Mini`)                                                            |
| a duel                       | `duel.js` (`Duel`)                                                            |
| a stage scene (close-up)     | `ui.js` (`Stage`)                                                             |
| the map                      | `world.js` (`World`) and `field.js` (camps, lairs)                            |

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

A chapter's side quests can have a file of their own beside its `story.js`. Chapter 3's `errands.js` holds three
optional errands with their own flags (the merchant's silk, a stolen mare, a poet's shairi). `story.js` calls its
`populateErrands`, `errandScene` and `errandGoal` from its own populate, trigger and side hooks. Another chapter can
follow the same pattern.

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
`mini`, `shairi`, `act`, `prepareRegion`, and the stage ones (`stageWalk`, `focusOn`, `stagePose`). `focusOn(x, y, id)` turns the map's
camera to a place; the optional `id` is the person there whom a 3D map's camera should frame and follow.

`prepareRegion('port')` does not wait for anything: it says that the story will soon enter that region, so that it can be
built while the player reads. Put it before the last card, or a few lines of talk, ahead of `Story.enterRegion('port')`.
Without it the region still opens, but the game stands still for about a second.

## The save

One save in the browser's localStorage (`'tigersSkin.game'`) holds the whole journey: the chapter, its flags, the
oath ledger of every chapter so far, each hero's earned health and gear. `Story.save()` writes it; `Story.readSave()`
reads it. Test tools must replace `Story.save` with a function that does nothing, so a test never overwrites a
player's game.

Each save is also backed up in `'tigersSkin.backups'` (`saveBackup.js`): the last five copies, each named by its
chapter and by the reason it was taken. A copy is taken at a new game, at a restart, at the start of each chapter, and
at most every five minutes inside `Story.save`. Going back to a backup or importing a file first backs up the live save,
so nothing is lost. `takeBackup` and `takeTimedBackup` take a copy. `listBackups`, `restoreBackup`, `exportSave`,
`importSave` and `checkSaveText` serve the Saves screen, and `pauseBackups` switches every copy off for tests (see
Testing). `script.js` gives the module the chapter names through
`configureSaveBackup`, so `saveBackup.js` does not import `script.js`.

`savesScreen.js` is the Saves screen. It opens with S in the pause menu, or "Saves" on the title screen. It lists the
backups, goes back to one, and exports the save to a `.json` file or imports one. Restoring or importing asks for Enter
a second time, and then calls `Story.continueGame()` to re-enter the game.

## Settings

The player's choices apart from the save live in `engine/settings.js`, under `'tigersSkin.settings'` in localStorage,
so a new game keeps them. There are four: difficulty, music, screen shake and text speed. Other code reads them with
`Settings.get(name)` and changes them with `Settings.set(name, value)` or `Settings.cycle(name, step)`.
`Settings.difficulty()` gives -1 (Story), 0 (Normal) or 1 (Hard), and `Settings.textCharsPerSecond()` gives the speed of
dialogue. The file imports nothing, so any module can read a setting.

`engine/settingsMenu.js` is the screen. It opens with O in the pause menu, or "Settings" on the title screen.

`engine/difficulty.js` holds what each difficulty changes, as one table of factors (multiplied in) and offsets (added).
Normal is every factor 1 and every offset 0, so it is the game as it was made. The game reads the table each time it
needs a number, so a change applies at once. Where the table is used:

| Where      | What it changes                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `duel.js`  | the foe's `ai` numbers, scaled by `Difficulty.effects()`: his harm, the wind-up of his blows, how often he attacks or reads a cut, how long he stays open, how fast his composure comes back, and how much of it the hero's cuts take away |
| `world.js` | the night guards: how far they see (`guardSightRange`) and how fast an alarm grows (`guardAlertRate`)                                                                                                                                      |
| `mini.js`  | the speed of the beasts in the archery (`targetSpeed`)                                                                                                                                                                                     |

## Input

Every control reaches the game as a key, so the rest of the game cannot tell the devices apart. The keyboard presses its
keys itself. A game controller and a touch screen press them through the virtual-key API in `core.js`:

| File         | Holds                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.js`    | `pressKey`, `releaseKey`, `repeatKey` and `tapAt`: the virtual keys and a click. `lastInput.source` says which device was used last: `'keyboard'`, `'pad'` or `'touch'` |
| `core.js`    | `registerHintSource`, `hintLine`, `hintCaps` and `keyText`: the hints on screen name the buttons of the device used last, instead of the keys                           |
| `gamepad.js` | the Gamepad API, read once a frame by `pollGamepad`: the stick and the D-pad press WASD, and each button presses the keys of its layout                                 |
| `touch.js`   | the touch layer (see Phones and tablets)                                                                                                                                |

`main.js` says where the player is through `padContext()`: the context is `map`, `menu`, `pause` (the pause menu,
where LT opens Settings and RT opens Saves, and the stick does nothing, because stick-down would press S), `action`
(duels and mini-games), `mercy` (after a win) or `puzzle` (the verse lines). The layout of each context, and the button names, are
in the first comment of `gamepad.js`. In a menu or a verse puzzle a held direction repeats (`repeatDirections`).

## Phones and tablets

- `touch.js` is a touch layer over the whole window. The left thumb pushes a stick (WASD) that appears where it lands.
  The right thumb has a few big buttons, which change with the context, and small buttons sit in the top corner (pause,
  gear, ledger). A tap anywhere else is a click where the finger was, so dialogue moves on and choices are picked.
  `touchContext()` in `main.js` says which buttons show. The layer shows only on a touch screen, and hides again when a
  key or the mouse is used. The first comment of `touch.js` lists the buttons of each context.
- `view3d/graphicsQuality.js` decides once, when the game starts, whether the device gets "light" mode
  (`GraphicsQuality.light`). That is a phone: a screen that only a finger uses, and either a short side under 900 pixels
  or a weak device (four processor cores or fewer, or 4 GB of memory or less). Light mode turns off edge smoothing,
  halves the shadow pictures, and plants 0.4 times as many grass tufts and far trees. A computer is never changed.
- `vite.config.js` splits the build into four files: `index` (the page and the engine), `chapters` (each chapter's
  `story.js` and `art.js`), `three` (three.js) and `view3d` (the 3D drawing). A story update does not make a phone
  download three.js again.
- `GameCanvas.jsx` loads the game with `import()` after the page first draws, so "Loading…" shows at once on a slow
  phone instead of a blank page.
- `index.html` sets the viewport so that pinching does not zoom the game (`maximum-scale=1`, `user-scalable=no`), and
  `viewport-fit=cover` lets the game draw under a notch or the rounded corners.

## Duels

`duel.js` runs one fight between the player and a foe, both made by `makeFighter` in `fighter.js` (each field of a
fighter is explained there). A duel is an entry of the chapter's `DUELS` (its foe, his look, health and `ai`), or an
object made on the spot for fights in the field.

- The player: WASD move, J high cut, K low cut, L parry (tap) or block (hold), Space hop back, or with WASD dodge that
  way: past the foe, round him or away. The keys go by the picture, from whichever side the camera looks
  (`duelSteering.js`).
- The foe's blade glints before a blow: gold can be parried, red (a heavy blow) must be dodged. A red blow from above
  falls in a line, so it can also be stepped out of.
- A cut from the side or from behind (`FLANK`) comes past his guard and does more harm. He turns to face the hero all the
  time, but slowly while he strikes or reels, so a roll round him is the way there.
- Cuts wear down his composure (`comp`); at zero his guard breaks and he is open.
- How a foe fights is set by his `ai` fields, listed above `updateFoe` in `duel.js`. The difficulty scales them as the
  fight goes on (see Settings), so a change in the settings applies at once.
- Gear changes the player's numbers (`gear.dmg`, `gear.speed`...): see `Kit.stats` in `kit.js`.

The two move freely over the ground. A fighter's place is `x` and `z` in stage pixels (`z` toward the camera of a scene)
and he faces along his `heading`; distances, turns and steps between them are in `duelGround.js`. How much ground there
is depends on the set: `giveRoom` in `sets/stageSet.js` says where the fighters may stand and how far out the camera may
go, so a set with a wall or a mast near the stage gives less than open land.

A duel is shown in 3D by `src/game/view3d/duels/`; `duel.js` runs every rule and writes the words. Without WebGL it
paints the fight itself, from the side, and the two have only a line to move along (`THE_LINE`): the same rules then work
with every `z` at 0.

| File                                        | Holds                                                                          |
| ------------------------------------------- | ------------------------------------------------------------------------------ |
| `duelView.js`                               | `DuelView`: one duel on its set, and where the words over it belong            |
| `duelCamera.js`                             | the camera over the hero's shoulder, which swings round with the two           |
| `footwork.js`                               | steps that match the ground covered, rolls, knock-backs, the fall              |
| `duelEffects.js`, `glint.js`, `swooshes.js` | sparks, dust and flashes; the glint that warns of a blow; the trail of a blade |
| `streaks.js`                                | strips of light, which sparks and trails are made of                           |
| `standoffView.js`                           | `StandoffView`: the standoff of `standoff.js` in 3D                            |

After a change to the fights, run these in the dev server (the first comment of each says how): `tools/duelsim.js` has a
bot fight every duel, to see whether they are still as hard; `tools/duelstress.js` presses keys at random and finds
fighters out of the picture or a camera in a wall; `tools/duelfilm.js` shows a fight as a sheet of pictures; and
`tools/setround.js` shows a set from all sides.

Figures are drawn as a skeleton of joint angles (a pose) with painted limbs over it. The pose keys are explained at
the top of `fighter.js`.

## The map

A region in `REGIONS` is a description of a map: size (`w`, `h`), a random `seed`, where you start (`spawn`), colours
(`pal`), `paths`, `water`, `cliffs`, clearings (`clear`), `groves`, `trees` and `props` (tents, fires, rocks,
buildings...). `buildRegion` in `world.js` paints it once into layers, and `World` moves the riders, people and deer
over it every frame. Night regions have guards with a line of sight, for the stealth parts.

`field.js` adds the things to do between story scenes: bandit camps, beast lairs, scrolls of sayings and warm springs
(`FIELD` lists them per region). `worldHud.js` paints the keys, the prompts and the horse's strength over the map.
`kit.js` holds the gear, the shops and the gear screen. `lang.js` and `src/game/lang/ka/` hold the Georgian
translation. In `field.js`, `place` is built from `reachableCells`, `makeSpotPicker` and `campTest`. The shop's `act`
in `kit.js` calls `actBuy`, `actSell` or `actSmith`, and `renderShop` and `renderGear` call one small method per row or
panel. In `paint.js`, `makeBackdrop` is `paintSky`, `paintRidge` and `paintGround`, and `makeHall` is one `paintHall...`
function per part.

## Sound

`engine/sfx.js` makes every sound effect from noise, filters and short tones; there are no sound files. Play one with
`sfx(name, options)` (also exported from `core.js`), for example `sfx('hoof', { pace, depth })`. Each sound varies a
little every time. Effects go through their own gain (the "Sound effects" setting, `effectsVolume`) into the master
volume of `core.js`'s music. M silences both, and `Fade` dips the effects under a black screen.
`Footsteps.follow(steps, isCreeping)` is called every frame with a running count of steps and sounds a foot each time
the count passes a whole number. `renderSound(context, destination, name, t, options)` plays any sound into an
`OfflineAudioContext`, to listen to it without playing the game.

## Sneaking

Night regions have guards on their rounds. A region's spec says so with `watched`: Chapter 2's camp always, and
Chapters 3, 5 and 6 at night (`watched: night`). In 3D, people on foot keep `WATCHED_FOOT_SCALE` (0.5) of the map's
speeds in those regions, and `FOOT_SCALE` (0.36) elsewhere. Both constants are in `walking.js`. At 0.36, creeping past
guards took nearly three times as long as on the flat map, so the hero and the guards both move faster there. `pace.js`
takes the share as a parameter (`paceScale`, `easedPace`), and `View3D.footScale` gives it for the region.

A guard who sees the hero sends him back to the last calm spot he passed, not to the start. Some chapters add a fixed
checkpoint on top of that:

- Chapter 2 (the night camp): `CHECKPOINT` lies halfway to the door. Once the hero comes within 100 pixels of it, the
  calm spots before it are dropped, and being seen sends him back there at the furthest. A "Halfway" toast says so.
- Chapter 6 (Kajeti's camp): `CHECKPOINT` is used once the flag `checkpointKajeti` is set, which happens when two of the
  three scouting points are done.
- Chapter 5 (the night raid): after the Chachnagir's death the hero is set down at `RETURN_START`, outside the palace
  gate, and being seen on the way back returns him there.

At night Chapter 6's camp and start lie `NIGHT_CAMP_SHIFT` (480 pixels) nearer the walls, so less of the scouting is
walking.

## A map in 3D

A region with an entry in `REGION_VIEWS` (`regionViews.js`) is seen from behind the hero, on horseback or on foot, in 3D. The entry names its
sky (one of `SKIES` in `skies.js`), the height of its hills, its kind of ground and its trees. Nothing else about the region changes:
`World` still runs its people, collisions, scenes and saves, in map pixels. `src/game/view3d/` draws that same world with
[three.js](https://threejs.org), where one map pixel is 0.1 metre, the map's x stays x, and its y becomes z.

The 3D picture is drawn on a canvas of its own and copied onto the game's canvas, so dialogue, menus and the guiding
star are painted over it as usual. In a browser without WebGL the region is simply the top-down map again.

| File                                               | Holds                                                                                                                                                                                     |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `view3d.js`                                        | `View3D` (which region is on show) and the stage that keeps figures in step                                                                                                               |
| `longJobs.js`                                      | long work cut into steps, done at once or a little in every frame                                                                                                                         |
| `riding.js`                                        | the hero's horse: speed, turning, water, hills, getting round trees, the spur                                                                                                             |
| `leaping.js`                                       | how a horse leaps over a fallen tree, and how people on foot climb over one                                                                                                               |
| `steed.js`                                         | the horse while the hero is off it: getting off and on, and the whistle                                                                                                                   |
| `gaits.js`                                         | the table of gaits (walk, trot, canter, gallop): when each foot lands                                                                                                                     |
| `walking.js`                                       | the hero on foot: the keys point away from the camera or toward it; Shift creeps                                                                                                          |
| `pace.js`                                          | how fast everyone else goes: what share of the map's speeds is kept in 3D, and why                                                                                                        |
| `followCamera.js`                                  | the camera's shots (riding, walking, talking, looking at something), kept out of walls                                                                                                    |
| `figures.js`, `carried.js`                         | a model for each person, horse, deer and beast in `World`; torches and tears                                                                                                              |
| `nightLights.js`, `sightFans.js`                   | the lamp light of the night regions; what each guard can see, drawn on the ground                                                                                                         |
| `fieldLife.js`, `fieldProps.js`                    | camps and their smoke, dens, merchants' coins, fallen trees, a chapter's `groundItems`                                                                                                    |
| `screenMarks.js`                                   | marks painted over the picture: alarm rings, glints, the lamp of a guard out of view                                                                                                      |
| `people.js`, `poses3d.js`                          | a person: how he stands, walks, rides, fights and talks                                                                                                                                   |
| `paces.js`, `steps.js`                             | the table of paces (stroll, walk, jog, run, creep); legs bent to where the feet are                                                                                                       |
| `fighterFigure.js`, `beastFigure.js`               | a fighter of the engine shown as a person or as a lion or panther                                                                                                                         |
| `dress.js` and the files it imports                | what people look like, made from the same `LOOK` table as the flat version                                                                                                                |
| `pelt.js`, `wildHair.js`                           | Tariel's hide (`pelt`) and loose hair (`wildHair`), and the short wavy hair of a bareheaded lord (`look.wavyHair`)                                                                        |
| `armour.js`                                        | lamellar plates over a mail coat: a cuirass and shoulder guards (`look.lamellar: { plates, lacing }`); mail sleeves come from `look.mail` in `limbs.js`                                   |
| `embroidery.js`, `fleece.js`                       | the gold embroidery of court dress (`look.embroidery`: a yoke, borders, bands on the arms); the bandits' sheepskin (`look.fleece`)                                                        |
| `mantle.js`, `jewels.js`                           | Tinatin's ermine mantle (`look.mantle`), Nestan's pearls (`look.pearls`), Patman's long string and pearl girdle (`look.longPearls`)                                                       |
| `hats.js`, `drapes.js`                             | Tinatin's gold circlet (`look.circlet`); the Khatavians' felt `kalpak` (`capCol`, `fur`), `look.headWrap`, `look.helmCol`; Nestan's long veil (`look.veilHem`) and braids (`look.braids`) |
| `fourLegged.js`, `horse.js`, `deer.js`             | the horse and the deer                                                                                                                                                                    |
| `rig.js`, `figureMaterials.js`, `weaves.js`        | one shape bending on bones; fading, cloth over legs, patterns of cloth (`ermine` and `plait` among them)                                                                                  |
| `portraits.js`                                     | the speaker beside his words, and the hero on the gear screen                                                                                                                             |
| `land.js`, `pads.js`, `farLand.js`                 | the shape of the ground, the level places under buildings, the far country                                                                                                                |
| `groundPaint.js`, `townPaint.js`, `groundGrain.js` | the colours of the ground: grass, sand, snow, paved streets                                                                                                                               |
| `water.js`, `cliffs.js`, `walls.js`                | rivers and the sea; rock cliffs; city walls, towers and gates                                                                                                                             |
| `trees.js`, `treeKinds.js`, `meadow.js`            | where each kind of tree grows, their shapes, grass and flowers                                                                                                                            |
| `sky.js`, `mountains.js`, `puffs.js`               | sky, sun, clouds and fog; the horizon; dust, splashes and drifting petals                                                                                                                 |
| `shapes.js`, `noise.js`, `measure.js`              | helpers: building painted shapes, smooth random numbers, pixels to metres                                                                                                                 |

A region takes about a second to build, so it is made by generators (their names end in `InSteps`) that `yield` between
small pieces of work. `View3D.prepare` starts one early, and `View3D.keepPreparing` gives it a few milliseconds of every
frame (`PREPARING_TIME` in `view3d.js`). Its last steps draw every material once, out of sight (`warmUpInSteps` in
`renderer.js`), because the graphics card is slow the first time it sees something. If the hero arrives before it is
done, `View3D.open` builds the rest at once.

To tune how the horse feels, change the numbers at the top of `riding.js` and `leaping.js`. How many trees lie across the
roads of a region is `fallen` in `FIELD` (`field.js`); `fallenTrees.js` finds places for them. Scenes that a place on the
map sets off (`CHAPTER.trigger`) always find the hero on his horse (`Steed.fetchForScene`). `tools/ride3d.js` jumps straight into
any region in the dev server, holds keys down and looks at the hero from any side.

To tune how people walk and run, change the numbers of a pace in `paces.js`. Everyone on foot uses them, also in scenes
and duels. `tools/walkfilm.js` shows a stride as a row of frames side by side, and measures whether a foot slides.

The guards' clock runs slower in 3D, by the same share that people on foot keep (`View3D.watchPace`, which is the
region's `footScale`, used by `updateGuards` in `world.js`), so a guard is as hard to pass as on the painted map, in a
`watched` region too (see Sneaking). `tools/stealthsim.js` measures that with a bot, in 3D or without.

Cliffs and walls are built on exactly the band that `World.blocked` keeps people out of, so a cliff line in a region's
description needs nothing more. Water at least 300 pixels wide is a sea and reaches the horizon.

## Scenes, fights and the title in 3D

Scenes of talk, duels, mini-games, narration cards and the title screen each open a `Theatre` (`view3d/theatre.js`): a
set, a figure for each fighter on it, and a camera. The engine still moves everyone in the old flat stage pixels (100 to
the metre, feet at `GROUND`; in duels also in depth), and the theatre only shows it. `canShow3D()` is false in a browser without WebGL; then each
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

`makeArchery` only makes the state; `updateArchery` calls small steps (`moveAimMark`, `playerShoots`, `spawnBeasts`,
`moveBeasts`, `flyArrows`, `rivalShoots`, `checkEnd`). Each beast's look and speed is in `BEAST_TRAITS`. The standoff
(`standoff.js`) keeps all of a round's state on its `game` object (`hero`, `foe`, `strikeWindow`, `view`...), and
`advance` and the drawing functions sit at module level.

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

## Testing

The scripts in `tools/` run in the browser console of the dev server, and the first comment of each says how.
`tools/lineup.js` draws looks side by side, flat, so that their details can be compared.

A test must not write the player's save. It replaces `Story.save` with a function that does nothing, and it calls
`pauseBackups(true)` (in `saveBackup.js`, or `SaveBackup.pauseBackups(true)` in the console). Starting a chapter takes a
backup, and without the pause the backups would fill with copies of the real save. A paused run takes no backups at
all, so `pauseBackups(false)` turns them back on afterwards.

`npm test` (`tools/ci/playthrough.mjs`) plays Chapters 1–7 in a row in headless Chrome, twice (first answers and
sparing, then second answers and finishing). Then the duel bots fight every duel and the sneaking bot creeps the night
routes. GitHub runs it on every push, and a failing test stops the deploy.

- The way through each chapter is in `tools/ci/routes.js`, one step per objective. When a chapter's objectives or places
  change, change its route too, or the test fails with "the route ended before the chapter did".
- The win rates and sneaking limits are in `tools/ci/limits.js`. When a fight or a guard is made harder or easier on
  purpose, run `npm test`, read the numbers it prints, and change the limits to match.
- `npm test` starts its own dev server on port 8790 (`TEST_PORT`) and refuses 8765 and 8770, where the player's saves
  are. It never saves, and `TEST_SEED` repeats a run exactly.
- `tools/storyrun.js` takes a `['move', npcId, x, y]` step and a `{ drawEvery: n }` option, which draws a frame every n
  updates.
- `docs/playtest-checklist.md` is the list for people: what to try and what to judge in each chapter.

## Keeping the code readable

- `npm run format` formats every file (Prettier).
- `npm run lint` checks for mistakes and the style rules; `npm run lint:fix` fixes what it can by itself.
- `npm run check` runs both checks without changing anything.

The rules the project follows are written down in `CLAUDE.md`.
