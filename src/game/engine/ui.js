import {
  GROUND,
  H,
  Music,
  W,
  click,
  confirmPressed,
  hintLine,
  lastInput,
  ctx,
  font,
  hit,
  inBox,
  lerp,
  panel,
  pressed,
  sfx,
  text,
  wrap,
} from './core.js';
import { fadeEffects } from './sfx.js';
import { animate, drawFighter, makeFighter } from './fighter.js';
import { Settings } from './settings.js';
import { SettingsMenu } from './settingsMenu.js';
import {
  PAPER,
  THEMES,
  drawFire,
  drawLeaves,
  finishFrame,
  makeBackdrop,
  makeCaveBg,
  makeHall,
  makeLeaves,
  makePalaceArt,
  updateLeaves,
} from './paint.js';
import { CHAPTER, Chapters, Story } from './script.js';
import { Lang, tr } from './lang.js';
import { drawBust } from '../view3d/portraits.js';
import { SceneTheatre, canShow3D, drawEmptyPlace } from '../view3d/theatre.js';
import { drawPauseMenu } from './pauseMenu.js';
import { SavesScreen } from './savesScreen.js';
/* Dialogue with portraits, narration cards, side-view stage scenes, the shairi verse puzzle,
   the oath ledger, pause menu, toasts and fades. */

export const BG_MAKERS = {
  hall: () => makeHall(),
  caveDusk: () => makeCaveBg(false),
  caveNight: () => makeCaveBg(true),
  palace: () => makePalaceArt(),
  road: () => makeBackdrop(THEMES.road, 5),
  dusk: () => makeBackdrop(THEMES.dusk, 3),
  dawn: () => makeBackdrop(THEMES.dawn, 9),
  night: () => makeBackdrop(THEMES.night, 13),
};
export const BG_CACHE = {};
export function bg(key) {
  return BG_CACHE[key] || (BG_CACHE[key] = BG_MAKERS[key]());
}
// a place with nobody in it, filling the screen
export function drawPlace(key) {
  if (canShow3D()) drawEmptyPlace(key);
  else ctx.drawImage(bg(key), 0, 0);
}

/* who looks like whom in portraits */
export const PORTRAIT = {
  Avtandil: 'avtandil',
  Rostevan: 'rostevan',
  'King Rostevan': 'rostevan',
  Shermadin: 'shermadin',
  Tinatin: 'tinatin',
  'Road bandit': 'bandit',
  'Robber chief': 'chief',
  Traveller: 'traveller',
  'Wounded traveller': 'traveller',
  Asmat: 'asmat',
  Tariel: 'tariel',
  'The knight': 'tariel',
  "King's man": 'servant',
};
export const portraitFighters = {};
export function drawPortrait(name, x, y, size, talking) {
  const key = PORTRAIT[name];
  if (!key) return false;
  const f =
    portraitFighters[key] ||
    (portraitFighters[key] = makeFighter({
      name,
      look: key,
      x: 0,
      facing: 1,
      pose: 'stand',
      state: 'stand',
    }));
  f.state = talking ? 'talk' : 'stand';
  animate(f, 1 / 60);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 14);
  ctx.clip();
  const gradient = ctx.createLinearGradient(0, y, 0, y + size);
  gradient.addColorStop(0, '#5a3a2a');
  gradient.addColorStop(1, '#2a1810');
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, size, size);
  if (canShow3D()) {
    drawBust(f, x, y, size, size);
  } else {
    // framed a little low, so a turban's feather or a crown fits inside
    ctx.translate(x + size / 2 - 10, y + size * 0.46);
    ctx.scale(size / 84, size / 84);
    ctx.translate(0, -(GROUND - 176));
    drawFighter(f);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(217,164,65,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 14);
  ctx.stroke();
  return true;
}

