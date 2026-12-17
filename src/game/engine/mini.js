import {
  H,
  INK,
  TAU,
  W,
  clamp,
  click,
  ctx,
  down,
  ell,
  hit,
  hintLine,
  keyText,
  mouse,
  rand,
  sfx,
  text,
  wrap,
} from './core.js';
import { finishFrame } from './paint.js';
import { Difficulty } from './difficulty.js';
import { refade, unfade } from './script.js';
import { bg } from './ui.js';
import { ArcheryView } from '../view3d/games/archery.js';
import { canShow3D } from '../view3d/theatre.js';
/* Small set-piece games a scene runs with `yield mini(game)`, drawn and updated in place of the world or a duel.
   A game is an object with update(dt) and render(); it sets done (and result) when it is over.
   The archery of the hunt lives here; a chapter may define others (Chapter 4's ram on the pirate ship). */

export const Mini = {
  cur: null,
  start(game) {
    this.cur = game;
    if (game.init) game.init();
  },
  update(dt) {
    if (this.cur && !this.cur.done) this.cur.update(dt);
  },
  render() {
    if (this.cur) this.cur.render();
  },
};
export const mini = game => ({
  start() {
    this.fadeWas = unfade();
    Mini.start(game);
  },
  update() {
    if (Mini.cur && Mini.cur.done) {
      this.result = Mini.cur.result;
      Mini.cur = null;
      refade(this.fadeWas);
      return true;
    }
    return false;
  },
});

/* ---------- game for the bow ---------- */
// The painted coat of each beast: color is the body, dark the legs. Anything not listed is a deer.
const BEAST_COLORS = {
  goat: { color: '#8a7a6a', dark: '#5e5248' },
  hare: { color: '#a88a60', dark: '#7a6040' },
  deer: { color: '#9a6a3a', dark: '#6a4424' },
};

