import { GROUND, Music, TAU, sfx } from '../../engine/core.js';
import {
  Chapters,
  Story,
  act,
  card,
  choose,
  duel,
  fade,
  focusOn,
  narrate,
  prepareRegion,
  say,
  shairi,
  stageWalk,
  wait,
  walk,
  walkAll,
} from '../../engine/script.js';
import { LOOK } from '../../engine/fighter.js';
import { Field, Mercy } from '../../engine/field.js';
import { makeArchery, mini } from '../../engine/mini.js';
import { Fade, PORTRAIT, Stage } from '../../engine/ui.js';
import { Kit } from '../../engine/kit.js';
import { World } from '../../engine/world.js';
/* Chapter 1: The Weeping Knight. Regions, characters, scenes, triggers, objectives and saving.
   Scenes are generator functions; each `yield` hands the script runner one command and waits for it. */

/* The whole chapter lives inside this function, so its scenes and tables do not clash with the other chapters'.
   The engine loads one chapter at a time (Chapters.load), which makes its REGIONS, DUELS and CHAPTER the live ones. */
Chapters.define(1, () => {
  /* ---------- regions ---------- */
  const REGIONS = {
    hunt: {
      w: 2400,
      h: 1600,
      seed: 5,
      spawn: [220, 820, 0],
      trees: 150,
      pal: {
        grass: ['#6f8a45', '#7f9a50', '#5c7a3a'],
        light: '#a8b868',
        dark: '#3e5a2a',
        path: '#c8b080',
        pathDark: '#8a7450',
        water: '#4d7f8c',
        waterLight: '#a8d0d0',
        bank: '#5a5a3a',
        shallow: '#7fa8a8',
        tree: ['#33502a', '#4a6a34', '#7f9a50'],
        trunk: '#3a2a1c',
        rock: '#8a8378',
        rockDark: '#5a5448',
        flowers: ['#f2c6c9', '#f4e3a0', '#ffffff'],
        tint: 'rgba(255,190,140,0.08)',
        leaf: '#f2c6c9',
        leafN: 22,
        wind: 0.6,
        mood: 'calm',
      },
      paths: [
        [
          [0, 820],
          [300, 820],
          [520, 800],
        ],
        [
          [520, 800],
          [800, 760],
          [1100, 700],
          [1400, 660],
          [1600, 640],
        ],
      ],
      water: [
        {
          pts: [
            [1720, -30],
            [1680, 300],
            [1740, 640],
            [1700, 1000],
            [1760, 1300],
            [1720, 1640],
          ],
          w: 84,
          fords: [[1712, 1000, 66]],
        },
      ],
      clear: [
        [540, 800, 260],
        [1560, 650, 150],
        [1880, 620, 130],
        [1712, 1000, 90],
      ],
      groves: [
        [1000, 1250, 260, 22],
        [900, 300, 240, 18],
        [2100, 300, 220, 14],
        [2150, 1250, 260, 18],
      ],
      props: [
        { type: 'tent', x: 470, y: 700, col: '#8e2b22' },
        { type: 'tent', x: 620, y: 670, col: '#2d3b5e' },
        { type: 'tent', x: 410, y: 900, col: '#8e2b22' },
        { type: 'fire', x: 560, y: 830 },
        { type: 'flowers', x: 1200, y: 920, r: 130 },
        { type: 'flowers', x: 820, y: 1020, r: 100 },
        { type: 'rock', x: 1300, y: 450, r: 26 },
        { type: 'rock', x: 1020, y: 560, r: 18 },
      ],
      deer: [
        [1150, 980],
        [1200, 1040],
        [1260, 960],
        [1000, 500],
        [1080, 450],
        [1320, 1180],
      ],
    },
    wild: {
      w: 2800,
      h: 1800,
      seed: 17,
      spawn: [160, 950, 0],
      trees: 170,
      pal: {
        grass: ['#9a8448', '#a89050', '#86733c'],
        light: '#c8b070',
        dark: '#5a4a28',
        path: '#c9a878',
        pathDark: '#7d6440',
        water: '#4a6a70',
        waterLight: '#9ab8b8',
        bank: '#5a4a30',
        shallow: '#7a9a98',
        tree: ['#6a2e16', '#a8562a', '#d89a40'],
        trunk: '#2a1c12',
        rock: '#8a7a6a',
        rockDark: '#4a3e34',
        flowers: null,
        tint: 'rgba(255,130,60,0.09)',
        leaf: '#e0893a',
        leafN: 34,
        wind: 1.0,
        mood: 'wild',
      },
      paths: [
        [
          [0, 950],
          [400, 940],
          [760, 920],
          [1000, 880],
          [1250, 780],
          [1600, 880],
          [1900, 900],
          [2100, 900],
          [2300, 790],
          [2450, 700],
        ],
        [
          [1000, 880],
          [1020, 1100],
          [1060, 1330],
        ],
        [
          [1250, 780],
          [1250, 690],
        ],
      ],
      cliffs: [
        {
          pts: [
            [1900, -40],
            [1960, 300],
            [2040, 600],
            [2060, 790],
          ],
          w: 110,
        },
        {
          pts: [
            [2060, 1010],
            [2020, 1300],
            [1960, 1600],
            [1940, 1840],
          ],
          w: 110,
        },
        {
          pts: [
            [2300, -40],
            [2380, 250],
            [2500, 460],
            [2650, 500],
            [2840, 500],
          ],
          w: 100,
        },
      ],
      clear: [
        [1250, 650, 180],
        [1060, 1420, 160],
        [2000, 900, 170],
        [2380, 740, 170],
        [2580, 640, 200],
        [760, 920, 170],
        [160, 950, 120],
      ],
      groves: [
        [600, 500, 300, 26],
        [600, 1400, 300, 26],
        [1500, 1400, 260, 20],
        [1500, 350, 240, 18],
        [2500, 1300, 300, 24],
      ],
      props: [
        { type: 'fire', x: 1250, y: 645 },
        { type: 'bedroll', x: 1180, y: 600, a: 0.3, col: '#6d7a8a' },
        { type: 'bedroll', x: 1320, y: 700, a: -0.4, col: '#8a6a44' },
        { type: 'bedroll', x: 1300, y: 590, a: 0.8, col: '#5a4a62' },
        { type: 'vista', x: 1060, y: 1440 },
        { type: 'rocks', x: 2440, y: 830, r: 50, n: 5 },
        { type: 'cave', x: 2575, y: 560 },
        { type: 'rock', x: 1720, y: 760, r: 22 },
        { type: 'rock', x: 900, y: 1100, r: 20 },
      ],
    },
    /* The three-year search (invented around stanzas 128-133: "he searched the whole face of the earth"). Each year is
     a land where a rumour of the knight turns out false, because in the poem no one had seen him. */
    oasis: {
      name: 'The caravan roads',
      w: 2600,
      h: 1700,
      seed: 29,
      spawn: [140, 820, 0],
      trees: 70,
      pal: {
        grass: ['#cdb27a', '#d8bf88', '#bfa26c'],
        light: '#e8d49c',
        dark: '#9a7e4e',
        path: '#e6d2a4',
        pathDark: '#b0905c',
        water: '#3f7f8a',
        waterLight: '#9fd0cc',
        bank: '#a88a5a',
        shallow: '#7fb0aa',
        tree: ['#3f5e2a', '#56763a', '#8aa050'],
        trunk: '#5a4028',
        rock: '#b09a78',
        rockDark: '#7a6648',
        flowers: null,
        palms: 0.9,
        wall: '#e6d2ac',
        wallDark: '#c0a070',
        trimCol: '#d9a441',
        dome: '#efe2c4',
        tint: 'rgba(255,200,120,0.10)',
        leaf: '#e8d4a0',
        leafN: 18,
        wind: 0.8,
        mood: 'wild',
      },
      paths: [
        [
          [0, 820],
          [500, 820],
          [900, 800],
          [1300, 820],
          [1800, 800],
          [2200, 780],
          [2600, 760],
        ],
        [
          [1300, 820],
          [1400, 1050],
          [1600, 1250],
          [1750, 1390],
        ],
        [
          [900, 800],
          [880, 560],
          [860, 400],
        ],
      ],
      clear: [
        [140, 820, 130],
        [1300, 800, 260],
        [1750, 1400, 210],
        [870, 420, 170],
        [2470, 770, 150],
      ],
      groves: [
        [700, 1220, 220, 14],
        [1950, 440, 240, 14],
        [380, 380, 200, 10],
        [2300, 1300, 220, 12],
      ],
      props: [
        { type: 'building', x: 1050, y: 520, w: 420, h: 200, domes: [[1260, 620, 62]] },
        { type: 'pool', x: 1000, y: 900, w: 220, h: 70 },
        { type: 'tent', x: 1600, y: 700, col: '#2d5a6a' },
        { type: 'tent', x: 1720, y: 940, col: '#8e2b22' },
        { type: 'tent', x: 1500, y: 960, col: '#2d5a6a' },
        { type: 'banner', x: 1180, y: 745, col: '#2d5a6a' },
        { type: 'banner', x: 1400, y: 745, col: '#2d5a6a' },
        { type: 'banner', x: 800, y: 330, col: '#8e2b22' },
        { type: 'banner', x: 940, y: 330, col: '#8e2b22' },
        { type: 'rocks', x: 1840, y: 1450, r: 40, n: 4 },
        { type: 'bedroll', x: 1680, y: 1460, a: 0.4, col: '#8a6a44' },
        { type: 'rock', x: 600, y: 600, r: 22 },
        { type: 'rock', x: 2100, y: 1000, r: 24 },
      ],
    },
    heights: {
      name: 'The high passes',
      w: 2600,
      h: 1700,
      seed: 47,
      spawn: [140, 1200, 0],
      trees: 150,
      pal: {
        grass: ['#7a8458', '#86905e', '#6a744c'],
        light: '#a8b07a',
        dark: '#4a5236',
        path: '#b8a888',
        pathDark: '#7a6a50',
        water: '#4a7a8a',
        waterLight: '#b0d0d8',
        bank: '#5a5a48',
        shallow: '#80a8b0',
        tree: ['#2e4a34', '#3e5c40', '#6a8a5a'],
        trunk: '#3a2a1c',
        rock: '#9a948a',
        rockDark: '#5e5a54',
        flowers: null,
        wall: '#b8ab94',
        wallDark: '#8a7c66',
        trimCol: '#7a4a2a',
        tint: 'rgba(170,190,230,0.10)',
        leaf: '#eef2f8',
        leafN: 40,
        wind: 0.9,
        mood: 'wild',
      },
      paths: [
        [
          [0, 1200],
          [400, 1180],
          [800, 1100],
          [1100, 950],
          [1300, 900],
        ],
        [
          [1300, 900],
          [1650, 800],
          [1900, 600],
          [2100, 430],
          [2350, 320],
        ],
        [
          [1300, 900],
          [1700, 1050],
          [2200, 1100],
          [2600, 1100],
        ],
      ],
      water: [
        {
          pts: [
            [900, -40],
            [950, 400],
            [1000, 800],
            [1060, 1150],
            [1000, 1740],
          ],
          w: 70,
          fords: [[1034, 985, 64]],
        },
      ],
      cliffs: [
        {
          pts: [
            [1700, -40],
            [1750, 300],
            [1790, 470],
          ],
          w: 100,
        },
        {
          pts: [
            [2640, 560],
            [2380, 660],
            [2240, 780],
          ],
          w: 100,
        },
      ],
      clear: [
        [140, 1200, 130],
        [1300, 920, 200],
        [1900, 600, 160],
        [2350, 320, 170],
        [2500, 1100, 150],
        [600, 1210, 120],
      ],
      groves: [
        [500, 500, 300, 26],
        [1400, 1400, 300, 24],
        [2100, 1450, 260, 20],
        [2250, 120, 200, 10],
        [1300, 300, 240, 18],
      ],
      props: [
        { type: 'building', x: 1120, y: 700, w: 180, h: 140 },
        { type: 'building', x: 1360, y: 1040, w: 170, h: 120 },
        { type: 'building', x: 1500, y: 620, w: 160, h: 120 },
        { type: 'fire', x: 1300, y: 960 },
        { type: 'cave', x: 2350, y: 250 },
        { type: 'rocks', x: 2000, y: 520, r: 50, n: 5 },
        { type: 'rock', x: 700, y: 900, r: 24 },
        { type: 'rock', x: 1800, y: 1250, r: 26 },
      ],
    },
    port: {
      name: 'The sea port',
      w: 2600,
      h: 1600,
      seed: 61,
      spawn: [140, 600, 0],
      trees: 80,
      pal: {
        grass: ['#8a9a5a', '#96a664', '#7a8a4c'],
        light: '#b8c080',
        dark: '#4a5a2a',
        path: '#d8c49a',
        pathDark: '#9a8458',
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
        palms: 0.4,
        wall: '#e8dcc4',
        wallDark: '#b8a07a',
        trimCol: '#3a6a8a',
        dome: '#e4ecf0',
        tint: 'rgba(255,170,110,0.08)',
        leaf: '#f0d8b0',
        leafN: 10,
        wind: 0.9,
        mood: 'sea',
      },
      sand: [
        {
          pts: [
            [-100, 1150],
            [600, 1120],
            [1400, 1150],
            [2000, 1110],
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
          [0, 600],
          [500, 620],
          [900, 700],
          [1300, 760],
          [1700, 740],
          [2100, 700],
          [2600, 650],
        ],
        [
          [1300, 760],
          [1300, 1000],
          [1350, 1120],
        ],
      ],
      clear: [
        [140, 600, 130],
        [1300, 790, 200],
        [1360, 1080, 170],
        [2470, 660, 150],
        [1760, 720, 110],
      ],
      groves: [
        [500, 300, 220, 14],
        [600, 1000, 220, 14],
        [2000, 300, 220, 14],
        [2300, 1000, 200, 12],
      ],
      props: [
        { type: 'building', x: 1000, y: 480, w: 240, h: 170 },
        { type: 'building', x: 1400, y: 460, w: 260, h: 180, domes: [[1530, 560, 55]] },
        { type: 'building', x: 1500, y: 880, w: 220, h: 150 },
        { type: 'building', x: 880, y: 900, w: 200, h: 140 },
        { type: 'fountain', x: 1150, y: 830 },
        { type: 'banner', x: 1250, y: 690, col: '#3a6a8a' },
        { type: 'banner', x: 1360, y: 690, col: '#3a6a8a' },
        { type: 'boat', x: 1150, y: 1190, a: 0.2, col: '#5a3a24' },
        { type: 'boat', x: 1580, y: 1200, a: -0.3, col: '#3a4a5a' },
        { type: 'boat', x: 1900, y: 1180, a: 0.1, col: '#6a4a2a' },
        { type: 'rocks', x: 2400, y: 1150, r: 60, n: 5 },
        { type: 'rock', x: 700, y: 400, r: 22 },
      ],
    },
  };

  /* ---------- duels ---------- */
  const DUELS = [
    {
      num: 'I',
      title: 'The Sparring at Dawn',
      where: 'Royal hunting grounds, Arabia',
      theme: 'dawn',
      spar: true,
      lesson: 'Read his guard. Cut where it is open: {J} high, {K} low.',
      sparLine: 'Shermadin lowers his wooden blade, laughing. "Enough, my lord, enough!"',
      foe: {
        name: 'Shermadin',
        look: 'shermadin',
        hp: 60,
        comp: 60,
        scale: 0.98,
        ai: {
          wind: [0.8, 1.0],
          heavyChance: 0,
          combo: 0,
          comboChance: 0,
          think: [1.1, 1.7],
          aggro: 0.35,
          switch: 0.35,
          dmg: 7,
          reach: 125,
          speed: 110,
          compRegen: 4,
        },
      },
    },
    {
      num: 'II',
      title: 'The Road Bandit',
      where: 'The road through the wild country',
      theme: 'road',
      lesson: 'Tap {L} the moment the gold glint flashes to parry.',
      spareLine: 'He limps away into the dust. What you give away is yours.',
      foe: {
        name: 'Road bandit',
        look: 'bandit',
        hp: 100,
        comp: 80,
        scale: 1.0,
        ai: {
          wind: [0.45, 0.62],
          heavyChance: 0,
          combo: 1,
          comboChance: 0.45,
          think: [0.7, 1.1],
          aggro: 0.6,
          switch: 0.3,
          dmg: 11,
          reach: 128,
          speed: 150,
          compRegen: 5,
        },
      },
    },
    {
      num: 'III',
      title: 'The Robber Chief',
      where: 'The pass below the cliffs',
      theme: 'dusk',
      lesson: 'A red glint cannot be blocked. Dodge back with {Space}.',
      spareLine: 'He limps away into the dark. What you give away is yours.',
      foe: {
        name: 'Robber chief',
        look: 'chief',
        hp: 170,
        comp: 110,
        scale: 1.12,
        ai: {
          wind: [0.4, 0.65],
          heavyWind: [0.62, 0.85],
          heavyChance: 0.35,
          combo: 2,
          comboChance: 0.5,
          think: [0.55, 0.95],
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
  ];

  /* ---------- the verse ---------- */
  const VERSE = {
    title: 'A shairi at the overlook',
    sub: "Rustaveli's verse form: four long lines that all end on one rhyme.",
    lines: [
      'The sun goes down behind the hills, a fire without a flame,',
      'and somewhere in this empty land a stranger weeps a name;',
    ],
    slots: [
      {
        options: [
          'the wind is cold and bitter here, and I am growing tired,',
          'I swore that I would find him, though the years may bring me shame,',
          'the birds fly south, the river runs, the shadows stretch away,',
        ],
        correct: 1,
      },
      {
        options: [
          'and so I will ride home again and sleep inside the hall.',
          'the mountains are so very large, and I am very small.',
          'for what is given freely is the only thing we claim.',
        ],
        correct: 2,
      },
    ],
    reward: 'Your heart is steadier for it: +15 max health in every duel from now on.',
  };

  /* ---------- scenes: Arabia ---------- */
  function* sceneIntro() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Music.set('court');
    });
    yield prepareRegion('hunt');
    yield card(
      [
        {
          small: "Tiger's Skin",
          title: 'Chapter 1: The Weeping Knight',
          sub: "After Shota Rustaveli's The Knight in the Panther's Skin",
        },
        'In Arabia there ruled a king named Rostevan: just, generous, and growing old.',
        'He had no son, only a daughter, Tinatin, as bright as the sun. He asked his viziers whether she should rule after him. "A lion\'s cubs are lions alike," they answered, "be they male or female."',
        'So while he still lived, he set the crown on her head with his own hands. That same day Tinatin opened her treasury and gave everything away, as her father had taught her: what you give away is yours; what you keep is lost.',
        'Yet at the feast the old king hung his head. No one in Arabia, he said, had learned the knightly arts from him, except his commander Avtandil, and him only a little.',
        'Avtandil, who loved Tinatin in secret, smiled, and challenged his king to a contest of the bow. So at dawn they rode out to the royal hunting grounds.',
      ],
      'palace',
    );
    yield act(() => {
      Story.flag('introDone');
      Story.enterRegion('hunt');
    });
    yield fade(0, 1.2);
    yield narrate(
      'The royal hunting grounds, at dawn. Ride with WASD or the arrow keys, and hold Shift to gallop. The gold star always points to what comes next.',
    );
  }

  function* talkKing() {
    const S = Story;
    if (!S.has('talkedKing')) {
      yield say(
        'King Rostevan',
        'Avtandil. Have you come to smile at me again, the way you smiled at the feast last night?',
      );
      yield say(
        'Avtandil',
        'My king, you said no man in Arabia was your equal with the bow. I only asked leave to prove you wrong.',
      );
      yield say(
        'King Rostevan',
        'Ha! You challenge your king? Good. That is the first thing that has made me laugh in a month. The wager stands: whoever loses goes bareheaded for three days.',
      );
      yield say(
        'King Rostevan',
        'Twelve of my men will bring my arrows and count my kills. Shermadin alone will do the same for you, and they will tell us the truth.',
      );
      yield say(
        'King Rostevan',
        'But first, loosen your arm. Shermadin has been telling everyone that his wooden sword is quicker than your steel.',
      );
      yield act(() => S.flag('talkedKing'));
    } else if (!S.has('sparred')) {
      yield say('King Rostevan', 'Go on, then. Shermadin is by the tents, sharpening his tongue.');
    } else {
      yield say('King Rostevan', 'Patience. Let us see what the beaters drive out of the reeds.');
    }
  }
  function* talkShermadin() {
    if (!Story.has('talkedKing')) {
      yield say('Shermadin', 'My lord! The king has been asking for you. He is by the fire.');
      return;
    }
    if (!Story.has('sparred')) {
      yield say('Shermadin', 'My lord! They say you have grown slow, sitting all day at court.');
      const choice = yield choose('Avtandil', 'Slow? Pick up your stick, Shermadin.', [
        'Spar with him. (Begins Duel I.)',
        'Not yet.',
      ]);
      if (choice === 1) {
        yield say(
          'Shermadin',
          'Whenever you are ready, my lord. I will be right here, getting faster.',
        );
        return;
      }
      yield duel(0);
      yield say(
        'Shermadin',
        'Fine, fine! Your arm is as quick as ever. I will stop telling stories.',
      );
      yield say(
        'Shermadin',
        'The beaters are driving in the herds. The king has ridden on across the plain; we will find him resting by the stream.',
      );
      yield act(() => {
        Story.flag('sparred');
        Story.populate();
      });
    } else {
      yield say('Shermadin', 'Look at the king, my lord. He is smiling again.');
    }
  }
  const SERVANT_LINES = [
    'The beaters went out before dawn, my lord. The deer are by the flowering meadow.',
    'Tinatin gave away her whole treasury yesterday. Every soldier in the camp is wearing something of hers.',
    'They say Tinatin will rule as well as her father. I hope I live to see it.',
  ];

  function* sceneStream() {
    const knight = World.npc('knight');
    const horse = World.npc('knightHorse');
    yield narrate(
      'All morning the king and Avtandil shot across the plain, until the game fled into the woods where no horse could follow. Now they rest in the shade by the stream, and the counters come to give their verdict.',
    );
    yield say(
      "King's man",
      'We will tell the truth, my king, and you may kill us for it. You shot well. But Avtandil killed more than you by a score, and he missed nothing he aimed at.',
    );
    yield say(
      'King Rostevan',
      'Then I go bareheaded for three days, and gladly! I taught him that arm myself.',
    );
    yield focusOn(1780, 630, 'knight');
    yield say('King Rostevan', 'Avtandil, look. Across the water. Who is that?');
    yield wait(0.4);
    yield narrate(
      "A knight sat on the far bank, holding a black horse by the reins. He wore a panther's skin, and a hat of panther skin, and he held a whip thicker than a man's arm. He was weeping, and his tears fell into the stream.",
    );
    yield say(
      'King Rostevan',
      'I have never seen him at my court. You there: go and ask him who he is, and bring him to me.',
    );
    yield walk('serv1', 1810, 610, 90);
    yield say(
      "King's man",
      'My lord knight! The king of Arabia asks your name. Will you come and speak with him?',
    );
    yield wait(0.8);
    yield narrate('The knight did not look up. He did not seem to hear a word.');
    yield walk('serv1', 1570, 560, 100);
    yield say("King's man", 'My king, he did not even turn his head. He only weeps.');
    yield say(
      'King Rostevan',
      'He ignores a king? Then take your weapons and bring him by force. All twelve of you, go!',
    );
    yield act(() => {
      knight.weeping = false;
      World.face(knight, 1700, 650);
    });
    yield narrate(
      'At the clank of their armour the stranger looked up at last. He wiped away his tears, made fast his sword and quiver, and mounted his horse.',
    );
    yield act(() => {
      horse.visible = false;
      knight.mounted = true;
      knight.horse = '#1c1714';
    });
    yield walkAll(
      [
        ['serv1', 1795, 585],
        ['serv2', 1790, 650],
        ['serv3', 1800, 715],
      ],
      120,
    );
    yield act(() => sfx('clang'));
    yield wait(0.3);
    yield act(() => sfx('clang'));
    yield narrate(
      'When they laid hands on him, he never drew his sword. He dashed one man against another, and struck with his whip, and men fell dead on the bank.',
    );
    yield walkAll([
      ['serv1', 1600, 520, 220],
      ['serv2', 1560, 700, 220],
      ['serv3', 1620, 800, 220],
    ]);
    yield say('King Rostevan', 'After him! Avtandil, ride!');
    yield walk('knight', 2050, 450, 230);
    yield walk('knight', 2380, 160, 280);
    yield act(() => {
      knight.visible = false;
    });
    yield fade(1, 0.8);
    yield narrate(
      'The king and Avtandil mounted and rode after him. When the stranger saw the king coming, he struck his horse with his whip, and in that moment he was gone, as if the earth had swallowed him. They found no hoofprint, no trace at all.',
    );
    yield act(() => {
      World.focus = null;
      Story.flag('streamSeen');
    });
    yield* sceneTinatin();
  }

  function* sceneTinatin() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
    });
    yield card(
      [
        'The king went home in silence, and the harps fell silent in his hall.',
        'Tinatin counselled him: "If he was a man of flesh, others will have seen him. Send men to the four corners of the world, and you will know." For a year the king\'s men searched, and came back with nothing.',
        '"Then he was an evil spirit, sent to spoil my joy," said the king, and he put away his grief. But Tinatin could not put it away. At last she sent for Avtandil.',
      ],
      null,
    );
    yield act(() => {
      Stage.open('hall', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilCourt', x: 430, facing: 1 },
        { id: 'tin', name: 'Tinatin', look: 'tinatin', x: 850, facing: -1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield say(
      'Tinatin',
      'Avtandil. Do you remember the stranger you and my father saw by the stream, wiping away his tears?',
    );
    yield say('Avtandil', 'I remember him, my queen. I have not slept well since.');
    yield say(
      'Tinatin',
      'Nor have I. Since that day I cannot stop thinking of him. I know that you love me; I have seen it from afar. So I ask this of you, as a knight and as my lover: find him, to the ends of the earth.',
    );
    yield say(
      'Tinatin',
      'Search three years. If you find him, come back and tell me, and I will be yours. If you do not, I will believe he was a vision, and you will find me waiting, unfaded.',
    );
    yield say(
      'Tinatin',
      'And I swear it: if I marry anyone but you, even if the sun itself became a man for me, may I be shut out of Paradise forever.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'kneel';
    });
    const choice = yield choose('Avtandil', 'Avtandil kneels before the queen.', [
      '"I swear it. I will find him, or die searching."',
      '"I will try, my queen, though I do not know where the world ends."',
    ]);
    yield act(() => {
      Stage.actor('avt').base = 'heart';
    });
    if (choice === 0) {
      yield say('Avtandil', 'I swear it. I will find him, or die searching.');
      yield say(
        'Tinatin',
        "Then go with my blessing. A man who keeps his oath is worth more than a king's treasury.",
      );
    } else {
      yield say('Avtandil', 'I will try, my queen, though I do not know where the world ends.');
      yield say(
        'Tinatin',
        'An honest answer. Doubt is no shame, so long as you do not stop walking.',
      );
    }
    yield act(() =>
      Story.ledgerAdd(
        'oath',
        choice === 0
          ? 'To Tinatin: find the knight in the panther skin within three years, or die searching. (Sworn with pride.)'
          : 'To Tinatin: find the knight in the panther skin within three years. (Sworn honestly, with doubt.)',
      ),
    );
    yield say(
      'Avtandil',
      'The king will never let his commander go for three years. But he will let me ride the borders, to proclaim your reign and bring the rebels to heel. I will ask for that.',
    );
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield prepareRegion('oasis');
    yield card(
      [
        'The king gave his leave gladly, and kissed Avtandil like a son.',
        'Avtandil rode to his own city and made his faithful Shermadin lord in his place. "Wait for me three years," he told him. "If I do not come back, tell the king I am dead, and give my treasure to the poor." Then he slipped away from his own men, and rode out alone.',
      ],
      'road',
    );
    yield act(() => {
      Story.flag('leftHome');
      Story.flag('searchBegun');
      Story.enterRegion('oasis');
    });
    yield fade(0, 1);
    yield narrate(
      'The first year: the caravan roads of the south, where every traveller in the world passes sooner or later. Ask after the knight. The gold star points to the next lead; the white feather, to things you may do if you wish.',
    );
  }

  /* ---------- scenes: the wild country ---------- */
  function* sceneAmbush() {
    const player = World.player;
    const b = World.npc('bandit');
    yield act(() => {
      b.visible = true;
      b.x = player.x + 260;
      b.y = player.y - 60;
    });
    yield walk('bandit', player.x + 80, player.y - 8, 170);
    yield act(() => World.face(b, player.x, player.y));
    yield say(
      'Road bandit',
      "That's a fine horse, stranger. A fine sword, too. Leave them both and walk on, and you keep your skin.",
    );
    const choice = yield choose(
      'Avtandil',
      'I have ridden for three years. I am in no mood for this.',
      ['Draw your sword.', 'Offer him your purse instead.'],
    );
    if (choice === 1) {
      yield say('Road bandit', "Your purse? Ha! I'll take the purse AND the horse.");
      yield act(() =>
        Story.ledgerAdd(
          'deed',
          'Offered a road bandit your purse rather than your sword. He wanted both.',
        ),
      );
    }
    const result = yield duel(1);
    yield* judged(result, 'roadBandit', 'the road bandit', 'and took his purse.');
    yield act(() => {
      b.visible = false;
      Story.flag('banditDone');
    });
  }
  function* talkTraveller() {
    if (Story.has('travellersMet')) {
      yield say(
        'Traveller',
        'East, through the pass, toward the cliffs. He rides slowly. God keep you, rider.',
      );
      return;
    }
    yield say(
      'Traveller',
      'Peace, rider! We took you for a brigand. Help us if you can, or weep with us if you cannot.',
    );
    yield say(
      'Traveller',
      'We are three brothers, from a fortress in Khataeti. We came here to hunt, and today we sent our men home and stayed to settle which of us three is the best archer.',
    );
    yield say(
      'Traveller',
      "Then a knight came riding by on a black horse, clad in a panther's skin, as bright as the sun. We were bold, and wanted to seize him. Our youngest brother begged for the honour.",
    );
    yield say(
      'Traveller',
      'The knight had no sword in his hand. He struck our brother once on the head with his whip, and rode on as if nothing had happened.',
    );
    yield say('Avtandil', 'Nearly three years, and at last. Which way did he go?');
    yield say(
      'Traveller',
      'East, through the pass, toward the cliffs. He was not hurrying. Ride now and you may still see his dust.',
    );
    const choice = yield choose(
      'Avtandil',
      'Their wounded brother lies by the fire, pale, his head bleeding.',
      [
        'Give them your camp, your fire and your meat, and let the wounded man rest.',
        'Thank them and ride on.',
      ],
    );
    if (choice === 0) {
      yield say(
        'Traveller',
        'You are kind, stranger. What you give away is yours, the old people say. What you keep is lost.',
      );
      yield act(() => {
        Story.state.maxHp += 10;
        Story.ledgerAdd(
          'deed',
          'Gave your camp and your meat to the wounded brothers. (+10 max health)',
        );
      });
    } else {
      yield say('Traveller', 'Go well, then.');
    }
    yield act(() => Story.flag('travellersMet'));
  }
  function* talkWounded() {
    yield say(
      'Wounded traveller',
      'One blow, with a whip. He did not even look angry, only sad. I have never seen a face so beautiful, or so full of grief.',
    );
  }
  function* sceneVerse() {
    yield narrate(
      'From the overlook the whole wild country lay below, gold and red with autumn. Avtandil sat on the warm rock and let the words come.',
    );
    yield shairi(VERSE);
    yield act(() => {
      Story.state.maxHp += 15;
      Story.flag('verseDone');
      Story.ledgerAdd('deed', 'Composed a shairi at the overlook. (+15 max health)');
      const vista = World.npc('vista');
      if (vista) vista.visible = false;
    });
  }
  function* sceneChief() {
    yield focusOn(2010, 900, 'chief');
    yield say(
      'Robber chief',
      'Stop there. This pass is mine, and everyone who crosses it pays. You look like a man who can pay a great deal.',
    );
    yield say('Avtandil', "I am looking for a knight in a panther's skin.");
    yield say(
      'Robber chief',
      'Then you are a fool twice over. Whatever passed this way, it did not stop to pay me, and neither will you, it seems. Pay me, or bleed.',
    );
    let D = 2;
    if (Story.has('spared_roadBandit')) {
      yield say(
        'Road bandit',
        'Chief... that is the one who let me live, on the road. I will not draw on him.',
      );
      yield narrate(
        'The road bandit you spared sheathed his sword and walked off into the rocks, and the other robber went with him. The chief stood alone.',
      );
      yield hide('hench1', 'hench2');
      yield act(() => {
        Story.ledgerAdd(
          'deed',
          'The road bandit you spared would not fight you at the pass, and took the other robber with him. Sparing paid: the chief stands alone.',
        );
      });
      D = { ...DUELS[2], key: 'chiefAlone', foe: { ...DUELS[2].foe, hp: 130 } };
    }
    yield focusOn(null);
    const result = yield duel(D);
    yield* judged(result, 'chief', 'the robber chief', 'and took the tolls of his pass.');
    if (result && result.mercy === 'spare') {
      yield act(() => Mercy.spare('the robber chief in the pass below the cliffs'));
    }
    yield act(() => {
      for (const id of ['chief', 'hench1', 'hench2']) {
        const n = World.npc(id);
        if (n) n.visible = false;
      }
      Story.flag('chiefDone');
    });
    yield narrate(
      "His men scatter into the rocks. The pass is open. Avtandil followed the knight's trail for two days and two nights, without stopping to eat, until high cliffs rose before him, full of caves.",
    );
  }
  function* sceneCave() {
    yield narrate(
      '"If I ride up to a madman, one of us will kill the other," Avtandil told himself. He tied his horse at the foot of a great tree, climbed it, and watched.',
    );
    yield act(() => {
      World.player.mounted = false;
      World.focus = { x: 2600, y: 640 };
      World.addNpc({
        id: 'tariel',
        name: 'Tariel',
        look: 'tariel',
        x: 2860,
        y: 700,
        ang: Math.PI,
        mounted: true,
        horse: '#1c1714',
        ghost: true,
      });
    });
    yield walk('tariel', 2640, 640, 150);
    yield act(() => {
      const a = World.npc('asmat');
      a.visible = true;
      a.x = 2575;
      a.y = 590;
    });
    yield walk('asmat', 2585, 625, 50);
    yield narrate(
      'A young woman in a black mantle came out of the cave to meet him. They held each other and wept until the rocks rang with it. Then she led his horse inside, and they went in together.',
    );
    yield wait(0.8);
    yield narrate(
      'At dawn she saddled the black horse for him. They wept again, and he rode away across the plain, back the way he had come.',
    );
    yield walk('tariel', 2860, 760, 220);
    yield act(() => {
      World.npc('tariel').visible = false;
      World.focus = null;
      World.player.mounted = true;
      Story.flag('caveSeen');
    });
    yield narrate(
      'The woman stood alone at the mouth of the cave. "God has arranged this well for me," thought Avtandil. "She will tell me who he is, and I need not fight him."',
    );
  }
  function* sceneAsmat() {
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open(
        'caveDusk',
        [
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 380, facing: 1 },
          { id: 'asm', name: 'Asmat', look: 'asmat', x: 760, facing: -1 },
        ],
        { leaves: 14 },
      );
      Music.set('sad');
    });
    yield fade(0, 0.6);
    yield narrate(
      "Avtandil rode up to the cave. The woman ran out, thinking her lord had come back. When she saw a stranger's face she cried out and fled for the rocks, but he leapt from his horse and caught her like a partridge in a net.",
    );
    yield say('Asmat', 'Tariel! Tariel, help me!');
    yield say(
      'Avtandil',
      'Hush. What harm can I do you? I am only a man. Tell me who he is, the knight who just rode away, and I will do nothing else to you.',
    );
    yield say(
      'Asmat',
      'If you are mad, come to your senses and let me go. Ask me once, and a hundred times I will tell you no. That story cannot even be written with a pen.',
    );
    const choice = yield choose(
      'Avtandil',
      'Nearly three years, and the only person who knows will not speak.',
      [
        'Seize her by the hair, and put your knife to her throat.',
        'Let her go, sit down apart from her, and weep.',
      ],
    );
    if (choice === 0) {
      yield say('Avtandil', 'Tell me, or as God may kill my enemies, so I will kill you.');
      yield say(
        'Asmat',
        'Then kill me. Death would only free me from weeping. Dead, I will have no head to answer you with.',
      );
      yield narrate(
        '"This is not the way," Avtandil told himself. He let her go, sat down apart from her, and began to weep.',
      );
      yield act(() =>
        Story.ledgerAdd(
          'deed',
          'Seized Asmat and put a knife to her throat; then let her go and wept.',
        ),
      );
    } else {
      yield narrate(
        '"Force will not open her," Avtandil told himself. He let her go, sat down apart from her, and began to weep.',
      );
      yield act(() =>
        Story.ledgerAdd('deed', 'Caught Asmat, then let her go and pleaded with tears.'),
      );
    }
    yield narrate(
      'She sat frowning a long while. But seeing him weep, her heart softened, and she wept too.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'kneel';
    });
    yield say(
      'Avtandil',
      'Sister, a lover is pitied even by his enemies. I am a lover. My sun sent me to find that knight, and for nearly three years I have searched the world. Make me your prisoner or set me free; give me life, or kill me.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'stand';
    });
    yield say(
      'Asmat',
      'That is better than what you tried before. You have found in me a sister, more than a sister.',
    );
    yield say(
      'Asmat',
      'His name is Tariel. I am Asmat. More than that I cannot tell you; his story, only he can tell. Wait here. He may come soon, or late; I never know.',
    );
    yield fade(1, 1);
    yield act(() => {
      Stage.open(
        'caveNight',
        [
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: -160, facing: 1 },
          { id: 'asm', name: 'Asmat', look: 'asmat', x: 680, facing: -1 },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 1380, facing: -1 },
        ],
        { fire: [520, GROUND + 8] },
      );
    });
    yield card(
      [
        'They heard a splash in the stream below. Tariel was coming back, far sooner than Asmat had thought. She hid Avtandil inside the cave.',
      ],
      null,
    );
    yield fade(0, 1);
    yield stageWalk('tar', 900);
    yield act(() => {
      Stage.actor('tar').base = 'grief';
    });
    yield say('Asmat', 'Why have you come back so soon, my lord?');
    yield say(
      'Tariel',
      'I came upon a king hunting on the plain, with a great army. I could not bear to see men. I hid in the woods, and came home.',
    );
    yield say(
      'Asmat',
      'You roam alone with the beasts, and you will speak to no man. If I found you a man who came to you of his own free will, would you swear not to kill him, nor do him any harm?',
    );
    yield say(
      'Tariel',
      'If you can show me such a man, I will be glad of it. By the love of her for whom I wander, I swear: I will do him no harm.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'stand';
    });
    yield stageWalk('avt', 360);
    yield narrate(
      'When they saw each other, they were not shy, though they were strangers. They embraced and kissed, and sat down together, and wept.',
    );
    yield say('Tariel', 'Who are you? Where have you come from?');
    yield say(
      'Avtandil',
      'I am Avtandil, of the court of Arabia. Do you remember the king by the stream, whose men you struck down with your whip? I was with him. My lady, his daughter, sent me to find you.',
    );
    yield say(
      'Tariel',
      "I remember. I pitied your king, for his crown's sake, so I did not touch him. I only fled.",
    );
    yield say(
      'Tariel',
      'You have searched the world for a stranger because a lover must pity a lover. Then you have earned the truth. I will tell you who I am, and why I wear the skin of a panther, even if the telling burns me. It begins in India.',
    );
    yield act(() => Story.flag('asmatMet'));
    yield* sceneEnd();
  }
  function* sceneEnd() {
    yield fade(1, 1.2);
    yield act(() => Stage.close());
    const lines = Story.chapterLedger()
      .map(entry => (entry.kind === 'oath' ? '◆ ' : '• ') + entry.text)
      .join('\n');
    yield card(
      [
        { small: 'End of Chapter 1', title: 'The Weeping Knight' },
        "Avtandil's oath ledger:\n" + (lines || 'Empty.'),
      ],
      'night',
    );
    yield act(() => Story.nextChapter());
  }

  /* ---------- the three-year search ----------
   Invented around stanzas 128-133. Each year Avtandil follows a rumour of a knight in a spotted skin, and each turns
   out false: in the poem no one he asked had seen Tariel. Fights on the way follow one rule. Finishing a beaten man
   pays now (what he carried); sparing pays later: the Leopard rides with you in the mountains, the captain of the pass
   helps you at the port, the road bandit will not fight you at the cliffs, and the robber chief may find you in a
   later chapter (engine/field.js Mercy). */
  Object.assign(LOOK, {
    leopard: {
      ...LOOK.bandit,
      cloth: '#c9a45a',
      clothDark: '#8e6e34',
      spots: '#3a2410',
      hat: 'cap',
      capCol: '#c9a45a',
      mask: false,
      moustache: true,
      coat: 0.5,
      sash: '#5a2a18',
      cape: '#b08a44',
    },
    leopardHerd: {
      ...LOOK.traveller,
      cloth: '#8a7a5a',
      clothDark: '#5e5240',
      scarf: '#c9a45a',
      moustache: true,
      noSword: false,
    },
    leopardBrother: {
      ...LOOK.bandit,
      cloth: '#7a5a34',
      clothDark: '#523c22',
      spots: '#2a1a0c',
      mask: false,
      beard: true,
      scarf: '#5a2a18',
      coat: 0.4,
    },
    caravanMaster: {
      ...LOOK.servant,
      cloth: '#2d5a6a',
      clothDark: '#1e3e4a',
      trim: '#d9a441',
      sash: '#d9a441',
      turban: '#d9c49a',
      beard: true,
      coat: 0.85,
    },
    innkeeper: {
      ...LOOK.servant,
      cloth: '#9a6a3a',
      clothDark: '#6e4a26',
      turban: '#f0e6d0',
      coat: 0.7,
      moustache: true,
    },
    widow: { ...LOOK.asmat, cloth: '#4a3a4a', clothDark: '#2e242e', veil: '#d8cdb8' },
    pilgrim: {
      ...LOOK.traveller,
      cloth: '#e0d6c0',
      clothDark: '#b0a68e',
      scarf: '#ffffff',
      beard: true,
    },
    elder: {
      ...LOOK.traveller,
      cloth: '#5a4a3a',
      clothDark: '#3e3328',
      hat: 'cap',
      capCol: '#3a2a1c',
      beard: true,
      hair: '#d8d4cc',
      coat: 0.8,
    },
    shepherd: {
      ...LOOK.traveller,
      cloth: '#7a6a4a',
      clothDark: '#544832',
      hat: 'cap',
      capCol: '#4a3a28',
      coat: 0.5,
    },
    hermit: {
      ...LOOK.traveller,
      cloth: '#8a7458',
      clothDark: '#5e4e3a',
      hat: 'scarf',
      scarf: '#cfcac0',
      hair: '#cfcac0',
      beard: true,
      coat: 0.9,
    },
    passCaptain: {
      ...LOOK.chief,
      cloth: '#3a3a44',
      clothDark: '#24242c',
      trim: '#8a8a94',
      cape: '#2a2a32',
      sash: '#6a6a74',
      mail: true,
    },
    watchman: {
      ...LOOK.traveller,
      cloth: '#3a4a5a',
      clothDark: '#26323e',
      hat: 'cap',
      capCol: '#2a3440',
      beard: true,
      noSword: false,
    },
    harbourGuard: {
      ...LOOK.servant,
      cloth: '#6a2a2a',
      clothDark: '#4a1c1c',
      turban: '#e8e0cc',
      noSword: false,
      blade: '#8a5a2b',
      wood: true,
    },
    harbourmaster: {
      ...LOOK.servant,
      cloth: '#1f4a5a',
      clothDark: '#143440',
      turban: '#e8dcc0',
      beard: true,
      coat: 0.9,
    },
    fishwife: { ...LOOK.asmat, cloth: '#5a7a8a', clothDark: '#3a5462', veil: '#e8e0cc' },
    furrier: {
      ...LOOK.servant,
      cloth: '#e4cf9a',
      clothDark: '#b9975a',
      spots: '#2a1a0c',
      turban: '#7a4a1e',
      coat: 0.8,
      moustache: true,
    },
    champion: {
      ...LOOK.shermadin,
      cloth: '#7a2a3a',
      clothDark: '#521c28',
      capCol: '#2a1a12',
      beard: true,
    },
  });
  Object.assign(PORTRAIT, {
    Innkeeper: 'innkeeper',
    'Caravan master': 'caravanMaster',
    'The widow': 'widow',
    Pilgrim: 'pilgrim',
    'The Leopard': 'leopard',
    'The village elder': 'elder',
    Shepherd: 'shepherd',
    'The herdsman': 'leopardHerd',
    'Frozen traveller': 'traveller',
    'Captain of the pass': 'passCaptain',
    "The Leopard's brother": 'leopardBrother',
    'The hermit': 'hermit',
    'A fishwife': 'fishwife',
    'The harbour watchman': 'watchman',
    'Harbour guard': 'harbourGuard',
    'The harbourmaster': 'harbourmaster',
    'The furrier': 'furrier',
    'The port champion': 'champion',
  });
  // a duel described in place (Duel.start takes one), for the fights of the search
  function fight(opts) {
    return {
      key: opts.key,
      kicker: opts.kicker,
      title: opts.title,
      where: opts.where,
      theme: opts.theme || 'road',
      bg: opts.bg,
      lesson: opts.lesson,
      spar: opts.spar,
      sparLine: opts.sparLine,
      kneelLine: opts.kneelLine,
      spareLine: opts.spareLine || 'He limps away. Let the road remember it.',
      finishLine: opts.finishLine || 'You end it.',
      foe: {
        name: opts.name,
        look: opts.look,
        hp: opts.hp,
        comp: opts.comp || 85,
        scale: opts.scale || 1,
        ai: {
          wind: [0.48, 0.64],
          heavyWind: [0.62, 0.85],
          heavyChance: 0.08,
          combo: 1,
          comboChance: 0.4,
          think: [0.75, 1.1],
          aggro: 0.58,
          switch: 0.32,
          dmg: 10,
          heavyDmg: 20,
          reach: 130,
          speed: 150,
          compRegen: 5,
          ...(opts.ai || {}),
        },
      },
    };
  }
  const NOW = 20;
  const LATER = 45; // gold: what a beaten man carried, and what a spared one brings back later
  // finishing pays now; sparing is remembered (flag spared_<key>), and pays later
  function* judged(result, key, who, took) {
    if (result && result.mercy === 'spare') {
      yield act(() => {
        Story.flag('spared_' + key);
        Story.ledgerAdd('deed', `Spared ${who}. Sparing pays later.`);
      });
    } else if (result && result.mercy === 'finish') {
      yield act(() => {
        Story.flag('finished_' + key);
        const got = Kit.gain({ gold: NOW });
        Story.ledgerAdd('deed', `Cut down ${who}, ${took} (+${got})`);
      });
    }
  }
  const hide = (...ids) =>
    act(() => {
      for (const id of ids) {
        const n = World.npc(id);
        if (n) n.visible = false;
      }
    });

  /* ----- the first year: the caravan roads ----- */
  function* talkInnkeeper() {
    const flags = Story.state.flags;
    if (!flags.rumour1) {
      yield say(
        'Innkeeper',
        'Welcome, rider. Water for your horse, a roof for you, and all the news of the roads, at the same price as the water.',
      );
      yield say(
        'Avtandil',
        "I am looking for a knight who wears a panther's skin, and a cap of the same. He weeps as he rides.",
      );
      yield say(
        'Innkeeper',
        "A panther's skin... There is a man in a spotted skin who works the south road, by the dry well. The caravans call him the Leopard. But weeping? He makes other men weep.",
      );
      const choice = yield choose('Avtandil', 'It is the first word of anything like him.', [
        '"Then I will see this Leopard for myself."',
        '"Spotted skins are common. Still, I will look."',
      ]);
      yield say(
        'Avtandil',
        choice === 0
          ? 'Then I will see this Leopard for myself.'
          : 'Spotted skins are common enough. Still, I will go and look.',
      );
      yield say(
        'Innkeeper',
        'South past the palms, then, to the dry well. And if he is your knight, tell him he owes me for three camels.',
      );
      yield act(() => Story.flag('rumour1'));
    } else if (!flags.leopardDone) {
      yield say('Innkeeper', 'South past the palms, to the dry well. Mind yourself.');
    } else if (flags.spared_leopard) {
      yield say(
        'Innkeeper',
        'They say the Leopard was seen walking north in his shirt, with no skin and no sword. You let him go? Well. God sees.',
      );
    } else {
      yield say('Innkeeper', 'The south road is quiet. The caravans will drink to you tonight.');
    }
  }
  function* talkWidow() {
    const flags = Story.state.flags;
    if (flags.ringReturned) {
      yield say(
        'The widow',
        'God keep you on your road, rider. I hope you find the one you are looking for.',
      );
      return;
    }
    if (flags.ringFound) {
      yield say('Avtandil', 'Is this the ring?');
      yield say(
        'The widow',
        'It is. It is his. I will not ask what you did to get it back. Thank you.',
      );
    } else if (flags.ringBack) {
      yield say(
        'The widow',
        "A boy came running from the south road with my husband's ring. The Leopard left it on the well-stone, he said, after a stranger spared his life. Was that you?",
      );
      yield say('Avtandil', 'It was. It seems he is not all thief.');
    } else if (!flags.widowAsked) {
      yield say(
        'The widow',
        "Rider... The Leopard robbed our caravan on the south road, and took my husband's ring. My husband did not live through that day. The ring is all I wanted to keep.",
      );
      const choice = yield choose('Avtandil', 'She does not ask for anything. She only says it.', [
        '"If I meet him, I will bring it back."',
        '"I am hunting another man. But I will keep my eyes open."',
      ]);
      yield say(
        'Avtandil',
        choice === 0
          ? 'If I meet him, I will bring it back to you.'
          : 'I am hunting another man. But I will keep my eyes open.',
      );
      yield act(() => Story.flag('widowAsked'));
      return;
    } else {
      yield say(
        'The widow',
        'The Leopard is at the dry well, on the south road. Everyone knows it, and no one goes.',
      );
      return;
    }
    yield act(() => {
      Story.flag('ringReturned');
      Story.state.maxHp += 6;
      Story.ledgerAdd('deed', "Saw a widow's ring come home to her. (+6 max health)");
    });
  }
  function* talkMaster() {
    if (Story.has('wagerDone')) {
      yield say(
        'Caravan master',
        'Forty years on the roads, and that was the best shooting I have seen. Or the worst. I forget which.',
      );
      return;
    }
    yield say(
      'Caravan master',
      "You there, with the hunter's shoulders. My drivers say no man of the desert can outshoot me. Care to wager?",
    );
    const choice = yield choose('Avtandil', 'He is already stringing his bow.', [
      'Take the wager. (Archery, optional)',
      '"Another time."',
    ]);
    if (choice === 1) {
      yield say('Caravan master', 'The butts will be here. So will I.');
      return;
    }
    const result = yield mini(
      makeArchery({
        bg: 'road',
        title: "The Caravan Master's Wager",
        sub: 'Hares, goats and an eagle over the palms. Lead the running beasts: aim ahead of them. He shoots too.',
        kinds: ['hare', 'hare', 'goat', 'eagle'],
        every: [1.0, 1.8],
        max: 3,
        time: 40,
        rival: { name: 'The caravan master', every: [2.4, 3.8], acc: 0.62 },
        hitWord: 'A clean shot!',
        endText: result =>
          result.hits > result.rival
            ? `You took ${result.hits}, he took ${result.rival}. "Well," he says to his drivers, "pay the man."`
            : `He took ${result.rival}, you ${result.hits}. "The desert is my country," he says, kindly enough.`,
      }),
    );
    const won = result && result.hits > result.rival;
    yield act(() => {
      Story.flag('wagerDone');
      if (won) {
        const got = Kit.gain({ gold: 30 });
        Story.ledgerAdd(
          'deed',
          `Beat the caravan master at the bow, and he paid the wager. (+${got})`,
        );
      } else {
        Story.ledgerAdd('deed', 'Lost a wager at the bow to the caravan master.');
      }
    });
    yield say(
      'Caravan master',
      "A knight in a panther's skin? In forty years of roads I have never seen one. Ask the Leopard on the south road; he sees everyone who passes that way, and robs most of them.",
    );
  }
  function* talkPilgrim() {
    yield say(
      'Pilgrim',
      "I have walked from beyond the sea, and I have seen a thousand faces on the road. None in a panther's skin. But a man who looks for something always finds something. Whether it is what he looked for, God decides.",
    );
  }
  function* sceneLeopard() {
    yield focusOn(1760, 1390, 'leopard');
    yield say(
      'The Leopard',
      'Another rich one, riding alone to my well! Your horse, your purse, your sword. Quickly, now.',
    );
    yield narrate(
      "A spotted skin hung from his shoulders: a leopard's, badly cured, its paws knotted at his throat. Under it was a thief's face, and no tears at all.",
    );
    yield say('Avtandil', 'I hoped you were someone else.');
    yield say('The Leopard', 'Everyone hopes that. Draw, then.');
    yield focusOn(null);
    const result = yield duel(
      fight({
        key: 'leopard',
        kicker: 'The first year',
        title: 'The Leopard',
        where: 'The dry well on the south road',
        theme: 'road',
        name: 'The Leopard',
        look: 'leopard',
        hp: 110,
        comp: 85,
        ai: { dmg: 11, comboChance: 0.45 },
        kneelLine: 'The Leopard throws down his sword and kneels in the dust.',
        spareLine: 'He runs for the dunes. What you give away is yours.',
        finishLine: 'You end it. The well is quiet.',
      }),
    );
    yield* judged(
      result,
      'leopard',
      'the Leopard of the south road',
      "and took the caravans' silver back from his saddlebags.",
    );
    if (Story.has('spared_leopard')) {
      yield say(
        'The Leopard',
        'You let me live? Then I owe you a life, and I will not forget the face of the man who gave it.',
      );
      yield narrate(
        'He pulled a ring from his belt, set it on the well-stone, and was gone into the dunes.',
      );
      yield act(() => Story.flag('ringBack'));
    } else {
      yield narrate("In his saddlebags: silver, the harness of three camels, and a woman's ring.");
    }
    yield act(() => {
      if (Story.has('finished_leopard')) Story.flag('ringFound');
    });
    yield hide('leopard', 'lhench1', 'lhench2');
    yield act(() => Story.flag('leopardDone'));
    yield narrate(
      'Not the knight. Not even close. The year was turning; the road east led on toward the mountains.',
    );
  }
  function* sceneYear1End() {
    yield fade(1, 0.8);
    yield prepareRegion('heights');
    yield card(
      [
        "A year went by on the caravan roads. Avtandil asked every traveller he met, at every well and every fire. No one had seen a knight in a panther's skin.",
        'He rode north, into the mountains where the herdsmen live and the snow comes early.',
      ],
      'road',
    );
    yield act(() => {
      Story.flag('year1Done');
      Story.enterRegion('heights');
    });
    yield fade(0, 1);
    yield narrate("The second year: the high passes. Ask in the herdsmen's village.");
  }

  /* ----- the second year: the high passes ----- */
  function* talkElder() {
    const flags = Story.state.flags;
    if (!flags.rumour2) {
      yield say(
        'The village elder',
        'A rider from the lowlands, in this season? You must be lost, or looking for something.',
      );
      yield say('Avtandil', "Looking. For a knight in a panther's skin, who weeps.");
      yield say(
        'The village elder',
        'There is a wild man in the high caves above the pass. The shepherds hear him at night, weeping, and they say he wears the skin of a beast. No one goes up there. The robbers of the pass see to that.',
      );
      const choice = yield choose(
        'Avtandil',
        "Weeping, in a beast's skin. Your heart is pounding.",
        ['"Then I go up there."', '"Robbers will not stop me."'],
      );
      yield say(
        'Avtandil',
        choice === 0 ? 'Then I go up there, today.' : 'Robbers will not stop me. Which way?',
      );
      yield say(
        'The village elder',
        'The north path, past the falls. And if you have a sword to spare: a lion has been taking our sheep on the slopes. The shepherds would bless you.',
      );
      yield act(() => Story.flag('rumour2'));
    } else if (!flags.hermitMet) {
      yield say('The village elder', 'The north path, past the falls, up to the caves.');
    } else {
      yield say(
        'The village elder',
        'So he was not your knight. Well. A hermit has his own sorrows, and the mountain keeps them.',
      );
    }
  }
  function* talkShepherd() {
    const lair = Field.cur && Field.cur.lairs[0];
    if (lair && Story.has(Field.flagKey('lair', 0))) {
      yield say(
        'Shepherd',
        'The lion is dead? Then my sheep can graze the high slope again. God bless your arm, rider.',
      );
    } else {
      yield say(
        'Shepherd',
        'At night we hear him up there, the wild man, weeping like a child. And the lion, too, on the slopes. Between the two of them, nobody sleeps.',
      );
    }
  }
  function* talkHerdsman() {
    if (Story.has('leopardAlly')) {
      yield say(
        'The herdsman',
        'When you go up to the caves, I will be at the falls. Those men know me.',
      );
      return;
    }
    yield say(
      'The herdsman',
      'You! The rider of the dry well! Do you not know me? Without the skin, I suppose not.',
    );
    yield say('Avtandil', 'The Leopard.');
    yield* leopardRepays();
  }
  function* leopardRepays() {
    yield say(
      'The herdsman',
      "Not any more. I herd another man's goats now, and I sleep better than I did. Listen: the robbers of the pass wait above the falls. I rode with men like them once. I will ride with you, and they will not take you from behind.",
    );
    yield say(
      'The herdsman',
      'And take this. It is from the silver I did not spend on wine. You gave me my life; it is a poor price for it.',
    );
    yield act(() => {
      Story.flag('leopardAlly');
      const got = Kit.gain({ gold: LATER });
      Story.ledgerAdd(
        'deed',
        `The Leopard you spared, now a herdsman, rode with you to the pass. Sparing paid. (+${got})`,
      );
    });
  }
  function* talkFrozen() {
    if (Story.has('cloakGiven')) {
      yield say(
        'Frozen traveller',
        'Your cloak is warmer than mine ever was. I will pray for you every night of my life.',
      );
      return;
    }
    yield narrate(
      'A traveller lay at the roadside, blue with cold. The robbers of the pass had taken his cloak and his horse.',
    );
    const choice = yield choose('Avtandil', 'You have one cloak, and the mountains ahead.', [
      'Give him your cloak.',
      'Ride on.',
    ]);
    if (choice === 1) {
      yield narrate('He watches you go.');
      return;
    }
    yield act(() => {
      Story.flag('cloakGiven');
      Story.state.maxHp += 8;
      Story.ledgerAdd(
        'deed',
        'Gave your cloak to a traveller freezing on the road. What you give away is yours. (+8 max health)',
      );
      const n = World.npc('frozen');
      if (n) n.pose = 'stand';
    });
    yield say(
      'Frozen traveller',
      'God... God keep you. What you give away is yours, they say. You have given me my life.',
    );
  }
  function* sceneAmbush2() {
    yield focusOn(1960, 560, 'captain');
    yield say(
      'Captain of the pass',
      'That is far enough, lowlander. Nobody goes up to the caves. The wild man up there is ours: he frightens off the curious, and we keep what they drop.',
    );
    let hp = 1;
    if (Story.has('spared_leopard')) {
      if (!Story.has('leopardAlly')) {
        yield narrate(
          "Hooves on the path behind: the Leopard, without his skin, a herdsman's staff in one hand and a sword in the other.",
        );
        yield* leopardRepays();
      }
      yield narrate(
        'The Leopard rode up beside you. "Those two are mine," he said, and the captain\'s men looked at each other and backed away down the rocks.',
      );
      yield hide('rob1', 'rob2');
    } else if (Story.has('finished_leopard')) {
      yield say(
        "The Leopard's brother",
        'Wait. I know that horse. You are the one who killed my brother at the dry well. This one is mine, captain.',
      );
      yield focusOn(null);
      const b = yield duel(
        fight({
          key: 'brother',
          kicker: 'The second year',
          title: "The Leopard's Brother",
          where: 'The pass above the falls',
          theme: 'dawn',
          name: "The Leopard's brother",
          look: 'leopardBrother',
          hp: 100,
          comp: 80,
          ai: { dmg: 10, aggro: 0.68 },
          kneelLine: 'He drops his sword and kneels, weeping for his brother.',
          spareLine: 'He stumbles away down the rocks.',
        }),
      );
      hp = b && b.hp != null ? Math.max(0.4, b.hp) : 1;
      yield* judged(b, 'brother', "the Leopard's brother", 'and that was two brothers.');
      yield hide('rob1');
    }
    yield focusOn(null);
    const result = yield duel(
      fight({
        key: 'captain',
        kicker: 'The second year',
        title: 'The Captain of the Pass',
        where: 'The pass above the falls',
        theme: 'dawn',
        lesson: 'A red glint cannot be blocked or parried. Dodge back with {Space}.',
        name: 'Captain of the pass',
        look: 'passCaptain',
        hp: 150,
        comp: 105,
        scale: 1.08,
        ai: {
          heavyChance: 0.25,
          combo: 2,
          comboChance: 0.45,
          dmg: 12,
          heavyDmg: 24,
          speed: 155,
          think: [0.65, 1.0],
        },
        kneelLine: 'The captain drops his sword. "Enough. Enough!"',
        spareLine: 'He runs for the snows, and does not look back.',
      }),
      { hpFrac: hp },
    );
    yield* judged(
      result,
      'captain',
      'the captain of the pass',
      'and took the toll he had gathered from a hundred travellers.',
    );
    yield hide('captain', 'rob1', 'rob2');
    yield act(() => Story.flag('ambushDone'));
    yield narrate('The path to the caves lies open.');
  }
  function* sceneHermit() {
    yield focusOn(2350, 300, 'hermit');
    yield act(() => {
      const h = World.npc('hermit');
      if (h) h.visible = true;
    });
    yield walk('hermit', 2350, 330, 40);
    yield narrate(
      'A wild man came out of the cave: long white hair, a beard to his waist, a goatskin over his shoulders. He was weeping.',
    );
    yield say('Avtandil', "Peace, father. I am looking for a knight in a panther's skin...");
    yield say(
      'The hermit',
      'A knight? I was a knight once, son. Then I lost what I loved, and the mountain took me in. Now I weep for her at night, and the shepherds think I am a demon.',
    );
    yield say(
      'Avtandil',
      "Have you seen another like you? Young, in a panther's skin, on a black horse?",
    );
    yield say(
      'The hermit',
      'No. But I will tell you what I know of such men, because I am one. Grief drives them away from men, toward the beasts. Do not look for him where people live. Look where no one lives at all, where even the herdsmen do not go.',
    );
    const choice = yield choose('Avtandil', 'He is right, and it is cold comfort.', [
      '"God keep you, father. May your grief end."',
      '"Come down with me. The village will take you in."',
    ]);
    yield say(
      'The hermit',
      choice === 0
        ? 'It will end when I do. Go, and find your knight.'
        : 'They would, too; they are good people. But the mountain is used to me. Go.',
    );
    yield focusOn(null);
    yield act(() => {
      Story.flag('hermitMet');
      Story.ledgerAdd(
        'deed',
        'Met the weeping hermit of the high caves. Not the knight; but he told you to look where no one lives.',
      );
    });
    yield narrate(
      'The second year was ending. The road east goes down out of the mountains, toward the sea.',
    );
  }
  function* sceneYear2End() {
    yield fade(1, 0.8);
    yield prepareRegion('port');
    yield card(
      [
        "Another year went by in the mountains and on the roads beyond them. Snow came, and went, and came again. No one had seen a knight in a panther's skin.",
        'In the spring of the third year he came down to the sea, to a port where ships come in from every shore.',
      ],
      'road',
    );
    yield act(() => {
      Story.flag('year2Done');
      Story.enterRegion('port');
    });
    yield fade(0, 1);
    yield narrate(
      'The third year: a sea port, with ships from every shore and every rumour in the world. Ask in the market.',
    );
  }

  /* ----- the third year: the sea port ----- */
  function* talkFishwife() {
    if (!Story.has('rumour3')) {
      yield say('A fishwife', 'Fish! Fresh fish! What, no basket? Then what do you want?');
      yield say('Avtandil', "A knight in a panther's skin. Have you seen one?");
      yield say(
        'A fishwife',
        "Ha! You are the second man to ask me this month. I saw him myself: a man in a panther's coat, spots and all, going down to the quay. They say he took ship for the islands. Ask at the harbour house; they write down every soul who sails.",
      );
      const choice = yield choose('Avtandil', 'Nearly three years, and a month too late?', [
        '"A month ago. I am close."',
        '"Do not tell me I have missed him by a month."',
      ]);
      yield say(
        'Avtandil',
        choice === 0
          ? 'A month ago. Then I am close at last.'
          : 'Do not tell me I have missed him by a month.',
      );
      yield say(
        'A fishwife',
        'Down the hill to the quay, then. Go on. My fish will not sell themselves while you stand there.',
      );
      yield act(() => Story.flag('rumour3'));
    } else {
      yield say('A fishwife', 'The harbour house, down by the quay. Fish! Fresh fish!');
    }
  }
  function* sceneHarbour() {
    if (Story.has('spared_captain')) {
      yield focusOn(1340, 990, 'watchman');
      yield say(
        'The harbour watchman',
        'Halt there, stranger... No. Wait. It is you. The rider of the pass.',
      );
      yield say('Avtandil', 'The captain of the pass. Here?');
      yield say(
        'The harbour watchman',
        'Watchman of the harbour now, and an honest one, God help me. You let me live, so I thought I might as well live well. What do you need?',
      );
      yield say(
        'Avtandil',
        "A knight in a panther's skin. They say he took ship from here a month ago.",
      );
      yield say(
        'The harbour watchman',
        "I know the man they mean. He took no ship. Go up to the furrier's stall at the top of the market, and you will see. And take this for your road: the first honest silver I ever earned. I would like it to go somewhere good.",
      );
      yield act(() => {
        const got = Kit.gain({ gold: LATER });
        Story.ledgerAdd(
          'deed',
          `The captain of the pass you spared, now a harbour watchman, set you on the right road. Sparing paid. (+${got})`,
        );
      });
    } else {
      yield focusOn(1260, 960, 'guard');
      yield say(
        'Harbour guard',
        'Halt! Foreigners do not come down to the quay asking questions. The harbourmaster says that is how spies come in.',
      );
      yield say('Avtandil', 'I am no spy. I am looking for a man.');
      yield say('Harbour guard', 'Tell it to my stick.');
      yield focusOn(null);
      yield duel(
        fight({
          key: 'guard',
          kicker: 'The third year',
          title: 'The Harbour Guard',
          where: 'The quay',
          theme: 'sea',
          bg: 'shore',
          spar: true,
          sparLine: 'The guard lowers his stick, out of breath. "All right, all right. Go in."',
          name: 'Harbour guard',
          look: 'harbourGuard',
          hp: 120,
          comp: 90,
          ai: { dmg: 9 },
        }),
      );
      yield say(
        'The harbourmaster',
        "A knight in a panther's skin, sailing from my quay? Not in my book. I know who the fools are talking about, though: go up to the furrier's stall, at the top of the market.",
      );
    }
    yield focusOn(null);
    yield act(() => Story.flag('harbourDone'));
  }
  function* talkHarbourmaster() {
    yield say(
      'The harbourmaster',
      Story.has('harbourDone')
        ? "The furrier's stall, at the top of the market. Ask him about his apprentice."
        : 'Every ship, every soul, every bale. It is all in my book.',
    );
  }
  function* talkFurrier() {
    const flags = Story.state.flags;
    if (!flags.harbourDone) {
      yield say(
        'The furrier',
        'Panther skins! Leopard, lynx, the finest in the world! For you, my lord, a coat fit for a king of India!',
      );
      return;
    }
    if (flags.furrierDone) {
      yield say(
        'The furrier',
        'If you find your weeping knight, my lord, send him to me. I will make him a new coat for nothing.',
      );
      return;
    }
    yield say(
      'The furrier',
      'Panther skins! Leopard, lynx, the finest in the world! For you, my lord, a coat fit for a king of India!',
    );
    yield say('Avtandil', 'Your apprentice. He wore one of these down to the quay, a month ago.');
    yield say(
      'The furrier',
      'He did! He walked up and down all day in it, and sold three. People here think it is the fashion in India. Is that what brought you? A coat?',
    );
    yield say(
      'Avtandil',
      "No. A man. The one man in the world who wears a panther's skin for grief, and not for fashion.",
    );
    yield say(
      'The furrier',
      'Then I am sorry, my lord. I have sold a hundred skins, and never one to a man who wept.',
    );
    yield narrate(
      'Avtandil walked out of the market and sat down on the sea wall. Nearly three years: every road, every well, every fire. And nothing.',
    );
    const choice = yield choose('Avtandil', 'The sea is very wide.', [
      '"One more road. Then home, and I tell her it was a vision."',
      '"I swore it. I will look until the last day."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'One more road. Then home, and I will tell her it was a vision.'
        : 'I swore it. I will look until the very last day.',
    );
    yield act(() => Story.flag('furrierDone'));
    yield narrate('The road east leads inland, into wild country where no one lives.');
  }
  function* talkChampion() {
    if (Story.has('champDone')) {
      yield say(
        'The port champion',
        'Six years unbeaten, and a stranger off the road ends it. Come back next spring and give me my revenge.',
      );
      return;
    }
    yield say(
      'The port champion',
      "You have a soldier's walk, stranger. Every spring I stand in this square and fight any man who wants to try me. Wooden blades; nobody dies. Nobody has beaten me in six years.",
    );
    const choice = yield choose('Avtandil', 'A crowd is already gathering.', [
      'Take up a wooden blade. (A bout, optional)',
      '"Another time."',
    ]);
    if (choice === 1) {
      yield say('The port champion', 'They all say that.');
      return;
    }
    yield duel(
      fight({
        key: 'champ',
        kicker: 'A bout in the square',
        title: 'The Port Champion',
        where: 'The market square',
        theme: 'sea',
        bg: 'shore',
        spar: true,
        sparLine:
          'The champion lowers his blade, laughing. "Six years! Well, it had to end some time."',
        name: 'The port champion',
        look: 'champion',
        hp: 150,
        comp: 110,
        scale: 1.06,
        ai: {
          heavyChance: 0.18,
          combo: 2,
          comboChance: 0.5,
          dmg: 11,
          heavyDmg: 20,
          speed: 160,
          think: [0.65, 1.0],
        },
      }),
    );
    yield act(() => {
      Story.flag('champDone');
      const got = Kit.gain({ gold: 30 });
      Story.ledgerAdd(
        'deed',
        `Beat the port champion in the square, with wooden blades. The crowd's wagers came to you. (+${got})`,
      );
    });
  }
  function* sceneSearchEnd() {
    yield fade(1, 0.8);
    yield prepareRegion('wild');
    yield card(
      [
        "He searched the whole face of the earth, asking every traveller he met. No one had seen a knight in a panther's skin.",
        'Two years and nine months went by. He had decided to turn home when, in a wild country where he had seen no man for a month...',
      ],
      'road',
    );
    yield act(() => {
      Story.flag('year3Done');
      Story.enterRegion('wild');
    });
    yield fade(0, 1);
    yield narrate(
      'The wild country, nearly three years later. Somewhere out here is the knight. The gold star points the way; the white feather marks something you may do if you wish.',
    );
  }

  /* ---------- chapter hooks: who is where, what triggers what, where the star points ---------- */
  const CHAPTER = {
    num: 1,
    short: 'Chapter 1',
    title: 'Chapter 1: The Weeping Knight',
    saveKey: 'tigersSkin.ch1',
    hero: { name: 'Avtandil', look: 'avtandil' },
    maxHp: 100,
    titleBg: 'dusk',
    titleLeaf: '#e0893a',
    demo: [
      { name: 'Avtandil', look: 'avtandil', x: 470, facing: 1, state: 'stand' },
      { name: 'Tariel', look: 'tariel', x: 810, facing: -1, state: 'grief' },
    ],
    intro: sceneIntro,
    resume(flags) {
      if (!flags.introDone) return { scene: sceneIntro };
      if (!flags.leftHome) {
        return flags.streamSeen ? { region: 'hunt', scene: sceneTinatin } : { region: 'hunt' };
      }
      // saves from before the search was playable went straight to the wild country
      if (!flags.searchBegun || flags.year3Done) {
        return flags.asmatMet ? { region: 'wild', scene: sceneEnd } : { region: 'wild' };
      }
      return { region: flags.year2Done ? 'port' : flags.year1Done ? 'heights' : 'oasis' };
    },
    populate(flags, add, key) {
      if (key === 'hunt') {
        if (!flags.sparred) {
          add({
            id: 'rostevan',
            name: 'King Rostevan',
            look: 'rostevan',
            x: 660,
            y: 790,
            ang: Math.PI,
            talk: talkKing,
          });
          add({
            id: 'shermadin',
            name: 'Shermadin',
            look: 'shermadin',
            x: 700,
            y: 900,
            ang: Math.PI,
            talk: talkShermadin,
          });
          SERVANT_LINES.forEach((line, i) =>
            add({
              id: 'camp' + i,
              name: "King's man",
              look: 'servant',
              x: [330, 540, 470][i],
              y: [720, 610, 990][i],
              ang: Math.random() * TAU,
              talk: function* () {
                yield say("King's man", line);
              },
            }),
          );
        } else if (!flags.streamSeen) {
          add({
            id: 'rostevan',
            name: 'King Rostevan',
            look: 'rostevan',
            x: 1600,
            y: 600,
            ang: 0,
            mounted: true,
            talk: talkKing,
          });
          add({
            id: 'shermadin',
            name: 'Shermadin',
            look: 'shermadin',
            x: 1560,
            y: 720,
            ang: 0,
            talk: talkShermadin,
          });
          add({
            id: 'serv1',
            name: "King's man",
            look: 'servant',
            x: 1555,
            y: 545,
            ang: 0,
            ghost: true,
          });
          add({
            id: 'serv2',
            name: "King's man",
            look: 'servant',
            x: 1520,
            y: 760,
            ang: 0,
            ghost: true,
          });
          add({
            id: 'serv3',
            name: "King's man",
            look: 'servant',
            x: 1620,
            y: 790,
            ang: 0,
            ghost: true,
          });
          add({
            id: 'knightHorse',
            name: 'Black horse',
            look: 'tariel',
            x: 1905,
            y: 600,
            ang: -2.2,
            mounted: true,
            riderless: true,
            horse: '#1c1714',
            ghost: true,
          });
          add({
            id: 'knight',
            name: 'The knight',
            look: 'tariel',
            x: 1865,
            y: 640,
            ang: Math.PI,
            weeping: true,
            ghost: true,
          });
        }
      } else if (key === 'wild') {
        if (!flags.banditDone) {
          add({
            id: 'bandit',
            name: 'Road bandit',
            look: 'bandit',
            x: 900,
            y: 860,
            visible: false,
            ghost: true,
          });
        }
        add({
          id: 'trav',
          name: 'Traveller',
          look: 'traveller',
          x: 1215,
          y: 595,
          ang: 0.4,
          talk: talkTraveller,
        });
        add({
          id: 'wounded',
          name: 'Wounded traveller',
          look: 'traveller',
          x: 1290,
          y: 665,
          ang: 0.3,
          pose: 'lie',
          talk: talkWounded,
          reach: 70,
        });
        [
          [1185, 680],
          [1320, 610],
          [1205, 545],
          [1330, 560],
        ].forEach(([x, y], i) =>
          add({
            id: 'tr' + i,
            name: 'Traveller',
            look: 'traveller',
            x,
            y,
            ang: Math.atan2(645 - y, 1250 - x),
            talk: talkTraveller,
          }),
        );
        if (!flags.verseDone) {
          add({
            id: 'vista',
            name: 'Overlook',
            spot: true,
            x: 1060,
            y: 1440,
            reach: 120,
            prompt: 'Sit and compose a verse',
            talk: sceneVerse,
          });
        }
        if (!flags.chiefDone) {
          add({ id: 'chief', name: 'Robber chief', look: 'chief', x: 2010, y: 900, ang: Math.PI });
          add({ id: 'hench1', name: 'Robber', look: 'bandit', x: 2040, y: 845, ang: Math.PI });
          add({ id: 'hench2', name: 'Robber', look: 'bandit', x: 2040, y: 955, ang: Math.PI });
        }
        add({
          id: 'asmat',
          name: 'Asmat',
          look: 'asmat',
          x: 2585,
          y: 625,
          ang: Math.PI * 0.75,
          visible: !!flags.caveSeen,
          talk: sceneAsmat,
          prompt: 'Speak with the woman',
        });
      } else if (key === 'oasis') {
        add({
          id: 'innkeeper',
          name: 'Innkeeper',
          look: 'innkeeper',
          x: 1330,
          y: 775,
          ang: Math.PI / 2,
          talk: talkInnkeeper,
        });
        add({
          id: 'widow',
          name: 'The widow',
          look: 'widow',
          x: 1160,
          y: 860,
          ang: 0,
          talk: talkWidow,
        });
        add({
          id: 'master',
          name: 'Caravan master',
          look: 'caravanMaster',
          x: 940,
          y: 440,
          ang: Math.PI,
          talk: talkMaster,
        });
        add({
          id: 'pilgrim',
          name: 'Pilgrim',
          look: 'pilgrim',
          x: 1560,
          y: 865,
          ang: 2.5,
          talk: talkPilgrim,
        });
        if (!flags.leopardDone) {
          add({
            id: 'leopard',
            name: 'The Leopard',
            look: 'leopard',
            x: 1760,
            y: 1385,
            ang: -2.4,
            ghost: true,
          });
          add({
            id: 'lhench1',
            name: 'Bandit',
            look: 'bandit',
            x: 1830,
            y: 1420,
            ang: -2.6,
            ghost: true,
          });
          add({
            id: 'lhench2',
            name: 'Bandit',
            look: 'banditB',
            x: 1700,
            y: 1450,
            ang: -2.0,
            ghost: true,
          });
        }
      } else if (key === 'heights') {
        add({
          id: 'elder',
          name: 'The village elder',
          look: 'elder',
          x: 1250,
          y: 880,
          ang: Math.PI,
          talk: talkElder,
        });
        add({
          id: 'shepherd',
          name: 'Shepherd',
          look: 'shepherd',
          x: 1370,
          y: 870,
          ang: 2.6,
          talk: talkShepherd,
        });
        if (flags.spared_leopard) {
          add({
            id: 'herdsman',
            name: 'The herdsman',
            look: 'leopardHerd',
            x: 1210,
            y: 1010,
            ang: -0.6,
            talk: talkHerdsman,
          });
        }
        add({
          id: 'frozen',
          name: 'Frozen traveller',
          look: 'traveller',
          x: 600,
          y: 1250,
          ang: 0.4,
          pose: flags.cloakGiven ? 'stand' : 'lie',
          reach: 70,
          talk: talkFrozen,
        });
        if (!flags.ambushDone) {
          add({
            id: 'captain',
            name: 'Captain of the pass',
            look: 'passCaptain',
            x: 1960,
            y: 560,
            ang: 2.4,
            ghost: true,
          });
          add({
            id: 'rob1',
            name: 'Robber',
            look: flags.finished_leopard ? 'leopardBrother' : 'bandit',
            x: 2010,
            y: 610,
            ang: 2.6,
            ghost: true,
          });
          add({
            id: 'rob2',
            name: 'Robber',
            look: 'banditB',
            x: 1990,
            y: 500,
            ang: 2.2,
            ghost: true,
          });
        }
        add({
          id: 'hermit',
          name: 'The hermit',
          look: 'hermit',
          x: 2350,
          y: flags.hermitMet ? 330 : 290,
          ang: Math.PI / 2,
          visible: !!flags.hermitMet,
          ghost: true,
          ...(flags.hermitMet
            ? {
                talk: function* () {
                  yield say(
                    'The hermit',
                    'Look where no one lives, son. Where even the herdsmen do not go.',
                  );
                },
              }
            : {}),
        });
      } else if (key === 'port') {
        add({
          id: 'fishwife',
          name: 'A fishwife',
          look: 'fishwife',
          x: 1240,
          y: 830,
          ang: -0.5,
          talk: talkFishwife,
        });
        add({
          id: 'champion',
          name: 'The port champion',
          look: 'champion',
          x: 1460,
          y: 830,
          ang: Math.PI,
          talk: talkChampion,
        });
        add({
          id: 'harbourmaster',
          name: 'The harbourmaster',
          look: 'harbourmaster',
          x: 1420,
          y: 1090,
          ang: Math.PI,
          talk: talkHarbourmaster,
        });
        add({
          id: 'furrier',
          name: 'The furrier',
          look: 'furrier',
          x: 1760,
          y: 690,
          ang: Math.PI / 2,
          talk: talkFurrier,
        });
        if (flags.spared_captain) {
          add({
            id: 'watchman',
            name: 'The harbour watchman',
            look: 'watchman',
            x: 1250,
            y: 960,
            ang: 0,
            ghost: true,
            talk: function* () {
              yield say(
                'The harbour watchman',
                Story.has('harbourDone')
                  ? 'The furrier, at the top of the market. And God keep you.'
                  : 'Down to the quay, stranger?',
              );
            },
          });
        } else {
          add({
            id: 'guard',
            name: 'Harbour guard',
            look: 'harbourGuard',
            x: 1250,
            y: 960,
            ang: 0,
            ghost: true,
          });
        }
      }
    },
    trigger(flags, key, near) {
      if (key === 'hunt') {
        if (flags.sparred && !flags.streamSeen && near(1580, 650, 190)) return sceneStream;
      } else if (key === 'wild') {
        if (!flags.banditDone && near(720, 925, 120)) return sceneAmbush;
        else if (!flags.chiefDone && near(1880, 900, 130)) return sceneChief;
        else if (flags.chiefDone && !flags.caveSeen && near(2400, 760, 165)) return sceneCave;
      } else if (key === 'oasis') {
        if (flags.rumour1 && !flags.leopardDone && near(1750, 1390, 230)) return sceneLeopard;
        if (flags.leopardDone && near(2480, 770, 130)) return sceneYear1End;
      } else if (key === 'heights') {
        if (flags.rumour2 && !flags.ambushDone && near(1880, 620, 180)) return sceneAmbush2;
        if (flags.ambushDone && !flags.hermitMet && near(2350, 330, 180)) return sceneHermit;
        if (flags.hermitMet && near(2540, 1100, 130)) return sceneYear2End;
      } else if (key === 'port') {
        if (flags.rumour3 && !flags.harbourDone && near(1370, 1020, 170)) return sceneHarbour;
        if (flags.furrierDone && near(2540, 650, 130)) return sceneSearchEnd;
      }
      return null;
    },
    objective(flags, k) {
      const target = (text, x, y) => ({ text, x, y });
      if (k === 'hunt') {
        const n = id => World.npc(id) || { x: 0, y: 0 };
        if (!flags.talkedKing) {
          return target('Speak with King Rostevan', n('rostevan').x, n('rostevan').y);
        }
        if (!flags.sparred) {
          return target('Spar with Shermadin', n('shermadin').x, n('shermadin').y);
        }
        if (!flags.streamSeen) return target('Join the king at the stream', 1580, 640);
      } else if (k === 'wild') {
        if (!flags.travellersMet) {
          return target('Search for the knight in the panther skin', 1250, 600);
        }
        if (!flags.chiefDone) return target('Ride east, toward the cliffs', 1880, 900);
        if (!flags.caveSeen) return target('Find the cave in the cliffs', 2400, 760);
        if (!flags.asmatMet) {
          const a = World.npc('asmat');
          return target('Speak with the woman at the cave', a.x, a.y);
        }
      } else if (k === 'oasis') {
        if (!flags.rumour1) return target('Ask after the knight at the caravanserai', 1330, 775);
        if (!flags.leopardDone) {
          return target('The dry well on the south road: find the Leopard', 1750, 1390);
        }
        return target('Ride on east, toward the mountains', 2480, 770);
      } else if (k === 'heights') {
        if (!flags.rumour2) return target("Ask in the herdsmen's village", 1250, 880);
        if (!flags.ambushDone) return target('Take the north path up toward the caves', 1880, 620);
        if (!flags.hermitMet) return target('The caves above the pass', 2350, 330);
        return target('Ride on east, down toward the sea', 2540, 1100);
      } else if (k === 'port') {
        if (!flags.rumour3) return target('Ask in the market', 1240, 830);
        if (!flags.harbourDone) return target('The harbour house, down by the quay', 1370, 1020);
        if (!flags.furrierDone) {
          return target("The furrier's stall, at the top of the market", 1760, 690);
        }
        return target('Ride on east, into the wild country', 2540, 650);
      }
      return null;
    },
    side(flags, k) {
      if (k === 'wild' && !flags.verseDone) {
        return { text: 'Optional: compose a verse at the overlook', x: 1060, y: 1440 };
      }
      const target = (text, x, y) => ({ text: 'Optional: ' + text, x, y });
      if (k === 'oasis') {
        if ((flags.ringFound || flags.ringBack) && !flags.ringReturned) {
          return target('bring the ring home to the widow', 1160, 860);
        }
        if (!flags.widowAsked && !flags.leopardDone) {
          return target('the widow by the pool', 1160, 860);
        }
        if (!flags.wagerDone) return target("the caravan master's wager, at the butts", 940, 440);
      } else if (k === 'heights') {
        if (flags.spared_leopard && !flags.leopardAlly) {
          return target('a herdsman in the village seems to know you', 1210, 1010);
        }
        if (!flags.cloakGiven) return target('a traveller freezing by the road', 600, 1250);
        const lair = Field.cur && Field.cur.lairs[0];
        if (flags.rumour2 && lair && !Story.has(Field.flagKey('lair', 0))) {
          return target('hunt the lion that takes the sheep', lair.x, lair.y);
        }
      } else if (k === 'port') {
        if (!flags.champDone) return target("the champion's bout in the square", 1460, 830);
      }
      return null;
    },
  };

  return { REGIONS, DUELS, CHAPTER };
});
