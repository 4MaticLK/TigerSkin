import { GROUND, H, TAU, W, ctx, down, ell, hit, keyText, sfx, text } from './core.js';
import { animate, drawFighter, makeFighter, setState } from './fighter.js';
import { Kit } from './kit.js';
import {
  THEMES,
  drawLeaves,
  finishFrame,
  makeBackdrop,
  makeLeaves,
  updateLeaves,
} from './paint.js';
import { bg } from './ui.js';
import { StandoffView } from '../view3d/duels/standoffView.js';
import { canShow3D } from '../view3d/theatre.js';
/* The standoff that opens a fight in the open field, as a mini-game (mini.js).
   Side view, two men and the wind. Hold J (or Space) to begin. He feints, once or more; then he truly strikes, with
   the gold glint. Let go of J within the moment after the glint and you cut him down as he comes. Let go during a feint
   or too late, and he cuts you. */
export function makeStandoff(opts) {
  const theme = THEMES[opts.theme] || THEMES.road;
  const hero = makeFighter({
    name: opts.hero.name,
    look: Kit.look(opts.hero.name, opts.hero.look),
    x: 360,
    facing: 1,
    pose: 'guardLow',
    state: 'idle',
  });
  hero.guard = 'low';
  const foe = makeFighter({
    name: opts.foe.name,
    look: opts.foe.look,
    x: 920,
    facing: -1,
    pose: 'guardHigh',
    state: 'idle',
    scale: opts.foe.scale,
  });
  const game = {
    done: false,
    result: null, // { win } once the standoff is over
    phase: 'intro', // 'intro', 'hold' (J is held, waiting for the strike), then 'end'
    t: 0, // seconds in this phase (slowed while the winning cut plays)
    held: false,
    feints: [], // the false starts of this round: { at, done, back } in seconds into the hold
    real: 0, // seconds into the hold at which he truly strikes
    fx: [], // sparks of the winning cut
    msg: '',
    slow: 0, // seconds of slow motion left
    opts,
    hero,
    foe,
    // seconds after the glint in which letting go still wins: a steadier eye (focus) gives a longer moment
    strikeWindow: 0.42 * (1 + Kit.stats(opts.hero.name).focus * 0.5),
    theme,
    back: opts.bg
      ? bg(opts.bg)
      : makeStandoff.bk[opts.theme] || (makeStandoff.bk[opts.theme] = makeBackdrop(theme, 77)),
    leaves: makeLeaves(Math.max(30, theme.leafN || 20)),
    view: canShow3D() ? new StandoffView(opts, hero, foe) : null, // null: painted, for a browser without 3D
  };
  game.update = realDt => {
    advance(game, realDt);
    if (game.view) game.view.update(game, realDt);
  };
  game.render = () => renderStandoff(game);
  return game;
}
makeStandoff.bk = {};

const holding = () => !!(down['j'] || down[' ']);

// How many false starts he makes (0 to 3) and when, then the moment of the true strike.
function planRound(game) {
  const feintCount = Math.floor(Math.random() * 3) + (Math.random() < 0.4 ? 1 : 0);
  let time = 0.9 + Math.random() * 0.8;
  game.feints = [];
  for (let i = 0; i < feintCount; i++) {
    game.feints.push({ at: time, done: false });
    time += 0.7 + Math.random() * 1.0;
  }
  game.real = time + 0.4 + Math.random() * 1.1;
}

// The hero cuts him down: a burst of sparks and a slow moment.
function heroWins(game) {
  sfx('hit');
  sfx('win');
  game.slow = 0.9;
  game.hero.x = 820;
  setState(game.hero, 'strike');
  game.hero.atk = { line: 'high' };
  setState(game.foe, 'kneel');
  game.foe.hp = 0;
  for (let i = 0; i < 26; i++) {
    const angle = Math.random() * TAU;
    const speed = 150 + Math.random() * 380;
    game.fx.push({
      x: 880,
      y: GROUND - 150,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 120,
      t: 0,
    });
  }
}

function heroLoses(game) {
  sfx('hit');
  sfx('lose');
  setState(game.foe, 'strike');
  game.foe.atk = { line: 'high' };
  game.foe.x = 520;
  setState(game.hero, 'hurt');
}

function finishStandoff(game, win, msg) {
  game.phase = 'end';
  game.t = 0;
  game.msg = msg;
  game.result = { win };
  if (win) heroWins(game);
  else heroLoses(game);
}

// A feint: he winds up, then comes back to guard a moment later (0.28 s).
function runFeints(game) {
  const foe = game.foe;
  for (const feint of game.feints) {
    if (!feint.done && game.t >= feint.at) {
      feint.done = true;
      setState(foe, 'windup');
      foe.atk = { line: 'high' };
      sfx('dodge');
      feint.back = game.t + 0.28;
    }
  }
  for (const feint of game.feints) {
    if (feint.back && game.t >= feint.back) {
      feint.back = null;
      setState(foe, 'idle');
      foe.atk = null;
    }
  }
}

// The true strike: the gold glint, then he rushes in. Letting go inside the strike window wins.
function runTrueStrike(game, dt) {
  const foe = game.foe;
  if (game.t >= game.real && foe.state !== 'strike') {
    setState(foe, 'strike');
    foe.atk = { line: 'high' };
    foe.glint = { t: 0, heavy: false };
    sfx('glint');
    game.strikeAt = game.t;
  }
  if (foe.glint) {
    foe.glint.t += dt;
    if (foe.glint.t > 0.4) foe.glint = null;
  }
  if (game.strikeAt != null) foe.x = Math.max(560, foe.x - 900 * dt);
}

