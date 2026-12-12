import {
  GROUND,
  H,
  INK,
  TAU,
  W,
  clamp,
  ctx,
  down,
  ell,
  hit,
  keyText,
  lerp,
  rng,
  sfx,
  star,
  text,
} from './core.js';
import { Duel } from './duel.js';
import { LOOK, animate, drawFighter, makeFighter, setState } from './fighter.js';
import { Mini, mini } from './mini.js';
import {
  THEMES,
  drawLeaves,
  finishFrame,
  makeBackdrop,
  makeLeaves,
  updateLeaves,
} from './paint.js';
import { CHAPTER, Script, Story, act, duel, say, wait } from './script.js';
import { PORTRAIT, Toast, bg } from './ui.js';
import { World, polyDist } from './world.js';
import { Kit, coinIcon, populateShops, renderShopMarkers, shopPointers } from './kit.js';
/* The open field: things to do between the poem's scenes, the way the road offers them.
   Camps of bandits, raiders and corsairs sit off the road. Ride close and they come for you: first a standoff (hold
   J, and let go the instant the first man truly strikes, which cuts him down at once), then each of the rest in turn,
   your wounds carried from fight to fight. Beasts lie up in their lairs. Scrolls of the poem's sayings lie where
   travellers dropped them, and warm springs heal and strengthen whoever rests in them.
   What each pays (kit.js): a camp, gold and goods; a beast, hides and, the first time, a trophy to wear as a charm;
   scrolls open charm slots; springs, max health. Merchants stand in the towns (kit.js SHOPS).

   Which regions have what is set in FIELD below, by chapter and region. Where things go is worked out from the map
   itself (open, reachable ground, away from the clearings where the story's scenes happen), the same way every
   time. What you have done is kept in the chapter's flags, so a camp stays cleared. */

/* ---------- the poem's sayings, found on scrolls (plain renderings; stanza numbers follow the Georgian text) ---------- */
export const SAYINGS = [
  ['What you give away is yours; what you keep is lost.', 50],
  ["A lion's cubs are lions alike, be they male or female.", 39],
  ['Better to settle the matter than to brood over it.', 107],
  ['There is no grief that joy does not overcome.', 638],
  ['Who reaps joy without first working through grief?', 879],
  ['Joy comes in the end to whoever first endures grief.', 915],
  ['It is in trouble that a sensible person needs their sense.', 1191],
  ['Joy is sweet once a person has come through grief.', 1533],
  ['It is in need that a person wants a brother and kin.', 773],
  ["Service to one's lord is never wasted.", 780],
  ['Not forgetting a friend never does us harm.', 798],
  ['A brother should act as a brother.', 934],
  ['To abandon a friend, ah, suits a man badly.', 1565],
  ['Sometimes speaking beats silence, and sometimes speaking does the damage.', 751],
  ["Telling one's troubles is a great comfort, if the moment is right.", 924],
  ['How can a doctor cure someone who will not say what is wrong?', 1083],
  ['A sensible person should never rush.', 539],
  ['Another person knows better what advice will help you.', 662],
  ["Everyone is wise about someone else's battle.", 850],
  ['The wise love a teacher, but a lesson stabs the fool to the heart.', 904],
  ['A traveller who stops is making a mistake.', 1016],
  ['What kind of light is it that darkness follows?', 36],
  ['Nobody changes providence. What is not to be will not be.', 190],
  ['Luck, effort and victory will come to us, if God wills it.', 903],
  ["Strength is no use to you without God's power behind it.", 1046],
  ['What I want I do not have, and what I have I do not want.', 1094],
  ['Let us give generously. Meanness is for the ignorant.', 549],
  ['What is in the jug is what pours out.', 1094],
  ['Like gives birth to like.', 1323],
  ['A person who does good does not come to harm in the end.', 1500],
  ['Nobody gets a pearl without paying and bargaining for it.', 162],
  ['Better to have no man than a resentful one.', 768],
  ['Nobody can turn bad into good, or be born a second time.', 185],
  ['Nobody who has not suffered can truly enjoy happiness.', 1637],
];

/* ---------- who you meet in the field ---------- */
Object.assign(LOOK, {
  banditB: {
    ...LOOK.bandit,
    cloth: '#6a5a44',
    clothDark: '#4a3e2e',
    scarf: '#7a2a1e',
    hat: 'scarf',
    mask: false,
    moustache: true,
    coat: 0.4,
    sash: '#7a2a1e',
  },
  banditLeader: {
    ...LOOK.bandit,
    cloth: '#4a2e22',
    clothDark: '#2e1c14',
    trim: '#c9a040',
    hat: 'cap',
    capCol: '#2a1a12',
    mask: false,
    beard: true,
    coat: 0.55,
    sash: '#9b2c22',
    cape: '#3a2a1e',
  },
});
// how hard the field's fighters are grows with the chapter, a little slower than the poem's own duels
function ai(level, more = {}) {
  return {
    trade: level >= 2,
    parriedT: 0.9,
    brokenT: 1.3,
    read: 0.15 + 0.05 * level,
    wind: [0.52 - 0.015 * level, 0.7 - 0.02 * level],
    heavyWind: [0.62, 0.86],
    heavyChance: 0.06 + 0.03 * level,
    combo: level >= 3 ? 2 : 1,
    comboChance: 0.3 + 0.04 * level,
    think: [0.8 - 0.04 * level, 1.15 - 0.05 * level],
    aggro: 0.5 + 0.04 * level,
    switch: 0.32,
    dmg: 8 + level,
    heavyDmg: 18 + 2 * level,
    reach: 130,
    speed: 145 + 5 * level,
    compRegen: 5,
    ...more,
  };
}
const CAMPS = {
  bandits: {
    men: [
      ['A bandit', 'bandit'],
      ['A bandit', 'banditB'],
    ],
    leader: ['The bandit leader', 'banditLeader'],
    what: 'Bandit camp',
  },
  raiders: {
    men: [['A Khatavian raider', 'khatavian']],
    leader: ['A Khatavian captain', 'khatavian'],
    what: "Raiders' camp",
  },
  corsairs: {
    men: [
      ['A corsair', 'corsair'],
      ['A corsair', 'corsair2'],
    ],
    leader: ['A corsair captain', 'corsairCaptain'],
    what: 'Corsair camp',
  },
  kaji: {
    men: [
      ['A Kaji guard', 'kajiGuard'],
      ['A Kaji guard', 'kajiGuard2'],
    ],
    leader: ['A Kaji knight', 'kajiKnight'],
    what: 'Kaji outpost',
  },
  hill: {
    men: [['A hillman', 'hillMan']],
    leader: ['A hill lord', 'hillLord'],
    what: 'Rebel camp',
  },
};
/* What each region holds. camps: [kind, men] (the last man is the leader); lairs: beasts; scrolls and springs: how many.
   theme (and bg) is the backdrop of the fights there. */
