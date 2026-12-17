/* Shared basics: canvas, maths, input, sound, music, text and panel helpers. */
import { tr } from './lang.js';
import { Settings } from './settings.js';

export const W = 1280;
export const H = 720;
export const GROUND = 590;
export const TAU = Math.PI * 2;
// The game draws into one canvas of its own. The React component <GameCanvas> puts it on the page.
export const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
canvas.tabIndex = 0;
export const ctx = canvas.getContext('2d');
export const INK = '#1c130e';
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const lerp = (from, to, t) => from + (to - from) * t;
export const rand = r => r[0] + Math.random() * (r[1] - r[0]);
export function rng(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- input ---------- */
export const down = {};
export const hit = {};
export let click = null;
export const BLOCK_DEFAULT = [' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'tab'];
// where the mouse is over the canvas (null until it moves there), for aiming
export let mouse = null;
const canvasPoint = event => {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - r.left) * W) / r.width,
    y: ((event.clientY - r.top) * H) / r.height,
  };
};
const onKeyDown = event => {
  lastInput.source = 'keyboard';
  const k = event.key.toLowerCase();
  if (BLOCK_DEFAULT.includes(k)) event.preventDefault();
  if (!down[k]) hit[k] = true;
  down[k] = true;
  audio();
};
const onKeyUp = event => {
  down[event.key.toLowerCase()] = false;
};
const onBlur = () => {
  for (const k in down) down[k] = false;
};
const onMouseDown = event => {
  lastInput.source = 'keyboard'; // the mouse and the keyboard share one set of hints
  click = canvasPoint(event);
  canvas.focus();
  audio();
};
const onMouseMove = event => {
  mouse = { ...canvasPoint(event), t: performance.now() };
};
/* The wheel counts as a key: one 'wheelup' or 'wheeldown' for every notch. A touchpad sends many small turns, so they
   are added up until they make a notch. */
const WHEEL_NOTCH = 60;
let wheelTurn = 0;
const onWheel = event => {
  if (Math.sign(event.deltaY) !== Math.sign(wheelTurn)) wheelTurn = 0;
  wheelTurn += event.deltaY;
  if (Math.abs(wheelTurn) < WHEEL_NOTCH) return;
  hit[wheelTurn > 0 ? 'wheeldown' : 'wheelup'] = true;
  wheelTurn = 0;
};
// start listening for keys and the mouse; returns a function that stops listening
export function bindInput() {
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('wheel', onWheel, { passive: true });
  return () => {
    removeEventListener('keydown', onKeyDown);
    removeEventListener('keyup', onKeyUp);
    removeEventListener('blur', onBlur);
    canvas.removeEventListener('mousedown', onMouseDown);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('wheel', onWheel);
    onBlur();
  };
}
// called after every frame: this frame's key presses and click have been handled
export function clearFrameInput() {
  for (const k in hit) delete hit[k];
  click = null;
}
export const pressed = (...keys) => keys.some(k => hit[k]);

/* ---------- virtual keys: other ways to play press the same keys ---------- */
/* A game controller (gamepad.js) or a touch screen (touch.js) presses and releases keys by name, as 'w' or ' ' (Space), and the
   rest of the game cannot tell them from the keyboard. lastInput.source says which of 'keyboard', 'pad' or 'touch' was
   used last, so that the hints on screen can name its buttons. */
export const lastInput = { source: 'keyboard' };
export function pressKey(key) {
  if (!down[key]) hit[key] = true;
  down[key] = true;
}
export function releaseKey(key) {
  down[key] = false;
}
// press a key again while it is held, for a menu that the stick runs down (the key was released a frame before)
export function repeatKey(key) {
  hit[key] = true;
}
// a tap on a touch screen is a click where the finger was (event: anything with clientX and clientY, in CSS pixels)
export function tapAt(event) {
  click = canvasPoint(event);
  audio();
}

/* A source other than the keyboard names its buttons in the hints. It registers: stickLabel (the word for the stick),
   labelFor(word, context), which gives a button's name for a key's name or null, and context(), which says where the
   player is ('map', 'menu', 'action', ...), since a button does different things in each. */