// The hare is its own small shape: two hind legs, a round body, a head with one long ear and a white tail.
function drawHareSide(colors, run) {
  for (const phase of [0, 2]) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = colors.dark;
    ctx.beginPath();
    ctx.moveTo(-6 + phase * 5, 2);
    ctx.lineTo(-10 + phase * 5 + Math.sin(run + phase) * 6, 10);
    ctx.stroke();
  }
  ctx.fillStyle = colors.color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 8, -0.1, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(12, -5, 6, 5, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(10, -14, 2.2, 8, -0.3, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f4ecdc';
  ell(ctx, -13, -2, 3.5, 3.5);
}

// Four legs swinging in pairs; a dead beast's legs hang at a fixed angle.
function drawDeerLegs(dark, run, dead) {
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = dark;
  for (const [legX, phase] of [
    [-16, 0],
    [-12, Math.PI],
    [16, 0.6],
    [12, Math.PI + 0.6],
  ]) {
    const swing = dead ? 1.2 : Math.sin(run + phase) * 0.7;
    ctx.beginPath();
    ctx.moveTo(legX, 6);
    ctx.lineTo(legX + Math.sin(swing) * 18, 6 + Math.cos(swing) * 18);
    ctx.stroke();
  }
}

function drawDeerBody(color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 11, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#efe4cc';
  ctx.beginPath();
  ctx.ellipse(0, 6, 18, 4, 0, 0, TAU);
  ctx.fill();
}

// The neck is drawn twice, a wider black line under a narrower coloured one, to give it an outline.
function drawDeerNeckAndHead(color) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(18, -4);
  ctx.lineTo(27, -18);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(18, -4);
  ctx.lineTo(27, -18);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(31, -20, 8, 5, 0.3, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ell(ctx, 32, -21, 1.2, 1.2);
}

function drawGoatHorn() {
  ctx.strokeStyle = '#3a3028';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(28, -24);
  ctx.quadraticCurveTo(20, -36, 12, -30);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(36, -17);
  ctx.lineTo(35, -10);
  ctx.stroke();
}

function drawAntlers() {
  ctx.strokeStyle = '#d8c8a0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(28, -24);
  ctx.lineTo(24, -38);
  ctx.moveTo(26, -31);
  ctx.lineTo(19, -35);
  ctx.moveTo(25, -36);
  ctx.lineTo(30, -42);
  ctx.stroke();
}

// A deer, goat or hare seen from the side, facing right (dir -1 mirrors it). opts: { kind, dead, rot, antlers }.
export function drawDeerSide(x, y, scale, dir, t, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.rotate(opts.rot || 0);
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  const run = opts.dead ? 0 : t * 14;
  const colors = BEAST_COLORS[opts.kind] || BEAST_COLORS.deer;
  if (opts.kind === 'hare') {
    drawHareSide(colors, run);
  } else {
    drawDeerLegs(colors.dark, run, opts.dead);
    drawDeerBody(colors.color);
    drawDeerNeckAndHead(colors.color);
    if (opts.kind === 'goat') drawGoatHorn();
    else if (opts.antlers) drawAntlers();
    ctx.fillStyle = '#f4ecdc';
    ell(ctx, -24, -4, 3.5, 3);
  }
  ctx.restore();
}
export function drawEagle(x, y, scale, dir, t, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.rotate(opts.rot || 0);
  const flap = opts.dead ? 0.9 : Math.sin(t * 7) * 0.6;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? '#3a2616' : '#4a3020';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(
      -4,
      side * 22 * Math.cos(flap) - 10 * Math.sin(flap),
      -14,
      side * 46 * Math.cos(flap) - 18 * Math.sin(flap),
    );
    ctx.lineTo(-22, side * 40 * Math.cos(flap) - 14 * Math.sin(flap));
    ctx.quadraticCurveTo(-16, side * 12, -12, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#4a3020';
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 7, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-18, -3);
  ctx.lineTo(-32, -7);
  ctx.lineTo(-32, 7);
  ctx.lineTo(-18, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c8963e';
  ctx.beginPath();
  ctx.ellipse(20, -2, 7, 6, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8c040';
  ctx.beginPath();
  ctx.moveTo(26, -3);
  ctx.lineTo(32, 0);
  ctx.lineTo(25, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const BOW = { x: 150, y: 640 }; // where the hunter stands, in canvas pixels
const ARROW_SPEED = 1500; // pixels a second
const RIVAL_BOW = { x: W - 120, y: 650 }; // the companion shoots from the lower right

// What each kind of beast is like. base: [lowest height, spread] of its path; speed: [slowest, spread] in pixels a
// second; radius: how close an arrow must come to hit it; scale: its drawn size. Anything not listed is a deer.
const BEAST_TRAITS = {
  eagle: { base: [130, 140], speed: [190, 50], radius: 34, scale: 1.15 },
  hare: { base: [560, 25], speed: [320, 60], radius: 20, scale: 1.1 },
  goat: { base: [470, 60], speed: [170, 50], radius: 30, scale: 1.15 },
  deer: { base: [480, 70], speed: [220, 80], radius: 32, scale: 1.25 },
};

/* The archery of the hunt. The hunter's bow is at the lower left; aim with the mouse (or WASD / the arrow keys)
   and loose with a click (or Space or J). Arrows fly fast but not instantly, so aim ahead of a running beast.
   o: { bg, title, sub, kinds: ['deer', 'goat', 'hare', 'eagle'], every: [min, max] seconds between beasts, max on
   the field at once, time (seconds, or null), arrows (or null for a full quiver), goal (hits that end the hunt),
   single (one beast that keeps coming round until it is hit: the eagle), refill (a fresh quiver when the arrows run
   out, so the hunt cannot be lost), rival: { name, every: [min, max], acc } (a companion who shoots too),
   endText(result) }. result: { hits, shots, rival }. */
export function makeArchery(opts) {
  const game = {
    done: false,
    result: null,
    phase: 'intro', // 'intro', then 'play', then 'end'
    t: 0, // seconds in this phase
    ret: { x: W / 2, y: 330 }, // the aim mark, in canvas pixels
    arrows: [],
    beasts: [],
    texts: [], // floating words ("A clean shot!")
    hits: 0,
    shots: 0,
    rival: 0, // hits by the companion
    left: opts.arrows == null ? Infinity : opts.arrows,
    cool: 0, // seconds until the bow can be loosed again
    spawnT: 0.6, // seconds until the next beast comes
    rivalT: opts.rival ? rand(opts.rival.every) : 0, // seconds until the companion shoots
    mouseT: mouse ? mouse.t : 0,
    msg: null,
    msgT: 0,
  };
  game.update = dt => updateArchery(game, opts, dt);
  let view = null; // the 3D view (view3d/games/archery.js), made when the hunt is first drawn in 3D
  game.render = function () {
    if (canShow3D()) {
      if (!view) view = new ArcheryView(opts);
      game.view = view; // for tests
      view.draw(game);
      finishFrame();
    } else {
      drawPaintedField(game, opts);
      finishFrame();
      drawPaintedBow(game);
    }
    drawMarks(game, opts);
  };
  return game;
}

function floatText(game, x, y, str, color) {
  game.texts.push({ x, y, str, col: color, t: 0 });
}

function makeBeast(kind) {
  const traits = BEAST_TRAITS[kind] || BEAST_TRAITS.deer;
  const dir = Math.random() < 0.5 ? 1 : -1;
  const beast = {
    kind,
    dir,
    t: Math.random() * 3,
    x: dir > 0 ? -60 : W + 60,
    dead: false,
    fall: 0,
    antlers: Math.random() < 0.4,
  };
  beast.base = traits.base[0] + Math.random() * traits.base[1];
  beast.v = traits.speed[0] + Math.random() * traits.speed[1];
  beast.r = traits.radius;
  beast.s = traits.scale;
  beast.v *= Difficulty.effects().targetSpeed; // pixels a second: the difficulty's pace for beasts that appear from now on
  beast.y = beast.base;
  return beast;
}

function loose(game, from, to, who) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  game.arrows.push({
    x: from.x,
    y: from.y,
    vx: Math.cos(angle) * ARROW_SPEED,
    vy: Math.sin(angle) * ARROW_SPEED,
    who,
    a: angle,
  });
  sfx('bowstring');
}

// where to aim to meet a beast moving straight (good enough for the rival, who never misses by much)
function leadTarget(from, beast) {
  const target = { x: beast.x, y: beast.y };
  for (let i = 0; i < 3; i++) {
    const flightTime = Math.hypot(target.x - from.x, target.y - from.y) / ARROW_SPEED;
    target.x = beast.x + beast.dir * beast.v * flightTime;
  }
  return target;
}

function updateFloatingTexts(game, dt) {
  for (const word of game.texts) {
    word.t += dt;
    word.y -= 30 * dt;
  }
  game.texts = game.texts.filter(word => word.t < 1.1);
}

// The aim mark follows the mouse when it moves, and the keys nudge it.
function moveAimMark(game, dt) {
  if (mouse && mouse.t !== game.mouseT) {
    game.mouseT = mouse.t;
    game.ret.x = mouse.x;
    game.ret.y = mouse.y;
  }
  const dx = (down['d'] || down['arrowright'] ? 1 : 0) - (down['a'] || down['arrowleft'] ? 1 : 0);
  const dy = (down['s'] || down['arrowdown'] ? 1 : 0) - (down['w'] || down['arrowup'] ? 1 : 0);
  game.ret.x = clamp(game.ret.x + dx * 560 * dt, 220, W - 20);
  game.ret.y = clamp(game.ret.y + dy * 560 * dt, 40, H - 60);
}

function playerShoots(game, dt) {
  game.cool = Math.max(0, game.cool - dt);
  if (!((hit[' '] || hit['j'] || click) && game.cool <= 0 && game.left > 0)) return;
  if (click) {
    game.ret.x = clamp(click.x, 220, W - 20);
    game.ret.y = clamp(click.y, 40, H - 60);
  }
  loose(game, BOW, game.ret, 'you');
  game.shots++;
  game.left--;
  game.cool = 0.45;
}

function spawnBeasts(game, opts, dt) {
  game.spawnT -= dt;
  const alive = game.beasts.filter(beast => !beast.dead).length;
  const roomForMore = opts.single ? alive === 0 : alive < (opts.max || 3);
  if (game.spawnT > 0 || !roomForMore) return;
  const kind = opts.kinds[Math.floor(Math.random() * opts.kinds.length)];
  game.beasts.push(makeBeast(kind));
  game.spawnT = opts.single ? 1.2 : rand(opts.every || [1.2, 2.4]);
}

// A living beast runs across and bobs as its kind does; a shot one falls and slides to a stop.
function moveBeast(beast, dt) {
  beast.t += dt;
  if (beast.dead) {
    beast.fall += dt;
    beast.vy = (beast.vy || -120) + 900 * dt;
    beast.y = Math.min(beast.y + beast.vy * dt, beast.kind === 'eagle' ? 600 : beast.base + 6);
    beast.x += beast.dir * 60 * dt * Math.max(0, 1 - beast.fall);
    return;
  }
  beast.x += beast.dir * beast.v * dt;
  if (beast.kind === 'eagle') beast.y = beast.base + Math.sin(beast.t * 1.7) * 50;
  else if (beast.kind === 'goat') beast.y = beast.base - Math.abs(Math.sin(beast.t * 4.5)) * 40;
  else if (beast.kind === 'deer') beast.y = beast.base - Math.abs(Math.sin(beast.t * 6)) * 14;
  else beast.y = beast.base - Math.abs(Math.sin(beast.t * 9)) * 8;
}

function moveBeasts(game, dt) {
  for (const beast of game.beasts) moveBeast(beast, dt);
  // gone once they leave the screen, or once a shot one has lain a while
  game.beasts = game.beasts.filter(beast =>
    beast.dead ? beast.fall < 1.6 : beast.dir > 0 ? beast.x < W + 80 : beast.x > -80,
  );
}

function scoreHit(game, opts, arrow, beast) {
  beast.dead = true;
  beast.vy = -160;
  arrow.gone = true;
  sfx('arrowHit');
  if (arrow.who === 'you') {
    game.hits++;
    floatText(game, beast.x, beast.y - 40, opts.hitWord || 'A clean shot!', '#ffe2a0');
  } else {
    game.rival++;
    floatText(game, beast.x, beast.y - 40, opts.rival.name + '!', '#d8e0f0');
  }
}

function flyArrows(game, opts, dt) {
  for (const arrow of game.arrows) {
    arrow.x += arrow.vx * dt;
    arrow.y += arrow.vy * dt;
    for (const beast of game.beasts) {
      if (beast.dead || Math.hypot(arrow.x - beast.x, arrow.y - beast.y) > beast.r) continue;
      scoreHit(game, opts, arrow, beast);
      break;
    }
  }
  game.arrows = game.arrows.filter(
    arrow => !arrow.gone && arrow.x > -40 && arrow.x < W + 40 && arrow.y > -40 && arrow.y < H + 40,
  );
}

// The companion's bow: now and then he shoots at a beast in the middle of the field, and sometimes misses wide.
function rivalShoots(game, opts, dt) {
  game.rivalT -= dt;
  if (game.rivalT > 0) return;
  game.rivalT = rand(opts.rival.every);
  const target = game.beasts.find(beast => !beast.dead && beast.x > 260 && beast.x < W - 160);
  if (!target) return;
  const aim = leadTarget(RIVAL_BOW, target);
  if (Math.random() > (opts.rival.acc || 0.6)) {
    aim.y += (Math.random() < 0.5 ? -1 : 1) * (target.r + 30);
  }
  loose(game, RIVAL_BOW, aim, 'rival');
}

function endHunt(game) {
  game.phase = 'end';
  game.t = 0;
}

// The hunt ends on time or on the goal; when the quiver is empty it ends too, unless the hunt refills it.
function checkEnd(game, opts) {
  const timeUp = opts.time && game.t >= opts.time;
  const goal = opts.goal && game.hits >= opts.goal;
  if (game.left <= 0 && !game.arrows.some(arrow => arrow.who === 'you') && !goal) {
    if (opts.refill) {
      game.left = opts.arrows;
      game.msg = opts.refill;
      game.msgT = 2.6;
    } else {
      endHunt(game);
    }
  }
  if ((timeUp || goal) && game.phase === 'play') endHunt(game);
  if (game.phase === 'end') {
    game.result = { hits: game.hits, shots: game.shots, rival: game.rival };
  }
}

function updateArchery(game, opts, dt) {
  game.t += dt;
  updateFloatingTexts(game, dt);
  if (game.msgT > 0) game.msgT -= dt;
  if (game.phase === 'intro') {
    if (game.t > 2.2 || hit['enter']) {
      game.phase = 'play';
      game.t = 0;
    }
    return;
  }
  if (game.phase === 'end') {
    if (game.t > 0.5 && (hit['enter'] || hit[' '] || click)) game.done = true;
    return;
  }
  moveAimMark(game, dt);
  playerShoots(game, dt);
  spawnBeasts(game, opts, dt);
  moveBeasts(game, dt);
  flyArrows(game, opts, dt);
  if (opts.rival) rivalShoots(game, opts, dt);
  checkEnd(game, opts);
}

// the painted field, for a browser without 3D: the backdrop, the beasts and the arrows in flight
function drawPaintedField(game, opts) {
  ctx.drawImage(bg(opts.bg), 0, 0);
  for (const beast of game.beasts) {
    const look = {
      dead: beast.dead,
      rot: beast.dead ? Math.min(1.4, beast.fall * 3) * (beast.kind === 'eagle' ? 1 : 0.6) : 0,
      antlers: beast.antlers,
      kind: beast.kind,
    };
    ctx.globalAlpha = beast.dead ? Math.max(0, 1 - Math.max(0, beast.fall - 1) * 2) : 1;
    if (beast.kind === 'eagle') drawEagle(beast.x, beast.y, beast.s, beast.dir, beast.t, look);
    else drawDeerSide(beast.x, beast.y, beast.s, beast.dir, beast.t, look);
    ctx.globalAlpha = 1;
  }
  for (const arrow of game.arrows) drawPaintedArrow(arrow);
}

function drawPaintedArrow(arrow) {
  ctx.save();
  ctx.translate(arrow.x, arrow.y);
  ctx.rotate(arrow.a);
  ctx.strokeStyle = '#5a3e26';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.fillStyle = '#c0c4c8';
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(8, 0);
  ctx.lineTo(0, 3);
  ctx.fill();
  ctx.fillStyle = arrow.who === 'you' ? '#f2ead8' : '#8a9ab8';
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(-26, -5);
  ctx.lineTo(-24, 0);
  ctx.lineTo(-26, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// the painted bow, drawn toward the aim
function drawPaintedBow(game) {
  const aim = Math.atan2(game.ret.y - BOW.y, game.ret.x - BOW.x);
  const drawn = game.phase === 'play' && game.cool <= 0.15 && game.left > 0;
  ctx.save();
  ctx.translate(BOW.x, BOW.y);
  ctx.rotate(aim);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(14, 0, 64, -1.25, 1.25);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(14, 0, 64, -1.25, 1.25);
  ctx.stroke();
  const tipX = 14 + Math.cos(1.25) * 64;
  const tipY = Math.sin(1.25) * 64;
  const pull = drawn ? -18 : 0;
  ctx.strokeStyle = '#efe2c4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tipX, -tipY);
  ctx.lineTo(pull, 0);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  if (drawn) {
    ctx.strokeStyle = '#5a3e26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pull, 0);
    ctx.lineTo(96, 0);
    ctx.stroke();
    ctx.fillStyle = '#c0c4c8';
    ctx.beginPath();
    ctx.moveTo(96, -4);
    ctx.lineTo(106, 0);
    ctx.lineTo(96, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#d9a27a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(66, 0, 8, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// a circle with four ticks, dark under gold
function drawAimMark(game) {
  const r = 16;
  const x = game.ret.x;
  const y = game.ret.y;
  ctx.strokeStyle = 'rgba(28,19,14,0.8)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#ffe2a0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.moveTo(x - r - 8, y);
  ctx.lineTo(x - r + 6, y);
  ctx.moveTo(x + r - 6, y);
  ctx.lineTo(x + r + 8, y);
  ctx.moveTo(x, y - r - 8);
  ctx.lineTo(x, y - r + 6);
  ctx.moveTo(x, y + r - 6);
  ctx.lineTo(x, y + r + 8);
  ctx.stroke();
}

// the title, the score, the clock and the arrows left in the quiver
function drawHunt(game, opts) {
  text(opts.title, 60, 44, 26, '#f6e8cc', 'left', true);
  const score = opts.rival
    ? `You: ${game.hits}     ${opts.rival.name}: ${game.rival}`
    : opts.goal && opts.goal > 1
      ? `Taken: ${game.hits} / ${opts.goal}`
      : '';
  if (score) text(score, W - 60, 44, 24, '#f6e8cc', 'right', true);
  if (opts.time) {
    const secondsLeft = Math.max(0, Math.ceil(opts.time - (game.phase === 'play' ? game.t : 0)));
    text(`${secondsLeft} s`, W - 60, 78, 22, '#ecd9b6', 'right', true);
  }
  if (game.left === Infinity) return;
  for (let i = 0; i < game.left; i++) {
    ctx.strokeStyle = '#efe2c4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64 + i * 14, 92);
    ctx.lineTo(64 + i * 14, 66);
    ctx.stroke();
  }
}

function drawControlsHint() {
  ctx.fillStyle = 'rgba(18,10,6,0.45)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 330, H - 54, 660, 34, 10);
  ctx.fill();
  keyText(
    'Aim: the mouse, or {W} {A} {S} {D}      Loose: click, or {Space}',
    W / 2,
    H - 37,
    16,
    '#efe2c8',
  );
}

// the darkened screen with the hunt's result, shown once it is over
function drawHuntEnd(game, opts) {
  ctx.fillStyle = `rgba(12,7,4,${Math.min(0.6, game.t)})`;
  ctx.fillRect(0, 0, W, H);
  text(opts.endTitle || 'The hunt is over', W / 2, 260, 50, '#f6e2b0', 'center', true, '600');
  const lines = wrap(
    opts.endText ? opts.endText(game.result) : `You took ${game.hits}.`,
    900,
    22,
    true,
  );
  lines.forEach((line, i) => text(line, W / 2, 330 + i * 32, 22, '#ecd9b6', 'center', true));
  text(hintLine('Enter: continue'), W / 2, 560, 22, '#d9a441', 'center', true);
}

// what is painted over the field in 3D too: the aim mark, the floating words, the score and the cards
function drawMarks(game, opts) {
  if (game.phase === 'play') drawAimMark(game);
  for (const word of game.texts) {
    ctx.globalAlpha = 1 - Math.max(0, (word.t - 0.6) / 0.5);
    text(word.str, word.x, word.y, 26, word.col, 'center', true, '600');
  }
  ctx.globalAlpha = 1;
  drawHunt(game, opts);
  if (game.phase === 'play') drawControlsHint();
  if (game.msgT > 0) text(game.msg, W / 2, 150, 24, '#fbe9c2', 'center', true);
  if (game.phase === 'intro') drawMiniIntro(opts.title, opts.sub, game.t);
  if (game.phase === 'end') drawHuntEnd(game, opts);
}

/* ---------- the title card and the closing screen, shared by the smaller games ---------- */
/* The band across the middle that names a game as it begins. t is the seconds since the game began; the band fades in
   and out over `length` seconds. */
export function drawMiniIntro(title, sub, t, length = 2.2) {
  const alpha = Math.min(1, t * 3, (length - t) * 3);
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(12,7,4,0.55)';
  ctx.fillRect(0, 250, W, 190);
  text(title, W / 2, 315, 48, '#f6e2b0', 'center', true, '600');
  text(sub, W / 2, 375, 21, '#ecd9b6', 'center', true);
  ctx.globalAlpha = 1;
}
/* The screen over a finished game: a title, a few lines of what came of it, and the key to go on. t is the seconds
   since the game ended (the screen darkens over the first of them). */
export function drawMiniEnd(title, lines, t) {
  ctx.fillStyle = `rgba(12,7,4,${Math.min(0.6, t)})`;
  ctx.fillRect(0, 0, W, H);
  text(title, W / 2, 250, 50, '#f6e2b0', 'center', true, '600');
  let y = 320;
  for (const line of lines) {
    for (const part of wrap(line, 900, 22, true)) {
      text(part, W / 2, y, 22, '#ecd9b6', 'center', true);
      y += 32;
    }
  }
  text(hintLine('Enter: continue'), W / 2, Math.max(560, y + 40), 22, '#d9a441', 'center', true);
}