export const FIELD = {
  '1/hunt': { scrolls: 3, springs: 1 },
  '1/wild': {
    camps: [
      ['bandits', 2],
      ['bandits', 3],
    ],
    scrolls: 4,
    springs: 1,
    theme: 'road',
  },
  '1/oasis': { camps: [['bandits', 2]], scrolls: 3, springs: 1, theme: 'road' },
  '1/heights': { camps: [['bandits', 3]], lairs: ['lion'], scrolls: 3, springs: 1, theme: 'dawn' },
  '1/port': { camps: [['corsairs', 2]], scrolls: 3, theme: 'sea', bg: 'shore' },
  '2/garden': { scrolls: 3 },
  '2/khataeti': {
    camps: [
      ['raiders', 2],
      ['raiders', 3],
    ],
    scrolls: 3,
    springs: 1,
    theme: 'steppe',
  },
  '2/coast': { camps: [['corsairs', 2]], scrolls: 3, theme: 'sea', bg: 'shore' },
  '3/border': { camps: [['bandits', 3]], scrolls: 3, springs: 1, theme: 'road' },
  '4/reeds': { lairs: ['panther'], scrolls: 3, theme: 'steppe', bg: 'reeds' },
  '4/eastShore': {
    camps: [
      ['bandits', 2],
      ['bandits', 3],
    ],
    scrolls: 3,
    springs: 1,
    theme: 'steppe',
  },
  '4/huntPlain': { scrolls: 2 },
  '4/caravanShore': { camps: [['corsairs', 3]], scrolls: 2, theme: 'sea', bg: 'shore' },
  // Gulansharo by day: scrolls in the streets and gardens (the city's errands are Chapter 5's own, in its story.js)
  '5/gulansharo': { scrolls: 3 },
  '6/reedsSummer': { lairs: ['panther', 'lion'], scrolls: 3, theme: 'steppe', bg: 'reeds' },
  '6/pastures': {
    camps: [
      ['kaji', 2],
      ['kaji', 3],
    ],
    scrolls: 3,
    springs: 1,
    theme: 'steppe',
  },
  '7/coast': { scrolls: 2 },
  '7/arabia': { scrolls: 2, springs: 1 },
  '7/india': {
    camps: [
      ['hill', 2],
      ['hill', 3],
    ],
    scrolls: 3,
    springs: 1,
    theme: 'india',
  },
};
const REWARD = { spring: 4 };
// what a camp yields: gold (plus `per` for each man in it) and goods, [fewest, most]; it grows with the chapter
const LOOT = {
  bandits: { gold: 8, per: 4, goods: { steel: [1, 3] } },
  raiders: { gold: 10, per: 4, goods: { steel: [1, 2], hide: [1, 2] } },
  corsairs: { gold: 10, per: 5, goods: { silk: [1, 2], pearls: [0, 1] } },
  kaji: { gold: 12, per: 5, goods: { steel: [2, 3], silk: [0, 1] } },
  hill: { gold: 12, per: 5, goods: { steel: [1, 2], hide: [1, 2] } },
};
const goldScale = () => 1 + 0.25 * (CHAPTER.num - 1);
function campLoot(camp) {
  const loot = LOOT[camp.kind] || LOOT.bandits;
  const random = rng(CHAPTER.num * 977 + camp.i * 131 + 7);
  const goods = {};
  for (const [g, [a, b]] of Object.entries(loot.goods)) {
    goods[g] = a + Math.floor(random() * (b - a + 1));
  }
  return { gold: Math.round((loot.gold + loot.per * camp.n) * goldScale()), goods };
}
// what a man you spared brings you, when he finds you again
const DEBT_CHARMS = ['crane', 'coral', 'iron', 'turquoise', 'agate'];

/* ---------- spare or finish ----------
   Finishing a beaten man pays now: you take what he carried. Sparing pays later: a man you spared may find you on a
   later road, a changed man, with a gift worth more. Story.state.spared lists them, the whole journey long, with the
   hero who spared them; only that hero is repaid, and never in the region where it happened. */
export const PAY = { now: 15, later: 30 }; // gold: a leader's purse now, or a spared man's gift later (with a charm)
export const Mercy = {
  list() {
    return Story.state.spared || (Story.state.spared = []);
  },
  spare(was) {
    this.list().push({
      was,
      hero: CHAPTER.hero.name,
      ch: CHAPTER.num,
      key: Field.key,
      paid: false,
    });
    Story.save();
  },
  owed() {
    return this.list().find(
      entry => !entry.paid && entry.hero === CHAPTER.hero.name && entry.key !== Field.key,
    );
  },
};

