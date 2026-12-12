/* The pause screen (Esc): the keys for moving and for duels side by side, the keys that work anywhere under them, and
   how to go back. This file only draws it; Overlay in ui.js answers the keys. */
import { Music, W, ctx, drawKeyCaps, keyCapsWidth, panel, text } from './core.js';
import { Lang } from './lang.js';
import { CHAPTER } from './script.js';
import { World } from './world.js';
import { View3D } from '../view3d/view3d.js';

// each row: the keys, drawn as caps, and what they do
const WALKING = {
  title: 'Walking',
  rows: [
    [['WASD'], 'Walk'],
    [['Shift'], 'Creep (hold)'],
  ],
};
const RIDING = {
  title: 'Riding',
  rows: [
    [['WASD'], 'Ride'],
    [['Shift'], 'Gallop (hold)'],
  ],
};
const RIDING_IN_3D = {
  title: 'Riding',
  rows: [
    [['W'], 'Ride on'],
    [['A', 'D'], 'Steer'],
    [['S'], 'Slow down, then back up'],
    [['Shift'], 'Gallop (hold)'],
  ],
};
const DUELS = {
  title: 'Duels',
  rows: [
    [['A', 'D'], 'Move'],
    [['J'], 'High cut'],
    [['K'], 'Low cut'],
    [['L'], 'Parry (tap)'],
    [['L'], 'Block (hold)'],
    [['Space'], 'Dodge'],
  ],
};

// where things go, in pixels
const LEFT = 250;
const RIGHT = 690;
const PANEL = { x: 200, y: 56, w: 880, h: 608 };
const ROW_HEIGHT = 38;
const LABEL_OFFSET = 96; // from the start of a row's keys to its words, so the words line up
const ANYWHERE_COLUMNS = [LEFT, 530, 810];

const CAP_SIZE = 17;
const LABEL_SIZE = 20;
const GOLD = '#d9a441';
const CREAM = '#efe2c8';
const FAINT = '#b8a688';

function movementKeys() {
  if (!World.player.mounted) return WALKING;
  return View3D.isOn ? RIDING_IN_3D : RIDING;
}

function drawKeyRow([keys, label], x, y, labelX) {
  drawKeyCaps(keys, x, y, CAP_SIZE);
  text(label, labelX, y, LABEL_SIZE, CREAM, 'left', true, '', false);
}

function drawKeyList({ title, rows }, x, y) {
  text(title, x, y, 25, GOLD, 'left', true, '600');
  rows.forEach((row, i) => {
    drawKeyRow(row, x, y + 44 + i * ROW_HEIGHT, x + LABEL_OFFSET);
  });
}

function drawRule(y) {
  ctx.strokeStyle = 'rgba(217,164,65,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(LEFT, y);
  ctx.lineTo(W - LEFT, y);
  ctx.stroke();
}

// the keys that do the same thing everywhere, in three columns
function drawAnywhereKeys(y) {
  const rows = [
    [['E'], 'Talk / interact'],
    [['I'], 'Gear'],
    [['Q'], 'Oath ledger'],
    [['M'], Music.on ? 'Music: on' : 'Music: off'],
    [['G'], Lang.other],
    [['R'], 'Restart chapter'],
  ];
  rows.forEach((row, i) => {
    const x = ANYWHERE_COLUMNS[i % 3];
    const labelX = x + keyCapsWidth(row[0], CAP_SIZE) + 14;
    drawKeyRow(row, x, y + Math.floor(i / 3) * 42, labelX);
  });
}

// confirmRestart: true while the game asks whether to start the chapter again
export function drawPauseMenu(confirmRestart) {
  const movement = movementKeys();
  panel(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 0.93);
  text('Paused', W / 2, 108, 42, '#f6e2b0', 'center', true, '600');
  drawRule(146);
  drawKeyList(movement, LEFT, 184);
  drawKeyList(DUELS, RIGHT, 184);
  const belowMovement = 184 + 44 + movement.rows.length * ROW_HEIGHT;
  text('The arrow keys work too', LEFT, belowMovement + 4, 17, FAINT, 'left', true, '', false);
  drawRule(462);
  drawAnywhereKeys(502);
  drawRule(584);
  const question = `Restart ${CHAPTER.short} from the beginning? Y / N`;
  const closing = confirmRestart ? question : 'Esc or Enter to resume';
  text(closing, W / 2, 624, 22, confirmRestart ? '#ff9a7a' : GOLD, 'center', true);
}
