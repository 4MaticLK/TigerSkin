import { GROUND, H, Music, W, click, confirmPressed, ctx, font, hit, inBox, lerp, panel, pressed, sfx, text, wrap } from './core.js';
import { animate, drawFighter, makeFighter } from './fighter.js';
import { PAPER, THEMES, drawFire, drawLeaves, finishFrame, makeBackdrop, makeCaveBg, makeHall, makeLeaves, makePalaceArt, updateLeaves } from './paint.js';
import { CHAPTER, Chapters, Story } from './script.js';
import { Lang, tr } from './lang.js';
/* Dialogue with portraits, narration cards, side-view stage scenes, the shairi verse puzzle,
   the oath ledger, pause menu, toasts and fades. */

export const BG_MAKERS = {
  hall: () => makeHall(), caveDusk: () => makeCaveBg(false), caveNight: () => makeCaveBg(true), palace: () => makePalaceArt(),
  road: () => makeBackdrop(THEMES.road, 5), dusk: () => makeBackdrop(THEMES.dusk, 3), dawn: () => makeBackdrop(THEMES.dawn, 9), night: () => makeBackdrop(THEMES.night, 13),
};
export const BG_CACHE = {};
export function bg(key) { return BG_CACHE[key] || (BG_CACHE[key] = BG_MAKERS[key]()); }

/* who looks like whom in portraits */
export const PORTRAIT = {
  Avtandil: 'avtandil', Rostevan: 'rostevan', 'King Rostevan': 'rostevan', Shermadin: 'shermadin', Tinatin: 'tinatin',
  'Road bandit': 'bandit', 'Robber chief': 'chief', Traveller: 'traveller', 'Wounded traveller': 'traveller',
  Asmat: 'asmat', Tariel: 'tariel', 'The knight': 'tariel', 'King\'s man': 'servant',
};
export const portraitFighters = {};
export function drawPortrait(name, x, y, size, talking) {
  const key = PORTRAIT[name]; if (!key) return false;
  const f = portraitFighters[key] || (portraitFighters[key] = makeFighter({ name, look: key, x: 0, facing: 1, pose: 'stand', state: 'stand' }));
  f.state = talking ? 'talk' : 'stand';
  animate(f, 1 / 60);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, size, size, 14); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + size);
  g.addColorStop(0, '#5a3a2a'); g.addColorStop(1, '#2a1810');
  ctx.fillStyle = g; ctx.fillRect(x, y, size, size);
  // framed a little low, so a turban's feather or a crown fits inside
  ctx.translate(x + size / 2 - 10, y + size * 0.46); ctx.scale(size / 84, size / 84); ctx.translate(0, -(GROUND - 176));
  drawFighter(f);
  ctx.restore();
  ctx.strokeStyle = 'rgba(217,164,65,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, size, size, 14); ctx.stroke();
  return true;
}

