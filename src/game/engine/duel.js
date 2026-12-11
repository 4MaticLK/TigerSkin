import { GROUND, H, INK, Music, TAU, W, brushBar, clamp, click, ctx, down, ell, hit, inBox, keyText, lerp, panel, rand, sfx, text } from './core.js';
import { animate, drawFighter, makeFighter, setState } from './fighter.js';
import { THEMES, drawLeaves, drawSideGrass, finishFrame, makeBackdrop, makeGrass, makeLeaves, updateLeaves } from './paint.js';
import { CHAPTER, DUELS } from './script.js';
import { bg } from './ui.js';
import { BASE, Kit } from './kit.js';
/* The duel engine (from the duel prototype). Duel.start(index, {maxHp, onEnd}) runs one side-view duel
   from the chapter's DUELS list, with the chapter's hero (CHAPTER.hero, or a duel's own `hero`).
   onEnd({result: 'win', mercy: 'spare' | 'finish' | null, hp}) fires when the player continues after winning; hp is the
   share of health the hero has left, so a chain of fights can carry it on (duel(i, {hpFrac})).
   A duel with deck: true is fought on planks (no grass).
   Losing offers a retry. */

export const Duel = (() => {
  let active = false, opts = null, duelIdx = 0, curD = null, hero = null, theme = null, backdrop = null, grass = null, leaves = [];
  let player = null, foe = null, particles = [], texts = [], hints = [], stats = null;
  let st = BASE;   // what the hero's gear does for him in this fight (kit.js)
  let scene = 'intro', sceneT = 0, now = 0, slowT = 0, shake = 0, endInfo = null, redFlash = 0;
  const seen = {};
  const backdrops = {};

  // a duel is an index into the chapter's DUELS, or a duel's own description (the fights in the field are made up as they happen)
  const bkey = (i, D) => typeof i === 'object' ? 'theme:' + D.theme : i;
  function start(i, o) {
    opts = o || {}; duelIdx = i; const D = curD = typeof i === 'object' ? i : DUELS[i];
    theme = THEMES[D.theme];
    backdrop = D.bg ? bg(D.bg) : backdrops[bkey(i, D)] || (backdrops[bkey(i, D)] = makeBackdrop(theme, typeof i === 'object' ? 41 : 11 + i * 7));
    grass = D.deck ? { back: [], front: [] } : makeGrass(theme); leaves = makeLeaves(theme.leafN);
    hero = D.hero || CHAPTER.hero;
    st = opts.stats || Kit.stats(hero.name);
    const maxHp = (opts.maxHp || 100) + (st.hp || 0);
    player = makeFighter({ name: hero.name, look: Kit.look(hero.name, hero.look), x: 440, facing: 1, hp: maxHp });
    player.hp = Math.max(1, Math.round(maxHp * (opts.hpFrac || 1)));
    foe = makeFighter({ name: D.foe.name, look: D.foe.look, x: 840, facing: -1, hp: D.foe.hp, comp: D.foe.comp, scale: D.foe.scale, ai: { ...D.foe.ai } });
    particles = []; texts = []; hints = []; stats = { parries: 0, hitsTaken: 0, cuts: 0, time: 0 };
    now = 0; slowT = 0; shake = 0; endInfo = null; redFlash = 0;
    scene = 'intro'; sceneT = 0; active = true;
    Music.set('tense');
  }

  function sparks(x, y, n, col, speed = 380) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = speed * (0.3 + Math.random());
      particles.push({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.25 + Math.random() * 0.3, t: 0, col });
    }
  }
  function dust(x, n) {
    for (let i = 0; i < n; i++) particles.push({ k: 'dust', x: x + (Math.random() - 0.5) * 40, y: GROUND - 4, vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 40, life: 0.6 + Math.random() * 0.5, t: 0, r: 8 + Math.random() * 12 });
  }
  function slash(x, y, a) { particles.push({ k: 'slash', x, y, a, life: 0.22, t: 0 }); }
  function floatText(x, y, str, col, size = 30) { texts.push({ x, y, text: str, col, size, t: 0, life: 1.1 }); }
  function hint(key, str, dur = 3.4) { if (seen[key]) return; seen[key] = true; hints.push({ text: str, t: 0, dur }); }
  function slowmo(t) { slowT = Math.max(slowT, t); }

  const P_REACH = 132, PARRY_WINDOW = 0.22, LINE_Y = { high: 150, low: 70 };
  // A parry counts if L was tapped any time from just before the glint until the blow lands (the glint is the
  // cue, so tapping the moment you see it must work). Three or more taps in a burst is mashing, and never parries.
  function parryTimed(p, e) {
    const from = e.glintAt != null ? e.glintAt - 0.08 * (1 + st.focus) : now - PARRY_WINDOW * (1 + st.focus);
    if (p.parryAt < from) return false;
    if ((p.presses || []).filter(t => t > from - 0.5).length >= 3) { hint('mash', 'Don\'t mash L. One tap, when you see the glint.'); return false; }
    return true;
  }

  function damage(e, n, x, y) {
    e.hp = Math.max(0, e.hp - Math.round(n)); e.flash = 0.15; shake = Math.max(shake, 7);
    sfx(e.look.wood ? 'wood' : 'hit'); sparks(x, y, 8, '#fff1d6', 260); slash(x, y, -0.6 + Math.random() * 1.2);
    if (e.hp <= 0) {
      setState(e, 'kneel'); e.vx = 0; slowmo(0.6); sfx('win');
      floatText(e.x, GROUND - 230, curD.spar ? 'He yields' : 'Defeated', '#f6e2b0', 38);
    }
  }
  function breakGuard(e) {
    setState(e, 'broken'); e.combo = 0; e.comp = 0; sfx('break'); slowmo(0.15);
    floatText(e.x, GROUND - 230, 'Guard broken', '#ffd76a', 34);
    hint('broken', 'His guard is broken. Strike now, while he recovers!');
  }
  function resolvePlayerHit(p, e) {
    stats.cuts++;
    const d = Math.abs(e.x - p.x);
    if (d > P_REACH * (e.scale > 1 ? 1.05 : 1) || e.state === 'kneel' || Math.sign(e.x - p.x) !== p.facing) return;
    const x = (p.x + e.x) / 2 + 10, y = GROUND - LINE_Y[p.line];
    if (e.state === 'broken') { damage(e, 24 * st.dmg, x, y); return; }
    if (e.state === 'parried' || e.state === 'overextended') { damage(e, 18 * st.dmg, x, y); e.comp -= 8 * st.brk; if (e.hp > 0 && e.state === 'overextended') setState(e, 'hurt'); return; }
    // a wary foe (ai.read) sometimes sees a cut coming and turns it aside; the more composed he is, the likelier
    if (e.ai.read && (e.state === 'idle' || e.state === 'switch') && Math.random() < e.ai.read * clamp(e.comp / e.maxComp, 0, 1)) {
      sfx('parry'); sparks(x, y, 18, '#ffe7a0', 420); shake = Math.max(shake, 8);
      setState(p, 'hurt'); p.vx = -p.facing * 220; p.buffer = null; e.guard = p.line; e.chain = 0;
      floatText(x, y - 50, 'Countered!', '#ff9a6a', 32);
      hint('read', 'He read that cut. Strike when he is open: after a parry, a dodge, or his own swing.');
      startAttack(e, 0, 0.8);
      return;
    }
    const committed = e.state === 'windup' || e.state === 'strike' || e.state === 'recover';
    if (e.chain >= 2 && !(e.state === 'windup' && e.atk && e.atk.heavy)) {
      e.chain = 0; sfx(e.look.wood ? 'wood' : 'clang'); sparks(x, y, 12, '#ffd76a');
      e.comp -= 4 * st.brk; e.compDelay = 2.2; e.guard = p.line;
      floatText(x, y - 40, 'Deflected', '#e9d9b8', 22);
      hint('deflect', 'He deflects a third cut in a row. Mix in parries and dodges.');
      startAttack(e, 0, 0.7);
      return;
    }
    if (!committed && e.state !== 'hurt' && e.guard === p.line) {
      sfx(e.look.wood ? 'wood' : 'block'); sparks(x, y, 10, '#ffd76a'); setState(e, 'guardHit');
      e.comp -= 12 * st.brk; e.compDelay = 2.2;
      floatText(x, y - 40, 'Blocked', '#e9d9b8', 22);
      const other = p.line === 'high' ? 'low' : 'high', key = p.line === 'high' ? 'K' : 'J';
      hint('blocked', `Blocked. His guard is ${p.line.toUpperCase()}. Cut ${other} instead: {${key}}.`);
      if (Math.random() < e.ai.aggro * 0.5) e.counter = true;
      if (e.comp <= 0) breakGuard(e);
      return;
    }
    // heavy blows never flinch; with ai.trade, neither does a light blow once it has glinted
    const armored = e.state === 'windup' && e.atk && (e.atk.heavy || (e.ai.trade && e.glinted));
    damage(e, 11 * st.dmg, x, y); e.comp -= 5 * st.brk; e.compDelay = 2.2; e.chain++; e.chainT = 1.4;
    if (e.hp <= 0) return;
    if (!armored) { setState(e, 'hurt'); e.combo = 0; }
    else floatText(e.x, GROUND - 230, 'He does not flinch!', '#ff8a6a', 24);
    if (Math.random() < 0.5) e.wantSwitch = true;
    else if (Math.random() < 0.5) e.guard = p.line;
    if (e.comp <= 0) breakGuard(e);
  }
  function resolveFoeHit(e, p) {
    const ai = e.ai, heavy = e.atk.heavy, d = Math.abs(p.x - e.x);
    const x = (p.x + e.x) / 2 - 10, y = GROUND - LINE_Y[e.atk.line];
    if (p.state === 'down') return;
    if (d > ai.reach + 12) { if (heavy) e.dodged = true; return; }
    if (Math.sign(p.x - e.x) !== e.facing) { e.dodged = true; if (heavy) floatText(p.x, GROUND - 220, 'Slipped past', '#e9d9b8', 24); return; }
    if (p.invuln > 0) { e.dodged = true; if (heavy) floatText(p.x, GROUND - 220, 'Dodged', '#e9d9b8', 24); return; }
    const canGuard = p.state === 'idle' || p.state === 'block';
    if (!heavy && canGuard && parryTimed(p, e)) {
      sfx('parry'); sparks(x, y, 26, '#ffe7a0', 520); slowmo(0.3); shake = Math.max(shake, 10);
      setState(p, 'block'); stats.parries++;
      setState(e, 'parried'); e.combo = 0; e.comp -= 30 * st.brk; e.compDelay = 2.6;
      floatText(x, y - 50, 'Parry!', '#ffd76a', 40);
      if (st.mend && p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + st.mend); floatText(p.x, GROUND - 240, `+${st.mend}`, '#9ad07a', 26); }
      hint('parried', 'Perfect parry! He is off balance. Strike back now.');
      if (e.comp <= 0) breakGuard(e);
      return;
    }
    if (!heavy && p.state === 'block') {
      sfx(e.look.wood ? 'wood' : 'block'); sparks(x, y, 8, '#ffd76a', 260);
      p.hp = Math.max(0, p.hp - Math.ceil(ai.dmg * 0.15 * (1 - st.guard))); p.vx = -p.facing * 160;
      if (!curD.spar) hint('blockonly', 'Blocking holds him off. A well-timed tap of {L} parries and opens him up.');
      if (p.hp <= 0) playerDown(p);
      return;
    }
    if (heavy && (p.state === 'block' || canGuard && parryTimed(p, e))) floatText(p.x, GROUND - 220, 'Unblockable!', '#ff6a4a', 28);
    hurtPlayer(p, heavy ? ai.heavyDmg : ai.dmg, heavy, x, y);
  }
  function hurtPlayer(p, n, heavy, x, y) {
    p.hp = Math.max(0, p.hp - Math.round(n * (1 - st.guard))); stats.hitsTaken++; redFlash = 0.35; shake = Math.max(shake, heavy ? 14 : 8);
    sfx('hit'); sparks(x, y, 10, '#ffb0a0', 280); slash(x, y, 0.4);
    p.buffer = null;
    if (p.hp <= 0) { playerDown(p); return; }
    setState(p, heavy ? 'stagger' : 'hurt'); p.vx = -p.facing * (heavy ? 320 : 140);
  }
  function playerDown(p) { setState(p, 'down'); p.vx = 0; sfx('lose'); slowmo(0.5); }
  function startAttack(e, combo, mul = 1) {
    const ai = e.ai, heavy = mul === 1 && Math.random() < ai.heavyChance;
    e.atk = { heavy, line: Math.random() < 0.5 ? 'high' : 'low', wind: (heavy ? rand(ai.heavyWind) : rand(ai.wind)) * mul };
    e.combo = combo; e.resolved = false; e.dodged = false; e.glint = null; e.glinted = false; e.glintAt = null;
    setState(e, 'windup');
  }

  function updatePlayer(p, e, dt) {
    p.t += dt; p.invuln = Math.max(0, p.invuln - dt); p.dodgeCd = Math.max(0, p.dodgeCd - dt);
    const left = down['a'] || down['arrowleft'], right = down['d'] || down['arrowright'];
    if (p.state === 'down') { p.vx = 0; p.walking = false; return; }
    if (hit['l']) {
      p.presses = (p.presses || []).filter(t => now - t < 1.2); p.presses.push(now);
      p.parryAt = now;
    }
    if (hit['j']) p.buffer = { line: 'high', at: now };
    if (hit['k']) p.buffer = { line: 'low', at: now };
    if (hit[' ']) p.buffer = { dodge: true, at: now };
    if (p.buffer && now - p.buffer.at > 0.25) p.buffer = null;
    const free = p.state === 'idle' || p.state === 'block';
    if (free && p.buffer) {
      const b = p.buffer; p.buffer = null;
      if (b.dodge) {
        if (p.dodgeCd <= 0) { const dir = ((down['d'] || down['arrowright']) ? 1 : 0) - ((down['a'] || down['arrowleft']) ? 1 : 0) || -p.facing; setState(p, 'dodge'); p.invuln = 0.24 + st.dodge; p.dodgeCd = 0.55 / st.speed; p.vx = dir * (dir === p.facing ? 980 : 620); /* a roll toward him carries you past */ sfx('dodge'); dust(p.x, 5); }
      } else { p.line = b.line; setState(p, 'windup'); }
    }
    p.walking = false;
    switch (p.state) {
      case 'idle': case 'block':
        if (down['l']) { if (p.state !== 'block') setState(p, 'block'); p.vx = 0; }
        else {
          if (p.state === 'block') setState(p, 'idle');
          const dir = (right ? 1 : 0) - (left ? 1 : 0);
          p.vx = dir * 230 * st.speed; p.walking = dir !== 0;
        }
        break;
      case 'windup': p.vx = 0; if (p.t >= 0.11 / st.speed) { setState(p, 'strike'); p.vx = p.facing * 280; sfx('swish'); resolvePlayerHit(p, e); } break;
      case 'strike': p.vx *= Math.pow(0.001, dt); if (p.t >= 0.12 / st.speed) setState(p, 'recover'); break;
      case 'recover': p.vx = 0; if (p.t >= 0.2 / st.speed) setState(p, 'idle'); break;
      case 'dodge': p.vx *= Math.pow(0.02, dt); if (p.t >= 0.3) setState(p, 'idle'); break;
      case 'hurt': p.vx *= Math.pow(0.01, dt); if (p.t >= 0.32) setState(p, 'idle'); break;
      case 'stagger': p.vx *= Math.pow(0.01, dt); if (p.t >= 0.7) setState(p, 'idle'); break;
    }
    p.x += p.vx * dt;
  }
  function updateFoe(e, p, dt) {
    const ai = e.ai; e.t += dt;
    if (e.chainT > 0) { e.chainT -= dt; if (e.chainT <= 0) e.chain = 0; }
    if (e.compDelay > 0) e.compDelay -= dt;
    else if (e.state !== 'broken' && e.state !== 'kneel') e.comp = Math.min(e.maxComp, e.comp + ai.compRegen * dt);
    const d = Math.abs(p.x - e.x);
    e.walking = false;
    if (p.state === 'down' && e.state !== 'kneel') { if (e.state !== 'idle') setState(e, 'idle'); e.vx = 0; return; }
    switch (e.state) {
      case 'idle': {
        const want = ai.reach - 18;
        let dir = 0; if (d > want + 25) dir = 1; else if (d < want - 40) dir = -1;
        e.vx = dir * e.facing * ai.speed; e.walking = dir !== 0;
        e.think -= dt;
        if (e.counter) { e.counter = false; if (d < ai.reach + 20) { startAttack(e, 0, 0.75); break; } }
        if (e.think <= 0) {
          e.think = rand(ai.think);
          if (e.wantSwitch || Math.random() < ai.switch) { e.wantSwitch = false; setState(e, 'switch'); }
          else if (d < ai.reach + 50 && Math.random() < ai.aggro) startAttack(e, ai.combo > 0 && Math.random() < ai.comboChance ? ai.combo : 0);
        }
        break;
      }
      case 'switch': e.vx = 0; if (e.t >= 0.3) { e.guard = e.guard === 'high' ? 'low' : 'high'; setState(e, 'idle'); } break;
      case 'guardHit': e.vx = -e.facing * 40; if (e.t >= 0.2) setState(e, 'idle'); break;
      case 'windup': {
        e.vx = e.atk.heavy ? e.facing * 25 : 0;
        const lead = Math.min(0.26, e.atk.wind * 0.5);
        if (!e.glinted && e.t >= e.atk.wind - lead) {
          e.glinted = true; e.glintAt = now; e.glint = { t: 0, heavy: e.atk.heavy };
          if (e.atk.heavy) { sfx('warn'); hint('red', 'Red glint: this blow cannot be blocked. Dodge back with {Space}!'); }
          else { sfx('glint'); if (!curD.spar) hint('gold', 'Gold glint: tap {L} just as the blow lands to parry.'); else hint('goldspar', 'He is about to strike. Hold {L} to block, or tap it on the gold glint to parry.'); }
        }
        if (e.t >= e.atk.wind) { setState(e, 'strike'); e.vx = e.facing * 320; sfx('swish'); }
        break;
      }
      case 'strike':
        e.vx *= Math.pow(0.001, dt);
        if (!e.resolved && e.t >= 0.05) { e.resolved = true; resolveFoeHit(e, p); }
        if (e.state === 'strike' && e.t >= 0.15) {
          if (e.dodged && e.atk.heavy) { setState(e, 'overextended'); floatText(e.x, GROUND - 230, 'Opening!', '#ffd76a', 30); hint('opening', 'He overreached. Punish him while he recovers!'); }
          else if (e.combo > 0) startAttack(e, e.combo - 1, ai.comboMul || 0.7);
          else { e.recoverT = e.atk.heavy ? 0.55 : 0.38; setState(e, 'recover'); }
        }
        break;
      case 'recover': e.vx = 0; if (e.t >= e.recoverT) setState(e, 'idle'); break;
      case 'overextended': e.vx = 0; if (e.t >= 0.95) setState(e, 'idle'); break;
      case 'hurt': e.vx = -e.facing * 70; if (e.t >= 0.3) setState(e, 'idle'); break;
      case 'parried': e.vx = -e.facing * 40 * Math.max(0, 1 - e.t * 3); if (e.t >= (ai.parriedT || 1.0)) setState(e, 'idle'); break;
      case 'broken': e.vx = 0; if (e.t >= (ai.brokenT || 1.8)) { e.comp = e.maxComp * 0.6; setState(e, 'idle'); } break;
      case 'kneel': e.vx = 0; break;
    }
    e.x += e.vx * dt;
    if (e.glint) { e.glint.t += dt; if (e.glint.t > 0.4) e.glint = null; }
  }
  function updateFight(dt) {
    const p = player, e = foe;
    now += dt; stats.time += dt;
    updatePlayer(p, e, dt);
    updateFoe(e, p, dt);
    // fighters can walk (or roll) through each other, and each turns to face the other when free to
    p.x = clamp(p.x, 70, W - 70); e.x = clamp(e.x, 70, W - 70);
    const side = Math.sign(e.x - p.x) || p.facing;
    if (p.state === 'idle' || p.state === 'block') p.facing = side;
    if (['idle', 'switch', 'guardHit', 'recover'].includes(e.state)) e.facing = -side;
    // left standing inside each other, they ease apart to the sides they are on
    const ov = Math.abs(e.x - p.x), room = 80 * Math.max(1, e.scale);
    if (ov < room && !p.walking && p.state !== 'dodge' && e.state !== 'strike') { const push = Math.min(room - ov, 260 * dt); p.x -= side * push / 2; e.x += side * push / 2; }
    animate(p, dt); animate(e, dt);
    if (e.state === 'kneel' && e.t > 1.4 && !endInfo) { endInfo = { result: 'win', choice: null, line: '' }; scene = 'end'; sceneT = 0; }
    if (p.state === 'down' && p.t > 1.6 && !endInfo) { endInfo = { result: 'lose' }; scene = 'end'; sceneT = 0; }
    if (sceneT > 0.6 && curD.lesson) hint('lesson' + (curD.key || duelIdx), curD.lesson, 5);
    if (curD.spar && sceneT > 9) hint('blockhelp', 'Hold {L} to block his cuts. Watch his sword to see which line he guards.');
  }
  function updateAmbient(dt) {
    updateLeaves(leaves, theme.wind, dt, sceneT);
    for (const pt of particles) {
      pt.t += dt;
      if (pt.k === 'spark') { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 900 * dt; pt.vx *= 0.96; }
      if (pt.k === 'dust') { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.r += 20 * dt; }
    }
    particles = particles.filter(p => p.t < p.life);
    for (const t of texts) { t.t += dt; t.y -= 30 * dt; }
    texts = texts.filter(t => t.t < t.life);
    if (hints.length) { hints[0].t += dt; if (hints[0].t > hints[0].dur) hints.shift(); }
  }

  const MERCY = { x: 330, y: 470, w: 280, h: 56 }, FINISH = { x: 670, y: 470, w: 280, h: 56 };
  function update(realDt) {
    if (!active) return;
    sceneT += realDt;
    if (slowT > 0) slowT -= realDt;
    const dt = realDt * (slowT > 0 ? 0.22 : 1);
    shake = Math.max(0, shake - realDt * 40); redFlash = Math.max(0, redFlash - realDt);
    const D = curD;
    if (scene === 'intro') {
      animate(player, realDt); animate(foe, realDt);
      if (sceneT > 2.4 || hit['enter']) { scene = 'fight'; sceneT = 0; }
    } else if (scene === 'fight') {
      updateFight(dt);
    } else if (scene === 'end') {
      animate(player, realDt); animate(foe, realDt);
      if (endInfo.result === 'lose') {
        if (hit['enter'] || click) start(duelIdx, { ...opts, hpFrac: 1 });
      } else if (!D.spar && !D.noMercy && !endInfo.choice) {
        let ch = null;
        if (hit['s'] || inBox(click, MERCY.x, MERCY.y, MERCY.w, MERCY.h)) ch = 'spare';
        if (hit['f'] || inBox(click, FINISH.x, FINISH.y, FINISH.w, FINISH.h)) ch = 'finish';
        if (ch) {
          sfx('ui'); endInfo.choice = ch;
          endInfo.line = ch === 'spare'
            ? (D.spareLine || 'He limps away. What you give away is yours.')
            : (D.finishLine || 'You end it. The road is quiet now, and a little colder.');
          if (ch === 'spare') setState(foe, 'idle');
        }
      } else if (hit['enter'] || (click && sceneT > 0.4)) {
        active = false;
        if (opts.onEnd) opts.onEnd({ result: 'win', mercy: endInfo.choice, hp: player.hp / player.maxHp });
        return;
      }
      if (endInfo.choice === 'spare') { foe.walking = true; foe.facing = 1; foe.x += 90 * realDt; }
    }
    updateAmbient(scene === 'fight' ? dt : realDt);
  }

  /* ---------- drawing ---------- */
  function drawGlint(f) {
    if (!f.glint) return;
    const g = f.glint, k = g.t / 0.4, x = f.tipW.x, y = f.tipW.y;
    const col = g.heavy ? '255,70,45' : '255,215,110';
    const R = (g.heavy ? 46 : 36) * (1 - k * 0.6);
    const rg = ctx.createRadialGradient(x, y, 0, x, y, R * 1.6);
    rg.addColorStop(0, `rgba(${col},${0.9 * (1 - k)})`); rg.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = rg; ctx.fillRect(x - R * 2, y - R * 2, R * 4, R * 4);
    ctx.strokeStyle = `rgba(255,255,240,${1 - k})`; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + k; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); }
    ctx.stroke();
  }
  function drawTrail(f, col) {
    const tr = f.trail; if (tr.length < 2) return;
    ctx.fillStyle = col;
    for (let i = 1; i < tr.length; i++) {
      ctx.globalAlpha = 0.12 + 0.35 * i / tr.length;
      ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y);
      ctx.lineTo(lerp(tr[i].hx, tr[i].x, 0.45), lerp(tr[i].hy, tr[i].y, 0.45)); ctx.lineTo(lerp(tr[i - 1].hx, tr[i - 1].x, 0.45), lerp(tr[i - 1].hy, tr[i - 1].y, 0.45));
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawParticles() {
    ctx.lineCap = 'round';
    for (const p of particles) {
      const k = p.t / p.life;
      if (p.k === 'spark') { ctx.strokeStyle = p.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025); ctx.stroke(); }
      else if (p.k === 'dust') { ctx.fillStyle = theme.gLight; ctx.globalAlpha = 0.35 * (1 - k); ell(ctx, p.x, p.y, p.r, p.r * 0.6); }
      else if (p.k === 'slash') {
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff8e8'; ctx.lineWidth = 5 * (1 - k) + 1;
        const L = 70 + 40 * k;
        ctx.beginPath(); ctx.moveTo(p.x - Math.cos(p.a) * L, p.y - Math.sin(p.a) * L); ctx.lineTo(p.x + Math.cos(p.a) * L, p.y + Math.sin(p.a) * L); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawGuardMark(e) {
    if (e.state === 'kneel') return;
    const x = e.x, y = (e.headY || GROUND - 190) - 52;
    const broken = e.state === 'broken';
    const seg = (yy, on) => {
      ctx.fillStyle = broken ? 'rgba(255,90,60,0.25)' : on ? 'rgba(246,226,176,0.95)' : 'rgba(30,20,14,0.45)';
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x - 8, yy, 16, 13, 4); ctx.fill(); ctx.stroke();
    };
    const switching = e.state === 'switch' && Math.floor(e.t * 16) % 2 === 0;
    seg(y, !switching && e.guard === 'high'); seg(y + 16, !switching && e.guard === 'low');
  }
  function drawHUD(full) {
    const p = player, e = foe;
    text(hero.name, 60, 44, 24, '#f6e8cc', 'left', true);
    brushBar(60, 76, 380, p.hp / p.maxHp, '#b8352a', 14);
    text(e.name, W - 60, 44, 24, '#f6e8cc', 'right', true);
    brushBar(W - 440, 76, 380, e.hp / e.maxHp, '#b8352a', 14, true);
    brushBar(W - 440, 100, 380, clamp(e.comp, 0, e.maxComp) / e.maxComp, e.state === 'broken' ? '#ff7a4a' : '#d9a441', 7, true);
    text('guard', W - 448, 100, 14, '#d8c7a6', 'right', true);
    drawGuardMark(e);
    if (!full) return;
    ctx.fillStyle = 'rgba(18,10,6,0.45)'; ctx.beginPath(); ctx.roundRect(40, H - 54, 820, 34, 10); ctx.fill();
    text('A / D  move     J  high cut     K  low cut     L  parry (tap) / block (hold)     Space  dodge (+ A / D: roll that way)', 450, H - 37, 15, '#efe2c8');
    if (hints.length) {
      const h = hints[0], a = Math.min(1, h.t * 4, (h.dur - h.t) * 3);
      ctx.globalAlpha = a;
      const w = keyText(h.text, W / 2, 153, 24, '#fbe9c2', false) + 60;
      ctx.fillStyle = 'rgba(18,10,6,0.62)'; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 128, w, 48, 14); ctx.fill();
      keyText(h.text, W / 2, 153, 24, '#fbe9c2');
      ctx.globalAlpha = 1;
    }
    for (const t of texts) { ctx.globalAlpha = 1 - Math.max(0, (t.t - 0.6) / 0.5); text(t.text, t.x, t.y, t.size, t.col, 'center', true, '600'); }
    ctx.globalAlpha = 1;
    if (redFlash > 0) { ctx.fillStyle = `rgba(160,20,10,${redFlash * 0.5})`; ctx.fillRect(0, 0, W, H); }
  }
  function drawIntro() {
    const D = curD, k = sceneT;
    const a = k < 0.3 ? k / 0.3 : k > 2.0 ? Math.max(0, 1 - (k - 2.0) / 0.4) : 1;
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(12,7,4,0.55)'; ctx.fillRect(0, 250, W, 200);
    text(D.num ? `Duel ${D.num}` : D.kicker || "", W / 2, 290, 26, '#d9a441', 'center', true);
    text(D.title, W / 2, 340, 52, '#f6e2b0', 'center', true, '600');
    text(`${D.where}  ·  ${hero.name} against ${D.foe.name}`, W / 2, 395, 21, '#ecd9b6', 'center', true);
    ctx.globalAlpha = 1;
  }
  function drawEnd() {
    ctx.fillStyle = `rgba(12,7,4,${Math.min(0.6, sceneT)})`; ctx.fillRect(0, 0, W, H);
    const D = curD;
    const statLine = y => text(`Perfect parries: ${stats.parries}     Hits taken: ${stats.hitsTaken}     Time: ${stats.time.toFixed(1)} s`, W / 2, y, 20, '#e8d8b8', 'center', true);
    if (endInfo.result === 'lose') {
      text(`${hero.name} falls to one knee`, W / 2, 250, 50, '#f6e2b0', 'center', true, '600');
      text('An oath unfinished is still an oath. Rise and try again.', W / 2, 310, 22, '#ecd9b6', 'center', true);
      statLine(360);
      text('Enter: try again', W / 2, 560, 22, '#d9a441', 'center', true);
      return;
    }
    text('Victory', W / 2, 200, 60, '#f6e2b0', 'center', true, '600');
    statLine(270);
    if (D.spar || D.noMercy) {
      text(D.spar ? D.sparLine : D.endLine || 'He lowers his blade. "Enough!"', W / 2, 400, 22, '#ecd9b6', 'center', true);
      text('Enter: continue', W / 2, 560, 22, '#d9a441', 'center', true);
      return;
    }
    if (!endInfo.choice) {
      text(D.kneelLine || `The ${D.foe.name.toLowerCase()} kneels in the dust, waiting.`, W / 2, 400, 24, '#ecd9b6', 'center', true);
      panel(MERCY.x, MERCY.y, MERCY.w, MERCY.h, 0.7); text('S: Spare him', MERCY.x + MERCY.w / 2, MERCY.y + 29, 24, '#f6e8cc', 'center', true);
      panel(FINISH.x, FINISH.y, FINISH.w, FINISH.h, 0.7); text('F: Finish it', FINISH.x + FINISH.w / 2, FINISH.y + 29, 24, '#f6e8cc', 'center', true);
    } else {
      text(endInfo.line, W / 2, 420, 22, '#ecd9b6', 'center', true);
      text('Enter: continue', W / 2, 560, 22, '#d9a441', 'center', true);
    }
  }
  function render() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    ctx.drawImage(backdrop, 0, 0);
    drawSideGrass(grass.back, sceneT, theme.wind);
    drawFighter(foe); drawFighter(player);
    drawTrail(player, 'rgba(255,244,214,1)'); drawTrail(foe, 'rgba(255,214,190,1)');
    drawGlint(foe); drawParticles();
    drawSideGrass(grass.front, sceneT, theme.wind);
    drawLeaves(leaves, theme.leaf);
    finishFrame();
    ctx.restore();
    if (scene === 'fight') drawHUD(true);
    if (scene === 'intro') drawIntro();
    if (scene === 'end') { drawHUD(false); drawEnd(); }
  }

  return {
    start, update, render,
    get active() { return active; },
    get debug() { return { scene, player, foe, stats }; },
  };
})();
