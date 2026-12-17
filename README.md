# Tiger's Skin

A story game after Shota Rustaveli's 12th-century Georgian poem _The Knight in the Panther's Skin_ (ვეფხისტყაოსანი), told in seven chapters, from King Rostevan's hunt to the three weddings.

**Play it in your browser:** https://4maticlk.github.io/TigerSkin/

## Controls

|                  |                                                                                                                                                                                                                               |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ride             | W ride on, A/D steer, S rein in (hold to back up), hold Shift to gallop                                                                                                                                                       |
| Spur and leap    | F for a burst of speed (it costs the horse strength), Space to leap fallen trees                                                                                                                                              |
| Off the horse    | H to get off, H again to get back on, or to whistle for the horse from afar                                                                                                                                                   |
| Walk             | WASD or arrow keys; hold Shift to creep past guards at night                                                                                                                                                                  |
| Talk / interact  | E                                                                                                                                                                                                                             |
| Next line / page | Enter                                                                                                                                                                                                                         |
| Oath ledger      | Q                                                                                                                                                                                                                             |
| Pause and help   | Esc (M music, R restart the chapter, O settings, S saves)                                                                                                                                                                     |
| Duels            | WASD move, as you see it · J high cut · K low cut · L parry (tap) or block (hold) · Space dodge (with WASD: that way)                                                                                                         |
| Controller       | Stick or D-pad to move, A talk or dodge, B horse, X spur, Y leap, Start pause · in a duel X high cut, Y low cut, B or a shoulder button or LT parry (tap) or block (hold). The full layout is in `src/game/engine/gamepad.js` |
| Touch            | On a phone or tablet: a stick under the left thumb, buttons under the right thumb, and a tap moves the story on                                                                                                               |

The game saves by itself in your browser; press Continue on the title screen to pick up where you left off.

Settings (O in the pause menu, or "Settings" on the title screen) hold the difficulty (Story, Normal or Hard), music, screen shake and text speed. They are kept apart from the save, so a new game keeps them. The Saves screen (S, or "Saves" on the title screen) lists the last five backups the game keeps, goes back to one, and exports the save to a file or imports one.

## Run it yourself

It's a React app built with [Vite](https://vite.dev). You need [Node.js](https://nodejs.org) 20 or newer.

```sh
npm install
npm run dev       # play at http://localhost:8765, reloads as you edit
npm run build     # the finished site goes in dist/
npm run preview   # serve dist/ to check the build
npm run format    # format every file (Prettier)
npm run lint      # check for mistakes and style (ESLint)
npm test          # play all seven chapters headlessly in Chrome, then the duel and sneaking bots
npm run build:share  # one HTML file that opens offline, zipped in dist-share/ to send to friends (Windows)
```

Every push to `main` builds the game and publishes it to GitHub Pages (`.github/workflows/deploy.yml`).

## How it's put together

New to the code? Start with [docs/code-guide.md](docs/code-guide.md): where to begin reading, how a frame runs, how a chapter and its scenes are written, and the few short names used everywhere.

```
index.html                 the page React mounts into
src/main.jsx               starts React
src/App.jsx                the app: a full-screen stage holding the game
src/components/GameCanvas.jsx
                           puts the game's canvas on the page and runs the game loop while it is mounted
src/game/index.js          loads the engine and all seven chapters
src/game/engine/           the canvas engine: drawing, input, sound, duels, the map, dialogue, story scripting
src/game/view3d/           everything seen in 3D, drawn with three.js: maps, scenes, fights and mini-games
src/game/chapters/chapterN/story.js   each chapter's regions, duels and scenes
src/game/chapters/chapterN/art.js     each chapter's characters, backdrops and music
public/                    copied as is: the duel prototype, and old chapter addresses that now redirect
tools/                     test scripts used while building the game (see below)
docs/code-guide.md         a map of the code for new readers
CLAUDE.md                  the style rules the code follows
```

The game itself draws everything in code on one `<canvas>`: there are no image or sound files, and the sound effects are made in code too (`sfx.js`). Maps, scenes, fights and mini-games are drawn in 3D with [three.js](https://threejs.org), also from shapes made in code; a browser without WebGL gets the older painted version. React owns the page and the canvas's life: `GameCanvas` mounts the canvas and starts the loop, and stops it when it unmounts.

### Test tools

The scripts in `tools/` run in the browser console of the dev server (`npm run dev`), where the engine's names (`Story`, `World`, `DUELS`, `update`...) are readable as globals. Each script's first comment says how to use it. In a built copy only `window.TS` is exposed.

To playtest by hand, follow [docs/playtest-checklist.md](docs/playtest-checklist.md): what to try and what to judge in each chapter.

## Sources

The story follows the poem. The dialogue is an original English paraphrase. The look of the characters draws on public-domain sources: the 1646 manuscript miniatures and Mihály Zichy's 1881 illustrations. Some fights and side scenes are invented for the game; the end credits list them.
