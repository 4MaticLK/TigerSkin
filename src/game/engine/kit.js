import {
  GROUND,
  H,
  INK,
  TAU,
  W,
  clamp,
  click,
  ctx,
  ell,
  font,
  hintLine,
  inBox,
  panel,
  pressed,
  sfx,
  text,
  wrap,
} from './core.js';
import { LOOK, animate, drawFighter, makeFighter } from './fighter.js';
import { CHAPTER, Story, say } from './script.js';
import { World } from './world.js';
import { tr } from './lang.js';
import { drawFullLength } from '../view3d/portraits.js';
import { canShow3D } from '../view3d/theatre.js';
/* Gear, gold and merchants: what a hero carries, what it does for him in a fight, and where he can buy, sell and have
   it improved. Modelled on the open-world games (Ghost of Tsushima above all): rewards come in kinds, not only as
   health. Warm springs still make you hardier; camps and beasts pay in gold, goods and trophies; scrolls of the poem's
   sayings open charm slots; merchants in the towns sell swords, armour, helmets and charms, buy what you carry, and
   their smiths raise a blade or a coat by two grades.

   Each hero has his own kit (Avtandil's and Tariel's are kept apart), saved in Story.state.kit and carried from
   chapter to chapter. What a hero wears shows on him in duels and on the map, unless the story has put him in a
   costume of its own (a merchant's coat, the devis' armour). Load-time code here only fills tables: nothing reads
   another engine module until the game is running. */

/* ---------- what gear does ----------
   dmg, speed, brk: added to 1 (×). guard: the share of every blow you do not feel. focus: the parry window grows by
   this share. hp: added to the hero's health in a fight. dodge: seconds added to a roll's safe moment. mend: health
   back on each perfect parry. plunder: more gold from what you take in the field. */
export const BASE = {
  hp: 0,
  dmg: 1,
  speed: 1,
  guard: 0,
  focus: 0,
  brk: 1,
  dodge: 0,
  mend: 0,
  plunder: 0,
};
const pct = value => Math.round(value * 100);
const sign = value => (value >= 0 ? '+' : '−') + Math.abs(value);
export const STAT_TEXT = {
  hp: value => `${sign(value)} health`,
  dmg: value => `${sign(pct(value))}% damage`,
  speed: value => `${sign(pct(value))}% speed`,
  guard: value => `${sign(pct(value))}% guard`,
  focus: value => `${sign(pct(value))}% parry window`,
  brk: value => `${sign(pct(value))}% guard break`,
  dodge: value => `${sign(pct(value / 0.24))}% dodge`,
  mend: value => `${sign(value)} health per perfect parry`,
  plunder: value => `${sign(pct(value))}% gold from loot`,
};
const STAT_ORDER = ['hp', 'dmg', 'speed', 'guard', 'focus', 'brk', 'dodge', 'mend', 'plunder'];
export function statLine(stats, max = 3) {
  return STAT_ORDER.filter(k => stats[k])
    .slice(0, max)
    .map(k => STAT_TEXT[k](stats[k]))
    .join(', ');
}

/* ---------- the gear ----------
   kind: sword, armour, helm or charm. price 0 and gift: never sold in a shop. look: what it changes on the figure. */
