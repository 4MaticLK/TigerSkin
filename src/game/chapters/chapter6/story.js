import { drawFrontReeds } from '../chapter4/art.js';
import { Music, TAU, clamp, sfx } from '../../engine/core.js';
import { LOOK } from '../../engine/fighter.js';
import {
  Chapters,
  Story,
  act,
  card,
  choose,
  duel,
  fade,
  ledger,
  narrate,
  prepareRegion,
  say,
  shairi,
  stageWalk,
  wait,
  walk,
} from '../../engine/script.js';
import { Fade, PORTRAIT, Stage, Toast } from '../../engine/ui.js';
import { Kit } from '../../engine/kit.js';
import { World } from '../../engine/world.js';
/* Chapter 6: Kajeti. Avtandil comes back across the sea, killing beasts in the reeds; finds Tariel at the edge of the
   rushes and gives him Nestan's letter; revives him with the blood of the lion he had killed; brings him home to Asmat;
   they open the devis' treasury and find three suits of armour; they play a joke on Pridon by driving off his herd;
   with Pridon and three hundred men they sail to Kajeti, scout it by night, and at dawn storm its three gates, while
   Tariel breaks through the passage to the castle and finds Nestan. Follows Rustaveli's stanzas 1303-1403 (Wardrop's
   numbering). The beasts, the herd, the three gates and the passage are all the poem's; how they are played is
   invented, as are the named Kaji captains, the verse and the night scouting's details (the poem says only that they
   scouted, 1388). All dialogue is original English that paraphrases Rustaveli; it does not quote any translation. */