export const Dialog = {
  cur: null,
  // the English is kept, so switching language from the pause menu mid-line redraws the line in the new one
  open(speaker, str, choices) { this.cur = { speaker, src: str, srcChoices: choices, lang: null, text: '', choices, shown: 0, choice: 0, done: false, result: null, fresh: true, rects: [] }; this.local(); },
  local() {
    const d = this.cur; if (!d || d.lang === Lang.cur) return;
    d.lang = Lang.cur; d.text = tr(d.src); d.choices = d.srcChoices && d.srcChoices.map(tr);
    d.shown = Math.min(d.shown, d.text.length);
  },
  update(dt) {
    const d = this.cur; if (!d || d.done) return;
    this.local();
    if (d.fresh) { d.fresh = false; return; }
    d.shown = Math.min(d.text.length, d.shown + dt * 60);
    const full = d.shown >= d.text.length;
    if (d.choices) {
      if (!full && confirmPressed()) { d.shown = d.text.length; return; }
      if (pressed('arrowup', 'w')) { d.choice = (d.choice + d.choices.length - 1) % d.choices.length; sfx('select'); }
      if (pressed('arrowdown', 's')) { d.choice = (d.choice + 1) % d.choices.length; sfx('select'); }
      for (let i = 0; i < d.choices.length; i++) if (hit[String(i + 1)]) { d.choice = i; d.result = i; }
      d.rects.forEach((r, i) => { if (inBox(click, r.x, r.y, r.w, r.h)) { d.choice = i; d.result = i; } });
      if (d.result == null && full && pressed('enter', ' ', 'e')) d.result = d.choice;
      if (d.result != null) { d.done = true; sfx('ui'); }
    } else if (confirmPressed()) {
      if (!full) d.shown = d.text.length; else { d.done = true; sfx('page'); }
    }
  },
  render() {
    const d = this.cur; if (!d) return;
    this.local();
    const hasP = !!PORTRAIT[d.speaker];
    const lines = wrap(d.text, hasP ? 940 : 1100, 23, !d.speaker);
    const choiceH = d.choices ? d.choices.length * 38 + 12 : 0;
    const h = Math.max(hasP ? 196 : 120, 78 + lines.length * 32 + choiceH);
    const y0 = Stage.active ? 24 : H - h - 24; // in side-view scenes the box sits at the top, clear of the figures
    panel(40, y0, 1200, h, 0.8);
    let tx = 80;
    if (hasP) { drawPortrait(d.speaker, 60, y0 + 20, 156, d.shown < d.text.length || !!d.choices); tx = 240; }
    if (d.speaker) text(d.speaker, tx, y0 + 34, 24, '#d9a441', 'left', true, '600');
    let left = Math.floor(d.shown);
    const ty0 = y0 + (d.speaker ? 72 : 46);
    lines.forEach((ln, i) => {
      const part = ln.slice(0, Math.max(0, left)); left -= ln.length + 1;
      if (part) text(part, tx, ty0 + i * 32, 23, d.speaker ? '#f6e8cc' : '#ecdcbc', 'left', !d.speaker, '', false);
    });
    if (d.choices && d.shown >= d.text.length) {
      d.rects = [];
      const cy = ty0 + lines.length * 32 + 10;
      d.choices.forEach((c, i) => {
        const y = cy + i * 38, sel = i === d.choice;
        ctx.font = font(21, true); const w = ctx.measureText(`${i + 1}.  ${c}`).width + 36;
        d.rects.push({ x: tx - 10, y: y - 16, w, h: 32 });
        if (sel) { ctx.fillStyle = 'rgba(217,164,65,0.22)'; ctx.beginPath(); ctx.roundRect(tx - 10, y - 16, w, 32, 8); ctx.fill(); }
        text(`${i + 1}.  ${c}`, tx + 8, y, 21, sel ? '#ffe2a0' : '#d8c8a8', 'left', true, '', false);
      });
    } else if (d.shown >= d.text.length) {
      const a = 0.5 + 0.5 * Math.sin(performance.now() / 250);
      ctx.globalAlpha = a; text('▸', 1210, y0 + h - 24, 22, '#d9a441'); ctx.globalAlpha = 1;
    }
  },
};

/* Full-screen narration over a painted backdrop. */
export const Card = {
  cur: null,
  open(paras, bgKey) { this.cur = { paras, idx: 0, t: 0, bg: bgKey, fresh: true }; },
  update(dt) {
    const c = this.cur; if (!c) return;
    c.t += dt;
    if (c.fresh) { c.fresh = false; return; }
    if (confirmPressed() && c.t > 0.35) { c.idx++; c.t = 0; sfx('page'); if (c.idx >= c.paras.length) this.cur = null; }
  },
  render() {
    const c = this.cur; if (!c) return;
    if (c.bg) ctx.drawImage(bg(c.bg), 0, 0); else { ctx.fillStyle = '#140c08'; ctx.fillRect(0, 0, W, H); }
    finishFrame();
    ctx.fillStyle = c.bg ? 'rgba(12,7,4,0.55)' : 'rgba(12,7,4,0.2)'; ctx.fillRect(0, 0, W, H);
    const p = c.paras[c.idx], isTitle = typeof p === 'object';
    ctx.globalAlpha = Math.min(1, c.t * 2.5);
    if (isTitle) {
      text(p.small || '', W / 2, H / 2 - 60, 26, '#d9a441', 'center', true);
      text(p.title, W / 2, H / 2, 56, '#f6e2b0', 'center', true, '600');
      if (p.sub) text(p.sub, W / 2, H / 2 + 60, 22, '#ecd9b6', 'center', true);
    } else {
      const lines = wrap(p, 900, 30, true);
      lines.forEach((ln, i) => text(ln, W / 2, H / 2 - (lines.length - 1) * 22 + i * 44, 30, '#f6e8cc', 'center', true));
    }
    ctx.globalAlpha = 1;
    const a = 0.5 + 0.5 * Math.sin(performance.now() / 300);
    ctx.globalAlpha = a; text('Enter ▸', W - 90, H - 44, 20, '#d9a441', 'center', true); ctx.globalAlpha = 1;
  },
};

