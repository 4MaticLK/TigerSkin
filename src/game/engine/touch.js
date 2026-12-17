/* Playing on a phone or a tablet. The touch layer lies over the whole window and turns fingers into the same keys as
   the keyboard (pressKey and releaseKey in core.js), so no other part of the game needs to know about it:
     left thumb    a stick that appears where the thumb lands in the left half of the window: WASD
     right thumb   a few big buttons, which change with where the player is (the context, from main.js)
     a top corner  small buttons: pause, gear, ledger; in the pause menu music, language, restart, settings and saves
     a tap         anywhere else is a click where the finger was, so dialogue moves on, and rows, choices, verse lines
                   and the mercy buttons are chosen by tapping them
   The layer shows only on a touch screen: from the start where the main pointer is a finger (pointer: coarse), or
   from the first touch. A key or the mouse hides it again. The on-screen hints name the touch buttons while a finger
   was the last thing used (registerHintSource in core.js). */
import { audio, lastInput, pressKey, registerHintSource, releaseKey, tapAt } from './core.js';
import { repeatDirections, stickKeys } from './gamepad.js';
import { Lang, tr } from './lang.js';
import { World } from './world.js';

const STICK_RADIUS = 60; // CSS pixels the thumb moves from where it landed to push the stick all the way
const TAP_SLOP = 12; // CSS pixels a finger may slide and still count as a tap, not a push of the stick
const TAP_TIME = 300; // milliseconds a touch may last and still count as a tap

/* ---------- the buttons ---------- */
/* Each button: label (a word, or a function giving one, put through tr), note (a smaller word under it, optional) and
   keys (the keys it holds down while the finger is on it; ' ' is Space). */
const BUTTONS = {
  talk: { label: 'Talk', keys: ['e', 'enter'] },
  horse: { label: 'Horse', keys: ['h'] },
  spur: { label: 'Spur', keys: ['f'] },
  leap: { label: 'Leap', keys: [' '] },
  creep: {
    label: () => (World.player?.mounted ? 'Gallop' : 'Creep'),
    note: 'hold',
    keys: ['shift'],
  },
  high: { label: 'High', keys: ['j'] },
  low: { label: 'Low', keys: ['k'] },
  parry: { label: 'Parry', note: 'hold: block', keys: ['l'] },
  dodge: { label: 'Dodge', keys: [' '] },
  finish: { label: 'Finish', keys: ['f'] },
  spare: { label: 'Spare', keys: ['s'] },
  act: { label: 'Act', keys: [' ', 'j', 'enter'] },
  ok: { label: 'OK', keys: ['enter', 'e', 'y'] },
  back: { label: 'Back', keys: ['escape', 'backspace', 'n'] },
  pause: { label: 'Pause', keys: ['escape'] },
  gear: { label: 'Gear', keys: ['i'] },
  ledger: { label: 'Ledger', keys: ['q'] },
  music: { label: 'Music', keys: ['m'] },
  language: { label: 'Language', keys: ['g'] },
  restart: { label: 'Restart', keys: ['r'] },
  settings: { label: 'Settings', keys: ['o'] },
  saves: { label: 'Saves', keys: ['s'] },
};

/* What shows in each context. main.js says which context it is (setTouchContext). big: the right thumb's buttons, the
   first one the largest, in the bottom right corner; corner: the small ones in the top right corner; stick: whether
   the left thumb gets a stick. Where there are no big buttons, the whole screen is for tapping. */
const LAYOUTS = {
  map: {
    big: ['talk', 'horse', 'leap', 'spur', 'creep'],
    corner: ['pause', 'gear', 'ledger'],
    stick: true,
  },
  duel: { big: ['dodge', 'high', 'parry', 'low'], corner: [], stick: true },
  mercy: { big: ['finish', 'spare'], corner: [], stick: false },
  mini: { big: ['act'], corner: ['pause'], stick: true },
  title: { big: ['ok', 'back'], corner: ['music'], stick: true },
  // no stick: pushed down it presses S, which opens the saves
  pause: {
    big: ['ok', 'back'],
    corner: ['restart', 'ledger', 'gear', 'music', 'language', 'settings', 'saves'],
    stick: false,
  },
  menu: { big: ['ok', 'back'], corner: [], stick: true },
  dialogue: { big: [], corner: ['pause'], stick: true },
  scene: { big: [], corner: ['pause'], stick: false },
  puzzle: { big: [], corner: [], stick: false },
};
// the contexts a game controller uses (gamepad.js), which the hints are asked about, as the touch contexts closest
const PAD_CONTEXTS = { action: ['duel', 'mini'], menu: ['pause', 'title', 'menu'], map: ['map'] };
const MENU_CONTEXTS = ['title', 'pause', 'menu'];

let readContext = () => 'map';
// main.js gives the game's way to say where the player is: one of the keys of LAYOUTS
export function setTouchContext(contextOf) {
  readContext = contextOf;
}

