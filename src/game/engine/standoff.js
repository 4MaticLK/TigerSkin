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
  const game = {
    done: false,
    result: null,
    phase: 'intro',
    t: 0,
    held: false,
    feints: [],
    real: 0,
    fx: [],
    msg: '',
    slow: 0,
  };
  const theme = THEMES[opts.theme] || THEMES.road;
  const back = opts.bg
    ? bg(opts.bg)
    : makeStandoff.bk[opts.theme] || (makeStandoff.bk[opts.theme] = makeBackdrop(theme, 77));
  const me = makeFighter({
    name: opts.hero.name,
    look: Kit.look(opts.hero.name, opts.hero.look),
    x: 360,
    facing: 1,
    pose: 'guardLow',
    state: 'idle',
  });
  const win = 0.42 * (1 + Kit.stats(opts.hero.name).focus * 0.5); // a steadier eye (focus) gives a longer moment to strike
  const foe = makeFighter({
    name: opts.foe.name,
    look: opts.foe.look,
    x: 920,
    facing: -1,
    pose: 'guardHigh',
    state: 'idle',
    scale: opts.foe.scale,
  });
  me.guard = 'low';
  const view = canShow3D() ? new StandoffView(opts, me, foe) : null; // null: painted, for a browser without 3D
  const leaves = makeLeaves(Math.max(30, theme.leafN || 20));
  const holding = () => !!(down['j'] || down[' ']);
  function plan() {
    const n = Math.floor(Math.random() * 3) + (Math.random() < 0.4 ? 1 : 0);
    let t = 0.9 + Math.random() * 0.8;
    game.feints = [];
    for (let i = 0; i < n; i++) {
      game.feints.push({ at: t, done: false });
      t += 0.7 + Math.random() * 1.0;
    }
    game.real = t + 0.4 + Math.random() * 1.1;
  }
  function finish(win, msg) {
    game.phase = 'end';
    game.t = 0;
    game.msg = msg;
    game.result = { win };
    if (win) {
      sfx('hit');
      sfx('win');
      game.slow = 0.9;
      me.x = 820;
      setState(me, 'strike');
      me.atk = { line: 'high' };
      setState(foe, 'kneel');
      foe.hp = 0;
      for (let i = 0; i < 26; i++) {
        const angle = Math.random() * TAU;
        const v = 150 + Math.random() * 380;
        game.fx.push({
          x: 880,
          y: GROUND - 150,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v - 120,
          t: 0,
        });
      }
    } else {
      sfx('hit');
      sfx('lose');
      setState(foe, 'strike');
      foe.atk = { line: 'high' };
      foe.x = 520;
      setState(me, 'hurt');
    }
  }
  game.update = function (realDt) {
    advance(realDt);
    if (view) view.update(game, realDt);
  };
  function advance(realDt) {
    const dt = realDt * (game.slow > 0 ? 0.3 : 1);
    game.slow = Math.max(0, game.slow - realDt);
    game.t += dt;
    animate(me, dt);
    animate(foe, dt);
    updateLeaves(leaves, 1.4, dt, game.t);
    for (const p of game.fx) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 600 * dt;
    }
    if (game.phase === 'intro') {
      if (game.t > 1.2 && holding()) {
        game.phase = 'hold';
        game.t = 0;
        plan();
        sfx('select');
      }
      return;
    }
    if (game.phase === 'hold') {
      for (const f of game.feints) {
        if (!f.done && game.t >= f.at) {
          f.done = true;
          setState(foe, 'windup');
          foe.atk = { line: 'high' };
          sfx('dodge');
          f.back = game.t + 0.28;
        }
      }
      for (const f of game.feints) {
        if (f.back && game.t >= f.back) {
          f.back = null;
          setState(foe, 'idle');
          foe.atk = null;
        }
      }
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
      if (!holding()) {
        if (game.strikeAt != null && game.t - game.strikeAt <= win) {
          finish(true, 'Cut down in one stroke');
        } else {
          finish(false, game.strikeAt != null ? 'Too late' : 'Too soon: it was a feint');
        }
      } else if (game.strikeAt != null && game.t - game.strikeAt > win) {
        finish(false, 'Too late');
      }
      return;
    }
    if (game.phase === 'end') {
      if (
        game.t > (game.result.win ? 0.7 : 1.0) &&
        (hit['enter'] || hit['j'] || hit[' '] || hit['e'] || game.t > 2.2)
      ) {
        game.done = true;
      }
    }
  }
  game.render = function () {
    const tension = game.phase === 'hold' ? Math.min(1, game.t / 2) : game.phase === 'end' ? 1 : 0;
    if (view) {
      view.render();
      ctx.fillStyle = `rgba(10,6,4,${0.03 + 0.1 * tension})`; // the 3D scene is darker already
      ctx.fillRect(0, 0, W, H);
      finishFrame();
    } else {
      paintStandoff(tension);
    }
    drawWords(tension);
  };
  // the painted standoff, for a browser without 3D
  function paintStandoff(tension) {
    ctx.drawImage(back, 0, 0);
    ctx.fillStyle = `rgba(10,6,4,${0.15 + 0.35 * tension})`;
    ctx.fillRect(0, 0, W, H);
    drawFighter(foe);
    drawFighter(me);
    if (foe.glint) {
      const x = foe.tipW.x;
      const y = foe.tipW.y;
      const k = foe.glint.t / 0.4;
      const R = 40 * (1 - k * 0.6);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, R * 1.6);
      glow.addColorStop(0, `rgba(255,215,110,${0.9 * (1 - k)})`);
      glow.addColorStop(1, 'rgba(255,215,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - R * 2, y - R * 2, R * 4, R * 4);
    }
    for (const p of game.fx) {
      if (p.t < 0.8) {
        ctx.fillStyle = `rgba(255,240,210,${1 - p.t / 0.8})`;
        ell(ctx, p.x, p.y, 2.5, 2.5);
      }
    }
    drawLeaves(leaves, theme.leaf || '#e0893a');
    finishFrame();
  }
  // the letterbox bars and the words, over either picture
  function drawWords(tension) {
    const bar = 40 + 40 * tension;
    ctx.fillStyle = '#0a0604';
    ctx.fillRect(0, 0, W, bar);
    ctx.fillRect(0, H - bar, W, bar);
    if (game.phase === 'intro') {
      const a = Math.min(1, game.t * 2);
      ctx.globalAlpha = a;
      text(opts.what || 'An ambush', W / 2, 150, 24, '#d9a441', 'center', true);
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
    } else if (game.phase === 'hold') {
      const pulse = 0.5 + 0.5 * Math.sin(game.t * 6);
      ctx.globalAlpha = 0.45 + 0.3 * pulse;
      text('Steady...', W / 2, 170, 30, '#f6e2b0', 'center', true);
      ctx.globalAlpha = 1;
    } else if (game.phase === 'end') {
      text(
        game.msg,
        W / 2,
        190,
        44,
        game.result.win ? '#f6e2b0' : '#ffb59a',
        'center',
        true,
        '600',
      );
      text(
        game.result.win ? 'The rest draw their swords.' : 'Wounded, you draw your sword.',
        W / 2,
        244,
        22,
        '#ecd9b6',
        'center',
        true,
      );
    }
  }
  return game;
}
makeStandoff.bk = {};
