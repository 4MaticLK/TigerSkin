import { GROUND, INK, TAU, clamp, ctx, ell, lerp } from './core.js';
/* Side-view characters: poses, looks, and the painted figure. Used by duels, stage scenes and portraits.
   Angles are radians from straight down; positive = toward the facing direction.
   lean = torso tilt. f/b = front/back leg (T thigh, S shin). s/o = near/far arm (U upper, F fore). sw = sword.

   Costume follows the 1646 Tavakarashvili manuscript of the poem and Zichy's 1881 drawings: long belted coats,
   wide trousers and coloured boots, wrapped turbans with a feather, veils for the women, curved sabres.
   Look fields (all optional): cloth/clothDark/trim (coat), leg/legDark (trousers), coat (coat length: 0 = a tunic to
   the knee, 1 = to the ankle), sash, boots, hat ('turban', 'panther', 'helm', 'cap', 'scarf', 'veil'), turban, plume,
   veil, spots (a panther-skin pattern on the coat), moustache, beard, crown, cape, dress, longHair, straight (a straight
   blade; metal blades are curved sabres otherwise), wood, mace (an iron mace in place of a sword), noSword.
   Gear (kit.js) may add: mail, quilt (a padded coat's stitching), hilt (the sword's guard and pommel), bladeW (a broader
   blade), watered (the ripples of watered steel).
   Tariel's own: pelt (the panther's hide over his shoulders, with its head: { fur, furDark, belly, spots }), broad (how
   broad the chest is, 1 for other men), bareArms (a tunic without sleeves), wraps (the colour of the cloth wound round
   bare forearms and the shins), wildHair (long, loose and uncut).
   Tinatin's own: mantle (an ermine mantle to the floor with a short cape of the same fur: { fur, tips, clasp }) and
   circlet (a thin gold band in place of a crown; the colour of its one stone).
   Nestan's own: veilHem (a veil longer than the waist: how high its hem is, in metres above the ground in 3D; here only
   whether it is long), braids (two long braids in front of the shoulders; the colour of their ties) and pearls (strings of
   pearls across the brow and on the breast; their colour).
   A look with beast: 'lion' or 'panther' is drawn as a great cat instead (see drawBeast). */

export const POSES = {
  guardHigh: {
    lean: 0.05,
    fT: 0.42,
    fS: 0.05,
    bT: -0.32,
    bS: -0.25,
    sU: 0.75,
    sF: 2.0,
    sw: 2.55,
    oU: 0.35,
    oF: 1.1,
  },
  guardLow: {
    lean: 0.12,
    fT: 0.5,
    fS: 0.0,
    bT: -0.38,
    bS: -0.35,
    sU: 0.55,
    sF: 1.15,
    sw: 1.25,
    oU: 0.3,
    oF: 0.9,
  },
  windHigh: {
    lean: -0.18,
    fT: 0.3,
    fS: 0.1,
    bT: -0.4,
    bS: -0.35,
    sU: 2.7,
    sF: 3.1,
    sw: 3.7,
    oU: 0.9,
    oF: 1.6,
  },
  strikeHigh: {
    lean: 0.32,
    fT: 0.75,
    fS: 0.05,
    bT: -0.55,
    bS: -0.5,
    sU: 1.7,
    sF: 1.5,
    sw: 1.15,
    oU: -0.4,
    oF: -0.2,
  },
  windLow: {
    lean: -0.12,
    fT: 0.4,
    fS: 0.15,
    bT: -0.45,
    bS: -0.45,
    sU: -0.5,
    sF: -0.4,
    sw: -1.0,
    oU: 0.8,
    oF: 1.4,
  },
  strikeLow: {
    lean: 0.38,
    fT: 0.9,
    fS: 0.1,
    bT: -0.6,
    bS: -0.7,
    sU: 1.35,
    sF: 1.45,
    sw: 1.7,
    oU: -0.5,
    oF: -0.3,
  },
  parry: {
    lean: -0.05,
    fT: 0.4,
    fS: 0.05,
    bT: -0.4,
    bS: -0.3,
    sU: 1.1,
    sF: 2.4,
    sw: 3.05,
    oU: 0.6,
    oF: 1.7,
  },
  hurt: {
    lean: -0.3,
    fT: 0.25,
    fS: 0.2,
    bT: -0.45,
    bS: -0.3,
    sU: 0.3,
    sF: 0.6,
    sw: 0.5,
    oU: -0.6,
    oF: -0.3,
  },
  stagger: {
    lean: -0.45,
    fT: 0.15,
    fS: 0.25,
    bT: -0.55,
    bS: -0.4,
    sU: -0.6,
    sF: -0.4,
    sw: -0.6,
    oU: -0.9,
    oF: -0.5,
  },
  dodge: {
    lean: 0.15,
    fT: 0.65,
    fS: 0.0,
    bT: -0.25,
    bS: -0.7,
    sU: 0.5,
    sF: 1.0,
    sw: 1.0,
    oU: 0.4,
    oF: 1.2,
  },
  kneel: {
    lean: 0.35,
    fT: 1.4,
    fS: 0.0,
    bT: -0.1,
    bS: -1.6,
    sU: 0.2,
    sF: 0.4,
    sw: 0.15,
    oU: 0.9,
    oF: 1.9,
  },
  broken: {
    lean: 0.3,
    fT: 0.5,
    fS: 0.1,
    bT: -0.3,
    bS: -0.5,
    sU: 0.1,
    sF: 0.2,
    sw: 0.1,
    oU: 0.2,
    oF: 0.3,
  },
  stand: {
    lean: 0.0,
    fT: 0.14,
    fS: 0.02,
    bT: -0.12,
    bS: -0.06,
    sU: 0.12,
    sF: 0.22,
    sw: 0.12,
    oU: -0.08,
    oF: 0.1,
  },
  gesture: {
    lean: 0.04,
    fT: 0.16,
    fS: 0.02,
    bT: -0.12,
    bS: -0.06,
    sU: 0.75,
    sF: 1.35,
    sw: 1.2,
    oU: -0.05,
    oF: 0.15,
  },
  heart: {
    lean: 0.06,
    fT: 0.14,
    fS: 0.02,
    bT: -0.12,
    bS: -0.06,
    sU: 0.35,
    sF: 2.6,
    sw: 2.6,
    oU: -0.08,
    oF: 0.1,
  },
  grief: {
    lean: 0.45,
    fT: 0.3,
    fS: 0.0,
    bT: -0.15,
    bS: -0.2,
    sU: 0.9,
    sF: 2.9,
    sw: 0.2,
    oU: 0.8,
    oF: 2.8,
  },
};
export const POSE_KEYS = Object.keys(POSES.guardHigh);

export const LOOK = {
  // the 1646 manuscript: a saffron coat over violet trousers, a white turban with a feather; Zichy gives him a moustache
  avtandil: {
    cloth: '#d6a12e',
    clothDark: '#a5761c',
    trim: '#8e2b22',
    leg: '#6a4a8a',
    legDark: '#4a3266',
    skin: '#d9a27a',
    hair: '#2a1a12',
    sash: '#8e2b22',
    boots: '#c4521f',
    coat: 0.3,
    hat: 'turban',
    turban: '#f2ead8',
    plume: '#f8f4ec',
    moustache: true,
    blade: '#d8dde2',
    horse: '#8a5a32',
  },
  /* Avtandil at Rostevan's court (Chapters 1, 3 and 7), after the player's sketches: a red coat embroidered with gold
     (view3d/embroidery.js), red trousers and dark boots, and his wavy hair bare. He travels and fights in the saffron
     coat and turban above, which his gear changes; this is only for the scenes in the palace. */
  avtandilCourt: {
    cloth: '#b0262c',
    clothDark: '#781a1e',
    trim: '#e3b85a',
    embroidery: '#e0b04e',
    leg: '#8e2026',
    legDark: '#5e151a',
    skin: '#d9a27a',
    hair: '#2a1a12',
    sash: '#3a2418',
    boots: '#2e1e16',
    coat: 0.45,
    wavyHair: true,
    moustache: true,
    blade: '#d8dde2',
    horse: '#8a5a32',
  },
  shermadin: {
    cloth: '#4f7a3a',
    clothDark: '#355426',
    trim: '#c9b27a',
    leg: '#5a4a3a',
    legDark: '#3e3328',
    skin: '#c99470',
    hair: '#3a2414',
    sash: '#a8853a',
    boots: '#5a3a22',
    coat: 0.5,
    hat: 'cap',
    capCol: '#5a3a22',
    moustache: true,
    blade: '#8a5a2b',
    wood: true,
  },
  /* the bandits of the roads: a short rough tunic, bare forearms wound with rags, and a sheepskin with the wool out
     (view3d/fleece.js) that makes them shaggy and broad at a glance; the field's bandits are made from this one */
  bandit: {
    cloth: '#8a6a44',
    clothDark: '#5e472d',
    trim: '#3a2b1d',
    leg: '#3b3127',
    legDark: '#28211a',
    skin: '#b98560',
    hair: '#1d1510',
    boots: '#3a2a1c',
    blade: '#bfc4c8',
    hat: 'scarf',
    mask: true,
    coat: -0.25,
    bareArms: true,
    wraps: '#9a8a6a',
    fleece: '#d6c6a0',
  },
  chief: {
    cloth: '#2b1d1d',
    clothDark: '#1a1111',
    trim: '#9b2c22',
    leg: '#3a2a22',
    legDark: '#221816',
    skin: '#b07a58',
    hair: '#120c0a',
    sash: '#9b2c22',
    boots: '#1a1210',
    coat: 0.45,
    cape: '#5a1d18',
    blade: '#c9ced2',
    hat: 'helm',
    beard: true,
  },
  // an old king in a long crimson robe and a mantle, white-bearded and crowned
  rostevan: {
    cloth: '#b02e36',
    clothDark: '#7a1e26',
    trim: '#e3b85a',
    leg: '#6a3a2a',
    legDark: '#4a281e',
    skin: '#d6a27c',
    hair: '#e8e4dc',
    sash: '#e3b85a',
    boots: '#d9a441',
    coat: 0.95,
    cape: '#efe0b8',
    blade: '#d8dde2',
    beard: true,
    crown: true,
    noSword: true,
    horse: '#e8e2d6',
  },
  /* The young queen, crowned by her father in Chapter 1. From the player's sketches and Zichy's drawings of 1881: a
     mantle of ermine (white fur with black tail tips) over a purple gown ("the purple became her", Chapter 7), a thin
     gold circlet with one ruby over a short veil, and her hair in two long tresses. Nestan's look is her own, in
     chapter2/art.js. */
  tinatin: {
    cloth: '#55307e',
    clothDark: '#361c56',
    trim: '#f0c860',
    leg: '#361c56',
    legDark: '#24123a',
    skin: '#e2b08c',
    hair: '#1b120c',
    dress: true,
    longHair: true,
    hat: 'veil',
    veil: '#f6f0e4',
    circlet: '#c43a3a', // the stone at the front (view3d/hats.js)
    mantle: { fur: '#f2eee6', tips: '#16110e', clasp: '#e3b85a' }, // view3d/mantle.js
    noSword: true,
  },
  // the 1646 manuscript: a black robe and a white veil
  asmat: {
    cloth: '#26222c',
    clothDark: '#16131a',
    trim: '#d8cdb0',
    leg: '#16131a',
    legDark: '#0e0c12',
    skin: '#d8a682',
    hair: '#24160e',
    dress: true,
    hat: 'veil',
    veil: '#efe8d8',
    noSword: true,
  },
  /* The wild man of the cave. The poem and the 1646 manuscript give him the panther's skin and the round cap of the same
     fur; from the painters of the last century come the whole hide with its head, the bare arms, the strips of cloth
     wound on forearms and shins, and the loose hair. */
  tariel: {
    cloth: '#7a4228',
    clothDark: '#532a18',
    trim: '#3e2414',
    pelt: { fur: '#e4cf9a', furDark: '#b9975a', belly: '#f4e6c0', spots: '#2a1a0c' },
    leg: '#5e4a38',
    legDark: '#423225',
    skin: '#d4a07a',
    hair: '#1a0f08',
    sash: '#4a2a16',
    boots: '#4a2e1a',
    coat: 0,
    broad: 1.14,
    bareArms: true,
    wraps: '#cdb994',
    wildHair: true,
    moustache: true,
    hat: 'panther',
    blade: '#d8dde2',
    horse: '#1c1714',
  },
  traveller: {
    cloth: '#6d7a8a',
    clothDark: '#4a5462',
    trim: '#b8a070',
    leg: '#3a3a3a',
    legDark: '#2a2a2a',
    skin: '#c99470',
    hair: '#2a1a12',
    sash: '#b8a070',
    boots: '#4a3a2a',
    coat: 0.6,
    hat: 'scarf',
    scarf: '#d8cdb0',
    blade: '#c0c4c8',
    noSword: true,
  },
  servant: {
    cloth: '#c8b89a',
    clothDark: '#9a8a6c',
    trim: '#8e2b22',
    leg: '#5a4a3a',
    legDark: '#3e3328',
    skin: '#c99470',
    hair: '#2a1a12',
    sash: '#8e2b22',
    boots: '#5a3a22',
    coat: 0.55,
    hat: 'turban',
    turban: '#e8dcc0',
    noSword: true,
  },
};

