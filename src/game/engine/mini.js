import { H, INK, TAU, W, clamp, click, ctx, down, ell, hit, keyText, mouse, rand, sfx, text, wrap } from './core.js';
import { finishFrame } from './paint.js';
import { refade, unfade } from './script.js';
import { bg } from './ui.js';
/* Small set-piece games a scene runs with `yield mini(game)`, drawn and updated in place of the world or a duel.
   A game is an object with update(dt) and render(); it sets done (and result) when it is over.
   The archery of the hunt lives here; a chapter may define others (Chapter 4's ram on the pirate ship). */

export const Mini = {
  cur: null,
  start(g) { this.cur = g; if (g.init) g.init(); },
  update(dt) { if (this.cur && !this.cur.done) this.cur.update(dt); },
  render() { if (this.cur) this.cur.render(); },
};
export const mini = g => ({ start() { this.fadeWas = unfade(); Mini.start(g); }, update() { if (Mini.cur && Mini.cur.done) { this.result = Mini.cur.result; Mini.cur = null; refade(this.fadeWas); return true; } return false; } });

/* ---------- game for the bow ---------- */
export function drawDeerSide(x, y, s, dir, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s); ctx.rotate(o.rot || 0);
  ctx.lineCap = 'round'; ctx.strokeStyle = INK;
  const run = o.dead ? 0 : t * 14, kind = o.kind;
  const col = kind === 'goat' ? '#8a7a6a' : kind === 'hare' ? '#a88a60' : '#9a6a3a', dark = kind === 'goat' ? '#5e5248' : kind === 'hare' ? '#7a6040' : '#6a4424';
  if (kind === 'hare') {
    for (const ph of [0, 2]) { ctx.lineWidth = 3; ctx.strokeStyle = dark; ctx.beginPath(); ctx.moveTo(-6 + ph * 5, 2); ctx.lineTo(-10 + ph * 5 + Math.sin(run + ph) * 6, 10); ctx.stroke(); }
    ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 13, 8, -0.1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(12, -5, 6, 5, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(10, -14, 2.2, 8, -0.3, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4ecdc'; ell(ctx, -13, -2, 3.5, 3.5);
    ctx.restore(); return;
  }
  // legs
  ctx.lineWidth = 3.5; ctx.strokeStyle = dark;
  for (const [lx, ph] of [[-16, 0], [-12, Math.PI], [16, 0.6], [12, Math.PI + 0.6]]) {
    const a = o.dead ? 1.2 : Math.sin(run + ph) * 0.7;
    ctx.beginPath(); ctx.moveTo(lx, 6); ctx.lineTo(lx + Math.sin(a) * 18, 6 + Math.cos(a) * 18); ctx.stroke();
  }
  ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 24, 11, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#efe4cc'; ctx.beginPath(); ctx.ellipse(0, 6, 18, 4, 0, 0, TAU); ctx.fill();
  // neck and head
  ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(27, -18); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(27, -18); ctx.stroke();
  ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(31, -20, 8, 5, 0.3, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = INK; ell(ctx, 32, -21, 1.2, 1.2);
  if (kind === 'goat') {
    ctx.strokeStyle = '#3a3028'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(28, -24); ctx.quadraticCurveTo(20, -36, 12, -30); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(36, -17); ctx.lineTo(35, -10); ctx.stroke();
  } else if (o.antlers) {
    ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(28, -24); ctx.lineTo(24, -38); ctx.moveTo(26, -31); ctx.lineTo(19, -35); ctx.moveTo(25, -36); ctx.lineTo(30, -42); ctx.stroke();
  }
  ctx.fillStyle = '#f4ecdc'; ell(ctx, -24, -4, 3.5, 3);
  ctx.restore();
}
export function drawEagle(x, y, s, dir, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s); ctx.rotate(o.rot || 0);
  const flap = o.dead ? 0.9 : Math.sin(t * 7) * 0.6;
  ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? '#3a2616' : '#4a3020';
    ctx.beginPath(); ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-4, side * 22 * Math.cos(flap) - 10 * Math.sin(flap), -14, side * 46 * Math.cos(flap) - 18 * Math.sin(flap));
    ctx.lineTo(-22, side * 40 * Math.cos(flap) - 14 * Math.sin(flap)); ctx.quadraticCurveTo(-16, side * 12, -12, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#4a3020'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-18, -3); ctx.lineTo(-32, -7); ctx.lineTo(-32, 7); ctx.lineTo(-18, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c8963e'; ctx.beginPath(); ctx.ellipse(20, -2, 7, 6, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8c040'; ctx.beginPath(); ctx.moveTo(26, -3); ctx.lineTo(32, 0); ctx.lineTo(25, 2); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/* The archery of the hunt. The hunter's bow is at the lower left; aim with the mouse (or WASD / the arrow keys)
   and loose with a click (or Space or J). Arrows fly fast but not instantly, so aim ahead of a running beast.
   o: { bg, title, sub, kinds: ['deer', 'goat', 'hare', 'eagle'], every: [min, max] seconds between beasts, max on
   the field at once, time (seconds, or null), arrows (or null for a full quiver), goal (hits that end the hunt),
   single (one beast that keeps coming round until it is hit: the eagle), refill (a fresh quiver when the arrows run
   out, so the hunt cannot be lost), rival: { name, every: [min, max], acc } (a companion who shoots too),
   endText(result) }. result: { hits, shots, rival }. */
export function makeArchery(o) {
  const BOW = { x: 150, y: 640 }, SPEED = 1500;
  const g = {
    done: false, result: null, phase: 'intro', t: 0, ret: { x: W / 2, y: 330 }, arrows: [], beasts: [], texts: [],
    hits: 0, shots: 0, rival: 0, left: o.arrows == null ? Infinity : o.arrows, cool: 0, spawnT: 0.6, rivalT: o.rival ? rand(o.rival.every) : 0,
    mouseT: mouse ? mouse.t : 0, msg: null, msgT: 0,
  };
  const floatText = (x, y, str, col) => g.texts.push({ x, y, str, col, t: 0 });
  function spawn() {
    const kind = o.kinds[Math.floor(Math.random() * o.kinds.length)], dir = Math.random() < 0.5 ? 1 : -1;
    const b = { kind, dir, t: Math.random() * 3, x: dir > 0 ? -60 : W + 60, dead: false, fall: 0, antlers: Math.random() < 0.4 };
    if (kind === 'eagle') { b.base = 130 + Math.random() * 140; b.y = b.base; b.v = 190 + Math.random() * 50; b.r = 34; b.s = 1.15; }
    else if (kind === 'hare') { b.base = 560 + Math.random() * 25; b.v = 320 + Math.random() * 60; b.r = 20; b.s = 1.1; }
    else if (kind === 'goat') { b.base = 470 + Math.random() * 60; b.v = 170 + Math.random() * 50; b.r = 30; b.s = 1.15; }
    else { b.base = 480 + Math.random() * 70; b.v = 220 + Math.random() * 80; b.r = 32; b.s = 1.25; }
    b.y = b.base; g.beasts.push(b);
  }
  function loose(from, to, who) {
    const a = Math.atan2(to.y - from.y, to.x - from.x);
    g.arrows.push({ x: from.x, y: from.y, vx: Math.cos(a) * SPEED, vy: Math.sin(a) * SPEED, who, a });
    sfx('swish');
  }
  // where to aim to meet a beast moving straight (good enough for the rival, who never misses by much)
  function lead(from, b) {
    let tx = b.x, ty = b.y;
    for (let i = 0; i < 3; i++) { const tt = Math.hypot(tx - from.x, ty - from.y) / SPEED; tx = b.x + b.dir * b.v * tt; }
    return { x: tx, y: ty };
  }
  g.update = function (dt) {
    g.t += dt;
    for (const tx of g.texts) { tx.t += dt; tx.y -= 30 * dt; }
    g.texts = g.texts.filter(tx => tx.t < 1.1);
    if (g.msgT > 0) g.msgT -= dt;
    if (g.phase === 'intro') { if (g.t > 2.2 || hit['enter']) { g.phase = 'play'; g.t = 0; } return; }
    if (g.phase === 'end') { if (g.t > 0.5 && (hit['enter'] || hit[' '] || click)) { g.done = true; } return; }
    // aiming
    if (mouse && mouse.t !== g.mouseT) { g.mouseT = mouse.t; g.ret.x = mouse.x; g.ret.y = mouse.y; }
    const ix = ((down['d'] || down['arrowright']) ? 1 : 0) - ((down['a'] || down['arrowleft']) ? 1 : 0);
    const iy = ((down['s'] || down['arrowdown']) ? 1 : 0) - ((down['w'] || down['arrowup']) ? 1 : 0);
    g.ret.x = clamp(g.ret.x + ix * 560 * dt, 220, W - 20); g.ret.y = clamp(g.ret.y + iy * 560 * dt, 40, H - 60);
    g.cool = Math.max(0, g.cool - dt);
    if ((hit[' '] || hit['j'] || click) && g.cool <= 0 && g.left > 0) {
      if (click) { g.ret.x = clamp(click.x, 220, W - 20); g.ret.y = clamp(click.y, 40, H - 60); }
      loose(BOW, g.ret, 'you'); g.shots++; g.left--; g.cool = 0.45;
    }
    // beasts
    g.spawnT -= dt;
    const alive = g.beasts.filter(b => !b.dead).length;
    if (g.spawnT <= 0 && (o.single ? alive === 0 : alive < (o.max || 3))) { spawn(); g.spawnT = o.single ? 1.2 : rand(o.every || [1.2, 2.4]); }
    for (const b of g.beasts) {
      b.t += dt;
      if (b.dead) { b.fall += dt; b.vy = (b.vy || -120) + 900 * dt; b.y = Math.min(b.y + b.vy * dt, b.kind === 'eagle' ? 600 : b.base + 6); b.x += b.dir * 60 * dt * Math.max(0, 1 - b.fall); continue; }
      b.x += b.dir * b.v * dt;
      if (b.kind === 'eagle') b.y = b.base + Math.sin(b.t * 1.7) * 50;
      else if (b.kind === 'goat') b.y = b.base - Math.abs(Math.sin(b.t * 4.5)) * 40;
      else if (b.kind === 'deer') b.y = b.base - Math.abs(Math.sin(b.t * 6)) * 14;
      else b.y = b.base - Math.abs(Math.sin(b.t * 9)) * 8;
    }
    g.beasts = g.beasts.filter(b => (b.dead ? b.fall < 1.6 : (b.dir > 0 ? b.x < W + 80 : b.x > -80)));
    // arrows
    for (const a of g.arrows) {
      a.x += a.vx * dt; a.y += a.vy * dt;
      for (const b of g.beasts) {
        if (b.dead || Math.hypot(a.x - b.x, a.y - b.y) > b.r) continue;
        b.dead = true; b.vy = -160; a.gone = true; sfx('hit');
        if (a.who === 'you') { g.hits++; floatText(b.x, b.y - 40, o.hitWord || 'A clean shot!', '#ffe2a0'); }
        else { g.rival++; floatText(b.x, b.y - 40, o.rival.name + '!', '#d8e0f0'); }
        break;
      }
    }
    g.arrows = g.arrows.filter(a => !a.gone && a.x > -40 && a.x < W + 40 && a.y > -40 && a.y < H + 40);
    // the companion's bow
    if (o.rival) {
      g.rivalT -= dt;
      if (g.rivalT <= 0) {
        g.rivalT = rand(o.rival.every);
        const b = g.beasts.find(b => !b.dead && b.x > 260 && b.x < W - 160);
        if (b) { const from = { x: W - 120, y: 650 }, aim = lead(from, b); if (Math.random() > (o.rival.acc || 0.6)) aim.y += (Math.random() < 0.5 ? -1 : 1) * (b.r + 30); loose(from, aim, 'rival'); }
      }
    }
    // the end
    const timeUp = o.time && g.t >= o.time, goal = o.goal && g.hits >= o.goal;
    if (g.left <= 0 && !g.arrows.some(a => a.who === 'you') && !goal) {
      if (o.refill) { g.left = o.arrows; g.msg = o.refill; g.msgT = 2.6; }
      else { g.phase = 'end'; g.t = 0; }
    }
    if ((timeUp || goal) && g.phase === 'play') { g.phase = 'end'; g.t = 0; }
    if (g.phase === 'end') g.result = { hits: g.hits, shots: g.shots, rival: g.rival };
  };
  g.render = function () {
    ctx.drawImage(bg(o.bg), 0, 0);
    for (const b of g.beasts) {
      const opt = { dead: b.dead, rot: b.dead ? Math.min(1.4, b.fall * 3) * (b.kind === 'eagle' ? 1 : 0.6) : 0, antlers: b.antlers, kind: b.kind };
      ctx.globalAlpha = b.dead ? Math.max(0, 1 - Math.max(0, b.fall - 1) * 2) : 1;
      if (b.kind === 'eagle') drawEagle(b.x, b.y, b.s, b.dir, b.t, opt); else drawDeerSide(b.x, b.y, b.s, b.dir, b.t, opt);
      ctx.globalAlpha = 1;
    }
    // arrows in flight
    for (const a of g.arrows) {
      ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.a);
      ctx.strokeStyle = '#5a3e26'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = '#c0c4c8'; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(8, 0); ctx.lineTo(0, 3); ctx.fill();
      ctx.fillStyle = a.who === 'you' ? '#f2ead8' : '#8a9ab8'; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-26, -5); ctx.lineTo(-24, 0); ctx.lineTo(-26, 5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    finishFrame();
    // the bow, drawn toward the aim
    const aim = Math.atan2(g.ret.y - BOW.y, g.ret.x - BOW.x), drawn = g.phase === 'play' && g.cool <= 0.15 && g.left > 0;
    ctx.save(); ctx.translate(BOW.x, BOW.y); ctx.rotate(aim);
    ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(14, 0, 64, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(14, 0, 64, -1.25, 1.25); ctx.stroke();
    const tipX = 14 + Math.cos(1.25) * 64, tipY = Math.sin(1.25) * 64, pull = drawn ? -18 : 0;
    ctx.strokeStyle = '#efe2c4'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tipX, -tipY); ctx.lineTo(pull, 0); ctx.lineTo(tipX, tipY); ctx.stroke();
    if (drawn) { ctx.strokeStyle = '#5a3e26'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(pull, 0); ctx.lineTo(96, 0); ctx.stroke(); ctx.fillStyle = '#c0c4c8'; ctx.beginPath(); ctx.moveTo(96, -4); ctx.lineTo(106, 0); ctx.lineTo(96, 4); ctx.fill(); }
    ctx.fillStyle = '#d9a27a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(66, 0, 8, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    // the aim mark
    if (g.phase === 'play') {
      const r = 16, x = g.ret.x, y = g.ret.y;
      ctx.strokeStyle = 'rgba(28,19,14,0.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.moveTo(x - r - 8, y); ctx.lineTo(x - r + 6, y); ctx.moveTo(x + r - 6, y); ctx.lineTo(x + r + 8, y); ctx.moveTo(x, y - r - 8); ctx.lineTo(x, y - r + 6); ctx.moveTo(x, y + r - 6); ctx.lineTo(x, y + r + 8); ctx.stroke();
    }
    for (const tx of g.texts) { ctx.globalAlpha = 1 - Math.max(0, (tx.t - 0.6) / 0.5); text(tx.str, tx.x, tx.y, 26, tx.col, 'center', true, '600'); }
    ctx.globalAlpha = 1;
    // the HUD
    text(o.title, 60, 44, 26, '#f6e8cc', 'left', true);
    const score = o.rival ? `You: ${g.hits}     ${o.rival.name}: ${g.rival}` : o.goal && o.goal > 1 ? `Taken: ${g.hits} / ${o.goal}` : '';
    if (score) text(score, W - 60, 44, 24, '#f6e8cc', 'right', true);
    if (o.time) text(`${Math.max(0, Math.ceil(o.time - (g.phase === 'play' ? g.t : 0)))} s`, W - 60, 78, 22, '#ecd9b6', 'right', true);
    if (g.left !== Infinity) { for (let i = 0; i < g.left; i++) { ctx.strokeStyle = '#efe2c4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(64 + i * 14, 92); ctx.lineTo(64 + i * 14, 66); ctx.stroke(); } }
    if (g.phase === 'play') {
      ctx.fillStyle = 'rgba(18,10,6,0.45)'; ctx.beginPath(); ctx.roundRect(W / 2 - 330, H - 54, 660, 34, 10); ctx.fill();
      keyText('Aim: the mouse, or {W} {A} {S} {D}      Loose: click, or {Space}', W / 2, H - 37, 16, '#efe2c8');
    }
    if (g.msgT > 0) text(g.msg, W / 2, 150, 24, '#fbe9c2', 'center', true);
    if (g.phase === 'intro') {
      const a = Math.min(1, g.t * 3, (2.2 - g.t) * 3);
      ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = 'rgba(12,7,4,0.55)'; ctx.fillRect(0, 250, W, 190);
      text(o.title, W / 2, 315, 48, '#f6e2b0', 'center', true, '600');
      text(o.sub, W / 2, 375, 21, '#ecd9b6', 'center', true);
      ctx.globalAlpha = 1;
    }
    if (g.phase === 'end') {
      ctx.fillStyle = `rgba(12,7,4,${Math.min(0.6, g.t)})`; ctx.fillRect(0, 0, W, H);
      text(o.endTitle || 'The hunt is over', W / 2, 260, 50, '#f6e2b0', 'center', true, '600');
      const lines = wrap(o.endText ? o.endText(g.result) : `You took ${g.hits}.`, 900, 22, true);
      lines.forEach((l, i) => text(l, W / 2, 330 + i * 32, 22, '#ecd9b6', 'center', true));
      text('Enter: continue', W / 2, 560, 22, '#d9a441', 'center', true);
    }
  };
  return g;
}
