import { drawCurtain } from './art.js';
import { GROUND, Music, TAU, lerp, sfx } from '../../engine/core.js';
import {
  Chapters,
  Story,
  act,
  card,
  choose,
  duel,
  fade,
  focusOn,
  ledger,
  narrate,
  prepareRegion,
  say,
  shairi,
  stageWalk,
  wait,
  walk,
  walkAll,
} from '../../engine/script.js';
import { Fade, PORTRAIT, Stage, Toast } from '../../engine/ui.js';
import { World } from '../../engine/world.js';
/* Chapter 2: Tariel's Tale. Tariel tells Avtandil his story by the cave fire, and you play it as the young Tariel:
   the palace gardens of India, the war in Khataeti, the Khwarazmian camp by night, and the coast of Mulghazanzar.
   All dialogue is original English that paraphrases Rustaveli; it does not quote any translation. */

/* The whole chapter lives inside this function, so its scenes and tables do not clash with the other chapters'.
   The engine loads one chapter at a time (Chapters.load), which makes its REGIONS, DUELS and CHAPTER the live ones. */
Chapters.define(2, () => {
  /* ---------- regions ---------- */
  const INDIA_PAL = {
    grass: ['#5f8a3a', '#6f9a44', '#4e7630'],
    light: '#9cc060',
    dark: '#355a24',
    path: '#d8b48a',
    pathDark: '#a07850',
    water: '#3f7f8f',
    waterLight: '#9fd0d8',
    bank: '#6a6a4a',
    shallow: '#7fa8a8',
    tree: ['#2f5a2a', '#4a7a34', '#8ab050'],
    trunk: '#4a3420',
    rock: '#8a8378',
    rockDark: '#5a5448',
    flowers: ['#f2a0b8', '#f8e080', '#ffffff', '#e86a4a'],
    wall: '#efe0c4',
    wallDark: '#d6b88c',
    trimCol: '#d9a441',
    dome: '#f2e8d8',
    palms: 0.55,
    tint: 'rgba(255,200,150,0.06)',
    leaf: '#f4a8c0',
    leafN: 18,
    wind: 0.4,
    mood: 'india',
  };
  const REGIONS = {
    garden: {
      w: 2400,
      h: 1500,
      seed: 31,
      spawn: [140, 760, 0],
      trees: 90,
      pal: INDIA_PAL,
      paths: [
        [
          [0, 760],
          [400, 760],
          [700, 620],
          [950, 470],
          [1200, 440],
        ],
        [
          [1200, 440],
          [1450, 450],
          [1560, 700],
          [1650, 950],
          [1760, 950],
        ],
        [
          [1760, 950],
          [1960, 950],
        ],
      ],
      cliffs: [
        {
          pts: [
            [1700, 890],
            [1700, 620],
            [2340, 620],
          ],
          w: 26,
          wall: true,
        },
        {
          pts: [
            [1700, 1010],
            [1700, 1300],
            [2340, 1300],
          ],
          w: 26,
          wall: true,
        },
      ],
      clear: [
        [1200, 430, 260],
        [140, 760, 150],
        [2020, 950, 200],
        [600, 1050, 120],
        [1200, 760, 120],
        [350, 900, 130],
        [1700, 950, 110],
      ],
      groves: [
        [2180, 720, 90, 5],
        [2180, 1180, 90, 5],
        [300, 300, 220, 14],
        [500, 1300, 240, 16],
        [1700, 320, 180, 10],
      ],
      props: [
        {
          type: 'building',
          x: 900,
          y: 60,
          w: 600,
          h: 270,
          domes: [
            [1200, 195, 95],
            [1010, 190, 48],
            [1390, 190, 48],
          ],
        },
        { type: 'pool', x: 1050, y: 505, w: 300, h: 70 },
        { type: 'fountain', x: 600, y: 1050 },
        { type: 'fountain', x: 1200, y: 760 },
        { type: 'pavilion', x: 2060, y: 950, col: '#c86a6a' },
        { type: 'flowers', x: 1900, y: 760, r: 90 },
        { type: 'flowers', x: 1900, y: 1150, r: 90 },
        { type: 'flowers', x: 900, y: 900, r: 120 },
        { type: 'flowers', x: 1400, y: 1100, r: 120 },
        { type: 'banner', x: 1110, y: 375, col: '#1f5e5a' },
        { type: 'banner', x: 1290, y: 375, col: '#1f5e5a' },
      ],
    },
    khataeti: {
      w: 2800,
      h: 1700,
      seed: 47,
      spawn: [260, 850, 0],
      trees: 50,
      pal: {
        grass: ['#a8955a', '#b8a466', '#94824a'],
        light: '#d0bc80',
        dark: '#6a5a34',
        path: '#c8a878',
        pathDark: '#8a6a44',
        water: '#4a6a78',
        waterLight: '#9ab8c0',
        bank: '#6a5a3a',
        shallow: '#7a9aa0',
        tree: ['#4a5a2a', '#6a7a3a', '#a0a050'],
        trunk: '#3a2a1c',
        rock: '#9a8a70',
        rockDark: '#5a4c3a',
        flowers: null,
        tint: 'rgba(255,200,120,0.08)',
        leaf: '#d8c49a',
        leafN: 30,
        wind: 1.2,
        mood: 'war',
      },
      paths: [
        [
          [0, 850],
          [600, 850],
          [1000, 860],
          [1300, 860],
          [1700, 830],
          [2100, 760],
          [2400, 720],
          [2800, 700],
        ],
        [
          [1360, 870],
          [1450, 1100],
          [1640, 1290],
        ],
      ],
      water: [
        {
          pts: [
            [1300, -40],
            [1260, 400],
            [1320, 860],
            [1280, 1300],
            [1340, 1740],
          ],
          w: 90,
          fords: [[1316, 860, 72]],
        },
      ],
      clear: [
        [400, 850, 330],
        [1850, 820, 140],
        [2500, 720, 260],
        [1650, 1310, 180],
        [1316, 860, 100],
        [2300, 725, 140],
      ],
      groves: [
        [1850, 560, 210, 26],
        [1850, 1100, 210, 26],
        [700, 300, 260, 12],
        [2300, 1350, 260, 14],
      ],
      props: [
        { type: 'tent', x: 350, y: 620, col: '#1f5e5a' },
        { type: 'tent', x: 520, y: 600, col: '#8e2b22' },
        { type: 'tent', x: 330, y: 1080, col: '#8e2b22' },
        { type: 'tent', x: 500, y: 1110, col: '#1f5e5a' },
        { type: 'tent', x: 680, y: 640, col: '#1f5e5a' },
        { type: 'tent', x: 680, y: 1060, col: '#8e2b22' },
        { type: 'banner', x: 560, y: 770, col: '#1f5e5a' },
        { type: 'banner', x: 560, y: 935, col: '#1f5e5a' },
        { type: 'banner', x: 300, y: 770, col: '#8e2b22' },
        { type: 'banner', x: 300, y: 935, col: '#8e2b22' },
        { type: 'fire', x: 440, y: 720 },
        { type: 'tent', x: 2560, y: 560, col: '#3a4a5a' },
        { type: 'tent', x: 2660, y: 860, col: '#3a4a5a' },
        { type: 'tent', x: 2470, y: 950, col: '#3a4a5a' },
        { type: 'banner', x: 2440, y: 640, col: '#3a4a5a' },
        { type: 'banner', x: 2440, y: 800, col: '#3a4a5a' },
        { type: 'tent', x: 1590, y: 1240, col: '#8a6a44' },
        { type: 'tent', x: 1730, y: 1340, col: '#8a6a44' },
        { type: 'tent', x: 1560, y: 1390, col: '#8a6a44' },
        { type: 'fire', x: 1660, y: 1300 },
        { type: 'rock', x: 1000, y: 1200, r: 24 },
        { type: 'rock', x: 2100, y: 300, r: 30 },
        { type: 'rocks', x: 900, y: 400, r: 70, n: 4 },
      ],
    },
    tents: {
      w: 1800,
      h: 1300,
      seed: 61,
      spawn: [650, 1000, -0.7], // the camp's south-west corner was a long empty walk from the first guard
      trees: 26,
      onFoot: true,
      watched: true, // guards on their rounds (see WATCHED_FOOT_SCALE in view3d/walking.js)
      pal: {
        grass: ['#3a4a3a', '#44544a', '#323f35'],
        light: '#5a6a5a',
        dark: '#202a22',
        path: '#7a7058',
        pathDark: '#4a4436',
        water: '#2a3a4a',
        waterLight: '#5a6a7a',
        bank: '#2a2a2a',
        shallow: '#3a4a5a',
        tree: ['#1a2a22', '#24382c', '#3a5040'],
        trunk: '#1a120c',
        rock: '#5a5a60',
        rockDark: '#3a3a40',
        flowers: null,
        palms: 0.3,
        tint: 'rgba(30,50,120,0.10)',
        night: 'rgba(6,10,30,0.8)',
        leaf: '#5a6a5a',
        leafN: 0,
        wind: 0.3,
        mood: 'night',
      },
      paths: [
        [
          [0, 1180],
          [500, 1000],
          [900, 800],
          [1300, 520],
          [1450, 420],
        ],
        [
          [200, 500],
          [900, 800],
          [1600, 1100],
        ],
      ],
      clear: [
        [900, 800, 210],
        [1450, 330, 230],
        [130, 1180, 150],
        [500, 1000, 120],
        [650, 1000, 100],
        [1300, 560, 120],
      ],
      props: [
        { type: 'bigtent', x: 1450, y: 300, col: '#2f6a4a' },
        { type: 'tent', x: 380, y: 780, col: '#2f6a4a' },
        { type: 'tent', x: 610, y: 600, col: '#6a5a3a' },
        { type: 'tent', x: 760, y: 1080, col: '#2f6a4a' },
        { type: 'tent', x: 1080, y: 600, col: '#6a5a3a' },
        { type: 'tent', x: 1100, y: 1000, col: '#2f6a4a' },
        { type: 'tent', x: 700, y: 360, col: '#2f6a4a' },
        { type: 'tent', x: 1360, y: 820, col: '#6a5a3a' },
        { type: 'tent', x: 1620, y: 640, col: '#2f6a4a' },
        { type: 'tent', x: 300, y: 450, col: '#6a5a3a' },
        { type: 'tent', x: 1020, y: 250, col: '#2f6a4a' },
        { type: 'tent', x: 380, y: 1060, col: '#6a5a3a' },
        { type: 'lantern', x: 520, y: 900 },
        { type: 'lantern', x: 960, y: 700 },
        { type: 'lantern', x: 1250, y: 610 },
        { type: 'lantern', x: 1370, y: 430 },
        { type: 'lantern', x: 1530, y: 430 },
        { type: 'lantern', x: 820, y: 500 },
        { type: 'lantern', x: 1220, y: 920 },
        { type: 'lantern', x: 880, y: 205 },
        { type: 'fire', x: 750, y: 830 },
        { type: 'fire', x: 1250, y: 720 },
      ],
    },
    coast: {
      w: 2600,
      h: 1600,
      seed: 73,
      spawn: [150, 450, 0],
      trees: 90,
      pal: {
        grass: ['#7a8a4a', '#8a9a54', '#6a7a3e'],
        light: '#a8b870',
        dark: '#4a5a2a',
        path: '#c8b080',
        pathDark: '#8a7450',
        sand: '#e0c896',
        sandDark: '#b89a6a',
        water: '#3a5a7a',
        waterLight: '#8ab0c8',
        bank: '#c8a878',
        shallow: '#7aa0b0',
        tree: ['#2a4a2a', '#3a5a34', '#6a8a4a'],
        trunk: '#3a2a1c',
        rock: '#8a8078',
        rockDark: '#5a524a',
        flowers: null,
        palms: 0.25,
        tint: 'rgba(255,140,90,0.10)',
        leaf: '#f0d8b0',
        leafN: 10,
        wind: 0.9,
        mood: 'sea',
      },
      sand: [
        {
          pts: [
            [-100, 1150],
            [600, 1110],
            [1400, 1150],
            [2000, 1100],
            [2700, 1130],
          ],
          w: 150,
        },
      ],
      water: [
        {
          pts: [
            [-300, 1560],
            [600, 1480],
            [1400, 1520],
            [2000, 1470],
            [2900, 1500],
          ],
          w: 560,
        },
      ],
      paths: [
        [
          [0, 450],
          [500, 480],
          [900, 600],
          [1250, 650],
          [1700, 600],
          [2100, 560],
          [2500, 500],
        ],
        [
          [1250, 650],
          [1300, 900],
          [1100, 1060],
        ],
        [
          [2100, 560],
          [2200, 850],
          [2250, 1040],
        ],
      ],
      clear: [
        [150, 450, 140],
        [1200, 700, 160],
        [1950, 430, 200],
        [900, 1110, 150],
        [2250, 1100, 170],
      ],
      groves: [
        [600, 800, 250, 20],
        [1600, 900, 220, 16],
        [2400, 800, 200, 14],
        [900, 200, 220, 14],
      ],
      props: [
        { type: 'tent', x: 2000, y: 360, col: '#6a4a2a' },
        { type: 'tent', x: 2110, y: 300, col: '#6a4a2a' },
        { type: 'fire', x: 2050, y: 450 },
        { type: 'vista', x: 900, y: 1120 },
        { type: 'vista', x: 2250, y: 1120 },
        { type: 'rocks', x: 2360, y: 1150, r: 60, n: 5 },
        { type: 'boat', x: 1600, y: 1130, a: 0.3, col: '#5a3a24' },
        { type: 'rock', x: 1500, y: 300, r: 26 },
      ],
    },
  };

  /* ---------- duels ---------- */
  /* Chapter 2 foes are warier than Chapter 1's. They sometimes counter a careless cut (read; likelier while their
   guard is fresh), a light blow that has glinted no longer flinches when cut (trade), and the openings after a
   parry or a guard break are shorter. Balance-tested with tools/duelsim.js. */
  const WARY = { trade: true, parriedT: 0.8, brokenT: 1.2 };
  const DUELS = [
    {
      num: 'I',
      title: 'The Khatavian Vanguard',
      where: 'The woods on the Khataeti road',
      theme: 'steppe',
      lesson:
        'He punishes careless cuts. Parry the gold glint with {L}, then strike while he reels.',
      spareLine: 'He throws down his sword and runs for the trees.',
      foe: {
        name: 'Khatavian captain',
        look: 'khatavian',
        hp: 130,
        comp: 90,
        scale: 1.02,
        ai: {
          ...WARY,
          read: 0.4,
          wind: [0.45, 0.6],
          heavyChance: 0,
          combo: 1,
          comboChance: 0.5,
          think: [0.65, 1.0],
          aggro: 0.62,
          switch: 0.35,
          dmg: 12,
          reach: 130,
          speed: 155,
          compRegen: 5,
        },
      },
    },
    {
      num: 'II',
      title: 'Ramaz, King of Khataeti',
      where: "Before Ramaz's camp",
      theme: 'steppe',
      lesson: 'A red glint cannot be blocked. Dodge back with {Space}, then punish the opening.',
      noMercy: true,
      endLine: 'King Ramaz falls from his saddle. You bind his hands: he will go to India alive.',
      foe: {
        name: 'King Ramaz',
        look: 'ramaz',
        hp: 190,
        comp: 120,
        scale: 1.1,
        ai: {
          ...WARY,
          read: 0.45,
          wind: [0.42, 0.62],
          heavyWind: [0.6, 0.82],
          heavyChance: 0.3,
          combo: 2,
          comboChance: 0.45,
          think: [0.55, 0.9],
          aggro: 0.7,
          switch: 0.4,
          dmg: 13,
          heavyDmg: 26,
          reach: 140,
          speed: 160,
          compRegen: 6,
        },
      },
    },
    {
      num: 'III',
      title: "The Bridegroom's Tent",
      where: 'The Khwarazmian camp, at night',
      theme: 'night',
      bg: 'campNight',
      noMercy: true,
      lesson: 'He is quick. Parry his flurries, and strike when his guard breaks.',
      endLine: 'The guard falls without a cry. The camp still sleeps.',
      foe: {
        name: 'Khwarazmian guard',
        look: 'kguard',
        hp: 160,
        comp: 100,
        scale: 1.0,
        ai: {
          ...WARY,
          read: 0.5,
          comboMul: 0.8,
          wind: [0.4, 0.55],
          heavyWind: [0.6, 0.8],
          heavyChance: 0.15,
          combo: 2,
          comboChance: 0.55,
          think: [0.5, 0.85],
          aggro: 0.75,
          switch: 0.45,
          dmg: 12,
          heavyDmg: 22,
          reach: 132,
          speed: 175,
          compRegen: 6,
        },
      },
    },
    {
      num: 'IV',
      title: "Pridon's Kinsmen",
      where: 'The coast of Mulghazanzar',
      theme: 'sea',
      bg: 'shore',
      lesson: 'All of it now: read his guard, parry the gold, dodge the red, punish.',
      kneelLine: "The cousins' champion kneels on the sand.",
      spareLine: 'He throws down his sword and walks away down the beach.',
      foe: {
        name: "Cousins' champion",
        look: 'kinsman',
        hp: 190,
        comp: 115,
        scale: 1.08,
        ai: {
          ...WARY,
          read: 0.5,
          comboMul: 0.8,
          wind: [0.4, 0.6],
          heavyWind: [0.6, 0.85],
          heavyChance: 0.28,
          combo: 2,
          comboChance: 0.5,
          think: [0.55, 0.9],
          aggro: 0.72,
          switch: 0.42,
          dmg: 13,
          heavyDmg: 24,
          reach: 138,
          speed: 165,
          compRegen: 6,
        },
      },
    },
  ];

  /* ---------- the verse ---------- */
  const VERSE = {
    title: 'A shairi on the empty shore',
    sub: 'Four long lines, one rhyme. Choose the lines that keep it.',
    lines: [
      'I asked the waves where she had gone; they would not answer me.',
      'I asked the gulls, I asked the wind, I asked the open sea;',
    ],
    slots: [
      {
        options: [
          "the sand is wet, my boots are full, I think I'll go to bed;",
          'the sun went down without a word and left the dark to me,',
          'and all the fishing boats were gone, they sailed away at noon;',
        ],
        correct: 1,
      },
      {
        options: [
          'the tide is high, the tide is low, the fish are in the net.',
          'I need a horse, I need some bread, I need a better plan.',
          'but hope, once given, keeps its word, and will not set me free.',
        ],
        correct: 2,
      },
    ],
    reward: 'Grief put into words weighs a little less: +15 max health in every duel from now on.',
  };

  /* small stage helpers for this chapter */
  const curtainTo = (v, s = 1.4) => ({
    start() {
      this.from = Stage.curtain == null ? 0 : Stage.curtain;
      this.t = 0;
    },
    update(dt) {
      this.t += dt;
      Stage.curtain = lerp(this.from, v, Math.min(1, this.t / s));
      return this.t >= s;
    },
  });
  const faceTo = (id, dir) =>
    act(() => {
      Stage.actor(id).facing = dir;
    });
  function* afterMercy(result, spared, finished) {
    yield ledger('deed', result && result.mercy === 'spare' ? spared : finished);
  }

  /* ---------- the frame: the cave, by night ---------- */
  function* sceneIntro() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      PORTRAIT.Tariel = 'tariel';
      PORTRAIT.Asmat = 'asmat';
      Stage.open(
        'caveNight',
        [
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 330, facing: 1 },
          { id: 'asm', name: 'Asmat', look: 'asmat', x: 1000, facing: -1 },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 700, facing: -1, state: 'grief' },
        ],
        { fire: [520, GROUND + 8] },
      );
      Music.set('sad');
    });
    yield card(
      [
        {
          small: "Tiger's Skin",
          title: "Chapter 2: Tariel's Tale",
          sub: "After Shota Rustaveli's The Knight in the Panther's Skin",
        },
      ],
      null,
    );
    yield fade(0, 1);
    yield say(
      'Tariel',
      'You have searched nearly three years for me, Avtandil. Then you have earned the story. Listen.',
    );
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield prepareRegion('garden');
    yield card(
      [
        'India was seven kingdoms. Parsadan, the great king, ruled six. My father, Saridan, ruled the seventh, and he gave it to Parsadan freely, and served him as a brother.',
        "Parsadan had no children then, so he raised me as his own son. Later a daughter was born to him: Nestan-Darejan. She was brought up in a tower by the king's sister Davar, and no man was let near her.",
        "When I was fifteen my father died. I mourned him a year in the dark. Then the king called me out of mourning and made me Amirbar, commander of India, in my father's place.",
        'One day the king and I came home from the hunt...',
      ],
      'indiaCity',
    );
    yield act(() => {
      PORTRAIT.Tariel = 'tarielYoung';
      PORTRAIT.Asmat = 'asmatYoung';
      Story.flag('introDone');
      Story.enterRegion('garden');
    });
    yield fade(0, 1.2);
    yield narrate(
      'India, years ago. You are Tariel. Ride with WASD or the arrow keys, and hold Shift to gallop. The gold star points to what comes next.',
    );
  }

  /* ---------- the palace gardens ---------- */
  function* talkParsadan() {
    if (!Story.has('talkedKing')) {
      yield say(
        'King Parsadan',
        'Tariel! My son. The huntsmen say you brought down more game today than the rest of them together.',
      );
      yield say('Tariel', 'The falcons flew well, my king. I only followed them.');
      yield say(
        'King Parsadan',
        'Modest, too. Come, let us go and see my daughter. Bring some of those wood-partridges for her.',
      );
      yield say(
        'King Parsadan',
        'Her garden is east of the palace, behind the white wall. Ride ahead to the gate; I will follow. Asmat, her maid, keeps the door.',
      );
      yield act(() => Story.flag('talkedKing'));
    } else {
      yield say('King Parsadan', 'Go on, to the garden. Asmat is waiting at the gate.');
    }
  }
  const COURT_LINES = [
    ['Courtier', 'The king has been in fine spirits since the princess was named his heir.'],
    [
      'Courtier',
      'Have you seen the princess, my lord? No? Nobody has. They say she is as bright as the sun, and kept behind curtains like it.',
    ],
    ['Huntsman', 'A fine day, my lord. The falcons have not flown like that in years.'],
    ['Huntsman', 'I will take the horses to the stables when you are done, my lord.'],
  ];
  function* talkPoor() {
    if (Story.has('poorMet')) {
      yield say('A beggar', 'God keep you, my lord.');
      return;
    }
    yield say(
      'A beggar',
      'My lord, forgive us. We have not eaten since yesterday, and the smell of your hunt is more than we can bear.',
    );
    const choice = yield choose('Tariel', "Your horses are loaded with the day's game.", [
      'Give them half of the hunt.',
      'Tell them to ask at the palace kitchens.',
    ]);
    if (choice === 0) {
      yield say(
        'A beggar',
        'Half! My lord, that will feed the whole street. What you give away is yours forever.',
      );
      yield act(() => {
        Story.state.maxHp += 10;
        Story.ledgerAdd(
          'deed',
          'Gave half of the hunt to the hungry at the palace gate. (+10 max health)',
        );
      });
    } else {
      yield say('A beggar', 'The kitchens... yes, my lord. Thank you.');
      yield ledger('deed', 'Sent the hungry at the palace gate to the kitchens.');
    }
    yield act(() => Story.flag('poorMet'));
  }
  function* sceneGateClosed() {
    yield say(
      'Asmat',
      "Forgive me, my lord, but this is the princess's garden. No one comes in without the king's word.",
    );
    yield walk('player', 1580, 940, 160);
  }
  function* scenePavilion() {
    yield fade(1, 0.6);
    yield act(() => {
      Stage.curtain = 0;
      Stage.open(
        'garden',
        [
          { id: 'tar', name: 'Tariel', look: 'tarielYoung', x: 260, facing: 1 },
          { id: 'asm', name: 'Asmat', look: 'asmatYoung', x: 600, facing: -1 },
          { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 1050, facing: -1 },
        ],
        { overlay: drawCurtain, scenery: ['nestanCurtain'], leaves: 10, leafCol: '#f4a8c0' },
      );
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield narrate(
      "Nestan-Darejan's garden. Birds sang sweeter than sirens, and fountains of rose-water played. Her door was hung with curtains of cloth of gold.",
    );
    yield narrate(
      'The king went in through the curtain. He let no one see his daughter, so I stood outside. I heard voices, and then the king told Asmat to take the partridges from the Amirbar.',
    );
    yield say(
      'Asmat',
      'My lord Tariel. The king says I am to take the partridges in to the princess.',
    );
    yield faceTo('asm', 1);
    yield stageWalk('asm', 820);
    yield wait(0.4);
    yield curtainTo(1, 1.6);
    yield act(() => {
      Stage.actor('tar').base = 'heart';
    });
    yield narrate(
      'Asmat drew back the curtain, and I saw her. A spear went through my mind and my heart. I have tried for years to tell what I felt. I cannot.',
    );
    yield say('Nestan-Darejan', '...');
    yield act(() => {
      Stage.actor('tar').base = 'kneel';
      sfx('lose');
    });
    yield narrate('My heart left my body. The ground rose up to meet me, and the world went dark.');
    yield fade(1, 1.4);
    yield act(() => {
      Stage.close();
      Story.flag('gardenSeen');
    });
    yield card(
      [
        'When I woke, I was lying in a great chamber of the palace. The king and queen wept over me, and mullahs read the Koran around my bed, sure that a demon had struck me.',
        'For three days I was neither alive nor dead. The physicians could find no sickness; they bled my arm, and I let them, so that no one would guess the truth. When I could stand, I went home, and hid my grief at feasts.',
      ],
      null,
    );
    yield* sceneLetter();
  }
  function* sceneLetter() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Stage.open('chamber', [
        { id: 'tar', name: 'Tariel', look: 'tarielYoung', x: 420, facing: 1, state: 'grief' },
        { id: 'asm', name: 'Asmat', look: 'asmatYoung', x: 1350, facing: -1 },
      ]);
      Music.set('sad');
    });
    yield fade(0, 0.8);
    yield narrate(
      'One evening, as I sat feasting with my friends, my steward whispered that a veiled woman was asking for the Amirbar. I had her brought to my chamber.',
    );
    yield stageWalk('asm', 780);
    yield say(
      'Asmat',
      'My lord. I come at the command of one who is too shy to come herself. Do not think what you are thinking; this letter will tell you who sent me.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'stand';
    });
    yield narrate('The letter was in her own hand.');
    yield narrate(
      '"Lion, do not let your wound be seen. I am yours. But fainting and dying: what kind of love is that? Better to show your beloved a hero\'s deeds."',
    );
    yield narrate(
      '"The Khatavians are our tributaries, and their insolence can no longer be borne. I wanted you for my husband before this. Go, fight the Khatavians, and weep no more. See: I have turned your darkness into dawn."',
    );
    const choice = yield choose('Tariel', 'What will you send back to her?', [
      '"Tell her she has raised me from the dead. I will faint no more, and I will shirk no service."',
      '"Tell her that her letter cured me better than every physician in India."',
    ]);
    if (choice === 0) {
      yield say('Asmat', 'That is the answer she hoped for.');
    } else {
      yield say(
        'Asmat',
        'She will laugh at that, my lord. And then she will read it again, when she thinks no one is looking.',
      );
    }
    yield say(
      'Asmat',
      'She asks one more thing. Let everyone think it is me you are courting, when I come to you. Then no one will guess.',
    );
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield prepareRegion('khataeti');
    yield card(
      [
        'I wrote to Ramaz, king of the Khatavians, bidding him come and submit to India. His answer came back proud: "Who is your king, to be lord over me? I will read no more of your letters."',
        'I called up the armies of India. They filled the plains and the hills. On the eve of the march, Asmat sent for me: the princess would see me.',
      ],
      null,
    );
    yield* sceneOath();
    yield card(
      [
        'In the morning the trumpets sounded, and I led the armies of India out, toward the borders of Khataeti.',
      ],
      'steppe',
    );
    yield act(() => {
      Story.flag('letterRead');
      Story.enterRegion('khataeti');
    });
    yield fade(0, 1);
    yield narrate(
      'The borders of Khataeti. Your army is camped by the road. The gold star shows the way; the white feather marks something you may do if you wish.',
    );
  }

  /* ---------- the war in Khataeti ---------- */
  function* talkCaptain() {
    const flags = Story.state.flags;
    if (!flags.envoysMet) {
      yield say(
        'Captain',
        'My lord! Envoys from King Ramaz are waiting by the road, with gifts. They say they bring his surrender.',
      );
    } else if (!flags.ambushDone) {
      yield say(
        'Captain',
        'East along the road, my lord, past the river. I do not like the look of those woods.',
      );
    } else {
      yield say('Captain', 'The men will follow you anywhere now, my lord.');
    }
  }
  const SOLDIER_LINES = [
    'They say the Khatavians fight like wolves. We fight like lions, so that is all right.',
    'Three days of marching and not one fight yet. My sword is getting bored.',
    'The commander was sick in bed a week ago. Look at him now. Love is a strange medicine.',
  ];
  function* talkEnvoys() {
    yield say(
      'Khatavian envoy',
      'Great Tariel. King Ramaz sends you these gifts, and begs you: do not destroy us. We have sinned against you, and we repent.',
    );
    yield say(
      'Khatavian envoy',
      'We will give you our castles and our cities, ourselves and our children. Only do not bring your armies into our land. Come with a few knights, and the king will meet you himself.',
    );
    yield say(
      'Captain',
      'My lord, your viziers say: you are young, and the Khatavians are treacherous; we have seen it before. Take your bravest knights, but let the army follow close behind.',
    );
    const choice = yield choose(
      'Tariel',
      'A king who answered your letter with insults now surrenders without a blow?',
      [
        'Take three hundred knights, and have the army follow close behind.',
        'Take three hundred knights, and leave the army in camp.',
      ],
    );
    yield say('Tariel', 'Tell your king I will come.');
    yield act(() => {
      if (choice === 0) Story.flag('armyFollows');
      Story.flag('envoysMet');
    });
    yield walkAll([
      ['env0', 1000, 860, 200],
      ['env1', 1000, 830, 200],
    ]);
    yield walkAll([
      ['env0', 1700, 830, 240],
      ['env1', 1700, 800, 240],
    ]);
    yield act(() => {
      World.npc('env0').visible = false;
      World.npc('env1').visible = false;
    });
  }
  function* sceneTurnBack() {
    yield say(
      'Captain',
      'My lord! Wait! The envoys from King Ramaz are back at the camp. Will you not hear them first?',
    );
    yield walk('player', 1130, 860, 180);
  }
  function* sceneAmbush() {
    const army = Story.has('armyFollows');
    const kh = () => World.npcs.filter(npc => npc.id.startsWith('kh'));
    yield act(() => {
      const scout = World.npc('scout');
      scout.visible = true;
      scout.x = 2000;
      scout.y = 790;
    });
    yield walk('scout', 1840, 820, 260);
    yield say(
      'Khatavian messenger',
      'My lord, a word in secret. Your father raised me for a time when I was young, and I cannot forget that debt. I could not bear to see you lying dead.',
    );
    yield say(
      'Khatavian messenger',
      'Ramaz means treachery. Thirty thousand men lie hidden in these woods, and a hundred thousand more beyond. He will come to meet you smiling, with armour under his robes, and they will close on you from every side.',
    );
    yield say(
      'Tariel',
      'If I live, I will repay you as you wish. Go back to your comrades, so they suspect nothing.',
    );
    if (army) {
      yield narrate(
        'I told no one, but I sent riders back to my army: "Come quickly, over mountain and hill." Then I ordered my three hundred into their armour.',
      );
    } else {
      yield narrate(
        'My army was days behind me in camp. I sent riders back for it, and ordered my three hundred into their armour. We would have to hold until it came.',
      );
      yield ledger(
        'deed',
        "Left the army in camp against the viziers' counsel, and had to hold Ramaz's ambush with three hundred.",
      );
    }
    yield act(() => {
      kh().forEach(n => {
        n.visible = true;
      });
      sfx('warn');
    });
    yield narrate(
      'The Khatavians saw our armour and knew their trap was found. They came out of the woods on both sides of the road.',
    );
    yield focusOn(1850, 820, 'captain');
    yield say(
      'Khatavian captain',
      'The great Tariel, with a handful of men! Ramaz will pay his weight in gold for your head.',
    );
    yield focusOn(null);
    const result = yield duel(0, { hpFrac: army ? 1 : 0.7 });
    yield* afterMercy(
      result,
      'Spared the Khatavian captain in the woods.',
      'Showed no mercy to the Khatavian captain.',
    );
    yield act(() => {
      kh().forEach(n => {
        n.visible = false;
      });
      const scout = World.npc('scout');
      if (scout) scout.visible = false;
      Story.flag('ambushDone');
    });
    yield narrate(
      'I swooped on them like a falcon on partridges. Their two front squadrons broke, and the road east lay open, all the way to Ramaz.',
    );
  }
  function* sceneRamaz() {
    yield focusOn(2420, 720, 'ramaz');
    yield say(
      'King Ramaz',
      "You come to a king's welcome in armour, Tariel? We take your treachery ill.",
    );
    yield say(
      'Tariel',
      'I know what you planned for me in those woods, Ramaz. It will not happen. Come and fight me, as law and custom demand.',
    );
    yield say('King Ramaz', 'Then come, boy.');
    yield focusOn(null);
    yield duel(1);
    yield ledger('deed', 'Unhorsed King Ramaz and took him alive.');
    yield act(() => {
      for (const id of ['ramaz', 'rg0', 'rg1']) {
        const n = World.npc(id);
        if (n) n.visible = false;
      }
      Story.flag('ramazDone');
    });
    yield narrate(
      Story.has('armyFollows')
        ? 'At evening my army came up, beating its drums. The Khatavians fled, and we took their whole army prisoner, and killed none of them. I had cut my own arm with a sword; it seemed a scratch.'
        : 'At evening my army came up at last, having marched day and night. The Khatavians fled, and we took their whole army prisoner, and killed none of them. I had cut my own arm with a sword; it seemed a scratch.',
    );
    yield* sceneVictory();
  }
  function* talkElder() {
    if (Story.has('villageDone')) {
      yield say(
        'Village elder',
        'We will remember the Indian commander kindly. Not many armies leave a village standing.',
      );
      return;
    }
    yield say(
      'Village elder',
      'My lord, your soldiers are camped all around our village. We have nothing but the grain we saved for winter.',
    );
    yield say(
      'Village elder',
      'If they take it, we will starve before spring. I am asking you, not them.',
    );
    const choice = yield choose('Tariel', 'The elder waits, hat in his hands.', [
      'Forbid any plunder, and pay for whatever the army eats.',
      'An army must eat. Let them take what they need.',
    ]);
    if (choice === 0) {
      yield say(
        'Village elder',
        'Pay? An enemy army that pays? My lord... God keep you. God keep you.',
      );
      yield act(() => {
        Story.state.maxHp += 10;
        Story.ledgerAdd(
          'deed',
          "Forbade plunder in the Khatavian village and paid for the army's bread. (+10 max health)",
        );
      });
    } else {
      yield say('Village elder', '...As you say, my lord.');
      yield ledger('deed', "Let the army take the Khatavian village's winter grain.");
    }
    yield act(() => Story.flag('villageDone'));
  }
  function* sceneVictory() {
    yield fade(1, 1);
    yield prepareRegion('garden');
    yield card(
      [
        'Ramaz sent one of his lords to the castles, and the governors gave them up to me without a battle. I told the people not to fear; no one would be burned out.',
        "In Ramaz's treasury I found a veil and a mantle of a stuff no one could name, strong as tempered iron. I set them aside for her. For the king I loaded a thousand mules and camels.",
        'I came home to India with Ramaz my prisoner. The king bound up my wounded arm with his own hands. When he asked whether to pardon Ramaz, I said: "God forgives the sinner; be merciful to one whose strength is broken." He pardoned him, and sent him home under tribute.',
      ],
      'indiaCity',
    );
    yield act(() => {
      Story.flag('returned');
      Story.enterRegion('garden');
    });
    yield fade(0, 1);
  }

  /* ---------- home again: the oath in the garden, the council, and the bridegroom ---------- */
  /* three short scenes with a ride between each, back in the palace gardens */
  function* backToGarden(after) {
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      after();
      Story.populate();
      Music.set(REGIONS.garden.pal.mood);
    });
    yield fade(0, 0.8);
  }
  function* talkParsadanHome() {
    const flags = Story.state.flags;
    if (!flags.feastDone) {
      yield* sceneFeast();
    } else if (!flags.councilDone) {
      yield* sceneCouncil();
    } else {
      yield say(
        'King Parsadan',
        'The prince of Khwarazm arrives tomorrow. See that he is received with every honour, Tariel.',
      );
    }
  }
  function* talkAsmatHome() {
    const flags = Story.state.flags;
    if (!flags.feastDone) {
      yield say(
        'Asmat',
        'The king is holding a feast for you, my lord, and the queen will bring the princess. Go to him.',
      );
    } else if (!flags.councilDone) {
      yield say('Asmat', 'The king and queen have sent for you, my lord. Go to them.');
    } else {
      yield* sceneCharge();
    }
  }
  /* the oath in her tower, sworn on the eve of the war (stanzas 392-404) */
  function* sceneOath() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Stage.curtain = 1;
      Stage.open(
        'gardenDusk',
        [
          { id: 'tar', name: 'Tariel', look: 'tarielYoung', x: 380, facing: 1 },
          { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 900, facing: -1 },
          { id: 'asm', name: 'Asmat', look: 'asmatYoung', x: 1120, facing: -1 },
        ],
        { leaves: 14, leafCol: '#f4a8c0' },
      );
      Music.set('court');
    });
    yield fade(0, 1);
    yield narrate(
      'It was twilight. She sat within the curtain, dressed in green. She hid her face from me, and looked up only for a moment.',
    );
    yield stageWalk('tar', 620);
    yield say(
      'Nestan-Darejan',
      'Asmat, ask the Amirbar to sit. ... Last time I sent you away without a word, and you were hurt by it. A maiden must be modest before a man.',
    );
    yield say(
      'Nestan-Darejan',
      "But it is worse to say nothing and hide one's grief. What we have known of each other, now know it by firm promises. If I deceive you, may God turn me to earth.",
    );
    yield say(
      'Nestan-Darejan',
      'Go, attack the Khatavians. God give you the victory, and come back to me glad. Give me your whole heart, and take mine.',
    );
    const choice = yield choose('Tariel', 'A book of oaths lies open between you.', [
      '"Yours I shall be, until the earth covers my face."',
      '"No one living deserves what you give me. I swear on the book."',
    ]);
    yield act(() => {
      Stage.actor('tar').base = 'heart';
      Stage.actor('nes').base = 'heart';
    });
    yield say(
      'Tariel',
      choice === 0
        ? 'Yours I shall be, until the earth covers my face.'
        : 'No one living deserves what you give me. I swear it on the book.',
    );
    yield say(
      'Nestan-Darejan',
      'And I swear: if anyone but you ever pleases my heart, may God kill me.',
    );
    yield narrate(
      'We swore on the book of oaths, each to the other. I stayed a while, and we ate fruit and talked; then I rose to go, in tears.',
    );
    yield ledger('oath', 'To Nestan-Darejan, sworn on the book: to be hers alone, as she is his.');
    yield fade(1, 0.8);
    yield act(() => Stage.close());
  }
  /* home from the war: the feast, and the veil and the armlet (stanzas 458-490) */
  function* sceneFeast() {
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('indiaHall', [
        { id: 'tar', name: 'Tariel', look: 'tarielYoung', x: 330, facing: 1 },
        { id: 'par', name: 'King Parsadan', look: 'parsadan', x: 760, facing: -1 },
        { id: 'que', name: 'The queen', look: 'queen', x: 900, facing: -1 },
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 1060, facing: -1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield narrate(
      'That day the king had the queen bring Nestan-Darejan to the feast, so that she too could see me home from the war. I wore the Khatavian veils, and my wounded arm hung in a sling.',
    );
    yield say('The queen', 'My son! Come here. Henceforth, let no enemy dare to face you.');
    yield say(
      'King Parsadan',
      'Son Tariel, our enemies weep and we rejoice, thanks to you. We will not take off the robes you won; keep them. And take a hundred treasures from us besides.',
    );
    yield narrate(
      'She sat across from me. Now and then I looked at her in secret, and she at me. We said nothing else, all that long day, and it was enough.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open('chamber', [
        { id: 'tar', name: 'Tariel', look: 'tarielYoung', x: 420, facing: 1 },
        { id: 'asm', name: 'Asmat', look: 'asmatYoung', x: 1350, facing: -1 },
      ]);
    });
    yield fade(0, 0.8);
    yield narrate('That night, a veiled woman asked for me. I knew at once who it was.');
    yield stageWalk('asm', 780);
    yield say('Asmat', 'Today you saw each other, and were glad. She sends you this.');
    yield narrate(
      '"Fair you were, home from the battle. Henceforth weep no more. Veil me with the veils that were bound around you today. And bind this armlet on your arm, if you honour what is mine."',
    );
    const choice = yield choose('Tariel', 'You take the armlet, and bind it on your arm.', [
      'Send her the veil, and a mantle of the same strange stuff.',
      'Send her the veil, and write: "Do not leave me to faint again. Come!"',
    ]);
    yield say(
      'Asmat',
      choice === 0
        ? 'A mantle too? She will wear them both, my lord.'
        : 'I will give her both, my lord: the veil, and your words.',
    );
    yield ledger('deed', "Sent Nestan the veil from Ramaz's treasury, and wore her armlet.");
    yield* backToGarden(() => Story.flag('feastDone'));
    yield narrate('At dawn the next morning, the king and queen sent for me.');
  }
  function* sceneCouncil() {
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('indiaHall', [
        { id: 'tar', name: 'Tariel', look: 'tarielYoung', x: 400, facing: 1 },
        { id: 'par', name: 'King Parsadan', look: 'parsadan', x: 880, facing: -1 },
        { id: 'que', name: 'The queen', look: 'queen', x: 1020, facing: -1 },
      ]);
    });
    yield fade(0, 0.8);
    yield say(
      'King Parsadan',
      'God has brought old age upon us. We have no son, only a daughter, and we are reconciled to that. But we need a husband for her: someone to sit on our throne and guard the realm after us.',
    );
    yield say(
      'King Parsadan',
      'There is the Khwarazmshah. If he would give us his son for our daughter, there is none like him.',
    );
    yield say(
      'The queen',
      'The Khwarazmshah reigns with power. Who could be a better son-in-law for us than his son?',
    );
    yield narrate(
      'It was plain they had settled it beforehand. They glanced at each other, and chose their words with care. Nothing I could say would change it.',
    );
    const k = yield choose('Tariel', 'Every word of the oath in her tower is still warm.', [
      '"Whomever you choose will be glad of it. You yourselves know what is fitting."',
      'Bow your head, and say nothing to hinder them.',
    ]);
    if (k === 0) {
      yield say(
        'Tariel',
        'Whomever you choose will be glad of it. You yourselves know what is fitting.',
      );
    } else {
      yield narrate('I bowed my head, and said nothing. They took my silence for consent.');
    }
    yield say('King Parsadan', 'Then it is settled. We will send to Khwarazm.');
    yield narrate(
      'I became as earth and ashes. The day of my ruin had been fixed, and I had agreed to it.',
    );
    yield* backToGarden(() => Story.flag('councilDone'));
    yield narrate(
      "Envoys went to Khwarazm, and came back with gifts. Then one day, worn out from the ball game, I was resting when Asmat's slave brought a letter: the princess commanded me to come at once.",
    );
  }
  function* sceneCharge() {
    yield say(
      'Asmat',
      'She is waiting for you in her tower, my lord. ... Do not ask me why I have been crying. Follow me.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('chamber', [
        { id: 'tar', name: 'Tariel', look: 'tarielYoung', x: 420, facing: 1 },
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 860, facing: -1 },
        { id: 'asm', name: 'Asmat', look: 'asmatYoung', x: 1040, facing: -1 },
      ]);
      Music.set('tense');
    });
    yield fade(0, 0.8);
    yield narrate(
      'She crouched like a panther on the edge of a rock, her face flashing fury. Asmat seated me far from her.',
    );
    yield say(
      'Nestan-Darejan',
      "I wonder that you dare come here, breaker of oaths, faithless, forsworn! You sat in my father's council and gave your consent to the bridegroom from Khwarazm.",
    );
    yield say(
      'Nestan-Darejan',
      'While I live, you will never have me. Heaven will repay you for this.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'kneel';
    });
    yield narrate('The Koran lay open on its stand. I took it up, and swore on it.');
    yield say(
      'Tariel',
      'If I have broken my vow to you, may God strike me with a thunderbolt. They had chosen him before they called me; had I spoken against it I could not have stopped it. And India will not go to a stranger: I am the only heir of its kings left alive. It is mine, by right.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'stand';
    });
    yield say(
      'Nestan-Darejan',
      '...I do not believe you faithless. Listen, then. If you quarrel with my father, India will be laid waste. If you let the bridegroom marry me, we are parted forever. It shall not be said that foreigners rule in our court.',
    );
    const n = yield choose('Tariel', 'Your blood is up.', [
      '"When they come, I will cut down the whole Khwarazmian host!"',
      '"Tell me what you would have me do."',
    ]);
    if (n === 0) {
      yield say(
        'Tariel',
        'When they come, I will cut them down until there is nothing left of them!',
      );
      yield say(
        'Nestan-Darejan',
        'No. I cannot have you shed so much blood; how could a man bear the weight of so much innocent blood?',
      );
    } else {
      yield say('Tariel', 'Tell me what you would have me do.');
    }
    yield say(
      'Nestan-Darejan',
      'Kill the bridegroom, quietly, and no one else. Do not slaughter his armies like cattle.',
    );
    yield say(
      'Nestan-Darejan',
      'Then tell my father that India is yours, and that you will not see it go to strangers. Do not say that you want me; your deed will look the more just for it. In the end he will beg you, and I will give myself into your hands.',
    );
    yield ledger(
      'oath',
      'To Nestan-Darejan: to kill the Khwarazmian bridegroom, and spare his armies.',
    );
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield prepareRegion('tents');
    yield card(
      [
        'The bridegroom came with a host so great the fields could not hold it. The king had tents of red satin pitched for him on the maidan.',
        'That evening Asmat fetched me again. "Why are you standing there?" the princess said. "Are you deceiving me again?" I went out in anger. Was I such a coward that a woman had to drive me to it?',
        'I took a hundred of my men, and we passed through the city without anyone seeing us. At the edge of the Khwarazmian camp I left them, and went on alone.',
      ],
      'campNight',
    );
    yield act(() => {
      Story.flag('plotSworn');
      Story.enterRegion('tents');
    });
    yield fade(0, 1);
    yield narrate(
      "Reach the bridegroom's tent without being seen. Keep to the dark: lantern light lets the guards see you from further off, and they cannot see through a tent. Hold Shift to creep: you move slowly, but they see less far. If a guard grows suspicious, get out of his sight before he is sure.",
    );
  }
  /* The night camp remembers safe spots the player passes (dark, unseen, far from every guard, and nearer the
   door than the last one), so that being seen sends them back a little, not to the edge of the camp. */
  const DOOR = [1450, 392];
  /* Halfway to the door there is a fixed checkpoint: once the hero has passed it, being seen sends him back there at
     the furthest (not to the start), even when no calm spot was found nearer the door. */
  const CHECKPOINT = [970, 870, -0.7]; // dark, and out of every guard's round (checked over 15 minutes of rounds)
  const CHECKPOINT_REACH = 100; // map pixels
  let campCheckpointReached = false;
  let campSafe = [];
  let campSafeT = 0;
  function campSafeAt(x, y, calm = true) {
    if (World.isLit(x, y)) return false;
    return World.npcs.every(
      npc =>
        !npc.patrol ||
        (Math.hypot(npc.x - x, npc.y - y) > 250 && (!calm || (npc.alert || 0) < 0.05)),
    );
  }
  function noteSafeSpot() {
    if (World.t - campSafeT < 0.5) return;
    campSafeT = World.t;
    const player = World.player;
    const toDoor = Math.hypot(player.x - DOOR[0], player.y - DOOR[1]);
    const last = campSafe[campSafe.length - 1];
    const lastToDoor = last ? Math.hypot(last[0] - DOOR[0], last[1] - DOOR[1]) : Infinity;
    if (toDoor < lastToDoor - 140 && toDoor > 160 && campSafeAt(player.x, player.y)) {
      campSafe.push([player.x, player.y, player.ang]);
    }
    const toCheckpoint = Math.hypot(player.x - CHECKPOINT[0], player.y - CHECKPOINT[1]);
    if (!campCheckpointReached && toCheckpoint < CHECKPOINT_REACH) {
      campCheckpointReached = true;
      campSafe = [];
      Toast.show('Halfway', 'If they see you now, you slip back to here, not to the start.');
    }
  }
  function safeReturn() {
    for (let i = campSafe.length - 1; i >= 0; i--) {
      if (campSafeAt(campSafe[i][0], campSafe[i][1], false)) {
        campSafe.length = i + 1;
        return campSafe[i];
      }
    }
    campSafe = [];
    return campCheckpointReached ? CHECKPOINT : REGIONS.tents.spawn;
  }
  function* sceneCaught() {
    yield act(() => sfx('warn'));
    yield say('Guard', 'Who goes there? Show yourself!');
    yield narrate(
      'You slip back into the dark before he can see your face, and wait for the camp to settle.',
    );
    yield fade(1, 0.5);
    yield act(() => {
      const player = World.player;
      const safeSpot = safeReturn();
      player.x = safeSpot[0];
      player.y = safeSpot[1];
      player.ang = safeSpot[2];
      player.vx = player.vy = 0;
      for (const npc of World.npcs) if (npc.patrol) npc.alert = 0;
      World.spotted = null;
      World.grace = 1.5;
      World.snapCam();
    });
    yield fade(0, 0.5);
  }
  function* sceneTent() {
    yield narrate('One of the men sleeping at the door of the great tent woke, and saw me.');
    yield duel(2);
    yield narrate(
      'Inside, the bridegroom lay asleep. It is a horror to tell how I killed him. I cut through the back of the tent, and the men at the door began to wail.',
    );
    yield fade(1, 0.8);
    yield act(() => Story.flag('tentDone'));
    yield* sceneLoss();
  }
  function* sceneLoss() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Music.set('sad');
    });
    yield card(
      [
        'I rode for my own fortress with the alarm behind me, and cut down those who came after me. By dawn my men had gathered to me.',
        'In the morning three lords came from the king. "I raised you as my son," he sent. "Why have you thrown Khwarazm\'s innocent blood on my house? If you wanted my daughter, why did you not tell me?"',
        'I answered: "I do not want your daughter; marry her to whom you please. But I am the last heir of India\'s kings, and India is mine by right. No stranger will sit on its throne while I wear a sword."',
        'Then from my wall I saw two people coming on foot: a slave, and Asmat, her hair torn and her face running with blood.',
      ],
      null,
    );
    yield act(() =>
      Stage.open('chamber', [
        { id: 'tar', name: 'Tariel', look: 'tarielYoung', x: 420, facing: 1 },
        { id: 'asm', name: 'Asmat', look: 'asmatYoung', x: 820, facing: -1, state: 'grief' },
      ]),
    );
    yield fade(0, 0.8);
    yield say(
      'Asmat',
      'God has turned the heavens against us, my lord. I will tell you, and then I beg you, kill me. Do not let me live.',
    );
    yield say(
      'Asmat',
      'When the king heard the bridegroom was dead, he guessed it all. "He loved my daughter," he said, "and my sister taught her this." He swore by his own head to kill Davar, and he never breaks that oath.',
    );
    yield say(
      'Asmat',
      'Someone ran and told Davar. She is a Kaji; she knows sorcery. She fell on Nestan, still wrapped in your veil: "Harlot! Why did you have your bridegroom killed, and make me pay for his blood?" She dragged her by the hair, and beat her.',
    );
    yield say(
      'Asmat',
      'Then two slaves with faces like Kajis carried her off in a litter, out past the windows, toward the sea. Davar cried, "Before my brother kills me, I will die," and she stabbed herself.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'grief';
    });
    yield say(
      'Tariel',
      'Sister, why should I kill you? What is your fault? I owe her a debt, and I will pay it: I will look for her wherever there is rock or water.',
    );
    yield narrate('I did not weep then. That came later, and it has not stopped since.');
    const choice = yield choose('Tariel', 'Asmat waits for you to say something.', [
      '"Then I will search the whole world for her."',
      '"Come with me, Asmat. I cannot do this alone."',
    ]);
    if (choice === 1) yield say('Asmat', 'I would have come whether you asked or not, my lord.');
    else yield say('Asmat', 'Then I will come with you.');
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield prepareRegion('coast');
    yield card(
      [
        'A hundred and sixty good knights rode out with me, and Asmat. At the shore we took a ship, and for a year we cruised the sea, and let no ship pass unsearched. No one had seen her, not even in a dream.',
        'One by one my companions died, until only Asmat and two slaves were left. Weary of the sea, we came ashore one night where gardens grew down to the water.',
      ],
      'shore',
    );
    yield act(() => {
      Story.flag('searchBegun');
      Story.enterRegion('coast');
    });
    yield fade(0, 1);
    yield narrate('A strange coast, at sunset.');
  }

  /* ---------- the coast and Pridon ---------- */
  function* talkPridon() {
    if (Story.has('pridonMet')) {
      if (!Story.has('cousinsDone')) {
        yield say(
          'Nuradin-Pridon',
          'They have come ashore from their island and are camped up the coast. Ride with me!',
        );
      } else {
        yield say('Nuradin-Pridon', 'To the headland. There is something you must see.');
      }
      return;
    }
    yield say('Pridon', 'Traitors! Cowards! I will feed you to the crows, every one of you!');
    yield say(
      'Tariel',
      'Stop, lion, and tell me who has angered you. Your sword is broken, and you are bleeding.',
    );
    yield say(
      'Pridon',
      "I am Nuradin-Pridon, king of Mulghazanzar; this is the edge of my land. My grandfather divided his realm between my father and my uncle, and my uncle's sons have always wanted my island.",
    );
    yield say(
      'Pridon',
      'Today I went hunting with five falconers and no armour. They fell on me from every side. My sword broke, my arrows ran out, and I swam my horse across the sea to get away.',
    );
    const choice = yield choose('Tariel', 'He is young, hurt, and furious.', [
      '"A good knight does not give up because he has been cut. I will go with you."',
      '"One of my slaves is a surgeon. Let him bind your wounds; then we ride."',
    ]);
    if (choice === 1) {
      yield say('Pridon', 'You sound like my old tutor. Fine. There, it is bound. Now we ride!');
    } else {
      yield say(
        'Pridon',
        'A stranger offers his sword to a king he met a minute ago? Then I accept, before you change your mind! Until I die, my life is yours to command.',
      );
    }
    yield act(() => Story.flag('pridonMet'));
    yield act(() => {
      const pridon = World.npc('pridon');
      pridon.mounted = true;
      pridon.pose = 'stand';
      pridon.weeping = false;
      World.npc('pridonHorse').visible = false;
    });
    yield walk('pridon', 1700, 600, 220);
  }
  function* sceneCousins() {
    yield focusOn(1950, 460);
    yield say(
      "Pridon's cousin",
      'Back again, Pridon? And you found a friend. Good. Two graves are no harder to dig than one.',
    );
    yield say('Nuradin-Pridon', 'This is my land, cousin, and I am your king!');
    yield say(
      "Cousins' champion",
      'Whoever you are, stranger, this is no quarrel of yours. Turn back, or face me.',
    );
    yield focusOn(null);
    const result = yield duel(3);
    yield* afterMercy(
      result,
      "Spared the cousins' champion on the shore.",
      "Showed no mercy to the cousins' champion.",
    );
    yield narrate(
      'While I fought, Pridon rode at his two cousins. He struck them both down with his own sword, crippled their sword arms, and led them away bound. Their men fled, and we took their city.',
    );
    yield act(() => {
      for (const id of ['cous0', 'cous1', 'cous2']) {
        const n = World.npc(id);
        if (n) n.visible = false;
      }
      Story.flag('cousinsDone');
    });
    yield say('Nuradin-Pridon', 'I have never seen a man fight like that. Who are you?');
    yield say('Tariel', 'Tariel, of India. And I am searching for someone.');
    yield say(
      'Nuradin-Pridon',
      'Searching... Come hawking with me on the headland. There is something I saw from there once, a strange thing, that I have never told anyone.',
    );
    yield walk('pridon', 2200, 1040, 200);
  }
  function* sceneHeadland() {
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open(
        'seaBoat',
        [
          { id: 'tar', name: 'Tariel', look: 'tarielYoung', x: 560, facing: 1 },
          { id: 'pri', name: 'Nuradin-Pridon', look: 'pridon', x: 780, facing: -1 },
        ],
        { leaves: 6, leafCol: '#f0d8b0' },
      );
      Music.set('sea');
    });
    yield fade(0, 0.8);
    yield say(
      'Nuradin-Pridon',
      'One day I stood here hawking, watching my falcon over the water. Far out on the sea I saw a small thing moving faster than anything I knew.',
    );
    yield say(
      'Nuradin-Pridon',
      "It was a boat, tented over with cloth, with a steersman. Two slaves, black as pitch, brought a maiden ashore from it. I cannot tell you how she shone; she would have made the sun's rays nothing.",
    );
    yield say(
      'Nuradin-Pridon',
      'I spurred my horse to reach her, but they were gone. When I came to the shore she was only a last ray of the setting sun, going away from me across the water.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'kneel';
    });
    yield narrate(
      'I threw myself down from my horse, and tore my cheeks until the blood came. That anyone but me should have seen her!',
    );
    yield say('Nuradin-Pridon', 'Forgive me! What have I said to you, fool that I am?');
    yield act(() => {
      Stage.actor('tar').base = 'grief';
    });
    yield say(
      'Tariel',
      'It is no fault of yours. She was my moon. Now I will tell you my story, since you want me for a friend.',
    );
    yield narrate('I told him everything. When I finished, Pridon was weeping with me.');
    yield act(() => {
      Stage.actor('tar').base = 'stand';
    });
    yield say(
      'Nuradin-Pridon',
      'You are the great king of India, and you came to me! This city is a harbour for ships from every land. My sailors will search the sea for her. Until then, be patient: grief does not last forever.',
    );
    const choice = yield choose('Tariel', 'He holds out his hand.', [
      '"God has not sent another like you to earth. Save you, I have no one to help me."',
      '"Then let us be brothers, you and I."',
    ]);
    yield act(() => {
      Stage.actor('tar').base = 'heart';
      Stage.actor('pri').base = 'heart';
    });
    yield say(
      'Tariel',
      choice === 0
        ? 'God has not sent another like you to earth. Save you, I have no one to help me.'
        : 'Then let us be brothers, you and I.',
    );
    yield say(
      'Nuradin-Pridon',
      'Brother. What better fate could God give me? I stand before you to serve you.',
    );
    yield ledger('oath', 'To Nuradin-Pridon: brotherhood.');
    yield ledger('deed', "Received Pridon's black horse when you parted.");
    yield act(() => Story.flag('headlandDone'));
    yield* sceneEnd();
  }
  function* sceneVerse() {
    yield narrate(
      'Tariel sat alone on the rocks above the empty beach, and the words came on their own.',
    );
    yield shairi(VERSE);
    yield act(() => {
      Story.state.maxHp += 15;
      Story.flag('verseDone');
      Story.ledgerAdd('deed', 'Composed a shairi on the empty shore. (+15 max health)');
      const vista = World.npc('vista');
      if (vista) vista.visible = false;
    });
  }

  /* ---------- the end: back at the cave fire ---------- */
  function* sceneEnd() {
    yield fade(1, 1.2);
    yield act(() => Stage.close());
    yield card(
      [
        'Pridon sent sailors to every harbour. They came back from every side, empty-handed. At last I asked his leave to go. He wept, and his whole army knelt and begged me to stay, but I could not.',
        'Pridon gave me his black horse, the one you saw me ride, and we parted like father and son. I searched land and sea again, and found no one who had seen her.',
        'Then I left the haunts of men. Asmat and my two slaves would not leave me. I found these caves held by devis; I fought them and took the caves, but the devis killed my slaves.',
        'The beautiful panther is her image to me, so I love its skin, and wear it; Asmat sews it for me. That is my story, Avtandil.',
      ],
      null,
    );
    yield act(() => {
      PORTRAIT.Tariel = 'tariel';
      PORTRAIT.Asmat = 'asmat';
      Stage.open(
        'caveNight',
        [
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 330, facing: 1 },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 700, facing: -1, state: 'grief' },
          { id: 'asm', name: 'Asmat', look: 'asmat', x: 1000, facing: -1 },
        ],
        { fire: [520, GROUND + 8] },
      );
      Music.set('sad');
    });
    yield fade(0, 1);
    yield narrate('The fire had burned down to embers. For a long time nobody spoke.');
    yield say('Avtandil', 'You have not lost her, Tariel. You have only not found her yet.');
    yield say(
      'Avtandil',
      'And you are not alone any more. Whatever comes next, it comes to both of us.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'stand';
      Stage.actor('avt').base = 'heart';
    });
    yield fade(1, 1.2);
    yield act(() => Stage.close());
    const lines = Story.chapterLedger().map(
      entry => (entry.kind === 'oath' ? '◆ ' : '• ') + entry.text,
    );
    const pages = [];
    for (let i = 0; i < lines.length; i += 4) {
      pages.push((i === 0 ? "Tariel's oath ledger:\n" : '') + lines.slice(i, i + 4).join('\n'));
    }
    yield card(
      [
        { small: 'End of Chapter 2', title: "Tariel's Tale" },
        ...(pages.length ? pages : ["Tariel's oath ledger:\nEmpty."]),
      ],
      'caveNight',
    );
    yield act(() => Story.nextChapter());
  }

  /* ---------- chapter hooks ---------- */
  const CHAPTER = {
    num: 2,
    short: 'Chapter 2',
    title: "Chapter 2: Tariel's Tale",
    saveKey: 'tigersSkin.ch2',
    hero: { name: 'Tariel', look: 'tarielYoung' },
    maxHp: 110,
    portraits: { Tariel: 'tarielYoung', Asmat: 'asmatYoung' }, // in his own tale, Tariel and Asmat are young
    titleBg: 'garden',
    titleLeaf: '#f4a8c0',
    demo: [
      { name: 'Tariel', look: 'tarielYoung', x: 470, facing: 1, state: 'stand' },
      { name: 'Nestan-Darejan', look: 'nestan', x: 820, facing: -1, state: 'stand' },
    ],
    intro: sceneIntro,
    resume(flags) {
      if (!flags.introDone) return { scene: sceneIntro };
      const region = flags.searchBegun
        ? 'coast'
        : flags.plotSworn
          ? 'tents'
          : flags.returned
            ? 'garden'
            : flags.letterRead
              ? 'khataeti'
              : 'garden';
      if (flags.headlandDone) return { region, scene: sceneEnd };
      if (flags.tentDone && !flags.searchBegun) return { region, scene: sceneLoss };
      if (flags.ramazDone && !flags.returned) return { region, scene: sceneVictory };
      if (flags.gardenSeen && !flags.letterRead) return { region, scene: sceneLetter };
      return { region };
    },
    populate(flags, add, key) {
      if (key === 'garden') {
        add({
          id: 'parsadan',
          name: 'King Parsadan',
          look: 'parsadan',
          x: 1200,
          y: 400,
          ang: Math.PI / 2,
          talk: flags.returned ? talkParsadanHome : talkParsadan,
        });
        add({
          id: 'c0',
          name: 'Courtier',
          look: 'courtier',
          x: 1120,
          y: 410,
          ang: Math.PI / 2,
          talk: function* () {
            yield say(...COURT_LINES[0]);
          },
        });
        add({
          id: 'c1',
          name: 'Courtier',
          look: 'courtier',
          x: 1290,
          y: 415,
          ang: Math.PI / 2,
          talk: function* () {
            yield say(...COURT_LINES[1]);
          },
        });
        if (flags.returned) {
          add({
            id: 'asmat',
            name: 'Asmat',
            look: 'asmatYoung',
            x: flags.councilDone ? 1400 : 1790,
            y: flags.councilDone ? 450 : 900,
            ang: Math.PI,
            talk: talkAsmatHome,
          });
          return;
        }
        add({
          id: 'h0',
          name: 'Huntsman',
          look: 'soldier',
          x: 230,
          y: 690,
          ang: 0,
          mounted: true,
          talk: function* () {
            yield say(...COURT_LINES[2]);
          },
        });
        add({
          id: 'h1',
          name: 'Huntsman',
          look: 'soldier',
          x: 250,
          y: 840,
          ang: 0,
          mounted: true,
          talk: function* () {
            yield say(...COURT_LINES[3]);
          },
        });
        add({
          id: 'poor0',
          name: 'A beggar',
          look: 'poor',
          x: 340,
          y: 905,
          ang: -1.2,
          talk: talkPoor,
        });
        add({
          id: 'poor1',
          name: 'A beggar',
          look: 'poor',
          x: 385,
          y: 935,
          ang: -1.6,
          talk: talkPoor,
        });
        add({
          id: 'asmat',
          name: 'Asmat',
          look: 'asmatYoung',
          x: 1790,
          y: 900,
          ang: Math.PI,
          talk: function* () {
            yield Story.has('talkedKing')
              ? say('Asmat', "Come in, my lord. The princess's pavilion is just through here.")
              : say(
                  'Asmat',
                  "This is the princess's garden, my lord. No one enters without the king's word.",
                );
          },
        });
      } else if (key === 'khataeti') {
        add({
          id: 'captain',
          name: 'Captain',
          look: 'soldier',
          x: 560,
          y: 800,
          ang: 0,
          talk: talkCaptain,
        });
        SOLDIER_LINES.forEach((line, i) =>
          add({
            id: 'sol' + i,
            name: 'Soldier',
            look: 'soldier',
            x: [420, 600, 360][i],
            y: [780, 960, 940][i],
            ang: Math.random() * TAU,
            talk: function* () {
              yield say('Soldier', line);
            },
          }),
        );
        if (!flags.envoysMet) {
          add({
            id: 'env0',
            name: 'Khatavian envoy',
            look: 'envoy',
            x: 720,
            y: 880,
            ang: Math.PI,
            mounted: true,
            talk: talkEnvoys,
          });
          add({
            id: 'env1',
            name: 'Khatavian envoy',
            look: 'envoy',
            x: 740,
            y: 820,
            ang: Math.PI,
            mounted: true,
            talk: talkEnvoys,
          });
        }
        if (!flags.ambushDone) {
          add({
            id: 'scout',
            name: 'Khatavian messenger',
            look: 'envoy',
            x: 2000,
            y: 790,
            mounted: true,
            visible: false,
            ghost: true,
          });
          [
            [1820, 700],
            [1900, 680],
            [1860, 960],
            [1800, 980],
            [1940, 940],
          ].forEach(([x, y], i) =>
            add({
              id: 'kh' + i,
              name: 'Khatavian',
              look: 'khatavian',
              x,
              y,
              ang: Math.atan2(830 - y, 1780 - x),
              visible: false,
              ghost: true,
            }),
          );
        }
        if (!flags.ramazDone) {
          add({
            id: 'ramaz',
            name: 'King Ramaz',
            look: 'ramaz',
            x: 2420,
            y: 720,
            ang: Math.PI,
            mounted: true,
          });
          add({ id: 'rg0', name: 'Khatavian', look: 'khatavian', x: 2470, y: 660, ang: Math.PI });
          add({ id: 'rg1', name: 'Khatavian', look: 'khatavian', x: 2470, y: 780, ang: Math.PI });
        }
        add({
          id: 'elder',
          name: 'Village elder',
          look: 'elder',
          x: 1700,
          y: 1240,
          ang: Math.PI * 0.8,
          talk: talkElder,
        });
      } else if (key === 'tents') {
        add({
          id: 'g0',
          name: 'Guard',
          look: 'kguard',
          x: 380,
          y: 980,
          patrol: [
            [380, 980],
            [640, 1130],
          ],
          speed: 45,
          cone: 150,
          wait: 1.4,
        });
        add({
          id: 'g2',
          name: 'Guard',
          look: 'kguard',
          x: 1000,
          y: 470,
          patrol: [
            [1000, 470],
            [1210, 690],
            [980, 760],
          ],
          speed: 50,
          cone: 150,
          wait: 1.0,
        });
        add({
          id: 'g3',
          name: 'Guard',
          look: 'kguard',
          x: 1250,
          y: 470,
          patrol: [
            [1250, 470],
            [1640, 470],
          ],
          speed: 55,
          cone: 145,
          wait: 1.6,
        });
        add({
          id: 'g4',
          name: 'Guard',
          look: 'kguard',
          x: 500,
          y: 165,
          patrol: [
            [500, 165],
            [1180, 165],
          ],
          speed: 55,
          cone: 160,
          wait: 1.3,
        });
        add({
          id: 'g5',
          name: 'Guard',
          look: 'kguard',
          x: 1700,
          y: 1120,
          patrol: [
            [1700, 1120],
            [1700, 720],
          ],
          speed: 50,
          cone: 150,
          wait: 1.4,
        });
        campSafe = [];
        campCheckpointReached = false;
        add({
          id: 'sleeper',
          name: 'Guard',
          look: 'kguard',
          x: 1520,
          y: 395,
          ang: 0.4,
          pose: 'lie',
          ghost: true,
        });
      } else if (key === 'coast') {
        if (!flags.pridonMet) {
          add({
            id: 'pridon',
            name: 'Pridon',
            look: 'pridon',
            x: 1180,
            y: 730,
            ang: -0.6,
            talk: talkPridon,
          });
          add({
            id: 'pridonHorse',
            name: 'Black horse',
            look: 'pridon',
            x: 1230,
            y: 770,
            ang: 0.4,
            mounted: true,
            riderless: true,
            ghost: true,
          });
        } else if (!flags.cousinsDone) {
          add({
            id: 'pridon',
            name: 'Nuradin-Pridon',
            look: 'pridon',
            x: 1700,
            y: 600,
            ang: 0,
            mounted: true,
            talk: talkPridon,
          });
        } else {
          add({
            id: 'pridon',
            name: 'Nuradin-Pridon',
            look: 'pridon',
            x: 2200,
            y: 1040,
            ang: Math.PI / 2,
            mounted: true,
            talk: talkPridon,
          });
        }
        if (!flags.cousinsDone) {
          [
            [1950, 460],
            [1990, 520],
            [1900, 520],
          ].forEach(([x, y], i) =>
            add({
              id: 'cous' + i,
              name: "Pridon's cousin",
              look: 'kinsman',
              x,
              y,
              ang: Math.PI,
              mounted: i === 0,
            }),
          );
        }
        if (!flags.verseDone) {
          add({
            id: 'vista',
            name: 'The empty shore',
            spot: true,
            x: 900,
            y: 1120,
            reach: 120,
            prompt: 'Sit and compose a verse',
            talk: sceneVerse,
          });
        }
      }
    },
    trigger(flags, key, near) {
      if (key === 'garden') {
        if (flags.returned) return null;
        if (!flags.talkedKing && near(1705, 950, 60)) return sceneGateClosed;
        if (flags.talkedKing && !flags.gardenSeen && near(1790, 950, 110)) return scenePavilion;
      } else if (key === 'khataeti') {
        if (!flags.envoysMet && near(1450, 850, 90)) return sceneTurnBack;
        if (flags.envoysMet && !flags.ambushDone && near(1760, 830, 150)) return sceneAmbush;
        if (flags.ambushDone && !flags.ramazDone && near(2300, 725, 150)) return sceneRamaz;
      } else if (key === 'tents') {
        if (World.spotted) return sceneCaught;
        noteSafeSpot();
        if (!flags.tentDone && near(1450, 392, 75)) return sceneTent;
      } else if (key === 'coast') {
        if (flags.pridonMet && !flags.cousinsDone && near(1850, 480, 170)) return sceneCousins;
        if (flags.cousinsDone && !flags.headlandDone && near(2230, 1070, 130)) return sceneHeadland;
      }
      return null;
    },
    objective(flags, k) {
      const target = (text, x, y) => ({ text, x, y });
      const n = id => World.npc(id) || { x: 0, y: 0 };
      if (k === 'garden' && flags.returned) {
        if (!flags.feastDone) return target("Go to the king's feast", 1200, 400);
        if (!flags.councilDone) return target("Answer the king and queen's summons", 1200, 400);
        return target('Asmat is waiting for you', n('asmat').x, n('asmat').y);
      }
      if (k === 'garden') {
        if (!flags.talkedKing) return target('Report to King Parsadan', 1200, 400);
        if (!flags.gardenSeen) return target("Ride to the princess's garden gate", 1790, 950);
      } else if (k === 'khataeti') {
        if (!flags.envoysMet) return target("Hear King Ramaz's envoys", n('env0').x, n('env0').y);
        if (!flags.ambushDone) return target('Ride east to meet King Ramaz', 1760, 830);
        if (!flags.ramazDone) return target('Ride on to meet Ramaz', 2300, 725);
      } else if (k === 'tents') {
        if (!flags.tentDone) return target("Reach the bridegroom's tent unseen", 1450, 392);
      } else if (k === 'coast') {
        if (!flags.pridonMet) return target('Follow the coast road', 1180, 730);
        if (!flags.cousinsDone) return target('Ride with Pridon against his kinsmen', 1880, 480);
        if (!flags.headlandDone) return target('Ride to the headland with Pridon', 2230, 1070);
      }
      return null;
    },
    side(flags, k) {
      if (k === 'garden' && !flags.poorMet && !flags.returned) {
        return { text: 'Optional: the hungry at the palace gate', x: 360, y: 920 };
      }
      if (k === 'khataeti' && !flags.villageDone) {
        return { text: 'Optional: the village by the river', x: 1700, y: 1240 };
      }
      if (k === 'coast' && !flags.verseDone) {
        return { text: 'Optional: compose a verse on the empty shore', x: 900, y: 1120 };
      }
      return null;
    },
  };

  return { REGIONS, DUELS, CHAPTER };
});