/* ---------- where things go ---------- */
function place(spec, plan, seed) {
  const region = World.region;
  const cell = 32;
  const cols = Math.ceil(region.w / cell);
  const rows = Math.ceil(region.h / cell);
  const saved = World.npcs;
  World.npcs = [];
  // the ground a rider can reach from where he comes in
  const seen = new Uint8Array(cols * rows);
  const open = [];
  const sx = clamp(Math.floor(spec.spawn[0] / cell), 0, cols - 1);
  const sy = clamp(Math.floor(spec.spawn[1] / cell), 0, rows - 1);
  const q = [sx + sy * cols];
  seen[q[0]] = 1;
  while (q.length) {
    const i = q.pop();
    const x = i % cols;
    const y = (i / cols) | 0;
    open.push(i);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx;
      const ny = y + dy;
      const j = nx + ny * cols;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen[j]) continue;
      seen[j] = 1;
      if (!World.blocked(nx * cell + cell / 2, ny * cell + cell / 2, 18)) q.push(j);
    }
  }
  const R2 = rng(seed);
  for (let i = open.length - 1; i > 0; i--) {
    const j = Math.floor(R2() * (i + 1));
    [open[i], open[j]] = [open[j], open[i]];
  }
  const clears = spec.clear || [];
  const props = (spec.props || []).filter(prop => prop.type !== 'flowers' && prop.type !== 'rock');
  const taken = [];
  const pathD = (x, y) => Math.min(Infinity, ...(spec.paths || []).map(p => polyDist(x, y, p)));
  const pick = (room, minGap, tries) => {
    for (let pass = 0; pass < 3; pass++) {
      const k = [1, 0.6, 0.3][pass];
      for (const i of open) {
        const x = (i % cols) * cell + cell / 2;
        const y = ((i / cols) | 0) * cell + cell / 2;
        if (x < 160 || y < 160 || x > region.w - 160 || y > region.h - 160) continue;
        if (Math.hypot(x - spec.spawn[0], y - spec.spawn[1]) < 520 * k) continue;
        if (clears.some(c => Math.hypot(x - c[0], y - c[1]) < (c[2] + 90) * k)) continue;
        if (props.some(prop => Math.hypot(x - prop.x, y - prop.y) < 220 * k)) continue;
        if (taken.some(t => Math.hypot(x - t.x, y - t.y) < Math.max(minGap, t.gap) * k)) continue;
        if (tries && !tries(x, y, k)) continue;
        if (
          room &&
          [
            [room, 0],
            [-room, 0],
            [0, room],
            [0, -room],
          ].some(([dx, dy]) => World.blocked(x + dx, y + dy, 16))
        ) {
          continue;
        }
        const t = { x, y, gap: minGap };
        taken.push(t);
        return t;
      }
    }
    return null;
  };
  const out = { camps: [], lairs: [], scrolls: [], springs: [], debt: null };
  // camps sit within sight of a road, but off it; beasts lie further out; scrolls and springs anywhere
  for (const camp of plan.camps || []) {
    const t = pick(90, 650, (x, y, k) => {
      const d = pathD(x, y);
      return d > 150 * k && d < 520 / k;
    });
    if (t) out.camps.push({ ...t, kind: camp[0], n: camp[1] });
  }
  for (const b of plan.lairs || []) {
    const t = pick(60, 600, (x, y, k) => pathD(x, y) > 260 * k);
    if (t) out.lairs.push({ ...t, beast: b });
  }
  for (let i = 0; i < (plan.springs || 0); i++) {
    const t = pick(70, 500);
    if (t) out.springs.push(t);
  }
  for (let i = 0; i < (plan.scrolls || 0); i++) {
    const t = pick(30, 380);
    if (t) out.scrolls.push(t);
  }
  // where a man you once spared waits for you, if one does (picked last, so nothing else moves)
  out.debt = pick(40, 300);
  World.npcs = saved;
  return out;
}

