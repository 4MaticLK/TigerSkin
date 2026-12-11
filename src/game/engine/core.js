/* Shared basics: canvas, maths, input, sound, music, text and panel helpers. */
import { tr } from './lang.js';

export const W = 1280, H = 720, GROUND = 590, TAU = Math.PI * 2;
// The game draws into one canvas of its own. The React component <GameCanvas> puts it on the page.
export const cv = document.createElement('canvas');
cv.width = W; cv.height = H; cv.tabIndex = 0;
export const ctx = cv.getContext('2d');
export const INK = '#1c130e';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = r => r[0] + Math.random() * (r[1] - r[0]);
export function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ---------- input ---------- */
export const down = {}, hit = {};
export let click = null;
export const BLOCK_DEFAULT = [' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'tab'];
// where the mouse is over the canvas (null until it moves there), for aiming
export let mouse = null;
const canvasPoint = e => {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
};
const onKeyDown = e => {
  const k = e.key.toLowerCase();
  if (BLOCK_DEFAULT.includes(k)) e.preventDefault();
  if (!down[k]) hit[k] = true;
  down[k] = true;
  audio();
};
const onKeyUp = e => { down[e.key.toLowerCase()] = false; };
const onBlur = () => { for (const k in down) down[k] = false; };
const onMouseDown = e => { click = canvasPoint(e); cv.focus(); audio(); };
const onMouseMove = e => { mouse = { ...canvasPoint(e), t: performance.now() }; };
// start listening for keys and the mouse; returns a function that stops listening
export function bindInput() {
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('blur', onBlur);
  cv.addEventListener('mousedown', onMouseDown);
  cv.addEventListener('mousemove', onMouseMove);
  return () => {
    removeEventListener('keydown', onKeyDown);
    removeEventListener('keyup', onKeyUp);
    removeEventListener('blur', onBlur);
    cv.removeEventListener('mousedown', onMouseDown);
    cv.removeEventListener('mousemove', onMouseMove);
    onBlur();
  };
}
// called after every frame: this frame's key presses and click have been handled
export function clearFrameInput() {
  for (const k in hit) delete hit[k];
  click = null;
}
export const pressed = (...ks) => ks.some(k => hit[k]);
export const confirmPressed = () => pressed('enter', ' ', 'e') || !!click;
export function inBox(pt, x, y, w, h) { return !!pt && pt.x >= x && pt.x <= x + w && pt.y >= y && pt.y <= y + h; }

/* ---------- sound (synthesised, no files) ---------- */
export let AC = null, NB = null, MG = null, MUS = null;
export function audio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      const n = AC.sampleRate;
      NB = AC.createBuffer(1, n, n);
      const d = NB.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      MG = AC.createGain(); MG.gain.value = 0.5; MG.connect(AC.destination);
      MUS = AC.createGain(); MUS.gain.value = 0.8; MUS.connect(MG);
    } catch (e) { AC = null; }
  }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
export function env(g, t, a, peak, dec) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}
export function noise(t, dur, type, f, q, peak, f2, out) {
  const s = AC.createBufferSource(); s.buffer = NB;
  const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  fl.Q.value = q;
  const g = AC.createGain(); env(g, t, 0.005, peak, dur);
  s.connect(fl).connect(g).connect(out || MG); s.start(t); s.stop(t + dur + 0.05);
}
export function tone(t, freq, dur, type, peak, f2, out) {
  const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = AC.createGain(); env(g, t, 0.004, peak, dur);
  o.connect(g).connect(out || MG); o.start(t); o.stop(t + dur + 0.05);
}
export function sfx(k) {
  if (!AC || AC.state !== 'running') return;
  const t = AC.currentTime;
  switch (k) {
    case 'swish': noise(t, 0.16, 'bandpass', 600, 1.2, 0.3, 2600); break;
    case 'clang': [1180, 1760, 2630, 3410].forEach((f, i) => tone(t, f, 0.35 - i * 0.05, 'triangle', 0.12 / (i + 1))); noise(t, 0.05, 'highpass', 3000, 0.7, 0.25); break;
    case 'parry': [1400, 2100, 3150, 4200].forEach((f, i) => tone(t, f, 0.9 - i * 0.12, 'sine', 0.16 / (i + 1))); noise(t, 0.08, 'highpass', 2500, 0.7, 0.35); tone(t, 90, 0.3, 'sine', 0.25, 45); break;
    case 'hit': tone(t, 140, 0.22, 'sine', 0.45, 50); noise(t, 0.12, 'lowpass', 900, 0.8, 0.4); break;
    case 'block': [700, 1050].forEach((f, i) => tone(t, f, 0.18, 'triangle', 0.1 / (i + 1))); noise(t, 0.05, 'bandpass', 1800, 1, 0.2); break;
    case 'wood': tone(t, 320, 0.12, 'triangle', 0.25, 200); noise(t, 0.06, 'bandpass', 900, 2, 0.3); break;
    case 'glint': tone(t, 2600, 0.12, 'sine', 0.06, 3400); break;
    case 'warn': tone(t, 180, 0.4, 'sawtooth', 0.06, 110); tone(t, 1900, 0.18, 'sine', 0.05, 1500); break;
    case 'dodge': noise(t, 0.14, 'lowpass', 600, 0.7, 0.22, 200); break;
    case 'break': tone(t, 220, 0.5, 'triangle', 0.2, 80); noise(t, 0.3, 'bandpass', 400, 0.6, 0.3, 120); break;
    case 'win': [392, 494, 587, 784].forEach((f, i) => tone(t + i * 0.13, f, 0.7, 'triangle', 0.12)); break;
    case 'lose': [392, 330, 262].forEach((f, i) => tone(t + i * 0.22, f, 0.8, 'triangle', 0.12)); break;
    case 'ui': tone(t, 880, 0.08, 'sine', 0.07); break;
    case 'select': tone(t, 660, 0.09, 'triangle', 0.08); break;
    case 'page': noise(t, 0.07, 'highpass', 2200, 0.5, 0.07); break;
    case 'hoof': noise(t, 0.05, 'lowpass', 360 + Math.random() * 80, 1, 0.16); break;
    case 'oath': [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.1, f, 1.4, 'sine', 0.07)); break;
    case 'wrong': tone(t, 240, 0.25, 'triangle', 0.1, 180); break;
    case 'coin': [2100, 2800].forEach((f, i) => tone(t + i * 0.07, f, 0.22, 'triangle', 0.06)); tone(t + 0.14, 3300, 0.3, 'sine', 0.04); break;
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
  on: true, mood: null, timer: 0, drone: null, droneGain: null,
  set(m) {
    this.mood = m;
    if (!AC || !m) return;
    if (!this.drone) {
      this.drone = AC.createOscillator(); this.drone.type = 'sine';
      this.droneGain = AC.createGain(); this.droneGain.gain.value = 0.0;
      this.drone.connect(this.droneGain).connect(MUS); this.drone.start();
    }
    const t = AC.currentTime;
    this.drone.frequency.setTargetAtTime(MOODS[m].root / 2, t, 0.8);
    this.droneGain.gain.setTargetAtTime(this.on ? 0.03 : 0, t, 0.8);
  },
  toggle() {
    this.on = !this.on;
    if (MUS) MUS.gain.value = this.on ? 0.8 : 0;
  },
  update(dt) {
    if (!AC || AC.state !== 'running' || !this.mood) return;
    if (!this.drone) this.set(this.mood);
    this.timer -= dt;
    if (this.timer > 0) return;
    const M = MOODS[this.mood];
    this.timer = rand(M.gap);
    const f = M.root * Math.pow(2, M.scale[Math.floor(Math.random() * M.scale.length)] / 12) * (Math.random() < 0.3 ? 2 : 1);
    const t = AC.currentTime;
    tone(t, f, 1.8, 'triangle', M.vol, null, MUS); tone(t, f * 2, 0.6, 'sine', M.vol * 0.3, null, MUS);
    if (Math.random() < 0.22) tone(t + 0.18, f * 1.5, 1.4, 'triangle', M.vol * 0.6, null, MUS);
  },
};