export const Dialog = {
  cur: null,
  // the English is kept, so switching language from the pause menu mid-line redraws the line in the new one
  open(speaker, str, choices) {
    this.cur = {
      speaker,
      src: str,
      srcChoices: choices,
      lang: null,
      text: '',
      choices,
      shown: 0,
      choice: 0,
      done: false,
      result: null,
      fresh: true,
      rects: [],
    };
    this.local();
  },
  local() {
    const cur = this.cur;
    if (!cur || cur.lang === Lang.cur) return;
    cur.lang = Lang.cur;
    cur.text = tr(cur.src);
    cur.choices = cur.srcChoices && cur.srcChoices.map(tr);
    cur.shown = Math.min(cur.shown, cur.text.length);
  },
  update(dt) {
    const cur = this.cur;
    if (!cur || cur.done) return;
    this.local();
    if (cur.fresh) {
      cur.fresh = false;
      return;
    }
    cur.shown = Math.min(cur.text.length, cur.shown + dt * Settings.textCharsPerSecond());
    const full = cur.shown >= cur.text.length;
    if (cur.choices) {
      if (!full && confirmPressed()) {
        cur.shown = cur.text.length;
        return;
      }
      if (pressed('arrowup', 'w')) {
        cur.choice = (cur.choice + cur.choices.length - 1) % cur.choices.length;
        sfx('select');
      }
      if (pressed('arrowdown', 's')) {
        cur.choice = (cur.choice + 1) % cur.choices.length;
        sfx('select');
      }
      for (let i = 0; i < cur.choices.length; i++) {
        if (hit[String(i + 1)]) {
          cur.choice = i;
          cur.result = i;
        }
      }
      cur.rects.forEach((r, i) => {
        if (inBox(click, r.x, r.y, r.w, r.h)) {
          cur.choice = i;
          cur.result = i;
        }
      });
      if (cur.result == null && full && pressed('enter', ' ', 'e')) cur.result = cur.choice;
      if (cur.result != null) {
        cur.done = true;
        sfx('ui');
      }
    } else if (confirmPressed()) {
      if (!full) {
        cur.shown = cur.text.length;
      } else {
        cur.done = true;
        sfx('page');
      }
    }
  },
  render() {
    const cur = this.cur;
    if (!cur) return;
    this.local();
    const hasP = !!PORTRAIT[cur.speaker];
    const lines = wrap(cur.text, hasP ? 940 : 1100, 23, !cur.speaker);
    const choiceH = cur.choices ? cur.choices.length * 38 + 12 : 0;
    const h = Math.max(hasP ? 196 : 120, 78 + lines.length * 32 + choiceH);
    // in painted scenes the figures stand low, so the box sits at the top; in 3D the camera keeps them above it
    const isPaintedScene = Stage.active && !Stage.theatre;
    const y0 = isPaintedScene ? 24 : H - h - 24;
    panel(40, y0, 1200, h, 0.8);
    let textX = 80;
    if (hasP) {
      drawPortrait(cur.speaker, 60, y0 + 20, 156, cur.shown < cur.text.length || !!cur.choices);
      textX = 240;
    }
    if (cur.speaker) text(cur.speaker, textX, y0 + 34, 24, '#d9a441', 'left', true, '600');
    let left = Math.floor(cur.shown);
    const textY = y0 + (cur.speaker ? 72 : 46);
    lines.forEach((line, i) => {
      const part = line.slice(0, Math.max(0, left));
      left -= line.length + 1;
      if (part) {
        text(
          part,
          textX,
          textY + i * 32,
          23,
          cur.speaker ? '#f6e8cc' : '#ecdcbc',
          'left',
          !cur.speaker,
          '',
          false,
        );
      }
    });
    if (cur.choices && cur.shown >= cur.text.length) {
      cur.rects = [];
      const cy = textY + lines.length * 32 + 10;
      cur.choices.forEach((c, i) => {
        const y = cy + i * 38;
        const sel = i === cur.choice;
        ctx.font = font(21, true);
        const w = ctx.measureText(`${i + 1}.  ${c}`).width + 36;
        cur.rects.push({ x: textX - 10, y: y - 16, w, h: 32 });
        if (sel) {
          ctx.fillStyle = 'rgba(217,164,65,0.22)';
          ctx.beginPath();
          ctx.roundRect(textX - 10, y - 16, w, 32, 8);
          ctx.fill();
        }
        text(
          `${i + 1}.  ${c}`,
          textX + 8,
          y,
          21,
          sel ? '#ffe2a0' : '#d8c8a8',
          'left',
          true,
          '',
          false,
        );
      });
    } else if (cur.shown >= cur.text.length) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 250);
      ctx.globalAlpha = pulse;
      text('▸', 1210, y0 + h - 24, 22, '#d9a441');
      ctx.globalAlpha = 1;
    }
  },
};