/* ---------- the field ---------- */
export const Field = {
  cache: {},
  cur: null,
  plan: null,
  key: null,
  t: 0,
  found: null,
  chime: 0,
  flagKey(kind, i) {
    return `field:${this.key}:${kind}${i}`;
  },
  done(kind, i) {
    return Story.has(this.flagKey(kind, i));
  },
  // set up the field for the region just entered (World.load has built it)
  enter() {
    this.key = CHAPTER.num + '/' + World.key;
    this.plan = FIELD[this.key] || null;
    const spec = World.region.spec;
    if (!this.plan || spec.pal.night) {
      this.cur = null;
      return;
    }
    if (!this.cache[this.key]) {
      this.cache[this.key] = place(spec, this.plan, (spec.seed || 1) * 7919 + CHAPTER.num * 131);
    }
    this.cur = this.cache[this.key];
    this.ents = [];
    this.cur.camps.forEach((camp, i) => {
      camp.i = i;
      camp.alert = 0;
      const campType = CAMPS[camp.kind];
      camp.men = [];
      for (let m = 0; m < camp.n; m++) {
        const lead = m === camp.n - 1;
        const [name, look] = lead ? campType.leader : campType.men[m % campType.men.length];
        const angle = (m / camp.n) * TAU + 0.4;
        const r = 46 + (m % 2) * 10;
        camp.men.push({
          name,
          look: LOOK[look] ? look : 'bandit',
          lead,
          x: camp.x + Math.cos(angle) * r,
          y: camp.y + Math.sin(angle) * r,
          ang: angle + Math.PI,
          home: angle,
        });
      }
    });
    this.cur.lairs.forEach((lair, i) => {
      lair.i = i;
      lair.alert = 0;
      lair.ang = i * 2.1;
    });
  },
  // the field's people join the world's npcs, so they are drawn and sorted with everyone else (populate calls this)
  populate(add) {
    populateShops(this.key, add);
    if (!this.cur) return;
    this.cur.camps.forEach(camp => {
      if (this.done('camp', camp.i)) return;
      for (const m of camp.men) {
        m.npc = add({
          id: `field-${camp.i}-${m.x | 0}`,
          name: m.name,
          look: m.look,
          x: m.x,
          y: m.y,
          ang: m.ang,
          ghost: true,
          fieldFoe: true,
        });
      }
    });
    this.cur.lairs.forEach(lair => {
      if (this.done('lair', lair.i)) return;
      lair.npc = add({
        id: `field-lair-${lair.i}`,
        name: lair.beast,
        look: lair.beast,
        x: lair.x,
        y: lair.y,
        ang: lair.ang,
        ghost: true,
        fieldFoe: true,
        pose: 'stand',
      });
    });
    this.cur.springs.forEach((spring, i) => {
      if (this.done('spring', i)) return;
      add({
        id: `field-spring-${i}`,
        name: 'Spring',
        look: LOOK.servant,
        x: spring.x,
        y: spring.y,
        spot: true,
        prompt: 'Rest at the warm spring',
        reach: 80,
        talk: () => springScene(i),
      });
    });
    const owed = Mercy.owed();
    if (owed && this.cur.debt) {
      PORTRAIT['A stranger'] = 'traveller'; // set here, not at load: ui.js may not be ready while the engine's modules load
      add({
        id: 'field-debt',
        name: 'A stranger',
        look: 'traveller',
        x: this.cur.debt.x,
        y: this.cur.debt.y,
        ang: 0,
        talk: () => debtScene(owed),
        prompt: 'Speak with the stranger',
      });
      if (this.told !== this.key) {
        this.told = this.key;
        Toast.show('Someone asks after you', 'A stranger on this road is looking for you.');
      }
    }
  },
  // is the player free to be drawn into a fight? (not in a scene, and not right beside someone he could talk to)
  quiet() {
    if (Script.active || World.focus || Duel.active || Mini.cur) return false;
    const player = World.player;
    return !World.npcs.some(
      npc =>
        npc.talk &&
        !npc.spot &&
        npc.visible &&
        Math.hypot(npc.x - player.x, npc.y - player.y) < 140,
    );
  },
  update(dt, control) {
    this.t += dt;
    if (!this.cur) return;
    const player = World.player;
    this.chime = Math.max(0, this.chime - dt);
    // camps: men idle round the fire, turn as you come near, and close in
    for (const camp of this.cur.camps) {
      if (this.done('camp', camp.i)) continue;
      const dist = Math.hypot(player.x - camp.x, player.y - camp.y);
      camp.alert = clamp(camp.alert + (dist < 420 ? dt * 1.4 : -dt * 0.5), 0, 1);
      for (const m of camp.men) {
        const n = m.npc;
        if (!n) continue;
        if (camp.alert > 0.3) {
          const angle = Math.atan2(player.y - n.y, player.x - n.x);
          n.ang = lerp(n.ang, angle, 1 - Math.exp(-dt * 4));
        } else {
          n.ang = m.home + Math.PI + Math.sin(this.t * 0.7 + m.x) * 0.25;
        }
      }
      if (control && dist < 250 && this.quiet()) {
        Script.run(() => campScene(camp));
        return;
      }
    }
    for (const lair of this.cur.lairs) {
      if (this.done('lair', lair.i) || !lair.npc) continue;
      const dist = Math.hypot(player.x - lair.x, player.y - lair.y);
      lair.alert = clamp(lair.alert + (dist < 360 ? dt * 1.2 : -dt * 0.4), 0, 1);
      if (lair.alert > 0.3) lair.npc.ang = Math.atan2(player.y - lair.y, player.x - lair.x);
      else lair.npc.ang = lair.ang + Math.sin(this.t * 0.4) * 0.2;
      if (control && dist < 200 && this.quiet()) {
        Script.run(() => lairScene(lair));
        return;
      }
    }
    // scrolls: ride over one to take it up
    this.cur.scrolls.forEach((scroll, i) => {
      if (this.done('scroll', i)) return;
      const dist = Math.hypot(player.x - scroll.x, player.y - scroll.y);
      if (dist < 360 && this.chime <= 0) {
        sfx('glint');
        this.chime = 2.2;
      }
      if (control && dist < 42) takeScroll(i);
    });
  },
  // under everyone: the camps' fires and gear, the springs, the scrolls
  renderGround(cx, cy) {
    if (!this.cur) return;
    const t = this.t;
    for (const camp of this.cur.camps) {
      const x = camp.x - cx;
      const y = camp.y - cy;
      if (x < -200 || y < -200 || x > W + 200 || y > H + 200) continue;
      const cleared = this.done('camp', camp.i);
      // a trampled ring, bedrolls, a banner on a spear
      ctx.fillStyle = 'rgba(90,70,40,0.35)';
      ell(ctx, x, y, 92, 70);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + camp.i;
        ctx.save();
        ctx.translate(x + Math.cos(a) * 78, y + Math.sin(a) * 58);
        ctx.rotate(a);
        ctx.fillStyle = ['#6d5a44', '#5a4a62', '#7a3a2a'][k];
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-14, -6, 28, 12, 5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 70, y - 40);
      ctx.lineTo(x + 66, y - 4);
      ctx.stroke();
      if (!cleared) {
        const wv = Math.sin(t * 4 + camp.i) * 3;
        ctx.fillStyle = '#8e2b22';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 70, y - 40);
        ctx.quadraticCurveTo(x + 84, y - 40 + wv, x + 96, y - 36 + wv);
        ctx.lineTo(x + 70, y - 26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // the fire (or its ashes)
      if (!cleared) {
        drawCampFire(x, y, t);
      } else {
        ctx.fillStyle = '#3a3430';
        ell(ctx, x, y, 14, 10);
        ctx.fillStyle = '#6a6058';
        ell(ctx, x - 3, y - 2, 6, 4);
      }
    }
    this.cur.springs.forEach((spring, i) => {
      const x = spring.x - cx;
      const y = spring.y - cy;
      if (x < -120 || y < -120 || x > W + 120 || y > H + 120) return;
      drawSpring(x, y, t, this.done('spring', i));
    });
    this.cur.scrolls.forEach((scroll, i) => {
      if (this.done('scroll', i)) return;
      const x = scroll.x - cx;
      const y = scroll.y - cy;
      if (x < -60 || y < -60 || x > W + 60 || y > H + 60) return;
      drawScroll(x, y, t + i);
    });
  },
  // over everyone: smoke from the fires and the camp's alarm
  renderOver(cx, cy) {
    if (!this.cur) return;
    for (const camp of this.cur.camps) {
      if (this.done('camp', camp.i)) continue;
      const x = camp.x - cx;
      const y = camp.y - cy;
      for (let k = 0; k < 7; k++) {
        const ph = (this.t * 0.25 + k / 7) % 1;
        const sx = x + Math.sin(ph * 5 + k) * 10 + ph * 40;
        const sy = y - ph * 170;
        ctx.fillStyle = `rgba(60,52,46,${0.32 * (1 - ph)})`;
        ell(ctx, sx, sy, 10 + ph * 30, 8 + ph * 24);
      }
      if (camp.alert > 0.05) alarm(x, y - 96, camp.alert);
    }
    for (const lair of this.cur.lairs) {
      if (!this.done('lair', lair.i) && lair.alert > 0.05) {
        alarm(lair.x - cx, lair.y - cy - 60, lair.alert);
      }
    }
  },
  // merchants' coins are shown in every region that has merchants, whatever else it holds
  renderMarkers(cx, cy) {
    renderShopMarkers(this.key, cx, cy, this.t);
  },
  // the tally for this region, and pointers to camps and springs that are near but out of sight
  renderHUD() {
    const here = this.cur;
    const player = World.player;
    const cx = World.cam.x;
    const cy = World.cam.y;
    const parts = [['gold', `${Kit.of().gold}`]];
    const n = (arr, kind) => arr.filter((_, i) => this.done(kind, i)).length;
    if (here) {
      if (here.camps.length) parts.push(['camp', `${n(here.camps, 'camp')}/${here.camps.length}`]);
      if (here.lairs.length) parts.push(['lair', `${n(here.lairs, 'lair')}/${here.lairs.length}`]);
      if (here.scrolls.length) {
        parts.push(['scroll', `${n(here.scrolls, 'scroll')}/${here.scrolls.length}`]);
      }
      if (here.springs.length) {
        parts.push(['spring', `${n(here.springs, 'spring')}/${here.springs.length}`]);
      }
    }
    const w = parts.length * 92 + 16;
    const x0 = W - 24 - w;
    const y0 = H - 50;
    ctx.fillStyle = 'rgba(18,10,6,0.5)';
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, 38, 12);
    ctx.fill();
    parts.forEach(([k, s], i) => {
      const x = x0 + 26 + i * 92;
      icon(k, x, y0 + 19, 1);
      text(s, x + 18, y0 + 20, 18, '#f6e8cc', 'left', true);
    });
    const edge = (wx, wy, kind) => {
      const sx = wx - cx;
      const sy = wy - cy;
      if (sx > 30 && sx < W - 30 && sy > 70 && sy < H - 50) return;
      const dist = Math.hypot(wx - player.x, wy - player.y);
      if (dist > 1100) return;
      const angle = Math.atan2(wy - player.y, wx - player.x);
      const r = 92;
      const x = player.x - cx + Math.cos(angle) * r;
      const y = player.y - cy + Math.sin(angle) * r;
      ctx.globalAlpha = clamp(1.4 - dist / 1100, 0.3, 0.9);
      icon(kind, x, y, 0.8);
      ctx.globalAlpha = 1;
    };
    shopPointers(this.key, player, cx, cy, edge);
    if (!here) return;
    here.camps.forEach((camp, i) => {
      if (!this.done('camp', i)) edge(camp.x, camp.y, 'camp');
    });
    here.lairs.forEach((lair, i) => {
      if (!this.done('lair', i)) edge(lair.x, lair.y, 'lair');
    });
    here.springs.forEach((spring, i) => {
      if (!this.done('spring', i)) edge(spring.x, spring.y, 'spring');
    });
  },
};