/* ---------- hints ---------- */
const KEY_ALIASES = { space: ' ', esc: 'escape' };
const STICK_NAMES = { w: 'Stick ↑', a: 'Stick ←', s: 'Stick ↓', d: 'Stick →' };
const TAP_KEYS = ['enter', ' ', 'e']; // where there are no buttons, a tap does what these do

function labelText(button) {
  return typeof button.label === 'function' ? button.label() : button.label;
}

// the name of the touch button that presses a key (as the hints write it: 'Enter', 'Space', 'J') in a context, or null
function buttonNameFor(word, context) {
  const lower = word.toLowerCase();
  if (lower === 'q or esc') return buttonNameFor('Esc', context);
  const key = KEY_ALIASES[lower] || lower;
  const contexts = PAD_CONTEXTS[context] || [context];
  for (const name of contexts) {
    const layout = LAYOUTS[name] || LAYOUTS.map;
    const found = [...layout.big, ...layout.corner].find(id => BUTTONS[id].keys.includes(key));
    if (found) return labelText(BUTTONS[found]);
    if (!layout.big.length && TAP_KEYS.includes(key)) return 'Tap';
  }
  return STICK_NAMES[key] || null;
}
registerHintSource('touch', {
  stickLabel: 'Stick',
  labelFor: buttonNameFor,
  context: () => readContext(),
});

/* ---------- the layer on the page ---------- */
const page = {}; // the elements of the layer: root, stick, knob, big, corner, notice
let shownContext = null; // the context whose buttons are on the page
let shownLanguage = null; // and the language their words are in
let isShown = false;
let askedFullscreen = false;

function makeElement(className, parent) {
  const element = document.createElement('div');
  element.className = className;
  parent.appendChild(element);
  return element;
}

function makeButton(id, className, parent) {
  const button = BUTTONS[id];
  const element = makeElement(className, parent);
  element.dataset.button = id;
  const label = makeElement('touch-label', element);
  label.textContent = tr(labelText(button));
  if (button.note) makeElement('touch-note', element).textContent = tr(button.note);
  return element;
}

function showButtons(context) {
  const layout = LAYOUTS[context] || LAYOUTS.map;
  page.big.replaceChildren();
  page.corner.replaceChildren();
  layout.big.forEach((id, i) => makeButton(id, `touch-button touch-big touch-slot${i}`, page.big));
  layout.corner.forEach(id => makeButton(id, 'touch-button touch-small', page.corner));
  shownContext = context;
  shownLanguage = Lang.cur;
}

// the words that change while the buttons stay, such as Creep, which is Gallop on horseback
function refreshLabels() {
  for (const element of page.root.querySelectorAll('[data-button]')) {
    const words = tr(labelText(BUTTONS[element.dataset.button]));
    const label = element.firstChild;
    if (label.textContent !== words) label.textContent = words;
  }
}

function setShown(shown) {
  isShown = shown;
  page.root.hidden = !shown;
  if (!shown) letGoOfEverything();
}

/* Puts the layer on the page (GameCanvas.jsx calls it); returns a function that takes it away. */
export function mountTouchControls() {
  page.root = makeElement('touch-layer', document.body);
  page.stick = makeElement('touch-stick', page.root);
  page.knob = makeElement('touch-knob', page.stick);
  page.big = makeElement('touch-big-buttons', page.root);
  page.corner = makeElement('touch-corner-buttons', page.root);
  page.notice = makeElement('touch-turn-notice', page.root);
  page.notice.textContent = tr('Turn your phone sideways');
  shownContext = null;
  setShown(matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches);
  if (isShown) lastInput.source = 'touch';
  addEventListener('pointerdown', onPointerDown, { capture: true });
  addEventListener('pointermove', onPointerMove, { capture: true });
  addEventListener('pointerup', onPointerUp, { capture: true });
  addEventListener('pointercancel', onPointerUp, { capture: true });
  addEventListener('contextmenu', onContextMenu, { capture: true });
  addEventListener('blur', letGoOfEverything);
  return () => {
    removeEventListener('pointerdown', onPointerDown, { capture: true });
    removeEventListener('pointermove', onPointerMove, { capture: true });
    removeEventListener('pointerup', onPointerUp, { capture: true });
    removeEventListener('pointercancel', onPointerUp, { capture: true });
    removeEventListener('contextmenu', onContextMenu, { capture: true });
    removeEventListener('blur', letGoOfEverything);
    letGoOfEverything();
    page.root.remove();
  };
}

/* ---------- fingers ---------- */
/* Every finger on the glass, by its pointerId: { kind, keys, x, y, startX, startY, time }. kind is 'button' (keys: the
   keys it holds), 'stick' (x, y: where it landed) or 'maybe' (in the left half, not yet a tap nor a push of the
   stick). */
const fingers = new Map();
const stickHeld = new Set(); // the direction keys the stick holds down
const stickHeldFor = {}; // key -> seconds the stick has held a direction, for repeating in menus