/* ---------- text and panels ---------- */
// Georgia has no Georgian letters: the browser takes those from the next fonts in the list that have them
// (Sylfaen on Windows, Noto or Georgian MN on Mac, Android and iPhone)
export function font(size, italic = false, weight = '') { return `${italic ? 'italic ' : ''}${weight} ${size}px Georgia, Sylfaen, 'Noto Serif Georgian', 'Noto Sans Georgian', 'Georgian MN', 'DejaVu Serif', 'Times New Roman', serif`; }
export function text(str, x, y, size, col, align = 'center', italic = false, weight = '', outline = true) {
  str = tr(str);
  ctx.font = font(size, italic, weight);
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (outline) { ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(18,10,6,0.85)'; ctx.lineWidth = Math.max(3, size / 7); ctx.strokeText(str, x, y); }
  ctx.fillStyle = col; ctx.fillText(str, x, y);
}
/* Italic text in which {L}, {Space} and the like are drawn as upright key caps, so a key name cannot be misread
   (in italic Georgia an L looks like an I). Centred on x; returns the total width. With draw false it only measures. */
export function keyText(str, x, y, size, col, draw = true) {
  const parts = tr(String(str)).split(/\{([^}]+)\}/), ks = Math.round(size * 0.78), pad = 7;
  const widths = parts.map((s, i) => { ctx.font = i % 2 ? font(ks, false, '700') : font(size, true); return ctx.measureText(s).width + (i % 2 ? pad * 2 + 6 : 0); });
  const total = widths.reduce((a, b) => a + b, 0);
  if (!draw) return total;
  let cx = x - total / 2;
  parts.forEach((s, i) => {
    if (i % 2) {
      const bw = widths[i] - 6, bh = ks + 10;
      ctx.fillStyle = 'rgba(251,233,194,0.16)'; ctx.strokeStyle = 'rgba(217,164,65,0.9)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(cx + 3, y - bh / 2, bw, bh, 5); ctx.fill(); ctx.stroke();
      text(s, cx + 3 + bw / 2, y + 1, ks, '#fff4dc', 'center', false, '700', false);
    } else if (s) text(s, cx, y, size, col, 'left', true);
    cx += widths[i];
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
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}
export function panel(x, y, w, h, a = 0.62, r = 18) {
  ctx.fillStyle = `rgba(18,10,6,${a})`; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.6)'; ctx.lineWidth = 2; ctx.stroke();
}
export function brushBar(x, y, w, frac, col, thick = 12, rtl = false) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(18,10,6,0.8)'; ctx.lineWidth = thick + 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  ctx.strokeStyle = 'rgba(80,60,45,0.6)'; ctx.lineWidth = thick; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  if (frac <= 0) return;
  ctx.strokeStyle = col; ctx.beginPath();
  if (rtl) { ctx.moveTo(x + w, y); ctx.lineTo(x + w - w * frac, y); } else { ctx.moveTo(x, y); ctx.lineTo(x + w * frac, y); }
  ctx.stroke();
}
export function star(x, y, r, col, rot = 0) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + i * Math.PI / 4 - Math.PI / 2, rr = i % 2 === 0 ? r : r * 0.38;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill();
}
export function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); g.fill(); }