/* Side-view scenes: the palace hall, the cave. */
export const Stage = {
  active: false, bgKey: null, actors: [], fire: null, t: 0, leaves: [],
  open(bgKey, actors, o = {}) {
    this.active = true; this.bgKey = bgKey; this.fire = o.fire || null; this.overlay = o.overlay || null; this.under = o.under || null; this.t = 0; this.leaves = makeLeaves(o.leaves || 0); this.leafCol = o.leafCol || '#e0893a';
    this.actors = actors.map(a => { const f = makeFighter({ name: a.name, look: a.look, x: a.x, facing: a.facing, scale: a.scale, pose: a.state || 'stand', state: a.state || 'stand' }); f.id = a.id; f.base = a.state || 'stand'; f.alpha = a.alpha == null ? 1 : a.alpha; return f; });
  },
  actor(id) { return this.actors.find(a => a.id === id); },
  close() { this.active = false; this.actors = []; },
  update(dt) {
    this.t += dt;
    const speaker = Dialog.cur && !Dialog.cur.done ? Dialog.cur.speaker : null;
    for (const a of this.actors) {
      if (a.walkTo != null) {
        const dx = a.walkTo - a.x;
        if (Math.abs(dx) < 3) { a.x = a.walkTo; a.walkTo = null; a.walking = false; }
        else { a.x += Math.sign(dx) * Math.min(Math.abs(dx), 110 * dt); a.walking = true; a.facing = Math.sign(dx); }
      }
      if (a.fadeTo != null) { a.alpha = lerp(a.alpha, a.fadeTo, 1 - Math.exp(-dt * 3)); }
      const want = speaker === a.name && a.base === 'stand' ? 'talk' : a.base;
      if (a.state !== want) a.state = want;
      animate(a, dt);
    }
    updateLeaves(this.leaves, 0.6, dt, this.t);
  },
  render() {
    ctx.drawImage(bg(this.bgKey), 0, 0);
    if (this.fire) drawFire(this.fire[0], this.fire[1], this.t, 1);
    if (this.under) this.under(this.t);
    for (const a of this.actors) drawFighter(a);
    if (this.overlay) this.overlay(this.t);
    drawLeaves(this.leaves, this.leafCol);
    finishFrame();
  },
};