const hintSources = {};
export function registerHintSource(source, hints) {
  hintSources[source] = hints;
}
const STICK_KEYS = /\b(?:W A S D|WASD|A \/ D|A D|W \/ S)\b/g;
const SENTENCE_KEYS = /\b(?:Q or Esc|Enter|Esc|Space|Shift)\b/g;
// a line of hints is 'KEYS  what it does' parts, set apart by four spaces, or 'KEY: what it does'
const HINT_PART = /^(.{1,14}?)( {2}|: )(.+)$/;
function nameButtons(phrase, hints, context, onlyThese) {
  const withStick = phrase.replace(STICK_KEYS, hints.stickLabel);
  return withStick.replace(onlyThese || /\b[A-Za-z]+\b/g, word => {
    return hints.labelFor(word, context) || word;
  });
}
// the key caps of a row, as the buttons that do the same, each button once
export function hintCaps(names, context) {
  const hints = hintSources[lastInput.source];
  if (!hints) return names;
  // two or four direction keys together are the one stick
  const together = names.join(' ');
  if (names.length > 1 && together.search(STICK_KEYS) >= 0) return [hints.stickLabel];
  const buttons = names.map(name => nameButtons(name, hints, context));
  return buttons.filter((button, i) => button !== buttons[i - 1]);
}
// a text that names keys in words or in {braces}: with the keyboard as it is, otherwise with the buttons of the last source
export function hintLine(str, context) {
  const hints = hintSources[lastInput.source];
  if (!hints) return str;
  const where = context || hints.context();
  const parts = str.split(/( {4,})/).map(part => {
    const match = HINT_PART.exec(part);
    if (!match) return nameButtons(part, hints, where, SENTENCE_KEYS);
    return (
      nameButtons(match[1], hints, where) +
      match[2] +
      match[3].replace(STICK_KEYS, hints.stickLabel)
    );
  });
  return parts.join('');
}
export const confirmPressed = () => pressed('enter', ' ', 'e') || !!click;
export function inBox(point, x, y, w, h) {
  return !!point && point.x >= x && point.x <= x + w && point.y >= y && point.y <= y + h;
}

/* ---------- sound (synthesised, no files) ---------- */
export let audioCtx = null;
export let noiseBuffer = null;
export let masterGain = null;
export let musicGain = null;
export function audio() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const n = audioCtx.sampleRate;
      noiseBuffer = audioCtx.createBuffer(1, n, n);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < n; i++) samples[i] = Math.random() * 2 - 1;
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.5;
      masterGain.connect(audioCtx.destination);
      musicGain = audioCtx.createGain();
      musicGain.gain.value = Music.on ? 0.8 : 0; // 0.8 is music's share of the volume, 0 is muted
      musicGain.connect(masterGain);
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
export function envelope(gain, t, attack, peak, decay) {
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}
export function noise(t, dur, type, freq, resonance, peak, endFreq, dest) {
  const source = audioCtx.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t);
  if (endFreq) filter.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  filter.Q.value = resonance;
  const gain = audioCtx.createGain();
  envelope(gain, t, 0.005, peak, dur);
  source
    .connect(filter)
    .connect(gain)
    .connect(dest || masterGain);
  source.start(t);
  source.stop(t + dur + 0.05);
}
export function tone(t, freq, dur, type, peak, endFreq, dest) {
  const osc = audioCtx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  const gain = audioCtx.createGain();
  envelope(gain, t, 0.004, peak, dur);
  osc.connect(gain).connect(dest || masterGain);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}
