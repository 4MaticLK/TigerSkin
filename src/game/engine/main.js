import {
  H,
  Music,
  W,
  bindInput,
  clearFrameInput,
  click,
  ctx,
  canvas,
  hit,
  hintLine,
  inBox,
  panel,
  pressed,
  sfx,
  text,
} from './core.js';
import { Duel } from './duel.js';
import { pollGamepad, setPadContext } from './gamepad.js';
import { pollTouch, setTouchContext } from './touch.js';
import { Field } from './field.js';
import { Kit, KitUI } from './kit.js';
import { animate, drawFighter, makeFighter } from './fighter.js';
import { Mini } from './mini.js';
import { drawLeaves, finishFrame, makeLeaves, updateLeaves } from './paint.js';
import { CHAPTER, Chapters, Script, Story } from './script.js';
import * as SaveBackup from './saveBackup.js';
import { Card, Dialog, Fade, Overlay, Shairi, Stage, Toast, bg } from './ui.js';
import { SavesScreen } from './savesScreen.js';
import { World } from './world.js';
import { TitleTheatre, canShow3D } from '../view3d/theatre.js';
import { View3D } from '../view3d/view3d.js';
import { Lang, tr } from './lang.js';
import { SettingsMenu } from './settingsMenu.js';
/* The title screen, the main loop, and who gets to update and draw each frame. */

/* The title screen shows the chapter your journey is in. Its menu: Continue, New game, and Chapters (replay any
   chapter you have reached from its beginning). Choices that would replace your place ask first. */
export const Game = {
  mode: 'title',
  t: 0,
  sel: 0,
  demo: null, // the fighters who stand on the title screen
  theatre: null, // the TitleTheatre that shows them in 3D, or null when the browser has no 3D
  menu: 'main',
  confirm: null,
  settingsOpen: false, // true while the settings screen is over the title
  saved: null,
  // show the title for the saved chapter (or the first), and remember the save for the menu
  look() {
    this.saved = Story.readSave();
    Chapters.load(this.saved ? this.saved.chapter : 1);
    this.demo = CHAPTER.demo.map(pose => makeFighter({ pose: pose.state, ...pose }));
    if (this.theatre) this.theatre.close();
    const petals = { leaves: 24, leafCol: CHAPTER.titleLeaf };
    this.theatre = canShow3D() ? new TitleTheatre(CHAPTER.titleBg, petals) : null;
    if (this.theatre) this.theatre.play(this.demo, 0);
  },
  toTitle() {
    this.mode = 'title';
    this.t = 0;
    this.sel = 0;
    this.menu = 'main';
    this.confirm = null;
    this.settingsOpen = false;
    Script.stop();
    Mini.cur = null;
    Dialog.cur = null;
    Card.cur = null;
    Shairi.cur = null;
    Stage.close();
    Overlay.mode = null;
    World.region = null;
    Story.pending = null;
    Toast.list = [];
    Fade.a = 0;
    Fade.to(0);
    Music.set('court');
    this.look();
  },
};
// made when the game starts (see startGame), once every module and chapter has loaded
let titleLeaves = null;