/* ---------- scenes ---------- */
const hero = () => ({
  name: CHAPTER.hero.name,
  look: World.region.spec.heroLook || CHAPTER.hero.look,
});
function fightSpec(name, look, lead, level, opts = {}) {
  const plan = Field.plan;
  const beast = !!(LOOK[look] && LOOK[look].beast);
  return {
    key: 'field',
    kicker: opts.kicker,
    title: opts.title || name.replace(/^An? /, '').replace(/^\w/, ch => ch.toUpperCase()),
    where: opts.where,
    theme: plan.theme || 'road',
    bg: plan.bg,
    hero: hero(),
    noMercy: !lead || beast,
    endLine: beast ? 'The beast lies still.' : 'He goes down, and does not rise.',
    kneelLine: `The ${name.replace(/^(An?|The) /, '').toLowerCase()} throws down his sword and kneels.`,
    spareLine: 'He runs for the hills. Let the road remember it.',
    finishLine: 'You end it. The fire burns lower.',
    foe: beast
      ? {
          name,
          look,
          hp: 110 + 10 * level,
          comp: 85,
          scale: look === 'lion' ? 1 : 0.92,
          ai: ai(level, {
            heavyChance: 0.26,
            combo: 2,
            comboChance: 0.55,
            reach: 145,
            speed: 195,
            dmg: 10 + level,
          }),
        }
      : {
          name,
          look,
          hp: lead ? 105 + 12 * level : 60 + 9 * level,
          comp: lead ? 95 : 70,
          scale: lead ? 1.06 : 1,
          ai: ai(lead ? level + 0.6 : level),
        },
  };
}
const level = () => 1 + (CHAPTER.num - 1) * 0.6;
function* campScene(camp) {
  const campType = CAMPS[camp.kind];
  const lvl = level();
  const where = World.region.spec.name || campType.what;
  yield act(() => {
    camp.alert = 1;
    World.focus = { x: (camp.x + World.player.x) / 2, y: (camp.y + World.player.y) / 2 };
    sfx('warn');
  });
  yield wait(0.7);
  yield act(() => {
    World.focus = null;
  });
  const men = camp.men.map(m =>
    fightSpec(m.name, m.look, m.lead, lvl, { kicker: campType.what, where }),
  );
  const standoff = yield mini(
    makeStandoff({
      hero: hero(),
      foe: men[0].foe,
      theme: Field.plan.theme || 'road',
      bg: Field.plan.bg,
      what: campType.what,
    }),
  );
  let hp = standoff && standoff.win ? 1 : 0.7;
  let from = standoff && standoff.win ? 1 : 0;
  for (let i = from; i < men.length; i++) {
    const result = yield duel(men[i], { hpFrac: hp });
    hp = result && result.hp != null ? Math.max(0.35, result.hp) : hp;
    if (men[i].foe && camp.men[i].lead && result && result.mercy) {
      const what = campType.what.toLowerCase();
      if (result.mercy === 'spare') {
        yield act(() => {
          Mercy.spare(`the leader of a ${what}`);
          Story.ledgerAdd('deed', `Spared the leader of a ${what}. Sparing pays later.`);
        });
      } else {
        yield act(() => {
          const got = Kit.gain({ gold: Math.round(PAY.now * goldScale()) }, { loot: true });
          Story.ledgerAdd(
            'deed',
            `Cut down the leader of a ${what}, and took his purse. (+${got})`,
          );
        });
      }
    }
  }
  yield act(() => {
    Story.state.flags[Field.flagKey('camp', camp.i)] = true;
    const got = Kit.gain(campLoot(camp), { loot: true });
    for (const m of camp.men) if (m.npc) m.npc.visible = false;
    Toast.show(`${campType.what} cleared`, `The road is safer. You take what they had: ${got}.`);
    sfx('win');
    Story.save();
  });
}
function* lairScene(lair) {
  const name = lair.beast === 'lion' ? 'A lion' : 'A panther';
  yield act(() => {
    World.focus = { x: lair.x, y: lair.y };
    sfx('warn');
  });
  yield wait(0.6);
  yield act(() => {
    World.focus = null;
  });
  yield duel(
    fightSpec(name, lair.beast, false, level(), {
      kicker: 'A beast in its lair',
      title: lair.beast === 'lion' ? 'The Lion' : 'The Panther',
      where: 'Its lair in the long grass',
    }),
  );
  yield act(() => {
    Story.state.flags[Field.flagKey('lair', lair.i)] = true;
    const trophy = lair.beast === 'lion' ? 'lionClaw' : 'pantherTooth';
    const first = !Kit.owns(trophy);
    const got = Kit.gain({ goods: { hide: 3 }, items: [trophy] });
    if (lair.npc) {
      lair.npc.pose = 'lie';
      lair.npc.visible = true;
    }
    Toast.show(
      'Lair cleared',
      `The herds can graze here again. You take ${got}.${first ? ' Wear the trophy as a charm (I).' : ''}`,
    );
    Story.save();
  });
}
// a man you spared, met again on a later road
function* debtScene(debt) {
  const hero = CHAPTER.hero.name;
  yield say(
    'A stranger',
    `${hero}! You do not know me. You spared me once, when I was ${debt.was}. I have left that life, and I have asked for you on every road since.`,
  );
  yield say(
    'A stranger',
    'Take this. It is honestly come by, this time. What you give away is yours, they say; you gave me my life.',
  );
  yield act(() => {
    debt.paid = true;
    const charm = DEBT_CHARMS.find(id => !Kit.owns(id));
    const got = Kit.gain({
      gold: Math.round(PAY.later * goldScale()) + (charm ? 0 : 20),
      items: charm ? [charm] : [],
    });
    const n = World.npc('field-debt');
    if (n) n.visible = false;
    Story.ledgerAdd(
      'deed',
      `Met again the man you spared, once ${debt.was}. He repaid you: ${got}.`,
    );
    sfx('win');
    Story.save();
  });
}
function takeScroll(i) {
  const k = Field.flagKey('scroll', i);
  Story.state.flags[k] = true;
  const slotsWas = Kit.charmSlots();
  // which saying: the next one this journey has not yet found
  const got = Story.state.sayings || (Story.state.sayings = []);
  const idx = SAYINGS.findIndex((_, j) => !got.includes(j));
  const j = idx < 0 ? (i * 7 + CHAPTER.num) % SAYINGS.length : idx;
  if (!got.includes(j)) got.push(j);
  const [line, st] = SAYINGS[j];
  sfx('page');
  sfx('oath');
  const opened = Kit.charmSlots() > slotsWas;
  Toast.show(
    `A scroll of verses (${got.length}/${SAYINGS.length})`,
    `"${line}" (stanza ${st})${opened ? '  Wisdom gathered: you can wear another charm.' : ''}`,
  );
  Story.save();
}
function* springScene(i) {
  yield act(() => {
    sfx('ui');
  });
  yield {
    start() {
      Field.resting = 0;
    },
    update(dt) {
      Field.resting += dt;
      return Field.resting > 1.6;
    },
  };
  yield act(() => {
    Field.resting = null;
    Story.state.flags[Field.flagKey('spring', i)] = true;
    Story.state.maxHp += REWARD.spring;
    const n = World.npcs.find(npc => npc.id === `field-spring-${i}`);
    if (n) n.visible = false;
    Toast.show('A warm spring', `You rest, and rise stronger. (+${REWARD.spring} max health)`);
    sfx('win');
    Story.save();
  });
}