/* A fighter: everything a duel, a stage scene or a portrait needs to move and draw one figure. */
export function makeFighter(opts) {
  return {
    name: opts.name,
    x: opts.x, // position on the ground line, in screen pixels
    z: 0, // duels in 3D only: position across that line, in pixels (duelGround.js)
    facing: opts.facing, // 1 faces right, -1 faces left
    heading: null, // duels only: the way he faces, in radians (duelGround.js)
    hp: opts.hp || 100,
    maxHp: opts.hp || 100,
    comp: opts.comp || 100, // composure: his guard. Cuts wear it down; at 0 the guard breaks
    maxComp: opts.comp || 100,
    compDelay: 0, // seconds before composure starts to grow back
    look: typeof opts.look === 'string' ? LOOK[opts.look] : opts.look, // how he is drawn (see LOOK)
    scale: opts.scale || 1,
    state: opts.state || 'idle', // idle, block, windup, strike, recover, dodge, hurt, stagger, broken, kneel, down...
    t: 0, // seconds in the current state
    vx: 0, // speed along the ground, pixels per second
    vz: 0, // duels in 3D only: speed across the line
    guard: 'high', // the line he guards: 'high' or 'low'
    line: 'high', // the line of his current cut
    pose: { ...(POSES[opts.pose] || POSES.guardHigh) }, // joint angles now, eased toward the state's pose
    clock: Math.random() * 10, // drives the idle breathing sway
    walk: 0, // walk-cycle phase
    walking: false,
    trail: [], // the last few sword-tip points, for the swoosh of a cut
    invuln: 0, // seconds left in which blows pass through him (a dodge)
    dodgeCd: 0, // seconds until he can dodge again
    dodge: null, // his last dodge: { way: 'past' | 'round' | 'back', aside, heading, speed } (startDodge in duel.js)
    parryAt: -99, // when L was last tapped (duel time)
    lastPress: -99,
    buffer: null, // a key pressed a moment early, carried out when he is free
    think: 1.2, // foe only: seconds until he decides his next move
    combo: 0, // foe only: blows left in his current combination
    atk: null, // foe only: the attack he is making ({ line, heavy, feint... })
    resolved: false, // foe only: his blow has landed or missed
    dodged: false, // foe only: you rolled clear of this blow
    recoverT: 0.35, // foe only: how long he takes to recover after this blow
    chain: 0, // foe only: cuts he has taken in a row
    chainT: 0, // foe only: seconds before that chain is forgotten
    glint: null, // foe only: the flash on his blade that warns of a blow
    glinted: false, // foe only: this attack has shown its glint
    counter: false, // foe only: he will answer your next cut with a counter
    wantSwitch: false, // foe only: he means to change the line he guards
    circling: { aside: 0, left: 0 }, // foe only: the way he circles (1 to his right, -1 left) and for how many seconds
    flash: 0, // seconds of white flash after being hit
    ai: opts.ai || null, // foe only: how he fights (the chapter's DUELS, or field.js ai())
    // where the sword tip, the hand and the head are on screen; drawFighter updates them every frame
    tipW: { x: opts.x, y: GROUND - 120 },
    handW: { x: opts.x, y: GROUND - 100 },
    headY: GROUND - 190,
    alpha: 1,
  };
}
export function setState(fighter, state) {
  fighter.state = state;
  fighter.t = 0;
}
export function poseFor(fighter) {
  const line = fighter.atk ? fighter.atk.line : fighter.line;
  switch (fighter.state) {
    case 'windup':
      return line === 'high' ? POSES.windHigh : POSES.windLow;
    case 'strike':
      return line === 'high' ? POSES.strikeHigh : POSES.strikeLow;
    case 'recover':
      return fighter.t < 0.08
        ? line === 'high'
          ? POSES.strikeHigh
          : POSES.strikeLow
        : fighter.guard === 'low'
          ? POSES.guardLow
          : POSES.guardHigh;
    case 'overextended':
      return line === 'high' ? POSES.strikeHigh : POSES.strikeLow;
    case 'block':
      return POSES.parry;
    case 'guardHit':
      return fighter.guard === 'low' ? POSES.guardLow : POSES.guardHigh;
    case 'hurt':
      return POSES.hurt;
    case 'stagger':
    case 'parried':
      return POSES.stagger;
    case 'broken':
      return POSES.broken;
    case 'dodge':
      return POSES.dodge;
    case 'kneel':
    case 'down':
      return POSES.kneel;
    case 'switch':
      return fighter.guard === 'high' ? POSES.guardLow : POSES.guardHigh;
    case 'stand':
      return POSES.stand;
    case 'talk':
      return Math.sin(fighter.clock * 2.6) > -0.2 ? POSES.gesture : POSES.stand;
    case 'heart':
      return POSES.heart;
    case 'grief':
      return POSES.grief;
    default:
      return fighter.guard === 'low' ? POSES.guardLow : POSES.guardHigh;
  }
}
export function animate(fighter, dt) {
  fighter.clock += dt;
  const target = poseFor(fighter);
  let speed = 14;
  if (fighter.state === 'strike') speed = 42;
  else if (fighter.state === 'windup') speed = fighter.ai ? 7 : 30;
  else if (fighter.state === 'block' || fighter.state === 'dodge') speed = 30;
  else if (fighter.state === 'kneel' || fighter.state === 'down') speed = 5;
  else if (fighter.state === 'talk' || fighter.state === 'stand') speed = 5;
  const k = 1 - Math.exp(-dt * speed);
  for (const key of POSE_KEYS) fighter.pose[key] = lerp(fighter.pose[key], target[key], k);
  if (fighter.walking) {
    fighter.walk += dt * 9;
  } else {
    fighter.walk = lerp(
      fighter.walk,
      Math.round(fighter.walk / Math.PI) * Math.PI,
      1 - Math.exp(-dt * 10),
    );
  }
  fighter.flash = Math.max(0, fighter.flash - dt);
}

export function path(pts, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}
export function limb(pts, w, color) {
  path(pts, w + 4, INK);
  path(pts, w, color);
}
export function curve(a, c, b, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.quadraticCurveTo(c.x, c.y, b.x, b.y);
  ctx.stroke();
}
// panther rosettes inside the current path, on a grid fixed to the body so they move with it
export function rosettes(ox, oy, x0, y0, x1, y1, scale, color, ground) {
  const step = 10 * scale;
  for (let gy = Math.floor((y0 - oy) / step) - 1; gy * step + oy < y1 + step; gy++) {
    for (let gx = Math.floor((x0 - ox) / step) - 1; gx * step + ox < x1 + step; gx++) {
      const h = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
      const r = h - Math.floor(h);
      const x = ox + gx * step + (gy % 2 ? step / 2 : 0) + (r - 0.5) * 4 * scale;
      const y = oy + gy * step + (r - 0.5) * 3 * scale;
      ctx.fillStyle = color;
      ell(ctx, x, y, 2.8 * scale, 2.3 * scale);
      ctx.fillStyle = ground;
      ell(ctx, x + 0.3 * scale, y, 1.2 * scale, 0.9 * scale);
    }
  }
}
// a few rosettes along an arm or a leg drawn as a thick line
export function limbSpots(pts, scale, color) {
  ctx.fillStyle = color;
  for (let i = 0; i + 1 < pts.length; i++) {
    for (const t of [0.3, 0.75]) {
      const a = pts[i];
      const b = pts[i + 1];
      const side = (i + (t > 0.5 ? 1 : 0)) % 2 ? 1 : -1;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      ell(
        ctx,
        a.x + dx * t - (dy / len) * 2 * scale * side,
        a.y + dy * t + (dx / len) * 2 * scale * side,
        2.4 * scale,
        1.9 * scale,
      );
    }
  }
}

/* ---------- painting the figure ----------
   Bodies are built from tapered capsules (thigh, shin, upper arm, forearm), a shaped torso and a profile head, and
   painted in three tones: an ink outline round the whole limb, its shadow colour, and the lit colour set toward the
   light (in front of the figure and above it), with a soft highlight on top. */
const SHADES = new Map();
// a colour darkened toward ink (k < 0) or lightened toward warm white (k > 0); colours that are not #rrggbb pass through
export function shade(color, k) {
  const key = color + '|' + k;
  let v = SHADES.get(key);
  if (v) return v;
  const match = /^#([0-9a-f]{6})$/i.exec(color || '');
  if (!match) return color;
  const n = parseInt(match[1], 16);
  let r = n >> 16;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (k < 0) {
    const t = -k;
    r = r * (1 - t) + 26 * t;
    g = g * (1 - t) + 17 * t;
    b = b * (1 - t) + 14 * t;
  } else {
    r += (255 - r) * k;
    g += (246 - g) * k;
    b += (226 - b) * k;
  }
  v = `rgb(${r | 0},${g | 0},${b | 0})`;
  SHADES.set(key, v);
  return v;
}
// a tapered capsule from a (radius ra) to b (radius rb), added to the current path
export function capsule(a, b, radiusA, radiusB, fresh = true) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (fresh) ctx.beginPath();
  if (len < 0.5) {
    ctx.moveTo(a.x + radiusA, a.y);
    ctx.arc(a.x, a.y, Math.max(radiusA, radiusB), 0, TAU);
    return;
  }
  const ang = Math.atan2(dy, dx);
  const d = Math.asin(clamp((radiusA - radiusB) / len, -0.95, 0.95));
  const q = Math.PI / 2;
  ctx.moveTo(a.x + Math.cos(ang + q + d) * radiusA, a.y + Math.sin(ang + q + d) * radiusA);
  ctx.arc(a.x, a.y, radiusA, ang + q + d, ang + 3 * q - d);
  ctx.arc(b.x, b.y, radiusB, ang - q - d, ang + q + d);
  ctx.closePath();
}
const LIGHT = { x: 0.55, y: -0.83 };
const OUTLINE = 2.2;
/* Paint a limb made of segments [a, b, ra, rb]: one outline round all of them, so the joints do not show seams.
   o.spots puts panther rosettes on it; o.dark is the shadow colour (default: col darkened). */
