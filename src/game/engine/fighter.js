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
   A look with beast: 'lion' or 'panther' is drawn as a great cat instead (see drawBeast). */

export const P = {
  guardHigh: { lean: 0.05, fT: 0.42, fS: 0.05, bT: -0.32, bS: -0.25, sU: 0.75, sF: 2.0, sw: 2.55, oU: 0.35, oF: 1.1 },
  guardLow: { lean: 0.12, fT: 0.5, fS: 0.0, bT: -0.38, bS: -0.35, sU: 0.55, sF: 1.15, sw: 1.25, oU: 0.3, oF: 0.9 },
  windHigh: { lean: -0.18, fT: 0.3, fS: 0.1, bT: -0.4, bS: -0.35, sU: 2.7, sF: 3.1, sw: 3.7, oU: 0.9, oF: 1.6 },
  strikeHigh: { lean: 0.32, fT: 0.75, fS: 0.05, bT: -0.55, bS: -0.5, sU: 1.7, sF: 1.5, sw: 1.15, oU: -0.4, oF: -0.2 },
  windLow: { lean: -0.12, fT: 0.4, fS: 0.15, bT: -0.45, bS: -0.45, sU: -0.5, sF: -0.4, sw: -1.0, oU: 0.8, oF: 1.4 },
  strikeLow: { lean: 0.38, fT: 0.9, fS: 0.1, bT: -0.6, bS: -0.7, sU: 1.35, sF: 1.45, sw: 1.7, oU: -0.5, oF: -0.3 },
  parry: { lean: -0.05, fT: 0.4, fS: 0.05, bT: -0.4, bS: -0.3, sU: 1.1, sF: 2.4, sw: 3.05, oU: 0.6, oF: 1.7 },
  hurt: { lean: -0.3, fT: 0.25, fS: 0.2, bT: -0.45, bS: -0.3, sU: 0.3, sF: 0.6, sw: 0.5, oU: -0.6, oF: -0.3 },
  stagger: { lean: -0.45, fT: 0.15, fS: 0.25, bT: -0.55, bS: -0.4, sU: -0.6, sF: -0.4, sw: -0.6, oU: -0.9, oF: -0.5 },
  dodge: { lean: 0.15, fT: 0.65, fS: 0.0, bT: -0.25, bS: -0.7, sU: 0.5, sF: 1.0, sw: 1.0, oU: 0.4, oF: 1.2 },
  kneel: { lean: 0.35, fT: 1.4, fS: 0.0, bT: -0.1, bS: -1.6, sU: 0.2, sF: 0.4, sw: 0.15, oU: 0.9, oF: 1.9 },
  broken: { lean: 0.3, fT: 0.5, fS: 0.1, bT: -0.3, bS: -0.5, sU: 0.1, sF: 0.2, sw: 0.1, oU: 0.2, oF: 0.3 },
  stand: { lean: 0.0, fT: 0.14, fS: 0.02, bT: -0.12, bS: -0.06, sU: 0.12, sF: 0.22, sw: 0.12, oU: -0.08, oF: 0.1 },
  gesture: { lean: 0.04, fT: 0.16, fS: 0.02, bT: -0.12, bS: -0.06, sU: 0.75, sF: 1.35, sw: 1.2, oU: -0.05, oF: 0.15 },
  heart: { lean: 0.06, fT: 0.14, fS: 0.02, bT: -0.12, bS: -0.06, sU: 0.35, sF: 2.6, sw: 2.6, oU: -0.08, oF: 0.1 },
  grief: { lean: 0.45, fT: 0.3, fS: 0.0, bT: -0.15, bS: -0.2, sU: 0.9, sF: 2.9, sw: 0.2, oU: 0.8, oF: 2.8 },
};
export const POSE_KEYS = Object.keys(P.guardHigh);

export const LOOK = {
  // the 1646 manuscript: a saffron coat over violet trousers, a white turban with a feather; Zichy gives him a moustache
  avtandil: { cloth: '#d6a12e', clothDark: '#a5761c', trim: '#8e2b22', leg: '#6a4a8a', legDark: '#4a3266', skin: '#d9a27a', hair: '#2a1a12', sash: '#8e2b22', boots: '#c4521f', coat: 0.3, hat: 'turban', turban: '#f2ead8', plume: '#f8f4ec', moustache: true, blade: '#d8dde2', horse: '#8a5a32' },
  shermadin: { cloth: '#4f7a3a', clothDark: '#355426', trim: '#c9b27a', leg: '#5a4a3a', legDark: '#3e3328', skin: '#c99470', hair: '#3a2414', sash: '#a8853a', boots: '#5a3a22', coat: 0.5, hat: 'cap', capCol: '#5a3a22', moustache: true, blade: '#8a5a2b', wood: true },
  bandit: { cloth: '#8a6a44', clothDark: '#5e472d', trim: '#3a2b1d', leg: '#3b3127', legDark: '#28211a', skin: '#b98560', hair: '#1d1510', boots: '#3a2a1c', blade: '#bfc4c8', hat: 'scarf', mask: true },
  chief: { cloth: '#2b1d1d', clothDark: '#1a1111', trim: '#9b2c22', leg: '#3a2a22', legDark: '#221816', skin: '#b07a58', hair: '#120c0a', sash: '#9b2c22', boots: '#1a1210', coat: 0.45, cape: '#5a1d18', blade: '#c9ced2', hat: 'helm', beard: true },
  // an old king in a long crimson robe and a mantle, white-bearded and crowned
  rostevan: { cloth: '#b02e36', clothDark: '#7a1e26', trim: '#e3b85a', leg: '#6a3a2a', legDark: '#4a281e', skin: '#d6a27c', hair: '#e8e4dc', sash: '#e3b85a', boots: '#d9a441', coat: 0.95, cape: '#efe0b8', blade: '#d8dde2', beard: true, crown: true, noSword: true, horse: '#e8e2d6' },
  // a crowned princess under a white veil, in a rose gown
  tinatin: { cloth: '#b8405a', clothDark: '#7e2a3e', trim: '#f0c860', leg: '#7e2a3e', legDark: '#5a1e2c', skin: '#e2b08c', hair: '#1b120c', dress: true, longHair: true, hat: 'veil', veil: '#f6f0e4', crown: true, noSword: true },
  // the 1646 manuscript: a black robe and a white veil
  asmat: { cloth: '#26222c', clothDark: '#16131a', trim: '#d8cdb0', leg: '#16131a', legDark: '#0e0c12', skin: '#d8a682', hair: '#24160e', dress: true, hat: 'veil', veil: '#efe8d8', noSword: true },
  // the 1646 manuscript: a coat and a round cap of panther skin, cream with black rosettes, over orange trousers
  tariel: { cloth: '#e4cf9a', clothDark: '#b9975a', trim: '#7a4a1e', spots: '#2a1a0c', leg: '#c8621f', legDark: '#8e4416', skin: '#d4a07a', hair: '#1a0f08', sash: '#7a4a1e', boots: '#5a3a1e', coat: 0.62, hat: 'panther', blade: '#d8dde2', horse: '#1c1714' },
  traveller: { cloth: '#6d7a8a', clothDark: '#4a5462', trim: '#b8a070', leg: '#3a3a3a', legDark: '#2a2a2a', skin: '#c99470', hair: '#2a1a12', sash: '#b8a070', boots: '#4a3a2a', coat: 0.6, hat: 'scarf', scarf: '#d8cdb0', blade: '#c0c4c8', noSword: true },
  servant: { cloth: '#c8b89a', clothDark: '#9a8a6c', trim: '#8e2b22', leg: '#5a4a3a', legDark: '#3e3328', skin: '#c99470', hair: '#2a1a12', sash: '#8e2b22', boots: '#5a3a22', coat: 0.55, hat: 'turban', turban: '#e8dcc0', noSword: true },
};

