import {
  GROUND,
  H,
  INK,
  Music,
  TAU,
  W,
  brushBar,
  clamp,
  click,
  ctx,
  down,
  ell,
  font,
  hintLine,
  hit,
  inBox,
  keyText,
  lerp,
  panel,
  rand,
  sfx,
  text,
} from './core.js';
import { animate, drawFighter, makeFighter, setState } from './fighter.js';
import {
  THEMES,
  drawLeaves,
  drawSideGrass,
  finishFrame,
  makeBackdrop,
  makeGrass,
  makeLeaves,
  updateLeaves,
} from './paint.js';
import {
  THE_LINE,
  angleOff,
  easeApart,
  face,
  gapBetween,
  goAlong,
  groundOf,
  headingTo,
  moveOn,
  push,
  slide,
  turnToward,
} from './duelGround.js';
import { tr } from './lang.js';
import { Settings } from './settings.js';
import { Difficulty } from './difficulty.js';
import { CHAPTER, DUELS } from './script.js';
import { Steering } from './duelSteering.js';
import { bg } from './ui.js';
import { BASE, Kit } from './kit.js';
import { DuelView } from '../view3d/duels/duelView.js';
import { OPEN_ROOM } from '../view3d/sets/stageSet.js';
import { canShow3D } from '../view3d/theatre.js';
/* The duel engine (from the duel prototype). Duel.start(index, {maxHp, onEnd}) runs one duel from the chapter's DUELS
   list, with the chapter's hero (CHAPTER.hero, or a duel's own `hero`). The two move freely over the ground of the place
   (duelGround.js): they close in, give way and circle. A browser without 3D gets the older painted fight, seen from the
   side, where they have only a line to move along.
   onEnd({result: 'win', mercy: 'spare' | 'finish' | null, hp}) fires when the player continues after winning; hp is the
   share of health the hero has left, so a chain of fights can carry it on (duel(i, {hpFrac})).
   A duel with deck: true is fought on planks (no grass). With isUnseen in the options nothing is shown, for
   tools/duelsim.js.
   Losing offers a retry. */