function onPointerDown(event) {
  if (event.pointerType !== 'touch') {
    // a mouse on a touch screen laptop: the layer goes, and the click reaches the canvas as usual
    if (isShown && event.pointerType === 'mouse') setShown(false);
    return;
  }
  event.preventDefault(); // no mouse events made up from the touch, so the canvas does not see it twice
  if (!isShown) setShown(true);
  lastInput.source = 'touch';
  audio();
  const element = event.target.closest?.('[data-button]');
  if (element) {
    pressButton(event, element);
    return;
  }
  const layout = LAYOUTS[readContext()] || LAYOUTS.map;
  if (layout.stick && event.clientX < innerWidth / 2) {
    fingers.set(event.pointerId, {
      kind: 'maybe',
      startX: event.clientX,
      startY: event.clientY,
      time: performance.now(),
    });
    return;
  }
  tapAt(event);
}

function pressButton(event, element) {
  const keys = BUTTONS[element.dataset.button].keys;
  for (const key of keys) pressKey(key);
  element.classList.add('touch-pressed');
  fingers.set(event.pointerId, { kind: 'button', keys, element });
}

function onPointerMove(event) {
  const finger = fingers.get(event.pointerId);
  if (!finger || finger.kind === 'button') return;
  const dx = event.clientX - finger.startX;
  const dy = event.clientY - finger.startY;
  if (finger.kind === 'maybe' && Math.hypot(dx, dy) > TAP_SLOP) {
    finger.kind = 'stick';
    placeStick(finger.startX, finger.startY);
  }
  if (finger.kind === 'stick') moveStick(dx, dy);
}

function onPointerUp(event) {
  const finger = fingers.get(event.pointerId);
  if (!finger) return;
  fingers.delete(event.pointerId);
  if (finger.kind === 'button') {
    letGoOfButton(finger);
  } else if (finger.kind === 'stick') {
    centreStick();
  } else if (performance.now() - finger.time < TAP_TIME) {
    tapAt({ clientX: finger.startX, clientY: finger.startY });
  }
  if (event.type === 'pointerup') askForFullscreen();
}

function letGoOfButton(finger) {
  for (const key of finger.keys) releaseKey(key);
  finger.element.classList.remove('touch-pressed');
}

// the long press of a finger would open the browser's menu over the game
function onContextMenu(event) {
  if (isShown) event.preventDefault();
}

function letGoOfEverything() {
  for (const finger of fingers.values()) {
    if (finger.kind === 'button') letGoOfButton(finger);
  }
  fingers.clear();
  centreStick();
}

/* On the first tap the game asks for the whole screen, turned sideways, where the browser allows it. iPhone's Safari
   has no fullscreen for pages, so there it is skipped. */
function askForFullscreen() {
  if (askedFullscreen) return;
  askedFullscreen = true;
  const root = document.documentElement;
  if (!document.fullscreenEnabled || document.fullscreenElement || !root.requestFullscreen) return;
  root
    .requestFullscreen()
    .then(() => screen.orientation?.lock?.('landscape'))
    .catch(() => {}); // the browser said no, or cannot turn the screen: the game goes on as it is
}

/* ---------- the stick ---------- */
function placeStick(x, y) {
  page.stick.style.left = `${x}px`;
  page.stick.style.top = `${y}px`;
  page.stick.classList.add('touch-stick-on');
}

// dx, dy: CSS pixels from where the thumb landed
function moveStick(dx, dy) {
  const reach = Math.min(1, Math.hypot(dx, dy) / STICK_RADIUS);
  const angle = Math.atan2(dy, dx);
  const x = Math.cos(angle) * reach;
  const y = Math.sin(angle) * reach;
  page.knob.style.transform = `translate(${x * STICK_RADIUS}px, ${y * STICK_RADIUS}px)`;
  holdDirections(stickKeys(x, y));
}

function centreStick() {
  holdDirections([]);
  if (!page.stick) return;
  page.stick.classList.remove('touch-stick-on');
  page.knob.style.transform = '';
}

function holdDirections(keys) {
  for (const key of keys) {
    if (stickHeld.has(key)) continue;
    pressKey(key);
    stickHeld.add(key);
  }
  for (const key of stickHeld) {
    if (keys.includes(key)) continue;
    releaseKey(key);
    stickHeld.delete(key);
  }
}

/* ---------- every frame ---------- */
let lastTime = 0;
// call once a frame, before the game reads its keys
export function pollTouch() {
  const now = performance.now();
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (!page.root) return;
  // a key or a game controller was used: the layer goes until the next touch
  if (isShown && lastInput.source !== 'touch') setShown(false);
  if (!isShown) return;
  const context = readContext();
  if (context !== shownContext || Lang.cur !== shownLanguage) {
    letGoOfButtons();
    showButtons(context);
  }
  refreshLabels();
  if (MENU_CONTEXTS.includes(context)) repeatDirections(stickHeld, stickHeldFor, dt);
}

// the buttons change: the keys they hold are let go of, so none stays down for a button no longer there
function letGoOfButtons() {
  for (const [pointerId, finger] of fingers) {
    if (finger.kind !== 'button') continue;
    letGoOfButton(finger);
    fingers.delete(pointerId);
  }
}