Chapters.define(6, () => {
  /* ---------- regions ---------- */
  const SUMMER_PAL = {
    grass: ['#7a9a48', '#8aaa52', '#6a8a3e'],
    light: '#b8cc7a',
    dark: '#4a6228',
    path: '#c9b488',
    pathDark: '#8a7450',
    water: '#4a6a80',
    waterLight: '#9ac0c8',
    bank: '#6a5a3a',
    shallow: '#7aa0a8',
    tree: ['#2e4a1e', '#46682a', '#7a9a44'],
    trunk: '#2a1c12',
    rock: '#9a8a74',
    rockDark: '#5a4e40',
    flowers: ['#e86a7a', '#f2c6c9', '#ffffff', '#f4e3a0'],
    tint: 'rgba(255,230,160,0.05)',
    leaf: '#f2c6c9',
    leafN: 14,
    wind: 0.6,
    mood: 'wild',
  };
  const KAJ_PAL = {
    grass: ['#8a8058', '#9a9062', '#7a704c'],
    light: '#b8ae80',
    dark: '#5a5034',
    path: '#b8a07a',
    pathDark: '#7a6448',
    water: '#3a5a6a',
    waterLight: '#8aa8b8',
    bank: '#6a5a3a',
    shallow: '#6a8a98',
    tree: ['#2e3a22', '#44502c', '#6a7444'],
    trunk: '#2a1c12',
    rock: '#7a6e6a',
    rockDark: '#4a403e',
    wall: '#6a5e60',
    wallDark: '#4a4044',
    trimCol: '#7a2a22',
    dome: '#5a4e52',
    tint: 'rgba(255,200,160,0.06)',
    leaf: '#c8b08a',
    leafN: 10,
    wind: 0.9,
    mood: 'battle',
  };
  const KAJ_NIGHT = {
    ...KAJ_PAL,
    tint: 'rgba(30,50,120,0.12)',
    night: 'rgba(6,10,30,0.8)',
    leaf: 'rgba(0,0,0,0)',
    leafN: 1,
    mood: 'night',
  };
  const KAJ_DAWN = { ...KAJ_PAL, tint: 'rgba(255,170,120,0.12)', mood: 'battle' };

  // the reed country below the caves: Chapter 4's, in summer now, entered from the west
  const R4 = Chapters.list[4].REGIONS.reeds;
  const CAVE = [2460, 420];
  const FORD = [1700, 760];
  const PANTHER = [900, 640];
  const LION = [560, 1200];
  const TAR = [1960, 1110];
  const BLOOD = [2150, 960];
  const ROSE = [1380, 560];
  const REEDS = {
    ...R4,
    seed: 241,
    spawn: [140, 800, 0],
    pal: SUMMER_PAL,
    paths: [
      ...R4.paths,
      [
        [0, 800],
        [300, 780],
        [600, 700],
        [900, 720],
        [1300, 760],
      ],
    ],
    clear: [
      ...R4.clear,
      [140, 800, 160],
      [TAR[0], TAR[1], 120],
      [PANTHER[0], PANTHER[1] + 60, 90],
      [ROSE[0], ROSE[1], 80],
    ],
    props: [
      ...R4.props.filter(prop => prop.type !== 'fire'),
      { type: 'flowers', x: ROSE[0], y: ROSE[1], r: 50 },
      { type: 'flowers', x: 300, y: 600, r: 70 },
      { type: 'flowers', x: 1500, y: 1150, r: 70 },
      { type: 'flowers', x: 2200, y: 600, r: 60 },
    ],
  };
  // Nuradin's land, Pridon's pastures, with his city to the east and a glen in the hills to the north
  const GLEN = [1250, 210];
  const PRIDON_GATE = [2440, 760];
  const PASTURES = {
    w: 2600,
    h: 1500,
    seed: 251,
    spawn: [140, 760, 0],
    trees: 26,
    heroLook: 'avtandilDevi',
    pal: {
      ...SUMMER_PAL,
      grass: ['#8aa04e', '#9ab05a', '#7a9046'],
      flowers: ['#f4e3a0', '#ffffff', '#c8a0d8'],
      mood: 'court',
    },
    paths: [
      [
        [0, 760],
        [800, 780],
        [1600, 760],
        [2440, 760],
      ],
      [
        [1250, 760],
        [1250, 200],
      ],
    ],
    water: [
      {
        pts: [
          [600, 1540],
          [800, 1200],
          [700, 900],
          [760, 620],
        ],
        w: 40,
        fords: [[740, 780, 60]],
      },
    ],
    cliffs: [
      {
        pts: [
          [700, 60],
          [1000, 120],
          [1080, 220],
        ],
        w: 90,
      },
      {
        pts: [
          [1420, 220],
          [1520, 110],
          [1900, 60],
        ],
        w: 90,
      },
    ],
    clear: [
      [1300, 820, 520],
      [GLEN[0], GLEN[1], 200],
      [140, 760, 150],
      [PRIDON_GATE[0] - 100, PRIDON_GATE[1], 160],
    ],
    groves: [
      [300, 300, 200, 10],
      [400, 1250, 220, 10],
      [2000, 1250, 220, 10],
    ],
    props: [
      { type: 'building', x: 2460, y: 560, w: 140, h: 160, domes: [[2530, 640, 40]] },
      { type: 'building', x: 2460, y: 860, w: 140, h: 170 },
      { type: 'banner', x: 2440, y: 700, col: '#3a5a8a' },
      { type: 'banner', x: 2440, y: 830, col: '#3a5a8a' },
      { type: 'rocks', x: 1250, y: 140, r: 90, n: 6 },
      { type: 'fire', x: 1500, y: 1000 },
    ],
  };
  /* At night the camp and the start lie 480 px closer to the walls than at dawn: the walk there and back was most of the
     scouting, and a sneak is only fun while guards are near. */
  const NIGHT_CAMP_SHIFT = 480; // map pixels
  const NIGHT_START_X = 330 + NIGHT_CAMP_SHIFT;
  function kajetiSpec(mode) {
    const night = mode === 'night';
    const camp = night ? NIGHT_CAMP_SHIFT : 0; // map pixels the camp lies east of its place at dawn
    const props = [
      // inside the walls: the city, and the high rock with the castle on it (seen over the wall)
      { type: 'building', x: 1600, y: 320, w: 200, h: 160 },
      { type: 'building', x: 1600, y: 1100, w: 200, h: 170 },
      { type: 'building', x: 2250, y: 340, w: 180, h: 170 },
      { type: 'building', x: 2250, y: 1080, w: 190, h: 180 },
      { type: 'rocks', x: 2000, y: 800, r: 230, n: 16 },
      {
        type: 'building',
        x: 1930,
        y: 700,
        w: 140,
        h: 120,
        wall: '#3a3238',
        wallDark: '#2a2226',
        trim: '#7a2a22',
        domes: [[2000, 760, 30]],
      },
      { type: 'banner', x: 1960, y: 690, col: '#7a2a22' },
      { type: 'banner', x: 2040, y: 690, col: '#7a2a22' },
      // where Pridon's three hundred lie hidden, west, among trees (at night nearer the walls, to shorten the sneak)
      { type: 'bedroll', x: 260 + camp, y: 760, a: 0.2, col: '#3a5a8a' },
      { type: 'bedroll', x: 320 + camp, y: 840, a: -0.3, col: '#3a5a8a' },
    ];
    if (night) {
      props.push(
        { type: 'fire', x: 1440, y: 720 },
        { type: 'fire', x: 1440, y: 880 },
        { type: 'lantern', x: 1430, y: 300, r: 120 },
        { type: 'lantern', x: 1430, y: 1300, r: 120 },
        { type: 'lantern', x: 2000, y: 200, r: 140 },
        { type: 'lantern', x: 2000, y: 1400, r: 140 },
      );
    }
    return {
      w: 2600,
      h: 1600,
      seed: 261,
      spawn: night ? [NIGHT_START_X, 800, 0] : [330, 800, 0],
      trees: 34,
      onFoot: night,
      watched: night, // guards on their rounds (see WATCHED_FOOT_SCALE in view3d/walking.js)
      heroLook: 'avtandilDevi',
      pal: night ? KAJ_NIGHT : KAJ_DAWN,
      paths: [
        [
          [0, 800],
          [700, 800],
          [1400, 800],
        ],
        [
          [2000, 0],
          [2000, 230],
        ],
        [
          [2000, 1370],
          [2000, 1600],
        ],
      ],
      cliffs: [
        // the city wall, with its three gates: west (Avtandil's), north (Tariel's), south (Pridon's)
        {
          pts: [
            [1500, 250],
            [1500, 740],
          ],
          w: 30,
          wall: true,
        },
        {
          pts: [
            [1500, 860],
            [1500, 1350],
          ],
          w: 30,
          wall: true,
        },
        {
          pts: [
            [1500, 250],
            [1940, 250],
          ],
          w: 30,
          wall: true,
        },
        {
          pts: [
            [2060, 250],
            [2500, 250],
          ],
          w: 30,
          wall: true,
        },
        {
          pts: [
            [1500, 1350],
            [1940, 1350],
          ],
          w: 30,
          wall: true,
        },
        {
          pts: [
            [2060, 1350],
            [2500, 1350],
          ],
          w: 30,
          wall: true,
        },
        {
          pts: [
            [2500, 250],
            [2500, 1350],
          ],
          w: 30,
          wall: true,
        },
        // the gates themselves, shut
        {
          pts: [
            [1500, 740],
            [1500, 860],
          ],
          w: 18,
          wall: true,
        },
        {
          pts: [
            [1940, 250],
            [2060, 250],
          ],
          w: 18,
          wall: true,
        },
        {
          pts: [
            [1940, 1350],
            [2060, 1350],
          ],
          w: 18,
          wall: true,
        },
      ],
      clear: [
        [330, 800, 200],
        [NIGHT_START_X, 800, 160],
        [1250, 800, 260],
        [1430, 800, 120],
        [1430, 420, 100],
        [1430, 1180, 100],
        [1100, 800, 200],
        [700, 800, 160],
      ],
      groves: [
        [250, 600, 160, 12],
        [250, 1050, 160, 12],
        [900, 300, 200, 10],
        [900, 1300, 200, 10],
      ],
      props,
    };
  }
  const REGIONS = {
    reedsSummer: REEDS,
    pastures: PASTURES,
    kajetiNight: kajetiSpec('night'),
    kajetiDawn: kajetiSpec('dawn'),
  };

  /* ---------- duels ---------- */
  /* I is the panther that springs from the reeds on the road back (1306); II is a lion, optional. III-V are Avtandil's
   gate, fought one after another with the health you have left; VI-VII are Tariel's way up the passage to the castle,
   played as Tariel. In a storm there is no sparing: the poem says they left none alive (1401). */
  const BASE_AI = {
    trade: true,
    parriedT: 0.85,
    brokenT: 1.25,
    read: 0.35,
    wind: [0.45, 0.62],
    heavyWind: [0.62, 0.85],
    heavyChance: 0.18,
    combo: 1,
    comboChance: 0.45,
    think: [0.6, 0.95],
    aggro: 0.66,
    switch: 0.36,
    dmg: 11,
    heavyDmg: 22,
    reach: 132,
    speed: 160,
    compRegen: 5,
  };
  const AVT = { name: 'Avtandil', look: 'avtandil' };
  const AVT_ARMED = { name: 'Avtandil', look: 'avtandilDevi' };
  const TAR_ARMED = { name: 'Tariel', look: 'tarielDevi' };
  const DUELS = [
    {
      num: 'I',
      title: 'The Panther',
      where: 'The reeds below the caves',
      theme: 'steppe',
      bg: 'reeds',
      noMercy: true,
      hero: AVT,
      lesson:
        'The panther is quick and low. Parry the gold glint with {L}; the red spring cannot be parried: dodge it with {Space}.',
      endLine: 'The panther lies still in the reeds.',
      foe: {
        name: 'The panther',
        look: 'panther',
        hp: 130,
        comp: 85,
        scale: 0.92,
        ai: {
          ...BASE_AI,
          parriedT: 0.8,
          brokenT: 1.2,
          read: 0.25,
          wind: [0.38, 0.55],
          heavyChance: 0.28,
          combo: 2,
          comboChance: 0.6,
          think: [0.4, 0.75],
          aggro: 0.8,
          switch: 0.3,
          dmg: 11,
          heavyDmg: 22,
          reach: 140,
          speed: 205,
          compRegen: 6,
        },
      },
    },
    {
      num: 'II',
      title: 'The Lion of the Thickets',
      where: 'The reeds below the caves',
      theme: 'steppe',
      bg: 'reeds',
      noMercy: true,
      hero: AVT,
      lesson:
        'A grown lion: heavier than the panther, slower to turn. It rears before it strikes. Parry the gold; dodge the red.',
      endLine: 'The lion falls. The reeds are quiet.',
      foe: {
        name: 'The lion',
        look: 'lion',
        hp: 165,
        comp: 100,
        scale: 1.0,
        ai: {
          ...BASE_AI,
          parriedT: 0.85,
          brokenT: 1.3,
          read: 0.25,
          wind: [0.42, 0.6],
          heavyChance: 0.3,
          combo: 2,
          comboChance: 0.55,
          think: [0.45, 0.8],
          aggro: 0.78,
          switch: 0.3,
          dmg: 13,
          heavyDmg: 26,
          reach: 150,
          speed: 190,
          compRegen: 6,
        },
      },
    },
    {
      num: 'III',
      title: 'The West Gate',
      where: 'The west gate of Kajeti, at dawn',
      theme: 'steppe',
      bg: 'kajetiGate',
      deck: true,
      noMercy: true,
      hero: AVT_ARMED,
      lesson:
        "The devis' sword cuts iron like thread. The gate is open: hold it. Parry with {L}, then strike: J high, K low.",
      endLine: 'He falls in the gateway. Another comes on over him.',
      foe: {
        name: 'A Kaji guard',
        look: 'kajiGuard',
        hp: 105,
        comp: 80,
        scale: 1.0,
        ai: { ...BASE_AI },
      },
    },
    {
      num: 'IV',
      title: 'A Kaji Knight',
      where: 'The west gate of Kajeti',
      theme: 'steppe',
      bg: 'kajetiGate',
      deck: true,
      noMercy: true,
      hero: AVT_ARMED,
      lesson:
        'No rest between fights: the health you have left carries on. Read his guard, and punish.',
      endLine: 'The knight goes down, and his men give back.',
      foe: {
        name: 'A Kaji knight',
        look: 'kajiKnight',
        hp: 120,
        comp: 90,
        scale: 1.04,
        ai: { ...BASE_AI, read: 0.4, heavyChance: 0.24, combo: 2, aggro: 0.7, dmg: 12 },
      },
    },
    {
      num: 'V',
      title: 'The Captain of the Gate',
      where: 'The west gate of Kajeti',
      theme: 'steppe',
      bg: 'kajetiGate',
      deck: true,
      noMercy: true,
      hero: AVT_ARMED,
      lesson: 'Their captain. Kill him and the gate is yours. Parry the gold, dodge the red.',
      endLine: 'The captain of the gate falls, and the Kajis break and run.',
      foe: {
        name: 'The captain of the gate',
        look: 'kajiGateCaptain',
        hp: 150,
        comp: 105,
        scale: 1.08,
        ai: {
          ...BASE_AI,
          read: 0.45,
          wind: [0.42, 0.6],
          heavyChance: 0.28,
          combo: 2,
          comboChance: 0.5,
          think: [0.55, 0.9],
          aggro: 0.72,
          switch: 0.4,
          dmg: 12,
          heavyDmg: 24,
          reach: 136,
          speed: 165,
          compRegen: 6,
        },
      },
    },
    {
      num: 'VI',
      title: 'Ten Thousand at the Passage',
      where: 'The foot of the passage to the castle',
      theme: 'steppe',
      bg: 'kajetiPassage',
      deck: true,
      noMercy: true,
      hero: TAR_ARMED,
      lesson:
        'Tariel, alone at the passage. His voice alone makes men faint. Parry with {L}; strike through.',
      endLine: 'The guard falls, and the press behind him shrinks back from Tariel.',
      foe: {
        name: 'A Kaji',
        look: 'kajiGuard2',
        hp: 115,
        comp: 85,
        scale: 1.02,
        ai: {
          ...BASE_AI,
          read: 0.4,
          heavyChance: 0.22,
          combo: 2,
          aggro: 0.72,
          dmg: 12,
          speed: 170,
        },
      },
    },
    {
      num: 'VII',
      title: 'The Captain of the Passage',
      where: 'The castle gate, at the head of the passage',
      theme: 'steppe',
      bg: 'kajetiPassage',
      deck: true,
      noMercy: true,
      hero: TAR_ARMED,
      lesson:
        'The last man between Tariel and the castle gate. He is the best of them. Read him; parry the gold, dodge the red.',
      endLine: 'The captain falls. Tariel tears the castle gates from their hinges.',
      foe: {
        name: 'The captain of the passage',
        look: 'kajiPassageCaptain',
        hp: 150,
        comp: 105,
        scale: 1.1,
        ai: {
          ...BASE_AI,
          read: 0.45,
          wind: [0.42, 0.6],
          heavyChance: 0.27,
          combo: 2,
          comboChance: 0.55,
          think: [0.5, 0.85],
          aggro: 0.72,
          switch: 0.42,
          dmg: 12,
          heavyDmg: 25,
          reach: 140,
          speed: 168,
          compRegen: 6,
        },
      },
    },
  ];

  /* ---------- the verse: the first rose of summer (1304-1305) ---------- */
  const VERSE = {
    title: 'The first rose',
    sub: 'Summer has come back. Avtandil finds a rose in bloom, and speaks to it in her stead. Four long lines, one rhyme.',
    lines: [
      'Summer is come; the earth puts on her green, the rose her light;',
      'the sky has thundered, and the cloud rains crystal dew tonight;',
    ],
    slots: [
      {
        options: [
          'my horse is tired, my boots are wet, I think I will stop and eat;',
          'I kiss the rose with lips of rose, and tremble at the sight:',
          'the caves are near, I know the way, it is not very far;',
        ],
        correct: 1,
      },
      {
        options: [
          'the reeds are tall, the stream is cold, the panther ran away.',
          'and then I will go and find my friend, and tell him all the news.',
          '"I gaze on you instead of her, till I come to my delight."',
        ],
        correct: 2,
      },
    ],
    reward: 'The rain stopped to listen. (+15 max health)',
  };

  /* small helpers */
  const avtHp = () => Story.state.maxHp;
  const tarielHp = () => 125 + ((Story.state.bonus || {}).Tariel || 0);
  // show a speaker with another face for the rest of this chapter (put back when the next chapter loads)
  function face(k, v) {
    if (!(k in Chapters.faces)) Chapters.faces[k] = PORTRAIT[k];
    PORTRAIT[k] = v;
  }
  function applyFaces(f) {
    if (f.armed) {
      face('Avtandil', 'avtandilDevi');
      face('Tariel', 'tarielDevi');
    }
    if (f.pridonArmed) {
      face('Pridon', 'pridonDevi');
      face('Nuradin-Pridon', 'pridonDevi');
    }
  }
  // the lion walks its round of the thicket, stopping now and then (a guard's patrol would give it a sight cone)
  function prowl(n) {
    const dt = Math.min(0.05, World.t - (n.lastT || World.t));
    n.lastT = World.t;
    if ((n.waitT = (n.waitT || 0) - dt) > 0) {
      n.moving = false;
      return;
    }
    const t = n.prowl[n.pi || 0];
    if (World.moveToward(n, t[0], t[1], 45, dt)) {
      n.pi = ((n.pi || 0) + 1) % n.prowl.length;
      n.waitT = 2;
    }
  }
  let followT = 0;
  function followers(ids, gap0 = 70) {
    const player = World.player;
    const dt = Math.min(0.05, World.t - followT);
    followT = World.t;
    ids.forEach((id, i) => {
      const n = World.npc(id);
      if (!n || !n.visible) return;
      const lead = i === 0 ? player : World.npc(ids[i - 1]) || player;
      const gap = i === 0 ? gap0 : 52;
      World.follow(n, i, lead, gap, 380, dt);
    });
  }

  /* ---------- the road back (stanzas 1303-1308) ---------- */
  function* sceneIntro() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Music.set('calm');
    });
    yield prepareRegion('reedsSummer');
    yield card(
      [
        {
          small: "Tiger's Skin",
          title: 'Chapter 6: Kajeti',
          sub: "After Shota Rustaveli's The Knight in the Panther's Skin",
        },
      ],
      null,
    );
    yield card(
      [
        'Avtandil crossed the sea in a ship that carried travellers, and rode on alone, glad at heart. To bring Tariel such news made him happy; he raised his hands, and in his heart he hoped in God.',
        'Summer had come. The green came up out of the earth, and the roses were opening: the season of their meeting, when the sun turns in its course. He sighed to see the flower again, after so long.',
        'He rode by lonely ways without a road toward Tariel, and wherever a lion or a panther of the reedy thickets showed itself, he killed it.',
      ],
      'reeds',
    );
    yield act(() => {
      Story.flag('introDone');
      Story.enterRegion('reedsSummer');
    });
    yield fade(0, 1);
    yield narrate(
      'The wild country below the caves, in summer. Ride east, to Tariel. WASD or the arrow keys; Shift to gallop; E to look closer.',
    );
  }
  function* scenePanther() {
    yield act(() => {
      Story.flag('pantherSeen');
      const n = World.npc('panther');
      if (n) n.visible = true;
      sfx('warn');
    });
    yield walk('panther', World.player.x - 60, World.player.y + 10, 420);
    yield narrate(
      'A panther springs out of the reeds at his horse. Avtandil is out of the saddle before it can strike again.',
    );
    yield duel(0, { maxHp: avtHp() });
    yield act(() => {
      Story.flag('pantherDone');
      const n = World.npc('panther');
      if (n) {
        n.pose = 'lie';
        n.moving = false;
      }
      Story.ledgerAdd(
        'deed',
        'Killed a panther that sprang at you from the reeds on the road back to Tariel.',
      );
    });
    yield narrate('He wiped his sword on the grass and rode on.');
  }
  function* sceneLion() {
    yield act(() => {
      const n = World.npc('lion');
      if (n) n.moving = false;
      sfx('warn');
    });
    yield narrate('A lion steps out of the thicket and stands in his way, its tail lashing.');
    yield duel(1, { maxHp: avtHp() });
    yield act(() => {
      Story.flag('lionDone');
      const got = Kit.gain({ goods: { hide: 3 }, items: ['lionClaw'] });
      const n = World.npc('lion');
      if (n) {
        n.pose = 'lie';
        n.moving = false;
        n.patrol = null;
      }
      Story.ledgerAdd(
        'deed',
        `Killed a lion of the reedy thickets, as you killed every one you met. (+${got})`,
      );
    });
  }
  function* sceneRose() {
    yield narrate(
      'The sky thundered, and the cloud rained down crystal dew. Avtandil got down and knelt by the rose.',
    );
    yield shairi(VERSE);
    yield act(() => {
      Story.state.maxHp += 15;
      Story.flag('verseDone');
      Story.ledgerAdd(
        'deed',
        "Spoke to the first rose of summer in Tinatin's stead. (+15 max health)",
      );
      const rose = World.npc('rose');
      if (rose) rose.visible = false;
    });
  }
  function* sceneFord() {
    yield act(() => Story.flag('atFord'));
    yield narrate(
      'The caves came in sight, and he knew them. "These are the rocks where my friend is, he for whom I have wept. Am I worthy to see him face to face, and tell him what I have heard? And if he has not come, what then? All my labour for nothing."',
    );
    yield narrate(
      '"If he has come, he will not sit inside. He will be out on the plain somewhere, roaming like a wild beast. Better to go round by the rushes."',
    );
    yield narrate('Ride along the edge of the reeds, south of the ford, and call his name.');
  }

  /* ---------- the meeting, the letter, the lion's blood (stanzas 1309-1330) ---------- */
  function* sceneMeet() {
    yield act(() => Story.flag('metTariel'));
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open(
        'reeds',
        [
          { id: 'lion', name: 'The lion', look: 'lion', x: 1100, facing: -1, state: 'kneel' },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 880, facing: 1, state: 'stand' },
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: -140, facing: 1 },
        ],
        { overlay: drawFrontReeds, scenery: ['frontReeds'] },
      );
      Music.set('calm');
    });
    yield fade(0, 0.8);
    yield narrate(
      "He rode on, singing, and shouted Tariel's name with a glad voice. A little farther, and there was the sun in all his splendour: at the edge of the rushes stood Tariel, his sword in his hand.",
    );
    yield narrate(
      'Tariel had killed a lion, and its blood was on his sword. He stood on foot; his horse was not with him. He heard the shout, and looked, and knew him.',
    );
    yield act(() => {
      Stage.actor('tar').facing = -1;
      Stage.actor('tar').walkTo = 560;
    });
    yield stageWalk('avt', 380);
    yield narrate(
      'Tariel threw his sword aside and ran to him. Avtandil leaped from his horse. They kissed, and held each other as if their necks were riveted together.',
    );
    yield say('Tariel', 'Since I have seen you, what do I care if eight sorrows press on me?');
    yield say(
      'Avtandil',
      'I have heard news that will gladden you. Now the rose will open again, the rose that was fading.',
    );
    yield say(
      'Tariel',
      'Brother, what gladdens me today is enough: in seeing you I have seen all my comfort. Whatever else God gives... how can a man find in the world what heaven has not willed?',
    );
    const choice = yield choose('Avtandil', 'He does not believe it. You cannot wait any longer.', [
      'Give him the veil at once.',
      '"Look, then. Look what I have brought you."',
    ]);
    if (choice === 1) yield say('Avtandil', 'Look, then. Look what I have brought you.');
    yield narrate(
      'He drew out the strip of her veil, and her letter. Tariel saw it, knew it, and seized it.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'heart';
    });
    yield wait(1.0);
    yield narrate(
      'He pressed the veil and the letter to his face, and fell, a rose gone pale. His spirit left him. He lay as if dead.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'kneel';
      Stage.actor('avt').base = 'grief';
      Music.set('sad');
    });
    yield say(
      'Avtandil',
      'What have I done? No fool and no madman ever did such a thing. Why, in my haste, did I pour water on a fire so hard to put out? A heart struck too suddenly by joy cannot bear it.',
    );
    yield say(
      'Avtandil',
      'I have killed my friend! They say it truly: slowness that is scolded is better than haste that is praised.',
    );
    yield ledger(
      'deed',
      "Gave Tariel Nestan's letter and the strip of her veil. Too quickly: he fell as if dead.",
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Music.set('tense');
      const t = World.npc('tariel');
      if (t) t.pose = 'lie';
      const b = World.npc('blood');
      if (b) b.visible = true;
    });
    yield fade(0, 0.8);
    yield narrate('Water... there must be water in the reeds. Go and look, quickly.');
  }
  function* talkTarielHome() {
    yield say(
      'Tariel',
      'Asmat is waiting. Let us not make her wait longer: she has waited long enough.',
    );
  }
  function* sceneBlood() {
    yield act(() => {
      Story.flag('gotBlood');
      const n = World.npc('blood');
      if (n) n.visible = false;
      sfx('select');
    });
    yield narrate(
      'No water anywhere. But here lies the lion Tariel killed, and its blood is still warm. He takes it up in his hands.',
    );
    yield narrate('Ride back to Tariel.');
  }
  function* sceneRevive() {
    yield act(() => Story.flag('revived'));
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open(
        'reeds',
        [
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 600, facing: -1, state: 'kneel' },
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 440, facing: 1, state: 'kneel' },
        ],
        { overlay: drawFrontReeds, scenery: ['frontReeds'] },
      );
    });
    yield fade(0, 0.6);
    yield narrate(
      "He sprinkled the lion's blood on the breast of that lion of a man. Tariel started; his black lashes moved; he opened his eyes.",
    );
    yield act(() => {
      Stage.actor('tar').base = 'grief';
      Stage.actor('avt').base = 'stand';
    });
    yield narrate(
      'The heart of man is hard to manage: it is mad in grief and mad in joy alike, always wounded, never whole. Tariel read her letter again, and the reading maddened him; his tears hid the daylight from him.',
    );
    yield say(
      'Avtandil',
      'This is not how an instructed man behaves! Why weep now? Now is the time to begin smiling. Get up. Let us go and look for that lost sun. I will soon lead you to her.',
    );
    yield say(
      'Avtandil',
      "First let us rejoice as befits us. Then let us mount and ride for Kajeti. Let our swords guide us; let us sheathe them in the Kajis' backs. We will come home untroubled, and leave them carrion.",
    );
    yield act(() => {
      Stage.actor('tar').base = 'stand';
      Music.set('calm');
    });
    yield narrate(
      'Tariel raised his eyes. They flashed, black and white; his colour came back, like a ruby in the sun.',
    );
    yield say(
      'Tariel',
      'How shall I praise you, who deserve the praise of the wise? Like a spring high on a mountain, you have watered the flower of the plain. You have stopped the flood of my tears. I can never repay you. May the God of heaven repay you in my stead.',
    );
    yield ledger('deed', 'Revived Tariel with the blood of the lion he had killed.');
    yield ledger(
      'deed',
      'Kept your oath to Tariel: back at the caves within the year, when the roses bloomed, with news of her.',
    );
    yield fade(1, 0.6);
    yield act(() => {
      Stage.close();
      const t = World.npc('tariel');
      if (t) {
        t.pose = 'stand';
        t.mounted = true;
        t.talk = talkTarielHome;
      }
    });
    yield fade(0, 0.6);
    yield narrate('Ride home with Tariel to the caves, and to Asmat.');
  }

  /* ---------- the cave, Asmat, and the devis' treasury (stanzas 1331-1349) ---------- */
  function* sceneCave() {
    yield act(() => Story.flag('atCave'));
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open(
        'caveDusk',
        [
          { id: 'asm', name: 'Asmat', look: 'asmat', x: 1000, facing: -1, state: 'grief' },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 160, facing: 1 },
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 40, facing: 1 },
        ],
        { fire: true },
      );
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield narrate(
      'At the door of the cave Asmat sat alone. She looked, and saw Tariel, and with him a knight on a white horse. Both were singing like nightingales.',
    );
    yield act(() => {
      Stage.actor('asm').base = 'stand';
      Stage.actor('tar').walkTo = 560;
      Stage.actor('avt').walkTo = 440;
    });
    yield narrate(
      'Until then she had only ever seen him come back to the cave weeping. Now he was singing, laughing. She rose in fear; she had not heard the news she longed for yet.',
    );
    yield wait(1.4);
    yield say(
      'Tariel',
      "Ho, Asmat! God's mercy has come down on us from on high. We have found the lost moon! What we wanted, we have done.",
    );
    yield act(() => {
      Stage.actor('asm').walkTo = 760;
    });
    yield narrate(
      'Avtandil got down to embrace her. She held him and kissed his neck and his face, weeping.',
    );
    yield say(
      'Asmat',
      'Tell me what you have found, what you have done. I beg you, I am weeping here in the field.',
    );
    yield narrate(
      "He gave her the letter of her charge, the pale moon. She knew Nestan's hand; wonder seized her from head to foot, and she trembled.",
    );
    yield say('Asmat', 'What have I seen? What am I hearing? Is it really true?');
    yield say(
      'Avtandil',
      'Do not be afraid; it is true. Joy has been given us. The sun has come near us, and the dark is not dark any longer. Good has overcome evil, and the good lasts.',
    );
    yield act(() => {
      Stage.actor('asm').base = 'heart';
      Stage.actor('tar').base = 'heart';
    });
    yield narrate('They gave God great thanks, and went merrily into the cave.');
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open('treasury', [
        { id: 'tar', name: 'Tariel', look: 'tariel', x: 360, facing: 1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 220, facing: 1 },
        { id: 'asm', name: 'Asmat', look: 'asmat', x: 90, facing: 1 },
      ]);
    });
    yield say(
      'Tariel',
      'Listen. Ever since I took these caves and killed the devis in droves, their treasury has lain here. I have never once looked at it; I did not want to. Come, let us open it, and see what there is.',
    );
    yield fade(0, 0.8);
    yield narrate(
      'They broke down forty doors; it was no great labour for them. Inside lay treasure such as they had never seen: heaps of jewels finely worked, pearls as big as playing-balls, gold past all counting.',
    );
    yield act(() => {
      Stage.actor('tar').walkTo = 660;
      Stage.actor('avt').walkTo = 560;
    });
    yield wait(1.6);
    yield narrate(
      'In an armoury stood a coffer, sealed, never opened. On it was written: "Here lies wondrous armour: a helmet of mail, a hauberk, a sword that cuts steel. When the Kajis fall upon the devis, it will be a hard day. Whoever opens this at any other time is a slayer of kings."',
    );
    const choice = yield choose('Avtandil', 'The coffer.', [
      '"The Kajis\' day has come. Open it."',
      '"It was written for us. Open it."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? "The Kajis' hard day has come; it is no other time. Open it."
        : 'Whoever wrote that wrote it for us. Open it.',
    );
    yield act(() => {
      sfx('select');
    });
    yield narrate(
      'Inside, in nests of emerald like shrines, lay three suits of armour for three warrior knights: coats of mail, swords, helmets and greaves.',
    );
    yield act(() => {
      Stage.actor('avt').look = LOOK.avtandilDevi;
      Stage.actor('tar').look = LOOK.tarielDevi;
      sfx('hit');
    });
    yield prepareRegion('pastures');
    yield narrate(
      'Each put one on. Nothing could dent the helmets or the hauberks. They struck the swords on iron, and the iron parted like cotton thread.',
    );
    yield say('Tariel', 'This is sign enough for us. God has looked down on us from above.');
    yield narrate(
      'They bound up the third suit with leather thongs, to give to Pridon. They took some gold and some rare pearls, and sealed the forty treasuries again.',
    );
    yield say(
      'Avtandil',
      'From now on my palm is fastened to the sword. I will go nowhere tonight; but when day dawns, I will not linger.',
    );
    yield act(() => {
      // the coffer's armour: a helmet of mail, a hauberk and a sword for each knight, worn from now on (kit.js)
      for (const hero of ['Avtandil', 'Tariel']) {
        for (const id of ['deviSword', 'deviMail', 'deviHelm']) Kit.give(id, { equip: true }, hero);
      }
      const got = Kit.gain({ gold: 120, goods: { pearls: 3 } });
      Story.ledgerAdd(
        'deed',
        `Opened the devis' forty treasuries with Tariel, and took three suits of armour that nothing can dent: one each, and one for Pridon. (The devis' sword, hauberk and helmet; +${got})`,
      );
    });
    yield act(() => {
      Story.flag('armed');
      applyFaces(Story.state.flags);
    });
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Story.enterRegion('pastures');
    });
    yield card(
      [
        "When day dawned they set out, and took Asmat with them. In Nuradin's land a merchant sold them a horse for her, for gold; he did not give it. Avtandil needed no guide: he knew the way.",
      ],
      'steppe',
    );
    yield fade(0, 1);
    yield narrate("Nuradin's land: Pridon's pastures. His city lies east.");
  }

  /* ---------- the joke on Pridon (stanzas 1350-1365) ---------- */
  const HERD = 8;
  const HERD_GOAL = 6;
  function* sceneHerdIdea() {
    yield act(() => Story.flag('herdSeen'));
    yield narrate(
      "They came upon Nuradin's herdsmen, and saw the herd of horses grazing: Pridon's finest.",
    );
    yield say(
      'Tariel',
      'I want you to play a good piece of foolery with me. Come, let us play a joke on Pridon: let us drive off his herd.',
    );
    yield say(
      'Tariel',
      'He will come out and hear that his herd is stolen; he will get ready for battle, to dye the plain red. Then he will suddenly know us, and be amazed, and calm his heart. A good joke makes even the proud merry.',
    );
    const choice = yield choose('Avtandil', 'Tariel is laughing. It is good to hear.', [
      '"Gladly. North, into the glen."',
      '"He will kill us. Let us do it."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'Gladly. Drive them north, into the glen in the hills.'
        : 'He will try to kill us for it. Let us do it.',
    );
    yield act(() => {
      Story.flag('herding');
      for (let i = 0; i < 3; i++) {
        const h = World.npc('herder' + i);
        if (h) h.alarm = true;
      }
    });
    yield narrate(
      `Drive Pridon's horses into the glen to the north (${HERD_GOAL} of ${HERD}). Get behind them: they run from you. Tariel will help. Shift to gallop.`,
    );
  }
  function herdCount() {
    let k = 0;
    for (let i = 0; i < HERD; i++) {
      const h = World.npc('horse' + i);
      if (h && h.penned) k++;
    }
    return k;
  }
  function herdUpdate() {
    const player = World.player;
    const dt = Math.min(0.05, World.t - (herdUpdate.t || World.t));
    herdUpdate.t = World.t;
    if (dt <= 0) return;
    const tar = World.npc('tariel');
    const pushers = [player, tar].filter(Boolean);
    for (let i = 0; i < HERD; i++) {
      const h = World.npc('horse' + i);
      if (!h) continue;
      if (Math.hypot(h.x - GLEN[0], h.y - GLEN[1]) < 135) h.penned = true;
      if (h.penned) {
        // settle in the glen, grazing
        if (Math.hypot(h.x - GLEN[0], h.y - GLEN[1]) > 120) {
          World.moveToward(h, GLEN[0] + (i - 4) * 22, GLEN[1] + 30, 80, dt);
        } else {
          h.moving = false;
        }
        continue;
      }
      let fx = 0;
      let fy = 0;
      let scared = 0;
      for (const q of pushers) {
        const dx = h.x - q.x;
        const dy = h.y - q.y;
        const dist = Math.hypot(dx, dy) || 1;
        const R = q === player ? 230 : 190;
        if (dist < R) {
          const w = (R - dist) / R;
          fx += (dx / dist) * w;
          fy += (dy / dist) * w;
          scared = Math.max(scared, w);
        }
      }
      if (scared > 0) {
        // the herd keeps together a little: pull toward the others
        let cx = 0;
        let cy = 0;
        let n = 0;
        for (let j = 0; j < HERD; j++) {
          const other = World.npc('horse' + j);
          if (other && !other.penned && other !== h) {
            cx += other.x;
            cy += other.y;
            n++;
          }
        }
        if (n) {
          const dx = cx / n - h.x;
          const dy = cy / n - h.y;
          const dist = Math.hypot(dx, dy) || 1;
          fx += (dx / dist) * 0.08;
          fy += (dy / dist) * 0.08;
        }
        // each horse has a mind of its own: it bolts off to one side or the other, and changes its mind
        h.bias =
          (h.bias == null ? (Math.random() - 0.5) * 2 : h.bias) + (Math.random() - 0.5) * dt * 2.5;
        h.bias = clamp(h.bias, -0.9, 0.9);
        const ba = Math.atan2(fy, fx) + h.bias;
        let tx = h.x + Math.cos(ba) * 120;
        let ty = h.y + Math.sin(ba) * 120;
        tx = clamp(tx, 90, PASTURES.w - 90);
        ty = clamp(ty, 90, PASTURES.h - 90);
        World.moveToward(h, tx, ty, 110 + scared * 160, dt);
      } else if (Math.random() < dt * 0.3) {
        h.ang += (Math.random() - 0.5) * 1.5;
        h.moving = false;
      } else {
        h.moving = false;
      }
    }
    // Tariel rides round behind the stray that is farthest from the glen
    if (tar) {
      let far = null;
      let fd = 0;
      for (let i = 0; i < HERD; i++) {
        const h = World.npc('horse' + i);
        if (!h || h.penned) continue;
        const dist = Math.hypot(h.x - GLEN[0], h.y - GLEN[1]);
        if (dist > fd) {
          fd = dist;
          far = h;
        }
      }
      if (far) {
        const dx = far.x - GLEN[0];
        const dy = far.y - GLEN[1];
        const dist = Math.hypot(dx, dy) || 1;
        World.moveToward(tar, far.x + (dx / dist) * 150, far.y + (dy / dist) * 150, 230, dt);
      }
    }
  }
  function* sceneAlarm() {
    yield act(() => {
      Story.flag('herdDone');
      sfx('warn');
    });
    yield say(
      'A herdsman',
      'Who are you, knights, to do such a high-handed thing? This herd belongs to the man who strikes down his foe without letting him sigh!',
    );
    yield narrate(
      'The herdsmen made a torch and struck steel. They took up their bows and came after them; Tariel and Avtandil chased them off, and they ran shrieking for the city: "Help! Help! Brigands are killing us!"',
    );
    yield ledger(
      'deed',
      `Drove off Pridon's herd with Tariel, for a joke (${herdCount()} of ${HERD} into the glen).`,
    );
    yield* scenePridon();
  }
  function* scenePridon() {
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('steppe', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilDevi', x: 300, facing: 1 },
        { id: 'tar', name: 'Tariel', look: 'tarielDevi', x: 440, facing: 1 },
        { id: 'pri', name: 'Pridon', look: { ...LOOK.pridon, hat: 'helm' }, x: 1400, facing: -1 },
        {
          id: 'm1',
          name: "One of Pridon's men",
          look: { ...LOOK.pridonMan, hat: 'helm' },
          x: 1540,
          facing: -1,
        },
        {
          id: 'm2',
          name: "One of Pridon's men",
          look: { ...LOOK.pridonMan, hat: 'helm' },
          x: 1660,
          facing: -1,
        },
      ]);
      Music.set('tense');
    });
    yield fade(0, 0.8);
    yield narrate(
      'Pridon armed himself and rode out in full array. His troop covered the fields. The two who were coming had helmets over their faces; no one could tell who they were.',
    );
    yield act(() => {
      Stage.actor('pri').walkTo = 900;
      Stage.actor('m1').walkTo = 1040;
      Stage.actor('m2').walkTo = 1160;
    });
    yield wait(2.0);
    yield narrate(
      'When Tariel saw Pridon, he said: "Now I see the man I want." He raised his helmet, and smiled, and laughed.',
    );
    yield act(() => {
      Stage.actor('tar').look = LOOK.tarielHelmetOff;
      Stage.actor('tar').base = 'gesture';
    });
    yield say(
      'Tariel',
      'What is it you want? Why does our coming annoy you? A poor host you are, to ride out against us with a war-band!',
    );
    yield act(() => {
      Stage.actor('pri').base = 'kneel';
      Stage.actor('tar').base = 'stand';
      Music.set('court');
    });
    yield narrate(
      'Pridon leaped from his horse and fell down in greeting. They got down too, and embraced him and kissed him. Pridon raised his hand and gave God thanks beyond measure.',
    );
    yield act(() => {
      Stage.actor('pri').base = 'stand';
      Stage.actor('pri').look = LOOK.pridon;
    });
    yield say(
      'Pridon',
      'Why were you so long? I looked for you sooner. I am ready, and I will not lag in any service of yours!',
    );
    const choice = yield choose('Avtandil', 'Pridon has a few herdsmen to calm down.', [
      '"Forgive us the horses, brother."',
      '"Your herdsmen run well. Your horses run better."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'Forgive us the horses, brother. Tariel has not laughed in years.'
        : 'Your herdsmen run well, brother. Your horses run better.',
    );
    yield say(
      'Pridon',
      'Keep them, keep them! Today I would give you the whole herd and the herdsmen with it.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open('pridonHall', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilDevi', x: 380, facing: 1 },
        { id: 'tar', name: 'Tariel', look: 'tarielDevi', x: 640, facing: 1 },
        { id: 'pri', name: 'Pridon', look: LOOK.pridon, x: 900, facing: -1 },
        { id: 'asm', name: 'Asmat', look: 'asmat', x: 160, facing: 1 },
      ]);
    });
    yield fade(0, 0.8);
    yield narrate(
      "At Pridon's fair-built house, Tariel sat on a throne spread with cloth of gold, and Avtandil sat beside his sworn brother. They gave Pridon the armour.",
    );
    yield say(
      'Avtandil',
      'We have no other gift for you just now. But we have many other fine things lying in a place we know of.',
    );
    yield act(() => {
      Stage.actor('pri').look = LOOK.pridonDevi;
      sfx('select');
      Story.flag('pridonArmed');
      applyFaces(Story.state.flags);
    });
    yield say('Pridon', 'Such a gift is worthy of you.');
    yield narrate(
      'That night they rested as his guests. He gave them baths, and garments each fairer than the last, and jewels and pearls in a golden basin.',
    );
    yield prepareRegion('kajetiNight');
    yield say(
      'Pridon',
      'What I am about to say is the speech of a bad host. But to linger now is no use; better to start on the long road. If the Kajis get home before us, there will be trouble.',
    );
    yield say(
      'Pridon',
      'Why take a great host? We want good men and few. Three hundred will do; let us go swift as runaways. I have been in Kajeti before. You will see how strong it is: rock all round, no enemy can climb to it. If we cannot get in by stealth, we cannot get in at all. An army could not follow us secretly.',
    );
    yield say('Tariel', 'So be it.');
    yield say('Asmat', 'Go, lions. Bring her back to me.');
    yield ledger(
      'deed',
      "Gave Pridon the third suit of the devis' armour. He brings three hundred of his best men.",
    );
    yield ledger('oath', "To Asmat, left in Pridon's house: to bring Nestan back to her.");
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Story.flag('atKajeti');
      Story.enterRegion('kajetiNight');
    });
    yield card(
      [
        'All three sworn brothers crossed the sea. Pridon knew the way; they travelled day and night.',
        '"Now we are coming near the country of Kajeti," Pridon said. "From here we must travel by night, so that no one sees us." By day they hid, and by night they went swiftly on.',
        'They came there. The city appeared: outside it a rock, guards past counting, and the noise of the sentries growing. At the gate of the passage stood ten thousand. "Let us think what is best," they said. "A hundred can beat a thousand, if they choose the best way."',
      ],
      'kajetiRock',
    );
    yield fade(0, 1);
    yield narrate(
      'Kajeti, by night. Before you choose how to fall on it, scout its walls. Go on foot; keep to the dark, and hold Shift to creep.',
    );
  }

  /* ---------- the night scouting (stanza 1388; how it is played is invented) ---------- */
  const SCOUT = [
    {
      id: 'sc0',
      x: 1440,
      y: 420,
      prompt: 'Look, and count',
      text: [
        'The north-west tower. Behind the wall the rock goes up and up into the dark, and the castle on its top is lit. Somewhere up there is she.',
        "The north gate, a little east: Tariel's, if it comes to it. Barred, and watched.",
      ],
    },
    {
      id: 'sc1',
      x: 1435,
      y: 800,
      prompt: 'Look, and count',
      text: [
        'The west gate: oak and iron, shut. A hundred men sleep by the fires outside it, and the watch above it is bored. Men who have never been attacked keep a careless watch.',
        'At dawn, travellers come to this gate. Nobody fears travellers.',
      ],
    },
    {
      id: 'sc2',
      x: 1440,
      y: 1180,
      prompt: 'Look, and count',
      text: [
        "The south-west corner. The road to the south gate runs under the wall here: Pridon's road. There are fewer men on this side.",
        'From here you can see the foot of the passage that climbs the rock: torch after torch, and men beyond counting.',
      ],
    },
  ];
  const CAMP_START = [NIGHT_START_X, 800, 0];
  /* The halfway checkpoint: once two of the three points are scouted, being seen sends the hero here instead of back
     to the camp. It is a fixed spot, in the dark between the rounds of k3 and of the three gate guards (no guard's
     sight reached it in 10 minutes of rounds), because the guards leave no calm spot nearer the walls. */
  const CHECKPOINT = [1250, 800, 0];
  let safeSpots = [];
  let safeT = 0;
  function safeAt(x, y, calm = true) {
    if (World.isLit(x, y)) return false;
    return World.npcs.every(
      npc =>
        !npc.patrol ||
        !npc.visible ||
        (Math.hypot(npc.x - x, npc.y - y) > 250 && (!calm || (npc.alert || 0) < 0.05)),
    );
  }
  function noteSafeSpot() {
    if (World.t - safeT < 0.5) return;
    safeT = World.t;
    const player = World.player;
    const last = safeSpots[safeSpots.length - 1];
    if (
      (!last || Math.hypot(player.x - last[0], player.y - last[1]) > 160) &&
      safeAt(player.x, player.y)
    ) {
      safeSpots.push([player.x, player.y, player.ang]);
    }
  }
  function safeReturn() {
    for (let i = safeSpots.length - 1; i >= 0; i--) {
      if (safeAt(safeSpots[i][0], safeSpots[i][1], false)) {
        safeSpots.length = i + 1;
        return safeSpots[i];
      }
    }
    safeSpots = [];
    return Story.has('checkpointKajeti') ? CHECKPOINT : CAMP_START;
  }
  function calmAll() {
    for (const npc of World.npcs) if (npc.patrol) npc.alert = 0;
    World.spotted = null;
    World.grace = 1.5;
  }
  function* sceneSeen() {
    yield act(() => sfx('warn'));
    yield say('A Kaji guard', 'Who is out there? Show yourself!');
    yield narrate(
      'You drop back into the dark before he can be sure, and lie still until the shouting stops. A whole night, and they must not know you are here.',
    );
    yield fade(1, 0.5);
    yield act(() => {
      const player = World.player;
      const safeSpot = safeReturn();
      player.x = safeSpot[0];
      player.y = safeSpot[1];
      player.ang = safeSpot[2];
      player.vx = player.vy = 0;
      calmAll();
      World.snapCam();
      Story.state.flags.seenCount = (Story.state.flags.seenCount || 0) + 1;
    });
    yield fade(0, 0.5);
  }
  function scoutScene(s) {
    return function* () {
      yield card(s.text, null);
      yield act(() => {
        Story.flag(s.id);
        const n = World.npc(s.id);
        if (n) n.visible = false;
        World.grace = 1.5;
      });
      const n = SCOUT.filter(q => Story.has(q.id)).length;
      if (n === 2) {
        yield act(() => {
          Story.flag('checkpointKajeti');
          safeSpots = [];
          Toast.show(
            'Halfway',
            'If they see you now, you slip back to the dark at the edge of the guards, not to the camp.',
          );
        });
      }
      yield narrate(
        n < SCOUT.length
          ? `Scouted ${n} of ${SCOUT.length}.`
          : 'You have seen enough. Slip back through the dark to the others in the trees, unseen.',
      );
    };
  }

  /* ---------- the council (stanzas 1369-1384) ---------- */
  function* sceneCouncil() {
    yield act(() => Story.flag('councilDone'));
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open(
        'kajetiRock',
        [
          { id: 'pri', name: 'Pridon', look: 'pridonDevi', x: 380, facing: 1 },
          { id: 'avt', name: 'Avtandil', look: 'avtandilDevi', x: 640, facing: 1 },
          { id: 'tar', name: 'Tariel', look: 'tarielDevi', x: 900, facing: -1 },
        ],
        { fire: true },
      );
      Music.set('night');
    });
    yield fade(0, 0.8);
    const seen = Story.state.flags.seenCount || 0;
    yield say(
      'Avtandil',
      seen
        ? `I have been round the walls. They nearly had me ${seen === 1 ? 'once' : seen + ' times'}, but they do not know we are here. The west gate is shut, and the watch on it is careless.`
        : 'I have been round the walls, and not a man of them saw me. The west gate is shut, and the watch on it is careless.',
    );
    yield say(
      'Pridon',
      'I will say something, and I think I am not wrong. We are few; only many could take this city. We have no strength to attack it head-on. If they shut the gate against us, we could not get in in a thousand years.',
    );
    yield say(
      'Pridon',
      'When I was a boy, my tutors taught me tumbling. I could run along a rope so fast the eye could not follow. Let whoever is best with a noose throw a rope up to that tower. I will cross it as easily as a field, leap down inside, kill the guards, and open the gate. Come running when you hear the uproar.',
    );
    yield say(
      'Avtandil',
      "Ha, Pridon! Your friends can never complain of you; you trust in your lion's arms. But listen how near the garrison is shouting. When you cross, they will hear your armour clatter, and cut the rope. That plan is worthless.",
    );
    yield say(
      'Avtandil',
      'This is better. You lie hidden. They will not lay hands on a traveller coming into the town. I will dress as a merchant, load a mule with my helmet, my hauberk and my sword, and go in alone. Inside I will arm, kill the guards, break the locks, and open the gate. You strike from outside.',
    );
    yield say(
      'Tariel',
      "Your courage is beyond other men's, and your counsel is like your courage. But let me choose too. She who maddens me will hear the noise, and stand high up like the sun, watching. You two will fight hard, and she will see me stand by idle. That would shame me. No, do not flatter me.",
    );
    yield prepareRegion('kajetiDawn');
    yield say(
      'Tariel',
      'Better this. Let us split the men by hundreds. When night turns to dawn, let each of us ride from a different side. They will send men out against us, and we will look like nothing to them. We will close with them quickly and get round them, so they cannot shut the gates. Whoever gets in first falls on those inside, while the others strike from outside.',
    );
    const choice = yield choose('Avtandil', 'Tariel has spoken.', [
      '"So be it. The west gate is mine."',
      '"Then I take the west gate, and I will be first in."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'So be it. The west gate is mine.'
        : 'Then I take the west gate. And I will be first in, brother; you will see.',
    );
    yield say(
      'Pridon',
      'I understand. I know that horse I once gave you, Tariel: no one could stop it at any gate. If I had known I would want to mount guard over the Kajis in Kajeti, I would never have given it to you. That is how greedy I am!',
    );
    yield narrate(
      "Pridon the merry joked like this, and they laughed, the eloquent ones, as befits such men. They agreed on Tariel's plan, divided the men by hundreds, and armed themselves.",
    );
    yield ledger(
      'oath',
      'To Tariel and Pridon: to take the west gate of Kajeti at dawn, with your hundred.',
    );
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Story.enterRegion('kajetiDawn');
    });
    yield card(
      [
        'They divided the three hundred, a hundred each. At dawn the three rode out from three places. Tariel sat on the black horse; the sun itself was outshone.',
      ],
      'kajetiDawn',
    );
    yield fade(0, 1);
    yield narrate(
      'Dawn. Ride to the west gate with your hundred, at a walk, like travellers. Spur only when you are close.',
    );
  }

  /* ---------- the storming (stanzas 1385-1395) ---------- */
  const SPUR_X = 1100;
  const WGATE = [1450, 800];
  function* sceneEasy() {
    yield act(() => {
      const player = World.player;
      player.vx = player.vy = 0;
      player.x = Math.max(500, player.x - 140);
      World.snapCam();
    });
    yield narrate(
      'Easy! Travellers do not gallop at a city gate. The watch on the wall turns to look. Ride at a walk until you are close.',
    );
  }
  function* sceneSpur() {
    yield act(() => {
      Story.flag('spurred');
      sfx('warn');
      Music.set('battle');
    });
    yield narrate(
      'Now! They spur their horses; the whips whistle. The fifes and drums sound, and the trumpets shrill. The gate opens and a tumult pours out of the city. Gallop for the gate! (Shift)',
    );
  }
  function* sceneStorm() {
    yield act(() => Story.flag('atGate'));
    yield fade(1, 0.5);
    yield act(() => Stage.close());
    yield card(
      [
        "Then the boundless wrath of God fell on Kajeti. The Kajis rode out to meet the travellers, and found them no travellers. Avtandil's hundred fell on them in the gateway, before they could shut the gate.",
      ],
      'kajetiGate',
    );
    let hp = 1;
    for (const i of [2, 3, 4]) {
      const result = yield duel(i, { hpFrac: hp, maxHp: avtHp() });
      hp = Math.min(1, (result.hp || 0.5) + 0.2);
      if (i < 4) {
        yield card(
          [
            i === 2
              ? "More came pressing out of the gate. The devis' sword went through their mail like cloth."
              : 'Their captain came down from the wall himself.',
          ],
          'kajetiGate',
        );
      }
    }
    yield act(() => {
      Story.flag('stormed');
      Story.ledgerAdd(
        'deed',
        'Stormed the west gate of Kajeti with your hundred, and killed its captain.',
      );
    });
    yield* sceneInside();
  }
  function* sceneInside() {
    yield fade(1, 0.6);
    yield act(() => {
      Stage.close();
      Stage.open('kajetiGate', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilDevi', x: 300, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridonDevi', x: 1500, facing: -1 },
        { id: 'm1', name: "One of Pridon's men", look: 'pridonMan', x: 120, facing: 1 },
      ]);
      Music.set('battle');
    });
    yield fade(0, 0.6);
    yield narrate(
      'Avtandil and the lion Pridon met inside the city. They had destroyed the enemy utterly; blood ran in streams.',
    );
    yield act(() => {
      Stage.actor('pri').walkTo = 800;
    });
    yield wait(1.6);
    yield say('Pridon', 'Brother! The south gate is ours.');
    yield say('Avtandil', 'And the west. But how goes it with Tariel?');
    yield narrate(
      'Neither knew. They could hear nothing of him. Their eyes roved everywhere, looking for him.',
    );
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield* sceneTariel();
  }
  function* sceneTariel() {
    yield card(
      [
        {
          small: 'Meanwhile',
          title: 'The passage',
          sub: 'At the same hour, on the north side of the city',
        },
        'Tariel had gone through the north gate as if there were no gate. The sound of his mighty voice made men who were not wounded faint. He went straight for the passage that climbs the rock to the castle, where ten thousand stood guard.',
      ],
      'kajetiPassage',
    );
    let hp = 1;
    for (const i of [5, 6]) {
      const result = yield duel(i, { hpFrac: hp, maxHp: tarielHp() });
      hp = Math.min(1, (result.hp || 0.5) + 0.25);
      if (i === 5) {
        yield card(
          [
            'He rent their armour; the strength of their mail came to nothing. They fell back up the steps before him, and their captain came down to meet him at the castle gate.',
          ],
          'kajetiPassage',
        );
      }
    }
    yield act(() => {
      Story.flag('tarielDone');
      Story.ledgerAdd(
        'deed',
        'As Tariel: broke through the ten thousand at the passage, killed their captain, and tore down the castle gates.',
      );
    });
    yield* sceneReunion();
  }

  /* ---------- the moon freed (stanzas 1394-1403) ---------- */
  function* sceneReunion() {
    yield act(() => {
      Stage.open('kajetiPassageBroken', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilDevi', x: 260, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridonDevi', x: 120, facing: 1 },
      ]);
      Music.set('tense');
    });
    yield fade(0, 0.8);
    yield narrate(
      'Avtandil and Pridon went to the castle gate, caring nothing now for the enemy. There they found a bank of shattered armour, splinters of sword-blades, the ten thousand guards lying like dust. Every one of them wounded from head to foot, their mail rent, the gates open, their leaves flung aside.',
    );
    yield say('Pridon', 'This is his work.');
    yield say('Avtandil', "No one else's. Come.");
    yield act(() => {
      Stage.actor('avt').walkTo = 640;
      Stage.actor('pri').walkTo = 540;
    });
    yield wait(1.8);
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open('kajetiTower', [
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestanFreed', x: 760, facing: -1 },
        { id: 'tar', name: 'Tariel', look: 'tarielDevi', x: 560, facing: 1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandilDevi', x: -100, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridonDevi', x: -220, facing: 1 },
      ]);
      // her bare-headed look, in the speech boxes too, not only on the stage
      face('Nestan-Darejan', 'nestanFreed');
      face('Nestan', 'nestanFreed');
      Music.set('court');
    });
    yield fade(0, 1);
    yield narrate(
      'They found the road open, and climbed the passage, and saw it: the moon was freed from the dragon, and had come to meet the sun.',
    );
    yield act(() => {
      Stage.actor('tar').look = LOOK.tarielHelmetOff;
      Stage.actor('tar').base = 'heart';
      Stage.actor('nes').base = 'heart';
    });
    yield narrate(
      'Tariel had raised his helmet; his hair, thrown back, became him well. Breast was pressed to breast, neck riveted to neck. They kissed and wept, like two planets that meet in the sky.',
    );
    yield act(() => {
      Stage.actor('avt').walkTo = 260;
      Stage.actor('pri').walkTo = 140;
    });
    yield wait(2.0);
    yield act(() => {
      Stage.actor('tar').base = 'stand';
      Stage.actor('nes').base = 'stand';
    });
    yield narrate(
      'Then the other two came forward, the three sworn brothers together, and greeted that sun.',
    );
    yield say(
      'Nestan-Darejan',
      "I know who you are. You are the one who sought me, and sent me word by Patman's slave: Avtandil. And you are Pridon, whose shore he stood on when they took me. How shall I thank you?",
    );
    const choice = yield choose('Avtandil', 'She is waiting for your answer.', [
      '"Thank Tariel. We only followed him."',
      '"Thank Patman, lady. And Asmat, who never stopped weeping for you."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'Thank Tariel, lady. We only followed him.'
        : 'Thank Patman, lady, who hid you and found you again. And Asmat, who never stopped weeping for you.',
    );
    yield narrate(
      'She kissed her helpers with gentle grace, and thanked them humbly, with dainty words. They wished Tariel joy of his victory. Their armour had not failed them: they had fought like lions, and those against them had been like deer and goats.',
    );
    yield ledger('deed', 'Kept your word to Patman: brought into Kajeti the man who destroyed it.');
    yield ledger('deed', 'Freed Nestan-Darejan from the castle of Kajeti with Tariel and Pridon.');
    yield act(() => Story.flag('chapterDone'));
    yield* sceneEnd();
  }
  function* sceneEnd() {
    yield fade(1, 1.2);
    yield act(() => Stage.close());
    yield card(
      [
        'Of the three hundred, a hundred and sixty came in with them. Pridon grieved for his men, and rejoiced too. They hunted out every enemy that was left, and let none live.',
        'Who could count what treasure they found? They loaded three thousand mules and camels with pearls and gems, rubies and jacinths, and set that sun in a litter. Sixty men stayed to hold the castle of Kajeti.',
        'Then they set out for the City of the Seas, though the road was long. "We must see Patman," they said. "We owe her a debt."',
      ],
      'kajetiDawn',
    );
    const lines = Story.chapterLedger().map(
      entry => (entry.kind === 'oath' ? '◆ ' : '• ') + entry.text,
    );
    const pages = [];
    for (let i = 0; i < lines.length; i += 4) {
      pages.push((i === 0 ? "Avtandil's oath ledger:\n" : '') + lines.slice(i, i + 4).join('\n'));
    }
    yield card(
      [
        { small: 'End of Chapter 6', title: 'Kajeti' },
        ...(pages.length ? pages : ["Avtandil's oath ledger:\nEmpty."]),
        { small: 'Next', title: 'Epilogue: Three Weddings' },
      ],
      'kajetiDawn',
    );
    yield act(() => Story.nextChapter());
  }

  /* ---------- chapter hooks ---------- */
  const SENTRIES = [
    {
      id: 'k0',
      look: 'kajiGuard',
      x: 1400,
      y: 320,
      patrol: [
        [1400, 320],
        [1400, 640],
      ],
      speed: 42,
      cone: 140,
      wait: 1.8,
    },
    {
      id: 'k1',
      look: 'kajiGuard2',
      x: 1370,
      y: 690,
      patrol: [
        [1370, 690],
        [1370, 910],
      ],
      speed: 32,
      cone: 140,
      wait: 2.4,
    },
    {
      id: 'k2',
      look: 'kajiGuard',
      x: 1400,
      y: 980,
      patrol: [
        [1400, 980],
        [1400, 1300],
      ],
      speed: 42,
      cone: 140,
      wait: 1.8,
    },
    {
      id: 'k3',
      look: 'kajiGuard2',
      x: 1150,
      y: 450,
      patrol: [
        [1150, 450],
        [1150, 1150],
      ],
      speed: 38,
      cone: 130,
      wait: 2.6,
    },
  ];
  const CHAPTER = {
    num: 6,
    short: 'Chapter 6',
    title: 'Chapter 6: Kajeti',
    saveKey: 'tigersSkin.ch6',
    // Avtandil's health earned in earlier chapters carries over on top of this
    hero: { name: 'Avtandil', look: 'avtandil' },
    maxHp: 105,
    titleBg: 'kajetiDawn',
    titleLeaf: '#c8b08a',
    demo: [
      { name: 'Tariel', look: 'tarielDevi', x: 560, facing: 1, state: 'stand' },
      {
        name: 'The captain of the passage',
        look: 'kajiPassageCaptain',
        x: 820,
        facing: -1,
        state: 'stand',
      },
    ],
    intro: sceneIntro,
    resume(flags) {
      applyFaces(flags);
      if (!flags.introDone) return { scene: sceneIntro };
      if (flags.chapterDone) return { region: 'kajetiDawn', scene: sceneEnd };
      if (flags.tarielDone) return { region: 'kajetiDawn', scene: sceneReunion };
      if (flags.stormed) return { region: 'kajetiDawn', scene: sceneInside };
      if (flags.councilDone) return { region: 'kajetiDawn' };
      if (flags.atKajeti) {
        safeSpots = [];
        return { region: 'kajetiNight' };
      }
      if (flags.herdDone) return { region: 'pastures', scene: scenePridon };
      if (flags.armed) return { region: 'pastures' };
      if (flags.atCave) return { region: 'reedsSummer', scene: sceneCave };
      return { region: 'reedsSummer' };
    },
    populate(flags, add, key) {
      if (key === 'reedsSummer') {
        if (!flags.pantherDone) {
          add({
            id: 'panther',
            name: 'The panther',
            look: 'panther',
            x: PANTHER[0] - 20,
            y: PANTHER[1] - 110,
            ang: Math.PI / 2,
            ghost: true,
            visible: !!flags.pantherSeen,
          });
        } else {
          add({
            id: 'panther',
            name: 'The panther',
            look: 'panther',
            x: PANTHER[0],
            y: PANTHER[1],
            ang: 0.4,
            ghost: true,
            pose: 'lie',
          });
        }
        add({
          id: 'lion',
          name: 'The lion',
          look: 'lion',
          x: LION[0],
          y: LION[1],
          ang: 0,
          ghost: true,
          ...(flags.lionDone
            ? { pose: 'lie' }
            : {
                prowl: [
                  [LION[0], LION[1]],
                  [LION[0] + 220, LION[1] - 60],
                  [LION[0] + 120, LION[1] + 80],
                ],
              }),
        });
        add({
          id: 'deadLion',
          name: 'The lion Tariel killed',
          look: 'lion',
          x: BLOOD[0],
          y: BLOOD[1],
          ang: 2.2,
          ghost: true,
          pose: 'lie',
        });
        if (!flags.verseDone) {
          add({
            id: 'rose',
            name: 'The rose',
            spot: true,
            x: ROSE[0],
            y: ROSE[1],
            reach: 110,
            prompt: 'Get down by the rose',
            talk: sceneRose,
          });
        }
        if (!flags.revived) {
          add({
            id: 'tariel',
            name: 'Tariel',
            look: 'tariel',
            x: TAR[0],
            y: TAR[1],
            ang: Math.PI,
            ghost: true,
            pose: flags.metTariel ? 'lie' : 'stand',
          });
        } else {
          add({
            id: 'tariel',
            name: 'Tariel',
            look: 'tariel',
            x: TAR[0],
            y: TAR[1],
            ang: Math.PI,
            mounted: true,
            ghost: true,
            talk: talkTarielHome,
          });
        }
        if (!flags.gotBlood) {
          add({
            id: 'blood',
            name: 'The lion',
            spot: true,
            x: BLOOD[0],
            y: BLOOD[1],
            reach: 90,
            prompt: 'Look here',
            talk: sceneBlood,
            visible: !!flags.metTariel,
          });
        }
      } else if (key === 'pastures') {
        add({
          id: 'tariel',
          name: 'Tariel',
          look: 'tarielDevi',
          x: 80,
          y: 740,
          ang: 0,
          mounted: true,
          ghost: true,
          talk: function* () {
            yield say(
              'Tariel',
              flags.herdSeen
                ? 'North, into the glen! Get behind them!'
                : "Pridon's land. I can smell his kitchens from here.",
            );
          },
        });
        add({
          id: 'asmat',
          name: 'Asmat',
          look: 'asmat',
          x: 30,
          y: 780,
          ang: 0,
          mounted: true,
          ghost: true,
          talk: function* () {
            yield say('Asmat', 'I have not seen him laugh since the day she was lost.');
          },
        });
        const cols = [
          '#8a5a32',
          '#1c1714',
          '#c8b8a0',
          '#6a3a22',
          '#9a7a52',
          '#2a2226',
          '#b88a52',
          '#5a4030',
        ];
        for (let i = 0; i < HERD; i++) {
          add({
            id: 'horse' + i,
            name: "One of Pridon's horses",
            look: 'pridonMan',
            mounted: true,
            riderless: true,
            ghost: true,
            horse: cols[i],
            x: 1180 + (i % 4) * 70 + (i > 3 ? 30 : 0),
            y: 820 + Math.floor(i / 4) * 80,
            ang: Math.random() * TAU,
          });
        }
        [
          [1120, 960],
          [1480, 900],
          [1400, 1040],
        ].forEach(([x, y], i) =>
          add({
            id: 'herder' + i,
            name: i === 1 ? 'A herdsman' : 'The herdsmen',
            look: i === 1 ? 'herdsman' : 'herdsman2',
            x,
            y,
            ang: Math.PI,
            ghost: true,
            talk: function* () {
              yield say(
                i === 1 ? 'A herdsman' : 'The herdsmen',
                flags.herdSeen
                  ? 'Thieves! Thieves! Help!'
                  : "These are King Pridon's horses, knights. Ride on.",
              );
            },
          }),
        );
      } else if (key === 'kajetiNight' || key === 'kajetiDawn') {
        const night = key === 'kajetiNight';
        const campShift = night ? NIGHT_CAMP_SHIFT : 0; // the camp lies nearer the walls by night
        add({
          id: 'pridon',
          name: 'Pridon',
          look: 'pridonDevi',
          x: 250 + campShift,
          y: 720,
          ang: 0,
          ghost: true,
          talk: function* () {
            yield say(
              'Pridon',
              night
                ? 'Go softly. If they find us here, we will never get in.'
                : 'Ride at a walk, brother, like a merchant late for market. Then let them have it.',
            );
          },
        });
        add({
          id: 'tariel',
          name: 'Tariel',
          look: 'tarielDevi',
          x: 250 + campShift,
          y: 880,
          ang: 0,
          ghost: true,
          talk: function* () {
            yield say(
              'Tariel',
              night
                ? 'She is up there. On that rock. I can feel it.'
                : 'Until the castle, brother.',
            );
          },
        });
        for (let i = 0; i < 10; i++) {
          add({
            id: 'man' + i,
            name: "One of Pridon's men",
            look: 'pridonMan',
            x: 140 + campShift + (i % 5) * 50,
            y: 640 + Math.floor(i / 5) * 320 + (i % 2) * 20,
            ang: 0,
            ghost: true,
          });
        }
        if (night) {
          safeSpots = [];
          for (const s of SENTRIES) add({ ...s, name: 'A Kaji guard' });
          for (const s of SCOUT) {
            if (!flags[s.id]) {
              add({
                id: s.id,
                name: 'The wall',
                spot: true,
                x: s.x,
                y: s.y,
                reach: 70,
                prompt: s.prompt,
                talk: scoutScene(s),
              });
            }
          }
          for (let i = 0; i < 6; i++) {
            add({
              id: 'sleeper' + i,
              name: 'A Kaji',
              look: i % 2 ? 'kajiGuard' : 'kajiGuard2',
              x: 1420 + (i % 2) * 20,
              y: 700 + i * 34,
              ang: Math.PI,
              ghost: true,
              pose: 'lie',
            });
          }
        } else {
          for (let i = 0; i < 6; i++) {
            add({
              id: 'av' + i,
              name: "One of Pridon's men",
              look: 'pridonMan',
              x: 300 - i * 40,
              y: 800 + (i % 2) * 30,
              ang: 0,
              mounted: true,
              ghost: true,
            });
          }
          for (let i = 0; i < 6; i++) {
            add({
              id: 'wg' + i,
              name: 'A Kaji guard',
              look: i % 2 ? 'kajiGuard' : 'kajiGuard2',
              x: 1420,
              y: 700 + i * 40,
              ang: Math.PI,
              ghost: true,
            });
          }
        }
      }
    },
    trigger(flags, key, near) {
      if (key === 'reedsSummer') {
        if (flags.revived) followers(['tariel']);
        if (!flags.pantherDone && near(PANTHER[0], PANTHER[1], 200)) return scenePanther;
        const ln = World.npc('lion');
        if (ln && ln.prowl && !flags.lionDone) prowl(ln);
        if (
          !flags.lionDone &&
          ln &&
          Math.hypot(World.player.x - ln.x, World.player.y - ln.y) < 110
        ) {
          return sceneLion;
        }
        if (flags.pantherDone && !flags.atFord && near(FORD[0], FORD[1], 120)) return sceneFord;
        if (flags.atFord && !flags.metTariel && near(TAR[0], TAR[1], 160)) return sceneMeet;
        if (flags.gotBlood && !flags.revived && near(TAR[0], TAR[1], 100)) return sceneRevive;
        if (flags.revived && !flags.atCave && near(CAVE[0], CAVE[1] + 40, 120)) return sceneCave;
      } else if (key === 'pastures') {
        if (!flags.herding) followers(['tariel', 'asmat']);
        if (!flags.herdSeen && near(1000, 780, 200)) return sceneHerdIdea;
        if (flags.herding && !flags.herdDone) {
          herdUpdate();
          if (herdCount() >= HERD_GOAL) return sceneAlarm;
        }
      } else if (key === 'kajetiNight') {
        if (World.spotted) return sceneSeen;
        noteSafeSpot();
        // the council meets as soon as the last point is scouted: the walk back to the camp is told in the scene
        if (SCOUT.every(s => flags[s.id]) && !flags.councilDone) return sceneCouncil;
      } else if (key === 'kajetiDawn') {
        followers(['av0', 'av1', 'av2', 'av3', 'av4', 'av5']);
        const player = World.player;
        if (
          !flags.spurred &&
          player.x > 520 &&
          player.x < SPUR_X &&
          Math.hypot(player.vx, player.vy) > 250
        ) {
          return sceneEasy;
        }
        if (!flags.spurred && player.x >= SPUR_X) return sceneSpur;
        if (flags.spurred && !flags.atGate && near(WGATE[0], WGATE[1], 110)) return sceneStorm;
      }
      return null;
    },
    objective(flags, k) {
      const target = (text, x, y) => ({ text, x, y });
      if (k === 'reedsSummer') {
        if (!flags.pantherDone) return target('Ride east toward the caves', PANTHER[0], PANTHER[1]);
        if (!flags.atFord) return target('Ride east toward the caves', FORD[0], FORD[1]);
        if (!flags.metTariel) {
          return target('Ride along the edge of the reeds and call his name', TAR[0], TAR[1]);
        }
        if (!flags.gotBlood) return target('Find water in the reeds, quickly', BLOOD[0], BLOOD[1]);
        if (!flags.revived) return target('Back to Tariel', TAR[0], TAR[1]);
        return target('Ride home with Tariel to the caves', CAVE[0], CAVE[1] + 40);
      } else if (k === 'pastures') {
        if (!flags.herdSeen) return target("Ride on toward Pridon's city", 1000, 780);
        if (!flags.herdDone) {
          return target(
            `Drive the herd north into the glen (${herdCount()}/${HERD_GOAL})`,
            GLEN[0],
            GLEN[1],
          );
        }
      } else if (k === 'kajetiNight') {
        const n = SCOUT.filter(s => flags[s.id]).length;
        if (n < SCOUT.length) {
          const next = SCOUT.find(q => !flags[q.id]);
          return target(`Scout the walls unseen (${n}/${SCOUT.length})`, next.x, next.y);
        }
        return target('Go back to the others in the trees', NIGHT_START_X, 800);
      } else if (k === 'kajetiDawn') {
        if (!flags.spurred) {
          return target('Ride for the west gate at a walk, like travellers', SPUR_X, 800);
        }
        return target('Gallop for the gate!', WGATE[0], WGATE[1]);
      }
      return null;
    },
    side(flags, k) {
      if (k !== 'reedsSummer' || flags.revived) return null;
      if (!flags.verseDone) return { text: 'Optional: the first rose', x: ROSE[0], y: ROSE[1] };
      if (!flags.lionDone) {
        const n = World.npc('lion');
        return {
          text: 'Optional: a lion in the thickets',
          x: n ? n.x : LION[0],
          y: n ? n.y : LION[1],
        };
      }
      return null;
    },
  };

  return { REGIONS, DUELS, CHAPTER };
});
