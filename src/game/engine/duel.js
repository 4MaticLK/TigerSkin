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
import { CHAPTER, DUELS } from './script.js';
import { bg } from './ui.js';
import { BASE, Kit } from './kit.js';
import { DuelView } from '../view3d/duels/duelView.js';
import { canShow3D } from '../view3d/theatre.js';
/* The duel engine (from the duel prototype). Duel.start(index, {maxHp, onEnd}) runs one side-view duel
   from the chapter's DUELS list, with the chapter's hero (CHAPTER.hero, or a duel's own `hero`).
   onEnd({result: 'win', mercy: 'spare' | 'finish' | null, hp}) fires when the player continues after winning; hp is the
   share of health the hero has left, so a chain of fights can carry it on (duel(i, {hpFrac})).
   A duel with deck: true is fought on planks (no grass).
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
    view = canShow3D() ? new DuelView(fight) : null;
    if (!view) paintBackdrop(which, fight);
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

  function sparks(x, y, n, color, speed = 380) {
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * TAU;
      const v = speed * (0.3 + Math.random());
      particles.push({
        k: 'spark',
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 80,
        life: 0.25 + Math.random() * 0.3,
        t: 0,
        col: color,
      });
    }
  }
  function dust(x, n) {
    for (let i = 0; i < n; i++) {
      particles.push({
        k: 'dust',
        x: x + (Math.random() - 0.5) * 40,
        y: GROUND - 4,
        vx: (Math.random() - 0.5) * 90,
        vy: -20 - Math.random() * 40,
        life: 0.6 + Math.random() * 0.5,
        t: 0,
        r: 8 + Math.random() * 12,
      });
    }
  }
  function slash(x, y, a) {
    particles.push({ k: 'slash', x, y, a, life: 0.22, t: 0 });
  }
  function floatText(x, y, str, color, size = 30) {
    texts.push({ x, y, text: str, col: color, size, t: 0, life: 1.1 });
  }
  function hint(key, str, dur = 3.4) {
    if (seen[key]) return;
    seen[key] = true;
    hints.push({ text: str, t: 0, dur });
  }
  function slowmo(t) {
    slowT = Math.max(slowT, t);
  }

  const P_REACH = 132;
  const PARRY_WINDOW = 0.22;
  const LINE_Y = { high: 150, low: 70 };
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

  function damage(foe, n, x, y) {
    foe.hp = Math.max(0, foe.hp - Math.round(n));
    foe.flash = 0.15;
    shake = Math.max(shake, 7);
    sfx(foe.look.wood ? 'wood' : 'hit');
    sparks(x, y, 8, '#fff1d6', 260);
    slash(x, y, -0.6 + Math.random() * 1.2);
    if (foe.hp <= 0) {
      setState(foe, 'kneel');
      foe.vx = 0;
      slowmo(0.6);
      sfx('win');
      floatText(foe.x, GROUND - 230, curFight.spar ? 'He yields' : 'Defeated', '#f6e2b0', 38);
    }
  }
  function breakGuard(foe) {
    setState(foe, 'broken');
    foe.combo = 0;
    foe.comp = 0;
    sfx('break');
    slowmo(0.15);
    floatText(foe.x, GROUND - 230, 'Guard broken', '#ffd76a', 34);
    hint('broken', 'His guard is broken. Strike now, while he recovers!');
  }
  function resolvePlayerHit(player, foe) {
    stats.cuts++;
    const gap = Math.abs(foe.x - player.x);
    if (
      gap > P_REACH * (foe.scale > 1 ? 1.05 : 1) ||
      foe.state === 'kneel' ||
      Math.sign(foe.x - player.x) !== player.facing
    ) {
      return;
    }
    const x = (player.x + foe.x) / 2 + 10;
    const y = GROUND - LINE_Y[player.line];
    if (foe.state === 'broken') {
      damage(foe, 24 * gear.dmg, x, y);
      return;
    }
    if (foe.state === 'parried' || foe.state === 'overextended') {
      damage(foe, 18 * gear.dmg, x, y);
      foe.comp -= 8 * gear.brk;
      if (foe.hp > 0 && foe.state === 'overextended') setState(foe, 'hurt');
      return;
    }
    // a wary foe (ai.read) sometimes sees a cut coming and turns it aside; the more composed he is, the likelier
    if (
      foe.ai.read &&
      (foe.state === 'idle' || foe.state === 'switch') &&
      Math.random() < foe.ai.read * clamp(foe.comp / foe.maxComp, 0, 1)
    ) {
      sfx('parry');
      sparks(x, y, 18, '#ffe7a0', 420);
      shake = Math.max(shake, 8);
      setState(player, 'hurt');
      player.vx = -player.facing * 220;
      player.buffer = null;
      foe.guard = player.line;
      foe.chain = 0;
      floatText(x, y - 50, 'Countered!', '#ff9a6a', 32);
      hint(
        'read',
        'He read that cut. Strike when he is open: after a parry, a dodge, or his own swing.',
      );
      startAttack(foe, 0, 0.8);
      return;
    }
    const committed = foe.state === 'windup' || foe.state === 'strike' || foe.state === 'recover';
    if (foe.chain >= 2 && !(foe.state === 'windup' && foe.atk && foe.atk.heavy)) {
      foe.chain = 0;
      sfx(foe.look.wood ? 'wood' : 'clang');
      sparks(x, y, 12, '#ffd76a');
      foe.comp -= 4 * gear.brk;
      foe.compDelay = 2.2;
      foe.guard = player.line;
      floatText(x, y - 40, 'Deflected', '#e9d9b8', 22);
      hint('deflect', 'He deflects a third cut in a row. Mix in parries and dodges.');
      startAttack(foe, 0, 0.7);
      return;
    }
    if (!committed && foe.state !== 'hurt' && foe.guard === player.line) {
      sfx(foe.look.wood ? 'wood' : 'block');
      sparks(x, y, 10, '#ffd76a');
      setState(foe, 'guardHit');
      foe.comp -= 12 * gear.brk;
      foe.compDelay = 2.2;
      floatText(x, y - 40, 'Blocked', '#e9d9b8', 22);
      const other = player.line === 'high' ? 'low' : 'high';
      const key = player.line === 'high' ? 'K' : 'J';
      hint(
        'blocked',
        `Blocked. His guard is ${player.line.toUpperCase()}. Cut ${other} instead: {${key}}.`,
      );
      if (Math.random() < foe.ai.aggro * 0.5) foe.counter = true;
      if (foe.comp <= 0) breakGuard(foe);
      return;
    }
    // heavy blows never flinch; with ai.trade, neither does a light blow once it has glinted
    const armored =
      foe.state === 'windup' && foe.atk && (foe.atk.heavy || (foe.ai.trade && foe.glinted));
    damage(foe, 11 * gear.dmg, x, y);
    foe.comp -= 5 * gear.brk;
    foe.compDelay = 2.2;
    foe.chain++;
    foe.chainT = 1.4;
    if (foe.hp <= 0) return;
    if (!armored) {
      setState(foe, 'hurt');
      foe.combo = 0;
    } else {
      floatText(foe.x, GROUND - 230, 'He does not flinch!', '#ff8a6a', 24);
    }
    // after a hit he changes line half the time, and a quarter of the time guards the line you just cut
    const roll = Math.random();
    if (roll < 0.5) foe.wantSwitch = true;
    else if (roll < 0.75) foe.guard = player.line;
    if (foe.comp <= 0) breakGuard(foe);
  }
  function resolveFoeHit(foe, player) {
    const ai = foe.ai;
    const heavy = foe.atk.heavy;
    const gap = Math.abs(player.x - foe.x);
    const x = (player.x + foe.x) / 2 - 10;
    const y = GROUND - LINE_Y[foe.atk.line];
    if (player.state === 'down') return;
    if (gap > ai.reach + 12) {
      if (heavy) foe.dodged = true;
      return;
    }
    if (Math.sign(player.x - foe.x) !== foe.facing) {
      foe.dodged = true;
      if (heavy) floatText(player.x, GROUND - 220, 'Slipped past', '#e9d9b8', 24);
      return;
    }
    if (player.invuln > 0) {
      foe.dodged = true;
      if (heavy) floatText(player.x, GROUND - 220, 'Dodged', '#e9d9b8', 24);
      return;
    }
    const canGuard = player.state === 'idle' || player.state === 'block';
    if (!heavy && canGuard && parryTimed(player, foe)) {
      sfx('parry');
      sparks(x, y, 26, '#ffe7a0', 520);
      slowmo(0.3);
      shake = Math.max(shake, 10);
      setState(player, 'block');
      stats.parries++;
      setState(foe, 'parried');
      foe.combo = 0;
      foe.comp -= 30 * gear.brk;
      foe.compDelay = 2.6;
      floatText(x, y - 50, 'Parry!', '#ffd76a', 40);
      if (gear.mend && player.hp < player.maxHp) {
        player.hp = Math.min(player.maxHp, player.hp + gear.mend);
        floatText(player.x, GROUND - 240, `+${gear.mend}`, '#9ad07a', 26);
      }
      hint('parried', 'Perfect parry! He is off balance. Strike back now.');
      if (foe.comp <= 0) breakGuard(foe);
      return;
    }
    if (!heavy && player.state === 'block') {
      sfx(foe.look.wood ? 'wood' : 'block');
      sparks(x, y, 8, '#ffd76a', 260);
      player.hp = Math.max(0, player.hp - Math.ceil(ai.dmg * 0.15 * (1 - gear.guard)));
      player.vx = -player.facing * 160;
      if (!curFight.spar) {
        hint(
          'blockonly',
          'Blocking holds him off. A well-timed tap of {L} parries and opens him up.',
        );
      }
      if (player.hp <= 0) playerDown(player);
      return;
    }
    if (heavy && (player.state === 'block' || (canGuard && parryTimed(player, foe)))) {
      floatText(player.x, GROUND - 220, 'Unblockable!', '#ff6a4a', 28);
    }
    hurtPlayer(player, heavy ? ai.heavyDmg : ai.dmg, heavy, x, y);
  }
  function hurtPlayer(player, n, heavy, x, y) {
    player.hp = Math.max(0, player.hp - Math.round(n * (1 - gear.guard)));
    stats.hitsTaken++;
    redFlash = 0.35;
    shake = Math.max(shake, heavy ? 14 : 8);
    sfx('hit');
    sparks(x, y, 10, '#ffb0a0', 280);
    slash(x, y, 0.4);
    player.buffer = null;
    if (player.hp <= 0) {
      playerDown(player);
      return;
    }
    setState(player, heavy ? 'stagger' : 'hurt');
    player.vx = -player.facing * (heavy ? 320 : 140);
  }
  function playerDown(player) {
    setState(player, 'down');
    player.vx = 0;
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
      wind: (heavy ? rand(ai.heavyWind) : rand(ai.wind)) * windMul,
    };
    foe.combo = combo;
    foe.resolved = false;
    foe.dodged = false;
    foe.glint = null;
    foe.glinted = false;
    foe.glintAt = null;
    setState(foe, 'windup');
  }

  function updatePlayer(player, foe, dt) {
    player.t += dt;
    player.invuln = Math.max(0, player.invuln - dt);
    player.dodgeCd = Math.max(0, player.dodgeCd - dt);
    const left = down['a'] || down['arrowleft'];
    const right = down['d'] || down['arrowright'];
    if (player.state === 'down') {
      player.vx = 0;
      player.walking = false;
      return;
    }
    if (hit['l']) {
      player.presses = (player.presses || []).filter(t => now - t < 1.2);
      player.presses.push(now);
      player.parryAt = now;
    }
    if (hit['j']) player.buffer = { line: 'high', at: now };
    if (hit['k']) player.buffer = { line: 'low', at: now };
    if (hit[' ']) player.buffer = { dodge: true, at: now };
    if (player.buffer && now - player.buffer.at > 0.25) player.buffer = null;
    const free = player.state === 'idle' || player.state === 'block';
    if (free && player.buffer) {
      const buffered = player.buffer;
      player.buffer = null;
      if (buffered.dodge) {
        if (player.dodgeCd <= 0) {
          const dir =
            (down['d'] || down['arrowright'] ? 1 : 0) - (down['a'] || down['arrowleft'] ? 1 : 0) ||
            -player.facing;
          setState(player, 'dodge');
          player.invuln = 0.24 + gear.dodge;
          player.dodgeCd = 0.55 / gear.speed;
          // a roll toward him carries you past him
          player.vx = dir * (dir === player.facing ? 980 : 620);
          sfx('dodge');
          dust(player.x, 5);
        }
      } else {
        player.line = buffered.line;
        setState(player, 'windup');
      }
    }
    player.walking = false;
    switch (player.state) {
      case 'idle':
      case 'block':
        if (down['l']) {
          if (player.state !== 'block') setState(player, 'block');
          player.vx = 0;
        } else {
          if (player.state === 'block') setState(player, 'idle');
          const dir = (right ? 1 : 0) - (left ? 1 : 0);
          player.vx = dir * 230 * gear.speed;
          player.walking = dir !== 0;
        }
        break;
      case 'windup':
        player.vx = 0;
        if (player.t >= 0.11 / gear.speed) {
          setState(player, 'strike');
          player.vx = player.facing * 280;
          sfx('swish');
          resolvePlayerHit(player, foe);
        }
        break;
      case 'strike':
        player.vx *= Math.pow(0.001, dt);
        if (player.t >= 0.12 / gear.speed) setState(player, 'recover');
        break;
      case 'recover':
        player.vx = 0;
        if (player.t >= 0.2 / gear.speed) setState(player, 'idle');
        break;
      case 'dodge':
        player.vx *= Math.pow(0.02, dt);
        if (player.t >= 0.3) setState(player, 'idle');
        break;
      case 'hurt':
        player.vx *= Math.pow(0.01, dt);
        if (player.t >= 0.32) setState(player, 'idle');
        break;
      case 'stagger':
        player.vx *= Math.pow(0.01, dt);
        if (player.t >= 0.7) setState(player, 'idle');
        break;
    }
    player.x += player.vx * dt;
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
      foe.comp = Math.min(foe.maxComp, foe.comp + ai.compRegen * dt);
    }
    const gap = Math.abs(player.x - foe.x);
    foe.walking = false;
    if (player.state === 'down' && foe.state !== 'kneel') {
      if (foe.state !== 'idle') setState(foe, 'idle');
      foe.vx = 0;
      return;
    }
    switch (foe.state) {
      case 'idle': {
        const want = ai.reach - 18;
        let dir = 0;
        if (gap > want + 25) dir = 1;
        else if (gap < want - 40) dir = -1;
        foe.vx = dir * foe.facing * ai.speed;
        foe.walking = dir !== 0;
        foe.think -= dt;
        if (foe.counter) {
          foe.counter = false;
          if (gap < ai.reach + 20) {
            startAttack(foe, 0, 0.75);
            break;
          }
        }
        if (foe.think <= 0) {
          foe.think = rand(ai.think);
          if (foe.wantSwitch || Math.random() < ai.switch) {
            foe.wantSwitch = false;
            setState(foe, 'switch');
          } else if (gap < ai.reach + 50 && Math.random() < ai.aggro) {
            startAttack(foe, ai.combo > 0 && Math.random() < ai.comboChance ? ai.combo : 0);
          }
        }
        break;
      }
      case 'switch':
        foe.vx = 0;
        if (foe.t >= 0.3) {
          foe.guard = foe.guard === 'high' ? 'low' : 'high';
          setState(foe, 'idle');
        }
        break;
      case 'guardHit':
        foe.vx = -foe.facing * 40;
        if (foe.t >= 0.2) setState(foe, 'idle');
        break;
      case 'windup': {
        foe.vx = foe.atk.heavy ? foe.facing * 25 : 0;
        const lead = Math.min(0.26, foe.atk.wind * 0.5);
        if (!foe.glinted && foe.t >= foe.atk.wind - lead) {
          foe.glinted = true;
          foe.glintAt = now;
          foe.glint = { t: 0, heavy: foe.atk.heavy };
          if (foe.atk.heavy) {
            sfx('warn');
            hint('red', 'Red glint: this blow cannot be blocked. Dodge back with {Space}!');
          } else {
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
        }
        if (foe.t >= foe.atk.wind) {
          setState(foe, 'strike');
          foe.vx = foe.facing * 320;
          sfx('swish');
        }
        break;
      }
      case 'strike':
        foe.vx *= Math.pow(0.001, dt);
        if (!foe.resolved && foe.t >= 0.05) {
          foe.resolved = true;
          resolveFoeHit(foe, player);
        }
        if (foe.state === 'strike' && foe.t >= 0.15) {
          if (foe.dodged && foe.atk.heavy) {
            setState(foe, 'overextended');
            floatText(foe.x, GROUND - 230, 'Opening!', '#ffd76a', 30);
            hint('opening', 'He overreached. Punish him while he recovers!');
          } else if (foe.combo > 0) {
            startAttack(foe, foe.combo - 1, ai.comboMul || 0.7);
          } else {
            foe.recoverT = foe.atk.heavy ? 0.55 : 0.38;
            setState(foe, 'recover');
          }
        }
        break;
      case 'recover':
        foe.vx = 0;
        if (foe.t >= foe.recoverT) setState(foe, 'idle');
        break;
      case 'overextended':
        foe.vx = 0;
        if (foe.t >= 0.95) setState(foe, 'idle');
        break;
      case 'hurt':
        foe.vx = -foe.facing * 70;
        if (foe.t >= 0.3) setState(foe, 'idle');
        break;
      case 'parried':
        foe.vx = -foe.facing * 40 * Math.max(0, 1 - foe.t * 3);
        if (foe.t >= (ai.parriedT || 1.0)) setState(foe, 'idle');
        break;
      case 'broken':
        foe.vx = 0;
        if (foe.t >= (ai.brokenT || 1.8)) {
          foe.comp = foe.maxComp * 0.6;
          setState(foe, 'idle');
        }
        break;
      case 'kneel':
        foe.vx = 0;
        break;
    }
    foe.x += foe.vx * dt;
    if (foe.glint) {
      foe.glint.t += dt;
      if (foe.glint.t > 0.4) foe.glint = null;
    }
  }
  function updateFight(dt) {
    const p = player;
    const e = foe;
    now += dt;
    stats.time += dt;
    updatePlayer(p, e, dt);
    updateFoe(e, p, dt);
    // fighters can walk (or roll) through each other, and each turns to face the other when free to
    p.x = clamp(p.x, 70, W - 70);
    e.x = clamp(e.x, 70, W - 70);
    const side = Math.sign(e.x - p.x) || p.facing;
    if (p.state === 'idle' || p.state === 'block') p.facing = side;
    if (['idle', 'switch', 'guardHit', 'recover'].includes(e.state)) e.facing = -side;
    // left standing inside each other, they ease apart to the sides they are on
    const ov = Math.abs(e.x - p.x);
    const room = 80 * Math.max(1, e.scale);
    if (ov < room && !p.walking && p.state !== 'dodge' && e.state !== 'strike') {
      const push = Math.min(room - ov, 260 * dt);
      p.x -= (side * push) / 2;
      e.x += (side * push) / 2;
    }
    animate(p, dt);
    animate(e, dt);
    if (e.state === 'kneel' && e.t > 1.4 && !endInfo) {
      endInfo = { result: 'win', choice: null, line: '' };
      scene = 'end';
      sceneT = 0;
    }
    if (p.state === 'down' && p.t > 1.6 && !endInfo) {
      endInfo = { result: 'lose' };
      scene = 'end';
      sceneT = 0;
    }
    if (sceneT > 0.6 && curFight.lesson) {
      hint('lesson' + (curFight.key || duelIdx), curFight.lesson, 5);
    }
    if (curFight.spar && sceneT > 9) {
      hint('blockhelp', 'Hold {L} to block his cuts. Watch his sword to see which line he guards.');
    }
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
        if (hit['s'] || inBox(click, MERCY.x, MERCY.y, MERCY.w, MERCY.h)) ch = 'spare';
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
      if (endInfo && endInfo.choice === 'spare') {
        foe.walking = true;
        foe.facing = 1;
        foe.x += 90 * realDt;
      }
    }
    updateAmbient(scene === 'fight' ? dt : realDt);
    if (view) {
      const shown = { player, foe, scene, sceneT, slowT, shake, endInfo, particles };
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
    ctx.fillStyle = 'rgba(18,10,6,0.45)';
    ctx.beginPath();
    ctx.roundRect(40, H - 54, 820, 34, 10);
    ctx.fill();
    text(
      'A / D  move     J  high cut     K  low cut     L  parry (tap) / block (hold)     Space  dodge (+ A / D: roll that way)',
      450,
      H - 37,
      15,
      '#efe2c8',
    );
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
      const place = view ? view.toScreen(t.x, t.y) : t;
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
      text('Enter: try again', W / 2, view ? 620 : 560, 22, '#d9a441', 'center', true);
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
      text('Enter: continue', W / 2, rows.next, 22, '#d9a441', 'center', true);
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
      text('S: Spare him', MERCY.x + MERCY.w / 2, MERCY.y + 29, 24, '#f6e8cc', 'center', true);
      panel(FINISH.x, FINISH.y, FINISH.w, FINISH.h, 0.7);
      text('F: Finish it', FINISH.x + FINISH.w / 2, FINISH.y + 29, 24, '#f6e8cc', 'center', true);
    } else {
      text(endInfo.line, W / 2, rows.chosen, 22, '#ecd9b6', 'center', true);
      text('Enter: continue', W / 2, rows.next, 22, '#d9a441', 'center', true);
    }
  }
  // the painted fight, for a browser without 3D; in 3D the DuelView shows all of this in its scene
  function paintFight() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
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
    get debug() {
      return { scene, player, foe, stats };
    },
  };
})();
