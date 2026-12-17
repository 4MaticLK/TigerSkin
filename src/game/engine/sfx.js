/* The sound effects: blades, blows, falls, hooves, footsteps, the bow and the menus. Every sound is made on the spot
   from noise, filters and short tones (Web Audio), with no sound files. The music is core.js's and is left alone.

   Effects go through their own volume (effectsBus) into core.js's master volume, so the "Sound effects" setting
   changes them without touching the music. M (Music.toggle) silences them as well, and they dip with a black fade, so
   nothing is heard under a black screen.

   Other code plays a sound with sfx(name) or sfx(name, options), through core.js:
     sfx('parry')                                  a blade meets a blade
     sfx('hoof', { pace: 0.8, depth: 0 })          pace 0 (walk) to 1 (gallop), depth of water in metres
   and the hero's footsteps with Footsteps.follow(steps, isCreeping) every frame.

   Each sound is a function (out, t, options): `out` says where it goes ({ context, noise, destination }) and t is
   when it starts, in the context's seconds. That way tools can also render every sound into an OfflineAudioContext to
   listen to them (renderSound below). Every sound varies a little in pitch and length each time it plays, so that a
   sound heard twenty times in a fight does not sound like a machine. */
import { Music, audioCtx, masterGain } from './core.js';
import { Settings } from './settings.js';

/* ---------- the effects' own volume ---------- */
const FULL_VOLUME = 1.3; // the bus gain at 100 %; at the default 70 % it is about the loudness effects always had
const LEVEL_EASE = 0.05; // seconds: how softly the bus follows a change, so it does not click

let effectsBus = null;
let fadeShare = 0; // how black the screen is, 0 to 1 (Fade in ui.js)

// the gain the effects should have now: the setting, M, and the fade
function effectsLevel() {
  if (!Music.on) return 0;
  const volume = Settings.get('effectsVolume') / 100;
  return volume * FULL_VOLUME * (1 - fadeShare);
}

// made once, the first time the player presses a key or clicks (core.js audio())
export function connectEffects() {
  effectsBus = audioCtx.createGain();
  effectsBus.gain.value = effectsLevel();
  effectsBus.connect(masterGain);
}

// after the setting, M or the fade has changed
export function refreshEffectsLevel() {
  if (!effectsBus) return;
  effectsBus.gain.setTargetAtTime(effectsLevel(), audioCtx.currentTime, LEVEL_EASE);
}

// Fade (ui.js) tells how black the screen is, every frame
export function fadeEffects(share) {
  if (share === fadeShare) return;
  fadeShare = share;
  refreshEffectsLevel();
}

/* ---------- building blocks ---------- */
// a second of white noise for each audio context, made the first time it is needed
const noiseBuffers = new WeakMap();
export function noiseFor(context) {
  if (!noiseBuffers.has(context)) {
    const length = context.sampleRate;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;
    noiseBuffers.set(context, buffer);
  }
  return noiseBuffers.get(context);
}

// a number near `base`: up to `share` of it more or less, at random
const vary = (base, share) => base * (1 + (Math.random() * 2 - 1) * share);

// a gain that swells in `attack` seconds to `peak` and dies away over `decay` seconds
function swell(out, t, attack, peak, decay) {
  const gain = out.context.createGain();
  // silent from the start too: a gain begins at 1, and a sound that starts a hair before t would click
  gain.gain.value = 0.0001;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return gain;
}

/* Filtered noise. filter: 'lowpass', 'highpass' or 'bandpass'; frequency (and endFrequency, to sweep to) in hertz;
   q the filter's sharpness; peak the loudest gain; attack and duration in seconds. */
function hiss(out, t, sound) {
  const {
    filter = 'bandpass',
    frequency,
    endFrequency,
    q = 1,
    peak,
    attack = 0.005,
    duration,
  } = sound;
  const source = out.context.createBufferSource();
  source.buffer = out.noise;
  // start somewhere in the second of noise, so two hisses are never the same
  const offset = Math.random() * 0.9;
  const shaping = out.context.createBiquadFilter();
  shaping.type = filter;
  shaping.frequency.setValueAtTime(frequency, t);
  if (endFrequency) shaping.frequency.exponentialRampToValueAtTime(endFrequency, t + duration);
  shaping.Q.value = q;
  const gain = swell(out, t, attack, peak, duration);
  source.connect(shaping).connect(gain).connect(out.destination);
  source.start(t, offset);
  source.stop(t + attack + duration + 0.05);
}

// a tone: wave 'sine', 'triangle', 'square' or 'sawtooth'; frequency (and endFrequency, to glide to) in hertz
function ring(out, t, sound) {
  const { wave = 'sine', frequency, endFrequency, peak, attack = 0.003, duration } = sound;
  const oscillator = out.context.createOscillator();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, t);
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, t + duration);
  const gain = swell(out, t, attack, peak, duration);
  oscillator.connect(gain).connect(out.destination);
  oscillator.start(t);
  oscillator.stop(t + attack + duration + 0.05);
}