export const Duel = (() => {
  let active = false;
  let opts = null;
  let duelIdx = 0;
  let curFight = null;
  let hero = null;
  let theme = null;
  let view = null; // the DuelView, or null when the browser has no 3D; then the four below are painted instead
  let backdrop = null;
  let grass = null;
  let leaves = [];
  let player = null;
  let foe = null;
  let ground = THE_LINE; // where the two may stand (duelGround.js)
  let steering = new Steering(); // which way the keys send the hero
  let particles = [];
  let texts = [];
  let hints = [];
  let stats = null;
  let gear = BASE; // what the hero's gear does for him in this fight (kit.js)
  let scene = 'intro';
  let sceneT = 0;
  let now = 0;
  let slowT = 0;
  let shake = 0;
  let endInfo = null;
  let redFlash = 0;
  const seen = {};
  const backdrops = {};

  // a duel is an index into the chapter's DUELS, or a duel's own description (the fights in the field are made up as they happen)
  const backdropKey = (which, fight) =>
    typeof which === 'object' ? 'theme:' + fight.theme : which;
  function paintBackdrop(which, fight) {
    backdrop = fight.bg
      ? bg(fight.bg)
      : backdrops[backdropKey(which, fight)] ||
        (backdrops[backdropKey(which, fight)] = makeBackdrop(
          theme,
          typeof which === 'object' ? 41 : 11 + which * 7,
        ));
  }
  function start(which, options) {
    opts = options || {};
    duelIdx = which;
    const fight = (curFight = typeof which === 'object' ? which : DUELS[which]);
    theme = THEMES[fight.theme];
    if (view) view.close();
    const isIn3D = canShow3D();
    view = isIn3D && !opts.isUnseen ? new DuelView(fight) : null;
    ground = isIn3D ? groundOf(view ? view.room : OPEN_ROOM) : THE_LINE;
    if (!isIn3D) paintBackdrop(which, fight);
    grass = fight.deck ? { back: [], front: [] } : makeGrass(theme);
    leaves = makeLeaves(theme.leafN);
    hero = fight.hero || CHAPTER.hero;
    gear = opts.stats || Kit.stats(hero.name);
    const maxHp = (opts.maxHp || 100) + (gear.hp || 0);
    player = makeFighter({
      name: hero.name,
      look: Kit.look(hero.name, hero.look),
      x: 440,
      facing: 1,
      hp: maxHp,
    });
    player.hp = Math.max(1, Math.round(maxHp * (opts.hpFrac || 1)));
    foe = makeFighter({
      name: fight.foe.name,
      look: fight.foe.look,
      x: 840,
      facing: -1,
      hp: fight.foe.hp,
      comp: fight.foe.comp,
      scale: fight.foe.scale,
      ai: { ...fight.foe.ai },
    });
    face(player, 0);
    face(foe, Math.PI);
    steering = new Steering();
    particles = [];
    texts = [];
    hints = [];
    stats = { parries: 0, hitsTaken: 0, cuts: 0, time: 0 };
    now = 0;
    slowT = 0;
    shake = 0;
    endInfo = null;
    redFlash = 0;
    scene = 'intro';
    sceneT = 0;
    active = true;
    Music.set('tense');
  }

  /* Things that fly or float start at a place on the stage: { x, y, z } in pixels, y down from the top of the picture. */
  function sparks(at, n, color, speed = 380) {
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * TAU;
      const v = speed * (0.3 + Math.random());
      particles.push({
        k: 'spark',
        ...at,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 80,
        life: 0.25 + Math.random() * 0.3,
        t: 0,
        col: color,
      });
    }
  }
  function dust(fighter, n) {
    for (let i = 0; i < n; i++) {
      particles.push({
        k: 'dust',
        x: fighter.x + (Math.random() - 0.5) * 40,
        y: GROUND - 4,
        z: fighter.z,
        vx: (Math.random() - 0.5) * 90,
        vy: -20 - Math.random() * 40,
        life: 0.6 + Math.random() * 0.5,
        t: 0,
        r: 8 + Math.random() * 12,
      });
    }
  }
  function slash(at, a) {
    particles.push({ k: 'slash', ...at, a, life: 0.22, t: 0 });
  }
  function floatText(at, str, color, size = 30) {
    texts.push({ ...at, text: str, col: color, size, t: 0, life: 1.1 });
  }
  // places for them: over a fighter's head, and between the two at the line of a cut, `shift` pixels toward the foe
  const overHead = (fighter, height = 230) => ({
    x: fighter.x,
    y: GROUND - height,
    z: fighter.z,
  });
  const bladesMeet = (line, shift) => ({
    x: (player.x + foe.x) / 2 + Math.cos(player.heading) * shift,
    y: GROUND - LINE_Y[line],
    z: (player.z + foe.z) / 2 + Math.sin(player.heading) * shift,
  });
  const above = (at, height) => ({ ...at, y: at.y - height });
  function hint(key, str, dur = 3.4) {
    if (seen[key]) return;
    seen[key] = true;
    hints.push({ text: str, t: 0, dur });
  }
  function slowmo(t) {
    slowT = Math.max(slowT, t);
  }

  const P_REACH = 132;
  // how near two may come, middle to middle: a great cat is long, and its head goes before it
  const ROOM_FOR = { man: 92, beast: 116, roll: 55, line: 80 }; // line: in the painted version
  const PARRY_WINDOW = 0.22;
  const LINE_Y = { high: 150, low: 70 };
  /* How far to each side a blow still lands, in radians from straight ahead. A light blow follows you. A heavy one from
     above falls in a line, so a man who is already stepping aside is missed; a low one sweeps wide. */
  const ARCS = { player: 1, light: 1, heavyHigh: 0.42, heavyLow: 1.25 };
  const FLANK = 1.5; // radians off his front from where a cut comes past his guard
  const FLANK_DAMAGE = 1.3;
  // A parry counts if L was tapped any time from just before the glint until the blow lands (the glint is the
  // cue, so tapping the moment you see it must work). Three or more taps in a burst is mashing, and never parries.
  function parryTimed(player, foe) {
    const from =
      foe.glintAt != null
        ? foe.glintAt - 0.08 * (1 + gear.focus)
        : now - PARRY_WINDOW * (1 + gear.focus);
    if (player.parryAt < from) return false;
    if ((player.presses || []).filter(t => t > from - 0.5).length >= 3) {
      hint('mash', "Don't mash L. One tap, when you see the glint.");
      return false;
    }
    return true;
  }

  /* ---------- the player's cut ---------- */
  function damage(foe, n, at) {
    foe.hp = Math.max(0, foe.hp - Math.round(n));
    foe.flash = 0.15;
    shake = Math.max(shake, 7);
    sfx(foe.look.wood ? 'wood' : 'hit');
    sparks(at, 8, '#fff1d6', 260);
    slash(at, -0.6 + Math.random() * 1.2);
    if (foe.hp <= 0) {
      setState(foe, 'kneel');
      push(foe, 0);
      slowmo(0.6);
      sfx('fall');
      sfx('win');
      floatText(overHead(foe), curFight.spar ? 'He yields' : 'Defeated', '#f6e2b0', 38);
    }
  }
  function breakGuard(foe) {
    setState(foe, 'broken');
    foe.combo = 0;
    foe.comp = 0;
    sfx('break');
    slowmo(0.15);
    floatText(overHead(foe), 'Guard broken', '#ffd76a', 34);
    hint('broken', 'His guard is broken. Strike now, while he recovers!');
  }
  function resolvePlayerHit(player, foe) {
    stats.cuts++;
    const reach = P_REACH * (foe.scale > 1 ? 1.05 : 1);
    if (gapBetween(player, foe) > reach) return;
    if (foe.state === 'kneel' || angleOff(player, foe) > ARCS.player) return;
    const at = bladesMeet(player.line, 10);
    if (foe.state === 'broken') {
      damage(foe, 24 * gear.dmg, at);
      return;
    }
    if (foe.state === 'parried' || foe.state === 'overextended') {
      damage(foe, 18 * gear.dmg, at);
      foe.comp -= 8 * breakPower();
      if (foe.hp > 0 && foe.state === 'overextended') setState(foe, 'hurt');
      return;
    }
    const isFlank = angleOff(foe, player) > FLANK;
    if (!isFlank && answersCut(player, foe, at)) return;
    landCut(player, foe, at, isFlank);
  }
  // a foe who sees the cut coming may turn it: true if he did
  function answersCut(player, foe, at) {
    return readsCut(player, foe, at) || deflectsCut(player, foe, at) || blocksCut(player, foe, at);
  }
  // a wary foe (ai.read) sometimes sees a cut coming and turns it aside; the more composed he is, the likelier
  function readsCut(player, foe, at) {
    const isWatching = foe.ai.read && (foe.state === 'idle' || foe.state === 'switch');
    if (!isWatching) return false;
    if (Math.random() >= foeRead(foe) * clamp(foe.comp / foe.maxComp, 0, 1)) return false;
    sfx('parry');
    sparks(at, 18, '#ffe7a0', 420);
    shake = Math.max(shake, 8);
    setState(player, 'hurt');
    push(player, 220, headingTo(foe, player));
    player.buffer = null;
    foe.guard = player.line;
    foe.chain = 0;
    floatText(above(at, 50), 'Countered!', '#ff9a6a', 32);
    hint(
      'read',
      'He read that cut. Strike when he is open: after a parry, a dodge, or his own swing.',
    );
    startAttack(foe, 0, 0.8);
    return true;
  }
  // the third cut in a row he always turns, unless he is winding up a heavy blow
  function deflectsCut(player, foe, at) {
    if (foe.chain < 2) return false;
    if (foe.state === 'windup' && foe.atk && foe.atk.heavy) return false;
    foe.chain = 0;
    sfx(foe.look.wood ? 'wood' : 'clang');
    sparks(at, 12, '#ffd76a');
    foe.comp -= 4 * breakPower();
    foe.compDelay = 2.2;
    foe.guard = player.line;
    floatText(above(at, 40), 'Deflected', '#e9d9b8', 22);
    hint('deflect', 'He deflects a third cut in a row. Mix in parries and dodges.');
    startAttack(foe, 0, 0.7);
    return true;
  }
  // a cut at the line he guards stops on his blade, unless he is busy with a blow of his own or reeling
  function blocksCut(player, foe, at) {
    const isBusy = ['windup', 'strike', 'recover', 'hurt'].includes(foe.state);
    if (isBusy || foe.guard !== player.line) return false;
    sfx(foe.look.wood ? 'wood' : 'block');
    sparks(at, 10, '#ffd76a');
    setState(foe, 'guardHit');
    foe.comp -= 12 * breakPower();
    foe.compDelay = 2.2;
    floatText(above(at, 40), 'Blocked', '#e9d9b8', 22);
    const other = player.line === 'high' ? 'low' : 'high';
    const key = player.line === 'high' ? 'K' : 'J';
    hint(
      'blocked',
      `Blocked. His guard is ${player.line.toUpperCase()}. Cut ${other} instead: {${key}}.`,
    );
    if (Math.random() < foeAggression(foe) * 0.5) foe.counter = true;
    if (foe.comp <= 0) breakGuard(foe);
    return true;
  }
  function landCut(player, foe, at, isFlank) {
    // heavy blows never flinch; with ai.trade, neither does a light blow once it has glinted
    const armored =
      foe.state === 'windup' && foe.atk && (foe.atk.heavy || (foe.ai.trade && foe.glinted));
    damage(foe, 11 * gear.dmg * (isFlank ? FLANK_DAMAGE : 1), at);
    foe.comp -= 5 * breakPower();
    foe.compDelay = 2.2;
    foe.chain++;
    foe.chainT = 1.4;
    if (foe.hp <= 0) return;
    if (isFlank) {
      floatText(above(at, 50), 'From the side!', '#ffd76a', 26);
      hint('flank', 'You came at him from the side, where he has no guard.');
    }
    if (!armored) {
      setState(foe, 'hurt');
      foe.combo = 0;
    } else {
      floatText(overHead(foe), 'He does not flinch!', '#ff8a6a', 24);
    }
    // after a hit he changes line half the time, and a quarter of the time guards the line you just cut
    const roll = Math.random();
    if (roll < 0.5) foe.wantSwitch = true;
    else if (roll < 0.75) foe.guard = player.line;
    if (foe.comp <= 0) breakGuard(foe);
  }

  /* ---------- the foe's blow ---------- */
  function arcOf(attack) {
    if (!attack.heavy) return ARCS.light;
    return attack.line === 'high' ? ARCS.heavyHigh : ARCS.heavyLow;
  }
  // did the blow pass you by: out of reach, or you were rolling, or had stepped out of its way?
  function missesPlayer(foe, player) {
    const { heavy } = foe.atk;
    if (gapBetween(foe, player) > foe.ai.reach + 12) {
      if (heavy) foe.dodged = true;
      return true;
    }
    const isPast = angleOff(foe, player) > arcOf(foe.atk);
    if (!isPast && player.invuln <= 0) return false;
    foe.dodged = true;
    if (heavy) {
      floatText(overHead(player, 220), isPast ? 'Slipped past' : 'Dodged', '#e9d9b8', 24);
    }
    if (heavy && isPast && player.state !== 'dodge' && !ground.isLine) {
      hint('aside', 'You stepped out of its way: a blow from above cannot follow you.');
    }
    return true;
  }
  function resolveFoeHit(foe, player) {
    if (player.state === 'down' || missesPlayer(foe, player)) return;
    const { ai } = foe;
    const { heavy } = foe.atk;
    const at = bladesMeet(foe.atk.line, -10);
    const canGuard = isFree(player);
    if (!heavy && canGuard && parryTimed(player, foe)) {
      parry(player, foe, at);
      return;
    }
    if (!heavy && player.state === 'block') {
      block(player, foe, at);
      return;
    }
    if (heavy && (player.state === 'block' || (canGuard && parryTimed(player, foe)))) {
      floatText(overHead(player, 220), 'Unblockable!', '#ff6a4a', 28);
    }
    hurtPlayer(player, (heavy ? ai.heavyDmg : ai.dmg) * Difficulty.effects().foeDamage, heavy, at);
  }
  function parry(player, foe, at) {
    sfx('parry');
    sparks(at, 26, '#ffe7a0', 520);
    slowmo(0.3);
    shake = Math.max(shake, 10);
    setState(player, 'block');
    stats.parries++;
    setState(foe, 'parried');
    foe.combo = 0;
    foe.comp -= 30 * breakPower();
    foe.compDelay = 2.6;
    floatText(above(at, 50), 'Parry!', '#ffd76a', 40);
    if (gear.mend && player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + gear.mend);
      floatText(overHead(player, 240), `+${gear.mend}`, '#9ad07a', 26);
    }
    hint('parried', 'Perfect parry! He is off balance. Strike back now.');
    if (foe.comp <= 0) breakGuard(foe);
  }
  function block(player, foe, at) {
    sfx(foe.look.wood ? 'wood' : 'block');
    sparks(at, 8, '#ffd76a', 260);
    player.hp = Math.max(
      0,
      player.hp - Math.ceil(foe.ai.dmg * Difficulty.effects().foeDamage * 0.15 * (1 - gear.guard)),
    );
    push(player, 160, headingTo(foe, player));
    if (!curFight.spar) {
      hint(
        'blockonly',
        'Blocking holds him off. A well-timed tap of {L} parries and opens him up.',
      );
    }
    if (player.hp <= 0) playerDown(player);
  }
  function hurtPlayer(player, n, heavy, at) {
    player.hp = Math.max(0, player.hp - Math.round(n * (1 - gear.guard)));
    stats.hitsTaken++;
    redFlash = 0.35;
    shake = Math.max(shake, heavy ? 14 : 8);
    sfx('hit');
    sparks(at, 10, '#ffb0a0', 280);
    slash(at, 0.4);
    player.buffer = null;
    if (player.hp <= 0) {
      playerDown(player);
      return;
    }
    setState(player, heavy ? 'stagger' : 'hurt');
    push(player, heavy ? 320 : 140, headingTo(foe, player));
  }
  function playerDown(player) {
    setState(player, 'down');
    push(player, 0);
    sfx('fall');
    sfx('lose');
    slowmo(0.5);
  }
  // the foe begins a blow. windMul shortens the wind-up of the follow-up blows in a combination (never heavy)
  function startAttack(foe, combo, windMul = 1) {
    const ai = foe.ai;
    const heavy = windMul === 1 && Math.random() < ai.heavyChance;
    foe.atk = {
      heavy,
      line: Math.random() < 0.5 ? 'high' : 'low',
      wind: (heavy ? rand(ai.heavyWind) : rand(ai.wind)) * windMul * Difficulty.effects().foeWindup,
    };
    foe.combo = combo;
    foe.resolved = false;
    foe.dodged = false;
    foe.glint = null;
    foe.glinted = false;
    foe.glintAt = null;
    setState(foe, 'windup');
  }

  /* ---------- the player ---------- */
  const PLAYER_SPEED = { ahead: 230, aside: 195 }; // pixels a second
  const PLAYER_TURNS = 14; // radians a second: his eyes are always on his foe
  /* Where a dodge goes: toward the foe it is a roll that carries you past his shoulder, to the side a roll round him, and
     otherwise a hop back, still facing him. The speeds are those it begins with, in pixels a second. */
  const DODGES = { past: 980, round: 800, back: 620 };
  const SHOULDER = 75; // pixels: how wide of his middle a roll past him goes

  // he can act: he is neither in the middle of a cut or a dodge nor reeling from a blow
  const isFree = player => player.state === 'idle' || player.state === 'block';

  // the way the keys ask for, from the line to the foe, or null; without a picture W is simply toward him
  function wantedWay() {
    const toFoe = headingTo(player, foe);
    const toCamera = view ? view.bearing : toFoe + Math.PI;
    return steering.wantedWay(down, toFoe, toCamera, ground.isLine);
  }
  function startDodge(player, foe) {
    const way = wantedWay();
    setState(player, 'dodge');
    player.invuln = 0.24 + gear.dodge;
    player.dodgeCd = 0.55 / gear.speed;
    player.dodge = { ...dodgeAlong(way), heading: 0, speed: 0 };
    player.dodge.speed = DODGES[player.dodge.way];
    player.dodge.heading = dodgeHeading(player, foe);
    steering.forget();
    sfx('dodge');
    dust(player, 5);
  }
  // the dodge that goes most nearly the way the keys point; aside is 1 to his right, -1 to his left, 0 neither
  function dodgeAlong(way) {
    if (way === null) return { way: 'back', aside: 0 };
    const off = Math.abs(way);
    const side = Math.sign(way);
    if (off < 0.9) return { way: 'past', aside: off > 0.35 ? side : 0 };
    if (off < 2.2) return { way: 'round', aside: side };
    return { way: 'back', aside: off < 2.8 ? side : 0 };
  }
  function dodgeHeading(player, foe) {
    const { way, aside } = player.dodge;
    const toFoe = headingTo(player, foe);
    if (way === 'round') return toFoe + (aside * Math.PI) / 2; // asked again every moment, so that he goes round
    if (way === 'back') return toFoe + Math.PI - (aside * Math.PI) / 4;
    if (ground.isLine) return toFoe;
    const pastShoulder = Math.asin(Math.min(1, SHOULDER / gapBetween(player, foe)));
    if (aside) return toFoe + aside * Math.max(pastShoulder, 0.9);
    return toFoe + seenSide() * pastShoulder;
  }
  // straight past the foe he goes on the side of the camera, where he is seen
  const seenSide = () => (view ? view.shoulder : 1);
  function rollOn(player, foe, dt) {
    const { dodge } = player;
    if (dodge.way === 'round') dodge.heading = dodgeHeading(player, foe);
    push(player, dodge.speed, dodge.heading);
    dodge.speed *= Math.pow(0.02, dt);
  }
  // L, J, K and Space are kept for a quarter of a second, for a moment when he is free to act on them
  function readPlayerKeys(player) {
    if (hit['l']) {
      player.presses = (player.presses || []).filter(t => now - t < 1.2);
      player.presses.push(now);
      player.parryAt = now;
    }
    if (hit['j']) player.buffer = { line: 'high', at: now };
    if (hit['k']) player.buffer = { line: 'low', at: now };
    if (hit[' ']) player.buffer = { dodge: true, at: now };
    if (player.buffer && now - player.buffer.at > 0.25) player.buffer = null;
  }
  function actOnKeys(player, foe) {
    const { buffer } = player;
    if (!buffer) return;
    player.buffer = null;
    if (!buffer.dodge) {
      player.line = buffer.line;
      setState(player, 'windup');
    } else if (player.dodgeCd <= 0) {
      startDodge(player, foe);
    }
  }
  function walkOrBlock(player, foe) {
    if (down['l']) {
      if (player.state !== 'block') setState(player, 'block');
      push(player, 0);
      return;
    }
    if (player.state === 'block') setState(player, 'idle');
    const way = wantedWay();
    player.walking = way !== null;
    if (way === null) {
      push(player, 0);
      return;
    }
    const speed = lerp(PLAYER_SPEED.ahead, PLAYER_SPEED.aside, Math.abs(Math.sin(way)));
    push(player, speed * gear.speed, headingTo(player, foe) + way);
  }
  function updatePlayer(player, foe, dt) {
    player.t += dt;
    player.invuln = Math.max(0, player.invuln - dt);
    player.dodgeCd = Math.max(0, player.dodgeCd - dt);
    player.walking = false;
    const isOver = player.state === 'down' || (foe.state === 'kneel' && isFree(player));
    if (isOver) {
      push(player, 0);
      return;
    }
    readPlayerKeys(player);
    if (isFree(player)) actOnKeys(player, foe);
    switch (player.state) {
      case 'idle':
      case 'block':
        walkOrBlock(player, foe);
        break;
      case 'windup':
        push(player, 0);
        if (player.t >= 0.11 / gear.speed) {
          setState(player, 'strike');
          push(player, 280);
          sfx('swish');
          resolvePlayerHit(player, foe);
        }
        break;
      case 'strike':
        slide(player, 0.001, dt);
        if (player.t >= 0.12 / gear.speed) setState(player, 'recover');
        break;
      case 'recover':
        push(player, 0);
        if (player.t >= 0.2 / gear.speed) setState(player, 'idle');
        break;
      case 'dodge':
        rollOn(player, foe, dt);
        if (player.t >= 0.3) setState(player, 'idle');
        break;
      case 'hurt':
        slide(player, 0.01, dt);
        if (player.t >= 0.32) setState(player, 'idle');
        break;
      case 'stagger':
        slide(player, 0.01, dt);
        if (player.t >= 0.7) setState(player, 'idle');
        break;
    }
    moveOn(player, ground, dt);
  }

  /* ---------- the foe ---------- */
  /* How fast he turns to keep you before him, in radians a second. Once the glint of a heavy blow has shown he has
     chosen where it falls: from above he hardly turns any more, in a low sweep he still does. */
  const FOE_TURNS = { free: 6, recover: 3, windup: 4.5, heavyHigh: 0.6, heavyLow: 3 };
  const CIRCLING = { man: 0.34, beast: 0.6 }; // how fast he circles, as a share of his walking speed
  function foeTurns({ state, atk, glinted }) {
    if (['idle', 'switch', 'guardHit'].includes(state)) return FOE_TURNS.free;
    if (state === 'recover') return FOE_TURNS.recover;
    if (state !== 'windup') return 0;
    if (!atk.heavy || !glinted) return FOE_TURNS.windup;
    return atk.line === 'high' ? FOE_TURNS.heavyHigh : FOE_TURNS.heavyLow;
  }
  // he comes within reach of you, gives way when you are too near, and circles you meanwhile, now one way, now the other
  function stepAbout(foe, gap, dt) {
    const { ai, circling } = foe;
    const want = ai.reach - 18;
    let ahead = 0;
    if (gap > want + 25) ahead = 1;
    else if (gap < want - 40) ahead = -1;
    circling.left -= dt;
    if (circling.left <= 0) {
      circling.aside = ground.isLine ? 0 : Math.floor(Math.random() * 3) - 1;
      circling.left = 0.8 + Math.random() * 1.6;
    }
    const share = foe.look.beast ? CIRCLING.beast : CIRCLING.man;
    goAlong(foe, ahead * ai.speed, circling.aside * ai.speed * share);
    foe.walking = ahead !== 0 || circling.aside !== 0;
  }
  /* The foe's mind. His ai settings come from the chapter's DUELS (or field.js ai() for fights in the field):
       think [min, max]      seconds between decisions        aggro      chance to attack when in reach
       switch                chance to change his guard line  reach      how far his blade reaches, in pixels
       speed                 walking speed, pixels a second   compRegen  composure won back each second
       wind, heavyWind       wind-up of a light / heavy blow, [min, max] seconds
       heavyChance           chance a blow is heavy (red glint: it can't be parried, dodge it)
       combo, comboChance    how many follow-up blows, and how often he chains them
       comboMul              wind-up of a follow-up blow, as a share of a first blow's (default 0.7)
       dmg, heavyDmg         damage of a light / heavy blow
       read                  chance he turns your cut aside (scaled by his composure)
       trade                 his light blows don't flinch once they have glinted
       parriedT, brokenT     seconds he stays open after a parry / after his guard breaks */
  // what the chosen difficulty makes of the foe's numbers, read afresh each time so a change applies at once
  function breakPower() {
    return gear.brk * Difficulty.effects().compBreak;
  }
  function foeRead(foe) {
    return foe.ai.read * Difficulty.effects().foeRead;
  }
  function foeAggression(foe) {
    return Math.min(1, foe.ai.aggro * Difficulty.effects().foeAggression);
  }
  // seconds before the blow lands that its glint shows: at most 0.26, or half the wind-up, plus the difficulty's offset
  function glintLead(foe) {
    const normalLead = Math.min(0.26, foe.atk.wind * 0.5);
    const lead = normalLead + Difficulty.effects().glintLead;
    const shortest = Math.min(normalLead, 0.1); // a glint shorter than this could not be seen or answered
    return clamp(lead, shortest, foe.atk.wind);
  }
  function updateFoe(foe, player, dt) {
    const ai = foe.ai;
    foe.t += dt;
    if (foe.chainT > 0) {
      foe.chainT -= dt;
      if (foe.chainT <= 0) foe.chain = 0;
    }
    if (foe.compDelay > 0) {
      foe.compDelay -= dt;
    } else if (foe.state !== 'broken' && foe.state !== 'kneel') {
      foe.comp = Math.min(
        foe.maxComp,
        foe.comp + ai.compRegen * Difficulty.effects().foeCompRegen * dt,
      );
    }
    const gap = gapBetween(foe, player);
    const away = headingTo(player, foe);
    foe.walking = false;
    if (player.state === 'down' && foe.state !== 'kneel') {
      if (foe.state !== 'idle') setState(foe, 'idle');
      push(foe, 0);
      return;
    }
    switch (foe.state) {
      case 'idle':
        stepAbout(foe, gap, dt);
        decide(foe, gap, dt);
        break;
      case 'switch':
        push(foe, 0);
        if (foe.t >= 0.3) {
          foe.guard = foe.guard === 'high' ? 'low' : 'high';
          setState(foe, 'idle');
        }
        break;
      case 'guardHit':
        push(foe, 40, away);
        if (foe.t >= 0.2) setState(foe, 'idle');
        break;
      case 'windup':
        push(foe, foe.atk.heavy ? 25 : 0);
        if (!foe.glinted && foe.t >= foe.atk.wind - glintLead(foe)) {
          showGlint(foe);
        }
        if (foe.t >= foe.atk.wind) {
          setState(foe, 'strike');
          push(foe, 320);
          sfx('swish');
        }
        break;
      case 'strike':
        slide(foe, 0.001, dt);
        if (!foe.resolved && foe.t >= 0.05) {
          foe.resolved = true;
          resolveFoeHit(foe, player);
        }
        if (foe.state === 'strike' && foe.t >= 0.15) endBlow(foe);
        break;
      case 'recover':
        push(foe, 0);
        if (foe.t >= foe.recoverT) setState(foe, 'idle');
        break;
      case 'overextended':
        push(foe, 0);
        if (foe.t >= 0.95) setState(foe, 'idle');
        break;
      case 'hurt':
        push(foe, 70, away);
        if (foe.t >= 0.3) setState(foe, 'idle');
        break;
      case 'parried':
        push(foe, 40 * Math.max(0, 1 - foe.t * 3), away);
        if (foe.t >= (ai.parriedT || 1.0) * Difficulty.effects().foeOpenTime) setState(foe, 'idle');
        break;
      case 'broken':
        push(foe, 0);
        if (foe.t >= (ai.brokenT || 1.8) * Difficulty.effects().foeOpenTime) {
          foe.comp = foe.maxComp * 0.6;
          setState(foe, 'idle');
        }
        break;
      case 'kneel':
        push(foe, 0);
        break;
    }
    const isStopped = moveOn(foe, ground, dt);
    if (isStopped && foe.walking) foe.circling.aside *= -1; // at the edge of the ground he circles back
    if (foe.glint) {
      foe.glint.t += dt;
      if (foe.glint.t > 0.4) foe.glint = null;
    }
  }
  // now and then he chooses what to do next: answer a blocked cut, change his guard, or strike
  function decide(foe, gap, dt) {
    const { ai } = foe;
    foe.think -= dt;
    if (foe.counter) {
      foe.counter = false;
      if (gap < ai.reach + 20) {
        startAttack(foe, 0, 0.75);
        return;
      }
    }
    if (foe.think > 0) return;
    foe.think = rand(ai.think);
    if (foe.wantSwitch || Math.random() < ai.switch) {
      foe.wantSwitch = false;
      setState(foe, 'switch');
    } else if (gap < ai.reach + 50 && Math.random() < foeAggression(foe)) {
      startAttack(foe, ai.combo > 0 && Math.random() < ai.comboChance ? ai.combo : 0);
    }
  }
  // the flash on his blade that warns of a blow: gold for one that can be parried, red for a heavy one
  function showGlint(foe) {
    foe.glinted = true;
    foe.glintAt = now;
    foe.glint = { t: 0, heavy: foe.atk.heavy };
    if (foe.atk.heavy) {
      sfx('warn');
      hint('red', 'Red glint: this blow cannot be blocked. Dodge back with {Space}!');
      return;
    }
    sfx('glint');
    if (!curFight.spar) {
      hint('gold', 'Gold glint: tap {L} just as the blow lands to parry.');
    } else {
      hint(
        'goldspar',
        'He is about to strike. Hold {L} to block, or tap it on the gold glint to parry.',
      );
    }
  }
  // after a blow: a heavy one that missed leaves him open; otherwise the next of his combination, or his guard again
  function endBlow(foe) {
    if (foe.dodged && foe.atk.heavy) {
      setState(foe, 'overextended');
      floatText(overHead(foe), 'Opening!', '#ffd76a', 30);
      hint('opening', 'He overreached. Punish him while he recovers!');
    } else if (foe.combo > 0) {
      startAttack(foe, foe.combo - 1, (foe.ai.comboMul || 0.7) * Difficulty.effects().foeComboPace);
    } else {
      foe.recoverT = foe.atk.heavy ? 0.55 : 0.38;
      setState(foe, 'recover');
    }
  }

  /* ---------- both together ---------- */
  // each turns to face the other, as fast as what he is doing lets him; on the painted line he simply faces him
  function turnFighters(dt) {
    if (ground.isLine) {
      const isFoeTurning = ['idle', 'switch', 'guardHit', 'recover'].includes(foe.state);
      if (isFree(player)) turnToward(player, foe, Infinity);
      if (isFoeTurning) turnToward(foe, player, Infinity);
      return;
    }
    const isTurning = isFree(player) || player.state === 'windup' || player.state === 'dodge';
    if (isTurning) turnToward(player, foe, PLAYER_TURNS * dt);
    turnToward(foe, player, foeTurns(foe) * dt);
  }
  /* Two bodies need room. In 3D nobody goes through the other: whoever walks in, or springs at him, is stopped by him.
     On the painted line there is no way round, so there they may pass, and only ease apart when they come to rest.
     A roll goes close by him. */
  function keepApart(dt) {
    if (player.state === 'dodge') {
      const { roll } = ROOM_FOR;
      if (!ground.isLine) easeApart(player, foe, roll, ground, { most: roll, share: 1 });
      return;
    }
    if (ground.isLine && (player.walking || foe.state === 'strike')) return;
    const body = foe.look.beast ? ROOM_FOR.beast : ROOM_FOR.man;
    const room = (ground.isLine ? ROOM_FOR.line : body) * Math.max(1, foe.scale);
    if (foe.state === 'strike') easeApart(foe, player, room, ground, { most: room, share: 1 });
    else if (player.walking) easeApart(player, foe, room, ground, { most: room, share: 1 });
    else easeApart(player, foe, room, ground, { most: 260 * dt });
  }
  // a fight that is won or lost ends a moment later
  function watchForEnd() {
    if (endInfo) return;
    if (foe.state === 'kneel' && foe.t > 1.4) endInfo = { result: 'win', choice: null, line: '' };
    if (player.state === 'down' && player.t > 1.6) endInfo = { result: 'lose' };
    if (!endInfo) return;
    scene = 'end';
    sceneT = 0;
  }
  function updateFight(dt) {
    now += dt;
    stats.time += dt;
    updatePlayer(player, foe, dt);
    updateFoe(foe, player, dt);
    turnFighters(dt);
    keepApart(dt);
    animate(player, dt);
    animate(foe, dt);
    watchForEnd();
    if (sceneT > 0.6 && !ground.isLine) {
      hint('move', 'Move with {W} {A} {S} {D}. Walk round to his side: he has no guard there.');
    }
    if (sceneT > 0.6 && curFight.lesson) {
      hint('lesson' + (curFight.key || duelIdx), curFight.lesson, 5);
    }
    if (curFight.spar && sceneT > 9) {
      hint('blockhelp', 'Hold {L} to block his cuts. Watch his sword to see which line he guards.');
    }
  }
  // a foe who is spared gets up and goes, along the stage, away from the hero
  function walkOff(foe, dt) {
    if (!endInfo.leaving) endInfo.leaving = { heading: headingTo(player, foe) };
    const isAtEdge = !ground.isLine && (foe.z <= ground.back || foe.z >= ground.front);
    if (isAtEdge) endInfo.leaving.heading = foe.x < player.x ? Math.PI : 0;
    face(foe, endInfo.leaving.heading);
    push(foe, 90);
    foe.walking = true;
    foe.x += foe.vx * dt;
    foe.z += foe.vz * dt;
  }
  function updateAmbient(dt) {
    updateLeaves(leaves, theme.wind, dt, sceneT);
    for (const pt of particles) {
      pt.t += dt;
      if (pt.k === 'spark') {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 900 * dt;
        pt.vx *= 0.96;
      }
      if (pt.k === 'dust') {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.r += 20 * dt;
      }
    }
    particles = particles.filter(player => player.t < player.life);
    for (const t of texts) {
      t.t += dt;
      t.y -= 30 * dt;
    }
    texts = texts.filter(t => t.t < t.life);
    if (hints.length) {
      hints[0].t += dt;
      if (hints[0].t > hints[0].dur) hints.shift();
    }
  }

  /* Where the words of the end are written, in screen pixels from the top. Over the painted picture they stand in the
     middle; in 3D they keep to the top and the bottom, as the two men are seen close between them. */
  const END_ROWS = {
    painted: { title: 200, stats: 270, line: 400, boxes: 470, chosen: 420, next: 560 },
    inView: { title: 92, stats: 140, line: 566, boxes: 596, chosen: 600, next: 656 },
  };
  const endRows = () => (view ? END_ROWS.inView : END_ROWS.painted);
  const MERCY = {
    x: 330,
    w: 280,
    h: 56,
    get y() {
      return endRows().boxes;
    },
  };
  const FINISH = {
    x: 670,
    w: 280,
    h: 56,
    get y() {
      return endRows().boxes;
    },
  };
  // how far the screen jolts now, in pixels: nothing when the player has turned screen shake off
  function shownShake() {
    return Settings.get('screenShake') ? shake : 0;
  }
  function update(realDt) {
    if (!active) return;
    sceneT += realDt;
    if (slowT > 0) slowT -= realDt;
    const dt = realDt * (slowT > 0 ? 0.22 : 1);
    shake = Math.max(0, shake - realDt * 40);
    redFlash = Math.max(0, redFlash - realDt);
    const fight = curFight;
    if (scene === 'intro') {
      animate(player, realDt);
      animate(foe, realDt);
      if (sceneT > 2.4 || hit['enter']) {
        scene = 'fight';
        sceneT = 0;
      }
    } else if (scene === 'fight') {
      updateFight(dt);
    } else if (scene === 'end') {
      animate(player, realDt);
      animate(foe, realDt);
      if (endInfo.result === 'lose') {
        if (hit['enter'] || click) start(duelIdx, { ...opts, hpFrac: 1 });
      } else if (!fight.spar && !fight.noMercy && !endInfo.choice) {
        let ch = null;
        // not at once: S is also the step back, and may still be pressed from the fight
        const isReady = sceneT > 0.5;
        if ((isReady && hit['s']) || inBox(click, MERCY.x, MERCY.y, MERCY.w, MERCY.h)) ch = 'spare';
        if (hit['f'] || inBox(click, FINISH.x, FINISH.y, FINISH.w, FINISH.h)) ch = 'finish';
        if (ch) {
          sfx('ui');
          endInfo.choice = ch;
          endInfo.line =
            ch === 'spare'
              ? fight.spareLine || 'He limps away. What you give away is yours.'
              : fight.finishLine || 'You end it. The road is quiet now, and a little colder.';
          if (ch === 'spare') setState(foe, 'idle');
        }
      } else if (hit['enter'] || (click && sceneT > 0.4)) {
        active = false;
        if (opts.onEnd) {
          opts.onEnd({ result: 'win', mercy: endInfo.choice, hp: player.hp / player.maxHp });
        }
        return;
      }
      // (endInfo is empty when a lost fight has just begun again)
      if (endInfo && endInfo.choice === 'spare') walkOff(foe, realDt);
    }
    updateAmbient(scene === 'fight' ? dt : realDt);
    if (view) {
      const shown = { player, foe, scene, sceneT, slowT, shake: shownShake(), endInfo, particles };
      view.update(shown, scene === 'fight' ? dt : realDt, realDt);
    }
  }

  /* ---------- drawing ---------- */
  function drawGlint(fighter) {
    if (!fighter.glint) return;
    const glint = fighter.glint;
    const progress = glint.t / 0.4;
    const x = fighter.tipW.x;
    const y = fighter.tipW.y;
    const color = glint.heavy ? '255,70,45' : '255,215,110';
    const radius = (glint.heavy ? 46 : 36) * (1 - progress * 0.6);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 1.6);
    glow.addColorStop(0, `rgba(${color},${0.9 * (1 - progress)})`);
    glow.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius * 2, y - radius * 2, radius * 4, radius * 4);
    ctx.strokeStyle = `rgba(255,255,240,${1 - progress})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + progress;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }
    ctx.stroke();
  }
  function drawTrail(fighter, color) {
    const trail = fighter.trail;
    if (trail.length < 2) return;
    ctx.fillStyle = color;
    for (let i = 1; i < trail.length; i++) {
      ctx.globalAlpha = 0.12 + (0.35 * i) / trail.length;
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.lineTo(lerp(trail[i].hx, trail[i].x, 0.45), lerp(trail[i].hy, trail[i].y, 0.45));
      ctx.lineTo(
        lerp(trail[i - 1].hx, trail[i - 1].x, 0.45),
        lerp(trail[i - 1].hy, trail[i - 1].y, 0.45),
      );
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawParticles() {
    ctx.lineCap = 'round';
    for (const p of particles) {
      const k = p.t / p.life;
      if (p.k === 'spark') {
        ctx.strokeStyle = p.col;
        ctx.globalAlpha = 1 - k;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);
        ctx.stroke();
      } else if (p.k === 'dust') {
        ctx.fillStyle = theme.gLight;
        ctx.globalAlpha = 0.35 * (1 - k);
        ell(ctx, p.x, p.y, p.r, p.r * 0.6);
      } else if (p.k === 'slash') {
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = '#fff8e8';
        ctx.lineWidth = 5 * (1 - k) + 1;
        const L = 70 + 40 * k;
        ctx.beginPath();
        ctx.moveTo(p.x - Math.cos(p.a) * L, p.y - Math.sin(p.a) * L);
        ctx.lineTo(p.x + Math.cos(p.a) * L, p.y + Math.sin(p.a) * L);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  // the mark over the foe's head that tells which line he guards: the lit half is the line, high or low
  function drawGuardMark(foe) {
    if (foe.state === 'kneel') return;
    if (!view) {
      paintGuardMark(foe);
      return;
    }
    const place = view.guardMarkAt(foe);
    if (place && scene === 'fight') paintGuardShield(foe, place.x, place.y);
  }
  // while he changes line the mark flickers
  const isMarkOff = foe => foe.state === 'switch' && Math.floor(foe.t * 16) % 2 === 0;
  function paintGuardMark(foe) {
    const x = foe.x;
    const y = (foe.headY || GROUND - 190) - 52;
    const broken = foe.state === 'broken';
    const seg = (yy, on) => {
      ctx.fillStyle = broken
        ? 'rgba(255,90,60,0.25)'
        : on
          ? 'rgba(246,226,176,0.95)'
          : 'rgba(30,20,14,0.45)';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - 8, yy, 16, 13, 4);
      ctx.fill();
      ctx.stroke();
    };
    const switching = isMarkOff(foe);
    seg(y, !switching && foe.guard === 'high');
    seg(y + 16, !switching && foe.guard === 'low');
  }
  /* In 3D the mark is a small shield, its point at (x, y), larger than the painted one, as the fighters are seen larger
     and from farther round. The half that guards is gold; the open half is dark, with a pale rim. */
  function paintGuardShield(foe, x, y) {
    const half = 17; // half its width, in pixels
    const top = y - 46;
    const middle = top + 22;
    const upper = new Path2D();
    upper.roundRect(x - half, top, half * 2, middle - top - 2, [6, 6, 0, 0]);
    const lower = new Path2D();
    lower.moveTo(x - half, middle + 2);
    lower.lineTo(x + half, middle + 2);
    lower.quadraticCurveTo(x + half, y - 8, x, y);
    lower.quadraticCurveTo(x - half, y - 8, x - half, middle + 2);
    lower.closePath();
    const isOff = isMarkOff(foe);
    const halves = [
      [upper, !isOff && foe.guard === 'high'],
      [lower, !isOff && foe.guard === 'low'],
    ];
    for (const [shape, isLit] of halves) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.stroke(shape);
      ctx.fillStyle = isLit ? '#ffd878' : '#3a291d';
      if (foe.state === 'broken') ctx.fillStyle = '#a03a26';
      ctx.fill(shape);
      ctx.strokeStyle = isLit ? '#fff6d8' : '#8f7a5c';
      ctx.lineWidth = 2;
      ctx.stroke(shape);
    }
  }
  function drawKeyLine() {
    const keys = hintLine(
      ground.isLine
        ? 'A / D  move     J  high cut     K  low cut     L  parry (tap) / block (hold)     Space  dodge (+ A / D: roll that way)'
        : 'W A S D  move     J  high cut     K  low cut     L  parry (tap) / block (hold)     Space  dodge (+ W A S D: that way)',
    );
    const size = 15;
    const left = 40;
    const margin = 20;
    ctx.font = font(size);
    const width = ctx.measureText(tr(keys)).width + margin * 2; // the Georgian is longer
    ctx.fillStyle = 'rgba(18,10,6,0.45)';
    ctx.beginPath();
    ctx.roundRect(left, H - 54, width, 34, 10);
    ctx.fill();
    text(keys, left + margin, H - 37, size, '#efe2c8', 'left');
  }
  function drawHUD(full) {
    const p = player;
    const e = foe;
    text(hero.name, 60, 44, 24, '#f6e8cc', 'left', true);
    brushBar(60, 76, 380, p.hp / p.maxHp, '#b8352a', 14);
    text(e.name, W - 60, 44, 24, '#f6e8cc', 'right', true);
    brushBar(W - 440, 76, 380, e.hp / e.maxHp, '#b8352a', 14, true);
    brushBar(
      W - 440,
      100,
      380,
      clamp(e.comp, 0, e.maxComp) / e.maxComp,
      e.state === 'broken' ? '#ff7a4a' : '#d9a441',
      7,
      true,
    );
    text('guard', W - 448, 100, 14, '#d8c7a6', 'right', true);
    drawGuardMark(e);
    if (!full) return;
    drawKeyLine();
    if (hints.length) {
      const h = hints[0];
      const a = Math.min(1, h.t * 4, (h.dur - h.t) * 3);
      ctx.globalAlpha = a;
      // in 3D it stands low, as a blade raised high and its glint are seen where the painted fight has it
      const y = view ? 632 : 153;
      const w = keyText(h.text, W / 2, y, 24, '#fbe9c2', false) + 60;
      ctx.fillStyle = 'rgba(18,10,6,0.62)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - w / 2, y - 25, w, 48, 14);
      ctx.fill();
      keyText(h.text, W / 2, y, 24, '#fbe9c2');
      ctx.globalAlpha = 1;
    }
    for (const t of texts) {
      ctx.globalAlpha = 1 - Math.max(0, (t.t - 0.6) / 0.5);
      const place = view ? view.toScreen(t) : t;
      const y = view ? clamp(place.y, 145, H - 140) : place.y; // in 3D, kept clear of the bars and the hint
      text(t.text, place.x, y, t.size, t.col, 'center', true, '600');
    }
    ctx.globalAlpha = 1;
    if (redFlash > 0) {
      ctx.fillStyle = `rgba(160,20,10,${redFlash * 0.5})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
  function drawIntro() {
    const fight = curFight;
    const k = sceneT;
    const a = k < 0.3 ? k / 0.3 : k > 2.0 ? Math.max(0, 1 - (k - 2.0) / 0.4) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    if (view) {
      darkenEdge(H, 440, 0.8);
      ctx.translate(0, 235); // below the fighters, who are seen above it
    } else {
      ctx.fillStyle = 'rgba(12,7,4,0.55)';
      ctx.fillRect(0, 250, W, 200);
    }
    text(
      fight.num ? `Duel ${fight.num}` : fight.kicker || '',
      W / 2,
      290,
      26,
      '#d9a441',
      'center',
      true,
    );
    text(fight.title, W / 2, 340, 52, '#f6e2b0', 'center', true, '600');
    text(
      `${fight.where}  ·  ${hero.name} against ${fight.foe.name}`,
      W / 2,
      395,
      21,
      '#ecd9b6',
      'center',
      true,
    );
    ctx.restore();
  }
  // a shadow from an edge of the picture (y = 0 or H) that fades out at `to`, for words to stand on
  function darkenEdge(edge, to, strength) {
    const fade = ctx.createLinearGradient(0, edge, 0, to);
    fade.addColorStop(0, `rgba(12,7,4,${strength})`);
    fade.addColorStop(0.6, `rgba(12,7,4,${strength * 0.75})`);
    fade.addColorStop(1, 'rgba(12,7,4,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, Math.min(edge, to), W, Math.abs(to - edge));
  }
  function darkenForEnd() {
    if (view) {
      const strength = Math.min(0.85, sceneT);
      darkenEdge(0, 260, strength);
      darkenEdge(H, 470, strength);
      return;
    }
    ctx.fillStyle = `rgba(12,7,4,${Math.min(0.6, sceneT)})`;
    ctx.fillRect(0, 0, W, H);
  }
  function drawEnd() {
    darkenForEnd();
    const rows = endRows();
    const fight = curFight;
    const statLine = y =>
      text(
        `Perfect parries: ${stats.parries}     Hits taken: ${stats.hitsTaken}     Time: ${stats.time.toFixed(1)} s`,
        W / 2,
        y,
        20,
        '#e8d8b8',
        'center',
        true,
      );
    if (endInfo.result === 'lose') {
      const top = view ? rows.title : 250;
      text(`${hero.name} falls to one knee`, W / 2, top, 50, '#f6e2b0', 'center', true, '600');
      text(
        'An oath unfinished is still an oath. Rise and try again.',
        W / 2,
        view ? rows.line : 310,
        22,
        '#ecd9b6',
        'center',
        true,
      );
      statLine(view ? rows.stats : 360);
      text(hintLine('Enter: try again'), W / 2, view ? 620 : 560, 22, '#d9a441', 'center', true);
      return;
    }
    text('Victory', W / 2, rows.title, 60, '#f6e2b0', 'center', true, '600');
    statLine(rows.stats);
    if (fight.spar || fight.noMercy) {
      text(
        fight.spar ? fight.sparLine : fight.endLine || 'He lowers his blade. "Enough!"',
        W / 2,
        rows.line,
        22,
        '#ecd9b6',
        'center',
        true,
      );
      text(hintLine('Enter: continue'), W / 2, rows.next, 22, '#d9a441', 'center', true);
      return;
    }
    if (!endInfo.choice) {
      text(
        fight.kneelLine || `The ${fight.foe.name.toLowerCase()} kneels in the dust, waiting.`,
        W / 2,
        rows.line,
        24,
        '#ecd9b6',
        'center',
        true,
      );
      panel(MERCY.x, MERCY.y, MERCY.w, MERCY.h, 0.7);
      text(
        hintLine('S: Spare him'),
        MERCY.x + MERCY.w / 2,
        MERCY.y + 29,
        24,
        '#f6e8cc',
        'center',
        true,
      );
      panel(FINISH.x, FINISH.y, FINISH.w, FINISH.h, 0.7);
      text(
        hintLine('F: Finish it'),
        FINISH.x + FINISH.w / 2,
        FINISH.y + 29,
        24,
        '#f6e8cc',
        'center',
        true,
      );
    } else {
      text(endInfo.line, W / 2, rows.chosen, 22, '#ecd9b6', 'center', true);
      text(hintLine('Enter: continue'), W / 2, rows.next, 22, '#d9a441', 'center', true);
    }
  }
  // the painted fight, for a browser without 3D; in 3D the DuelView shows all of this in its scene
  function paintFight() {
    ctx.save();
    const jolt = shownShake();
    if (jolt > 0) ctx.translate((Math.random() - 0.5) * jolt, (Math.random() - 0.5) * jolt);
    ctx.drawImage(backdrop, 0, 0);
    drawSideGrass(grass.back, sceneT, theme.wind);
    drawFighter(foe);
    drawFighter(player);
    drawTrail(player, 'rgba(255,244,214,1)');
    drawTrail(foe, 'rgba(255,214,190,1)');
    drawGlint(foe);
    drawParticles();
    drawSideGrass(grass.front, sceneT, theme.wind);
    drawLeaves(leaves, theme.leaf);
    finishFrame();
    ctx.restore();
  }
  function render() {
    if (view) {
      view.render();
      finishFrame();
    } else {
      paintFight();
    }
    if (scene === 'fight') drawHUD(true);
    if (scene === 'intro') drawIntro();
    if (scene === 'end') {
      drawHUD(false);
      drawEnd();
    }
  }

  return {
    start,
    update,
    render,
    get active() {
      return active;
    },
    // true while a won duel waits for the hero to spare his foe or finish him
    get isAskingMercy() {
      const isWon = scene === 'end' && endInfo && endInfo.result === 'win';
      return !!isWon && !curFight.spar && !curFight.noMercy && !endInfo.choice;
    },
    get debug() {
      return { scene, player, foe, stats, ground, view };
    },
  };
})();