/* ---------- the standoff ----------
   Side view, two men and the wind. Hold J (or Space) to begin. He feints, once or more; then he truly strikes, with
   the gold glint. Let go of J within the moment after the glint and you cut him down as he comes. Let go during a feint
   or too late, and he cuts you. */
export function makeStandoff(opts) {
  const game = {
    done: false,
    result: null,
    phase: 'intro',
    t: 0,
    held: false,
    feints: [],
    real: 0,
    fx: [],
    msg: '',
    slow: 0,
  };
  const theme = THEMES[opts.theme] || THEMES.road;
  const back = opts.bg
    ? bg(opts.bg)
    : makeStandoff.bk[opts.theme] || (makeStandoff.bk[opts.theme] = makeBackdrop(theme, 77));
  const me = makeFighter({
    name: opts.hero.name,
    look: Kit.look(opts.hero.name, opts.hero.look),
    x: 360,
    facing: 1,
    pose: 'guardLow',
    state: 'idle',
  });
  const win = 0.42 * (1 + Kit.stats(opts.hero.name).focus * 0.5); // a steadier eye (focus) gives a longer moment to strike
  const foe = makeFighter({
    name: opts.foe.name,
    look: opts.foe.look,
    x: 920,
    facing: -1,
    pose: 'guardHigh',
    state: 'idle',
    scale: opts.foe.scale,
  });
  me.guard = 'low';
  const leaves = makeLeaves(Math.max(30, theme.leafN || 20));
  const holding = () => !!(down['j'] || down[' ']);
  function plan() {
    const n = Math.floor(Math.random() * 3) + (Math.random() < 0.4 ? 1 : 0);
    let t = 0.9 + Math.random() * 0.8;
    game.feints = [];
    for (let i = 0; i < n; i++) {
      game.feints.push({ at: t, done: false });
      t += 0.7 + Math.random() * 1.0;
    }
    game.real = t + 0.4 + Math.random() * 1.1;
  }
  function finish(win, msg) {
    game.phase = 'end';
    game.t = 0;
    game.msg = msg;
    game.result = { win };
    if (win) {
      sfx('hit');
      sfx('win');
      game.slow = 0.9;
      me.x = 820;
      setState(me, 'strike');
      me.atk = { line: 'high' };
      setState(foe, 'kneel');
      foe.hp = 0;
      for (let i = 0; i < 26; i++) {
        const angle = Math.random() * TAU;
        const v = 150 + Math.random() * 380;
        game.fx.push({
          x: 880,
          y: GROUND - 150,
          vx: Math.cos(angle) * v,
          vy: Math.sin(angle) * v - 120,
          t: 0,
        });
      }
    } else {
      sfx('hit');
      sfx('lose');
      setState(foe, 'strike');
      foe.atk = { line: 'high' };
      foe.x = 520;
      setState(me, 'hurt');
    }
  }
  game.update = function (realDt) {
    const dt = realDt * (game.slow > 0 ? 0.3 : 1);
    game.slow = Math.max(0, game.slow - realDt);
    game.t += dt;
    animate(me, dt);
    animate(foe, dt);
    updateLeaves(leaves, 1.4, dt, game.t);
    for (const p of game.fx) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 600 * dt;
    }
    if (game.phase === 'intro') {
      if (game.t > 1.2 && holding()) {
        game.phase = 'hold';
        game.t = 0;
        plan();
        sfx('select');
      }
      return;
    }
    if (game.phase === 'hold') {
      for (const f of game.feints) {
        if (!f.done && game.t >= f.at) {
          f.done = true;
          setState(foe, 'windup');
          foe.atk = { line: 'high' };
          sfx('dodge');
          f.back = game.t + 0.28;
        }
      }
      for (const f of game.feints) {
        if (f.back && game.t >= f.back) {
          f.back = null;
          setState(foe, 'idle');
          foe.atk = null;
        }
      }
      if (game.t >= game.real && foe.state !== 'strike') {
        setState(foe, 'strike');
        foe.atk = { line: 'high' };
        foe.glint = { t: 0, heavy: false };
        sfx('glint');
        game.strikeAt = game.t;
      }
      if (foe.glint) {
        foe.glint.t += dt;
        if (foe.glint.t > 0.4) foe.glint = null;
      }
      if (game.strikeAt != null) foe.x = Math.max(560, foe.x - 900 * dt);
      if (!holding()) {
        if (game.strikeAt != null && game.t - game.strikeAt <= win) {
          finish(true, 'Cut down in one stroke');
        } else {
          finish(false, game.strikeAt != null ? 'Too late' : 'Too soon: it was a feint');
        }
      } else if (game.strikeAt != null && game.t - game.strikeAt > win) {
        finish(false, 'Too late');
      }
      return;
    }
    if (game.phase === 'end') {
      if (
        game.t > (game.result.win ? 0.7 : 1.0) &&
        (hit['enter'] || hit['j'] || hit[' '] || hit['e'] || game.t > 2.2)
      ) {
        game.done = true;
      }
    }
  };
  game.render = function () {
    ctx.drawImage(back, 0, 0);
    const tension = game.phase === 'hold' ? Math.min(1, game.t / 2) : game.phase === 'end' ? 1 : 0;
    ctx.fillStyle = `rgba(10,6,4,${0.15 + 0.35 * tension})`;
    ctx.fillRect(0, 0, W, H);
    drawFighter(foe);
    drawFighter(me);
    if (foe.glint) {
      const x = foe.tipW.x;
      const y = foe.tipW.y;
      const k = foe.glint.t / 0.4;
      const R = 40 * (1 - k * 0.6);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, R * 1.6);
      glow.addColorStop(0, `rgba(255,215,110,${0.9 * (1 - k)})`);
      glow.addColorStop(1, 'rgba(255,215,110,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - R * 2, y - R * 2, R * 4, R * 4);
    }
    for (const p of game.fx) {
      if (p.t < 0.8) {
        ctx.fillStyle = `rgba(255,240,210,${1 - p.t / 0.8})`;
        ell(ctx, p.x, p.y, 2.5, 2.5);
      }
    }
    drawLeaves(leaves, theme.leaf || '#e0893a');
    finishFrame();
    // letterbox
    const bar = 40 + 40 * tension;
    ctx.fillStyle = '#0a0604';
    ctx.fillRect(0, 0, W, bar);
    ctx.fillRect(0, H - bar, W, bar);
    if (game.phase === 'intro') {
      const a = Math.min(1, game.t * 2);
      ctx.globalAlpha = a;
      text(opts.what || 'An ambush', W / 2, 150, 24, '#d9a441', 'center', true);
      text('Standoff', W / 2, 200, 54, '#f6e2b0', 'center', true, '600');
      keyText(
        'Hold {J} and wait. He will feint. Let go the instant he truly strikes.',
        W / 2,
        262,
        22,
        '#ecd9b6',
      );
      if (game.t > 1.2) keyText('Hold {J} to begin', W / 2, H - 120, 22, '#ffe2a0');
      ctx.globalAlpha = 1;
    } else if (game.phase === 'hold') {
      const pulse = 0.5 + 0.5 * Math.sin(game.t * 6);
      ctx.globalAlpha = 0.45 + 0.3 * pulse;
      text('Steady...', W / 2, 170, 30, '#f6e2b0', 'center', true);
      ctx.globalAlpha = 1;
    } else if (game.phase === 'end') {
      text(
        game.msg,
        W / 2,
        190,
        44,
        game.result.win ? '#f6e2b0' : '#ffb59a',
        'center',
        true,
        '600',
      );
      text(
        game.result.win ? 'The rest draw their swords.' : 'Wounded, you draw your sword.',
        W / 2,
        244,
        22,
        '#ecd9b6',
        'center',
        true,
      );
    }
  };
  return game;
}
makeStandoff.bk = {};