export const ITEMS = {
  // swords
  sabre: {
    kind: 'sword',
    name: 'Your own sabre',
    desc: 'A good plain blade, the one you rode out with.',
    stats: {},
    start: true,
  },
  broadSabre: {
    kind: 'sword',
    name: 'Broad sabre',
    desc: 'Wide and heavy in the blade. It bites deep and breaks a guard, but it is slow to swing.',
    price: 55,
    stats: { dmg: 0.12, speed: -0.05, brk: 0.2 },
    look: { blade: '#c4c8ce', bladeW: 1.3, hilt: '#7a5a3a' },
  },
  khorasan: {
    kind: 'sword',
    name: 'Khorasan sabre',
    desc: 'Light and quick, forged in the east. You strike before he sees it coming.',
    price: 95,
    stats: { dmg: 0.08, speed: 0.06 },
    look: { blade: '#e2e8ee', hilt: '#c9a040' },
  },
  indianSteel: {
    kind: 'sword',
    name: 'Sabre of Indian steel',
    desc: 'Watered steel from India, with ripples in the blade like water. It takes an edge like nothing else.',
    price: 210,
    stats: { dmg: 0.18, brk: 0.1 },
    look: { blade: '#b8c4cc', watered: true, hilt: '#d9a441' },
  },
  goldHilt: {
    kind: 'sword',
    name: 'Gold-hilted sabre',
    desc: "A prince's sabre, balanced to a hair: quick, sharp, and kind to the hand that parries with it.",
    price: 280,
    stats: { dmg: 0.15, speed: 0.05, focus: 0.15 },
    look: { blade: '#eef2f6', hilt: '#f0c860' },
  },
  deviSword: {
    kind: 'sword',
    name: "The devis' sword",
    desc: "From the sealed coffer in the devis' treasury. Struck on iron, the iron parts like cotton thread.",
    gift: true,
    stats: { dmg: 0.25, brk: 0.15 },
    look: { blade: '#eef2f6', watered: true, hilt: '#d9a441' },
  },
  // armour
  coat: {
    kind: 'armour',
    name: 'Your own coat',
    desc: 'It keeps the dust off you, and nothing else.',
    stats: {},
    start: true,
  },
  quilted: {
    kind: 'armour',
    name: 'Quilted coat',
    desc: 'Padded with cotton and stitched in rows. It takes the edge off a cut.',
    price: 45,
    stats: { guard: 0.05 },
    look: { quilt: true, coat: 0.5 },
  },
  mail: {
    kind: 'armour',
    name: 'Mail shirt',
    desc: 'Iron rings under the coat. Heavy, but a blade slides off it.',
    price: 125,
    stats: { guard: 0.09, speed: -0.03 },
    look: { mail: true, coat: 0.45 },
  },
  silkCoat: {
    kind: 'armour',
    name: 'Coat of Gulansharo silk',
    desc: 'Many layers of silk. It turns a cut and lets you move like a dancer.',
    price: 160,
    stats: { guard: 0.04, speed: 0.05, focus: 0.2 },
    look: { cloth: '#2f4f7a', clothDark: '#1f3556', trim: '#e3b85a', coat: 0.75 },
  },
  lamellar: {
    kind: 'armour',
    name: 'Lamellar coat',
    desc: 'Small steel plates laced in rows. Almost nothing gets through, but it is heavy.',
    price: 240,
    stats: { guard: 0.12, hp: 8, speed: -0.05 },
    look: {
      mail: true,
      cloth: '#7a7e86',
      clothDark: '#4e525a',
      trim: '#b08a3a',
      coat: 0.5,
      lamellar: { plates: '#7a7e86', lacing: '#b08a3a' }, // steel plates over the mail, drawn by view3d/armour.js
    },
  },
  deviMail: {
    kind: 'armour',
    name: "The devis' hauberk",
    desc: "From the devis' treasury. Nothing can dent it.",
    gift: true,
    stats: { guard: 0.15, hp: 10 },
    look: {
      mail: true,
      cloth: '#8a9098',
      clothDark: '#5e646c',
      trim: '#d9a441',
      coat: 0.45,
    },
  },
  // helmets
  headgear: {
    kind: 'helm',
    name: 'Your own headgear',
    desc: 'What you wear every day.',
    stats: {},
    start: true,
  },
  felt: {
    kind: 'helm',
    name: 'Felt cap',
    desc: "A thick herdsman's cap. It keeps the head cool and the eye steady.",
    price: 25,
    stats: { guard: 0.02, focus: 0.15 },
    look: { hat: 'cap', capCol: '#6a4a2e' },
  },
  helm: {
    kind: 'helm',
    name: 'Steel helmet',
    desc: 'A pointed helmet with a curtain of mail over the neck.',
    price: 75,
    stats: { guard: 0.04, hp: 5 },
    look: { hat: 'helm', plume: null },
  },
  plumed: {
    kind: 'helm',
    name: 'Plumed helmet',
    desc: "A captain's helmet with a red plume. Men give way before it.",
    price: 150,
    stats: { guard: 0.05, hp: 5, brk: 0.1 },
    look: { hat: 'helm', plume: '#c84a3a' },
  },
  deviHelm: {
    kind: 'helm',
    name: "The devis' helmet",
    desc: "A helmet of mail from the devis' treasury. Nothing can dent it.",
    gift: true,
    stats: { guard: 0.05, hp: 8 },
    look: { hat: 'helm' },
  },
  // charms
  lionClaw: {
    kind: 'charm',
    name: "Lion's claw",
    desc: 'Taken from a lion you killed. Worn on a thong, it puts weight behind every cut.',
    gift: true,
    stats: { dmg: 0.06 },
  },
  pantherTooth: {
    kind: 'charm',
    name: "Panther's tooth",
    desc: "Taken from a panther you killed. They say it lends the wearer the beast's quickness.",
    gift: true,
    stats: { speed: 0.06 },
  },
  agate: {
    kind: 'charm',
    name: 'Agate ring',
    desc: 'A banded stone that calms the heart. You see the blow coming a moment sooner.',
    price: 55,
    stats: { focus: 0.3 },
  },
  turquoise: {
    kind: 'charm',
    name: 'Turquoise amulet',
    desc: 'Sky-blue, against the evil eye, and against edges.',
    price: 65,
    stats: { guard: 0.04 },
  },
  iron: {
    kind: 'charm',
    name: 'Iron wristband',
    desc: "A smith's wristband. Your blows land like hammers on his guard.",
    price: 60,
    stats: { brk: 0.3 },
  },
  coral: {
    kind: 'charm',
    name: 'String of coral',
    desc: 'Red coral from the sea, for the blood. Each perfect parry heals you a little.',
    price: 80,
    stats: { mend: 3 },
  },
  crane: {
    kind: 'charm',
    name: "Crane's feather",
    desc: 'Light as the bird itself. Your rolls carry you clear of a blow for longer.',
    price: 70,
    stats: { dodge: 0.07 },
  },
  seal: {
    kind: 'charm',
    name: "Merchant's seal",
    desc: 'A carved carnelian seal. Gold seems to find its way to whoever wears it.',
    price: 90,
    stats: { plunder: 0.3 },
  },
};
// goods: carried, sold, and spent at the smith's
export const GOODS = {
  steel: {
    name: 'Steel',
    desc: 'Broken blades and old iron. A smith wants it for raising a sword.',
    sell: 3,
    buy: 9,
  },
  hide: {
    name: 'Hides',
    desc: 'Pelts and leather. An armourer wants them for raising a coat.',
    sell: 6,
    buy: 15,
  },
  silk: {
    name: 'Silk',
    desc: 'Bolts of silk, for the finest work. It sells well anywhere.',
    sell: 10,
    buy: 24,
  },
  pearls: { name: 'Pearls', desc: 'Worth their weight in gold to any merchant.', sell: 30 },
};
const GOOD_ORDER = ['steel', 'hide', 'silk', 'pearls'];
// a smith raises the sword or the coat you wear by two grades
export const UPGRADE = {
  sword: [
    { gold: 40, goods: { steel: 3 }, stats: { dmg: 0.05, brk: 0.05 } },
    { gold: 100, goods: { steel: 6, silk: 1 }, stats: { dmg: 0.05, brk: 0.05 } },
  ],
  armour: [
    { gold: 40, goods: { hide: 2 }, stats: { guard: 0.02, hp: 4 } },
    { gold: 100, goods: { hide: 4, silk: 2 }, stats: { guard: 0.02, hp: 4 } },
  ],
};
// each hero's purse and gear when his story begins
const START = { Avtandil: 20, Tariel: 150 };
export const SLOTS = ['sword', 'armour', 'helm', 'charm1', 'charm2', 'charm3'];
const SLOT_NAME = {
  sword: 'Sword',
  armour: 'Armour',
  helm: 'Helmet',
  charm1: 'Charm I',
  charm2: 'Charm II',
  charm3: 'Charm III',
};
const kindOf = slot => (slot.startsWith('charm') ? 'charm' : slot);
// scrolls of the poem's sayings open the second and third charm slots
export const CHARM_AT = [0, 8, 20];
// the hero's own looks, which gear may change; any other look is a costume the story chose, and is left alone
const OWN_LOOKS = ['avtandil', 'tariel', 'tarielYoung'];

/* ---------- merchants ----------
   By chapter and region. at: where he stands (moved to the nearest open ground). stock: gear he sells; goods: goods he
   sells; upgrade: what his smith will raise. Every merchant buys whatever you carry. */