export function makeFighter(o) {
  return {
    name: o.name, x: o.x, facing: o.facing, hp: o.hp || 100, maxHp: o.hp || 100, comp: o.comp || 100, maxComp: o.comp || 100, compDelay: 0,
    look: typeof o.look === 'string' ? LOOK[o.look] : o.look, scale: o.scale || 1, state: o.state || 'idle', t: 0, vx: 0, guard: 'high', line: 'high',
    pose: { ...(P[o.pose] || P.guardHigh) }, clock: Math.random() * 10, walk: 0, walking: false, trail: [], invuln: 0, dodgeCd: 0,
    parryAt: -99, lastPress: -99, buffer: null, think: 1.2, combo: 0, atk: null, resolved: false, dodged: false,
    recoverT: 0.35, chain: 0, chainT: 0, glint: null, glinted: false, counter: false, wantSwitch: false, flash: 0, ai: o.ai || null,
    tipW: { x: o.x, y: GROUND - 120 }, handW: { x: o.x, y: GROUND - 100 }, headY: GROUND - 190, alpha: 1,
  };
}
export function setState(f, s) { f.state = s; f.t = 0; }
export function poseFor(f) {
  const line = f.atk ? f.atk.line : f.line;
  switch (f.state) {
    case 'windup': return line === 'high' ? P.windHigh : P.windLow;
    case 'strike': return line === 'high' ? P.strikeHigh : P.strikeLow;
    case 'recover': return f.t < 0.08 ? (line === 'high' ? P.strikeHigh : P.strikeLow) : (f.guard === 'low' ? P.guardLow : P.guardHigh);
    case 'overextended': return line === 'high' ? P.strikeHigh : P.strikeLow;
    case 'block': return P.parry;
    case 'guardHit': return f.guard === 'low' ? P.guardLow : P.guardHigh;
    case 'hurt': return P.hurt;
    case 'stagger': case 'parried': return P.stagger;
    case 'broken': return P.broken;
    case 'dodge': return P.dodge;
    case 'kneel': case 'down': return P.kneel;
    case 'switch': return f.guard === 'high' ? P.guardLow : P.guardHigh;
    case 'stand': return P.stand;
    case 'talk': return Math.sin(f.clock * 2.6) > -0.2 ? P.gesture : P.stand;
    case 'heart': return P.heart;
    case 'grief': return P.grief;
    default: return f.guard === 'low' ? P.guardLow : P.guardHigh;
  }
}
export function animate(f, dt) {
  f.clock += dt;
  const target = poseFor(f);
  let speed = 14;
  if (f.state === 'strike') speed = 42;
  else if (f.state === 'windup') speed = f.ai ? 7 : 30;
  else if (f.state === 'block' || f.state === 'dodge') speed = 30;
  else if (f.state === 'kneel' || f.state === 'down') speed = 5;
  else if (f.state === 'talk' || f.state === 'stand') speed = 5;
  const k = 1 - Math.exp(-dt * speed);
  for (const key of POSE_KEYS) f.pose[key] = lerp(f.pose[key], target[key], k);
  if (f.walking) f.walk += dt * 9; else f.walk = lerp(f.walk, Math.round(f.walk / Math.PI) * Math.PI, 1 - Math.exp(-dt * 10));
  f.flash = Math.max(0, f.flash - dt);
}

export function path(pts, w, col) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}
export function limb(pts, w, col) { path(pts, w + 4, INK); path(pts, w, col); }
export function curve(a, c, b, w, col) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(c.x, c.y, b.x, b.y); ctx.stroke();
}
// panther rosettes inside the current path, on a grid fixed to the body so they move with it
export function rosettes(ox, oy, x0, y0, x1, y1, s, col, ground) {
  const step = 10 * s;
  for (let gy = Math.floor((y0 - oy) / step) - 1; gy * step + oy < y1 + step; gy++) {
    for (let gx = Math.floor((x0 - ox) / step) - 1; gx * step + ox < x1 + step; gx++) {
      const h = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453, r = h - Math.floor(h);
      const x = ox + gx * step + (gy % 2 ? step / 2 : 0) + (r - 0.5) * 4 * s, y = oy + gy * step + (r - 0.5) * 3 * s;
      ctx.fillStyle = col; ell(ctx, x, y, 2.8 * s, 2.3 * s);
      ctx.fillStyle = ground; ell(ctx, x + 0.3 * s, y, 1.2 * s, 0.9 * s);
    }
  }
}
// a few rosettes along an arm or a leg drawn as a thick line
export function limbSpots(pts, s, col) {
  ctx.fillStyle = col;
  for (let i = 0; i + 1 < pts.length; i++) for (const t of [0.3, 0.75]) {
    const a = pts[i], b = pts[i + 1], side = (i + (t > 0.5 ? 1 : 0)) % 2 ? 1 : -1;
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    ell(ctx, a.x + dx * t - dy / L * 2 * s * side, a.y + dy * t + dx / L * 2 * s * side, 2.4 * s, 1.9 * s);
  }
}

/* ---------- painting the figure ----------
   Bodies are built from tapered capsules (thigh, shin, upper arm, forearm), a shaped torso and a profile head, and
   painted in three tones: an ink outline round the whole limb, its shadow colour, and the lit colour set toward the
   light (in front of the figure and above it), with a soft highlight on top. */
const SHADES = new Map();
// a colour darkened toward ink (k < 0) or lightened toward warm white (k > 0); colours that are not #rrggbb pass through
export function shade(col, k) {
  const key = col + '|' + k; let v = SHADES.get(key);
  if (v) return v;
  const m = /^#([0-9a-f]{6})$/i.exec(col || '');
  if (!m) return col;
  const n = parseInt(m[1], 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { const t = -k; r = r * (1 - t) + 26 * t; g = g * (1 - t) + 17 * t; b = b * (1 - t) + 14 * t; }
  else { r += (255 - r) * k; g += (246 - g) * k; b += (226 - b) * k; }
  v = `rgb(${r | 0},${g | 0},${b | 0})`; SHADES.set(key, v); return v;
}
// a tapered capsule from a (radius ra) to b (radius rb), added to the current path
export function capsule(a, b, ra, rb, fresh = true) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
  if (fresh) ctx.beginPath();
  if (L < 0.5) { ctx.moveTo(a.x + ra, a.y); ctx.arc(a.x, a.y, Math.max(ra, rb), 0, TAU); return; }
  const ang = Math.atan2(dy, dx), d = Math.asin(clamp((ra - rb) / L, -0.95, 0.95)), q = Math.PI / 2;
  ctx.moveTo(a.x + Math.cos(ang + q + d) * ra, a.y + Math.sin(ang + q + d) * ra);
  ctx.arc(a.x, a.y, ra, ang + q + d, ang + 3 * q - d);
  ctx.arc(b.x, b.y, rb, ang - q - d, ang + q + d);
  ctx.closePath();
}
const LIGHT = { x: 0.55, y: -0.83 }, OUTLINE = 2.2;
/* Paint a limb made of segments [a, b, ra, rb]: one outline round all of them, so the joints do not show seams.
   o.spots puts panther rosettes on it; o.dark is the shadow colour (default: col darkened). */
export function paintLimb(segs, col, o = {}) {
  ctx.fillStyle = INK;
  for (const [a, b, ra, rb] of segs) { capsule(a, b, ra + OUTLINE, rb + OUTLINE); ctx.fill(); }
  ctx.fillStyle = o.dark || shade(col, -0.34);
  for (const [a, b, ra, rb] of segs) { capsule(a, b, ra, rb); ctx.fill(); }
  ctx.fillStyle = col;
  for (const [a, b, ra, rb] of segs) {
    const r = Math.min(ra, rb), ox = LIGHT.x * r * 0.26, oy = LIGHT.y * r * 0.26;
    capsule({ x: a.x + ox, y: a.y + oy }, { x: b.x + ox, y: b.y + oy }, ra * 0.72, rb * 0.72); ctx.fill();
  }
  if (o.spots) {
    ctx.save(); ctx.beginPath();
    for (const [a, b, ra, rb] of segs) capsule(a, b, ra, rb, false);
    ctx.clip();
    for (const [a, b] of segs) for (const t of [0.2, 0.55, 0.9]) {
      const x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t), h = Math.sin(x * 0.37 + t * 9) * 3;
      ctx.fillStyle = o.spots; ell(ctx, x + h, y + h * 0.5, 2.6 * o.s, 2.1 * o.s);
      ctx.fillStyle = col; ell(ctx, x + h + 0.3, y + h * 0.5, 1.1 * o.s, 0.8 * o.s);
    }
    ctx.restore();
  }
  ctx.globalAlpha *= 0.45; ctx.fillStyle = shade(col, 0.42);
  for (const [a, b, ra, rb] of segs) {
    const r = Math.min(ra, rb), ox = LIGHT.x * r * 0.5, oy = LIGHT.y * r * 0.5;
    capsule({ x: lerp(a.x, b.x, 0.12) + ox, y: lerp(a.y, b.y, 0.12) + oy }, { x: lerp(a.x, b.x, 0.8) + ox, y: lerp(a.y, b.y, 0.8) + oy }, ra * 0.22, rb * 0.22); ctx.fill();
  }
  ctx.globalAlpha /= 0.45;
}
// fill the current path with a gradient across the figure (shadow at the back, lit at the front) and outline it
function paintShape(pathFn, col, from, to, o = {}) {
  const g = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  g.addColorStop(0, o.dark || shade(col, -0.36)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, 0.16));
  ctx.fillStyle = g; pathFn(); ctx.fill();
  if (o.inside) { ctx.save(); pathFn(); ctx.clip(); o.inside(); ctx.restore(); }
  ctx.strokeStyle = INK; ctx.lineWidth = o.line || 2.6; pathFn(); ctx.stroke();
}
// a boot with a pointed, upturned toe; k is the knee, ft the ankle
function bootFoot(k, ft, s, c, back) {
  const col = back ? shade(c.boots, -0.18) : c.boots;
  const top = { x: lerp(k.x, ft.x, 0.45), y: lerp(k.y, ft.y, 0.45) };
  paintLimb([[top, ft, 7.4 * s, 5.8 * s]], col);
  const footPath = () => {
    ctx.beginPath(); ctx.moveTo(ft.x - 6 * s, ft.y - 7 * s);
    ctx.quadraticCurveTo(ft.x - 9 * s, ft.y + 1, ft.x - 4 * s, ft.y + 2);
    ctx.lineTo(ft.x + 13 * s, ft.y + 2);
    ctx.quadraticCurveTo(ft.x + 21 * s, ft.y + 1, ft.x + 23 * s, ft.y - 6 * s);
    ctx.quadraticCurveTo(ft.x + 16 * s, ft.y - 3 * s, ft.x + 8 * s, ft.y - 6 * s);
    ctx.quadraticCurveTo(ft.x + 4 * s, ft.y - 9 * s, ft.x - 6 * s, ft.y - 7 * s);
    ctx.closePath();
  };
  paintShape(footPath, col, { x: ft.x, y: ft.y + 2 }, { x: ft.x, y: ft.y - 9 * s }, { line: 2.2 });
  // the sole and the cuff
  path([{ x: ft.x - 4 * s, y: ft.y + 1 }, { x: ft.x + 13 * s, y: ft.y + 1 }], 2 * s, shade(col, -0.55));
  const n = { x: -(ft.y - k.y), y: ft.x - k.x }, L = Math.hypot(n.x, n.y) || 1;
  path([{ x: top.x + n.x / L * 7.5 * s, y: top.y + n.y / L * 7.5 * s }, { x: top.x - n.x / L * 7.5 * s, y: top.y - n.y / L * 7.5 * s }], 3 * s, shade(col, -0.45));
}
function bareFoot(ft, s, back) {
  ctx.fillStyle = back ? '#100a07' : INK; ell(ctx, ft.x + 5 * s, ft.y - 2, 10 * s, 4.5 * s);
}
// a closed hand round a hilt (or empty): a fist with a thumb on top
function fist(h, s, skin, dirA) {
  ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(dirA);
  const g = ctx.createRadialGradient(-1.5 * s, -2 * s, 0.5, 0, 0, 6.5 * s);
  g.addColorStop(0, shade(skin, 0.18)); g.addColorStop(1, shade(skin, -0.25));
  ctx.fillStyle = g; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 6 * s, 5.2 * s, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = shade(skin, -0.45); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(1 * s, -4 * s); ctx.quadraticCurveTo(4.5 * s, -1 * s, 2 * s, 3 * s); ctx.stroke();
  ctx.restore();
}