// Letting go at the right moment wins; too soon (a feint) or too late loses; holding too long loses too.
function judgeRelease(game) {
  const struck = game.strikeAt != null;
  if (!holding()) {
    if (struck && game.t - game.strikeAt <= game.strikeWindow) {
      finishStandoff(game, true, 'Cut down in one stroke');
    } else {
      finishStandoff(game, false, struck ? 'Too late' : 'Too soon: it was a feint');
    }
  } else if (struck && game.t - game.strikeAt > game.strikeWindow) {
    finishStandoff(game, false, 'Too late');
  }
}

function advance(game, realDt) {
  const dt = realDt * (game.slow > 0 ? 0.3 : 1);
  game.slow = Math.max(0, game.slow - realDt);
  game.t += dt;
  animate(game.hero, dt);
  animate(game.foe, dt);
  updateLeaves(game.leaves, 1.4, dt, game.t);
  for (const spark of game.fx) {
    spark.t += dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += 600 * dt;
  }
  if (game.phase === 'intro') {
    if (game.t > 1.2 && holding()) {
      game.phase = 'hold';
      game.t = 0;
      planRound(game);
      sfx('select');
    }
  } else if (game.phase === 'hold') {
    runFeints(game);
    runTrueStrike(game, dt);
    judgeRelease(game);
  } else if (game.phase === 'end') {
    const waited = game.t > (game.result.win ? 0.7 : 1.0);
    if (waited && (hit['enter'] || hit['j'] || hit[' '] || hit['e'] || game.t > 2.2)) {
      game.done = true;
    }
  }
}

function renderStandoff(game) {
  const tension = game.phase === 'hold' ? Math.min(1, game.t / 2) : game.phase === 'end' ? 1 : 0;
  if (game.view) {
    game.view.render();
    ctx.fillStyle = `rgba(10,6,4,${0.03 + 0.1 * tension})`; // the 3D scene is darker already
    ctx.fillRect(0, 0, W, H);
    finishFrame();
  } else {
    paintStandoff(game, tension);
  }
  drawWords(game, tension);
}

// the gold glow at his sword's tip as he strikes, fading over 0.4 s
function drawGlint(foe) {
  const x = foe.tipW.x;
  const y = foe.tipW.y;
  const progress = foe.glint.t / 0.4;
  const R = 40 * (1 - progress * 0.6);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, R * 1.6);
  glow.addColorStop(0, `rgba(255,215,110,${0.9 * (1 - progress)})`);
  glow.addColorStop(1, 'rgba(255,215,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - R * 2, y - R * 2, R * 4, R * 4);
}

// the painted standoff, for a browser without 3D
function paintStandoff(game, tension) {
  ctx.drawImage(game.back, 0, 0);
  ctx.fillStyle = `rgba(10,6,4,${0.15 + 0.35 * tension})`;
  ctx.fillRect(0, 0, W, H);
  drawFighter(game.foe);
  drawFighter(game.hero);
  if (game.foe.glint) drawGlint(game.foe);
  for (const spark of game.fx) {
    if (spark.t < 0.8) {
      ctx.fillStyle = `rgba(255,240,210,${1 - spark.t / 0.8})`;
      ell(ctx, spark.x, spark.y, 2.5, 2.5);
    }
  }
  drawLeaves(game.leaves, game.theme.leaf || '#e0893a');
  finishFrame();
}

function drawIntroWords(game) {
  ctx.globalAlpha = Math.min(1, game.t * 2);
  text(game.opts.what || 'An ambush', W / 2, 150, 24, '#d9a441', 'center', true);
  text('Standoff', W / 2, 200, 54, '#f6e2b0', 'center', true, '600');
  keyText(
    'Hold {J} and wait. He will feint. Let go the instant he truly strikes.',
    W / 2,
    262,
    22,
    '#ecd9b6',
  );
  if (game.t > 1.2) keyText('Hold {J} to begin', W / 2, H - 120, 22, '#ffe2a0');
  ctx.globalAlpha = 1;
}

function drawEndWords(game) {
  const win = game.result.win;
  text(game.msg, W / 2, 190, 44, win ? '#f6e2b0' : '#ffb59a', 'center', true, '600');
  const aftermath = win ? 'The rest draw their swords.' : 'Wounded, you draw your sword.';
  text(aftermath, W / 2, 244, 22, '#ecd9b6', 'center', true);
}

// the letterbox bars and the words, over either picture
function drawWords(game, tension) {
  const bar = 40 + 40 * tension;
  ctx.fillStyle = '#0a0604';
  ctx.fillRect(0, 0, W, bar);
  ctx.fillRect(0, H - bar, W, bar);
  if (game.phase === 'intro') {
    drawIntroWords(game);
  } else if (game.phase === 'hold') {
    const pulse = 0.5 + 0.5 * Math.sin(game.t * 6);
    ctx.globalAlpha = 0.45 + 0.3 * pulse;
    text('Steady...', W / 2, 170, 30, '#f6e2b0', 'center', true);
    ctx.globalAlpha = 1;
  } else if (game.phase === 'end') {
    drawEndWords(game);
  }
}