export const SHOPS = {
  '1/oasis': [
    {
      kind: 'trader',
      who: 'A caravan trader',
      at: [1650, 860],
      stock: ['felt', 'quilted', 'broadSabre', 'agate', 'iron'],
      goods: ['steel', 'hide'],
    },
  ],
  '1/heights': [
    {
      kind: 'smith',
      who: 'The village smith',
      at: [1580, 800],
      stock: ['helm', 'broadSabre', 'iron'],
      goods: ['steel'],
      upgrade: ['sword', 'armour'],
    },
  ],
  '1/port': [
    {
      kind: 'armourer',
      who: 'An armourer',
      at: [1630, 850],
      stock: ['mail', 'helm', 'khorasan', 'turquoise', 'coral'],
      goods: ['silk'],
      upgrade: ['armour'],
    },
  ],
  '2/garden': [
    {
      kind: 'armourer',
      who: 'The royal armourer',
      at: [820, 690],
      stock: ['mail', 'helm', 'plumed', 'khorasan', 'indianSteel', 'agate', 'turquoise', 'coral'],
      goods: ['steel', 'hide', 'silk'],
      upgrade: ['sword', 'armour'],
    },
  ],
  // the army's sutler follows the camp at the border, and sells what soldiers need
  '3/border': [
    {
      kind: 'trader',
      who: "The army's sutler",
      at: [390, 690],
      stock: ['felt', 'quilted', 'helm', 'iron', 'agate'],
      goods: ['steel', 'hide'],
    },
  ],
  '3/city': [
    {
      kind: 'trader',
      who: 'A merchant of the bazaar',
      at: [1000, 900],
      stock: ['quilted', 'mail', 'felt', 'agate', 'turquoise', 'coral', 'crane'],
      goods: ['steel', 'hide', 'silk'],
    },
    {
      kind: 'smith',
      who: 'A swordsmith',
      at: [1720, 900],
      stock: ['broadSabre', 'khorasan', 'indianSteel', 'helm', 'plumed', 'iron'],
      goods: ['steel'],
      upgrade: ['sword', 'armour'],
    },
  ],
  '4/caravanShore': [
    {
      kind: 'trader',
      who: 'A caravan trader',
      at: [1900, 790],
      stock: ['mail', 'plumed', 'indianSteel', 'crane', 'coral', 'iron'],
      goods: ['steel', 'hide', 'silk'],
    },
  ],
  '5/gulansharo': [
    {
      kind: 'armourer',
      who: 'An armourer of Gulansharo',
      at: [920, 1140],
      stock: ['silkCoat', 'lamellar', 'mail', 'plumed'],
      goods: ['hide'],
      upgrade: ['armour'],
    },
    {
      kind: 'smith',
      who: 'A swordsmith of Gulansharo',
      at: [1500, 1110],
      stock: ['indianSteel', 'khorasan', 'broadSabre', 'helm'],
      goods: ['steel'],
      upgrade: ['sword'],
    },
    {
      kind: 'jeweller',
      who: 'A jeweller',
      at: [1200, 1260],
      stock: ['seal', 'coral', 'crane', 'agate', 'turquoise', 'iron'],
      goods: ['silk'],
    },
  ],
  '7/arabia': [
    {
      kind: 'trader',
      who: 'A merchant of the city',
      at: [1760, 850],
      stock: ['goldHilt', 'lamellar', 'silkCoat', 'plumed', 'seal', 'coral'],
      goods: ['steel', 'hide', 'silk'],
    },
  ],
  '7/india': [
    {
      kind: 'smith',
      who: 'A smith of India',
      at: [1000, 870],
      stock: ['goldHilt', 'indianSteel', 'lamellar', 'plumed'],
      goods: ['steel'],
      upgrade: ['sword', 'armour'],
    },
  ],
};
const GREET = {
  trader: [
    'Silk, steel, leather, charms against the eye! Look, my lord, looking costs nothing.',
    'Buying or selling, stranger? Either way, sit; the tea is free.',
  ],
  smith: [
    'Steel I sell, and steel I mend. Show me your blade.',
    'A good blade, that. I could make it better.',
  ],
  armourer: [
    'Mail, plate, padded coats. What a man wears decides whether he comes home.',
    'Let me see how you stand... Yes. I have something that will fit.',
  ],
  jeweller: [
    'Stones for every need, my lord: for the heart, for the eye, for luck.',
    'Every stone here has a story. Some of them are even true.',
  ],
};
// merchants' looks
Object.assign(LOOK, {
  trader: {
    cloth: '#7a3a5a',
    clothDark: '#542640',
    trim: '#e3b85a',
    leg: '#4a3a2a',
    legDark: '#33281c',
    skin: '#c99470',
    hair: '#2a1a12',
    sash: '#e3b85a',
    boots: '#6a3a22',
    coat: 0.85,
    hat: 'turban',
    turban: '#e8c060',
    beard: true,
    noSword: true,
  },
  smith: {
    cloth: '#5a4a3a',
    clothDark: '#3e3328',
    trim: '#2a2018',
    leg: '#3a3028',
    legDark: '#28211a',
    skin: '#b98560',
    hair: '#1d1510',
    sash: '#7a3a22',
    boots: '#3a2a1c',
    coat: 0.5,
    hat: 'cap',
    capCol: '#3a2a1c',
    beard: true,
    noSword: true,
  },
  armourer: {
    cloth: '#4a5a6a',
    clothDark: '#33404c',
    trim: '#b08a3a',
    leg: '#3a3a3a',
    legDark: '#2a2a2a',
    skin: '#c08a66',
    hair: '#2a1a12',
    sash: '#b08a3a',
    boots: '#4a3a2a',
    coat: 0.55,
    hat: 'cap',
    capCol: '#5a4a3a',
    mail: true,
    moustache: true,
    noSword: true,
  },
  jeweller: {
    cloth: '#2f5a66',
    clothDark: '#1f3e48',
    trim: '#f0c860',
    leg: '#4a3a5a',
    legDark: '#33283e',
    skin: '#d4a07a',
    hair: '#e8e4dc',
    sash: '#f0c860',
    boots: '#7a3a5a',
    coat: 0.9,
    hat: 'turban',
    turban: '#f2ead8',
    beard: true,
    noSword: true,
  },
});

