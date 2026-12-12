import {
  GROUND,
  INK,
  W,
  brushBar,
  ctx,
  ell,
  hit,
  keyText,
  rand,
  sfx,
  text,
} from '../../engine/core.js';
import { animate, drawFighter, makeFighter } from '../../engine/fighter.js';
import { drawMiniEnd, drawMiniIntro } from '../../engine/mini.js';
import { finishFrame } from '../../engine/paint.js';
import { bg } from '../../engine/ui.js';
import { LoadingView } from '../../view3d/games/loading.js';
import { canShow3D } from '../../view3d/theatre.js';
/* Chapter 5's harbour: the porters' wager on the quay, and the bales of silk that drifted ashore. Both are invented for
   the game, as errands for the harbourmaster of Gulansharo.

   The porters' wager is played with `yield mini(makeLoading(opts))`. A bale waits on the quay with a row of keys over
   it; press them in order (W A S D) to heave it aboard. A wrong key and you fumble it: the row starts again, and your
   hands are slow for a moment. The head porter heaves a bale every second or two. Load more than he does before the
   time is up.
   opts: { title, sub, bg, heroLook, rivalName, rivalLook, time, rivalEvery: [min, max] }
   result: { mine, rival, won } */

const KEYS = ['w', 'a', 's', 'd'];
const HERO_X = 330;
const RIVAL_X = 610;
const SHIP_X = 1080; // where the bales land, on the ship's deck
const DECK_Y = GROUND - 150;
const FUMBLE_TIME = 0.6; // seconds your hands are slow after a wrong key
const THROW_TIME = 0.55; // seconds a bale is in the air

// how many keys a bale takes: more as you go, so the last ones are the hardest
const rowLength = loaded => (loaded < 5 ? 3 : loaded < 12 ? 4 : 5);
function newRow(loaded) {
  const row = [];
  for (let i = 0; i < rowLength(loaded); i++) {
    row.push(KEYS[Math.floor(Math.random() * KEYS.length)]);
  }
  return row;
}