/* Full-screen narration over a painted backdrop. */
export const Card = {
  cur: null,
  open(paras, bgKey) {
    this.cur = { paras, idx: 0, t: 0, bg: bgKey, fresh: true };
  },
  update(dt) {
    const cur = this.cur;
    if (!cur) return;
    cur.t += dt;
    if (cur.fresh) {
      cur.fresh = false;
      return;
    }
    if (confirmPressed() && cur.t > 0.35) {
      cur.idx++;
      cur.t = 0;
      sfx('page');
      if (cur.idx >= cur.paras.length) this.cur = null;
    }
  },
  render() {
    const cur = this.cur;
    if (!cur) return;
    if (cur.bg) {
      drawPlace(cur.bg);
    } else {
      ctx.fillStyle = '#140c08';
      ctx.fillRect(0, 0, W, H);
    }
    finishFrame();
    ctx.fillStyle = cur.bg ? 'rgba(12,7,4,0.55)' : 'rgba(12,7,4,0.2)';
    ctx.fillRect(0, 0, W, H);
    const p = cur.paras[cur.idx];
    const isTitle = typeof p === 'object';
    ctx.globalAlpha = Math.min(1, cur.t * 2.5);
    if (isTitle) {
      text(p.small || '', W / 2, H / 2 - 60, 26, '#d9a441', 'center', true);
      text(p.title, W / 2, H / 2, 56, '#f6e2b0', 'center', true, '600');
      if (p.sub) text(p.sub, W / 2, H / 2 + 60, 22, '#ecd9b6', 'center', true);
    } else {
      const lines = wrap(p, 900, 30, true);
      lines.forEach((line, i) =>
        text(line, W / 2, H / 2 - (lines.length - 1) * 22 + i * 44, 30, '#f6e8cc', 'center', true),
      );
    }
    ctx.globalAlpha = 1;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 300);
    ctx.globalAlpha = pulse;
    text(hintLine('Enter ▸'), W - 90, H - 44, 20, '#d9a441', 'center', true);
    ctx.globalAlpha = 1;
  },
};

/* The scenes of talk: the palace hall, the cave. Actors stand and walk on a line, in screen pixels. Options:
   fire [x, y], leaves (how many) and leafCol, scenery (names in SCENERY, view3d/sets/index.js), and for the painted
   version only, under(t) and overlay(t), which paint behind and in front of the actors. */