/* The shairi: complete a four-line verse whose lines all share one rhyme. */
export const Shairi = {
  cur: null,
  open(v) { this.cur = { v, slot: 0, chosen: [], wrong: 0, msg: '', fresh: true, closed: false, done: false, rects: [], t: 0 }; },
  update(dt) {
    const s = this.cur; if (!s) return;
    s.t += dt; s.wrong = Math.max(0, s.wrong - dt);
    if (s.fresh) { s.fresh = false; return; }
    if (s.done) { if (confirmPressed() && s.t > 0.5) s.closed = true; return; }
    const slot = s.v.slots[s.slot];
    let pick = null;
    for (let i = 0; i < slot.options.length; i++) if (hit[String(i + 1)]) pick = i;
    s.rects.forEach((r, i) => { if (inBox(click, r.x, r.y, r.w, r.h)) pick = i; });
    if (pick == null) return;
    if (pick === slot.correct) {
      sfx('select'); s.chosen.push(slot.options[pick]); s.slot++; s.msg = '';
      if (s.slot >= s.v.slots.length) { s.done = true; s.t = 0; sfx('oath'); }
    } else { sfx('wrong'); s.wrong = 0.4; s.msg = slot.why || 'That line breaks the rhyme. In a shairi, all four lines end on one sound.'; }
  },
  render() {
    const s = this.cur; if (!s) return;
    ctx.fillStyle = 'rgba(12,7,4,0.6)'; ctx.fillRect(0, 0, W, H);
    const sh = s.wrong > 0 ? Math.sin(s.wrong * 60) * 6 : 0;
    const x0 = 150 + sh, y0 = 70, w = 980, h = 580;
    ctx.fillStyle = '#e9dcbc'; ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 10); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.5; ctx.drawImage(PAPER, x0, y0, w, h); ctx.restore();
    ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x0 + 10, y0 + 10, w - 20, h - 20, 6); ctx.stroke();
    text(s.v.title, W / 2 + sh, y0 + 50, 30, '#5a2a14', 'center', true, '600', false);
    text(s.v.sub, W / 2 + sh, y0 + 86, 18, '#7a5a3a', 'center', true, '', false);
    const lines = [...s.v.lines, ...s.chosen];
    for (let i = 0; i < 4; i++) {
      const y = y0 + 150 + i * 46;
      if (i < lines.length) text(lines[i], W / 2 + sh, y, 23, '#2a1a10', 'center', true, '', false);
      else { ctx.strokeStyle = 'rgba(90,60,30,0.4)'; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(x0 + 140, y + 8); ctx.lineTo(x0 + w - 140, y + 8); ctx.stroke(); ctx.setLineDash([]); }
    }
    if (s.done) {
      text(s.v.reward, W / 2, y0 + 400, 21, '#5a2a14', 'center', true, '', false);
      text('Enter ▸', W / 2, y0 + h - 40, 20, '#8a5a2a', 'center', true, '', false);
      return;
    }
    const slot = s.v.slots[s.slot];
    text(`Choose line ${s.v.lines.length + s.slot + 1} (press 1, 2 or 3, or click):`, W / 2 + sh, y0 + 360, 18, '#7a5a3a', 'center', true, '', false);
    s.rects = [];
    slot.options.forEach((o, i) => {
      const y = y0 + 400 + i * 42;
      ctx.font = font(20, true); const tw = ctx.measureText(`${i + 1}.  ${tr(o)}`).width + 30;
      const rx = W / 2 - tw / 2 + sh;
      s.rects.push({ x: rx, y: y - 17, w: tw, h: 34 });
      ctx.fillStyle = 'rgba(138,90,42,0.12)'; ctx.beginPath(); ctx.roundRect(rx, y - 17, tw, 34, 8); ctx.fill();
      text(`${i + 1}.  ${tr(o)}`, W / 2 + sh, y, 20, '#3a2414', 'center', true, '', false);
    });
    if (s.msg) text(s.msg, W / 2 + sh, y0 + h - 34, 17, '#9a2a1a', 'center', true, '', false);
  },
};

export const Toast = {
  list: [],
  show(title, body) { this.list.push({ title, body, t: 0 }); },
  update(dt) { if (this.list.length) { this.list[0].t += dt; if (this.list[0].t > 4) this.list.shift(); } },
  render() {
    const m = this.list[0]; if (!m) return;
    const a = Math.min(1, m.t * 4, (4 - m.t) * 3);
    ctx.globalAlpha = a;
    const lines = wrap(m.body, 380, 17, true);
    const h = 54 + lines.length * 24;
    panel(W - 460, 24, 436, h, 0.75);
    text(m.title, W - 440, 50, 20, '#d9a441', 'left', true, '600');
    lines.forEach((l, i) => text(l, W - 440, 80 + i * 24, 17, '#f0e2c6', 'left', true, '', false));
    ctx.globalAlpha = 1;
  },
};

export const Fade = {
  a: 0, target: 0, speed: 2,
  to(target, secs = 0.6) { this.target = target; this.speed = 1 / Math.max(0.01, secs); },
  done() { return this.a === this.target; },
  update(dt) {
    if (this.a < this.target) this.a = Math.min(this.target, this.a + dt * this.speed);
    else if (this.a > this.target) this.a = Math.max(this.target, this.a - dt * this.speed);
  },
  render() { if (this.a > 0) { ctx.fillStyle = `rgba(10,6,4,${this.a})`; ctx.fillRect(0, 0, W, H); } },
};