export function makeLoading(opts) {
  const hero = makeFighter({
    name: 'Avtandil',
    look: opts.heroLook,
    x: HERO_X,
    facing: 1,
    state: 'stand',
    pose: 'stand',
  });
  const rival = makeFighter({
    name: opts.rivalName,
    look: opts.rivalLook,
    x: RIVAL_X,
    facing: 1,
    state: 'stand',
    pose: 'stand',
  });
  const game = {
    done: false,
    result: null,
    phase: 'intro', // intro, play, end
    t: 0, // seconds in the current phase
    mine: 0, // bales you have loaded
    rival: 0, // bales the head porter has loaded
    row: newRow(0), // the keys for the bale in your hands
    at: 0, // how many of them you have pressed
    fumble: 0, // seconds left of a fumble
    rivalT: rand(opts.rivalEvery), // seconds until the head porter's next bale
    flying: [], // bales in the air: { fromX, t, who }
    heroThrowT: 9, // seconds since each of them last threw, for the pose
    rivalThrowT: 9,
  };
  const setPhase = phase => {
    game.phase = phase;
    game.t = 0;
  };
  const throwBale = (fromX, who) => game.flying.push({ fromX, t: 0, who });

  function pressKey(key) {
    if (key === game.row[game.at]) {
      game.at++;
      sfx('select');
      if (game.at < game.row.length) return;
      game.mine++;
      game.heroThrowT = 0;
      throwBale(HERO_X + 40, 'you');
      sfx('wood');
      game.row = newRow(game.mine);
      game.at = 0;
    } else {
      game.at = 0;
      game.fumble = FUMBLE_TIME;
      sfx('wrong');
    }
  }

  game.update = function (dt) {
    game.t += dt;
    animate(hero, dt);
    animate(rival, dt);
    game.heroThrowT += dt;
    game.rivalThrowT += dt;
    hero.state = game.heroThrowT < 0.3 ? 'gesture' : 'stand';
    rival.state = game.rivalThrowT < 0.3 ? 'gesture' : 'stand';
    for (const bale of game.flying) bale.t += dt;
    game.flying = game.flying.filter(bale => bale.t < THROW_TIME);
    if (game.phase === 'intro') {
      if (game.t > 2.4 || hit['enter']) setPhase('play');
      return;
    }
    if (game.phase === 'end') {
      if (game.t > 0.6 && (hit['enter'] || hit[' '])) game.done = true;
      return;
    }
    // play
    game.fumble = Math.max(0, game.fumble - dt);
    if (game.fumble <= 0) {
      for (const key of KEYS) {
        if (hit[key]) {
          pressKey(key);
          break;
        }
      }
    }
    game.rivalT -= dt;
    if (game.rivalT <= 0) {
      game.rival++;
      game.rivalThrowT = 0;
      throwBale(RIVAL_X + 40, 'rival');
      game.rivalT = rand(opts.rivalEvery);
    }
    if (game.t >= opts.time) {
      game.result = { mine: game.mine, rival: game.rival, won: game.mine > game.rival };
      setPhase('end');
      sfx(game.result.won ? 'win' : 'lose');
    }
  };

  let view = null; // the 3D view (view3d/games/loading.js), made when the game is first drawn in 3D
  game.render = function () {
    if (canShow3D()) {
      if (!view) view = new LoadingView(opts, hero, rival);
      view.draw(game);
    } else {
      drawPaintedQuay();
    }
    finishFrame();
    text(opts.title, 60, 44, 26, '#f6e8cc', 'left', true);
    text(
      `You: ${game.mine}     ${opts.rivalName}: ${game.rival}`,
      W - 60,
      44,
      24,
      '#f6e8cc',
      'right',
      true,
    );
    if (game.phase === 'play') {
      const left = Math.max(0, opts.time - game.t);
      brushBar(W / 2 - 200, 92, 400, left / opts.time, '#e3b85a', 10);
      text(`${Math.ceil(left)} s`, W / 2 + 230, 92, 20, '#ecd9b6', 'left', true);
      drawRow();
    }
    if (game.phase === 'intro') drawMiniIntro(opts.title, opts.sub, game.t, 2.4);
    if (game.phase === 'end') {
      const result = game.result;
      const lines = [
        `You loaded ${result.mine} bales; ${opts.rivalName.toLowerCase()} loaded ${result.rival}.`,
        result.won
          ? 'The porters bang their hooks on the quay for you.'
          : 'The porters laugh, and not unkindly. Merchants have soft hands.',
      ];
      drawMiniEnd(result.won ? 'The wager is won' : 'The wager is lost', lines, game.t);
    }
  };

  // the whole picture painted flat, for a browser without 3D
  function drawPaintedQuay() {
    ctx.drawImage(bg(opts.bg), 0, 0);
    drawQuay();
    drawShip();
    drawFighter(rival);
    drawFighter(hero);
    for (const bale of game.flying) {
      const k = bale.t / THROW_TIME;
      const x = bale.fromX + (SHIP_X - bale.fromX) * k;
      const y = GROUND - 120 + (DECK_Y - (GROUND - 120)) * k - Math.sin(k * Math.PI) * 140;
      drawBale(x, y, 1, k * 3);
    }
  }

  // the keys for the bale in your hands, over your head: done ones dim, the next one bright
  function drawRow() {
    const size = 56;
    const gap = 12;
    const width = game.row.length * size + (game.row.length - 1) * gap;
    const head = view ? view.overHerosHead() : { x: HERO_X + 30, y: 230 + size };
    const left = head.x - width / 2;
    const top = head.y - size;
    game.row.forEach((key, i) => {
      const x = left + i * (size + gap);
      const done = i < game.at;
      const next = i === game.at && game.fumble <= 0;
      ctx.fillStyle = done ? 'rgba(106,154,78,0.85)' : next ? '#f6e2b0' : 'rgba(243,230,204,0.75)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x, top, size, size, 10);
      ctx.fill();
      ctx.stroke();
      text(
        key.toUpperCase(),
        x + size / 2,
        top + size / 2 + 1,
        28,
        INK,
        'center',
        false,
        '700',
        false,
      );
    });
    if (game.fumble > 0) {
      text('Fumbled!', head.x, top - 24, 24, '#ff9a7a', 'center', true, '600');
    }
    ctx.fillStyle = 'rgba(18,10,6,0.45)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 290, 663, 580, 34, 10);
    ctx.fill();
    keyText('Heave: press the keys in order, {W} {A} {S} {D}', W / 2, 680, 16, '#efe2c8');
  }

  // the quay: stone blocks along the ground, and the pile of bales still to load
  function drawQuay() {
    ctx.fillStyle = '#b8a07a';
    ctx.fillRect(0, GROUND - 6, 900, 40);
    ctx.strokeStyle = 'rgba(28,19,14,0.5)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 900; x += 90) ctx.strokeRect(x, GROUND - 6, 90, 40);
    for (let i = 0; i < 6; i++) {
      drawBale(150 + (i % 3) * 46, GROUND - 22 - Math.floor(i / 3) * 34, 1, 0);
    }
  }

  // the ship alongside the quay, her deck at DECK_Y; the bales loaded so far stack up on it
  function drawShip() {
    ctx.fillStyle = '#5a3a22';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(900, DECK_Y + 20);
    ctx.lineTo(W + 20, DECK_Y + 20);
    ctx.lineTo(W + 20, GROUND + 40);
    ctx.lineTo(960, GROUND + 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7a5232';
    ctx.fillRect(900, DECK_Y + 12, W - 880, 10);
    ctx.fillStyle = '#4a2e1a';
    ctx.fillRect(1160, DECK_Y - 330, 12, 342);
    const loaded = Math.min(12, game.mine + game.rival);
    for (let i = 0; i < loaded; i++) {
      drawBale(980 + (i % 6) * 40, DECK_Y - Math.floor(i / 6) * 30, 0.9, 0);
    }
  }

  return game;
}

/* A bale of silk wrapped in sacking and roped twice, at (x, y), turned by `spin` radians. Also drawn on the map, where
   the drifted bales lie on the shore (story.js). */
export function drawBale(x, y, scale, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#c8a878';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-20, -15, 40, 30, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#6a4a2a';
  ctx.lineWidth = 3;
  for (const ropeX of [-8, 8]) {
    ctx.beginPath();
    ctx.moveTo(ropeX, -15);
    ctx.lineTo(ropeX, 15);
    ctx.stroke();
  }
  ctx.fillStyle = '#c84a3a';
  ell(ctx, 0, 0, 4, 6);
  ctx.restore();
}