/* ---------- the kit ---------- */
const copy = obj => JSON.parse(JSON.stringify(obj));
export const Kit = {
  heroName() {
    return CHAPTER.hero.name;
  },
  of(name = this.heroName()) {
    const kits = Story.state.kit || (Story.state.kit = {});
    if (!kits[name]) {
      kits[name] = {
        gold: START[name] != null ? START[name] : 40,
        gear: { sword: 'sabre', armour: 'coat', helm: 'headgear' },
        owned: ['sabre', 'coat', 'headgear'],
        up: {},
        goods: {},
      };
    }
    return kits[name];
  },
  // a snapshot of every hero's kit, for the start of a chapter (so it can be replayed from there)
  snapshot() {
    return copy(Story.state.kit || {});
  },
  charmSlots() {
    const n = (Story.state.sayings || []).length;
    return CHARM_AT.filter(k => n >= k).length;
  },
  owns(id, name) {
    return this.of(name).owned.includes(id);
  },
  level(id, name) {
    return this.of(name).up[id] || 0;
  },
  itemStats(id, level = 0, kind) {
    const item = ITEMS[id];
    const stats = { ...(item ? item.stats : {}) };
    const upgrade = UPGRADE[kind || (item && item.kind)];
    for (let i = 0; i < level && upgrade; i++) {
      for (const [k, v] of Object.entries(upgrade[i].stats)) stats[k] = (stats[k] || 0) + v;
    }
    return stats;
  },
  // what a hero's gear adds up to, with an item tried in a slot in place of what is there (for comparing)
  stats(name = this.heroName(), tryOn) {
    const heroKit = this.of(name);
    const stats = { ...BASE };
    const slots = this.charmSlots();
    const gear = { ...heroKit.gear, ...(tryOn || {}) };
    for (const slot of SLOTS) {
      const id = gear[slot];
      if (!id || !ITEMS[id]) continue;
      if (slot.startsWith('charm') && +slot.slice(5) > slots) continue;
      const st = this.itemStats(id, heroKit.up[id] || 0);
      for (const [k, v] of Object.entries(st)) stats[k] += v;
    }
    stats.guard = clamp(stats.guard, 0, 0.3);
    stats.speed = clamp(stats.speed, 0.8, 1.2);
    stats.dmg = clamp(stats.dmg, 0.5, 1.6);
    stats.focus = clamp(stats.focus, 0, 1.2);
    return stats;
  },
  // the hero's figure as his gear dresses him (or the story's costume, if he is in one)
  look(name, key, tryOn) {
    const base = typeof key === 'string' ? LOOK[key] : key;
    if (
      !base ||
      typeof key !== 'string' ||
      !OWN_LOOKS.includes(key) ||
      !Story.state.kit ||
      (!Story.state.kit[name] && !tryOn)
    ) {
      return base;
    }
    const heroKit = this.of(name);
    const gear = { ...heroKit.gear, ...(tryOn || {}) };
    const look = { ...base };
    for (const slot of ['armour', 'helm', 'sword']) {
      const item = ITEMS[gear[slot]];
      if (!item || !item.look) continue;
      if (slot === 'sword' && (base.wood || base.noSword || base.mace)) continue;
      Object.assign(look, item.look);
      if (slot === 'armour') look.bareArms = false; // all bought armour has sleeves
    }
    // a smith's second grade shows: gold on the hilt, gold on the coat's border
    if ((heroKit.up[gear.sword] || 0) >= 2) look.hilt = '#f0c860';
    if ((heroKit.up[gear.armour] || 0) >= 2) look.trim = '#e3b85a';
    return look;
  },
  // put the hero's map figure in step with his gear
  refreshLook() {
    if (!World.region || !World.player) return;
    const spec = World.region.spec;
    const key = spec.heroLook || CHAPTER.hero.look;
    World.player.look = this.look(this.heroName(), key) || LOOK.avtandil;
  },
  equip(slot, id, name = this.heroName()) {
    const heroKit = this.of(name);
    if (id && slot.startsWith('charm')) {
      for (const s of SLOTS) if (s !== slot && heroKit.gear[s] === id) heroKit.gear[s] = null;
    }
    heroKit.gear[slot] = id;
    this.refreshLook();
    Story.save();
  },
  give(id, opts = {}, name = this.heroName()) {
    const heroKit = this.of(name);
    const item = ITEMS[id];
    if (!item) return;
    if (!heroKit.owned.includes(id)) heroKit.owned.push(id);
    if (opts.equip) {
      if (item.kind === 'charm') {
        const free = SLOTS.slice(3, 3 + this.charmSlots()).find(s => !heroKit.gear[s]);
        if (free) heroKit.gear[free] = id;
      } else {
        heroKit.gear[item.kind] = id;
      }
    }
    this.refreshLook();
  },
  /* Take what was won: { gold, goods: { steel: 2 }, items: ['lionClaw'] }. loot: true lets the plunder charm add to
     the gold. Returns a line saying what was had, for a toast or the ledger. */
  gain(what, opts = {}, name = this.heroName()) {
    const heroKit = this.of(name);
    const parts = [];
    let gold = what.gold || 0;
    if (gold && opts.loot) gold = Math.round(gold * (1 + this.stats(name).plunder));
    if (gold) {
      heroKit.gold += gold;
      parts.push(`${gold} gold`);
    }
    for (const [g, n] of Object.entries(what.goods || {})) {
      if (n > 0) {
        heroKit.goods[g] = (heroKit.goods[g] || 0) + n;
        parts.push(
          n === 1
            ? `1 ${GOODS[g].name.toLowerCase().replace(/s$/, '')}`
            : `${n} ${GOODS[g].name.toLowerCase()}`,
        );
      }
    }
    for (const id of what.items || []) {
      if (!ITEMS[id] || heroKit.owned.includes(id)) continue;
      this.give(id, {}, name);
      parts.push(ITEMS[id].name.replace(/^The /, 'the '));
    }
    if (parts.length) sfx('coin');
    Story.save();
    return parts.join(', ');
  },
  sellPrice(id) {
    const item = ITEMS[id];
    return item && item.price ? Math.floor(item.price * 0.4) : 0;
  },
  canAfford(cost, name) {
    const heroKit = this.of(name);
    if ((cost.gold || 0) > heroKit.gold) return false;
    return Object.entries(cost.goods || {}).every(([g, n]) => (heroKit.goods[g] || 0) >= n);
  },
  pay(cost, name) {
    const heroKit = this.of(name);
    heroKit.gold -= cost.gold || 0;
    for (const [g, n] of Object.entries(cost.goods || {})) heroKit.goods[g] -= n;
  },
  nextUpgrade(slot, name) {
    const heroKit = this.of(name);
    const id = heroKit.gear[slot];
    const level = heroKit.up[id] || 0;
    const upgrade = UPGRADE[slot];
    return id && upgrade && level < upgrade.length
      ? { id, lvl: level, cost: upgrade[level] }
      : null;
  },
};

/* ---------- the merchants in the world ---------- */
function openGround(x, y, taken) {
  for (let r = 0; r < 400; r += 16) {
    const n = Math.max(1, Math.round(r / 12));
    for (let i = 0; i < n; i++) {
      const angle = (i / n) * TAU;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (World.blocked(px, py, 26)) continue;
      if (taken.some(t => Math.hypot(t.x - px, t.y - py) < 70)) continue;
      return [px, py];
    }
  }
  return [x, y];
}
export function shopsHere(key) {
  return SHOPS[key] || [];
}
export function populateShops(key, add) {
  shopsHere(key).forEach((shop, i) => {
    const [x, y] = openGround(
      shop.at[0],
      shop.at[1],
      World.npcs.filter(npc => npc.visible),
    );
    shop.npc = add({
      id: `shop-${i}`,
      name: shop.who,
      look: shop.kind,
      x,
      y,
      ang: Math.atan2(World.player.y - y, World.player.x - x),
      prompt: `Trade with ${shop.who.replace(/^(A|An|The) /, m => m.toLowerCase())}`,
      talk: () => shopScene(shop),
      shop: true,
    });
  });
}
function* shopScene(shop) {
  const lines = GREET[shop.kind] || GREET.trader;
  shop.visits = (shop.visits || 0) + 1;
  yield say(shop.who, lines[(shop.visits - 1) % lines.length]);
  yield {
    start() {
      KitUI.open('shop', shop);
    },
    update() {
      return !KitUI.mode;
    },
  };
}
// a coin over each merchant's head, and pointers to merchants near but out of sight
export function renderShopMarkers(key, cx, cy, t) {
  for (const shop of shopsHere(key)) {
    const n = shop.npc;
    if (!n || !n.visible) continue;
    const x = n.x - cx;
    const y = n.y - cy - 52 + Math.sin(t * 2.4) * 3;
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
    coinIcon(x, y, 1);
  }
}
export function shopPointers(key, p, cx, cy, edge) {
  for (const shop of shopsHere(key)) {
    const n = shop.npc;
    if (n && n.visible) edge(n.x, n.y, 'shop');
  }
}
export function coinIcon(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 22);
  gradient.addColorStop(0, 'rgba(255,215,110,0.45)');
  gradient.addColorStop(1, 'rgba(255,215,110,0)');
  ctx.fillStyle = gradient;
  ell(ctx, 0, 0, 22, 22);
  ctx.fillStyle = '#e3b85a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#a07a2a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ell(ctx, -3, -3.5, 2.5, 1.6);
  ctx.restore();
}

/* ---------- the gear screen (I) and the merchant's screen ----------
   Keys: W / S (or the arrows) choose, Enter or E acts, A / D change the merchant's page, Esc goes back. The mouse
   works too: click a row to choose it, click it again to act, turn the wheel to move along a list. Keys are ignored for a moment after a screen opens,
   and buying gear, selling gear or paying the smith asks for a second press, so that Enter pressed to get through
   a merchant's greeting never spends the purse. */