export function paintLimb(segs, color, opts = {}) {
  ctx.fillStyle = INK;
  for (const [a, b, ra, rb] of segs) {
    capsule(a, b, ra + OUTLINE, rb + OUTLINE);
    ctx.fill();
  }
  ctx.fillStyle = opts.dark || shade(color, -0.34);
  for (const [a, b, ra, rb] of segs) {
    capsule(a, b, ra, rb);
    ctx.fill();
  }
  ctx.fillStyle = color;
  for (const [a, b, ra, rb] of segs) {
    const r = Math.min(ra, rb);
    const ox = LIGHT.x * r * 0.26;
    const oy = LIGHT.y * r * 0.26;
    capsule({ x: a.x + ox, y: a.y + oy }, { x: b.x + ox, y: b.y + oy }, ra * 0.72, rb * 0.72);
    ctx.fill();
  }
  if (opts.spots) {
    ctx.save();
    ctx.beginPath();
    for (const [a, b, ra, rb] of segs) capsule(a, b, ra, rb, false);
    ctx.clip();
    for (const [a, b] of segs) {
      for (const t of [0.2, 0.55, 0.9]) {
        const x = lerp(a.x, b.x, t);
        const y = lerp(a.y, b.y, t);
        const h = Math.sin(x * 0.37 + t * 9) * 3;
        ctx.fillStyle = opts.spots;
        ell(ctx, x + h, y + h * 0.5, 2.6 * opts.s, 2.1 * opts.s);
        ctx.fillStyle = color;
        ell(ctx, x + h + 0.3, y + h * 0.5, 1.1 * opts.s, 0.8 * opts.s);
      }
    }
    ctx.restore();
  }
  ctx.globalAlpha *= 0.45;
  ctx.fillStyle = shade(color, 0.42);
  for (const [a, b, ra, rb] of segs) {
    const r = Math.min(ra, rb);
    const ox = LIGHT.x * r * 0.5;
    const oy = LIGHT.y * r * 0.5;
    capsule(
      { x: lerp(a.x, b.x, 0.12) + ox, y: lerp(a.y, b.y, 0.12) + oy },
      { x: lerp(a.x, b.x, 0.8) + ox, y: lerp(a.y, b.y, 0.8) + oy },
      ra * 0.22,
      rb * 0.22,
    );
    ctx.fill();
  }
  ctx.globalAlpha /= 0.45;
}
// fill the current path with a gradient across the figure (shadow at the back, lit at the front) and outline it
function paintShape(pathFn, color, from, to, opts = {}) {
  const gradient = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  gradient.addColorStop(0, opts.dark || shade(color, -0.36));
  gradient.addColorStop(0.55, color);
  gradient.addColorStop(1, shade(color, 0.16));
  ctx.fillStyle = gradient;
  pathFn();
  ctx.fill();
  if (opts.inside) {
    ctx.save();
    pathFn();
    ctx.clip();
    opts.inside();
    ctx.restore();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = opts.line || 2.6;
  pathFn();
  ctx.stroke();
}
// a boot with a pointed, upturned toe; k is the knee, ft the ankle
function bootFoot(k, foot, scale, look, back) {
  const color = back ? shade(look.boots, -0.18) : look.boots;
  const top = { x: lerp(k.x, foot.x, 0.45), y: lerp(k.y, foot.y, 0.45) };
  paintLimb([[top, foot, 7.4 * scale, 5.8 * scale]], color);
  const footPath = () => {
    ctx.beginPath();
    ctx.moveTo(foot.x - 6 * scale, foot.y - 7 * scale);
    ctx.quadraticCurveTo(foot.x - 9 * scale, foot.y + 1, foot.x - 4 * scale, foot.y + 2);
    ctx.lineTo(foot.x + 13 * scale, foot.y + 2);
    ctx.quadraticCurveTo(foot.x + 21 * scale, foot.y + 1, foot.x + 23 * scale, foot.y - 6 * scale);
    ctx.quadraticCurveTo(
      foot.x + 16 * scale,
      foot.y - 3 * scale,
      foot.x + 8 * scale,
      foot.y - 6 * scale,
    );
    ctx.quadraticCurveTo(
      foot.x + 4 * scale,
      foot.y - 9 * scale,
      foot.x - 6 * scale,
      foot.y - 7 * scale,
    );
    ctx.closePath();
  };
  paintShape(
    footPath,
    color,
    { x: foot.x, y: foot.y + 2 },
    { x: foot.x, y: foot.y - 9 * scale },
    { line: 2.2 },
  );
  // the sole and the cuff
  path(
    [
      { x: foot.x - 4 * scale, y: foot.y + 1 },
      { x: foot.x + 13 * scale, y: foot.y + 1 },
    ],
    2 * scale,
    shade(color, -0.55),
  );
  const n = { x: -(foot.y - k.y), y: foot.x - k.x };
  const len = Math.hypot(n.x, n.y) || 1;
  path(
    [
      { x: top.x + (n.x / len) * 7.5 * scale, y: top.y + (n.y / len) * 7.5 * scale },
      { x: top.x - (n.x / len) * 7.5 * scale, y: top.y - (n.y / len) * 7.5 * scale },
    ],
    3 * scale,
    shade(color, -0.45),
  );
}
function bareFoot(foot, scale, back) {
  ctx.fillStyle = back ? '#100a07' : INK;
  ell(ctx, foot.x + 5 * scale, foot.y - 2, 10 * scale, 4.5 * scale);
}
// strips of cloth wound round a shin or a forearm, from a little below the joint to a little above the end
function woundCloth(joint, end, radius, color) {
  const along = t => ({ x: lerp(joint.x, end.x, t), y: lerp(joint.y, end.y, t) });
  paintLimb([[along(0.22), along(0.84), radius, radius * 0.84]], color);
  const length = Math.hypot(end.x - joint.x, end.y - joint.y) || 1;
  const across = { x: -(end.y - joint.y) / length, y: (end.x - joint.x) / length };
  for (let t = 0.3; t < 0.84; t += 0.12) {
    const from = along(t);
    const to = along(t + 0.05);
    path(
      [
        { x: from.x + across.x * radius * 0.9, y: from.y + across.y * radius * 0.9 },
        { x: to.x - across.x * radius * 0.9, y: to.y - across.y * radius * 0.9 },
      ],
      1.3,
      shade(color, -0.5),
    );
  }
}
// a closed hand round a hilt (or empty): a fist with a thumb on top
function fist(h, scale, skin, dirA) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(dirA);
  const gradient = ctx.createRadialGradient(-1.5 * scale, -2 * scale, 0.5, 0, 0, 6.5 * scale);
  gradient.addColorStop(0, shade(skin, 0.18));
  gradient.addColorStop(1, shade(skin, -0.25));
  ctx.fillStyle = gradient;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 6 * scale, 5.2 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = shade(skin, -0.45);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(1 * scale, -4 * scale);
  ctx.quadraticCurveTo(4.5 * scale, -1 * scale, 2 * scale, 3 * scale);
  ctx.stroke();
  ctx.restore();
}

/* The head in profile, facing +x, centred on (0, 0), u = head radius. Returns nothing; hats are drawn after it in the
   same frame. */
