/* The game: the canvas engine and its seven chapters, as ES modules.
   The art files add looks, backdrops and music to the engine's shared tables, and each story file registers its
   chapter with Chapters.define, so they are imported here for those effects, in the order the chapters need them. */
import * as core from './engine/core.js';
import * as paint from './engine/paint.js';
import * as fighter from './engine/fighter.js';
import * as duel from './engine/duel.js';
import * as world from './engine/world.js';
import * as ui from './engine/ui.js';
import * as script from './engine/script.js';
import * as mini from './engine/mini.js';
import * as field from './engine/field.js';
import * as standoff from './engine/standoff.js';
import * as kit from './engine/kit.js';
import * as settings from './engine/settings.js';
import * as difficulty from './engine/difficulty.js';
import * as gamepad from './engine/gamepad.js';
import * as settingsMenu from './engine/settingsMenu.js';
import * as lang from './engine/lang.js';
import * as saveBackup from './engine/saveBackup.js';
import * as savesScreen from './engine/savesScreen.js';
import './chapters/chapter2/art.js';
import './chapters/chapter3/art.js';
import './chapters/chapter4/art.js';
import './chapters/chapter5/art.js';
import './chapters/chapter6/art.js';
import './chapters/chapter7/art.js';
import './chapters/chapter1/story.js';
import './chapters/chapter2/story.js';
import './chapters/chapter3/story.js';
import './chapters/chapter4/story.js';
import './chapters/chapter5/story.js';
import './chapters/chapter6/story.js';
import './chapters/chapter7/story.js';
import * as view3d from './view3d/view3d.js';
import * as main from './engine/main.js';
import { mountTouchControls } from './engine/touch.js';

export const { canvas } = core;
export const { startGame, stopGame } = main;
export { mountTouchControls };

/* In development, every engine name is also readable from the console as a global (Story, World, DUELS, update...),
   the way it was before the engine became modules, so the scripts in tools/ keep working. The getters read the
   modules live, so REGIONS, DUELS and CHAPTER follow Chapters.load. */
if (import.meta.env.DEV) {
  for (const mod of [
    core,
    paint,
    fighter,
    duel,
    world,
    ui,
    script,
    mini,
    field,
    standoff,
    kit,
    settings,
    difficulty,
    gamepad,
    settingsMenu,
    lang,
    saveBackup,
    savesScreen,
    view3d,
    main,
  ]) {
    for (const name of Object.keys(mod)) {
      if (name in window) continue;
      Object.defineProperty(window, name, { get: () => mod[name], configurable: true });
    }
  }
  // the backup functions are also grouped, as main.js and the console docs call them: SaveBackup.listBackups()
  Object.defineProperty(window, 'SaveBackup', { get: () => saveBackup, configurable: true });
}