/* ---------- small pictures ---------- */
function drawCampFire(x, y, t) {
  ctx.fillStyle = '#4a3a2a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  for (let k = 0; k < 7; k++) {
    const angle = (k * TAU) / 7;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * 15, y + Math.sin(angle) * 11, 4.5, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(x, y, 0, x, y, 60);
  glow.addColorStop(0, 'rgba(255,170,80,0.35)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ell(ctx, x, y, 60, 60);
  for (let k = 0; k < 4; k++) {
    const f = Math.sin(t * 9 + k * 1.7) * 2;
    ctx.fillStyle = ['#ffcf6a', '#ff9a3a', '#e8562a', '#fff0b0'][k];
    ell(ctx, x + (k - 1.5) * 3 + f * 0.5, y - 2 - k, 7 - k * 1.2 + f * 0.4, 5 - k + f * 0.3);
  }
}
function drawSpring(x, y, t, used) {
  ctx.fillStyle = '#7a7268';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  for (let k = 0; k < 12; k++) {
    const angle = (k * TAU) / 12;
    const r = 7 + (k % 3) * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * 44, y + Math.sin(angle) * 30, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(x - 8, y - 6, 2, x, y, 42);
  glow.addColorStop(0, '#bfe6e2');
  glow.addColorStop(0.6, '#5fa8b0');
  glow.addColorStop(1, '#2e6a78');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(x, y, 40, 26, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 2; k++) {
    const r = (t * 0.5 + k * 0.5) % 1;
    ctx.globalAlpha = 1 - r;
    ctx.beginPath();
    ctx.ellipse(x + 6, y + 2, 6 + r * 22, 4 + r * 14, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (!used) {
    for (let k = 0; k < 6; k++) {
      const ph = (t * 0.3 + k / 6) % 1;
      ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - ph)})`;
      ell(ctx, x - 20 + k * 8 + Math.sin(ph * 6 + k) * 6, y - ph * 70, 8 + ph * 12, 6 + ph * 8);
    }
  }
}
function drawScroll(x, y, t) {
  const bob = Math.sin(t * 2.5) * 2;
  const glow = ctx.createRadialGradient(x, y + bob, 0, x, y + bob, 38);
  glow.addColorStop(0, `rgba(255,230,150,${0.45 + 0.2 * Math.sin(t * 4)})`);
  glow.addColorStop(1, 'rgba(255,230,150,0)');
  ctx.fillStyle = glow;
  ell(ctx, x, y + bob, 38, 38);
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(-0.4);
  ctx.fillStyle = '#efe2c0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-11, -7, 22, 14, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c9a868';
  for (const sx of [-12, 12]) {
    ctx.beginPath();
    ctx.ellipse(sx, 0, 3, 8, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle = '#8e2b22';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(0, 7);
  ctx.stroke();
  ctx.restore();
  star(x + 12, y - 16 + bob, 4 + Math.sin(t * 5) * 1.5, '#fff4c8', t);
}
function alarm(x, y, a) {
  ctx.fillStyle = 'rgba(18,10,6,0.6)';
  ctx.beginPath();
  ctx.arc(x, y, 15, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = a >= 1 ? '#ff5a3c' : '#ffcf6a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + TAU * a);
  ctx.stroke();
  text(a > 0.6 ? '!' : '?', x, y + 1, 20, a > 0.6 ? '#ff7a5a' : '#ffe2a0', 'center', true, '700');
}
// the tally's little pictures: crossed swords (camp), a paw (lair), a scroll, a spring
export function icon(kind, x, y, scale) {
  if (kind === 'gold' || kind === 'shop') {
    coinIcon(x, y, scale * (kind === 'gold' ? 0.95 : 1.05));
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  if (kind === 'camp') {
    for (const k of [-1, 1]) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-9 * k, 9);
      ctx.quadraticCurveTo(0, 2, 9 * k, -10);
      ctx.stroke();
      ctx.strokeStyle = '#e8ecf0';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = '#d9a441';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-9 * k + 4 * k, 5);
      ctx.lineTo(-9 * k - 2 * k, 10);
      ctx.stroke();
    }
  } else if (kind === 'lair') {
    ctx.fillStyle = '#e8c890';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 4, 6.5, 5.5, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    for (const [px, py] of [
      [-7, -3],
      [-2.5, -7.5],
      [2.5, -7.5],
      [7, -3],
    ]) {
      ctx.beginPath();
      ctx.arc(px, py, 2.6, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'scroll') {
    ctx.rotate(-0.4);
    ctx.fillStyle = '#efe2c0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-9, -6, 18, 12, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c9a868';
    for (const sx of [-10, 10]) {
      ctx.beginPath();
      ctx.ellipse(sx, 0, 2.6, 7, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === 'spring') {
    ctx.fillStyle = '#5fa8b0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 5, 11, 6, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f4f0e8';
    ctx.lineWidth = 2;
    for (const sx of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.quadraticCurveTo(sx + 3, -5, sx, -10);
      ctx.stroke();
    }
  }
  ctx.restore();
}