// a dull blow that is felt more than heard: a falling low tone and some dark noise
function thud(out, t, { frequency, peak, duration }) {
  ring(out, t, { frequency, endFrequency: frequency * 0.45, peak, duration });
  hiss(out, t, {
    filter: 'lowpass',
    frequency: frequency * 5,
    endFrequency: frequency * 1.5,
    q: 0.7,
    peak: peak * 0.8,
    duration: duration * 0.7,
  });
}

/* Struck steel. A steel bar's overtones are not whole multiples of its note, and that is what makes it ring like
   metal rather than like a bell or a whistle; these are a free bar's. */
const STEEL_OVERTONES = [1, 2.76, 5.4, 8.93];
function steel(out, t, { frequency, peak, duration }) {
  STEEL_OVERTONES.forEach((overtone, i) => {
    ring(out, t, {
      frequency: frequency * overtone * vary(1, 0.01),
      peak: peak / (i + 1),
      duration: duration / (1 + i * 0.6),
    });
  });
}

/* ---------- the sounds ---------- */
// a blade cutting the air
function swish(out, t) {
  hiss(out, t, {
    frequency: vary(500, 0.15),
    endFrequency: vary(2300, 0.15),
    q: 1.4,
    peak: 0.4,
    attack: 0.05,
    duration: vary(0.13, 0.2),
  });
}

// blade on blade, met cleanly: a bright ring
function parry(out, t) {
  steel(out, t, { frequency: vary(1250, 0.06), peak: 0.07, duration: vary(0.7, 0.15) });
  hiss(out, t, { filter: 'highpass', frequency: 3000, q: 0.7, peak: 0.2, duration: 0.03 });
  thud(out, t, { frequency: vary(110, 0.1), peak: 0.1, duration: 0.12 });
}

// blade on blade, glancing off: duller and shorter than a parry
function clang(out, t) {
  steel(out, t, { frequency: vary(900, 0.08), peak: 0.09, duration: vary(0.35, 0.2) });
  hiss(out, t, { frequency: 2200, q: 1, peak: 0.25, duration: 0.04 });
}

// a blow stopped on a guard: the steel is held, so it hardly rings
function block(out, t) {
  steel(out, t, { frequency: vary(620, 0.08), peak: 0.05, duration: vary(0.12, 0.2) });
  hiss(out, t, { frequency: vary(1300, 0.1), q: 1, peak: 0.12, duration: 0.05 });
  thud(out, t, { frequency: vary(140, 0.1), peak: 0.16, duration: 0.1 });
}

// a cut that lands: a heavy dull blow and the tear of cloth
function hit(out, t) {
  thud(out, t, { frequency: vary(120, 0.12), peak: 0.32, duration: vary(0.16, 0.15) });
  hiss(out, t, {
    frequency: vary(1700, 0.15),
    endFrequency: 900,
    q: 0.8,
    peak: 0.06,
    duration: vary(0.06, 0.2),
  });
}

// a wooden practice sword or post
function wood(out, t) {
  ring(out, t, {
    wave: 'triangle',
    frequency: vary(320, 0.08),
    endFrequency: 200,
    peak: 0.22,
    duration: vary(0.11, 0.15),
  });
  hiss(out, t, { frequency: vary(900, 0.1), q: 2, peak: 0.25, duration: 0.05 });
}

// a dodge or a roll: the whoosh of a body and its clothes, and a foot that scuffs as it lands
function dodge(out, t) {
  hiss(out, t, {
    frequency: vary(330, 0.15),
    endFrequency: vary(1000, 0.15),
    q: 0.7,
    peak: 0.35,
    attack: 0.06,
    duration: vary(0.2, 0.15),
  });
  const landing = t + vary(0.19, 0.1);
  hiss(out, landing, { filter: 'lowpass', frequency: 500, q: 0.7, peak: 0.15, duration: 0.07 });
}

// a fighter falls or drops to his knees: two heavy thuds, a rustle and a scrape on the ground
function fall(out, t) {
  thud(out, t, { frequency: vary(85, 0.1), peak: 0.3, duration: 0.24 });
  thud(out, t + vary(0.15, 0.2), { frequency: vary(70, 0.1), peak: 0.22, duration: 0.3 });
  hiss(out, t, { frequency: 900, q: 0.6, peak: 0.04, attack: 0.03, duration: 0.3 });
  hiss(out, t + 0.2, {
    filter: 'lowpass',
    frequency: 1200,
    endFrequency: 400,
    peak: 0.05,
    duration: 0.25,
  });
}

