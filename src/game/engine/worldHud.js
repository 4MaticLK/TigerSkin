/* Small things painted over the map while the hero is free to act: the keys at the bottom of the screen, the prompt
   over someone to speak with or a horse to get on, and how much strength the hero's horse has left for spurs. */
import { H, W, ctx, font, hintCaps, hintLine, text } from './core.js';
import { tr } from './lang.js';
import { World } from './world.js';
import { SPUR_COST } from '../view3d/riding.js';
import { Steed } from '../view3d/steed.js';
import { View3D } from '../view3d/view3d.js';

/* ---------- the keys ---------- */
const ANYWHERE = 'E  interact    I  gear    Q  ledger    Esc  pause';
const KEYS = {
  walking: ['WASD  walk    Shift  creep    E  interact    I  gear    Q  ledger    Esc  pause'],
  riding: ['WASD  ride    Shift  gallop    E  interact    I  gear    Q  ledger    Esc  pause'],
  ridingIn3D: [
    'W  ride on    A D  steer    S  rein in    Shift  gallop    F  spur    Space  leap    H  get off',
    ANYWHERE,
  ],
  besideHorse: ['WASD  walk    Shift  creep    H  get on your horse', ANYWHERE],
  awayFromHorse: ['WASD  walk    Shift  creep    H  whistle for your horse', ANYWHERE],
};
const LINE_HEIGHT = 23;

function keysNow() {
  const { player } = World;
  if (player.mounted) return View3D.isOn ? KEYS.ridingIn3D : KEYS.riding;
  if (!Steed.npc) return KEYS.walking;
  return Steed.isNear(player) ? KEYS.besideHorse : KEYS.awayFromHorse;
}

// in the lower left corner, one line or two
export function drawKeyLines() {
  const lines = keysNow().map(line => hintLine(line, 'map'));
  ctx.font = font(15, true);
  const widths = lines.map(line => ctx.measureText(tr(line)).width);
  const height = 7 + lines.length * LINE_HEIGHT;
  const top = H - 16 - height;
  ctx.fillStyle = 'rgba(18,10,6,0.4)';
  ctx.beginPath();
  ctx.roundRect(24, top, Math.max(...widths) + 40, height, 10);
  ctx.fill();
  lines.forEach((line, i) => {
    text(line, 44, top + 15 + i * LINE_HEIGHT, 15, '#efe2c8', 'left');
  });
}

/* ---------- prompts ---------- */
// a key and what it does, centred on a spot of the screen (World.toScreen)
export function drawPrompt(key, label, { x, y }) {
  const [keyName] = hintCaps([key], 'map');
  const words = `${keyName}   ${tr(label)}`;
  ctx.font = font(18, true);
  const width = ctx.measureText(words).width + 30;
  ctx.fillStyle = 'rgba(18,10,6,0.65)';
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - 15, width, 30, 10);
  ctx.fill();
  text(words, x, y, 18, '#fbe9c2', 'center', true);
}

// over the hero's own horse, when he stands near enough to get on
export function drawMountPrompt() {
  const { player } = World;
  if (player.mounted || !Steed.isNear(player)) return;
  const spot = World.toScreen(Steed.npc.x, Steed.npc.y, { pixels: 44, metres: 2.4 });
  if (spot.isInFront) drawPrompt('H', 'Get on your horse', spot);
}

/* ---------- the horse's strength ---------- */
const BAR = { w: 168, h: 9, y: H - 100 };
const STRONG = '#e8b84a';
const SPENT = '#a8604a'; // a part that is not yet enough for a spur

// a bar in as many parts as a rested horse has spurs; shown only while some of its strength is gone
export function drawStrength({ strength }) {
  if (strength > 0.995) return;
  const spurs = Math.round(1 / SPUR_COST);
  const gap = 5;
  const width = (BAR.w - gap * (spurs - 1)) / spurs;
  const left = W / 2 - BAR.w / 2;
  ctx.fillStyle = 'rgba(18,10,6,0.5)';
  ctx.beginPath();
  ctx.roundRect(left - 8, BAR.y - 7, BAR.w + 16, BAR.h + 14, 9);
  ctx.fill();
  for (let i = 0; i < spurs; i++) {
    const share = Math.max(0, Math.min(1, strength * spurs - i));
    const x = left + i * (width + gap);
    ctx.fillStyle = 'rgba(255,240,210,0.16)';
    ctx.fillRect(x, BAR.y, width, BAR.h);
    ctx.fillStyle = share > 0.97 ? STRONG : SPENT;
    ctx.fillRect(x, BAR.y, width * share, BAR.h);
  }
}