export function sfx(sound) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime;
  switch (sound) {
    case 'swish':
      noise(t, 0.16, 'bandpass', 600, 1.2, 0.3, 2600);
      break;
    case 'clang':
      [1180, 1760, 2630, 3410].forEach((freq, i) =>
        tone(t, freq, 0.35 - i * 0.05, 'triangle', 0.12 / (i + 1)),
      );
      noise(t, 0.05, 'highpass', 3000, 0.7, 0.25);
      break;
    case 'parry':
      [1400, 2100, 3150, 4200].forEach((freq, i) =>
        tone(t, freq, 0.9 - i * 0.12, 'sine', 0.16 / (i + 1)),
      );
      noise(t, 0.08, 'highpass', 2500, 0.7, 0.35);
      tone(t, 90, 0.3, 'sine', 0.25, 45);
      break;
    case 'hit':
      tone(t, 140, 0.22, 'sine', 0.45, 50);
      noise(t, 0.12, 'lowpass', 900, 0.8, 0.4);
      break;
    case 'block':
      [700, 1050].forEach((freq, i) => tone(t, freq, 0.18, 'triangle', 0.1 / (i + 1)));
      noise(t, 0.05, 'bandpass', 1800, 1, 0.2);
      break;
    case 'wood':
      tone(t, 320, 0.12, 'triangle', 0.25, 200);
      noise(t, 0.06, 'bandpass', 900, 2, 0.3);
      break;
    case 'glint':
      tone(t, 2600, 0.12, 'sine', 0.06, 3400);
      break;
    case 'warn':
      tone(t, 180, 0.4, 'sawtooth', 0.06, 110);
      tone(t, 1900, 0.18, 'sine', 0.05, 1500);
      break;
    case 'dodge':
      noise(t, 0.14, 'lowpass', 600, 0.7, 0.22, 200);
      break;
    case 'break':
      tone(t, 220, 0.5, 'triangle', 0.2, 80);
      noise(t, 0.3, 'bandpass', 400, 0.6, 0.3, 120);
      break;
    case 'win':
      [392, 494, 587, 784].forEach((freq, i) => tone(t + i * 0.13, freq, 0.7, 'triangle', 0.12));
      break;
    case 'lose':
      [392, 330, 262].forEach((freq, i) => tone(t + i * 0.22, freq, 0.8, 'triangle', 0.12));
      break;
    case 'ui':
      tone(t, 880, 0.08, 'sine', 0.07);
      break;
    case 'select':
      tone(t, 660, 0.09, 'triangle', 0.08);
      break;
    case 'page':
      noise(t, 0.07, 'highpass', 2200, 0.5, 0.07);
      break;
    case 'hoof':
      noise(t, 0.05, 'lowpass', 360 + Math.random() * 80, 1, 0.16);
      break;
    case 'whistle': // two fingers: up, then long and down
      tone(t, 1500, 0.2, 'sine', 0.09, 2300);
      tone(t + 0.24, 2350, 0.5, 'sine', 0.1, 1350);
      break;
    case 'oath':
      [523, 659, 784, 1047].forEach((freq, i) => tone(t + i * 0.1, freq, 1.4, 'sine', 0.07));
      break;
    case 'wrong':
      tone(t, 240, 0.25, 'triangle', 0.1, 180);
      break;
    case 'coin':
      [2100, 2800].forEach((freq, i) => tone(t + i * 0.07, freq, 0.22, 'triangle', 0.06));
      tone(t + 0.14, 3300, 0.3, 'sine', 0.04);
      break;
  }
}

/* ---------- generative music: a drone and plucked notes in a mode ---------- */
export const MOODS = {
  calm: { root: 196, scale: [0, 2, 3, 5, 7, 8, 10, 12], gap: [0.7, 1.7], vol: 0.035 },
  court: { root: 220, scale: [0, 2, 4, 5, 7, 9, 12], gap: [0.8, 1.8], vol: 0.03 },
  wild: { root: 174.6, scale: [0, 1, 4, 5, 7, 8, 10, 12], gap: [0.9, 2.2], vol: 0.03 },
  tense: { root: 146.8, scale: [0, 1, 3, 6, 7, 8, 11], gap: [0.25, 0.7], vol: 0.032 },
  sad: { root: 164.8, scale: [0, 2, 3, 5, 7, 8, 10], gap: [1.3, 2.8], vol: 0.035 },
};
export const Music = {
  on: Settings.get('music'), // kept in the settings, so the choice outlasts the page
  mood: null,
  timer: 0,
  drone: null,
  droneGain: null,
  set(mood) {
    this.mood = mood;
    if (!audioCtx || !mood) return;
    if (!this.drone) {
      this.drone = audioCtx.createOscillator();
      this.drone.type = 'sine';
      this.droneGain = audioCtx.createGain();
      this.droneGain.gain.value = 0.0;
      this.drone.connect(this.droneGain).connect(musicGain);
      this.drone.start();
    }
    const t = audioCtx.currentTime;
    this.drone.frequency.setTargetAtTime(MOODS[mood].root / 2, t, 0.8);
    this.droneGain.gain.setTargetAtTime(this.on ? 0.03 : 0, t, 0.8);
  },
  toggle() {
    this.on = !this.on;
    Settings.set('music', this.on);
    if (musicGain) musicGain.gain.value = this.on ? 0.8 : 0;
  },
  update(dt) {
    if (!audioCtx || audioCtx.state !== 'running' || !this.mood) return;
    if (!this.drone) this.set(this.mood);
    this.timer -= dt;
    if (this.timer > 0) return;
    const mood = MOODS[this.mood];
    this.timer = rand(mood.gap);
    const f =
      mood.root *
      Math.pow(2, mood.scale[Math.floor(Math.random() * mood.scale.length)] / 12) *
      (Math.random() < 0.3 ? 2 : 1);
    const t = audioCtx.currentTime;
    tone(t, f, 1.8, 'triangle', mood.vol, null, musicGain);
    tone(t, f * 2, 0.6, 'sine', mood.vol * 0.3, null, musicGain);
    if (Math.random() < 0.22) {
      tone(t + 0.18, f * 1.5, 1.4, 'triangle', mood.vol * 0.6, null, musicGain);
    }
  },
};