export const Stage = {
  active: false,
  bgKey: null,
  actors: [],
  fire: null,
  t: 0,
  leaves: [],
  theatre: null, // the SceneTheatre that shows the scene in 3D, or null when the browser has no 3D
  open(bgKey, actors, opts = {}) {
    this.active = true;
    this.bgKey = bgKey;
    this.fire = opts.fire || null;
    this.overlay = opts.overlay || null;
    this.under = opts.under || null;
    this.t = 0;
    this.leaves = makeLeaves(opts.leaves || 0);
    this.leafCol = opts.leafCol || '#e0893a';
    this.actors = actors.map(actor => {
      const fighter = makeFighter({
        name: actor.name,
        look: actor.look,
        x: actor.x,
        facing: actor.facing,
        scale: actor.scale,
        pose: actor.state || 'stand',
        state: actor.state || 'stand',
      });
      fighter.id = actor.id;
      fighter.base = actor.state || 'stand';
      fighter.alpha = actor.alpha == null ? 1 : actor.alpha;
      return fighter;
    });
    if (this.theatre) this.theatre.close();
    this.theatre = canShow3D() ? new SceneTheatre(bgKey, { ...opts, stage: this }) : null;
    this.showIn3D(0);
  },
  showIn3D(dt) {
    if (!this.theatre) return;
    const speaker = Dialog.cur ? Dialog.cur.speaker : null;
    this.theatre.play(this.actors, speaker, dt);
  },
  actor(id) {
    return this.actors.find(actor => actor.id === id);
  },
  close() {
    this.active = false;
    this.actors = [];
  },
  update(dt) {
    this.t += dt;
    const speaker = Dialog.cur && !Dialog.cur.done ? Dialog.cur.speaker : null;
    for (const a of this.actors) {
      if (a.walkTo != null) {
        const dx = a.walkTo - a.x;
        if (Math.abs(dx) < 3) {
          a.x = a.walkTo;
          a.walkTo = null;
          a.walking = false;
        } else {
          a.x += Math.sign(dx) * Math.min(Math.abs(dx), 110 * dt);
          a.walking = true;
          a.facing = Math.sign(dx);
        }
      }
      if (a.fadeTo != null) {
        a.alpha = lerp(a.alpha, a.fadeTo, 1 - Math.exp(-dt * 3));
      }
      const want = speaker === a.name && a.base === 'stand' ? 'talk' : a.base;
      if (a.state !== want) a.state = want;
      animate(a, dt);
    }
    updateLeaves(this.leaves, 0.6, dt, this.t);
    this.showIn3D(dt);
  },
  render() {
    if (this.theatre) {
      this.theatre.render();
      finishFrame();
      return;
    }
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
  open(verse) {
    this.cur = {
      v: verse,
      slot: 0,
      chosen: [],
      wrong: 0,
      msg: '',
      fresh: true,
      closed: false,
      done: false,
      rects: [],
      t: 0,
    };
  },
  update(dt) {
    const cur = this.cur;
    if (!cur) return;
    cur.t += dt;
    cur.wrong = Math.max(0, cur.wrong - dt);
    if (cur.fresh) {
      cur.fresh = false;
      return;
    }
    if (cur.done) {
      if (confirmPressed() && cur.t > 0.5) cur.closed = true;
      return;
    }
    const slot = cur.v.slots[cur.slot];
    let pick = null;
    for (let i = 0; i < slot.options.length; i++) if (hit[String(i + 1)]) pick = i;
    cur.rects.forEach((r, i) => {
      if (inBox(click, r.x, r.y, r.w, r.h)) pick = i;
    });
    if (pick == null) return;
    if (pick === slot.correct) {
      sfx('select');
      cur.chosen.push(slot.options[pick]);
      cur.slot++;
      cur.msg = '';
      if (cur.slot >= cur.v.slots.length) {
        cur.done = true;
        cur.t = 0;
        sfx('oath');
      }
    } else {
      sfx('wrong');
      cur.wrong = 0.4;
      cur.msg =
        slot.why || 'That line breaks the rhyme. In a shairi, all four lines end on one sound.';
    }
  },
  render() {
    const cur = this.cur;
    if (!cur) return;
    ctx.fillStyle = 'rgba(12,7,4,0.6)';
    ctx.fillRect(0, 0, W, H);
    const shakeX = cur.wrong > 0 ? Math.sin(cur.wrong * 60) * 6 : 0;
    const x0 = 150 + shakeX;
    const y0 = 70;
    const w = 980;
    const h = 580;
    ctx.fillStyle = '#e9dcbc';
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, 10);
    ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.5;
    ctx.drawImage(PAPER, x0, y0, w, h);
    ctx.restore();
    ctx.strokeStyle = '#8a5a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x0 + 10, y0 + 10, w - 20, h - 20, 6);
    ctx.stroke();
    text(cur.v.title, W / 2 + shakeX, y0 + 50, 30, '#5a2a14', 'center', true, '600', false);
    text(cur.v.sub, W / 2 + shakeX, y0 + 86, 18, '#7a5a3a', 'center', true, '', false);
    const lines = [...cur.v.lines, ...cur.chosen];
    for (let i = 0; i < 4; i++) {
      const y = y0 + 150 + i * 46;
      if (i < lines.length) {
        text(lines[i], W / 2 + shakeX, y, 23, '#2a1a10', 'center', true, '', false);
      } else {
        ctx.strokeStyle = 'rgba(90,60,30,0.4)';
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(x0 + 140, y + 8);
        ctx.lineTo(x0 + w - 140, y + 8);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (cur.done) {
      text(cur.v.reward, W / 2, y0 + 400, 21, '#5a2a14', 'center', true, '', false);
      text(hintLine('Enter ▸'), W / 2, y0 + h - 40, 20, '#8a5a2a', 'center', true, '', false);
      return;
    }
    const slot = cur.v.slots[cur.slot];
    text(
      choosePrompt(cur.v.lines.length + cur.slot + 1),
      W / 2 + shakeX,
      y0 + 360,
      18,
      '#7a5a3a',
      'center',
      true,
      '',
      false,
    );
    cur.rects = [];
    slot.options.forEach((o, i) => {
      const y = y0 + 400 + i * 42;
      ctx.font = font(20, true);
      const tw = ctx.measureText(`${i + 1}.  ${tr(o)}`).width + 30;
      const rx = W / 2 - tw / 2 + shakeX;
      cur.rects.push({ x: rx, y: y - 17, w: tw, h: 34 });
      ctx.fillStyle = 'rgba(138,90,42,0.12)';
      ctx.beginPath();
      ctx.roundRect(rx, y - 17, tw, 34, 8);
      ctx.fill();
      text(`${i + 1}.  ${tr(o)}`, W / 2 + shakeX, y, 20, '#3a2414', 'center', true, '', false);
    });
    if (cur.msg) {
      text(cur.msg, W / 2 + shakeX, y0 + h - 34, 17, '#9a2a1a', 'center', true, '', false);
    }
  },
};

export const Toast = {
  list: [],
  show(title, body) {
    this.list.push({ title, body, t: 0 });
  },
  update(dt) {
    if (this.list.length) {
      this.list[0].t += dt;
      if (this.list[0].t > 4) this.list.shift();
    }
  },
  render() {
    const toast = this.list[0];
    if (!toast) return;
    const a = Math.min(1, toast.t * 4, (4 - toast.t) * 3);
    ctx.globalAlpha = a;
    const lines = wrap(toast.body, 380, 17, true);
    const h = 54 + lines.length * 24;
    panel(W - 460, 24, 436, h, 0.75);
    text(toast.title, W - 440, 50, 20, '#d9a441', 'left', true, '600');
    lines.forEach((l, i) => text(l, W - 440, 80 + i * 24, 17, '#f0e2c6', 'left', true, '', false));
    ctx.globalAlpha = 1;
  },
};

export const Fade = {
  a: 0,
  target: 0,
  speed: 2,
  to(target, secs = 0.6) {
    this.target = target;
    this.speed = 1 / Math.max(0.01, secs);
  },
  done() {
    return this.a === this.target;
  },
  update(dt) {
    if (this.a < this.target) this.a = Math.min(this.target, this.a + dt * this.speed);
    else if (this.a > this.target) this.a = Math.max(this.target, this.a - dt * this.speed);
    fadeEffects(this.a); // no sound effects under a black screen
  },
  render() {
    if (this.a > 0) {
      ctx.fillStyle = `rgba(10,6,4,${this.a})`;
      ctx.fillRect(0, 0, W, H);
    }
  },
};

// the verse puzzle's instruction, naming what the player's hand is on: a keyboard, a pad or a finger
function choosePrompt(lineNumber) {
  if (lastInput.source === 'touch') return `Choose line ${lineNumber} (tap a line):`;
  const keys = lastInput.source === 'pad' ? 'A, B or X' : '1, 2 or 3';
  return `Choose line ${lineNumber} (press ${keys}, or click):`;
}

/* Overlays: the ledger (Q), the pause menu (Esc) and, opened from the pause menu, the settings (O). */
export const Overlay = {
  mode: null,
  confirmRestart: false,
  page: 1,
  open(mode) {
    this.mode = mode;
    this.confirmRestart = false;
    if (mode === 'ledger') this.page = CHAPTER.num;
  },
  update() {
    if (SavesScreen.active) {
      SavesScreen.update();
      // a loaded save has started the game: the pause menu is over
      if (SavesScreen.startedGame) this.mode = null;
      return;
    }
    if (this.mode === 'ledger') {
      // one page per chapter reached; A / D or the arrows turn the pages
      const last = Story.state.chapter || CHAPTER.num;
      if (pressed('arrowleft', 'a') && this.page > 1) {
        this.page--;
        sfx('select');
      } else if (pressed('arrowright', 'd') && this.page < last) {
        this.page++;
        sfx('select');
      } else if (pressed('q', 'escape', 'enter') || click) {
        this.mode = null;
      }
      return;
    }
    if (this.mode === 'settings') {
      if (pressed('m')) Music.toggle();
      if (SettingsMenu.update()) this.mode = 'pause';
      return;
    }
    if (this.mode === 'pause') {
      if (this.confirmRestart) {
        if (pressed('y')) {
          this.mode = null;
          Story.restart();
        } else if (pressed('n', 'escape')) {
          this.confirmRestart = false;
        }
        return;
      }
      if (pressed('escape', 'enter')) {
        this.mode = null;
      } else if (pressed('m')) {
        Music.toggle();
      } else if (pressed('g')) {
        Lang.toggle();
        sfx('select');
      } else if (pressed('r')) {
        this.confirmRestart = true;
      } else if (pressed('q')) {
        this.open('ledger');
      } else if (pressed('s')) {
        SavesScreen.open(null);
      } else if (pressed('o')) {
        this.mode = 'settings';
        SettingsMenu.open();
        sfx('select');
      }
    }
  },
  render() {
    if (!this.mode) return;
    if (SavesScreen.active) {
      SavesScreen.render();
      return;
    }
    ctx.fillStyle = 'rgba(10,6,4,0.65)';
    ctx.fillRect(0, 0, W, H);
    if (this.mode === 'ledger') {
      panel(240, 80, 800, 560, 0.85);
      const n = this.page;
      const chapter = Chapters.has(n) ? Chapters.list[n].CHAPTER : CHAPTER;
      const last = Story.state.chapter || CHAPTER.num;
      text('Oath ledger', W / 2, 126, 36, '#f6e2b0', 'center', true, '600');
      text(`${chapter.title}  ·  ${chapter.hero.name}`, W / 2, 166, 20, '#cdbb9c', 'center', true);
      // this chapter's entries; if they do not all fit, the latest ones
      const items = Story.chapterLedger(n).map(entry => ({
        e: entry,
        lines: wrap(entry.text, 640, 20, true),
      }));
      let room = 360;
      const shown = [];
      for (let i = items.length - 1; i >= 0; i--) {
        const h = items[i].lines.length * 26 + 14;
        if (h > room) break;
        room -= h;
        shown.unshift(items[i]);
      }
      if (!items.length) {
        text(
          n === CHAPTER.num
            ? 'Nothing yet. The story has only begun.'
            : 'Nothing was written in this chapter.',
          W / 2,
          300,
          22,
          '#e8d8b8',
          'center',
          true,
        );
      }
      if (shown.length < items.length) {
        text(
          `(${items.length - shown.length} earlier lines not shown)`,
          W / 2,
          200,
          15,
          '#a8987c',
          'center',
          true,
        );
      }
      let y = 226;
      for (const { e, lines } of shown) {
        text(
          e.kind === 'oath' ? '◆' : '•',
          300,
          y,
          20,
          e.kind === 'oath' ? '#d9a441' : '#cdbb9c',
          'center',
        );
        lines.forEach((l, i) => text(l, 330, y + i * 26, 20, '#f0e2c6', 'left', true, '', false));
        y += lines.length * 26 + 14;
      }
      const turn =
        last > 1
          ? `${n > 1 ? '◀ A' : '     '}   Chapter ${n} of ${last}   ${n < last ? 'D ▶' : '     '}      `
          : '';
      text(turn + hintLine('Q or Esc to close'), W / 2, 610, 17, '#d9a441', 'center', true);
      return;
    }
    if (this.mode === 'settings') SettingsMenu.render();
    else drawPauseMenu(this.confirmRestart);
  },
};
