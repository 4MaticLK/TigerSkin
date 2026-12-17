/* Game controllers. A pad is read once a frame (pollGamepad, from the game loop) and presses the same keys as the
   keyboard, so every part of the game works with it and none of them knows. What a button presses depends on where
   the player is (the context): A talks on the map and dodges in a duel. main.js says which context it is (setPadContext).
   The on-screen hints name the pad's buttons while it was the last thing used (registerHintSource in core.js).

   The layout, for a standard pad (Xbox names; PlayStation's Cross, Circle, Square and Triangle are A, B, X and Y):
     stick and D-pad   WASD: walk, ride, choose, aim, move in a duel
     map               A talk / leap on nothing, B horse (get on, off, whistle), X spur, Y leap, LT or RT creep or gallop,
                       LB oath ledger, RB gear, Start pause
     menus             A choose (and yes), B back (and no), RB gear, LB music, X restart chapter, Y language
     pause menu        the menu's buttons, and LT settings, RT saves (the stick does nothing there: down is S, which
                       would open the saves)
     duels, mini-games A dodge / jump / loose / continue, X high cut, Y low cut, B or LB or RB or LT parry (tap) and
                       block (hold), Start pause
     mercy after a win X finish him, Y spare him
     verse puzzles     A, B, X, Y pick lines 1 to 4 (A also turns the page)

   touch.js does the same for a touch screen, and borrows the stick and the repeating of directions from here. */
import { lastInput, pressKey, registerHintSource, releaseKey, repeatKey } from './core.js';

const DEAD_ZONE = 0.3; // of the stick's full travel, which is 1
const DIAGONAL_RATIO = 0.41; // the weaker way counts when it is this share of the stronger: 22.5 degrees off an axis
const TRIGGER_PRESSED = 0.5; // of a trigger's full pull, which is 1
const REPEAT_DELAY = 0.4; // seconds a direction is held in a menu before it repeats
const REPEAT_EVERY = 0.15; // seconds between repeats

// the buttons of a standard pad, by the name used here and the place in pad.buttons
const BUTTON_INDEX = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  lb: 4,
  rb: 5,
  lt: 6,
  rt: 7,
  back: 8,
  start: 9,
};
const DIRECTION_INDEX = { w: 12, s: 13, a: 14, d: 15 }; // the D-pad
const DIRECTION_KEYS = ['w', 'a', 's', 'd'];

// what each button presses in the menus, as key names (' ' is Space)
const MENU_BUTTONS = {
  a: ['enter', 'e', 'y'],
  b: ['escape', 'backspace', 'n'],
  x: ['r'],
  y: ['g'],
  lb: ['m'],
  rb: ['i'],
  start: ['escape'],
  back: ['tab'],
};

// what each button presses in each context
const LAYOUTS = {
  map: {
    a: ['enter', 'e'],
    b: ['h'],
    x: ['f'],
    y: [' '],
    lb: ['q'],
    rb: ['i'],
    lt: ['shift'],
    rt: ['shift'],
    start: ['escape'],
    back: ['i'],
  },
  menu: MENU_BUTTONS,
  // the pause menu opens Settings with O and Saves with S, and the triggers are free there
  pause: { ...MENU_BUTTONS, lt: ['o'], rt: ['s'] },
  action: {
    a: ['enter', 'e', ' '],
    b: ['l'],
    x: ['j'],
    y: ['k'],
    lb: ['l'],
    rb: ['l'],
    lt: ['l'],
    start: ['escape'],
  },
  mercy: {
    a: ['enter', 'e'],
    x: ['f'],
    y: ['s'],
    start: ['escape'],
  },
  puzzle: {
    a: ['1', 'enter', 'e'],
    b: ['2'],
    x: ['3'],
    y: ['4'],
    start: ['escape'],
  },
};

// keys that show as a button in a hint although no button presses them (S is Slide, which Y does with K)
const EXTRA_NAMES = {
  action: { s: 'Y' },
};
const STICK_NAMES = { w: 'Stick ↑', a: 'Stick ←', s: 'Stick ↓', d: 'Stick →' };
const BUTTON_ORDER = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'start', 'back'];
const BUTTON_TITLES = {
  a: 'A',
  b: 'B',
  x: 'X',
  y: 'Y',
  lb: 'LB',
  rb: 'RB',
  lt: 'LT',
  rt: 'RT',
  start: 'Start',
  back: 'View',
};

let readContext = () => 'map';
// main.js gives the game's way to say where the player is: 'map', 'menu', 'pause', 'action', 'mercy' or 'puzzle'
export function setPadContext(contextOf) {
  readContext = contextOf;
}