/* A hoof comes down. pace: 0 at a walk to 1 at a gallop (heavier and brighter the faster), depth: metres of water.
   The hooves come in a gait's own rhythm (gaits.js), so only the sound of one is made here. */
function hoof(out, t, { pace = 0.5, depth = 0 } = {}) {
  if (depth > 0.05) {
    hiss(out, t, {
      frequency: vary(800, 0.2),
      endFrequency: vary(2400, 0.2),
      q: 0.9,
      peak: 0.15 + 0.1 * pace,
      duration: vary(0.12, 0.2),
    });
    return;
  }
  const weight = 0.1 + 0.14 * pace;
  thud(out, t, { frequency: vary(95, 0.12), peak: weight, duration: vary(0.07, 0.2) });
  hiss(out, t, {
    frequency: vary(1800 + 900 * pace, 0.15),
    q: 1.5,
    peak: weight * 0.25,
    duration: 0.015,
  });
}

// the spurred horse blows out through its nostrils: a breathy rush that flutters
function snort(out, t) {
  const duration = vary(0.32, 0.15);
  const flutter = out.context.createGain();
  flutter.gain.value = 0.6;
  const lips = out.context.createOscillator();
  lips.frequency.value = vary(24, 0.15); // the nostrils flap this many times a second
  const depth = out.context.createGain();
  depth.gain.value = 0.4;
  lips.connect(depth).connect(flutter.gain);
  lips.start(t);
  lips.stop(t + duration + 0.1);
  hiss({ ...out, destination: flutter }, t, {
    frequency: vary(750, 0.1),
    endFrequency: 380,
    q: 1.8,
    peak: 0.8,
    attack: 0.03,
    duration,
  });
  flutter.connect(out.destination);
}

// a horse leaps: the hind hooves push off hard, and the rider's clothes rush with it
function leap(out, t) {
  thud(out, t, { frequency: vary(80, 0.1), peak: 0.18, duration: 0.1 });
  thud(out, t + 0.05, { frequency: vary(90, 0.1), peak: 0.15, duration: 0.09 });
  hiss(out, t + 0.04, {
    frequency: 400,
    endFrequency: 1100,
    q: 0.7,
    peak: 0.07,
    attack: 0.08,
    duration: 0.3,
  });
}

// and lands: the forehooves, then the hind ones, and the tack shaken on its back
function landing(out, t) {
  [0, 0.04, 0.11, 0.15].forEach((delay, i) => {
    const frequency = vary(i < 2 ? 75 : 85, 0.1);
    thud(out, t + vary(delay, 0.1), { frequency, peak: 0.2, duration: 0.13 });
  });
  hiss(out, t + 0.03, { filter: 'highpass', frequency: 3500, q: 0.8, peak: 0.025, duration: 0.18 });
}

// a foot on earth; a creeping foot is set down slowly and lightly
function step(out, t, { isCreeping = false } = {}) {
  const loudness = isCreeping ? 0.45 : 1;
  hiss(out, t, {
    filter: 'lowpass',
    frequency: vary(380, 0.2),
    q: 0.7,
    peak: 0.35 * loudness,
    attack: isCreeping ? 0.025 : 0.006,
    duration: vary(0.06, 0.2),
  });
  hiss(out, t + 0.01, {
    frequency: vary(2600, 0.2),
    q: 0.9,
    peak: 0.06 * loudness,
    duration: 0.025,
  });
}

// a bowstring let go: its snap, its low thrum, and the arrow hissing away
function bowstring(out, t) {
  hiss(out, t, { frequency: vary(1500, 0.1), q: 3, peak: 0.15, duration: 0.025 });
  ring(out, t, {
    wave: 'triangle',
    frequency: vary(170, 0.08),
    endFrequency: 140,
    peak: 0.12,
    duration: vary(0.18, 0.15),
  });
  hiss(out, t + 0.02, {
    frequency: 2200,
    endFrequency: 900,
    q: 1.2,
    peak: 0.08,
    attack: 0.04,
    duration: 0.3,
  });
}

// an arrow strikes home: a short thunk, and the shaft quivers
function arrowHit(out, t) {
  hiss(out, t, { frequency: vary(650, 0.12), q: 3, peak: 0.2, duration: 0.04 });
  thud(out, t, { frequency: vary(190, 0.1), peak: 0.13, duration: 0.08 });
  ring(out, t + 0.01, { wave: 'triangle', frequency: vary(380, 0.1), peak: 0.025, duration: 0.14 });
}

// a quiet tick for a choice in a menu
function select(out, t) {
  ring(out, t, { frequency: vary(1700, 0.04), peak: 0.03, duration: 0.025 });
  hiss(out, t, { filter: 'highpass', frequency: 4000, q: 0.7, peak: 0.025, duration: 0.012 });
}