/* The head in profile, facing +x, centred on (0, 0), u = head radius. Returns nothing; hats are drawn after it in the
   same frame. */
function headPath(u) {
  ctx.beginPath();
  ctx.moveTo(-0.15 * u, -1.02 * u);
  ctx.bezierCurveTo(0.35 * u, -1.1 * u, 0.78 * u, -0.85 * u, 0.86 * u, -0.38 * u);   // crown to brow
  ctx.quadraticCurveTo(0.9 * u, -0.18 * u, 0.98 * u, -0.06 * u);                       // brow to the bridge of the nose
  ctx.quadraticCurveTo(1.2 * u, 0.22 * u, 1.16 * u, 0.3 * u);                           // nose
  ctx.quadraticCurveTo(1.06 * u, 0.36 * u, 0.98 * u, 0.36 * u);
  ctx.quadraticCurveTo(1.04 * u, 0.46 * u, 0.99 * u, 0.54 * u);                         // lips
  ctx.quadraticCurveTo(1.05 * u, 0.66 * u, 0.94 * u, 0.82 * u);                         // chin
  ctx.quadraticCurveTo(0.72 * u, 1.02 * u, 0.36 * u, 0.94 * u);                         // under the jaw
  ctx.quadraticCurveTo(-0.1 * u, 0.86 * u, -0.38 * u, 0.62 * u);                        // jaw to nape
  ctx.bezierCurveTo(-1.02 * u, 0.36 * u, -1.08 * u, -0.72 * u, -0.15 * u, -1.02 * u);  // back of the skull
  ctx.closePath();
}
function drawHead(f, c, u, s, H0) {
  const skin = c.skin, grief = f.state === 'grief';
  // face, shaded from the front and above
  const g = ctx.createRadialGradient(0.55 * u, -0.35 * u, 0.1 * u, 0.2 * u, 0, 1.45 * u);
  g.addColorStop(0, shade(skin, 0.14)); g.addColorStop(0.6, skin); g.addColorStop(1, shade(skin, -0.32));
  ctx.fillStyle = g; headPath(u); ctx.fill();
  ctx.save(); headPath(u); ctx.clip();
  // a warm cheek
  const ch = ctx.createRadialGradient(0.55 * u, 0.32 * u, 0, 0.55 * u, 0.32 * u, 0.36 * u);
  ch.addColorStop(0, 'rgba(200,80,60,0.28)'); ch.addColorStop(1, 'rgba(200,80,60,0)');
  ctx.fillStyle = ch; ctx.fillRect(0, 0, u, u);
  // hair: over the crown and down the back of the head
  if (!c.bald) {
    ctx.fillStyle = c.hair;
    ctx.beginPath(); ctx.moveTo(0.62 * u, -1.2 * u); ctx.lineTo(0.66 * u, -0.66 * u);
    ctx.quadraticCurveTo(0.2 * u, -0.6 * u, 0.12 * u, -0.25 * u); ctx.quadraticCurveTo(0.14 * u, 0.12 * u, 0.06 * u, 0.36 * u);
    ctx.lineTo(-0.3 * u, 0.62 * u); ctx.lineTo(-1.3 * u, 0.6 * u); ctx.lineTo(-1.3 * u, -1.2 * u); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(c.hair, 0.25); ctx.globalAlpha *= 0.5; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0.4 * u - i * 0.25 * u, -0.95 * u); ctx.quadraticCurveTo(-0.3 * u - i * 0.2 * u, -0.5 * u, -0.6 * u - i * 0.1 * u, 0.3 * u); ctx.stroke(); }
    ctx.globalAlpha /= 0.5;
  }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; headPath(u); ctx.stroke();
  // ear
  ctx.fillStyle = shade(skin, -0.08); ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(-0.08 * u, 0.06 * u, 0.17 * u, 0.25 * u, 0.15, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = shade(skin, -0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(-0.06 * u, 0.06 * u, 0.09 * u, -1.2, 1.6); ctx.stroke();
  // eye and brow
  const ex = 0.6 * u, ey = -0.1 * u;
  if (grief || f.state === 'kneel' && f.hp <= 0) {
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(ex - 0.16 * u, ey + 0.02 * u); ctx.quadraticCurveTo(ex, ey + 0.1 * u, ex + 0.17 * u, ey + 0.02 * u); ctx.stroke();
  } else {
    ctx.fillStyle = '#f4ece0'; ctx.beginPath(); ctx.moveTo(ex - 0.17 * u, ey); ctx.quadraticCurveTo(ex, ey - 0.13 * u, ex + 0.2 * u, ey + 0.01 * u); ctx.quadraticCurveTo(ex, ey + 0.1 * u, ex - 0.17 * u, ey); ctx.fill();
    ctx.fillStyle = '#2a1a10'; ell(ctx, ex + 0.07 * u, ey - 0.005 * u, 0.075 * u, 0.085 * u);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ex - 0.18 * u, ey - 0.01 * u); ctx.quadraticCurveTo(ex, ey - 0.15 * u, ex + 0.21 * u, ey + 0.01 * u); ctx.stroke();
  }
  ctx.strokeStyle = c.hair === '#e8e4dc' ? '#bdb6aa' : c.hair; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
  const browLift = f.state === 'hurt' || f.state === 'stagger' ? -0.05 * u : grief ? 0.04 * u : 0;
  ctx.beginPath(); ctx.moveTo(ex - 0.2 * u, ey - 0.2 * u + browLift); ctx.quadraticCurveTo(ex + 0.02 * u, ey - 0.3 * u, ex + 0.26 * u, ey - 0.2 * u - browLift); ctx.stroke();
  // nostril and mouth
  ctx.strokeStyle = shade(skin, -0.45); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(1.02 * u, 0.24 * u, 0.06 * u, 0.3, 2.6); ctx.stroke();
  ctx.strokeStyle = shade(skin, -0.5); ctx.lineWidth = 1.4;
  const open = f.state === 'strike' || f.state === 'hurt' ? 0.05 * u : 0;
  ctx.beginPath(); ctx.moveTo(0.98 * u, 0.48 * u); ctx.quadraticCurveTo(0.88 * u, 0.5 * u + open, 0.78 * u, 0.47 * u); ctx.stroke();
  if (c.beard) {
    ctx.fillStyle = c.hair; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-0.12 * u, 0.22 * u);
    ctx.quadraticCurveTo(0.3 * u, 0.62 * u, 0.86 * u, 0.6 * u);
    ctx.quadraticCurveTo(1.04 * u, 0.7 * u, 0.98 * u, 0.9 * u);
    ctx.quadraticCurveTo(0.9 * u, 1.28 * u, 0.62 * u, 1.42 * u);
    ctx.quadraticCurveTo(0.2 * u, 1.3 * u, -0.1 * u, 0.9 * u);
    ctx.quadraticCurveTo(-0.3 * u, 0.62 * u, -0.12 * u, 0.22 * u);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = shade(c.hair, c.hair === '#e8e4dc' ? -0.25 : 0.25); ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0.2 * u + i * 0.18 * u, 0.7 * u); ctx.quadraticCurveTo(0.25 * u + i * 0.16 * u, 1.0 * u, 0.3 * u + i * 0.12 * u, 1.2 * u); ctx.stroke(); }
  }
  if (c.moustache || c.beard) {
    ctx.strokeStyle = c.hair; ctx.lineWidth = 2.8 * s;
    ctx.beginPath(); ctx.moveTo(1.0 * u, 0.4 * u); ctx.quadraticCurveTo(0.78 * u, 0.36 * u, 0.62 * u, 0.5 * u); ctx.quadraticCurveTo(0.56 * u, 0.58 * u, 0.5 * u, 0.54 * u); ctx.stroke();
  }
  if (c.mask) {
    // the bandit's scarf pulled over the nose
    ctx.fillStyle = c.scarf || '#5a3a28'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-0.3 * u, 0.1 * u); ctx.lineTo(1.2 * u, 0.12 * u); ctx.quadraticCurveTo(1.14 * u, 0.7 * u, 0.9 * u, 0.98 * u); ctx.quadraticCurveTo(0.2 * u, 1.05 * u, -0.38 * u, 0.62 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

export function drawFighter(f, ground = GROUND) {
  const s = f.scale, c = f.look;
  if (c.beast) return drawBeast(f, ground);
  const p = { ...f.pose };
  const sw = Math.sin(f.walk) * 0.28;
  p.fT += sw; p.bT -= sw; p.fS += sw * 0.5; p.bS -= sw * 0.5;
  if (f.state !== 'kneel' && f.state !== 'down') p.lean += Math.sin(f.clock * 2.1) * 0.02;
  const TH = 46 * s, SH = 46 * s, TO = 62 * s, HR = 13 * s, UA = 29 * s, FA = 27 * s, SWL = (c.mace ? 80 : c.wood ? 92 : 104) * s;
  const ext = (a, b) => Math.cos(a) * TH + Math.cos(b) * SH;
  const hipY = ground - Math.max(ext(p.fT, p.fS), ext(p.bT, p.bS)) - 2;
  const hip = { x: 0, y: hipY };
  const leg = (a, b) => { const k = { x: Math.sin(a) * TH, y: hipY + Math.cos(a) * TH }; return [k, { x: k.x + Math.sin(b) * SH, y: k.y + Math.cos(b) * SH }]; };
  const dir = { x: Math.sin(p.lean), y: -Math.cos(p.lean) }, nrm = { x: Math.cos(p.lean), y: Math.sin(p.lean) };
  const sh = { x: dir.x * TO, y: hipY + dir.y * TO };
  const hd = { x: sh.x + dir.x * (HR + 7 * s), y: sh.y + dir.y * (HR + 7 * s) };
  const arm = (u, fo) => { const e = { x: sh.x + Math.sin(u) * UA, y: sh.y + Math.cos(u) * UA }; return [e, { x: e.x + Math.sin(fo) * FA, y: e.y + Math.cos(fo) * FA }]; };
  const [bk, bf] = leg(p.bT, p.bS), [fk, ff] = leg(p.fT, p.fS), [oe, oh] = arm(p.oU, p.oF), [se, hand] = arm(p.sU, p.sF);
  const tip = { x: hand.x + Math.sin(p.sw) * SWL, y: hand.y + Math.cos(p.sw) * SWL };
  f.tipW = { x: f.x + tip.x * f.facing, y: tip.y };
  f.handW = { x: f.x + hand.x * f.facing, y: hand.y };
  f.headY = hd.y;
  if (f.state === 'strike') { f.trail.push({ x: f.tipW.x, y: f.tipW.y, hx: f.handW.x, hy: f.handW.y }); if (f.trail.length > 8) f.trail.shift(); }
  else if (f.trail.length) f.trail.splice(0, 2);
  // a point on the body: u along the spine from the hip, v toward the front
  const B = (u, v) => ({ x: hip.x + dir.x * u + nrm.x * v, y: hip.y + dir.y * u + nrm.y * v });

  ctx.save(); ctx.globalAlpha = f.alpha; ctx.translate(f.x, 0); ctx.scale(f.facing, 1);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const sg = ctx.createRadialGradient((bf.x + ff.x) / 2, ground + 3, 4, (bf.x + ff.x) / 2, ground + 3, 52 * s);
  sg.addColorStop(0, 'rgba(25,15,8,0.42)'); sg.addColorStop(1, 'rgba(25,15,8,0)');
  ctx.fillStyle = sg; ell(ctx, (bf.x + ff.x) / 2, ground + 3, 52 * s, 10 * s);
  // long hair falls behind everything
  if (c.longHair) {
    paintShape(() => { ctx.beginPath(); ctx.ellipse(hd.x - 7 * s, hd.y + 18 * s, 11 * s, 26 * s, 0.15, 0, TAU); }, c.hair, { x: hd.x - 18 * s, y: hd.y }, { x: hd.x + 4 * s, y: hd.y }, { line: 2 });
  }
  // a veil falls from the crown of the head down the back
  if (c.hat === 'veil') {
    const sway = Math.sin(f.clock * 1.8) * 3 - f.vx * f.facing * 0.02, col = c.veil || '#f2ecde';
    const veilPath = () => {
      ctx.beginPath(); ctx.moveTo(hd.x + HR * 0.3, hd.y - HR * 1.05);
      ctx.quadraticCurveTo(hd.x - HR * 1.9 + sway, hd.y - HR * 0.4, hd.x - HR * 1.7 + sway * 1.5, hipY + 16 * s);
      ctx.quadraticCurveTo(hd.x - HR * 0.9 + sway, hipY + 22 * s, sh.x - 6 * s, hipY - 2 * s);
      ctx.quadraticCurveTo(sh.x - 4 * s, sh.y, hd.x + HR * 0.2, hd.y + HR * 0.6);
      ctx.closePath();
    };
    paintShape(veilPath, col, { x: hd.x - HR * 1.8, y: hd.y }, { x: hd.x + HR * 0.4, y: hd.y }, {
      line: 2, inside: () => {
        ctx.strokeStyle = shade(col, -0.25); ctx.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(hd.x - HR * (0.3 + i * 0.4), hd.y - HR * 0.4); ctx.quadraticCurveTo(hd.x - HR * (1.1 + i * 0.25) + sway, hd.y + HR, hd.x - HR * (0.6 + i * 0.35) + sway * 1.3, hipY + 14 * s); ctx.stroke(); }
      },
    });
  }
  // cape
  if (c.cape) {
    const sway = Math.sin(f.clock * 2.2) * 6 - f.vx * f.facing * 0.03;
    const capePath = () => {
      ctx.beginPath(); ctx.moveTo(sh.x - 4 * s, sh.y + 2);
      ctx.quadraticCurveTo(sh.x - 40 * s + sway, hipY - 10, sh.x - 60 * s + sway * 1.5, hipY + 38 * s);
      ctx.quadraticCurveTo(sh.x - 46 * s + sway, hipY + 46 * s, sh.x - 28 * s + sway, hipY + 42 * s);
      ctx.quadraticCurveTo(sh.x - 12 * s, hipY, sh.x + 6 * s, sh.y + 6);
      ctx.closePath();
    };
    paintShape(capePath, c.cape, { x: sh.x - 50 * s, y: sh.y }, { x: sh.x, y: sh.y }, {
      line: 2.6, inside: () => {
        if (c.panther) { ctx.fillStyle = '#3a2410'; for (let i = 0; i < 24; i++) ell(ctx, sh.x - 4 * s - (i % 5) * 12 * s + (Math.floor(i / 5) % 2) * 6 * s, sh.y + 6 + Math.floor(i / 5) * 15 * s, 3.6 * s, 2.6 * s); }
        ctx.strokeStyle = shade(c.cape, -0.4); ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(sh.x - (6 + i * 9) * s, sh.y + 8); ctx.quadraticCurveTo(sh.x - (24 + i * 10) * s + sway, hipY, sh.x - (34 + i * 9) * s + sway * 1.4, hipY + 40 * s); ctx.stroke(); }
      },
    });
  }
  // the far leg and arm, in shadow
  const legSegs = (k, ft, boots) => boots
    ? [[hip, k, 12 * s, 9 * s], [k, { x: lerp(k.x, ft.x, 0.6), y: lerp(k.y, ft.y, 0.6) }, 9 * s, 7.4 * s]]
    : [[hip, k, 11 * s, 8 * s], [k, ft, 8 * s, 5 * s]];
  paintLimb(legSegs(bk, bf, c.boots), c.legDark, { dark: shade(c.legDark, -0.3) });
  if (c.boots) bootFoot(bk, bf, s, c, true); else bareFoot(bf, s, true);
  paintLimb([[sh, oe, 7.5 * s, 6 * s], [oe, oh, 6 * s, 4.8 * s]], c.clothDark, { spots: c.spots, s });
  fist(oh, s, shade(c.skin, -0.15), Math.atan2(oh.y - oe.y, oh.x - oe.x));
  // the near leg: wide trousers gathered into the boot, with a fold at the knee
  paintLimb(legSegs(fk, ff, c.boots), c.leg);
  ctx.strokeStyle = shade(c.leg, -0.45); ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(lerp(hip.x, fk.x, 0.55) - 4 * s, lerp(hip.y, fk.y, 0.55)); ctx.quadraticCurveTo(fk.x + 2 * s, fk.y - 6 * s, fk.x + 5 * s, fk.y + 4 * s); ctx.stroke();
  if (c.boots) bootFoot(fk, ff, s, c, false); else bareFoot(ff, s, false);
  const hF = B(0, 12 * s), hB = B(0, -12 * s);
  // the skirt of the coat: a gown to the ground, a long coat that swings with the legs, or a tunic to the knee
  const cl = c.coat || 0;
  const fH = { x: lerp(fk.x, ff.x, cl), y: lerp(fk.y, ff.y, cl) }, bH = { x: lerp(bk.x, bf.x, cl), y: lerp(bk.y, bf.y, cl) };
  let hemF, hemB;
  if (c.dress) { hemF = { x: Math.max(ff.x, fk.x) + 20 * s, y: ground - 3 }; hemB = { x: Math.min(bf.x, bk.x) - 20 * s, y: ground - 3 }; }
  else if (cl) { hemF = { x: fH.x + (11 + 6 * cl) * s, y: fH.y + 8 * s }; hemB = { x: bH.x - (11 + 6 * cl) * s, y: bH.y + 8 * s }; }
  else { hemF = { x: fk.x + 10 * s, y: fk.y + 10 * s }; hemB = { x: bk.x - 10 * s, y: bk.y + 10 * s }; }
  const skirt = () => {
    ctx.beginPath(); ctx.moveTo(hF.x, hF.y);
    if (!c.dress && cl) ctx.quadraticCurveTo(fk.x + 13 * s, fk.y - 6 * s, hemF.x, hemF.y);
    else ctx.quadraticCurveTo(hF.x + (hemF.x - hF.x) * 0.3 + 6 * s, (hF.y + hemF.y) / 2, hemF.x, hemF.y);
    ctx.quadraticCurveTo((hemF.x + hemB.x) / 2, Math.max(hemF.y, hemB.y) + 5 * s, hemB.x, hemB.y);
    if (!c.dress && cl) ctx.quadraticCurveTo(bk.x - 13 * s, bk.y - 6 * s, hB.x, hB.y);
    else ctx.quadraticCurveTo(hB.x - (hB.x - hemB.x) * 0.3 - 6 * s, (hB.y + hemB.y) / 2, hB.x, hB.y);
    ctx.closePath();
  };
  paintShape(skirt, c.cloth, { x: hemB.x, y: hipY }, { x: hemF.x, y: hipY }, {
    dark: c.clothDark, inside: () => {
      if (c.spots) rosettes(hip.x, hip.y, -90 * s, hipY, 90 * s, ground, s, c.spots, c.clothDark);
      if (c.mail) mailRings(hemB.x - 4, hipY, hemF.x + 4, Math.max(hemF.y, hemB.y) + 6, s, c.clothDark);
      if (c.quilt) quiltLines(hemB.x - 4, hipY, hemF.x + 4, Math.max(hemF.y, hemB.y) + 6, s, c.clothDark);
      // folds that fall from the belt
      ctx.strokeStyle = shade(c.cloth, -0.42); ctx.lineWidth = 1.6;
      for (const t of [0.3, 0.55, 0.78]) {
        const x0 = lerp(hB.x, hF.x, t), y0 = lerp(hB.y, hF.y, t) + 6 * s, x1 = lerp(hemB.x, hemF.x, t), y1 = lerp(hemB.y, hemF.y, t);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 3 * s, (y0 + y1) / 2, x1, y1); ctx.stroke();
      }
      // the bordered hem
      ctx.strokeStyle = c.trim; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.moveTo(hemF.x + 4, hemF.y - 1); ctx.quadraticCurveTo((hemF.x + hemB.x) / 2, Math.max(hemF.y, hemB.y) + 4 * s - 1, hemB.x - 4, hemB.y - 1); ctx.stroke();
      if (!c.dress && cl) { ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(hF.x - 1, hF.y); ctx.quadraticCurveTo(fk.x + 11 * s, fk.y - 6 * s, hemF.x - 1, hemF.y); ctx.stroke(); }
    },
  });
  // the torso: shoulders, chest and waist
  const torso = () => {
    const wB = B(0, -11.5 * s), wF = B(0, 11.5 * s), chF = B(TO * 0.62, 15.5 * s), shF = B(TO * 0.96, 10.5 * s), nF = B(TO + 2 * s, 4.5 * s),
      nB = B(TO + 2 * s, -4.5 * s), shB = B(TO * 0.95, -15 * s), bk2 = B(TO * 0.5, -14 * s);
    ctx.beginPath(); ctx.moveTo(wB.x, wB.y);
    ctx.quadraticCurveTo(B(TO * 0.25, -12.5 * s).x, B(TO * 0.25, -12.5 * s).y, bk2.x, bk2.y);
    ctx.quadraticCurveTo(B(TO * 0.78, -16 * s).x, B(TO * 0.78, -16 * s).y, shB.x, shB.y);
    ctx.quadraticCurveTo(B(TO * 1.04, -12 * s).x, B(TO * 1.04, -12 * s).y, nB.x, nB.y);
    ctx.lineTo(nF.x, nF.y);
    ctx.quadraticCurveTo(B(TO * 1.02, 9 * s).x, B(TO * 1.02, 9 * s).y, shF.x, shF.y);
    ctx.quadraticCurveTo(B(TO * 0.82, 16.5 * s).x, B(TO * 0.82, 16.5 * s).y, chF.x, chF.y);
    ctx.quadraticCurveTo(B(TO * 0.3, 13 * s).x, B(TO * 0.3, 13 * s).y, wF.x, wF.y);
    ctx.closePath();
  };
  paintShape(torso, c.cloth, B(TO * 0.5, -16 * s), B(TO * 0.5, 16 * s), {
    dark: c.clothDark, inside: () => {
      if (c.spots) rosettes(hip.x, hip.y, -40 * s, sh.y - 20 * s, 40 * s, hipY + 4, s, c.spots, c.clothDark);
      if (c.mail) mailRings(-30 * s + hip.x, sh.y - 20 * s, 30 * s + hip.x, hipY + 4, s, c.clothDark);
      if (c.quilt) quiltLines(-30 * s + hip.x, sh.y - 20 * s, 30 * s + hip.x, hipY + 4, s, c.clothDark);
      // the coat's front edge, from the collar to the belt, and frogging across the chest
      ctx.strokeStyle = c.trim; ctx.lineWidth = 3 * s;
      const a = B(TO + 1 * s, 4 * s), m = B(TO * 0.6, 13 * s), b = B(2 * s, 9 * s);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(m.x, m.y, b.x, b.y); ctx.stroke();
      if (!c.dress) {
        ctx.lineWidth = 2 * s;
        for (let i = 0; i < 4; i++) {
          const u = TO * (0.5 + i * 0.1), q0 = B(u, 5 * s), q1 = B(u, 13 * s);
          ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
          ctx.fillStyle = c.trim; ell(ctx, q0.x, q0.y, 1.6 * s, 1.6 * s);
        }
      }
    },
  });
  if (c.sash) {
    // a broad sash, its knotted end hanging at the back
    const sb = B(1 * s, -13 * s), sf = B(1 * s, 13 * s);
    paintLimb([[sb, sf, 5 * s, 5 * s]], c.sash);
    const sway = Math.sin(f.clock * 2.4) * 2;
    paintLimb([[{ x: sb.x + 3 * s, y: sb.y }, { x: sb.x - 5 * s + sway, y: sb.y + 21 * s }, 3.4 * s, 2.6 * s]], c.sash);
  } else path([hB, hF], 4 * s, c.trim);
  // neck and head; the head tips a little with the body
  paintLimb([[B(TO - 4 * s, 1 * s), { x: hd.x - 1 * s, y: hd.y + 6 * s }, 5.6 * s, 5 * s]], c.skin, { dark: shade(c.skin, -0.4) });
  ctx.save(); ctx.translate(hd.x, hd.y); ctx.rotate(p.lean * 0.5);
  drawHead(f, c, HR, s);
  drawHat(f, c, HR, s);
  ctx.restore();
  // the sword arm, and the blade
  paintLimb([[sh, se, 7.8 * s, 6.2 * s], [se, hand, 6.2 * s, 5 * s]], c.cloth, { dark: c.clothDark, spots: c.spots, s });
  { // the cuff at the wrist
    const cf = { x: lerp(se.x, hand.x, 0.78), y: lerp(se.y, hand.y, 0.78) }, dx = hand.x - se.x, dy = hand.y - se.y, L = Math.hypot(dx, dy) || 1;
    path([{ x: cf.x - dy / L * 6 * s, y: cf.y + dx / L * 6 * s }, { x: cf.x + dy / L * 6 * s, y: cf.y - dx / L * 6 * s }], 3.2 * s, c.trim);
  }
  if (!c.noSword) drawBlade(f, c, s, hand, tip, p.sw);
  fist(hand, s, c.skin, Math.atan2(hand.y - se.y, hand.x - se.x));
  ctx.restore();
}
// a padded coat's stitching: a lattice of diagonal seams
function quiltLines(x0, y0, x1, y1, s, col) {
  ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.setLineDash([3 * s, 2.5 * s]); const st = 11 * s, hgt = y1 - y0;
  for (let x = x0 - hgt; x < x1 + hgt; x += st) {
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + hgt, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + hgt, y0); ctx.lineTo(x, y1); ctx.stroke();
  }
  ctx.setLineDash([]);
}
// rows of small rings, for mail
function mailRings(x0, y0, x1, y1, s, col) {
  ctx.strokeStyle = col; ctx.lineWidth = 1; const st = 5 * s;
  for (let y = y0, r = 0; y < y1; y += st * 0.8, r++) for (let x = x0 + (r % 2 ? st / 2 : 0); x < x1; x += st) { ctx.beginPath(); ctx.arc(x, y, st * 0.42, 0, Math.PI); ctx.stroke(); }
}
function drawBlade(f, c, s, hand, tip, swA) {
  const dx = tip.x - hand.x, dy = tip.y - hand.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  // the grip and pommel behind the hand
  const pom = { x: hand.x - ux * 11 * s, y: hand.y - uy * 11 * s };
  const hilt = c.hilt || c.trim, bw = c.bladeW || 1;   // gear may give a blade its own hilt, a broader blade, or watered steel
  path([pom, hand], 6.5 * s, INK); path([pom, hand], 3.8 * s, c.wood ? '#6a4628' : '#3a2416');
  ctx.fillStyle = hilt; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(pom.x, pom.y, 3.4 * s, 0, TAU); ctx.fill(); ctx.stroke();
  if (c.mace) {
    // an iron mace: a wooden haft and a flanged iron head
    const head = { x: lerp(hand.x, tip.x, 0.86), y: lerp(hand.y, tip.y, 0.86) }, a = Math.atan2(dy, dx);
    path([hand, head], 8 * s, INK); path([hand, head], 4.5 * s, '#5a3e26');
    for (let i = 0; i < 6; i++) {
      const b = a + i * TAU / 6;
      path([head, { x: head.x + Math.cos(b) * 11 * s, y: head.y + Math.sin(b) * 11 * s }], 7 * s, INK);
      path([head, { x: head.x + Math.cos(b) * 10 * s, y: head.y + Math.sin(b) * 10 * s }], 4 * s, '#7a7e84');
    }
    ctx.fillStyle = '#5a5e64'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(head.x, head.y, 7.5 * s, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ell(ctx, head.x - 2 * s, head.y - 2.5 * s, 2.5 * s, 1.8 * s);
    return;
  }
  if (c.wood || c.straight) {
    path([hand, tip], 8 * s, INK);
    path([hand, tip], 4.8 * s, c.blade);
    if (!c.wood) { ctx.globalAlpha *= 0.75; path([{ x: lerp(hand.x, tip.x, 0.15), y: lerp(hand.y, tip.y, 0.15) }, tip], 1.4, '#ffffff'); ctx.globalAlpha /= 0.75; }
    else { ctx.globalAlpha *= 0.4; path([{ x: lerp(hand.x, tip.x, 0.1) - uy, y: lerp(hand.y, tip.y, 0.1) + ux }, { x: tip.x - uy, y: tip.y + ux }], 1.4, '#2a1a0c'); ctx.globalAlpha /= 0.4; }
  } else {
    // a sabre: the blade bows toward its back and widens a little before the point
    const bow = 0.13, mid = { x: (hand.x + tip.x) / 2 + dy * bow, y: (hand.y + tip.y) / 2 - dx * bow };
    curve(hand, mid, tip, (8.4 + 3.4 * (bw - 1)) * s, INK);
    curve(hand, mid, tip, 5 * bw * s, shade(c.blade, -0.3));
    curve({ x: hand.x + uy * 1.2 * bw * s, y: hand.y - ux * 1.2 * bw * s }, { x: mid.x + uy * 1.4 * bw * s, y: mid.y - ux * 1.4 * bw * s }, tip, 2.4 * bw * s, c.blade);
    if (c.watered) {
      // watered steel: faint dark ripples along the blade
      ctx.globalAlpha *= 0.55;
      for (const k of [-0.9, 0.2, 1.1]) {
        const o = k * 1.3 * s, wob = Math.sin(k * 3) * 2 * s;
        curve({ x: lerp(hand.x, mid.x, 0.2) + uy * o, y: lerp(hand.y, mid.y, 0.2) - ux * o }, { x: mid.x + uy * (o + wob), y: mid.y - ux * (o + wob) }, { x: lerp(mid.x, tip.x, 0.85) + uy * o * 0.5, y: lerp(mid.y, tip.y, 0.85) - ux * o * 0.5 }, 0.9, shade(c.blade, -0.45));
      }
      ctx.globalAlpha /= 0.55;
    }
    ctx.globalAlpha *= 0.85;
    curve({ x: lerp(hand.x, mid.x, 0.3), y: lerp(hand.y, mid.y, 0.3) }, { x: mid.x + uy * 1.8 * s, y: mid.y - ux * 1.8 * s }, tip, 1.2, '#ffffff');
    ctx.globalAlpha /= 0.85;
  }
  // the crossguard
  const gx = -Math.cos(swA) * 9 * s, gy = Math.sin(swA) * 9 * s;
  path([{ x: hand.x - gx, y: hand.y - gy }, { x: hand.x + gx, y: hand.y + gy }], 5.6 * s, INK);
  path([{ x: hand.x - gx, y: hand.y - gy }, { x: hand.x + gx, y: hand.y + gy }], 3.4 * s, hilt);
}
// hats and crowns, in the head's own frame (head centre at 0, 0)
function drawHat(f, c, HR, s) {
  const hd = { x: 0, y: 0 };
  ctx.lineWidth = 2.6; ctx.strokeStyle = INK;
  if (c.hat === 'helm') {
    // a pointed steel helmet with a mail curtain over the nape
    const helm = () => {
      ctx.beginPath(); ctx.moveTo(-HR - 3, -2 * s); ctx.quadraticCurveTo(-HR - 1, -HR * 1.45, 0, -HR * 2.15);
      ctx.quadraticCurveTo(HR + 1, -HR * 1.45, HR + 3, -3 * s); ctx.closePath();
    };
    ctx.fillStyle = '#5e6268'; ctx.beginPath(); ctx.moveTo(-HR - 2, -4 * s); ctx.lineTo(-HR - 4, HR * 0.75); ctx.quadraticCurveTo(-HR * 0.4, HR * 0.95, -HR * 0.1, HR * 0.5); ctx.lineTo(-HR * 0.1, -4 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    mailRings(-HR - 3, -2 * s, -HR * 0.1, HR * 0.8, s * 0.7, '#3a3d42');
    paintShape(helm, '#8a8f96', { x: -HR, y: -HR }, { x: HR, y: -HR * 1.4 }, { dark: '#4a4e54' });
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(HR * 0.35, -HR * 1.2, 2 * s, HR * 0.45, 0.5, 0, TAU); ctx.fill();
    path([{ x: -HR - 3, y: -3 * s }, { x: HR + 3, y: -3 * s }], 3.4 * s, c.trim);
    if (c.plume) {
      ctx.save(); ctx.translate(0, -HR * 2.1); ctx.rotate(-0.5 + Math.sin(f.clock * 2) * 0.06);
      paintShape(() => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(7 * s, -14 * s, -2 * s, -27 * s); ctx.quadraticCurveTo(-6 * s, -12 * s, 0, 0); }, c.plume, { x: -4 * s, y: 0 }, { x: 4 * s, y: 0 }, { line: 1.5 });
      ctx.restore();
    }
  } else if (c.hat === 'cap') {
    const cap = () => { ctx.beginPath(); ctx.ellipse(hd.x - 1, hd.y - HR * 0.82, HR + 3, HR * 0.78, -0.08, Math.PI * 0.97, Math.PI * 2.05); ctx.closePath(); };
    paintShape(cap, c.capCol || '#2a211b', { x: -HR, y: -HR }, { x: HR, y: -HR }, {});
    path([{ x: -HR - 3, y: -HR * 0.62 }, { x: HR + 3, y: -HR * 0.72 }], 4 * s, shade(c.capCol || '#2a211b', -0.35));
  } else if (c.hat === 'panther') {
    // a round cap of the same spotted skin, as in the 1646 manuscript
    const cap = () => { ctx.beginPath(); ctx.moveTo(hd.x - HR - 3, hd.y - HR * 0.35); ctx.quadraticCurveTo(hd.x - HR * 1.1, hd.y - HR * 1.85, hd.x + HR * 0.1, hd.y - HR * 1.8); ctx.quadraticCurveTo(hd.x + HR * 1.25, hd.y - HR * 1.6, hd.x + HR + 3, hd.y - HR * 0.45); ctx.closePath(); };
    const base = c.spots ? c.cloth : '#c8953f', dots = c.spots || '#3a2410';
    paintShape(cap, base, { x: -HR, y: -HR }, { x: HR, y: -HR * 1.5 }, { dark: c.clothDark || '#8a6a3a', inside: () => rosettes(hd.x, hd.y, hd.x - HR - 4, hd.y - HR * 2, hd.x + HR + 4, hd.y - HR * 0.3, s * 0.8, dots, c.clothDark || '#8a6a3a') });
    paintLimb([[{ x: hd.x - HR - 3, y: hd.y - HR * 0.4 }, { x: hd.x + HR + 3, y: hd.y - HR * 0.5 }, 2.2 * s, 2.2 * s]], c.clothDark || '#8a6a3a');
  } else if (c.hat === 'turban') {
    // a full wrapped turban; a jewel and an upright feather (the aigrette) for those who wear one
    const col = c.turban || '#f0e6d0';
    const wrapT = () => { ctx.beginPath(); ctx.ellipse(hd.x - 1, hd.y - HR * 0.92, HR + 6, HR * 1.04, -0.06, Math.PI * 0.9, Math.PI * 2.1); ctx.closePath(); };
    paintShape(wrapT, col, { x: -HR, y: 0 }, { x: HR * 0.6, y: -HR * 1.6 }, {
      inside: () => {
        ctx.strokeStyle = shade(col, -0.4); ctx.lineWidth = 1.8;
        for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(hd.x - HR - 7, hd.y - HR * (0.4 + i * 0.3)); ctx.quadraticCurveTo(hd.x - 2, hd.y - HR * (0.92 + i * 0.28), hd.x + HR + 7, hd.y - HR * (0.55 + i * 0.34)); ctx.stroke(); }
        ctx.strokeStyle = shade(col, 0.5); ctx.lineWidth = 1.2;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(hd.x - HR * 0.4, hd.y - HR * (0.55 + i * 0.3)); ctx.quadraticCurveTo(hd.x + HR * 0.2, hd.y - HR * (0.85 + i * 0.28), hd.x + HR * 0.8, hd.y - HR * (0.68 + i * 0.32)); ctx.stroke(); }
      },
    });
    if (c.plume) {
      ctx.save(); ctx.translate(hd.x + HR * 0.3, hd.y - HR * 1.55); ctx.rotate(-0.3 + Math.sin(f.clock * 2) * 0.05);
      paintShape(() => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6 * s, -12 * s, 1 * s, -26 * s); ctx.quadraticCurveTo(-5 * s, -12 * s, 0, 0); }, c.plume, { x: -4 * s, y: 0 }, { x: 4 * s, y: 0 }, {
        line: 1.5, inside: () => { ctx.strokeStyle = shade(c.plume, -0.35); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(1 * s, -12 * s, 1 * s, -25 * s); ctx.stroke(); },
      });
      ctx.restore();
    }
    const jg = ctx.createRadialGradient(hd.x + HR * 0.35, hd.y - HR * 1.26, 0, hd.x + HR * 0.4, hd.y - HR * 1.2, 4 * s);
    jg.addColorStop(0, '#fff2c0'); jg.addColorStop(0.4, c.trim); jg.addColorStop(1, shade(c.trim, -0.4));
    ctx.fillStyle = jg; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(hd.x + HR * 0.4, hd.y - HR * 1.2, 3.4 * s, 3.8 * s, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (c.hat === 'veil') {
    // the veil's hood over the head and brow
    const col = c.veil || '#f2ecde';
    const hood = () => {
      ctx.beginPath(); ctx.arc(hd.x - 1, hd.y, HR + 2.5, Math.PI * 0.7, Math.PI * 1.72);
      ctx.quadraticCurveTo(hd.x + HR * 0.85, hd.y - HR * 0.75, hd.x + HR * 0.45, hd.y - HR * 0.5);
      ctx.quadraticCurveTo(hd.x - HR * 0.25, hd.y - HR * 0.15, hd.x - HR * 0.25, hd.y + HR * 1.0);
      ctx.closePath();
    };
    paintShape(hood, col, { x: -HR, y: 0 }, { x: HR * 0.5, y: -HR }, { line: 2.2 });
  } else if (c.hat === 'scarf') {
    const sway = Math.sin(f.clock * 3) * 5, col = c.scarf || '#5a3a28';
    paintShape(() => { ctx.beginPath(); ctx.arc(hd.x, hd.y - 1, HR + 1.5, Math.PI * 1.0, Math.PI * 1.98); ctx.quadraticCurveTo(hd.x + HR * 0.4, hd.y - HR * 0.5, hd.x - HR * 0.2, hd.y - HR * 0.35); ctx.closePath(); }, col, { x: -HR, y: 0 }, { x: HR, y: -HR }, {});
    paintShape(() => { ctx.beginPath(); ctx.moveTo(hd.x - HR, hd.y - 4); ctx.quadraticCurveTo(hd.x - HR - 14, hd.y + sway, hd.x - HR - 26, hd.y + 12 + sway); ctx.lineTo(hd.x - HR - 16, hd.y + 4 + sway); ctx.closePath(); }, col, { x: -HR - 20, y: 0 }, { x: -HR, y: 0 }, { line: 2 });
  }
  if (c.crown) {
    const cy = hd.y - HR * 0.78, crown = () => {
      ctx.beginPath(); ctx.moveTo(hd.x - HR * 0.85, cy);
      for (let i = 0; i <= 4; i++) ctx.lineTo(hd.x - HR * 0.85 + i * HR * 0.425, cy - (i % 2 === 0 ? 11 * s : 4.5 * s));
      ctx.lineTo(hd.x + HR * 0.85, cy); ctx.closePath();
    };
    paintShape(crown, '#e3b85a', { x: -HR, y: cy }, { x: HR, y: cy - 10 * s }, { dark: '#9a6a1e', line: 2 });
    for (const [x, col] of [[-0.42, '#b02e36'], [0, '#3a7a9a'], [0.42, '#b02e36']]) { ctx.fillStyle = col; ell(ctx, hd.x + HR * x, cy - 3 * s, 1.8 * s, 1.8 * s); }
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
export function drawBeast(f, ground) {
  const s = f.scale, c = f.look, lion = c.beast === 'lion';
  const tgt = BEAST_POSE[BEAST_ALIAS[f.state] || f.state] || BEAST_POSE.idle;
  const line = f.atk ? f.atk.line : f.line;
  if (!f.bp) f.bp = { ...tgt, head: 1, clock: f.clock, cx: null, cy: null };   // a beast first drawn lying dead starts so
  const bp = f.bp, dt = Math.max(0, Math.min(0.1, f.clock - bp.clock)); bp.clock = f.clock;
  const k = 1 - Math.exp(-dt * (f.state === 'strike' ? 30 : f.state === 'kneel' ? 4 : f.state === 'windup' ? 9 : 12));
  for (const key in tgt) bp[key] = lerp(bp[key], tgt[key], k);
  bp.head = lerp(bp.head, f.guard === 'low' ? 0 : 1, 1 - Math.exp(-dt * 8));

  const bodyY = ground - (64 - bp.crouch * 13 - bp.lie * 38) * s + Math.sin(f.clock * 2.4) * 1.5 * s * (1 - bp.lie);
  const bx = (bp.lunge * 40 - bp.rear * 14) * s, tilt = -bp.rear * 0.32 + bp.lunge * 0.05;
  const rot = (x, y) => ({ x: bx + x * Math.cos(tilt) - y * Math.sin(tilt), y: bodyY + x * Math.sin(tilt) + y * Math.cos(tilt) });
  const shoulder = rot(44 * s, -2 * s), hip = rot(-48 * s, -4 * s), neck = rot(60 * s, -12 * s);
  // the striking forepaw: where the claws go for this line
  const wind = f.state === 'windup';
  const claw = line === 'high'
    ? (wind ? { x: shoulder.x + 60 * s, y: ground - 160 * s } : { x: shoulder.x + 94 * s, y: ground - 142 * s })
    : (wind ? { x: shoulder.x - 8 * s, y: ground - 54 * s } : { x: shoulder.x + 94 * s, y: ground - 68 * s });
  const ck = 1 - Math.exp(-dt * (f.state === 'strike' ? 34 : 14));
  if (bp.paw < 0.05 || bp.cx == null) { bp.cx = claw.x; bp.cy = claw.y; } else { bp.cx = lerp(bp.cx, claw.x, ck); bp.cy = lerp(bp.cy, claw.y, ck); }
  const legFoot = (J, ph, front) => {
    const st = { x: J.x + Math.sin(f.walk + ph) * 15 * s + (front ? 4 : -4) * s, y: ground - Math.max(0, Math.cos(f.walk + ph)) * 9 * s * Math.min(1, Math.abs(Math.sin(f.walk))) };
    const lie = { x: J.x + (front ? 46 : 30) * s, y: ground - (front ? 8 : 4) * s };
    return { x: lerp(st.x, lie.x, bp.lie), y: lerp(st.y, lie.y, bp.lie) };
  };
  const legPts = (J, F, front) => {
    const m = { x: (J.x + F.x) / 2 + (front ? 3 : -11) * s, y: (J.y + F.y) / 2 };
    return [J, m, F];
  };
  const hx = neck.x + (20 + bp.lunge * 6) * s, hy = lerp(neck.y - (6 + bp.head * 12 - bp.rear * 4) * s, ground - 20 * s, bp.lie);
  const pawFoot = legFoot(shoulder, 0, true), paw = { x: lerp(pawFoot.x, bp.cx, bp.paw), y: lerp(pawFoot.y, bp.cy, bp.paw) };
  f.tipW = { x: f.x + paw.x * f.facing, y: paw.y };
  f.handW = { x: f.x + shoulder.x * f.facing, y: shoulder.y };
  f.headY = hy - (lion ? 34 : 22) * s;
  if (f.state === 'strike') { f.trail.push({ x: f.tipW.x, y: f.tipW.y, hx: f.handW.x, hy: f.handW.y }); if (f.trail.length > 8) f.trail.shift(); }
  else if (f.trail.length) f.trail.splice(0, 2);

  ctx.save(); ctx.globalAlpha = f.alpha; ctx.translate(f.x, 0); ctx.scale(f.facing, 1);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(25,15,8,0.3)'; ell(ctx, bx, ground + 3, 92 * s, 9 * s);
  // the far legs, in shadow
  limb(legPts(rot(-40 * s, 2 * s), legFoot(rot(-40 * s, 2 * s), Math.PI, false), false), 14 * s, c.furDark);
  limb(legPts(rot(38 * s, 4 * s), legFoot(rot(38 * s, 4 * s), Math.PI, true), true), 13 * s, c.furDark);
  // the tail, with a dark tuft for the lion
  const tb = rot(-68 * s, -10 * s), sway = Math.sin(f.clock * 2) * 10 * s;
  const tm = { x: tb.x - 40 * s, y: lerp(tb.y - 30 * s + sway, ground - 10 * s, bp.lie) }, te = { x: tb.x - 70 * s, y: lerp(tb.y - 6 * s - sway, ground - 6 * s, bp.lie) };
  curve(tb, tm, te, 9 * s, INK); curve(tb, tm, te, 5.5 * s, c.fur);
  if (lion) { ctx.fillStyle = c.mane; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(te.x, te.y, 7 * s, 5 * s, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  // the body: barrel, chest and haunch
  const body = () => {
    ctx.beginPath();
    const o = rot(0, 0);
    ctx.ellipse(o.x, o.y, 66 * s, 25 * s, tilt, 0, TAU);
    const ch = rot(36 * s, 3 * s); ctx.moveTo(ch.x + 30 * s, ch.y); ctx.ellipse(ch.x, ch.y, 30 * s, 29 * s, tilt, 0, TAU);
    const hp = rot(-42 * s, 1 * s); ctx.moveTo(hp.x + 28 * s, hp.y); ctx.ellipse(hp.x, hp.y, 28 * s, 27 * s, tilt, 0, TAU);
  };
  ctx.fillStyle = c.fur; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  body(); ctx.stroke(); body(); ctx.fill();
  ctx.save(); body(); ctx.clip();
  ctx.fillStyle = c.belly; const bl = rot(0, 20 * s); ctx.beginPath(); ctx.ellipse(bl.x, bl.y, 70 * s, 12 * s, tilt, 0, TAU); ctx.fill();
  ctx.fillStyle = c.furDark; ctx.globalAlpha = 0.35 * f.alpha; const bk = rot(0, -24 * s); ctx.beginPath(); ctx.ellipse(bk.x, bk.y, 70 * s, 9 * s, tilt, 0, TAU); ctx.fill(); ctx.globalAlpha = f.alpha;
  if (c.spots) rosettes(bx, bodyY, bx - 110 * s, bodyY - 40 * s, bx + 90 * s, bodyY + 40 * s, s * 1.5, c.spots, c.fur);
  ctx.restore();
  // the near legs; the near forepaw is the one that strikes
  limb(legPts(rot(-46 * s, 6 * s), legFoot(rot(-46 * s, 6 * s), 0.4, false), false), 16 * s, c.fur);
  if (c.spots) limbSpots(legPts(rot(-46 * s, 6 * s), legFoot(rot(-46 * s, 6 * s), 0.4, false), false), s, c.spots);
  const pawLeg = bp.paw > 0.05 ? [shoulder, { x: lerp(shoulder.x, paw.x, 0.5) + 6 * s, y: lerp(shoulder.y, paw.y, 0.5) + 6 * s }, paw] : legPts(shoulder, paw, true);
  limb(pawLeg, 15 * s, c.fur);
  if (c.spots) limbSpots(pawLeg, s, c.spots);
  ctx.fillStyle = c.fur; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(paw.x + 3 * s, paw.y, 8 * s, 6 * s, 0, 0, TAU); ctx.fill(); ctx.stroke();
  if (bp.paw > 0.3) {
    ctx.strokeStyle = '#f6f0e0'; ctx.lineWidth = 1.8 * s; ctx.globalAlpha = bp.paw * f.alpha;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(paw.x + 8 * s, paw.y + i * 4 * s); ctx.quadraticCurveTo(paw.x + 15 * s, paw.y + i * 4 * s - 2 * s, paw.x + 16 * s, paw.y + i * 4 * s + 4 * s); ctx.stroke(); }
    ctx.globalAlpha = f.alpha;
  }
  // the head; the mouth opens to roar as it strikes
  const roar = (f.state === 'windup' || f.state === 'strike') ? 1 : 0, dead = bp.lie > 0.6;
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  if (lion) {
    ctx.fillStyle = c.mane; ctx.beginPath();
    for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, r = (i % 2 ? 30 : 37) * s; const px = hx - 8 * s + Math.cos(a) * r * 0.9, py = hy + 4 * s + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = c.maneLight || c.furDark; ctx.lineWidth = 2; for (let i = 0; i < 7; i++) { const a = 1.9 + i * 0.36; ctx.beginPath(); ctx.moveTo(hx - 8 * s + Math.cos(a) * 14 * s, hy + 4 * s + Math.sin(a) * 16 * s); ctx.lineTo(hx - 8 * s + Math.cos(a) * 28 * s, hy + 4 * s + Math.sin(a) * 31 * s); ctx.stroke(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  } else { limb([neck, { x: hx - 6 * s, y: hy + 6 * s }], 20 * s, c.fur); }
  const HR = (lion ? 18 : 15) * s;
  ctx.fillStyle = c.fur; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(hx - 6 * s, hy - HR * 0.75, 5.5 * s, 5 * s, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(hx, hy, HR, HR * 0.86, 0, 0, TAU); ctx.fill(); ctx.stroke();
  if (c.spots) { ctx.fillStyle = c.spots; for (const [sx, sy] of [[-6, -6], [-1, -9], [-9, 1], [3, -4]]) ell(ctx, hx + sx * s, hy + sy * s, 1.6 * s, 1.3 * s); }
  ctx.fillStyle = c.belly; ctx.beginPath(); ctx.ellipse(hx + HR * 0.7, hy + HR * 0.3, HR * 0.55, HR * 0.42, 0, 0, TAU); ctx.fill(); ctx.stroke();
  if (roar && !dead) {
    ctx.fillStyle = '#5a1a14'; ctx.beginPath(); ctx.moveTo(hx + HR * 0.3, hy + HR * 0.5); ctx.lineTo(hx + HR * 1.25, hy + HR * 0.55); ctx.lineTo(hx + HR * 1.05, hy + HR * 1.05); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f6f0e0'; ctx.beginPath(); ctx.moveTo(hx + HR * 1.05, hy + HR * 0.58); ctx.lineTo(hx + HR * 1.12, hy + HR * 0.82); ctx.lineTo(hx + HR * 1.18, hy + HR * 0.57); ctx.fill();
  }
  ctx.fillStyle = '#3a2418'; ell(ctx, hx + HR * 1.18, hy + HR * 0.12, 3.2 * s, 2.4 * s);
  if (dead) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx + HR * 0.15, hy - HR * 0.2); ctx.lineTo(hx + HR * 0.55, hy - HR * 0.15); ctx.stroke(); }
  else { ctx.fillStyle = '#e8c040'; ell(ctx, hx + HR * 0.35, hy - HR * 0.2, 3.4 * s, 2.6 * s); ctx.fillStyle = INK; ell(ctx, hx + HR * 0.42, hy - HR * 0.2, 1.3 * s, 2.2 * s); }
  ctx.restore();
}