const C = {
  gold: '#d9a441',
  head: '#f6e2b0',
  body: '#f0e2c6',
  dim: '#a8987c',
  good: '#9ad07a',
  bad: '#ff8a6a',
  sel: 'rgba(217,164,65,0.22)',
};
/* A list of things to choose from: the merchant's stock, what can be sold, the charms. It shows as many rows as the
   fullest shop has things to sell; a longer list scrolls. `step` is from one row to the next, `rowHeight` the box. */
const LIST = { x: 430, width: 400, step: 39, rowHeight: 35, shown: 11 };
const GEAR_TOP = 150; // where the lists begin, on the gear screen and on the merchant's
const SHOP_TOP = 160;
export const KitUI = {
  mode: null,
  shop: null,
  page: 0,
  sel: 0,
  picking: null,
  pickSel: 0,
  scroll: 0, // the first row of a long list that shows
  msg: '',
  msgT: 0,
  fig: null,
  figKey: '',
  t: 0,
  lock: 0,
  armed: null,
  open(mode, shop) {
    this.mode = mode;
    this.shop = shop || null;
    this.page = 0;
    this.sel = 0;
    this.picking = null;
    this.pickSel = 0;
    this.scroll = 0;
    this.msg = '';
    this.msgT = 0;
    this.lock = 0.4;
    this.armed = null;
    sfx('page');
  },
  close() {
    this.mode = null;
    this.shop = null;
    Kit.refreshLook();
    Story.save();
  },
  say(m) {
    this.msg = m;
    this.msgT = 2.6;
  },
  update(dt) {
    this.t += dt;
    this.msgT = Math.max(0, this.msgT - dt);
    if (this.lock > 0) {
      this.lock -= dt;
      return;
    }
    if (this.mode === 'gear') this.updateGear();
    else if (this.mode === 'shop') this.updateShop();
  },
  render() {
    if (!this.mode) return;
    ctx.fillStyle = 'rgba(10,6,4,0.7)';
    ctx.fillRect(0, 0, W, H);
    panel(70, 40, 1140, 640, 0.9);
    if (this.mode === 'gear') this.renderGear();
    else this.renderShop();
    if (this.msgT > 0) {
      ctx.globalAlpha = Math.min(1, this.msgT * 2);
      text(this.msg, W / 2, 632, 20, C.head, 'center', true);
      ctx.globalAlpha = 1;
    }
  },
  // shared: move a selection, and which row the mouse clicked
  nav(n, sel) {
    if (pressed('w', 'arrowup', 'wheelup')) {
      sfx('select');
      return (sel + n - 1) % n;
    }
    if (pressed('s', 'arrowdown', 'wheeldown')) {
      sfx('select');
      return (sel + 1) % n;
    }
    return sel;
  },
  rowClick(x, y0, w, h, n) {
    if (!click) return -1;
    for (let i = 0; i < n; i++) if (inBox(click, x, y0 + i * h, w, h)) return i;
    return -1;
  },
  // scrolls a list no further than it must for the chosen row to show; returns the first row that shows
  scrollTo(selected, count) {
    const furthest = Math.max(0, count - LIST.shown);
    const first = clamp(this.scroll, selected - LIST.shown + 1, selected);
    this.scroll = clamp(first, 0, furthest);
    return this.scroll;
  },
  listClick(top, selected, count) {
    const first = this.scrollTo(selected, count);
    const shown = Math.min(count, LIST.shown);
    const clicked = this.rowClick(LIST.x, top, LIST.width, LIST.step, shown);
    return clicked < 0 ? -1 : first + clicked;
  },
  // draws the rows that show, with drawRow(row, the height of its middle) for what is in each
  renderList(rows, top, selected, drawRow) {
    const first = this.scrollTo(selected, rows.length);
    rows.slice(first, first + LIST.shown).forEach((row, i) => {
      const y = top + i * LIST.step;
      if (first + i === selected) {
        ctx.fillStyle = C.sel;
        ctx.beginPath();
        ctx.roundRect(LIST.x, y, LIST.width, LIST.rowHeight, 9);
        ctx.fill();
      }
      drawRow(row, y + LIST.rowHeight / 2);
    });
    if (rows.length > LIST.shown) this.renderScrollBar(top, first, rows.length);
  },
  renderScrollBar(top, first, count) {
    const x = LIST.x + LIST.width + 6;
    const height = LIST.shown * LIST.step - (LIST.step - LIST.rowHeight);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(x, top, 5, height, 2.5);
    ctx.fill();
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.roundRect(x, top + (height * first) / count, 5, (height * LIST.shown) / count, 2.5);
    ctx.fill();
  },

  /* ----- the gear screen ----- */
  gearRows() {
    const k = Kit.charmSlots();
    return SLOTS.map((s, i) => ({ slot: s, locked: i >= 3 && i - 3 >= k }));
  },
  choices(slot) {
    const heroKit = Kit.of();
    const kind = kindOf(slot);
    const list = heroKit.owned.filter(id => ITEMS[id] && ITEMS[id].kind === kind);
    return kind === 'charm' ? [null, ...list] : list;
  },
  updateGear() {
    const rows = this.gearRows();
    if (this.picking) {
      const list = this.choices(this.picking);
      this.pickSel = this.nav(list.length, this.pickSel);
      const clicked = this.listClick(GEAR_TOP, this.pickSel, list.length);
      if (clicked >= 0) {
        if (clicked === this.pickSel) {
          this.pick(list);
        } else {
          this.pickSel = clicked;
          sfx('select');
        }
        return;
      }
      if (pressed('enter', 'e', ' ')) {
        this.pick(list);
      } else if (pressed('escape', 'backspace', 'q')) {
        this.picking = null;
        sfx('select');
      } else if (pressed('i', 'tab')) {
        this.close();
      }
      return;
    }
    this.sel = this.nav(rows.length, this.sel);
    const clicked = this.rowClick(430, 150, 380, 70, rows.length);
    if (clicked >= 0) {
      if (clicked === this.sel) {
        this.startPick(rows[clicked]);
      } else {
        this.sel = clicked;
        sfx('select');
      }
      return;
    }
    if (pressed('enter', 'e', ' ')) this.startPick(rows[this.sel]);
    else if (pressed('escape', 'i', 'tab', 'q')) this.close();
  },
  startPick(row) {
    if (row.locked) {
      this.say(
        `Find ${CHARM_AT[+row.slot.slice(5) - 1] - (Story.state.sayings || []).length} more scrolls of verses to wear another charm.`,
      );
      sfx('ui');
      return;
    }
    const list = this.choices(row.slot);
    if (list.length <= 1 && kindOf(row.slot) !== 'charm') {
      this.say('You have nothing else to wear there yet. Merchants in the towns sell gear.');
      sfx('ui');
      return;
    }
    if (list.length <= 1) {
      this.say('You have no charms yet. Beasts, merchants and old friends may give you some.');
      sfx('ui');
      return;
    }
    this.picking = row.slot;
    const cur = Kit.of().gear[row.slot] || null;
    this.pickSel = Math.max(0, list.indexOf(cur));
    sfx('select');
  },
  pick(list) {
    const id = list[this.pickSel];
    Kit.equip(this.picking, id);
    sfx('select');
    this.say(
      id
        ? `You wear the ${ITEMS[id].name.replace(/^(The |Your own )/, '').toLowerCase()}.`
        : 'Charm put away.',
    );
    this.picking = null;
  },
  // one slot of the gear screen: its name, what is in it, and what that adds (or "Locked" until enough scrolls)
  renderGearSlot(row, i, heroKit) {
    const y = 150 + i * 70;
    const id = heroKit.gear[row.slot];
    const item = ITEMS[id];
    if (i === this.sel) {
      ctx.fillStyle = C.sel;
      ctx.beginPath();
      ctx.roundRect(430, y, 380, 64, 10);
      ctx.fill();
    }
    text(SLOT_NAME[row.slot], 448, y + 18, 15, C.gold, 'left', true);
    if (row.locked) {
      text('Locked', 448, y + 44, 21, C.dim, 'left', true);
      const scrollsNeeded = CHARM_AT[+row.slot.slice(5) - 1];
      text(`${scrollsNeeded} scrolls of verses`, 790, y + 44, 15, C.dim, 'right', true);
      return;
    }
    const label = item ? item.name + this.grade(id) : '(none)';
    text(label, 448, y + 44, 21, item ? C.body : C.dim, 'left', true);
    if (item) {
      const stats = statLine(Kit.itemStats(id, heroKit.up[id] || 0), 2);
      text(stats, 790, y + 18, 14, C.dim, 'right', true, '', false);
    }
  },
  // while one slot is being changed: the list of things that could go in it
  renderGearChoices(heroKit) {
    const list = this.choices(this.picking);
    text(`Choose: ${SLOT_NAME[this.picking]}`, 448, 132, 17, C.gold, 'left', true);
    this.renderList(list, GEAR_TOP, this.pickSel, (id, y) => {
      const item = ITEMS[id];
      const worn = (heroKit.gear[this.picking] || null) === id;
      text(item ? item.name + this.grade(id) : '(no charm)', 448, y, 19, C.body, 'left', true);
      if (worn) text('worn', 812, y, 15, C.gold, 'right', true);
    });
  },
  // the words about the chosen thing, under the stats
  renderGearDescription(heroKit, rows) {
    if (this.picking) {
      const id = this.choices(this.picking)[this.pickSel];
      if (id) this.describe(ITEMS[id].desc, 850, 470);
      return;
    }
    const item = ITEMS[heroKit.gear[rows[this.sel].slot]];
    if (item && !rows[this.sel].locked) this.describe(item.desc, 850, 470);
  },
  renderGear() {
    const name = Kit.heroName();
    const heroKit = Kit.of();
    const rows = this.gearRows();
    text('Gear', 110, 84, 36, C.head, 'left', true, '600');
    text(name, 112, 120, 20, '#cdbb9c', 'left', true);
    this.purse(heroKit);
    // the figure, dressed as he is (or as he would be, with the chosen thing on)
    let tryOn = null;
    if (this.picking) {
      const list = this.choices(this.picking);
      tryOn = { [this.picking]: list[this.pickSel] };
    }
    this.figure(name, tryOn, 110, 150, 290, 420);
    // the slots, or the things that could go in one
    if (this.picking) this.renderGearChoices(heroKit);
    else rows.forEach((row, i) => this.renderGearSlot(row, i, heroKit));
    // what it all adds up to, and what changes
    const now = Kit.stats(name);
    const then = tryOn ? Kit.stats(name, tryOn) : null;
    this.statsPanel(now, then, 850, 150);
    this.renderGearDescription(heroKit, rows);
    this.goodsLine(heroKit, 110, 606);
    text(
      hintLine(
        this.picking
          ? 'W / S  choose      Enter  wear it      Esc  back'
          : 'W / S  choose      Enter  change      I or Esc  close',
      ),
      W / 2,
      656,
      16,
      C.gold,
      'center',
      true,
    );
  },
  grade(id) {
    const level = Kit.level(id);
    return level ? ' ' + ['', 'I', 'II'][level].padStart(1) : '';
  },
  purse(heroKit) {
    coinIcon(1130, 82, 1.1);
    text(`${heroKit.gold}`, 1110, 84, 26, C.head, 'right', true, '600');
  },
  goodsLine(heroKit, x, y) {
    let cx = x;
    for (const good of GOOD_ORDER) {
      const label = `${GOODS[good].name}: ${heroKit.goods[good] || 0}`;
      text(label, cx, y, 17, heroKit.goods[good] || 0 ? C.body : C.dim, 'left', true);
      ctx.font = font(17, true);
      cx += ctx.measureText(tr(label)).width + 34;
    }
  },
  figure(name, tryOn, x, y, w, h) {
    const key = (World.region && World.region.spec.heroLook) || CHAPTER.hero.look;
    const look = Kit.look(name, key, tryOn) || LOOK.avtandil;
    if (!this.fig) {
      this.fig = makeFighter({ name, look, x: 0, facing: 1, pose: 'guardHigh', state: 'idle' });
    }
    this.fig.look = look;
    animate(this.fig, 1 / 60);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.clip();
    const gradient = ctx.createLinearGradient(0, y, 0, y + h);
    gradient.addColorStop(0, '#5a3a2a');
    gradient.addColorStop(1, '#2a1810');
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ell(ctx, x + w / 2, y + h - 34, 90, 14);
    if (canShow3D()) {
      drawFullLength(this.fig, x, y, w, h);
    } else {
      ctx.translate(x + w / 2 - 30, y + h - 34);
      ctx.scale(1.45, 1.45);
      ctx.translate(0, -GROUND);
      drawFighter(this.fig);
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(217,164,65,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.stroke();
  },
  statsPanel(now, then, x, y) {
    text('In a fight', x, y + 6, 17, C.gold, 'left', true);
    const rows = [
      ['Damage', stats => `${pct(stats.dmg)}%`, 'dmg'],
      ['Speed', stats => `${pct(stats.speed)}%`, 'speed'],
      ['Damage taken', stats => `${100 - pct(stats.guard)}%`, 'guard'],
      ['Parry window', stats => `${pct(1 + stats.focus)}%`, 'focus'],
      ['Guard break', stats => `${pct(stats.brk)}%`, 'brk'],
      ['Extra health', stats => `+${stats.hp}`, 'hp'],
    ];
    if (now.dodge || (then && then.dodge)) {
      rows.push(['Dodge', stats => `${pct(1 + stats.dodge / 0.24)}%`, 'dodge']);
    }
    if (now.mend || (then && then.mend)) {
      rows.push(['Heal on parry', stats => `+${stats.mend}`, 'mend']);
    }
    if (now.plunder || (then && then.plunder)) {
      rows.push(['Gold from loot', stats => `${pct(1 + stats.plunder)}%`, 'plunder']);
    }
    rows.forEach(([label, f, k], i) => {
      const yy = y + 40 + i * 30;
      text(label, x, yy, 18, C.body, 'left', true, '', false);
      text(f(now), x + 240, yy, 18, C.head, 'right', true, '', false);
      if (then && Math.abs(then[k] - now[k]) > 1e-6) {
        text(
          `→ ${f(then)}`,
          x + 252,
          yy,
          18,
          then[k] > now[k] ? C.good : C.bad,
          'left',
          true,
          '',
          false,
        );
      }
    });
  },
  describe(str, x, y) {
    wrap(str, 320, 17, true).forEach((l, i) =>
      text(l, x, y + i * 24, 17, '#e0d0b0', 'left', true, '', false),
    );
  },

  /* ----- the merchant's screen ----- */
  pages() {
    const p = ['Buy', 'Sell'];
    if (this.shop && this.shop.upgrade) p.push('Smith');
    return p;
  },
  rows() {
    const heroKit = Kit.of();
    const shop = this.shop;
    const page = this.pages()[this.page];
    if (page === 'Buy') {
      return [
        ...shop.stock.map(id => ({ id, price: ITEMS[id].price })),
        ...(shop.goods || [])
          .filter(good => GOODS[good].buy)
          .map(good => ({ good: good, price: GOODS[good].buy })),
      ];
    }
    if (page === 'Sell') {
      const worn = new Set(Object.values(heroKit.gear));
      return [
        ...GOOD_ORDER.filter(good => (heroKit.goods[good] || 0) > 0).map(good => ({
          good: good,
          price: GOODS[good].sell,
          n: heroKit.goods[good],
        })),
        ...heroKit.owned
          .filter(id => ITEMS[id] && !worn.has(id) && Kit.sellPrice(id) > 0)
          .map(id => ({ id, price: Kit.sellPrice(id) })),
      ];
    }
    return shop.upgrade.map(slot => ({ slot, up: Kit.nextUpgrade(slot) }));
  },
  updateShop() {
    const pages = this.pages();
    if (pressed('a', 'arrowleft')) {
      this.page = (this.page + pages.length - 1) % pages.length;
      this.sel = 0;
      this.armed = null;
      sfx('select');
      return;
    }
    if (pressed('d', 'arrowright')) {
      this.page = (this.page + 1) % pages.length;
      this.sel = 0;
      this.armed = null;
      sfx('select');
      return;
    }
    if (click) {
      const clickedTab = pages.findIndex((_, i) => inBox(click, 430 + i * 130, 108, 120, 36));
      if (clickedTab >= 0) {
        this.page = clickedTab;
        this.sel = 0;
        this.armed = null;
        sfx('select');
        return;
      }
    }
    const rows = this.rows();
    if (pressed('escape', 'q')) {
      this.close();
      return;
    }
    if (!rows.length) return;
    const was = this.sel;
    this.sel = Math.min(this.sel, rows.length - 1);
    this.sel = this.nav(rows.length, this.sel);
    if (this.sel !== was) this.armed = null;
    const clicked = this.listClick(SHOP_TOP, this.sel, rows.length);
    if (clicked >= 0) {
      if (clicked === this.sel) {
        this.act(rows[clicked], true);
      } else {
        this.sel = clicked;
        this.armed = null;
        sfx('select');
      }
      return;
    }
    if (pressed('enter', 'e', ' ')) this.act(rows[this.sel]);
  },
  // gear bought or sold, and the smith's work, wait for a second press (or a second click on the chosen row)
  confirm(row, page, what) {
    const key = `${this.page}:${row.id || row.good || row.slot}`;
    if (this.armed === key) {
      this.armed = null;
      return true;
    }
    this.armed = key;
    sfx('select');
    this.say(hintLine(`${what}? Press Enter again.`));
    return false;
  },
  // the empty charm slot a new charm would go into, or undefined when they are all full
  freeCharmSlot(heroKit) {
    return SLOTS.slice(3, 3 + Kit.charmSlots()).find(slot => !heroKit.gear[slot]);
  },
  // Buy page, on something already owned: put it on
  wearOwned(itemId, heroKit) {
    const item = ITEMS[itemId];
    const slot = item.kind === 'charm' ? null : item.kind;
    if (slot && heroKit.gear[slot] !== itemId) {
      Kit.equip(slot, itemId);
      sfx('select');
      this.say(`You put on the ${item.name.toLowerCase()}.`);
    } else {
      this.say(
        item.kind === 'charm'
          ? 'You have it already. Wear charms from the gear screen (I).'
          : 'You are wearing it.',
      );
    }
  },
  // the gold is already paid: take one of a good, or the gear, and put the gear on if there is room
  receivePurchase(row, heroKit) {
    if (row.good) {
      heroKit.goods[row.good] = (heroKit.goods[row.good] || 0) + 1;
      this.say(`Bought 1 ${GOODS[row.good].name.toLowerCase().replace(/s$/, '')}.`);
      return;
    }
    const item = ITEMS[row.id];
    Kit.give(row.id);
    if (item.kind !== 'charm') {
      Kit.equip(item.kind, row.id);
      this.say(`Bought the ${item.name.toLowerCase()}, and put it on.`);
      return;
    }
    const free = this.freeCharmSlot(heroKit);
    if (free) {
      Kit.equip(free, row.id);
      this.say(`Bought the ${item.name.toLowerCase()}, and put it on.`);
    } else {
      this.say(
        `Bought the ${item.name.toLowerCase()}. Your charm slots are full: change charms on the gear screen (I).`,
      );
    }
  },
  // the Buy page: wear what is owned, or pay (after a second press for gear)
  actBuy(row, sure) {
    const heroKit = Kit.of();
    if (row.id && Kit.owns(row.id)) {
      this.wearOwned(row.id, heroKit);
      return;
    }
    if (heroKit.gold < row.price) {
      sfx('ui');
      this.say('You cannot afford it.');
      return;
    }
    if (row.id && !sure(`Buy the ${ITEMS[row.id].name.toLowerCase()} for ${row.price} gold`)) {
      return;
    }
    heroKit.gold -= row.price;
    sfx('coin');
    this.receivePurchase(row, heroKit);
    Story.save();
  },
  // the Sell page: one good, or a piece of gear, for its price
  actSell(row, sure) {
    const heroKit = Kit.of();
    if (row.id && !sure(`Sell the ${ITEMS[row.id].name.toLowerCase()} for ${row.price} gold`)) {
      return;
    }
    sfx('coin');
    heroKit.gold += row.price;
    if (row.good) {
      heroKit.goods[row.good]--;
      this.say(
        `Sold 1 ${GOODS[row.good].name.toLowerCase().replace(/s$/, '')} for ${row.price} gold.`,
      );
    } else {
      heroKit.owned = heroKit.owned.filter(owned => owned !== row.id);
      delete heroKit.up[row.id];
      this.say(`Sold the ${ITEMS[row.id].name.toLowerCase()} for ${row.price} gold.`);
    }
    Story.save();
  },
  // the Smith page: pay the cost and raise the gear one grade
  actSmith(row, sure) {
    const heroKit = Kit.of();
    const upgrade = row.up;
    if (!upgrade) {
      this.say('It cannot be made any better.');
      sfx('ui');
      return;
    }
    if (!Kit.canAfford(upgrade.cost)) {
      this.say('You do not have what the work needs.');
      sfx('ui');
      return;
    }
    const gearName = ITEMS[upgrade.id].name.replace(/^(Your own |The )/, '').toLowerCase();
    if (!sure(`Have the ${gearName} made better`)) return;
    Kit.pay(upgrade.cost);
    heroKit.up[upgrade.id] = upgrade.lvl + 1;
    sfx('hit');
    sfx('win');
    Kit.refreshLook();
    Story.save();
    this.say(`The ${gearName} is better for it: grade ${['', 'I', 'II'][upgrade.lvl + 1]}.`);
  },
  act(row, clicked) {
    const page = this.pages()[this.page];
    const sure = what => clicked || this.confirm(row, page, what);
    if (page === 'Buy') this.actBuy(row, sure);
    else if (page === 'Sell') this.actSell(row, sure);
    else this.actSmith(row, sure);
  },
  // the page tabs along the top of the shop (Buy, Sell, Smith)
  renderShopTabs(pages) {
    pages.forEach((pageName, i) => {
      const x = 430 + i * 130;
      const on = i === this.page;
      ctx.fillStyle = on ? 'rgba(217,164,65,0.3)' : 'rgba(255,255,255,0.05)';
      ctx.beginPath();
      ctx.roundRect(x, 108, 120, 36, 10);
      ctx.fill();
      text(pageName, x + 60, 126, 19, on ? C.head : C.dim, 'center', true, on ? '600' : '');
    });
  },
  // one line of the smith's list: the gear worn in a slot, and what the next grade costs
  renderSmithRow(row, y, heroKit) {
    const id = heroKit.gear[row.slot];
    const item = ITEMS[id];
    text(
      `${SLOT_NAME[row.slot]}: ${item ? item.name : '(none)'}${this.grade(id)}`,
      448,
      y,
      18,
      C.body,
      'left',
      true,
    );
    text(
      row.up ? `→ grade ${['', 'I', 'II'][row.up.lvl + 1]}` : 'finest',
      812,
      y,
      16,
      row.up ? (Kit.canAfford(row.up.cost) ? C.gold : C.bad) : C.dim,
      'right',
      true,
    );
  },
  // one line of the Buy or Sell list: the name on the left, the price (or worn / owned) on the right
  renderTradeRow(row, y, page, heroKit) {
    const label = row.good
      ? `${GOODS[row.good].name}${row.n ? `  ×${row.n}` : ''}`
      : ITEMS[row.id].name;
    text(label, 448, y, 19, C.body, 'left', true);
    const owned = page === 'Buy' && row.id && Kit.owns(row.id);
    if (owned) {
      const worn =
        heroKit.gear[ITEMS[row.id].kind] === row.id || Object.values(heroKit.gear).includes(row.id);
      text(worn ? 'worn' : 'owned', 812, y, 16, C.gold, 'right', true);
    } else {
      const color = page === 'Buy' && heroKit.gold < row.price ? C.bad : C.head;
      text(`${row.price} gold`, 812, y, 17, color, 'right', true);
    }
  },
  // the stats the hero would have if the smith raised this gear one grade (put back as it was afterwards)
  statsAfterUpgrade(name, heroKit, upgrade) {
    const was = heroKit.up[upgrade.id];
    heroKit.up[upgrade.id] = upgrade.lvl + 1;
    const after = Kit.stats(name);
    if (was) heroKit.up[upgrade.id] = was;
    else delete heroKit.up[upgrade.id];
    return after;
  },
  // right-hand side on the Smith page: what the next grade costs and what it would change
  renderSmithDetail(row, name, heroKit, x) {
    const upgrade = row.up;
    if (!upgrade) {
      this.describe('It is as good as any smith can make it.', x, 170);
      return;
    }
    text(`To grade ${['', 'I', 'II'][upgrade.lvl + 1]}:`, x, 170, 18, C.gold, 'left', true);
    const need = [
      `${upgrade.cost.gold} gold`,
      ...Object.entries(upgrade.cost.goods).map(
        ([good, count]) =>
          `${count} ${GOODS[good].name.toLowerCase()} (you have ${heroKit.goods[good] || 0})`,
      ),
    ];
    need.forEach((line, i) => text(line, x, 200 + i * 26, 17, C.body, 'left', true, '', false));
    text(
      statLine(upgrade.cost.stats, 3),
      x,
      210 + need.length * 26,
      17,
      C.good,
      'left',
      true,
      '',
      false,
    );
    this.statsPanel(Kit.stats(name), this.statsAfterUpgrade(name, heroKit, upgrade), x, 300);
  },
  // right-hand side on the Buy and Sell pages: what the good or the gear is, and what buying it would change
  renderTradeDetail(row, page, name, heroKit, x) {
    if (row.good) {
      this.describe(GOODS[row.good].desc, x, 170);
      return;
    }
    const item = ITEMS[row.id];
    text(
      statLine(Kit.itemStats(row.id, Kit.level(row.id)), 3),
      x,
      166,
      17,
      C.good,
      'left',
      true,
      '',
      false,
    );
    this.describe(item.desc, x, 196);
    if (page !== 'Buy') return;
    const slot = item.kind === 'charm' ? this.freeCharmSlot(heroKit) || null : item.kind;
    if (slot) this.statsPanel(Kit.stats(name), Kit.stats(name, { [slot]: row.id }), x, 300);
    else text('Your charm slots are full.', x, 320, 17, C.dim, 'left', true);
  },
  renderShop() {
    const shop = this.shop;
    const heroKit = Kit.of();
    const name = Kit.heroName();
    const pages = this.pages();
    const page = pages[this.page];
    const rows = this.rows();
    text(shop.who, 110, 84, 32, C.head, 'left', true, '600');
    text(`${name} trades`, 112, 118, 18, '#cdbb9c', 'left', true);
    this.purse(heroKit);
    this.renderShopTabs(pages);
    // what is chosen, worn by the figure if it is gear for the body
    const chosen = rows[Math.min(this.sel, rows.length - 1)];
    let tryOn = null;
    if (chosen && chosen.id && page === 'Buy' && ITEMS[chosen.id].kind !== 'charm') {
      tryOn = { [ITEMS[chosen.id].kind]: chosen.id };
    }
    this.figure(name, tryOn, 110, 160, 290, 400);
    if (!rows.length) {
      const empty =
        page === 'Sell' ? 'You have nothing he wants: what you wear stays on you.' : 'Nothing.';
      text(empty, 448, 200, 19, C.dim, 'left', true);
    }
    const selected = Math.min(this.sel, Math.max(0, rows.length - 1));
    this.renderList(rows, SHOP_TOP, selected, (row, y) => {
      if (page === 'Smith') this.renderSmithRow(row, y, heroKit);
      else this.renderTradeRow(row, y, page, heroKit);
    });
    if (chosen && page === 'Smith') this.renderSmithDetail(chosen, name, heroKit, 860);
    else if (chosen) this.renderTradeDetail(chosen, page, name, heroKit, 860);
    this.goodsLine(heroKit, 110, 606);
    const enterAction =
      page === 'Buy' ? 'buy (or wear)' : page === 'Sell' ? 'sell one' : 'pay the smith';
    text(
      // three pieces joined, not one template string: the Georgian tables translate each piece by its own text
      hintLine('A / D  page      W / S  choose      Enter  ' + enterAction + '      Esc  leave'),
      W / 2,
      656,
      16,
      C.gold,
      'center',
      true,
    );
  },
};