/* ---------- text and panels ---------- */
// Georgia has no Georgian letters: the browser takes those from the next fonts in the list that have them
// (Sylfaen on Windows, Noto or Georgian MN on Mac, Android and iPhone)
export function font(size, italic = false, weight = '') {
  return `${italic ? 'italic ' : ''}${weight} ${size}px Georgia, Sylfaen, 'Noto Serif Georgian', 'Noto Sans Georgian', 'Georgian MN', 'DejaVu Serif', 'Times New Roman', serif`;
}
export function text(
  str,
  x,
  y,
  size,
  color,
  align = 'center',
  italic = false,
  weight = '',
  outline = true,
) {
  str = tr(str);
  ctx.font = font(size, italic, weight);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(18,10,6,0.85)';
    ctx.lineWidth = Math.max(3, size / 7);
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
/* ---------- key caps: the names of keys, upright in a small box, so that a key cannot be misread (in italic Georgia
   an L looks like an I). `size` is the size of the letters; a cap is never narrower than it is high. ---------- */
const CAP_GAP = 6; // pixels between two caps
function keyCapWidth(name, size) {
  ctx.font = font(size, false, '700');
  return Math.max(size + 10, ctx.measureText(name).width + 14);
}
// draws one cap with its left edge at x
function drawKeyCap(name, x, y, size) {
  const width = keyCapWidth(name, size);
  const height = size + 10;
  ctx.fillStyle = 'rgba(251,233,194,0.16)';
  ctx.strokeStyle = 'rgba(217,164,65,0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y - height / 2, width, height, 5);
  ctx.fill();
  ctx.stroke();
  text(name, x + width / 2, y + 1, size, '#fff4dc', 'center', false, '700', false);
}
// several caps side by side, starting at x
export function drawKeyCaps(names, x, y, size) {
  let left = x;
  for (const name of names) {
    drawKeyCap(name, left, y, size);
    left += keyCapWidth(name, size) + CAP_GAP;
  }
}
export function keyCapsWidth(names, size) {
  const widths = names.map(name => keyCapWidth(name, size) + CAP_GAP);
  return widths.reduce((sum, width) => sum + width, -CAP_GAP);
}
// {W} {A} {S} {D} is one stick for a pad, and each cap then names its button
function padCaps(str) {
  const hints = hintSources[lastInput.source];
  if (!hints) return str;
  const together = str.replace(/\{W\} \{A\} \{S\} \{D\}/g, '{WASD}');
  const context = hints.context();
  return together.replace(/\{([^}]+)\}/g, (cap, name) => `{${nameButtons(name, hints, context)}}`);
}
/* Italic text in which {L}, {Space} and the like are drawn as key caps. Centred on x; returns the total width. With
   draw false it only measures. */
export function keyText(str, x, y, size, color, draw = true) {
  const parts = padCaps(tr(String(str))).split(/\{([^}]+)\}/);
  const capSize = Math.round(size * 0.78);
  const widths = parts.map((part, i) => {
    if (i % 2) return keyCapWidth(part, capSize) + CAP_GAP;
    ctx.font = font(size, true);
    return ctx.measureText(part).width;
  });
  const total = widths.reduce((sum, width) => sum + width, 0);
  if (!draw) return total;
  let left = x - total / 2;
  parts.forEach((part, i) => {
    if (i % 2) drawKeyCap(part, left + CAP_GAP / 2, y, capSize);
    else if (part) text(part, left, y, size, color, 'left', true);
    left += widths[i];
  });
  return total;
}
export function wrap(str, maxW, size, italic = false) {
  ctx.font = font(size, italic);
  const out = [];
  for (const para of tr(String(str)).split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) {
        out.push(line);
        line = w;
      } else {
        line = t;
      }
    }
    out.push(line);
  }
  return out;
}
export function panel(x, y, w, h, alpha = 0.62, r = 18) {
  ctx.fillStyle = `rgba(18,10,6,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
}
export function brushBar(x, y, w, frac, color, thick = 12, rightToLeft = false) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(18,10,6,0.8)';
  ctx.lineWidth = thick + 6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(80,60,45,0.6)';
  ctx.lineWidth = thick;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.stroke();
  if (frac <= 0) return;
  ctx.strokeStyle = color;
  ctx.beginPath();
  if (rightToLeft) {
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w - w * frac, y);
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * frac, y);
  }
  ctx.stroke();
}
export function star(x, y, r, color, rotation = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = rotation + (i * Math.PI) / 4 - Math.PI / 2;
    const radius = i % 2 === 0 ? r : r * 0.38;
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
}
export function ell(layer, x, y, rx, ry) {
  layer.beginPath();
  layer.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  layer.fill();
}