function headPath(u) {
  ctx.beginPath();
  ctx.moveTo(-0.15 * u, -1.02 * u);
  ctx.bezierCurveTo(0.35 * u, -1.1 * u, 0.78 * u, -0.85 * u, 0.86 * u, -0.38 * u); // crown to brow
  ctx.quadraticCurveTo(0.9 * u, -0.18 * u, 0.98 * u, -0.06 * u); // brow to the bridge of the nose
  ctx.quadraticCurveTo(1.2 * u, 0.22 * u, 1.16 * u, 0.3 * u); // nose
  ctx.quadraticCurveTo(1.06 * u, 0.36 * u, 0.98 * u, 0.36 * u);
  ctx.quadraticCurveTo(1.04 * u, 0.46 * u, 0.99 * u, 0.54 * u); // lips
  ctx.quadraticCurveTo(1.05 * u, 0.66 * u, 0.94 * u, 0.82 * u); // chin
  ctx.quadraticCurveTo(0.72 * u, 1.02 * u, 0.36 * u, 0.94 * u); // under the jaw
  ctx.quadraticCurveTo(-0.1 * u, 0.86 * u, -0.38 * u, 0.62 * u); // jaw to nape
  ctx.bezierCurveTo(-1.02 * u, 0.36 * u, -1.08 * u, -0.72 * u, -0.15 * u, -1.02 * u); // back of the skull
  ctx.closePath();
}
function drawHead(fighter, look, u, scale, H0) {
  const skin = look.skin;
  const grief = fighter.state === 'grief';
  // face, shaded from the front and above
  const gradient = ctx.createRadialGradient(0.55 * u, -0.35 * u, 0.1 * u, 0.2 * u, 0, 1.45 * u);
  gradient.addColorStop(0, shade(skin, 0.14));
  gradient.addColorStop(0.6, skin);
  gradient.addColorStop(1, shade(skin, -0.32));
  ctx.fillStyle = gradient;
  headPath(u);
  ctx.fill();
  ctx.save();
  headPath(u);
  ctx.clip();
  // a warm cheek
  const ch = ctx.createRadialGradient(0.55 * u, 0.32 * u, 0, 0.55 * u, 0.32 * u, 0.36 * u);
  ch.addColorStop(0, 'rgba(200,80,60,0.28)');
  ch.addColorStop(1, 'rgba(200,80,60,0)');
  ctx.fillStyle = ch;
  ctx.fillRect(0, 0, u, u);
  // hair: over the crown and down the back of the head
  if (!look.bald) {
    ctx.fillStyle = look.hair;
    ctx.beginPath();
    ctx.moveTo(0.62 * u, -1.2 * u);
    ctx.lineTo(0.66 * u, -0.66 * u);
    ctx.quadraticCurveTo(0.2 * u, -0.6 * u, 0.12 * u, -0.25 * u);
    ctx.quadraticCurveTo(0.14 * u, 0.12 * u, 0.06 * u, 0.36 * u);
    ctx.lineTo(-0.3 * u, 0.62 * u);
    ctx.lineTo(-1.3 * u, 0.6 * u);
    ctx.lineTo(-1.3 * u, -1.2 * u);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = shade(look.hair, 0.25);
    ctx.globalAlpha *= 0.5;
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0.4 * u - i * 0.25 * u, -0.95 * u);
      ctx.quadraticCurveTo(-0.3 * u - i * 0.2 * u, -0.5 * u, -0.6 * u - i * 0.1 * u, 0.3 * u);
      ctx.stroke();
    }
    ctx.globalAlpha /= 0.5;
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  headPath(u);
  ctx.stroke();
  // ear
  ctx.fillStyle = shade(skin, -0.08);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-0.08 * u, 0.06 * u, 0.17 * u, 0.25 * u, 0.15, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = shade(skin, -0.4);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(-0.06 * u, 0.06 * u, 0.09 * u, -1.2, 1.6);
  ctx.stroke();
  // eye and brow
  const ex = 0.6 * u;
  const ey = -0.1 * u;
  if (grief || (fighter.state === 'kneel' && fighter.hp <= 0)) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ex - 0.16 * u, ey + 0.02 * u);
    ctx.quadraticCurveTo(ex, ey + 0.1 * u, ex + 0.17 * u, ey + 0.02 * u);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#f4ece0';
    ctx.beginPath();
    ctx.moveTo(ex - 0.17 * u, ey);
    ctx.quadraticCurveTo(ex, ey - 0.13 * u, ex + 0.2 * u, ey + 0.01 * u);
    ctx.quadraticCurveTo(ex, ey + 0.1 * u, ex - 0.17 * u, ey);
    ctx.fill();
    ctx.fillStyle = '#2a1a10';
    ell(ctx, ex + 0.07 * u, ey - 0.005 * u, 0.075 * u, 0.085 * u);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ex - 0.18 * u, ey - 0.01 * u);
    ctx.quadraticCurveTo(ex, ey - 0.15 * u, ex + 0.21 * u, ey + 0.01 * u);
    ctx.stroke();
  }
  ctx.strokeStyle = look.hair === '#e8e4dc' ? '#bdb6aa' : look.hair;
  ctx.lineWidth = 2.2 * scale;
  ctx.lineCap = 'round';
  const browLift =
    fighter.state === 'hurt' || fighter.state === 'stagger' ? -0.05 * u : grief ? 0.04 * u : 0;
  ctx.beginPath();
  ctx.moveTo(ex - 0.2 * u, ey - 0.2 * u + browLift);
  ctx.quadraticCurveTo(ex + 0.02 * u, ey - 0.3 * u, ex + 0.26 * u, ey - 0.2 * u - browLift);
  ctx.stroke();
  // nostril and mouth
  ctx.strokeStyle = shade(skin, -0.45);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(1.02 * u, 0.24 * u, 0.06 * u, 0.3, 2.6);
  ctx.stroke();
  ctx.strokeStyle = shade(skin, -0.5);
  ctx.lineWidth = 1.4;
  const open = fighter.state === 'strike' || fighter.state === 'hurt' ? 0.05 * u : 0;
  ctx.beginPath();
  ctx.moveTo(0.98 * u, 0.48 * u);
  ctx.quadraticCurveTo(0.88 * u, 0.5 * u + open, 0.78 * u, 0.47 * u);
  ctx.stroke();
  if (look.beard) {
    ctx.fillStyle = look.hair;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-0.12 * u, 0.22 * u);
    ctx.quadraticCurveTo(0.3 * u, 0.62 * u, 0.86 * u, 0.6 * u);
    ctx.quadraticCurveTo(1.04 * u, 0.7 * u, 0.98 * u, 0.9 * u);
    ctx.quadraticCurveTo(0.9 * u, 1.28 * u, 0.62 * u, 1.42 * u);
    ctx.quadraticCurveTo(0.2 * u, 1.3 * u, -0.1 * u, 0.9 * u);
    ctx.quadraticCurveTo(-0.3 * u, 0.62 * u, -0.12 * u, 0.22 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = shade(look.hair, look.hair === '#e8e4dc' ? -0.25 : 0.25);
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0.2 * u + i * 0.18 * u, 0.7 * u);
      ctx.quadraticCurveTo(0.25 * u + i * 0.16 * u, 1.0 * u, 0.3 * u + i * 0.12 * u, 1.2 * u);
      ctx.stroke();
    }
  }
  if (look.moustache || look.beard) {
    ctx.strokeStyle = look.hair;
    ctx.lineWidth = 2.8 * scale;
    ctx.beginPath();
    ctx.moveTo(1.0 * u, 0.4 * u);
    ctx.quadraticCurveTo(0.78 * u, 0.36 * u, 0.62 * u, 0.5 * u);
    ctx.quadraticCurveTo(0.56 * u, 0.58 * u, 0.5 * u, 0.54 * u);
    ctx.stroke();
  }
  if (look.mask) {
    // the bandit's scarf pulled over the nose
    ctx.fillStyle = look.scarf || '#5a3a28';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-0.3 * u, 0.1 * u);
    ctx.lineTo(1.2 * u, 0.12 * u);
    ctx.quadraticCurveTo(1.14 * u, 0.7 * u, 0.9 * u, 0.98 * u);
    ctx.quadraticCurveTo(0.2 * u, 1.05 * u, -0.38 * u, 0.62 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function drawFighter(fighter, ground = GROUND) {
  const scale = fighter.scale;
  const look = fighter.look;
  if (look.beast) return drawBeast(fighter, ground);
  const pose = { ...fighter.pose };
  const walkSwing = Math.sin(fighter.walk) * 0.28;
  pose.fT += walkSwing;
  pose.bT -= walkSwing;
  pose.fS += walkSwing * 0.5;
  pose.bS -= walkSwing * 0.5;
  if (fighter.state !== 'kneel' && fighter.state !== 'down') {
    pose.lean += Math.sin(fighter.clock * 2.1) * 0.02;
  }
  const THIGH = 46 * scale;
  const SHIN = 46 * scale;
  const TORSO = 62 * scale;
  const HEAD_R = 13 * scale;
  const UPPER_ARM = 29 * scale;
  const FOREARM = 27 * scale;
  const BLADE_LEN = (look.mace ? 80 : look.wood ? 92 : 104) * scale;
  const legReach = (a, b) => Math.cos(a) * THIGH + Math.cos(b) * SHIN;
  const hipY = ground - Math.max(legReach(pose.fT, pose.fS), legReach(pose.bT, pose.bS)) - 2;
  const hip = { x: 0, y: hipY };
  const leg = (a, b) => {
    const k = { x: Math.sin(a) * THIGH, y: hipY + Math.cos(a) * THIGH };
    return [k, { x: k.x + Math.sin(b) * SHIN, y: k.y + Math.cos(b) * SHIN }];
  };
  const dir = { x: Math.sin(pose.lean), y: -Math.cos(pose.lean) };
  const normal = { x: Math.cos(pose.lean), y: Math.sin(pose.lean) };
  const shoulder = { x: dir.x * TORSO, y: hipY + dir.y * TORSO };
  const head = {
    x: shoulder.x + dir.x * (HEAD_R + 7 * scale),
    y: shoulder.y + dir.y * (HEAD_R + 7 * scale),
  };
  const arm = (u, fo) => {
    const e = { x: shoulder.x + Math.sin(u) * UPPER_ARM, y: shoulder.y + Math.cos(u) * UPPER_ARM };
    return [e, { x: e.x + Math.sin(fo) * FOREARM, y: e.y + Math.cos(fo) * FOREARM }];
  };
  const [backKnee, backFoot] = leg(pose.bT, pose.bS);
  const [frontKnee, frontFoot] = leg(pose.fT, pose.fS);
  const [offElbow, offHand] = arm(pose.oU, pose.oF);
  const [swordElbow, hand] = arm(pose.sU, pose.sF);
  const tip = {
    x: hand.x + Math.sin(pose.sw) * BLADE_LEN,
    y: hand.y + Math.cos(pose.sw) * BLADE_LEN,
  };
  fighter.tipW = { x: fighter.x + tip.x * fighter.facing, y: tip.y };
  fighter.handW = { x: fighter.x + hand.x * fighter.facing, y: hand.y };
  fighter.headY = head.y;
  if (fighter.state === 'strike') {
    fighter.trail.push({
      x: fighter.tipW.x,
      y: fighter.tipW.y,
      hx: fighter.handW.x,
      hy: fighter.handW.y,
    });
    if (fighter.trail.length > 8) fighter.trail.shift();
  } else if (fighter.trail.length) {
    fighter.trail.splice(0, 2);
  }
  // a point on the body: u along the spine from the hip, v toward the front
  const bodyPoint = (u, v) => ({
    x: hip.x + dir.x * u + normal.x * v,
    y: hip.y + dir.y * u + normal.y * v,
  });

  ctx.save();
  ctx.globalAlpha = fighter.alpha;
  ctx.translate(fighter.x, 0);
  ctx.scale(fighter.facing, 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const shadow = ctx.createRadialGradient(
    (backFoot.x + frontFoot.x) / 2,
    ground + 3,
    4,
    (backFoot.x + frontFoot.x) / 2,
    ground + 3,
    52 * scale,
  );
  shadow.addColorStop(0, 'rgba(25,15,8,0.42)');
  shadow.addColorStop(1, 'rgba(25,15,8,0)');
  ctx.fillStyle = shadow;
  ell(ctx, (backFoot.x + frontFoot.x) / 2, ground + 3, 52 * scale, 10 * scale);
  // long hair falls behind everything
  if (look.longHair || look.wildHair) {
    paintShape(
      () => {
        ctx.beginPath();
        ctx.ellipse(head.x - 7 * scale, head.y + 18 * scale, 11 * scale, 26 * scale, 0.15, 0, TAU);
      },
      look.hair,
      { x: head.x - 18 * scale, y: head.y },
      { x: head.x + 4 * scale, y: head.y },
      { line: 2 },
    );
  }
  // a veil falls from the crown of the head down the back
  if (look.hat === 'veil') {
    const sway = Math.sin(fighter.clock * 1.8) * 3 - fighter.vx * fighter.facing * 0.02;
    const color = look.veil || '#f2ecde';
    // a long veil (look.veilHem) falls past the knees and spreads wider over the gown
    const hem = look.veilHem ? lerp(hipY, ground, 0.6) : hipY + 16 * scale;
    const spread = look.veilHem ? 1.5 : 1;
    const veilPath = () => {
      ctx.beginPath();
      ctx.moveTo(head.x + HEAD_R * 0.3, head.y - HEAD_R * 1.05);
      ctx.quadraticCurveTo(
        head.x - HEAD_R * 1.9 + sway,
        head.y - HEAD_R * 0.4,
        head.x - HEAD_R * 1.7 * spread + sway * 1.5,
        hem,
      );
      ctx.quadraticCurveTo(
        head.x - HEAD_R * 0.9 + sway,
        hem + 6 * scale,
        shoulder.x - 6 * scale,
        hipY - 2 * scale,
      );
      ctx.quadraticCurveTo(
        shoulder.x - 4 * scale,
        shoulder.y,
        head.x + HEAD_R * 0.2,
        head.y + HEAD_R * 0.6,
      );
      ctx.closePath();
    };
    paintShape(
      veilPath,
      color,
      { x: head.x - HEAD_R * 1.8, y: head.y },
      { x: head.x + HEAD_R * 0.4, y: head.y },
      {
        line: 2,
        inside: () => {
          ctx.strokeStyle = shade(color, -0.25);
          ctx.lineWidth = 1.2;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(head.x - HEAD_R * (0.3 + i * 0.4), head.y - HEAD_R * 0.4);
            ctx.quadraticCurveTo(
              head.x - HEAD_R * (1.1 + i * 0.25) + sway,
              head.y + HEAD_R,
              head.x - HEAD_R * (0.6 + i * 0.35) * spread + sway * 1.3,
              hem - 2 * scale,
            );
            ctx.stroke();
          }
        },
      },
    );
  }
  // a cape, or the panther's hide worn like one
  const cape = look.cape || (look.pelt && look.pelt.fur);
  if (cape) {
    const sway = Math.sin(fighter.clock * 2.2) * 6 - fighter.vx * fighter.facing * 0.03;
    const capePath = () => {
      ctx.beginPath();
      ctx.moveTo(shoulder.x - 4 * scale, shoulder.y + 2);
      ctx.quadraticCurveTo(
        shoulder.x - 40 * scale + sway,
        hipY - 10,
        shoulder.x - 60 * scale + sway * 1.5,
        hipY + 38 * scale,
      );
      ctx.quadraticCurveTo(
        shoulder.x - 46 * scale + sway,
        hipY + 46 * scale,
        shoulder.x - 28 * scale + sway,
        hipY + 42 * scale,
      );
      ctx.quadraticCurveTo(shoulder.x - 12 * scale, hipY, shoulder.x + 6 * scale, shoulder.y + 6);
      ctx.closePath();
    };
    paintShape(
      capePath,
      cape,
      { x: shoulder.x - 50 * scale, y: shoulder.y },
      { x: shoulder.x, y: shoulder.y },
      {
        line: 2.6,
        inside: () => {
          if (look.pelt) {
            ctx.fillStyle = look.pelt.spots;
            for (let i = 0; i < 24; i++) {
              ell(
                ctx,
                shoulder.x - 4 * scale - (i % 5) * 12 * scale + (Math.floor(i / 5) % 2) * 6 * scale,
                shoulder.y + 6 + Math.floor(i / 5) * 15 * scale,
                3.6 * scale,
                2.6 * scale,
              );
            }
          }
          ctx.strokeStyle = shade(cape, -0.4);
          ctx.lineWidth = 1.5;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(shoulder.x - (6 + i * 9) * scale, shoulder.y + 8);
            ctx.quadraticCurveTo(
              shoulder.x - (24 + i * 10) * scale + sway,
              hipY,
              shoulder.x - (34 + i * 9) * scale + sway * 1.4,
              hipY + 40 * scale,
            );
            ctx.stroke();
          }
        },
      },
    );
  }
  if (look.mantle) drawMantle(fighter, look.mantle, shoulder, ground, scale);
  // the far leg and arm, in shadow
  const legSegs = (k, foot, boots) =>
    boots
      ? [
          [hip, k, 12 * scale, 9 * scale],
          [k, { x: lerp(k.x, foot.x, 0.6), y: lerp(k.y, foot.y, 0.6) }, 9 * scale, 7.4 * scale],
        ]
      : [
          [hip, k, 11 * scale, 8 * scale],
          [k, foot, 8 * scale, 5 * scale],
        ];
  paintLimb(legSegs(backKnee, backFoot, look.boots), look.legDark, {
    dark: shade(look.legDark, -0.3),
  });
  if (look.boots) bootFoot(backKnee, backFoot, scale, look, true);
  else bareFoot(backFoot, scale, true);
  if (look.wraps) woundCloth(backKnee, backFoot, 8 * scale, shade(look.wraps, -0.2));
  paintLimb(
    [
      [shoulder, offElbow, 7.5 * scale, 6 * scale],
      [offElbow, offHand, 6 * scale, 4.8 * scale],
    ],
    look.bareArms ? shade(look.skin, -0.15) : look.clothDark,
    { spots: look.spots, s: scale },
  );
  if (look.bareArms) woundCloth(offElbow, offHand, 6.4 * scale, shade(look.wraps, -0.15));
  fist(
    offHand,
    scale,
    shade(look.skin, -0.15),
    Math.atan2(offHand.y - offElbow.y, offHand.x - offElbow.x),
  );
  // the near leg: wide trousers gathered into the boot, with a fold at the knee
  paintLimb(legSegs(frontKnee, frontFoot, look.boots), look.leg);
  ctx.strokeStyle = shade(look.leg, -0.45);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(lerp(hip.x, frontKnee.x, 0.55) - 4 * scale, lerp(hip.y, frontKnee.y, 0.55));
  ctx.quadraticCurveTo(
    frontKnee.x + 2 * scale,
    frontKnee.y - 6 * scale,
    frontKnee.x + 5 * scale,
    frontKnee.y + 4 * scale,
  );
  ctx.stroke();
  if (look.boots) bootFoot(frontKnee, frontFoot, scale, look, false);
  else bareFoot(frontFoot, scale, false);
  if (look.wraps) woundCloth(frontKnee, frontFoot, 8.4 * scale, look.wraps);
  const hipFront = bodyPoint(0, 12 * scale);
  const hipBack = bodyPoint(0, -12 * scale);
  // the skirt of the coat: a gown to the ground, a long coat that swings with the legs, or a tunic to the knee
  const coatLen = look.coat || 0;
  const frontHem = {
    x: lerp(frontKnee.x, frontFoot.x, coatLen),
    y: lerp(frontKnee.y, frontFoot.y, coatLen),
  };
  const backHem = {
    x: lerp(backKnee.x, backFoot.x, coatLen),
    y: lerp(backKnee.y, backFoot.y, coatLen),
  };
  let hemF;
  let hemB;
  if (look.dress) {
    hemF = { x: Math.max(frontFoot.x, frontKnee.x) + 20 * scale, y: ground - 3 };
    hemB = { x: Math.min(backFoot.x, backKnee.x) - 20 * scale, y: ground - 3 };
  } else if (coatLen) {
    hemF = { x: frontHem.x + (11 + 6 * coatLen) * scale, y: frontHem.y + 8 * scale };
    hemB = { x: backHem.x - (11 + 6 * coatLen) * scale, y: backHem.y + 8 * scale };
  } else {
    hemF = { x: frontKnee.x + 10 * scale, y: frontKnee.y + 10 * scale };
    hemB = { x: backKnee.x - 10 * scale, y: backKnee.y + 10 * scale };
  }
  const skirt = () => {
    ctx.beginPath();
    ctx.moveTo(hipFront.x, hipFront.y);
    if (!look.dress && coatLen) {
      ctx.quadraticCurveTo(frontKnee.x + 13 * scale, frontKnee.y - 6 * scale, hemF.x, hemF.y);
    } else {
      ctx.quadraticCurveTo(
        hipFront.x + (hemF.x - hipFront.x) * 0.3 + 6 * scale,
        (hipFront.y + hemF.y) / 2,
        hemF.x,
        hemF.y,
      );
    }
    ctx.quadraticCurveTo(
      (hemF.x + hemB.x) / 2,
      Math.max(hemF.y, hemB.y) + 5 * scale,
      hemB.x,
      hemB.y,
    );
    if (!look.dress && coatLen) {
      ctx.quadraticCurveTo(backKnee.x - 13 * scale, backKnee.y - 6 * scale, hipBack.x, hipBack.y);
    } else {
      ctx.quadraticCurveTo(
        hipBack.x - (hipBack.x - hemB.x) * 0.3 - 6 * scale,
        (hipBack.y + hemB.y) / 2,
        hipBack.x,
        hipBack.y,
      );
    }
    ctx.closePath();
  };
  paintShape(
    skirt,
    look.cloth,
    { x: hemB.x, y: hipY },
    { x: hemF.x, y: hipY },
    {
      dark: look.clothDark,
      inside: () => {
        if (look.spots) {
          rosettes(
            hip.x,
            hip.y,
            -90 * scale,
            hipY,
            90 * scale,
            ground,
            scale,
            look.spots,
            look.clothDark,
          );
        }
        if (look.mail) {
          mailRings(
            hemB.x - 4,
            hipY,
            hemF.x + 4,
            Math.max(hemF.y, hemB.y) + 6,
            scale,
            look.clothDark,
          );
        }
        if (look.quilt) {
          quiltLines(
            hemB.x - 4,
            hipY,
            hemF.x + 4,
            Math.max(hemF.y, hemB.y) + 6,
            scale,
            look.clothDark,
          );
        }
        // folds that fall from the belt
        ctx.strokeStyle = shade(look.cloth, -0.42);
        ctx.lineWidth = 1.6;
        for (const t of [0.3, 0.55, 0.78]) {
          const x0 = lerp(hipBack.x, hipFront.x, t);
          const y0 = lerp(hipBack.y, hipFront.y, t) + 6 * scale;
          const x1 = lerp(hemB.x, hemF.x, t);
          const y1 = lerp(hemB.y, hemF.y, t);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo((x0 + x1) / 2 + 3 * scale, (y0 + y1) / 2, x1, y1);
          ctx.stroke();
        }
        // the bordered hem
        ctx.strokeStyle = look.trim;
        ctx.lineWidth = 5 * scale;
        ctx.beginPath();
        ctx.moveTo(hemF.x + 4, hemF.y - 1);
        ctx.quadraticCurveTo(
          (hemF.x + hemB.x) / 2,
          Math.max(hemF.y, hemB.y) + 4 * scale - 1,
          hemB.x - 4,
          hemB.y - 1,
        );
        ctx.stroke();
        if (!look.dress && coatLen) {
          ctx.lineWidth = 3 * scale;
          ctx.beginPath();
          ctx.moveTo(hipFront.x - 1, hipFront.y);
          ctx.quadraticCurveTo(
            frontKnee.x + 11 * scale,
            frontKnee.y - 6 * scale,
            hemF.x - 1,
            hemF.y,
          );
          ctx.stroke();
        }
      },
    },
  );
  // the torso: shoulders, chest and waist
  const torso = () => {
    const wB = bodyPoint(0, -11.5 * scale);
    const wF = bodyPoint(0, 11.5 * scale);
    const chF = bodyPoint(TORSO * 0.62, 15.5 * scale);
    const shF = bodyPoint(TORSO * 0.96, 10.5 * scale);
    const nF = bodyPoint(TORSO + 2 * scale, 4.5 * scale);
    const nB = bodyPoint(TORSO + 2 * scale, -4.5 * scale);
    const shB = bodyPoint(TORSO * 0.95, -15 * scale);
    const bk2 = bodyPoint(TORSO * 0.5, -14 * scale);
    ctx.beginPath();
    ctx.moveTo(wB.x, wB.y);
    ctx.quadraticCurveTo(
      bodyPoint(TORSO * 0.25, -12.5 * scale).x,
      bodyPoint(TORSO * 0.25, -12.5 * scale).y,
      bk2.x,
      bk2.y,
    );
    ctx.quadraticCurveTo(
      bodyPoint(TORSO * 0.78, -16 * scale).x,
      bodyPoint(TORSO * 0.78, -16 * scale).y,
      shB.x,
      shB.y,
    );
    ctx.quadraticCurveTo(
      bodyPoint(TORSO * 1.04, -12 * scale).x,
      bodyPoint(TORSO * 1.04, -12 * scale).y,
      nB.x,
      nB.y,
    );
    ctx.lineTo(nF.x, nF.y);
    ctx.quadraticCurveTo(
      bodyPoint(TORSO * 1.02, 9 * scale).x,
      bodyPoint(TORSO * 1.02, 9 * scale).y,
      shF.x,
      shF.y,
    );
    ctx.quadraticCurveTo(
      bodyPoint(TORSO * 0.82, 16.5 * scale).x,
      bodyPoint(TORSO * 0.82, 16.5 * scale).y,
      chF.x,
      chF.y,
    );
    ctx.quadraticCurveTo(
      bodyPoint(TORSO * 0.3, 13 * scale).x,
      bodyPoint(TORSO * 0.3, 13 * scale).y,
      wF.x,
      wF.y,
    );
    ctx.closePath();
  };
  paintShape(
    torso,
    look.cloth,
    bodyPoint(TORSO * 0.5, -16 * scale),
    bodyPoint(TORSO * 0.5, 16 * scale),
    {
      dark: look.clothDark,
      inside: () => {
        if (look.spots) {
          rosettes(
            hip.x,
            hip.y,
            -40 * scale,
            shoulder.y - 20 * scale,
            40 * scale,
            hipY + 4,
            scale,
            look.spots,
            look.clothDark,
          );
        }
        if (look.mail) {
          mailRings(
            -30 * scale + hip.x,
            shoulder.y - 20 * scale,
            30 * scale + hip.x,
            hipY + 4,
            scale,
            look.clothDark,
          );
        }
        if (look.quilt) {
          quiltLines(
            -30 * scale + hip.x,
            shoulder.y - 20 * scale,
            30 * scale + hip.x,
            hipY + 4,
            scale,
            look.clothDark,
          );
        }
        // the coat's front edge, from the collar to the belt, and frogging across the chest
        ctx.strokeStyle = look.trim;
        ctx.lineWidth = 3 * scale;
        const a = bodyPoint(TORSO + 1 * scale, 4 * scale);
        const m = bodyPoint(TORSO * 0.6, 13 * scale);
        const b = bodyPoint(2 * scale, 9 * scale);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(m.x, m.y, b.x, b.y);
        ctx.stroke();
        if (!look.dress) {
          ctx.lineWidth = 2 * scale;
          for (let i = 0; i < 4; i++) {
            const u = TORSO * (0.5 + i * 0.1);
            const q0 = bodyPoint(u, 5 * scale);
            const q1 = bodyPoint(u, 13 * scale);
            ctx.beginPath();
            ctx.moveTo(q0.x, q0.y);
            ctx.lineTo(q1.x, q1.y);
            ctx.stroke();
            ctx.fillStyle = look.trim;
            ell(ctx, q0.x, q0.y, 1.6 * scale, 1.6 * scale);
          }
        }
      },
    },
  );
  if (look.sash) {
    // a broad sash, its knotted end hanging at the back
    const sb = bodyPoint(1 * scale, -13 * scale);
    const sf = bodyPoint(1 * scale, 13 * scale);
    paintLimb([[sb, sf, 5 * scale, 5 * scale]], look.sash);
    const sway = Math.sin(fighter.clock * 2.4) * 2;
    paintLimb(
      [
        [
          { x: sb.x + 3 * scale, y: sb.y },
          { x: sb.x - 5 * scale + sway, y: sb.y + 21 * scale },
          3.4 * scale,
          2.6 * scale,
        ],
      ],
      look.sash,
    );
  } else {
    path([hipBack, hipFront], 4 * scale, look.trim);
  }
  // neck and head; the head tips a little with the body
  paintLimb(
    [
      [
        bodyPoint(TORSO - 4 * scale, 1 * scale),
        { x: head.x - 1 * scale, y: head.y + 6 * scale },
        5.6 * scale,
        5 * scale,
      ],
    ],
    look.skin,
    { dark: shade(look.skin, -0.4) },
  );
  if (look.mantle) drawFurCape(look.mantle, shoulder, scale);
  if (look.braids) drawBraid(look, head, bodyPoint, TORSO, scale);
  if (look.pearls) drawPearls(look.pearls, bodyPoint, TORSO, scale);
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(pose.lean * 0.5);
  drawHead(fighter, look, HEAD_R, scale);
  drawHat(fighter, look, HEAD_R, scale);
  ctx.restore();
  // the sword arm, and the blade
  paintLimb(
    [
      [shoulder, swordElbow, 7.8 * scale, 6.2 * scale],
      [swordElbow, hand, 6.2 * scale, 5 * scale],
    ],
    look.bareArms ? look.skin : look.cloth,
    { dark: look.bareArms ? null : look.clothDark, spots: look.spots, s: scale },
  );
  if (look.bareArms) {
    woundCloth(swordElbow, hand, 6.6 * scale, look.wraps);
  } else {
    // the cuff at the wrist
    const cf = { x: lerp(swordElbow.x, hand.x, 0.78), y: lerp(swordElbow.y, hand.y, 0.78) };
    const dx = hand.x - swordElbow.x;
    const dy = hand.y - swordElbow.y;
    const len = Math.hypot(dx, dy) || 1;
    path(
      [
        { x: cf.x - (dy / len) * 6 * scale, y: cf.y + (dx / len) * 6 * scale },
        { x: cf.x + (dy / len) * 6 * scale, y: cf.y - (dx / len) * 6 * scale },
      ],
      3.2 * scale,
      look.trim,
    );
  }
  if (!look.noSword) drawBlade(fighter, look, scale, hand, tip, pose.sw);
  fist(hand, scale, look.skin, Math.atan2(hand.y - swordElbow.y, hand.x - swordElbow.x));
  ctx.restore();
}
// a padded coat's stitching: a lattice of diagonal seams
function quiltLines(x0, y0, x1, y1, scale, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3 * scale, 2.5 * scale]);
  const st = 11 * scale;
  const hgt = y1 - y0;
  for (let x = x0 - hgt; x < x1 + hgt; x += st) {
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x + hgt, y1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + hgt, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}
// rows of small rings, for mail
function mailRings(x0, y0, x1, y1, scale, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  const st = 5 * scale;
  for (let y = y0, r = 0; y < y1; y += st * 0.8, r++) {
    for (let x = x0 + (r % 2 ? st / 2 : 0); x < x1; x += st) {
      ctx.beginPath();
      ctx.arc(x, y, st * 0.42, 0, Math.PI);
      ctx.stroke();
    }
  }
}
function drawBlade(fighter, look, scale, hand, tip, swA) {
  const dx = tip.x - hand.x;
  const dy = tip.y - hand.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  // the grip and pommel behind the hand
  const pom = { x: hand.x - ux * 11 * scale, y: hand.y - uy * 11 * scale };
  const hilt = look.hilt || look.trim;
  const bw = look.bladeW || 1; // gear may give a blade its own hilt, a broader blade, or watered steel
  path([pom, hand], 6.5 * scale, INK);
  path([pom, hand], 3.8 * scale, look.wood ? '#6a4628' : '#3a2416');
  ctx.fillStyle = hilt;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(pom.x, pom.y, 3.4 * scale, 0, TAU);
  ctx.fill();
  ctx.stroke();
  if (look.mace) {
    // an iron mace: a wooden haft and a flanged iron head
    const head = { x: lerp(hand.x, tip.x, 0.86), y: lerp(hand.y, tip.y, 0.86) };
    const angle = Math.atan2(dy, dx);
    path([hand, head], 8 * scale, INK);
    path([hand, head], 4.5 * scale, '#5a3e26');
    for (let i = 0; i < 6; i++) {
      const b = angle + (i * TAU) / 6;
      path(
        [head, { x: head.x + Math.cos(b) * 11 * scale, y: head.y + Math.sin(b) * 11 * scale }],
        7 * scale,
        INK,
      );
      path(
        [head, { x: head.x + Math.cos(b) * 10 * scale, y: head.y + Math.sin(b) * 10 * scale }],
        4 * scale,
        '#7a7e84',
      );
    }
    ctx.fillStyle = '#5a5e64';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 7.5 * scale, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ell(ctx, head.x - 2 * scale, head.y - 2.5 * scale, 2.5 * scale, 1.8 * scale);
    return;
  }
  if (look.wood || look.straight) {
    path([hand, tip], 8 * scale, INK);
    path([hand, tip], 4.8 * scale, look.blade);
    if (!look.wood) {
      ctx.globalAlpha *= 0.75;
      path([{ x: lerp(hand.x, tip.x, 0.15), y: lerp(hand.y, tip.y, 0.15) }, tip], 1.4, '#ffffff');
      ctx.globalAlpha /= 0.75;
    } else {
      ctx.globalAlpha *= 0.4;
      path(
        [
          { x: lerp(hand.x, tip.x, 0.1) - uy, y: lerp(hand.y, tip.y, 0.1) + ux },
          { x: tip.x - uy, y: tip.y + ux },
        ],
        1.4,
        '#2a1a0c',
      );
      ctx.globalAlpha /= 0.4;
    }
  } else {
    // a sabre: the blade bows toward its back and widens a little before the point
    const bow = 0.13;
    const mid = { x: (hand.x + tip.x) / 2 + dy * bow, y: (hand.y + tip.y) / 2 - dx * bow };
    curve(hand, mid, tip, (8.4 + 3.4 * (bw - 1)) * scale, INK);
    curve(hand, mid, tip, 5 * bw * scale, shade(look.blade, -0.3));
    curve(
      { x: hand.x + uy * 1.2 * bw * scale, y: hand.y - ux * 1.2 * bw * scale },
      { x: mid.x + uy * 1.4 * bw * scale, y: mid.y - ux * 1.4 * bw * scale },
      tip,
      2.4 * bw * scale,
      look.blade,
    );
    if (look.watered) {
      // watered steel: faint dark ripples along the blade
      ctx.globalAlpha *= 0.55;
      for (const k of [-0.9, 0.2, 1.1]) {
        const o = k * 1.3 * scale;
        const wob = Math.sin(k * 3) * 2 * scale;
        curve(
          { x: lerp(hand.x, mid.x, 0.2) + uy * o, y: lerp(hand.y, mid.y, 0.2) - ux * o },
          { x: mid.x + uy * (o + wob), y: mid.y - ux * (o + wob) },
          {
            x: lerp(mid.x, tip.x, 0.85) + uy * o * 0.5,
            y: lerp(mid.y, tip.y, 0.85) - ux * o * 0.5,
          },
          0.9,
          shade(look.blade, -0.45),
        );
      }
      ctx.globalAlpha /= 0.55;
    }
    ctx.globalAlpha *= 0.85;
    curve(
      { x: lerp(hand.x, mid.x, 0.3), y: lerp(hand.y, mid.y, 0.3) },
      { x: mid.x + uy * 1.8 * scale, y: mid.y - ux * 1.8 * scale },
      tip,
      1.2,
      '#ffffff',
    );
    ctx.globalAlpha /= 0.85;
  }
  // the crossguard
  const gx = -Math.cos(swA) * 9 * scale;
  const gy = Math.sin(swA) * 9 * scale;
  path(
    [
      { x: hand.x - gx, y: hand.y - gy },
      { x: hand.x + gx, y: hand.y + gy },
    ],
    5.6 * scale,
    INK,
  );
  path(
    [
      { x: hand.x - gx, y: hand.y - gy },
      { x: hand.x + gx, y: hand.y + gy },
    ],
    3.4 * scale,
    hilt,
  );
}
/* ---------- Nestan's braid (look.braids) and pearls (look.pearls); in 3D they are view3d/drapes.js and jewels.js ---------- */
// a point on the curve from start through pull to end, at a share of the way (0 to 1)
function onCurve(start, pull, end, share) {
  const rest = 1 - share;
  return {
    x: rest * rest * start.x + 2 * rest * share * pull.x + share * share * end.x,
    y: rest * rest * start.y + 2 * rest * share * pull.y + share * share * end.y,
  };
}

