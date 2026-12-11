import { GROUND, INK, TAU, ctx, ell, lerp } from './core.js';
/* Side-view characters: poses, looks, and the painted figure. Used by duels, stage scenes and portraits.
   Angles are radians from straight down; positive = toward the facing direction.
   lean = torso tilt. f/b = front/back leg (T thigh, S shin). s/o = near/far arm (U upper, F fore). sw = sword.

   Costume follows the 1646 Tavakarashvili manuscript of the poem and Zichy's 1881 drawings: long belted coats,
   wide trousers and coloured boots, wrapped turbans with a feather, veils for the women, curved sabres.
   Look fields (all optional): cloth/clothDark/trim (coat), leg/legDark (trousers), coat (coat length: 0 = a tunic to
   the knee, 1 = to the ankle), sash, boots, hat ('turban', 'panther', 'helm', 'cap', 'scarf', 'veil'), turban, plume,
   veil, spots (a panther-skin pattern on the coat), moustache, beard, crown, cape, dress, longHair, straight (a straight
   blade; metal blades are curved sabres otherwise), wood, mace (an iron mace in place of a sword), noSword.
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
// boots: the lower shin and the foot in the boot colour, or plain dark feet
export function foot(k, ft, s, c) {
  if (c.boots) {
    const top = { x: lerp(k.x, ft.x, 0.58), y: lerp(k.y, ft.y, 0.58) };
    limb([top, ft], 11 * s, c.boots);
    ctx.fillStyle = c.boots; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(ft.x + 5 * s, ft.y - 2, 10 * s, 4.5 * s, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else { ctx.fillStyle = INK; ell(ctx, ft.x + 5 * s, ft.y - 2, 10 * s, 4.5 * s); }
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

  ctx.save(); ctx.globalAlpha = f.alpha; ctx.translate(f.x, 0); ctx.scale(f.facing, 1);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(25,15,8,0.3)'; ell(ctx, (bf.x + ff.x) / 2, ground + 3, 46 * s, 8 * s);
  // long hair falls behind everything
  if (c.longHair) { ctx.fillStyle = c.hair; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(hd.x - 5 * s, hd.y + 16 * s, 11 * s, 24 * s, 0.15, 0, TAU); ctx.fill(); ctx.stroke(); }
  // a veil falls from the crown of the head down the back
  if (c.hat === 'veil') {
    const sway = Math.sin(f.clock * 1.8) * 3 - f.vx * f.facing * 0.02;
    ctx.fillStyle = c.veil || '#f2ecde'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hd.x + HR * 0.3, hd.y - HR * 1.05);
    ctx.quadraticCurveTo(hd.x - HR * 1.9 + sway, hd.y - HR * 0.4, hd.x - HR * 1.6 + sway * 1.5, hipY + 12 * s);
    ctx.lineTo(sh.x - 6 * s, hipY - 4 * s);
    ctx.quadraticCurveTo(sh.x - 4 * s, sh.y, hd.x + HR * 0.2, hd.y + HR * 0.6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // cape
  if (c.cape) {
    const sway = Math.sin(f.clock * 2.2) * 6 - f.vx * f.facing * 0.03;
    const capePath = () => {
      ctx.beginPath(); ctx.moveTo(sh.x - 4 * s, sh.y + 2);
      ctx.quadraticCurveTo(sh.x - 40 * s + sway, hipY - 10, sh.x - 58 * s + sway * 1.5, hipY + 34 * s);
      ctx.lineTo(sh.x - 30 * s + sway, hipY + 40 * s);
      ctx.quadraticCurveTo(sh.x - 12 * s, hipY, sh.x + 6 * s, sh.y + 6);
      ctx.closePath();
    };
    ctx.fillStyle = c.cape; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    capePath(); ctx.fill();
    if (c.panther) {
      ctx.save(); capePath(); ctx.clip(); ctx.fillStyle = '#3a2410';
      for (let i = 0; i < 24; i++) ell(ctx, sh.x - 4 * s - (i % 5) * 12 * s + (Math.floor(i / 5) % 2) * 6 * s, sh.y + 6 + Math.floor(i / 5) * 15 * s, 3.6 * s, 2.6 * s);
      ctx.restore();
    }
    capePath(); ctx.stroke();
  }
  limb([hip, bk, bf], 12 * s, c.legDark);
  foot(bk, bf, s, c);
  limb([sh, oe, oh], 9 * s, c.clothDark);
  if (c.spots) limbSpots([sh, oe, oh], s, c.spots);
  ctx.fillStyle = c.skin; ell(ctx, oh.x, oh.y, 4.5 * s, 4.5 * s);
  limb([hip, fk, ff], 12 * s, c.leg);
  foot(fk, ff, s, c);
  const hF = { x: hip.x + nrm.x * 13 * s, y: hip.y + nrm.y * 13 * s }, hB = { x: hip.x - nrm.x * 13 * s, y: hip.y - nrm.y * 13 * s };
  // the skirt of the coat: a gown to the ground, a long coat that swings with the legs, or a tunic to the knee
  const cl = c.coat || 0;
  const fH = { x: lerp(fk.x, ff.x, cl), y: lerp(fk.y, ff.y, cl) }, bH = { x: lerp(bk.x, bf.x, cl), y: lerp(bk.y, bf.y, cl) };
  const skirt = () => {
    ctx.beginPath(); ctx.moveTo(hF.x, hF.y);
    if (c.dress) { ctx.lineTo(Math.max(ff.x, fk.x) + 18 * s, ground - 3); ctx.lineTo(Math.min(bf.x, bk.x) - 18 * s, ground - 3); }
    else if (cl) { ctx.lineTo(fk.x + 10 * s, fk.y + 2 * s); ctx.lineTo(fH.x + (10 + 6 * cl) * s, fH.y + 8 * s); ctx.lineTo(bH.x - (10 + 6 * cl) * s, bH.y + 8 * s); ctx.lineTo(bk.x - 10 * s, bk.y + 2 * s); }
    else { ctx.lineTo(fk.x + 9 * s, fk.y + 10 * s); ctx.lineTo(bk.x - 9 * s, bk.y + 10 * s); }
    ctx.lineTo(hB.x, hB.y); ctx.closePath();
  };
  ctx.fillStyle = c.cloth; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  skirt(); ctx.fill();
  if (c.spots) { ctx.save(); skirt(); ctx.clip(); rosettes(hip.x, hip.y, -90 * s, hipY, 90 * s, ground, s, c.spots, c.clothDark); ctx.restore(); }
  skirt(); ctx.stroke();
  if (c.dress) { path([{ x: hF.x - 2, y: hF.y + 40 * s }, { x: hB.x + 2, y: hB.y + 40 * s }], 2 * s, c.trim); }
  else if (cl) {
    // the bordered hem, and the front edge where the coat opens
    path([{ x: fH.x + (10 + 6 * cl) * s, y: fH.y + 6 * s }, { x: bH.x - (10 + 6 * cl) * s, y: bH.y + 6 * s }], 3 * s, c.trim);
    path([{ x: hF.x, y: hF.y + 2 }, { x: fH.x + (9 + 6 * cl) * s, y: fH.y + 5 * s }], 2 * s, c.trim);
  }
  const sF = { x: sh.x + nrm.x * 16 * s, y: sh.y + nrm.y * 16 * s }, sB = { x: sh.x - nrm.x * 16 * s, y: sh.y - nrm.y * 16 * s };
  const tg = ctx.createLinearGradient(sB.x, sB.y, sF.x, sF.y);
  tg.addColorStop(0, c.clothDark); tg.addColorStop(1, c.cloth);
  const torso = () => { ctx.beginPath(); ctx.moveTo(hF.x, hF.y); ctx.lineTo(sF.x, sF.y); ctx.lineTo(sB.x, sB.y); ctx.lineTo(hB.x, hB.y); ctx.closePath(); };
  ctx.fillStyle = tg; torso(); ctx.fill();
  if (c.spots) { ctx.save(); torso(); ctx.clip(); rosettes(hip.x, hip.y, -40 * s, sh.y - 20 * s, 40 * s, hipY + 4, s, c.spots, c.clothDark); ctx.restore(); }
  torso(); ctx.stroke();
  if (c.sash) {
    // a broad sash, its knotted end hanging at the back
    path([hB, hF], 9 * s, INK); path([hB, hF], 6.5 * s, c.sash);
    const sway = Math.sin(f.clock * 2.4) * 2;
    path([{ x: hB.x + 2 * s, y: hB.y }, { x: hB.x - 5 * s + sway, y: hB.y + 20 * s }], 6 * s, INK);
    path([{ x: hB.x + 2 * s, y: hB.y }, { x: hB.x - 5 * s + sway, y: hB.y + 20 * s }], 3.5 * s, c.sash);
  } else path([hB, hF], 4 * s, c.trim);
  if (!c.dress) {
    ctx.strokeStyle = c.trim; ctx.lineWidth = 2 * s;
    for (let i = 0; i < 4; i++) {
      const a = 0.55 + i * 0.07, bx = hip.x + dir.x * TO * a + nrm.x * 9 * s, by = hip.y + dir.y * TO * a + nrm.y * 9 * s;
      ctx.beginPath(); ctx.moveTo(bx - nrm.x * 3 * s, by - nrm.y * 3 * s); ctx.lineTo(bx + nrm.x * 4 * s, by + nrm.y * 4 * s); ctx.stroke();
    }
  }
  // head
  ctx.fillStyle = c.skin; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(hd.x, hd.y, HR, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c.hair; ctx.beginPath(); ctx.arc(hd.x - 2 * s, hd.y - 1, HR, Math.PI * 0.9, Math.PI * 1.55); ctx.lineTo(hd.x - 2 * s, hd.y); ctx.fill();
  if (c.beard) { ctx.fillStyle = c.hair; ctx.beginPath(); ctx.arc(hd.x + 3 * s, hd.y + 5 * s, 9 * s, 0.1, Math.PI * 0.95); ctx.fill(); }
  if (c.moustache) {
    ctx.strokeStyle = c.hair; ctx.lineWidth = 2.4 * s; ctx.beginPath();
    ctx.moveTo(hd.x + HR * 0.95, hd.y + 4 * s); ctx.quadraticCurveTo(hd.x + HR * 0.55, hd.y + 3 * s, hd.x + HR * 0.25, hd.y + 6.5 * s); ctx.stroke();
  }
  ctx.fillStyle = INK;
  if (f.state === 'grief') { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hd.x + HR * 0.3, hd.y - 1); ctx.lineTo(hd.x + HR * 0.7, hd.y - 1); ctx.stroke(); }
  else ell(ctx, hd.x + HR * 0.5, hd.y - 2 * s, 1.8 * s, 1.8 * s);
  if (c.hat === 'helm') {
    ctx.fillStyle = '#6d6f73'; ctx.beginPath();
    ctx.moveTo(hd.x - HR - 2, hd.y - 3 * s); ctx.quadraticCurveTo(hd.x - HR, hd.y - HR * 1.4, hd.x, hd.y - HR * 2.1);
    ctx.quadraticCurveTo(hd.x + HR, hd.y - HR * 1.4, hd.x + HR + 2, hd.y - 3 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    path([{ x: hd.x - HR - 2, y: hd.y - 3 * s }, { x: hd.x + HR + 2, y: hd.y - 3 * s }], 3 * s, c.trim);
  } else if (c.hat === 'cap') {
    ctx.fillStyle = c.capCol || '#2a211b';
    ctx.beginPath(); ctx.ellipse(hd.x, hd.y - HR * 0.85, HR + 3, HR * 0.75, 0, Math.PI, TAU); ctx.lineTo(hd.x + HR + 3, hd.y - HR * 0.5); ctx.lineTo(hd.x - HR - 3, hd.y - HR * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (c.hat === 'panther') {
    // a round cap of the same spotted skin, as in the 1646 manuscript
    const cap = () => { ctx.beginPath(); ctx.moveTo(hd.x - HR - 3, hd.y - HR * 0.35); ctx.quadraticCurveTo(hd.x - HR * 1.1, hd.y - HR * 1.85, hd.x + HR * 0.1, hd.y - HR * 1.8); ctx.quadraticCurveTo(hd.x + HR * 1.25, hd.y - HR * 1.6, hd.x + HR + 3, hd.y - HR * 0.45); ctx.closePath(); };
    const base = c.spots ? c.cloth : '#c8953f', dots = c.spots || '#3a2410';
    ctx.fillStyle = base; cap(); ctx.fill();
    ctx.save(); cap(); ctx.clip(); rosettes(hd.x, hd.y, hd.x - HR - 4, hd.y - HR * 2, hd.x + HR + 4, hd.y - HR * 0.3, s * 0.8, dots, c.clothDark || '#8a6a3a'); ctx.restore();
    cap(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    path([{ x: hd.x - HR - 3, y: hd.y - HR * 0.4 }, { x: hd.x + HR + 3, y: hd.y - HR * 0.5 }], 3.5 * s, c.clothDark || '#8a6a3a');
  } else if (c.hat === 'turban') {
    // a full wrapped turban; a jewel and an upright feather (the aigrette) for those who wear one
    const col = c.turban || '#f0e6d0';
    const wrapT = () => { ctx.beginPath(); ctx.ellipse(hd.x - 1, hd.y - HR * 0.9, HR + 5, HR * 1.0, 0, Math.PI * 0.92, Math.PI * 2.08); ctx.closePath(); };
    ctx.fillStyle = col; wrapT(); ctx.fill(); ctx.stroke();
    ctx.save(); wrapT(); ctx.clip();
    ctx.strokeStyle = 'rgba(28,19,14,0.4)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(hd.x - HR - 6, hd.y - HR * (0.45 + i * 0.32)); ctx.quadraticCurveTo(hd.x - 2, hd.y - HR * (0.95 + i * 0.3), hd.x + HR + 6, hd.y - HR * (0.6 + i * 0.36)); ctx.stroke(); }
    ctx.restore();
    if (c.plume) {
      ctx.save(); ctx.translate(hd.x + HR * 0.3, hd.y - HR * 1.55); ctx.rotate(-0.3 + Math.sin(f.clock * 2) * 0.05);
      ctx.fillStyle = c.plume; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6 * s, -12 * s, 1 * s, -25 * s); ctx.quadraticCurveTo(-5 * s, -12 * s, 0, 0); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = c.trim; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ell(ctx, hd.x + HR * 0.4, hd.y - HR * 1.2, 3.2 * s, 3.6 * s);
  } else if (c.hat === 'veil') {
    // the veil's hood over the head and brow
    ctx.fillStyle = c.veil || '#f2ecde'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(hd.x - 1, hd.y, HR + 2.5, Math.PI * 0.7, Math.PI * 1.72);
    ctx.quadraticCurveTo(hd.x + HR * 0.75, hd.y - HR * 0.65, hd.x + HR * 0.35, hd.y - HR * 0.45);
    ctx.quadraticCurveTo(hd.x - HR * 0.35, hd.y - HR * 0.1, hd.x - HR * 0.3, hd.y + HR * 1.0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (c.hat === 'scarf') {
    const sway = Math.sin(f.clock * 3) * 5, col = c.scarf || '#5a3a28';
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(hd.x, hd.y - 1, HR + 1, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hd.x - HR, hd.y - 4); ctx.quadraticCurveTo(hd.x - HR - 14, hd.y + sway, hd.x - HR - 24, hd.y + 10 + sway); ctx.lineTo(hd.x - HR - 16, hd.y + 4 + sway); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (c.mask) { ctx.fillStyle = col; ctx.fillRect(hd.x - 2, hd.y + 3 * s, HR + 3, 6 * s); }
  }
  if (c.crown) {
    ctx.fillStyle = '#e3b85a'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    const cy = hd.y - HR * 0.75;
    ctx.beginPath(); ctx.moveTo(hd.x - HR * 0.8, cy);
    for (let i = 0; i <= 4; i++) { ctx.lineTo(hd.x - HR * 0.8 + i * HR * 0.4, cy - (i % 2 === 0 ? 10 * s : 4 * s)); }
    ctx.lineTo(hd.x + HR * 0.8, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  limb([sh, se, hand], 9 * s, c.cloth);
  if (c.spots) limbSpots([sh, se, hand], s, c.spots);
  if (!c.noSword && c.mace) {
    // an iron mace: a wooden haft and a flanged iron head
    const head = { x: lerp(hand.x, tip.x, 0.86), y: lerp(hand.y, tip.y, 0.86) }, a = Math.atan2(tip.y - hand.y, tip.x - hand.x);
    path([hand, head], 8 * s, INK); path([hand, head], 4.5 * s, '#5a3e26');
    for (let i = 0; i < 6; i++) {
      const b = a + i * TAU / 6;
      path([head, { x: head.x + Math.cos(b) * 11 * s, y: head.y + Math.sin(b) * 11 * s }], 7 * s, INK);
      path([head, { x: head.x + Math.cos(b) * 10 * s, y: head.y + Math.sin(b) * 10 * s }], 4 * s, '#7a7e84');
    }
    ctx.fillStyle = '#5a5e64'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(head.x, head.y, 7.5 * s, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ell(ctx, head.x - 2 * s, head.y - 2.5 * s, 2.5 * s, 1.8 * s);
  } else if (!c.noSword) {
    if (c.wood || c.straight) {
      path([hand, tip], 8 * s, INK);
      path([hand, tip], 4.5 * s, c.blade);
      if (!c.wood) { ctx.globalAlpha = 0.7 * f.alpha; path([{ x: lerp(hand.x, tip.x, 0.15), y: lerp(hand.y, tip.y, 0.15) }, tip], 1.4, '#ffffff'); ctx.globalAlpha = f.alpha; }
    } else {
      // a sabre: the blade bows toward its back, so the tip sweeps round
      const dx = tip.x - hand.x, dy = tip.y - hand.y, bow = 0.13;
      const mid = { x: (hand.x + tip.x) / 2 + dy * bow, y: (hand.y + tip.y) / 2 - dx * bow };
      curve(hand, mid, tip, 8 * s, INK);
      curve(hand, mid, tip, 4.5 * s, c.blade);
      ctx.globalAlpha = 0.7 * f.alpha;
      curve({ x: lerp(hand.x, mid.x, 0.3), y: lerp(hand.y, mid.y, 0.3) }, { x: mid.x - dy * 0.01, y: mid.y + dx * 0.01 }, tip, 1.4, '#ffffff');
      ctx.globalAlpha = f.alpha;
    }
    const gx = -Math.cos(p.sw) * 8 * s, gy = Math.sin(p.sw) * 8 * s;
    path([{ x: hand.x - gx, y: hand.y - gy }, { x: hand.x + gx, y: hand.y + gy }], 4 * s, c.trim);
  }
  ctx.fillStyle = c.skin; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hand.x, hand.y, 5 * s, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.restore();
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