export function titleOptions() {
  const save = Game.saved;
  if (Game.menu === 'chapters') {
    const opts = [];
    for (let n = 1; n <= Chapters.count; n++) {
      const open = !!save && (save.reached || [save.chapter]).includes(n);
      opts.push({
        label: open ? Chapters.list[n].CHAPTER.title : `Chapter ${n}: not reached yet`,
        open,
        go: () => askReplay(n),
      });
    }
    opts.push({
      label: 'Back',
      open: true,
      go: () => {
        Game.menu = 'main';
        Game.sel = 0;
      },
    });
    return opts;
  }
  const settings = { label: 'Settings', open: true, go: openSettings };
  if (!save) {
    const options = [{ label: 'New game', open: true, go: () => Story.newGame() }];
    if (hasBackups()) options.push(savesOption());
    options.push(settings);
    return options;
  }
  return [
    { label: 'Continue', open: true, go: () => Story.continueGame() },
    {
      label: 'New game',
      open: true,
      go: () => {
        Game.confirm = {
          text: 'Start a new journey? Your saved one will be replaced.',
          yes: () => Story.newGame(),
        };
      },
    },
    {
      label: 'Chapters',
      open: true,
      go: () => {
        Game.menu = 'chapters';
        Game.sel = 0;
      },
    },
    savesOption(),
    settings,
  ];
}
// the title entry that opens the Saves screen; when it closes the title looks at the save again
function savesOption() {
  return {
    label: 'Saves',
    open: true,
    go: () => SavesScreen.open(() => Game.look()),
  };
}
function hasBackups() {
  return SaveBackup.listBackups().length > 0;
}
function openSettings() {
  Game.settingsOpen = true;
  SettingsMenu.open();
}
export function askReplay(n) {
  const save = Game.saved;
  const here = save.chapter;
  const text =
    n === here
      ? `Start Chapter ${n} again from its beginning?`
      : n < here
        ? `Go back to the start of Chapter ${n}? Your place in Chapter ${here} will be lost.`
        : `Go to the start of Chapter ${n}? Your place in Chapter ${here} will be lost.`;
  Game.confirm = { text, yes: () => Story.replayChapter(n, save) };
}
export function titleY0(n) {
  return Math.min(520, 610 - (n - 1) * 52);
}
export function updateTitle(dt) {
  for (const f of Game.demo) animate(f, dt);
  updateLeaves(titleLeaves, 0.7, dt, Game.t);
  if (Game.theatre) Game.theatre.play(Game.demo, dt);
  if (SavesScreen.active) {
    SavesScreen.update();
    return;
  }
  if (pressed('m')) Music.toggle();
  if (pressed('g') || inBox(click, W - 210, 20, 190, 44)) {
    Lang.toggle();
    sfx('select');
    return;
  }
  if (!Music.mood) Music.set('court');
  if (Game.settingsOpen) {
    if (SettingsMenu.update()) Game.settingsOpen = false;
    return;
  }
  if (Game.confirm) {
    if (pressed('y', 'enter')) {
      sfx('ui');
      const f = Game.confirm.yes;
      Game.confirm = null;
      f();
    } else if (pressed('n', 'escape') || click) {
      Game.confirm = null;
    }
    return;
  }
  const opts = titleOptions();
  const y0 = titleY0(opts.length);
  Game.sel = Math.min(Game.sel, opts.length - 1);
  if (pressed('arrowup', 'w')) {
    Game.sel = (Game.sel + opts.length - 1) % opts.length;
    sfx('select');
  }
  if (pressed('arrowdown', 's')) {
    Game.sel = (Game.sel + 1) % opts.length;
    sfx('select');
  }
  if (Game.menu === 'chapters' && pressed('escape')) {
    Game.menu = 'main';
    Game.sel = 0;
    return;
  }
  let pick = null;
  opts.forEach((option, i) => {
    if (inBox(click, W / 2 - 230, y0 + i * 52 - 22, 460, 44)) pick = i;
  });
  if (pick == null && pressed('enter', ' ')) pick = Game.sel;
  if (pick != null && opts[pick].open) {
    sfx('ui');
    Game.sel = pick;
    opts[pick].go();
  }
}
// a soft shadow under the words at the top, as in 3D a bright sky is behind them
function shadeBehindTitle() {
  const shade = ctx.createRadialGradient(W / 2, 400, 60, W / 2, 400, 640);
  shade.addColorStop(0, 'rgba(20,10,6,0.5)');
  shade.addColorStop(1, 'rgba(20,10,6,0)');
  ctx.save();
  ctx.scale(1, 0.45); // wider than it is tall
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H / 0.45);
  ctx.restore();
}
export function renderTitle() {
  if (Game.theatre) {
    Game.theatre.render();
    shadeBehindTitle();
  } else {
    ctx.drawImage(bg(CHAPTER.titleBg), 0, 0);
    for (const f of Game.demo) drawFighter(f);
    drawLeaves(titleLeaves, CHAPTER.titleLeaf || '#e0893a');
  }
  finishFrame();
  const a = Math.min(1, Game.t / 1.2);
  ctx.globalAlpha = a;
  text("Tiger's Skin", W / 2, 140, 86, '#f6e2b0', 'center', true, '600');
  text(
    "After Shota Rustaveli's The Knight in the Panther's Skin",
    W / 2,
    206,
    21,
    '#d8c4a0',
    'center',
    true,
  );
  if (Game.saved) {
    text('Your journey: ' + tr(CHAPTER.title), W / 2, 246, 22, '#ecd9b6', 'center', true);
  }
  const opts = titleOptions();
  const y0 = titleY0(opts.length);
  opts.forEach((option, i) => {
    const y = y0 + i * 52;
    const sel = i === Game.sel && !Game.confirm;
    if (sel) {
      ctx.fillStyle = 'rgba(18,10,6,0.6)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 230, y - 22, 460, 44, 12);
      ctx.fill();
    }
    text(
      option.label,
      W / 2,
      y,
      Game.menu === 'chapters' ? 23 : 26,
      !option.open ? '#8a7a64' : sel ? '#ffe2a0' : '#d8c8a8',
      'center',
      true,
    );
  });
  text(
    Game.menu === 'chapters'
      ? hintLine("Enter to play from that chapter's beginning     Esc  back")
      : hintLine('Enter to choose     M  music on/off'),
    W / 2,
    688,
    17,
    '#c8b090',
    'center',
    true,
  );
  // the other language, as a button: click it or press G
  ctx.fillStyle = 'rgba(18,10,6,0.55)';
  ctx.beginPath();
  ctx.roundRect(W - 210, 20, 190, 44, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(`G   ${Lang.other}`, W - 115, 42, 19, '#ffe2a0', 'center', true);
  ctx.globalAlpha = 1;
  if (SavesScreen.active) SavesScreen.render();
  if (Game.settingsOpen) {
    ctx.fillStyle = 'rgba(10,6,4,0.65)';
    ctx.fillRect(0, 0, W, H);
    SettingsMenu.render();
  }
  if (Game.confirm) {
    ctx.fillStyle = 'rgba(10,6,4,0.6)';
    ctx.fillRect(0, 0, W, H);
    panel(200, 290, 880, 150, 0.9);
    text(Game.confirm.text, W / 2, 345, 22, '#f0e2c6', 'center', true);
    text(hintLine('Y  yes      N  no'), W / 2, 395, 20, '#d9a441', 'center', true);
  }
}

export function update(dt) {
  Game.t += dt;
  Music.update(dt);
  Toast.update(dt);
  Fade.update(dt);
  if (Game.mode === 'title') {
    updateTitle(dt);
    return;
  }
  // a chapter's last scene has finished: the story carries straight on into the next chapter
  if (Story.pending != null && !Script.active) {
    Story.beginPending();
    return;
  }
  if (KitUI.mode) {
    KitUI.update(dt);
    return;
  }
  if (Overlay.mode === 'pause' && hit['i'] && !Overlay.confirmRestart) {
    Overlay.mode = null;
    KitUI.open('gear');
    return;
  }
  if (Overlay.mode) {
    Overlay.update();
    return;
  }
  const busy = Script.active || !!Dialog.cur || !!Card.cur || !!Shairi.cur;
  if (!Duel.active) {
    if (hit['escape'] && !Shairi.cur) {
      Overlay.open('pause');
      return;
    }
    if (hit['q'] && !busy) {
      Overlay.open('ledger');
      return;
    }
    if ((hit['i'] || hit['tab']) && !busy && !Mini.cur && World.region) {
      KitUI.open('gear');
      return;
    }
  }
  if (Mini.cur) {
    Mini.update(dt);
  } else if (Duel.active) {
    Duel.update(dt);
  } else if (Stage.active) {
    Stage.update(dt);
  } else if (World.region) {
    const control = !busy && Fade.a < 0.5;
    World.update(dt, control);
    Field.update(dt, control && !Script.active);
    if (control) {
      if (hit['e'] && World.near) Story.interact(World.near);
      else Story.checkTriggers();
    }
  }
  Card.update(dt);
  Dialog.update(dt);
  Shairi.update(dt);
  Script.update(dt);
  View3D.keepPreparing();
}
export function render() {
  if (Game.mode === 'title') {
    renderTitle();
    Fade.render();
    Toast.render();
    return;
  }
  if (Mini.cur) {
    Mini.render();
  } else if (Duel.active) {
    Duel.render();
  } else if (Stage.active) {
    Stage.render();
  } else if (World.region) {
    World.render();
    const busy = Script.active || !!Dialog.cur || !!Card.cur || !!Shairi.cur;
    if (!busy && Fade.a < 0.5) World.renderHUD(Story.objective(), Story.side(), true);
  } else {
    ctx.fillStyle = '#140c08';
    ctx.fillRect(0, 0, W, H);
  }
  Fade.render();
  Card.render();
  Dialog.render();
  Shairi.render();
  Overlay.render();
  KitUI.render();
  Toast.render();
}

/* The main loop. The React component <GameCanvas> starts it when the canvas is on the page and stops it when the
   canvas goes away. Loop.update and Loop.render can be swapped out by dev tools (tools/lineup.js). */
export const Loop = { update, render };
let last = 0;
let rafId = 0;
let unbindInput = null;
function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - last) / 1000);
  last = timestamp;
  try {
    pollGamepad();
    pollTouch();
    Loop.update(dt);
    Loop.render();
  } catch (err) {
    console.error(err);
  }
  clearFrameInput();
  rafId = requestAnimationFrame(frame);
}
// where the player is, for what the buttons of a game controller do (gamepad.js)
function padContext() {
  if (Game.mode === 'title' || KitUI.mode) return 'menu';
  if (Overlay.mode === 'pause' && !SavesScreen.active) return 'pause';
  if (Overlay.mode) return 'menu';
  if (Shairi.cur) return 'puzzle';
  if (Duel.active) return Duel.isAskingMercy ? 'mercy' : 'action';
  if (Mini.cur) return 'action';
  return 'map';
}
setPadContext(padContext);
// where the player is, for which buttons a touch screen shows (touch.js); a tap moves dialogue on, so it has none
function touchContext() {
  if (Game.mode === 'title') return 'title';
  if (Overlay.mode === 'pause' && !SavesScreen.active) return 'pause';
  if (KitUI.mode || Overlay.mode) return 'menu';
  if (Shairi.cur) return 'puzzle';
  if (Dialog.cur || Card.cur) return 'dialogue';
  if (Duel.active) return Duel.isAskingMercy ? 'mercy' : 'duel';
  if (Mini.cur) return 'mini';
  if (Script.active || Stage.active) return 'scene';
  return 'map';
}
setTouchContext(touchContext);
let started = false;
export function startGame() {
  if (rafId) return;
  if (!started) {
    started = true;
    Game.look();
    titleLeaves = makeLeaves(28);
    // for testing from the console
    window.TS = {
      Game,
      World,
      Field,
      Kit,
      KitUI,
      Story,
      Script,
      Duel,
      Dialog,
      Card,
      Stage,
      Shairi,
      Overlay,
      Fade,
      Chapters,
      Mini,
      Loop,
      SaveBackup,
    };
  }
  unbindInput = bindInput();
  last = performance.now();
  rafId = requestAnimationFrame(frame);
  canvas.focus();
}
export function stopGame() {
  cancelAnimationFrame(rafId);
  rafId = 0;
  if (unbindInput) {
    unbindInput();
    unbindInput = null;
  }
}