// the same tick, a little lower, for confirming
function ui(out, t) {
  ring(out, t, { frequency: vary(1200, 0.04), peak: 0.035, duration: 0.035 });
  hiss(out, t, { filter: 'highpass', frequency: 3500, q: 0.7, peak: 0.025, duration: 0.015 });
}

/* The cues below are the game's older signals (a warning, a win, a coin). They are kept as they always sounded, only
   sent through the effects' volume. */
function glint(out, t) {
  ring(out, t, { frequency: 2600, endFrequency: 3400, peak: 0.06, duration: 0.12 });
}

function warn(out, t) {
  ring(out, t, { wave: 'sawtooth', frequency: 180, endFrequency: 110, peak: 0.06, duration: 0.4 });
  ring(out, t, { frequency: 1900, endFrequency: 1500, peak: 0.05, duration: 0.18 });
}

function guardBreak(out, t) {
  ring(out, t, { wave: 'triangle', frequency: 220, endFrequency: 80, peak: 0.2, duration: 0.5 });
  hiss(out, t, { frequency: 400, endFrequency: 120, q: 0.6, peak: 0.3, duration: 0.3 });
}

function win(out, t) {
  [392, 494, 587, 784].forEach((frequency, i) => {
    ring(out, t + i * 0.13, { wave: 'triangle', frequency, peak: 0.12, duration: 0.7 });
  });
}

function lose(out, t) {
  [392, 330, 262].forEach((frequency, i) => {
    ring(out, t + i * 0.22, { wave: 'triangle', frequency, peak: 0.12, duration: 0.8 });
  });
}

function page(out, t) {
  hiss(out, t, { filter: 'highpass', frequency: 2200, q: 0.5, peak: 0.07, duration: 0.07 });
}

// two fingers: up, then long and down
function whistle(out, t) {
  ring(out, t, { frequency: 1500, endFrequency: 2300, peak: 0.09, duration: 0.2 });
  ring(out, t + 0.24, { frequency: 2350, endFrequency: 1350, peak: 0.1, duration: 0.5 });
}

function oath(out, t) {
  [523, 659, 784, 1047].forEach((frequency, i) => {
    ring(out, t + i * 0.1, { frequency, peak: 0.07, duration: 1.4 });
  });
}

function wrong(out, t) {
  ring(out, t, { wave: 'triangle', frequency: 240, endFrequency: 180, peak: 0.1, duration: 0.25 });
}

function coin(out, t) {
  [2100, 2800].forEach((frequency, i) => {
    ring(out, t + i * 0.07, { wave: 'triangle', frequency, peak: 0.06, duration: 0.22 });
  });
  ring(out, t + 0.14, { frequency: 3300, peak: 0.04, duration: 0.3 });
}

// every sound by the name other code plays it by
export const SOUNDS = {
  swish,
  parry,
  clang,
  block,
  hit,
  wood,
  dodge,
  fall,
  hoof,
  snort,
  leap,
  landing,
  step,
  bowstring,
  arrowHit,
  select,
  ui,
  glint,
  warn,
  break: guardBreak,
  win,
  lose,
  page,
  whistle,
  oath,
  wrong,
  coin,
};

/* ---------- playing them ---------- */
// play a sound now. Nothing is heard before the first key or click has woken the sound, or while it is silenced.
export function sfx(name, options) {
  if (!audioCtx || audioCtx.state !== 'running' || !effectsBus) return;
  if (effectsLevel() === 0) return;
  const out = { context: audioCtx, noise: noiseFor(audioCtx), destination: effectsBus };
  SOUNDS[name](out, audioCtx.currentTime, options);
}

// put a sound into any audio context (an OfflineAudioContext, to render it to a file), at t seconds
export function renderSound(context, destination, name, t, options) {
  const out = { context, noise: noiseFor(context), destination };
  SOUNDS[name](out, t, options);
}

/* The hero's footsteps on foot. Give follow() the steps he has taken so far (any running count that goes up by one a
   step, such as two a stride of paces.js) every frame, and it sounds a foot each time the count passes a whole
   number, in time with his legs. */
const MOST_STEPS_IN_A_FRAME = 2; // more than this is a jump (a new region, a scene): start counting again
export const Footsteps = {
  last: null, // the whole steps counted so far, or null before the first frame
  follow(steps, isCreeping) {
    if (!Number.isFinite(steps)) return; // no figure yet to count the steps of
    const whole = Math.floor(steps);
    const isJump = this.last === null || Math.abs(whole - this.last) > MOST_STEPS_IN_A_FRAME;
    if (!isJump && whole !== this.last) sfx('step', { isCreeping });
    this.last = whole;
  },
};