/* Overlays: the ledger (Q) and the pause menu (Esc). */
export const Overlay = {
  mode: null, confirmRestart: false, page: 1,
  open(m) { this.mode = m; this.confirmRestart = false; if (m === 'ledger') this.page = CHAPTER.num; },
  update() {
    if (this.mode === 'ledger') {
      // one page per chapter reached; A / D or the arrows turn the pages
      const last = Story.state.chapter || CHAPTER.num;
      if (pressed('arrowleft', 'a') && this.page > 1) { this.page--; sfx('select'); }
      else if (pressed('arrowright', 'd') && this.page < last) { this.page++; sfx('select'); }
      else if (pressed('q', 'escape', 'enter') || click) this.mode = null;
      return;
    }
    if (this.mode === 'pause') {
      if (this.confirmRestart) {
        if (pressed('y')) { this.mode = null; Story.restart(); }
        else if (pressed('n', 'escape')) this.confirmRestart = false;
        return;
      }
      if (pressed('escape', 'enter')) this.mode = null;
      else if (pressed('m')) Music.toggle();
      else if (pressed('g')) { Lang.toggle(); sfx('select'); }
      else if (pressed('r')) this.confirmRestart = true;
      else if (pressed('q')) this.open('ledger');
    }
  },
  render() {
    if (!this.mode) return;
    ctx.fillStyle = 'rgba(10,6,4,0.65)'; ctx.fillRect(0, 0, W, H);
    if (this.mode === 'ledger') {
      panel(240, 80, 800, 560, 0.85);
      const n = this.page, C = Chapters.has(n) ? Chapters.list[n].CHAPTER : CHAPTER, last = Story.state.chapter || CHAPTER.num;
      text('Oath ledger', W / 2, 126, 36, '#f6e2b0', 'center', true, '600');
      text(`${C.title}  ·  ${C.hero.name}`, W / 2, 166, 20, '#cdbb9c', 'center', true);
      // this chapter's entries; if they do not all fit, the latest ones
      const items = Story.chapterLedger(n).map(e => ({ e, lines: wrap(e.text, 640, 20, true) }));
      let room = 360; const shown = [];
      for (let i = items.length - 1; i >= 0; i--) { const h = items[i].lines.length * 26 + 14; if (h > room) break; room -= h; shown.unshift(items[i]); }
      if (!items.length) text(n === CHAPTER.num ? 'Nothing yet. The story has only begun.' : 'Nothing was written in this chapter.', W / 2, 300, 22, '#e8d8b8', 'center', true);
      if (shown.length < items.length) text(`(${items.length - shown.length} earlier lines not shown)`, W / 2, 200, 15, '#a8987c', 'center', true);
      let y = 226;
      for (const { e, lines } of shown) {
        text(e.kind === 'oath' ? '◆' : '•', 300, y, 20, e.kind === 'oath' ? '#d9a441' : '#cdbb9c', 'center');
        lines.forEach((l, i) => text(l, 330, y + i * 26, 20, '#f0e2c6', 'left', true, '', false));
        y += lines.length * 26 + 14;
      }
      const turn = last > 1 ? `${n > 1 ? '◀ A' : '     '}   Chapter ${n} of ${last}   ${n < last ? 'D ▶' : '     '}      ` : '';
      text(turn + 'Q or Esc to close', W / 2, 610, 17, '#d9a441', 'center', true);
      return;
    }
    panel(340, 110, 600, 500, 0.85);
    text('Paused', W / 2, 160, 40, '#f6e2b0', 'center', true, '600');
    const rows = [
      ['Riding', 'WASD or arrows; hold Shift to gallop'], ['Talk / interact', 'E'], ['Gear', 'I  (or Tab): sword, armour, helmet, charms'], ['Oath ledger', 'Q'],
      ['Duels', 'J high cut · K low cut · L parry (tap) or block (hold) · Space dodge'],
    ];
    rows.forEach(([a, b], i) => { text(a, 380, 220 + i * 42, 20, '#d9a441', 'left', true); text(b, 560, 220 + i * 42, 17, '#efe2c8', 'left', true, '', false); });
    text(`M  music: ${Music.on ? 'on' : 'off'}     I  gear     Q  ledger     R  restart chapter`, W / 2, 470, 19, '#efe2c8', 'center', true);
    text(`G  ${Lang.other}`, W / 2, 504, 19, '#efe2c8', 'center', true);
    text(this.confirmRestart ? `Restart ${CHAPTER.short} from the beginning? Y / N` : 'Esc or Enter to resume', W / 2, 540, 21, this.confirmRestart ? '#ff9a7a' : '#d9a441', 'center', true);
  },
};