// the near braid, from behind the ear over the shoulder and down the front to the waist, tied with gold
function drawBraid(look, head, bodyPoint, torso, scale) {
  const top = { x: head.x - 2 * scale, y: head.y + 6 * scale };
  // over the shoulder, a little behind the front of the chest, where the pearls hang
  const pull = bodyPoint(torso * 0.92, 13 * scale);
  const end = bodyPoint(torso * 0.12, 12 * scale);
  const points = [];
  for (let i = 0; i <= 12; i++) points.push(onCurve(top, pull, end, i / 12));
  path(points, 8.5 * scale, INK);
  path(points, 6 * scale, look.hair);
  // the plait: a short slanted stroke at each crossing of the strands
  ctx.strokeStyle = shade(look.hair, 0.5);
  ctx.lineWidth = 1.2 * scale;
  for (let i = 2; i < 12; i++) {
    const point = points[i];
    const side = i % 2 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(point.x - 2.4 * scale, point.y - side * 1.6 * scale);
    ctx.lineTo(point.x + 2.4 * scale, point.y + side * 1.6 * scale);
    ctx.stroke();
  }
  ctx.fillStyle = look.braids;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(end.x, end.y, 4 * scale, 2.6 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
}

// two strings of pearls down the front of the chest, the longer one with a gold pendant
function drawPearls(color, bodyPoint, torso, scale) {
  const strings = [
    [
      bodyPoint(torso * 0.99, 4 * scale),
      bodyPoint(torso * 0.9, 13 * scale),
      bodyPoint(torso * 0.7, 16 * scale),
    ],
    [
      bodyPoint(torso * 0.99, 3 * scale),
      bodyPoint(torso * 0.75, 20 * scale),
      bodyPoint(torso * 0.34, 14 * scale),
    ],
  ];
  ctx.fillStyle = color;
  ctx.strokeStyle = shade(color, -0.45);
  ctx.lineWidth = 0.8;
  for (const [from, pull, to] of strings) {
    for (let i = 0; i <= 8; i++) {
      const pearl = onCurve(from, pull, to, i / 8);
      ctx.beginPath();
      ctx.arc(pearl.x, pearl.y, 1.4 * scale, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  }
  const pendant = strings[1][2];
  ctx.fillStyle = '#e3b85a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(pendant.x, pendant.y + 4 * scale, 2.6 * scale, 4.2 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
}

/* ---------- Tinatin's ermine (look.mantle) and circlet (look.circlet); in 3D they are view3d/mantle.js and hats.js ---------- */
// the black tail tips of ermine, in rows across a box (left, top, width, height in pixels); the caller clips them
function ermineTips(left, top, width, height, color, scale) {
  const across = 11 * scale; // pixels between two tips in a row
  const down = 13 * scale; // pixels between two rows
  ctx.fillStyle = color;
  for (let row = 0; row * down < height; row++) {
    const shift = (row % 2) * across * 0.5;
    for (let x = left + shift; x < left + width; x += across) {
      const y = top + row * down;
      ctx.beginPath();
      ctx.moveTo(x, y - 3.2 * scale);
      ctx.quadraticCurveTo(x + 2 * scale, y + 1 * scale, x, y + 2.4 * scale);
      ctx.quadraticCurveTo(x - 2 * scale, y + 1 * scale, x, y - 3.2 * scale);
      ctx.fill();
    }
  }
}

// the long mantle, behind the body from the shoulders to the floor
function drawMantle(fighter, mantle, shoulder, ground, scale) {
  const sway = Math.sin(fighter.clock * 1.6) * 3 - fighter.vx * fighter.facing * 0.02;
  const mantlePath = () => {
    ctx.beginPath();
    ctx.moveTo(shoulder.x + 6 * scale, shoulder.y - 2 * scale);
    ctx.quadraticCurveTo(
      shoulder.x - 34 * scale + sway,
      shoulder.y + 40 * scale,
      shoulder.x - 52 * scale + sway * 1.5,
      ground,
    );
    ctx.lineTo(shoulder.x + 10 * scale, ground);
    ctx.quadraticCurveTo(
      shoulder.x - 6 * scale,
      shoulder.y + 60 * scale,
      shoulder.x + 10 * scale,
      shoulder.y + 8 * scale,
    );
    ctx.closePath();
  };
  const top = shoulder.y - 4 * scale;
  paintShape(
    mantlePath,
    mantle.fur,
    { x: shoulder.x - 50 * scale, y: shoulder.y },
    { x: shoulder.x + 10 * scale, y: shoulder.y },
    {
      line: 2.4,
      inside: () =>
        ermineTips(shoulder.x - 70 * scale, top, 90 * scale, ground - top, mantle.tips, scale),
    },
  );
}

// the short cape of the same fur over the shoulders, in front of the body
function drawFurCape(mantle, shoulder, scale) {
  const capePath = () => {
    ctx.beginPath();
    ctx.ellipse(
      shoulder.x - 2 * scale,
      shoulder.y + 9 * scale,
      21 * scale,
      15 * scale,
      0.1,
      0,
      TAU,
    );
  };
  paintShape(
    capePath,
    mantle.fur,
    { x: shoulder.x - 20 * scale, y: shoulder.y },
    { x: shoulder.x + 20 * scale, y: shoulder.y },
    {
      line: 2.2,
      inside: () =>
        ermineTips(
          shoulder.x - 24 * scale,
          shoulder.y + 2 * scale,
          48 * scale,
          26 * scale,
          mantle.tips,
          scale,
        ),
    },
  );
  ctx.fillStyle = mantle.clasp;
  ell(ctx, shoulder.x + 16 * scale, shoulder.y + 2 * scale, 2.6 * scale, 2.6 * scale);
}

// a thin gold band across the brow, with one stone at the front; drawn in the head's own frame
function drawCirclet(stone, headR, scale) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.4 * scale;
  ctx.beginPath();
  ctx.ellipse(0, -headR * 0.5, headR * 1.02, headR * 0.26, -0.18, Math.PI * 0.95, Math.PI * 2.05);
  ctx.stroke();
  ctx.strokeStyle = '#e3b85a';
  ctx.lineWidth = 2.2 * scale;
  ctx.stroke();
  ctx.fillStyle = stone;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(headR * 0.9, -headR * 0.68, 2.2 * scale, 2.8 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
}

// hats and crowns, in the head's own frame (head centre at 0, 0)
function drawHat(fighter, look, headR, scale) {
  const hd = { x: 0, y: 0 };
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  if (look.hat === 'helm') {
    // a pointed steel helmet with a mail curtain over the nape
    const helm = () => {
      ctx.beginPath();
      ctx.moveTo(-headR - 3, -2 * scale);
      ctx.quadraticCurveTo(-headR - 1, -headR * 1.45, 0, -headR * 2.15);
      ctx.quadraticCurveTo(headR + 1, -headR * 1.45, headR + 3, -3 * scale);
      ctx.closePath();
    };
    ctx.fillStyle = '#5e6268';
    ctx.beginPath();
    ctx.moveTo(-headR - 2, -4 * scale);
    ctx.lineTo(-headR - 4, headR * 0.75);
    ctx.quadraticCurveTo(-headR * 0.4, headR * 0.95, -headR * 0.1, headR * 0.5);
    ctx.lineTo(-headR * 0.1, -4 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    mailRings(-headR - 3, -2 * scale, -headR * 0.1, headR * 0.8, scale * 0.7, '#3a3d42');
    paintShape(
      helm,
      '#8a8f96',
      { x: -headR, y: -headR },
      { x: headR, y: -headR * 1.4 },
      { dark: '#4a4e54' },
    );
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(headR * 0.35, -headR * 1.2, 2 * scale, headR * 0.45, 0.5, 0, TAU);
    ctx.fill();
    path(
      [
        { x: -headR - 3, y: -3 * scale },
        { x: headR + 3, y: -3 * scale },
      ],
      3.4 * scale,
      look.trim,
    );
    if (look.plume) {
      ctx.save();
      ctx.translate(0, -headR * 2.1);
      ctx.rotate(-0.5 + Math.sin(fighter.clock * 2) * 0.06);
      paintShape(
        () => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(7 * scale, -14 * scale, -2 * scale, -27 * scale);
          ctx.quadraticCurveTo(-6 * scale, -12 * scale, 0, 0);
        },
        look.plume,
        { x: -4 * scale, y: 0 },
        { x: 4 * scale, y: 0 },
        { line: 1.5 },
      );
      ctx.restore();
    }
  } else if (look.hat === 'cap') {
    const cap = () => {
      ctx.beginPath();
      ctx.ellipse(
        hd.x - 1,
        hd.y - headR * 0.82,
        headR + 3,
        headR * 0.78,
        -0.08,
        Math.PI * 0.97,
        Math.PI * 2.05,
      );
      ctx.closePath();
    };
    paintShape(
      cap,
      look.capCol || '#2a211b',
      { x: -headR, y: -headR },
      { x: headR, y: -headR },
      {},
    );
    path(
      [
        { x: -headR - 3, y: -headR * 0.62 },
        { x: headR + 3, y: -headR * 0.72 },
      ],
      4 * scale,
      shade(look.capCol || '#2a211b', -0.35),
    );
  } else if (look.hat === 'panther') {
    // a round cap of the same spotted skin, as in the 1646 manuscript
    const cap = () => {
      ctx.beginPath();
      ctx.moveTo(hd.x - headR - 3, hd.y - headR * 0.35);
      ctx.quadraticCurveTo(
        hd.x - headR * 1.1,
        hd.y - headR * 1.85,
        hd.x + headR * 0.1,
        hd.y - headR * 1.8,
      );
      ctx.quadraticCurveTo(
        hd.x + headR * 1.25,
        hd.y - headR * 1.6,
        hd.x + headR + 3,
        hd.y - headR * 0.45,
      );
      ctx.closePath();
    };
    const { fur, furDark, spots } = look.pelt || {
      fur: look.spots ? look.cloth : '#c8953f',
      furDark: look.clothDark || '#8a6a3a',
      spots: look.spots || '#3a2410',
    };
    paintShape(
      cap,
      fur,
      { x: -headR, y: -headR },
      { x: headR, y: -headR * 1.5 },
      {
        dark: furDark,
        inside: () =>
          rosettes(
            hd.x,
            hd.y,
            hd.x - headR - 4,
            hd.y - headR * 2,
            hd.x + headR + 4,
            hd.y - headR * 0.3,
            scale * 0.8,
            spots,
            furDark,
          ),
      },
    );
    paintLimb(
      [
        [
          { x: hd.x - headR - 3, y: hd.y - headR * 0.4 },
          { x: hd.x + headR + 3, y: hd.y - headR * 0.5 },
          2.2 * scale,
          2.2 * scale,
        ],
      ],
      furDark,
    );
  } else if (look.hat === 'turban') {
    // a full wrapped turban; a jewel and an upright feather (the aigrette) for those who wear one
    const color = look.turban || '#f0e6d0';
    const wrapT = () => {
      ctx.beginPath();
      ctx.ellipse(
        hd.x - 1,
        hd.y - headR * 0.92,
        headR + 6,
        headR * 1.04,
        -0.06,
        Math.PI * 0.9,
        Math.PI * 2.1,
      );
      ctx.closePath();
    };
    paintShape(
      wrapT,
      color,
      { x: -headR, y: 0 },
      { x: headR * 0.6, y: -headR * 1.6 },
      {
        inside: () => {
          ctx.strokeStyle = shade(color, -0.4);
          ctx.lineWidth = 1.8;
          for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.moveTo(hd.x - headR - 7, hd.y - headR * (0.4 + i * 0.3));
            ctx.quadraticCurveTo(
              hd.x - 2,
              hd.y - headR * (0.92 + i * 0.28),
              hd.x + headR + 7,
              hd.y - headR * (0.55 + i * 0.34),
            );
            ctx.stroke();
          }
          ctx.strokeStyle = shade(color, 0.5);
          ctx.lineWidth = 1.2;
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(hd.x - headR * 0.4, hd.y - headR * (0.55 + i * 0.3));
            ctx.quadraticCurveTo(
              hd.x + headR * 0.2,
              hd.y - headR * (0.85 + i * 0.28),
              hd.x + headR * 0.8,
              hd.y - headR * (0.68 + i * 0.32),
            );
            ctx.stroke();
          }
        },
      },
    );
    if (look.plume) {
      ctx.save();
      ctx.translate(hd.x + headR * 0.3, hd.y - headR * 1.55);
      ctx.rotate(-0.3 + Math.sin(fighter.clock * 2) * 0.05);
      paintShape(
        () => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(6 * scale, -12 * scale, 1 * scale, -26 * scale);
          ctx.quadraticCurveTo(-5 * scale, -12 * scale, 0, 0);
        },
        look.plume,
        { x: -4 * scale, y: 0 },
        { x: 4 * scale, y: 0 },
        {
          line: 1.5,
          inside: () => {
            ctx.strokeStyle = shade(look.plume, -0.35);
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(1 * scale, -12 * scale, 1 * scale, -25 * scale);
            ctx.stroke();
          },
        },
      );
      ctx.restore();
    }
    const jg = ctx.createRadialGradient(
      hd.x + headR * 0.35,
      hd.y - headR * 1.26,
      0,
      hd.x + headR * 0.4,
      hd.y - headR * 1.2,
      4 * scale,
    );
    jg.addColorStop(0, '#fff2c0');
    jg.addColorStop(0.4, look.trim);
    jg.addColorStop(1, shade(look.trim, -0.4));
    ctx.fillStyle = jg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(hd.x + headR * 0.4, hd.y - headR * 1.2, 3.4 * scale, 3.8 * scale, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  } else if (look.hat === 'veil') {
    // the veil's hood over the head and brow
    const color = look.veil || '#f2ecde';
    const hood = () => {
      ctx.beginPath();
      ctx.arc(hd.x - 1, hd.y, headR + 2.5, Math.PI * 0.7, Math.PI * 1.72);
      ctx.quadraticCurveTo(
        hd.x + headR * 0.85,
        hd.y - headR * 0.75,
        hd.x + headR * 0.45,
        hd.y - headR * 0.5,
      );
      ctx.quadraticCurveTo(
        hd.x - headR * 0.25,
        hd.y - headR * 0.15,
        hd.x - headR * 0.25,
        hd.y + headR * 1.0,
      );
      ctx.closePath();
    };
    paintShape(hood, color, { x: -headR, y: 0 }, { x: headR * 0.5, y: -headR }, { line: 2.2 });
  } else if (look.hat === 'scarf') {
    const sway = Math.sin(fighter.clock * 3) * 5;
    const color = look.scarf || '#5a3a28';
    paintShape(
      () => {
        ctx.beginPath();
        ctx.arc(hd.x, hd.y - 1, headR + 1.5, Math.PI * 1.0, Math.PI * 1.98);
        ctx.quadraticCurveTo(
          hd.x + headR * 0.4,
          hd.y - headR * 0.5,
          hd.x - headR * 0.2,
          hd.y - headR * 0.35,
        );
        ctx.closePath();
      },
      color,
      { x: -headR, y: 0 },
      { x: headR, y: -headR },
      {},
    );
    paintShape(
      () => {
        ctx.beginPath();
        ctx.moveTo(hd.x - headR, hd.y - 4);
        ctx.quadraticCurveTo(hd.x - headR - 14, hd.y + sway, hd.x - headR - 26, hd.y + 12 + sway);
        ctx.lineTo(hd.x - headR - 16, hd.y + 4 + sway);
        ctx.closePath();
      },
      color,
      { x: -headR - 20, y: 0 },
      { x: -headR, y: 0 },
      { line: 2 },
    );
  }
  if (look.circlet) drawCirclet(look.circlet, headR, scale);
  if (look.crown) {
    const cy = hd.y - headR * 0.78;
    const crown = () => {
      ctx.beginPath();
      ctx.moveTo(hd.x - headR * 0.85, cy);
      for (let i = 0; i <= 4; i++) {
        ctx.lineTo(
          hd.x - headR * 0.85 + i * headR * 0.425,
          cy - (i % 2 === 0 ? 11 * scale : 4.5 * scale),
        );
      }
      ctx.lineTo(hd.x + headR * 0.85, cy);
      ctx.closePath();
    };
    paintShape(
      crown,
      '#e3b85a',
      { x: -headR, y: cy },
      { x: headR, y: cy - 10 * scale },
      { dark: '#9a6a1e', line: 2 },
    );
    for (const [x, color] of [
      [-0.42, '#b02e36'],
      [0, '#3a7a9a'],
      [0.42, '#b02e36'],
    ]) {
      ctx.fillStyle = color;
      ell(ctx, hd.x + headR * x, cy - 3 * scale, 1.8 * scale, 1.8 * scale);
    }
  }
}

/* ---------- beasts: the lion and the panther (look.beast) ----------
   They take the same states as a swordsman, drawn as a great cat. Windup rears back and cocks a forepaw (high: raised
   to strike at the head; low: drawn back to rake at the legs), strike lunges and rakes with it. The claws are the
   "blade": the glint shows there. Kneel lies dead on its side. Guard high or low is the head held up or low.
   Look fields: beast, fur, furDark, belly, mane (a lion), spots (a panther). */
export const BEAST_POSE = {
  idle: { lunge: 0, rear: 0, crouch: 0.25, paw: 0, lie: 0 },
  windup: { lunge: -0.25, rear: 1, crouch: 0.45, paw: 1, lie: 0 },
  strike: { lunge: 1, rear: 0, crouch: 0.1, paw: 1, lie: 0 },
  overextended: { lunge: 1.15, rear: 0, crouch: 0.55, paw: 0.5, lie: 0 },
  recover: { lunge: 0.4, rear: 0, crouch: 0.3, paw: 0.3, lie: 0 },
  hurt: { lunge: -0.5, rear: 0.55, crouch: 0.1, paw: 0, lie: 0 },
  parried: { lunge: -0.6, rear: 0.85, crouch: 0, paw: 0.15, lie: 0 },
  broken: { lunge: -0.2, rear: 0, crouch: 1, paw: 0, lie: 0 },
  kneel: { lunge: 0, rear: 0, crouch: 0, paw: 0, lie: 1 },
};
export const BEAST_ALIAS = { stagger: 'parried', guardHit: 'hurt', down: 'kneel' };
export function drawBeast(fighter, ground) {
  const scale = fighter.scale;
  const look = fighter.look;
  const lion = look.beast === 'lion';
  const tgt = BEAST_POSE[BEAST_ALIAS[fighter.state] || fighter.state] || BEAST_POSE.idle;
  const line = fighter.atk ? fighter.atk.line : fighter.line;
  if (!fighter.bp) fighter.bp = { ...tgt, head: 1, clock: fighter.clock, cx: null, cy: null }; // a beast first drawn lying dead starts so
  const bp = fighter.bp;
  const dt = Math.max(0, Math.min(0.1, fighter.clock - bp.clock));
  bp.clock = fighter.clock;
  const k =
    1 -
    Math.exp(
      -dt *
        (fighter.state === 'strike'
          ? 30
          : fighter.state === 'kneel'
            ? 4
            : fighter.state === 'windup'
              ? 9
              : 12),
    );
  for (const key in tgt) bp[key] = lerp(bp[key], tgt[key], k);
  bp.head = lerp(bp.head, fighter.guard === 'low' ? 0 : 1, 1 - Math.exp(-dt * 8));

  const bodyY =
    ground -
    (64 - bp.crouch * 13 - bp.lie * 38) * scale +
    Math.sin(fighter.clock * 2.4) * 1.5 * scale * (1 - bp.lie);
  const bx = (bp.lunge * 40 - bp.rear * 14) * scale;
  const tilt = -bp.rear * 0.32 + bp.lunge * 0.05;
  const rot = (x, y) => ({
    x: bx + x * Math.cos(tilt) - y * Math.sin(tilt),
    y: bodyY + x * Math.sin(tilt) + y * Math.cos(tilt),
  });
  const shoulder = rot(44 * scale, -2 * scale);
  const neck = rot(60 * scale, -12 * scale);
  // the striking forepaw: where the claws go for this line
  const wind = fighter.state === 'windup';
  const claw =
    line === 'high'
      ? wind
        ? { x: shoulder.x + 60 * scale, y: ground - 160 * scale }
        : { x: shoulder.x + 94 * scale, y: ground - 142 * scale }
      : wind
        ? { x: shoulder.x - 8 * scale, y: ground - 54 * scale }
        : { x: shoulder.x + 94 * scale, y: ground - 68 * scale };
  const ck = 1 - Math.exp(-dt * (fighter.state === 'strike' ? 34 : 14));
  if (bp.paw < 0.05 || bp.cx == null) {
    bp.cx = claw.x;
    bp.cy = claw.y;
  } else {
    bp.cx = lerp(bp.cx, claw.x, ck);
    bp.cy = lerp(bp.cy, claw.y, ck);
  }
  const legFoot = (J, ph, front) => {
    const st = {
      x: J.x + Math.sin(fighter.walk + ph) * 15 * scale + (front ? 4 : -4) * scale,
      y:
        ground -
        Math.max(0, Math.cos(fighter.walk + ph)) *
          9 *
          scale *
          Math.min(1, Math.abs(Math.sin(fighter.walk))),
    };
    const lie = { x: J.x + (front ? 46 : 30) * scale, y: ground - (front ? 8 : 4) * scale };
    return { x: lerp(st.x, lie.x, bp.lie), y: lerp(st.y, lie.y, bp.lie) };
  };
  const legPts = (J, F, front) => {
    const m = { x: (J.x + F.x) / 2 + (front ? 3 : -11) * scale, y: (J.y + F.y) / 2 };
    return [J, m, F];
  };
  const hx = neck.x + (20 + bp.lunge * 6) * scale;
  const hy = lerp(neck.y - (6 + bp.head * 12 - bp.rear * 4) * scale, ground - 20 * scale, bp.lie);
  const pawFoot = legFoot(shoulder, 0, true);
  const paw = { x: lerp(pawFoot.x, bp.cx, bp.paw), y: lerp(pawFoot.y, bp.cy, bp.paw) };
  fighter.tipW = { x: fighter.x + paw.x * fighter.facing, y: paw.y };
  fighter.handW = { x: fighter.x + shoulder.x * fighter.facing, y: shoulder.y };
  fighter.headY = hy - (lion ? 34 : 22) * scale;
  if (fighter.state === 'strike') {
    fighter.trail.push({
      x: fighter.tipW.x,
      y: fighter.tipW.y,
      hx: fighter.handW.x,
      hy: fighter.handW.y,
    });
    if (fighter.trail.length > 8) fighter.trail.shift();
  } else if (fighter.trail.length) {
    fighter.trail.splice(0, 2);
  }

  ctx.save();
  ctx.globalAlpha = fighter.alpha;
  ctx.translate(fighter.x, 0);
  ctx.scale(fighter.facing, 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(25,15,8,0.3)';
  ell(ctx, bx, ground + 3, 92 * scale, 9 * scale);
  // the far legs, in shadow
  limb(
    legPts(
      rot(-40 * scale, 2 * scale),
      legFoot(rot(-40 * scale, 2 * scale), Math.PI, false),
      false,
    ),
    14 * scale,
    look.furDark,
  );
  limb(
    legPts(rot(38 * scale, 4 * scale), legFoot(rot(38 * scale, 4 * scale), Math.PI, true), true),
    13 * scale,
    look.furDark,
  );
  // the tail, with a dark tuft for the lion
  const tb = rot(-68 * scale, -10 * scale);
  const sway = Math.sin(fighter.clock * 2) * 10 * scale;
  const tm = {
    x: tb.x - 40 * scale,
    y: lerp(tb.y - 30 * scale + sway, ground - 10 * scale, bp.lie),
  };
  const te = { x: tb.x - 70 * scale, y: lerp(tb.y - 6 * scale - sway, ground - 6 * scale, bp.lie) };
  curve(tb, tm, te, 9 * scale, INK);
  curve(tb, tm, te, 5.5 * scale, look.fur);
  if (lion) {
    ctx.fillStyle = look.mane;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(te.x, te.y, 7 * scale, 5 * scale, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  // the body: barrel, chest and haunch
  const body = () => {
    ctx.beginPath();
    const o = rot(0, 0);
    ctx.ellipse(o.x, o.y, 66 * scale, 25 * scale, tilt, 0, TAU);
    const ch = rot(36 * scale, 3 * scale);
    ctx.moveTo(ch.x + 30 * scale, ch.y);
    ctx.ellipse(ch.x, ch.y, 30 * scale, 29 * scale, tilt, 0, TAU);
    const hp = rot(-42 * scale, 1 * scale);
    ctx.moveTo(hp.x + 28 * scale, hp.y);
    ctx.ellipse(hp.x, hp.y, 28 * scale, 27 * scale, tilt, 0, TAU);
  };
  ctx.fillStyle = look.fur;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  body();
  ctx.stroke();
  body();
  ctx.fill();
  ctx.save();
  body();
  ctx.clip();
  ctx.fillStyle = look.belly;
  const bl = rot(0, 20 * scale);
  ctx.beginPath();
  ctx.ellipse(bl.x, bl.y, 70 * scale, 12 * scale, tilt, 0, TAU);
  ctx.fill();
  ctx.fillStyle = look.furDark;
  ctx.globalAlpha = 0.35 * fighter.alpha;
  const bk = rot(0, -24 * scale);
  ctx.beginPath();
  ctx.ellipse(bk.x, bk.y, 70 * scale, 9 * scale, tilt, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = fighter.alpha;
  if (look.spots) {
    rosettes(
      bx,
      bodyY,
      bx - 110 * scale,
      bodyY - 40 * scale,
      bx + 90 * scale,
      bodyY + 40 * scale,
      scale * 1.5,
      look.spots,
      look.fur,
    );
  }
  ctx.restore();
  // the near legs; the near forepaw is the one that strikes
  limb(
    legPts(rot(-46 * scale, 6 * scale), legFoot(rot(-46 * scale, 6 * scale), 0.4, false), false),
    16 * scale,
    look.fur,
  );
  if (look.spots) {
    limbSpots(
      legPts(rot(-46 * scale, 6 * scale), legFoot(rot(-46 * scale, 6 * scale), 0.4, false), false),
      scale,
      look.spots,
    );
  }
  const pawLeg =
    bp.paw > 0.05
      ? [
          shoulder,
          {
            x: lerp(shoulder.x, paw.x, 0.5) + 6 * scale,
            y: lerp(shoulder.y, paw.y, 0.5) + 6 * scale,
          },
          paw,
        ]
      : legPts(shoulder, paw, true);
  limb(pawLeg, 15 * scale, look.fur);
  if (look.spots) limbSpots(pawLeg, scale, look.spots);
  ctx.fillStyle = look.fur;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(paw.x + 3 * scale, paw.y, 8 * scale, 6 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  if (bp.paw > 0.3) {
    ctx.strokeStyle = '#f6f0e0';
    ctx.lineWidth = 1.8 * scale;
    ctx.globalAlpha = bp.paw * fighter.alpha;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(paw.x + 8 * scale, paw.y + i * 4 * scale);
      ctx.quadraticCurveTo(
        paw.x + 15 * scale,
        paw.y + i * 4 * scale - 2 * scale,
        paw.x + 16 * scale,
        paw.y + i * 4 * scale + 4 * scale,
      );
      ctx.stroke();
    }
    ctx.globalAlpha = fighter.alpha;
  }
  // the head; the mouth opens to roar as it strikes
  const roar = fighter.state === 'windup' || fighter.state === 'strike' ? 1 : 0;
  const dead = bp.lie > 0.6;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  if (lion) {
    ctx.fillStyle = look.mane;
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const angle = (i / 18) * TAU;
      const r = (i % 2 ? 30 : 37) * scale;
      const px = hx - 8 * scale + Math.cos(angle) * r * 0.9;
      const py = hy + 4 * scale + Math.sin(angle) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = look.maneLight || look.furDark;
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const a = 1.9 + i * 0.36;
      ctx.beginPath();
      ctx.moveTo(
        hx - 8 * scale + Math.cos(a) * 14 * scale,
        hy + 4 * scale + Math.sin(a) * 16 * scale,
      );
      ctx.lineTo(
        hx - 8 * scale + Math.cos(a) * 28 * scale,
        hy + 4 * scale + Math.sin(a) * 31 * scale,
      );
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
  } else {
    limb([neck, { x: hx - 6 * scale, y: hy + 6 * scale }], 20 * scale, look.fur);
  }
  const HEAD_R = (lion ? 18 : 15) * scale;
  ctx.fillStyle = look.fur;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(hx - 6 * scale, hy - HEAD_R * 0.75, 5.5 * scale, 5 * scale, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(hx, hy, HEAD_R, HEAD_R * 0.86, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  if (look.spots) {
    ctx.fillStyle = look.spots;
    for (const [sx, sy] of [
      [-6, -6],
      [-1, -9],
      [-9, 1],
      [3, -4],
    ]) {
      ell(ctx, hx + sx * scale, hy + sy * scale, 1.6 * scale, 1.3 * scale);
    }
  }
  ctx.fillStyle = look.belly;
  ctx.beginPath();
  ctx.ellipse(hx + HEAD_R * 0.7, hy + HEAD_R * 0.3, HEAD_R * 0.55, HEAD_R * 0.42, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  if (roar && !dead) {
    ctx.fillStyle = '#5a1a14';
    ctx.beginPath();
    ctx.moveTo(hx + HEAD_R * 0.3, hy + HEAD_R * 0.5);
    ctx.lineTo(hx + HEAD_R * 1.25, hy + HEAD_R * 0.55);
    ctx.lineTo(hx + HEAD_R * 1.05, hy + HEAD_R * 1.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f6f0e0';
    ctx.beginPath();
    ctx.moveTo(hx + HEAD_R * 1.05, hy + HEAD_R * 0.58);
    ctx.lineTo(hx + HEAD_R * 1.12, hy + HEAD_R * 0.82);
    ctx.lineTo(hx + HEAD_R * 1.18, hy + HEAD_R * 0.57);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2418';
  ell(ctx, hx + HEAD_R * 1.18, hy + HEAD_R * 0.12, 3.2 * scale, 2.4 * scale);
  if (dead) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx + HEAD_R * 0.15, hy - HEAD_R * 0.2);
    ctx.lineTo(hx + HEAD_R * 0.55, hy - HEAD_R * 0.15);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#e8c040';
    ell(ctx, hx + HEAD_R * 0.35, hy - HEAD_R * 0.2, 3.4 * scale, 2.6 * scale);
    ctx.fillStyle = INK;
    ell(ctx, hx + HEAD_R * 0.42, hy - HEAD_R * 0.2, 1.3 * scale, 2.2 * scale);
  }
  ctx.restore();
}