/* ---------- hints ---------- */
const KEY_ALIASES = { space: ' ', esc: 'escape' };
// the name of the button that presses a key (as the hints write it: 'Enter', 'Space', 'J') in a context, or null
function buttonNameFor(word, context) {
  if (word.toLowerCase() === 'q or esc') return buttonNameFor('Esc', context);
  const lower = word.toLowerCase();
  const key = KEY_ALIASES[lower] || lower;
  const layout = LAYOUTS[context] || LAYOUTS.map;
  const button = BUTTON_ORDER.find(name => (layout[name] || []).includes(key));
  if (button) return BUTTON_TITLES[button];
  const extra = EXTRA_NAMES[context] || {};
  return extra[key] || STICK_NAMES[key] || null;
}
registerHintSource('pad', {
  stickLabel: 'Stick',
  labelFor: buttonNameFor,
  context: () => readContext(),
});

/* ---------- reading the pad ---------- */
const held = new Set(); // keys this module is holding down
const latched = {}; // button name -> the keys it pressed when it went down, so a change of context cannot strand them
const heldFor = {}; // key -> seconds a direction has been held, for repeating in menus (repeatDirections)
let lastTime = 0;

function findPad() {
  if (!navigator.getGamepads) return null;
  const pads = Array.from(navigator.getGamepads()).filter(pad => pad && pad.connected);
  return pads.find(pad => pad.mapping === 'standard') || pads[0] || null;
}

function isButtonDown(button) {
  if (!button) return false;
  return button.pressed || button.value > TRIGGER_PRESSED;
}

/* The stick as keys: eight ways, so a stick pushed nearly along one way gives that way alone. x and y run from -1 to 1
   (y is down); touch.js passes its thumb stick the same way. */
export function stickKeys(x, y) {
  const wanted = [];
  if (Math.hypot(x, y) < DEAD_ZONE) return wanted;
  const across = Math.abs(x);
  const along = Math.abs(y);
  if (across > along * DIAGONAL_RATIO) wanted.push(x < 0 ? 'a' : 'd');
  if (along > across * DIAGONAL_RATIO) wanted.push(y < 0 ? 'w' : 's');
  return wanted;
}

function directionKeys(pad) {
  const wanted = stickKeys(pad.axes[0] || 0, pad.axes[1] || 0);
  for (const key of DIRECTION_KEYS) {
    if (isButtonDown(pad.buttons[DIRECTION_INDEX[key]])) wanted.push(key);
  }
  return wanted;
}

function buttonKeys(pad, layout) {
  const wanted = [];
  for (const name in BUTTON_INDEX) {
    if (!isButtonDown(pad.buttons[BUTTON_INDEX[name]])) {
      delete latched[name];
      continue;
    }
    if (!latched[name]) latched[name] = layout[name] || [];
    wanted.push(...latched[name]);
  }
  return wanted;
}

function releaseAll() {
  for (const key of held) releaseKey(key);
  held.clear();
  for (const name in latched) delete latched[name];
  for (const key in heldFor) delete heldFor[key];
}

/* In a menu a direction held down moves on again and again, as a held key does when it repeats. wanted: the keys held
   now; heldFor: the caller's own record of how long each has been held, in seconds. */
export function repeatDirections(wanted, heldFor, dt) {
  for (const key of DIRECTION_KEYS) {
    if (!wanted.has(key)) {
      delete heldFor[key];
      continue;
    }
    const before = heldFor[key] || 0;
    const after = before + dt;
    heldFor[key] = after;
    const isRepeat =
      after > REPEAT_DELAY && Math.floor(after / REPEAT_EVERY) > Math.floor(before / REPEAT_EVERY);
    if (isRepeat) repeatKey(key);
  }
}

// call once a frame, before the game reads its keys
export function pollGamepad() {
  const now = performance.now();
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  const pad = findPad();
  if (!pad) {
    if (held.size) releaseAll();
    return;
  }
  const context = readContext();
  const layout = LAYOUTS[context] || LAYOUTS.map;
  // the pause menu has no use for directions, and S (down) would open the saves
  const directions = context === 'pause' ? [] : directionKeys(pad);
  const wanted = new Set([...directions, ...buttonKeys(pad, layout)]);
  let isNewPress = false;
  for (const key of wanted) {
    if (held.has(key)) continue;
    pressKey(key);
    held.add(key);
    isNewPress = true;
  }
  for (const key of held) {
    if (wanted.has(key)) continue;
    releaseKey(key);
    held.delete(key);
  }
  if (isNewPress) lastInput.source = 'pad';
  if (context === 'menu' || context === 'puzzle') repeatDirections(wanted, heldFor, dt);
}

// the window lost focus: core.js has let go of every key, so this module must press them again if they are held
addEventListener('blur', () => held.clear());
