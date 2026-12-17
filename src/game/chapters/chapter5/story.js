import { drawNestanBoat } from './art.js';
import { drawBale, makeLoading } from './harbour.js';
import { makeHaggle } from './market.js';
import { makeRooftops } from './rooftops.js';
import { Music, ctx, lerp, sfx, star } from '../../engine/core.js';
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
import { mini } from '../../engine/mini.js';
import { World } from '../../engine/world.js';
/* Chapter 5: Gulansharo. Avtandil comes to the city of flowers dressed as a merchant; Patman, the wife of the chief of
   the merchants, takes him in and falls in love with him; he kills the Chachnagir who threatened her house; she tells
   him how Nestan came to her, escaped the king, and was carried off by the Kajis; her sorcerer slave carries letters to
   Kajeti and back; and Avtandil sails to bring the news to Tariel. Follows Rustaveli's stanzas 1028-1302 (Wardrop's
   numbering). The night raid on the Chachnagir's palace is the poem's (1087-1095); its sentries, and the fights if
   they see you, are invented, as are the cutpurse, the tilt-yard and the verse, the haggling at the silk stall, the
   harbourmaster's errands (the porters' wager and the drifted bales; harbour.js) and the thief on the roofs
   (rooftops.js). All dialogue is original English that paraphrases Rustaveli; it does not quote any translation. */

Chapters.define(5, () => {
  /* ---------- regions ---------- */
  const GULAN_PAL = {
    grass: ['#b8b07a', '#c8be86', '#a89e6a'],
    light: '#e4d4a4',
    dark: '#8a7e52',
    path: '#ead8b0',
    pathDark: '#b89a6a',
    water: '#3a6a8a',
    waterLight: '#9ac0d0',
    bank: '#c8a878',
    shallow: '#7aaab8',
    sand: '#e8d4a4',
    sandDark: '#c0a070',
    tree: ['#3a5a2a', '#4e7034', '#86a04e'],
    trunk: '#4a3420',
    rock: '#9a8a78',
    rockDark: '#6a5c4c',
    flowers: ['#f2c6c9', '#e86a7a', '#f4e3a0', '#ffffff', '#e86a4a', '#c86ac8'],
    wall: '#f2dcc4',
    wallDark: '#d8b890',
    trimCol: '#d9a441',
    dome: '#f6ead2',
    palms: 0.85,
    tint: 'rgba(255,200,160,0.06)',
    leaf: '#f2c6c9',
    leafN: 18,
    wind: 0.5,
    mood: 'gulan',
  };
  const GULAN_NIGHT = {
    ...GULAN_PAL,
    tint: 'rgba(30,50,120,0.12)',
    night: 'rgba(6,10,30,0.78)',
    leaf: 'rgba(0,0,0,0)',
    leafN: 1,
    mood: 'night',
  };
  const DOORS = {
    patman: [1450, 690],
    serai: [710, 830],
    gate: [2025, 790],
    door: [2025, 1150],
    landing: [520, 1320],
  };
  const STONE = { wall: '#7a3430', wallDark: '#3a5a44', trim: '#c8a878' }; // the Chachnagir's red-green stone (1090)
  function gulanSpec(mode) {
    const night = mode === 'night';
    const props = [
      // the king's palace, north
      {
        type: 'building',
        x: 700,
        y: 70,
        w: 700,
        h: 230,
        domes: [
          [1050, 185, 90],
          [850, 185, 45],
          [1250, 185, 45],
        ],
      },
      { type: 'banner', x: 990, y: 320, col: '#1e4a7a' },
      { type: 'banner', x: 1110, y: 320, col: '#1e4a7a' },
      // the caravanserai where he lodges, and Patman's house with its garden
      { type: 'building', x: 560, y: 600, w: 300, h: 200 },
      { type: 'building', x: 1250, y: 400, w: 400, h: 260, domes: [[1450, 530, 70]] },
      { type: 'flowers', x: 1330, y: 740, r: 60 },
      { type: 'flowers', x: 1570, y: 740, r: 60 },
      // houses
      { type: 'building', x: 1750, y: 540, w: 200, h: 170 },
      { type: 'building', x: 2050, y: 500, w: 230, h: 210, domes: [[2165, 605, 50]] },
      { type: 'building', x: 900, y: 470, w: 220, h: 170 },
      { type: 'building', x: 150, y: 700, w: 220, h: 160 },
      // the bazaar
      { type: 'tent', x: 950, y: 1050, col: '#c84a3a' },
      { type: 'tent', x: 1100, y: 1010, col: '#2f6a6a' },
      { type: 'tent', x: 1260, y: 1060, col: '#d9a441' },
      { type: 'tent', x: 1410, y: 1010, col: '#c84a3a' },
      { type: 'tent', x: 1080, y: 1190, col: '#d9a441' },
      { type: 'tent', x: 1350, y: 1190, col: '#2f6a6a' },
      { type: 'fountain', x: 1180, y: 920 },
      // the tilt-yard, north-west
      { type: 'banner', x: 200, y: 300, col: '#c86a4a' },
      { type: 'banner', x: 500, y: 300, col: '#2f6a6a' },
      { type: 'banner', x: 200, y: 560, col: '#2f6a6a' },
      { type: 'banner', x: 500, y: 560, col: '#c86a4a' },
      // Usen's garden by the shore, where the ship ties up (1039-1041)
      { type: 'pavilion', x: 260, y: 1080, col: '#c86a6a' },
      { type: 'flowers', x: 420, y: 1150, r: 80 },
      { type: 'flowers', x: 640, y: 1220, r: 70 },
      { type: 'flowers', x: 200, y: 1260, r: 70 },
      { type: 'boat', x: 470, y: 1500, a: 0.05, col: '#4a3020' },
      // the Chachnagir's palace by the sea, terrace over terrace, in its walled garden
      { type: 'building', x: 1800, y: 1170, w: 450, h: 190, ...STONE },
      {
        type: 'building',
        x: 1900,
        y: 1210,
        w: 250,
        h: 110,
        wall: '#3a5a44',
        wallDark: '#7a3430',
        trim: '#c8a878',
      },
      { type: 'pool', x: 1790, y: 985, w: 120, h: 60 },
      { type: 'pavilion', x: 2240, y: 1030, col: '#3a5a44' },
      { type: 'pool', x: 2110, y: 1010, w: 90, h: 50 },
    ];
    if (night) {
      props.push(
        { type: 'lantern', x: 1000, y: 780, r: 140 },
        { type: 'lantern', x: 1300, y: 780, r: 140 },
        { type: 'lantern', x: 1390, y: 700, r: 110 },
        { type: 'lantern', x: 650, y: 815, r: 110 },
        { type: 'lantern', x: 1935, y: 870, r: 110 },
        { type: 'lantern', x: 2115, y: 870, r: 110 },
        { type: 'lantern', x: 1760, y: 960, r: 100 },
        { type: 'lantern', x: 2290, y: 960, r: 100 },
        { type: 'lantern', x: 1985, y: 1168, r: 70 },
      );
    } else {
      props.push({ type: 'vista', x: 1150, y: 1390 });
    }
    return {
      w: 2400,
      h: 1700,
      seed: 181,
      spawn: night
        ? [1450, 715, Math.PI / 2]
        : mode === 'morning'
          ? [1450, 715, Math.PI / 2]
          : [430, 1380, -Math.PI / 2],
      trees: 40,
      pal: night ? GULAN_NIGHT : GULAN_PAL,
      onFoot: true,
      watched: night, // guards on their rounds (see WATCHED_FOOT_SCALE in view3d/walking.js)
      heroLook: mode === 'morning' ? 'avtandil' : null,
      sand: [
        {
          pts: [
            [-100, 1420],
            [800, 1395],
            [1600, 1415],
            [2500, 1405],
          ],
          w: 120,
        },
      ],
      water: [
        {
          pts: [
            [-300, 1690],
            [800, 1640],
            [1600, 1665],
            [2700, 1650],
          ],
          w: 400,
        },
      ],
      paths: [
        [
          [430, 1380],
          [520, 1200],
          [700, 1000],
          [900, 860],
          [1300, 820],
          [1800, 820],
          [2400, 820],
        ],
        [
          [710, 830],
          [790, 930],
        ],
        [
          [1450, 690],
          [1450, 820],
        ],
        [
          [1050, 300],
          [1050, 820],
        ],
        [
          [350, 430],
          [700, 700],
          [790, 930],
        ],
        [
          [2025, 820],
          [2025, 900],
        ],
      ],
      cliffs: [
        {
          pts: [
            [1700, 900],
            [1955, 900],
          ],
          w: 30,
          wall: true,
        },
        {
          pts: [
            [2095, 900],
            [2350, 900],
          ],
          w: 30,
          wall: true,
        },
        {
          pts: [
            [2350, 900],
            [2350, 1400],
          ],
          w: 30,
          wall: true,
        },
        {
          pts: [
            [1700, 1400],
            [2350, 1400],
          ],
          w: 30,
          wall: true,
        },
        // the west wall has a garden door by the shore at night; by day it is barred
        ...(night
          ? [
              {
                pts: [
                  [1700, 900],
                  [1700, 1240],
                ],
                w: 30,
                wall: true,
              },
              {
                pts: [
                  [1700, 1350],
                  [1700, 1400],
                ],
                w: 30,
                wall: true,
              },
            ]
          : [
              {
                pts: [
                  [1700, 900],
                  [1700, 1400],
                ],
                w: 30,
                wall: true,
              },
            ]),
      ],
      clear: [
        [350, 430, 230],
        [1180, 1100, 330],
        [2025, 1050, 380],
        [1640, 1000, 110],
        [1640, 1200, 110],
        [1640, 1380, 90],
        [1450, 760, 120],
        [430, 1300, 140],
        [710, 860, 80],
      ],
      groves: [
        [150, 960, 160, 10],
        [2250, 300, 200, 12],
        [1550, 1250, 140, 8],
      ],
      props,
    };
  }
  const REGIONS = {
    gulansharo: gulanSpec('day'),
    gulanNight: gulanSpec('night'),
    gulanMorning: gulanSpec('morning'),
  };

  /* ---------- duels ---------- */
  /* I and II are optional (the cutpurse in the bazaar, a bout at the tilt-yard). III is any sentry of the Chachnagir's who
   sees you in the night raid; IV is the Chachnagir himself, if the raid was not silent. Balance-tested with
   tools/duelsim.js. */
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
  const DUELS = [
    {
      num: 'I',
      title: 'The Cutpurse',
      where: 'An alley behind the bazaar of Gulansharo',
      theme: 'road',
      bg: 'gulanBazaar',
      deck: true,
      hero: { name: 'Avtandil', look: 'avtandilKnife' },
      lesson:
        "A merchant's long knife. He is quick and light. Parry the gold glint with {L}, then cut: J high, K low.",
      kneelLine:
        'The cutpurse drops his knife and the purse with it: "Mercy, master! I have children!"',
      spareLine: 'You give the purse back to the fruit-seller, and let him run.',
      finishLine: 'You strike him down. The alley is quiet.',
      foe: {
        name: 'A cutpurse',
        look: 'cutpurse',
        hp: 95,
        comp: 75,
        scale: 0.97,
        ai: {
          ...BASE_AI,
          read: 0.3,
          wind: [0.4, 0.56],
          heavyChance: 0.12,
          comboChance: 0.55,
          think: [0.5, 0.85],
          aggro: 0.72,
          dmg: 9,
          heavyDmg: 18,
          reach: 124,
          speed: 185,
        },
      },
    },
    {
      num: 'II',
      title: 'The Tilt-Yard',
      where: 'The square where the young men of Gulansharo tilt',
      theme: 'road',
      bg: 'gulanTilt',
      spar: true,
      hero: { name: 'Avtandil', look: 'avtandilSpar' },
      lesson:
        'A friendly bout with sticks. Read his guard, parry the gold glint with {L}, dodge the red with {Space}.',
      sparLine:
        'The champion lowers his stick and bows. "A merchant, they said. Then I am a fishwife."',
      foe: {
        name: 'The tilt-yard champion',
        look: 'tiltChamp',
        hp: 165,
        comp: 115,
        scale: 1.04,
        ai: {
          ...BASE_AI,
          read: 0.45,
          heavyChance: 0.22,
          combo: 2,
          comboChance: 0.5,
          think: [0.55, 0.9],
          aggro: 0.68,
          switch: 0.38,
          dmg: 12,
          heavyDmg: 24,
          speed: 150,
        },
      },
    },
    {
      num: 'III',
      title: 'A Sentry',
      where: "The Chachnagir's garden, by night",
      theme: 'night',
      bg: 'seaPalace',
      deck: true,
      hero: { name: 'Avtandil', look: 'avtandilMace' },
      lesson:
        'He has seen you. Silence him before he raises the house: parry with {L}, then strike.',
      kneelLine: 'The sentry drops his sword: "Do not kill me! I will not cry out!"',
      spareLine: 'You bind him with his own sash and stop his mouth. He will not cry out.',
      finishLine: 'He falls without a sound.',
      foe: {
        name: 'A sentry',
        look: 'seaSentry',
        hp: 100,
        comp: 80,
        scale: 1.0,
        ai: { ...BASE_AI },
      },
    },
    {
      num: 'IV',
      title: 'The Chachnagir',
      where: 'His chamber above the sea',
      theme: 'night',
      bg: 'chachChamber',
      deck: true,
      noMercy: true,
      hero: { name: 'Avtandil', look: 'avtandilMace' },
      lesson:
        'He heard his men fall and took up his sword. He is skilled, and angry. Read his guard, parry the gold, dodge the red.',
      endLine: 'The Chachnagir falls, and does not rise.',
      foe: {
        name: 'The Chachnagir',
        look: 'chachnagir',
        hp: 140,
        comp: 100,
        scale: 1.02,
        ai: {
          ...BASE_AI,
          read: 0.45,
          wind: [0.42, 0.6],
          heavyChance: 0.26,
          combo: 2,
          comboChance: 0.5,
          think: [0.55, 0.9],
          aggro: 0.7,
          switch: 0.4,
          dmg: 12,
          heavyDmg: 24,
          reach: 136,
          speed: 165,
          compRegen: 6,
        },
      },
    },
  ];

  /* ---------- the verse ---------- */
  const VERSE = {
    title: 'The nightingale among the crows',
    sub: 'By the sea, far from home, Avtandil sings of his sun. Four long lines, one rhyme.',
    lines: [
      'I had a rose to call my own, the fairest flower that grows;',
      'I left her in a far-off land, where the cold west wind blows;',
    ],
    slots: [
      {
        options: [
          'the market here is very good: I sold a bolt of cloth;',
          'and now I sit among the thorns, a crow among the crows;',
          'I think tomorrow it will rain; the merchants say it might;',
        ],
        correct: 1,
      },
      {
        options: [
          'O sun, have mercy on your slave, who bears what no one knows.',
          'I will go home, and sleep till noon, and eat a dish of rice.',
          'the sea is blue, the ship is brown, the gardener is old.',
        ],
        correct: 0,
      },
    ],
    reward: 'The sailors on the quay stopped their work to listen. (+15 max health)',
  };

  /* small helpers */
  const avtHp = () => Story.state.maxHp;
  let followT = 0;
  function followers(ids, gap0 = 70) {
    const player = World.player;
    const dt = Math.min(0.05, World.t - followT);
    followT = World.t;
    ids.forEach((id, i) => {
      const n = World.npc(id);
      if (!n || !n.visible) return;
      const lead = i === 0 ? player : World.npc(ids[i - 1]) || player;
      const gap = i === 0 ? gap0 : 46;
      World.follow(n, i, lead, gap, 300, dt);
    });
  }
  const ESCORT = ['ps0', 'ps1', 'ps2', 'ps3', 'ps4', 'ps5'];

  /* ---------- the merchants' secret and the city of flowers (stanzas 1028-1053) ---------- */
  function* sceneIntro() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Music.set('calm');
    });
    yield card(
      [
        {
          small: "Tiger's Skin",
          title: 'Chapter 5: Gulansharo',
          sub: "After Shota Rustaveli's The Knight in the Panther's Skin",
        },
      ],
      null,
    );
    yield card(
      [
        `The merchants could not do enough for him. "Whatever we have is yours," Usam told him. "Take what you will."`,
        `"I have myself and my horse," Avtandil said, "and I have treasure enough of my own. Share the corsairs' gold among you. But grant me one thing, and keep it hidden: until the time comes, do not call me a knight. Say I am your chief. I will dress as a merchant and do your bargaining. Keep my secret, by the brotherhood between us."`,
        `They were glad to: it was the very thing they would have asked of him. They sailed on in fair weather, singing his praises, and gave him a pearl the colour of his teeth.`,
      ],
      'seaOpen',
    );
    yield ledger('deed', "Took a merchant's dress; Usam's caravan swore to keep your secret.");
    yield* sceneGarden();
  }
  function* sceneGarden() {
    yield act(() => {
      Stage.open(
        'gulanGarden',
        [
          {
            id: 'avt',
            name: 'Avtandil',
            look: 'avtandilMerchant',
            x: 500,
            facing: 1,
            state: 'stand',
          },
          { id: 'usam', name: 'Usam', look: 'usam', x: 300, facing: 1 },
          { id: 'gar', name: 'The gardener', look: 'gardener', x: 1380, facing: -1 },
        ],
        { leaves: 10, leafCol: '#f2c6c9' },
      );
      Music.set('gulan');
    });
    yield card(
      [
        `He crossed the sea, and they saw a city ringed with gardens, full of flowers of every colour. They moored the ship to the garden's shore with three ropes. Avtandil put on a cloak and sat down on a bench, and the porters came with their money-bags; he bargained like the chief of the caravan, and so hid what he was.`,
      ],
      'gulanGarden',
    );
    yield fade(0, 1);
    yield stageWalk('gar', 760);
    yield narrate(
      "The gardener of the house whose garden it was came down to the shore, and stared at the stranger's face as if it were lightning.",
    );
    yield say(
      'Avtandil',
      'Friend, whose men are you here? What do they call the king who rules this place? And tell me: what goods fetch a high price here, and what goes cheap?',
    );
    yield say(
      'The gardener',
      'You have a face like the sun, sir. I will tell you all I know, and tell it straight.',
    );
    yield say(
      'The gardener',
      "This is the Sea Realm, ten months' journey across. This is Gulansharo, the city of flowers: everything beautiful comes here, by ships from every sea. Melik Surkhavi rules us, rich and lucky in all he does.",
    );
    yield say(
      'The gardener',
      'An old man grows young here. Feasting, singing, tilting, all year round; flowers in winter as in summer. Merchants buy and sell, win and lose, and a poor man is rich within a month.',
    );
    const choice = yield choose('Avtandil', 'He seems to know everyone.', [
      '"And whose garden is this?"',
      '"How does a merchant do business here?"',
    ]);
    if (choice === 0) {
      yield say(
        'The gardener',
        'I am gardener to Usen, the chief of all the merchants. This is his garden; rest here today.',
      );
    } else {
      yield say(
        'The gardener',
        'First you go to Usen, the chief of the merchants; this is his garden. A great merchant shows him his finest goods and gives him gifts; the best is set aside for the king and paid for on the spot. After that you may sell as you please.',
      );
    }
    yield say(
      'The gardener',
      'He is away just now, more is the pity: it is his place to meet such honoured guests. But his wife is at home, the lady Patman: hospitable, kind, not one bit rough. I will tell her you are here. She will send people to bring you into the city by daylight.',
    );
    yield say('Avtandil', 'Go, then, and do as you think best.');
    yield stageWalk('gar', 1400);
    yield prepareRegion('gulansharo');
    yield card(
      [
        'The gardener ran, sweating, and told his lady: "I have news: a young man has come, a merchant, the chief of a great caravan. To look at him is like looking at the sun."',
        'Patman was delighted. She sent ten slaves to meet him, made ready the caravanserai, and had his goods taken into store.',
      ],
      'gulanGarden',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Story.flag('introDone');
      Story.enterRegion('gulansharo');
    });
    yield fade(0, 1);
    yield narrate(
      "Gulansharo. Go up into the city with Patman's slaves, to her house. WASD or the arrow keys to walk; E to talk.",
    );
  }
  const CROWD_LINES = [
    ['A townswoman', 'Who is he? A merchant? Merchants do not look like that.'],
    [
      'A townsman',
      'We will stand here and look at him till bedtime, and my wife can say what she likes.',
    ],
    [
      'A townswoman',
      'My husband has stopped looking at me altogether. I cannot blame him; I have stopped looking at him.',
    ],
    [
      'A townsman',
      'They say he came in on the Baghdad ship. They say the corsairs met him on the way, and are sorry for it.',
    ],
  ];

  /* ---------- Patman (stanzas 1054-1058) ---------- */
  function* sceneWelcome() {
    yield act(() => {
      Story.flag('welcomed');
      for (const id of ESCORT) {
        const n = World.npc(id);
        if (n) n.visible = false;
      }
    });
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('patmanHall', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilMerchant', x: 420, facing: 1 },
        { id: 'pat', name: 'Patman', look: 'patman', x: 820, facing: -1 },
        { id: 'ps', name: "Patman's slave", look: 'patmanSlave', x: 1080, facing: -1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield narrate(
      "Patman, Usen's wife, met him at her door, and greeted him gladly; she did not hide her pleasure. They went in and sat down together.",
    );
    yield narrate(
      'She was good to look at: not young, but lively, dark of skin and round of face, fond of singing-girls and minstrels and wine, and she had gowns and head-dresses beyond counting.',
    );
    yield say(
      'Patman',
      'Welcome, welcome to my house. The gardener said the sun had come ashore; I see he did not lie. Sit, eat, drink. Tonight you are my guest.',
    );
    const choice = yield choose('Avtandil', 'Your gifts are ready.', [
      '"A small gift from a merchant of Baghdad, lady."',
      '"The sea brought us safely here. Let your house share our luck."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'A small gift from a merchant of Baghdad, lady. Your welcome is worth more.'
        : 'The sea brought us here safe, which it does not always do. Let your house share in our luck.',
    );
    yield narrate(
      'He gave her beautiful gifts, and everyone who received them said they were worthy. Patman lost nothing by entertaining him. When they had eaten and drunk, he went to his lodging to sleep.',
    );
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield fade(0, 0.8);
    yield narrate(
      'In the morning: lay out your wares at the caravanserai, and set aside the best for the king.',
    );
  }
  function* sceneWares() {
    yield act(() => Story.flag('waresDone'));
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open('gulanBazaar', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilMerchant', x: 460, facing: 1 },
        { id: 'usam', name: 'Usam', look: 'usam', x: 760, facing: -1 },
        { id: 'mer', name: 'A Baghdad merchant', look: 'bmerchant', x: 920, facing: -1 },
      ]);
    });
    yield fade(0, 0.6);
    yield narrate('He had all the goods unpacked and shown: silks, gems, bales of every colour.');
    const choice = yield choose('Avtandil', 'The best must go to the king. Which?', [
      'The pearls and the rubies.',
      'The silks, and the coverlets from the corsair ship.',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'The pearls and the rubies for the king; count out the price. The rest, take away and sell as you please.'
        : "The silks for the king, and the corsairs' coverlets with them; count out the price. Sell the rest as you please.",
    );
    yield say('Avtandil', 'And remember: not a word of who I am.');
    yield say('Usam', 'Not a word, master. You are our chief, and a very hard bargainer.');
    yield ledger(
      'deed',
      `Laid out the caravan's wares in Gulansharo; set aside the ${choice === 0 ? 'pearls and rubies' : 'silks'} for the king.`,
    );
    yield fade(1, 0.6);
    yield act(() => Stage.close());
    yield card(
      [
        "So he lived as a merchant, in a merchant's dress, and nothing of his own raiment showed. Sometimes Patman sent for him; sometimes he called on her. They sat together and talked, finely and pleasantly. To be away from him became death to her.",
      ],
      'gulanBazaar',
    );
    yield fade(0, 0.6);
    yield narrate('The days pass. Call on Patman when you will. The city is yours to wander.');
  }

  /* ---------- the letters (stanzas 1059-1074) ---------- */
  function* sceneVisit() {
    yield act(() => Story.flag('visitDone'));
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open('patmanHall', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilMerchant', x: 460, facing: 1 },
        { id: 'pat', name: 'Patman', look: 'patman', x: 760, facing: -1 },
      ]);
    });
    yield fade(0, 0.6);
    yield say(
      'Patman',
      'You have been in Gulansharo a while now, and still you do not laugh. What do you think of us?',
    );
    const choice = yield choose('Avtandil', 'She is watching you closely.', [
      '"A city of flowers, and a hostess to match it."',
      '"I am a merchant. I think of prices."',
    ]);
    if (choice === 0) yield say('Avtandil', 'A city of flowers, lady, and a hostess to match it.');
    else yield say('Avtandil', 'I am a merchant, lady. I think of what things cost.');
    yield say(
      'Patman',
      choice === 0
        ? 'Flowers! You have a tongue, merchant. Go on, then, before I make a fool of myself.'
        : 'And what do I cost, I wonder? Go on, go, before I say something foolish.',
    );
    yield fade(1, 0.6);
    yield act(() => Stage.close());
    yield card(
      [
        "Love for him had gone into Patman's heart, and grew, and burned her like fire. She tried to hide it and could not. She wept.",
        '"If I tell him, he will be angry, and I shall see him even less. If I do not, I cannot bear it. Let me speak, and live or die. How can a physician cure the one who will not say where it hurts?"',
      ],
      'patmanHall',
    );
    yield* sceneLetter();
  }
  function* sceneLetter() {
    yield fade(0, 0.6);
    yield say(
      "Patman's slave",
      'Master! Master, wait. My lady sends you this, for your hand alone.',
    );
    yield card(
      [
        '"O sun, God made you a sun to give joy; but to those near you, you are a fire, and you burn them. Everyone who looks at you loves you, and faints for you. You are the rose. My own flowers are fading; if your rays do not reach me soon, I shall be scorched quite away."',
        '"God knows I am afraid to say this. But I have no patience left. If you can help me in any way, help me, before I lose my wits. Until your answer comes, I will bear my life, whether you mean to kill me or to comfort me."',
      ],
      'patmanHall',
    );
    yield narrate('He read it as he would a letter from a sister.');
    yield say(
      'Avtandil',
      'She does not know my heart. What has the crow to do with the rose? The one I love, how could I set this woman beside her?',
    );
    yield say(
      'Avtandil',
      'And yet... I am a wanderer for one reason only: to find the lost one. This woman keeps open house and sees every traveller who comes from every land. If she loves me, she will tell me all she knows. Whatever the fire costs me, she may be of use. I will know how to pay my debt to her.',
    );
    yield say(
      'Avtandil',
      'No man does anything unless his star allows it. What I want, I have not; what I have, I do not want. Whatever is in the jar, that is what pours out.',
    );
    const choice = yield choose('Avtandil', 'Write your answer.', [
      '"You wrote first; but the fire burns me more than you. Let us not be parted."',
      '"I have read your letter. You shall have what you ask; I have no wish to give you pain."',
    ]);
    yield card(
      [
        choice === 0
          ? '"I have read your letter, written in my praise. You wrote first, but the fire burns me more than it burns you. You want my company; I want yours, unbroken. Since we both wish it, let it be so."'
          : '"I have read your letter. You shall have what you ask; I have no wish to see you weep. Since you wish it, let it be so."',
      ],
      'patmanHall',
    );
    yield ledger(
      'deed',
      choice === 0
        ? "Answered Patman's love-letter warmly, for the sake of what she might know."
        : "Answered Patman's love-letter kindly, for the sake of what she might know.",
    );
    yield narrate(
      'Her joy was more than can be told. Her answer came quickly: "I have wept enough. I shall be alone tonight. Come to me when evening falls."',
    );
    yield act(() => Story.flag('letterDone'));
    yield narrate(
      'Evening is some hours off. When you are ready, go back to your lodging at the caravanserai and wait for nightfall.',
    );
  }

  /* ---------- the Chachnagir (stanzas 1075-1089) ---------- */
  function* sceneDusk() {
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('gulanDusk', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilMerchant', x: 200, facing: 1 },
        { id: 'sl', name: "Patman's slave", look: 'patmanSlave', x: 1300, facing: -1 },
      ]);
      Music.set('night');
    });
    yield card(["Twilight was falling when he set out for Patman's house."], 'gulanDusk');
    yield fade(0, 0.8);
    yield act(() => {
      Stage.actor('avt').walkTo = 560;
    });
    yield stageWalk('sl', 760);
    yield say(
      "Patman's slave",
      'Master, my lady says: do not come tonight. You will find her not ready for you.',
    );
    yield say('Avtandil', 'What sort of thing is this? I was asked, and I am coming.');
    yield narrate('It vexed him, and he did not turn back.');
    yield fade(1, 0.6);
    yield act(() => {
      Stage.close();
      Stage.open('patmanNight', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilMerchant', x: 380, facing: 1 },
        { id: 'pat', name: 'Patman', look: 'patman', x: 560, facing: -1 },
        { id: 'cha', name: 'The Chachnagir', look: 'chachnagir', x: 1400, facing: -1 },
        { id: 'sw', name: 'His slave', look: 'swordSlave', x: 1540, facing: -1 },
      ]);
    });
    yield fade(0, 0.6);
    yield narrate(
      'He went in alone. Patman sat troubled; he saw it the moment he entered, but she could not tell him why, for fear, and for wanting to please him. They sat close together, and she leaned to him.',
    );
    yield act(() => {
      Stage.actor('cha').walkTo = 940;
      Stage.actor('sw').walkTo = 1100;
    });
    yield wait(1.4);
    yield narrate(
      'Then a young man stood in the doorway: elegant, finely made. Close behind him came a slave carrying a sword and a shield. He saw Avtandil, and stopped.',
    );
    yield act(() => {
      Stage.actor('pat').base = 'grief';
    });
    yield say(
      'The Chachnagir',
      'I will not get in your way, woman. But when day breaks, I will make you sorry you had this boy here.',
    );
    yield say(
      'The Chachnagir',
      'You have shamed me. Tomorrow you will learn what that costs: I will make your own children pay for it. If I do not, spit on my beard, and let me run mad in the fields.',
    );
    yield act(() => {
      const a = Stage.actor('cha');
      a.base = 'gesture';
    });
    yield narrate(
      'He put his hand to his beard, the oath of an angry man, and went out of the door.',
    );
    yield act(() => {
      Stage.actor('cha').walkTo = 1500;
      Stage.actor('sw').walkTo = 1600;
    });
    yield wait(1.2);
    yield narrate('Patman beat her head and tore her cheeks. Her tears ran like a fountain.');
    yield say(
      'Patman',
      'Come, stone me with stones! I have killed my husband, I have killed my little children, I have given our house away to be plundered! I have made an end of myself.',
    );
    yield say(
      'Avtandil',
      'What is it? Why do you weep like this? Who was that, and why did he threaten you? Be calm, and tell me.',
    );
    yield say(
      'Patman',
      'O lion, I am mad with weeping; do not ask me. This is what comes to a chatterer who cannot keep a secret. I told him something I should not, and now he holds it over me.',
    );
    yield say(
      'Patman',
      'Do one of two things. If you can kill that man, go tonight and kill him secretly; so you will save me and all my house, and when you come back I will tell you everything. If not, load your goods tonight and flee from me. If he goes to the court, the king will destroy my whole house, my children with it.',
    );
    yield act(() => {
      const a = Stage.actor('avt');
      a.look = LOOK.avtandilMace;
      a.base = 'stand';
      sfx('select');
    });
    yield prepareRegion('gulanNight');
    yield narrate('Avtandil rose, and took up a mace.');
    const choice = yield choose('Avtandil', 'She is waiting.', [
      '"To ignore this would be shameful. Give me a guide."',
      '"He is no warrior, and no match for me. Show me the road."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'To let this pass would shame me. Give me a man to show me the road, truly; I want no other help. Wait for me, and be calm.'
        : 'I cannot count that man a warrior, or my equal. Give me someone to show me the road, nothing more. Wait here, and be calm.',
    );
    yield say(
      'Patman',
      'Take my slave; he knows the way. And if you kill him... he has my ring. Bring it back to me, I beg you.',
    );
    yield ledger(
      'oath',
      'To Patman: to kill, this night, the man who threatened her house, and bring back her ring.',
    );
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Story.flag('raid');
      Story.state.flags.raidHp = 1;
      Story.enterRegion('gulanNight');
    });
    yield fade(0, 1);
    yield narrate(
      "Night. Follow Patman's slave to the Chachnagir's palace by the sea. The city watch walks the streets: keep to the dark, and hold Shift to creep.",
    );
  }

  /* ---------- the night raid (stanzas 1090-1095) ---------- */
  /* The night city remembers safe places you pass (dark, unseen, far from every guard), so that being seen by the
   city watch sends you back a little, not all the way. The Chachnagir's own sentries do not send you back: they fight. */
  /* After the Chachnagir's death the hero is set down outside the palace gate, in the dark between the city watch and
     the sentries (no guard saw it in 10 minutes of rounds), instead of at the palace door: the walk through the
     garden and the gate took as long again as the way in. Being seen on the way back also returns him here at the
     furthest. */
  const RETURN_START = [1850, 880, Math.PI]; // map pixels, map radians
  let safeSpots = [];
  let safeT = 0;
  function raidGoal(flags) {
    return !flags.atGate ? DOORS.gate : !flags.doorDone ? DOORS.door : DOORS.patman;
  }
  function safeAt(x, y, calm = true) {
    if (World.isLit(x, y)) return false;
    return World.npcs.every(
      npc =>
        !npc.patrol ||
        !npc.visible ||
        (Math.hypot(npc.x - x, npc.y - y) > 250 && (!calm || (npc.alert || 0) < 0.05)),
    );
  }
  function noteSafeSpot(flags) {
    if (World.t - safeT < 0.5) return;
    safeT = World.t;
    const player = World.player;
    const goal = raidGoal(flags);
    const toGoal = Math.hypot(player.x - goal[0], player.y - goal[1]);
    const last = safeSpots[safeSpots.length - 1];
    const lastToGoal = last ? Math.hypot(last[0] - goal[0], last[1] - goal[1]) : Infinity;
    if (toGoal < lastToGoal - 140 && toGoal > 150 && safeAt(player.x, player.y)) {
      safeSpots.push([player.x, player.y, player.ang]);
    }
  }
  function safeReturn(flags) {
    for (let i = safeSpots.length - 1; i >= 0; i--) {
      if (safeAt(safeSpots[i][0], safeSpots[i][1], false)) {
        safeSpots.length = i + 1;
        return safeSpots[i];
      }
    }
    safeSpots = [];
    return flags.doorDone ? RETURN_START : [DOORS.patman[0], DOORS.patman[1] + 25, Math.PI / 2];
  }
  function calmAll() {
    for (const npc of World.npcs) if (npc.patrol) npc.alert = 0;
    World.spotted = null;
    World.grace = 1.5;
  }
  function* sceneWatch() {
    yield act(() => sfx('warn'));
    yield say('The city watch', 'Who goes there? Show yourself!');
    yield narrate(
      'You turn back into the dark before he can see your face, and wait for the street to settle.',
    );
    yield fade(1, 0.5);
    yield act(() => {
      const player = World.player;
      const safeSpot = safeReturn(Story.state.flags);
      player.x = safeSpot[0];
      player.y = safeSpot[1];
      player.ang = safeSpot[2];
      player.vx = player.vy = 0;
      calmAll();
      World.snapCam();
    });
    yield fade(0, 0.5);
  }
  function* sceneSentry() {
    const n = World.spotted;
    yield act(() => {
      sfx('warn');
      World.spotted = null;
    });
    yield say('A sentry', "Who is there? A thief, in my lord's garden!");
    const flags = Story.state.flags;
    const result = yield duel(2, { hpFrac: flags.raidHp || 1 });
    yield act(() => {
      flags.raidHp = Math.min(1, (result.hp || 0.5) + 0.25);
      flags.raidNoisy = true;
      flags.raidFights = (flags.raidFights || 0) + 1;
      if (result.mercy === 'spare') flags.raidSpared = (flags.raidSpared || 0) + 1;
      if (n) {
        n.visible = false;
        flags['down_' + n.id] = true;
      }
      calmAll();
      World.grace = 2.5;
    });
    yield narrate(
      result.mercy === 'spare'
        ? 'You leave him bound in the shadow of the wall. Somewhere in the palace a dog barks, and is quiet.'
        : 'You drag him into the shadow of the wall. Somewhere in the palace a dog barks, and is quiet.',
    );
  }
  function* sceneGate() {
    yield act(() => {
      Story.flag('atGate');
      World.grace = 3;
    });
    yield say(
      "Patman's slave",
      'That is his palace: red stone and green, terrace over terrace above the sea. He lies upstairs, past the door at the front, or else he sits awake. Two guards lie before his door.',
    );
    yield say(
      "Patman's slave",
      'There is a garden door on the west side, by the shore, if the gate is watched. I will wait for you here, in the dark.',
    );
    yield walk('guide', 1690, 760, 120);
    yield narrate(
      "Get to the palace door unseen. Hold Shift to creep; stay out of the lamplight and out of the sentries' sight.",
    );
  }
  function* sceneDoor() {
    const flags = Story.state.flags;
    yield act(() => Story.flag('doorDone'));
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open('seaPalace', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilMace', x: 120, facing: 1 },
        { id: 'g1', name: 'A sentry', look: 'seaSentry', x: 440, facing: 1, state: 'kneel' },
        { id: 'g2', name: 'A sentry', look: 'seaSentry2', x: 600, facing: -1, state: 'kneel' },
      ]);
      Music.set('tense');
    });
    yield fade(0, 0.6);
    yield narrate(
      'Before the door of that unlucky young man two guards lay sleeping. Avtandil stole past without a sound.',
    );
    yield stageWalk('avt', 520);
    yield narrate("He put a hand on each one's throat.");
    yield fade(1, 0.25);
    yield act(() => {
      sfx('hit');
      Stage.actor('g1').base = 'broken';
      Stage.actor('g2').base = 'broken';
    });
    yield wait(0.4);
    yield fade(0, 0.5);
    yield narrate('Neither of them woke again. Not a sound was heard.');
    yield fade(1, 0.6);
    if (flags.raidNoisy) {
      yield act(() => {
        Stage.close();
        Stage.open('chachChamber', [
          { id: 'avt', name: 'Avtandil', look: 'avtandilMace', x: 300, facing: 1 },
          {
            id: 'cha',
            name: 'The Chachnagir',
            look: 'chachnagir',
            x: 820,
            facing: -1,
            state: 'stand',
          },
        ]);
      });
      yield fade(0, 0.6);
      yield narrate(
        'But the noise in the garden had reached the chamber. The Chachnagir was on his feet, his sword in his hand.',
      );
      yield say(
        'The Chachnagir',
        'The merchant, in my house, at night! So she sent you. I heard my men fall. You will not leave this room.',
      );
      yield act(() => Stage.close());
      yield duel(3, { hpFrac: flags.raidHp || 1 });
      yield act(() => {
        Stage.open('chachChamber', [
          { id: 'avt', name: 'Avtandil', look: 'avtandilMace', x: 560, facing: 1 },
          {
            id: 'cha',
            name: 'The Chachnagir',
            look: 'chachnagir',
            x: 760,
            facing: -1,
            state: 'broken',
          },
        ]);
      });
      yield fade(0, 0.6);
    } else {
      yield act(() => {
        Stage.close();
        Stage.open('chachChamber', [
          { id: 'avt', name: 'Avtandil', look: 'avtandilMace', x: 120, facing: 1 },
          {
            id: 'cha',
            name: 'The Chachnagir',
            look: 'chachnagir',
            x: 300,
            facing: 1,
            state: 'kneel',
          },
        ]);
      });
      yield fade(0, 0.6);
      yield narrate(
        'The young man lay alone in his chamber, his heart full of anger. He heard nothing.',
      );
      yield stageWalk('avt', 220);
      yield narrate('Avtandil gave him no time to rise.');
      yield fade(1, 0.25);
      yield act(() => {
        sfx('hit');
        Stage.actor('cha').base = 'broken';
      });
      yield wait(0.5);
      yield fade(0, 0.5);
    }
    yield narrate(
      'He took the ring, finger and all, as Patman had asked, and threw the body from the window into the sea. The sea took him: there is no grave for him anywhere, and no spade to dig one.',
    );
    yield ledger(
      'deed',
      flags.raidNoisy
        ? `Killed the Chachnagir in his chamber, sword to mace. ${flags.raidFights} sentr${flags.raidFights === 1 ? 'y' : 'ies'} saw you on the way${flags.raidSpared ? `; you spared ${flags.raidSpared}` : ''}.`
        : 'Killed the Chachnagir in his chamber, unseen and unheard, as the poem tells it.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      calmAll();
      World.grace = 3;
      const player = World.player;
      player.x = RETURN_START[0];
      player.y = RETURN_START[1];
      player.ang = RETURN_START[2];
      safeSpots = []; // the spots of the way in lie behind him now
      World.snapCam();
      Music.set('night');
    });
    yield fade(0, 0.8);
    yield narrate(
      "As he had come, so he went away. Go back the way you came, unseen, to Patman's house.",
    );
  }

  /* ---------- Patman's story (stanzas 1096-1227) ---------- */
  function* sceneReport() {
    yield act(() => Story.flag('reported'));
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('patmanNight', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilMace', x: 420, facing: 1 },
        { id: 'pat', name: 'Patman', look: 'patman', x: 800, facing: -1, state: 'grief' },
        { id: 'sl', name: "Patman's slave", look: 'patmanSlave', x: 1060, facing: -1 },
      ]);
      Music.set('sad');
    });
    yield fade(0, 0.8);
    yield say(
      'Avtandil',
      'I have killed him. He will not see another sunny day. Your slave is my witness: make him swear it before God. Here is the finger with your ring, and my knife is bloody.',
    );
    yield ledger(
      'deed',
      'Kept your word to Patman: the Chachnagir is dead, and you brought back her ring.',
    );
    yield say(
      'Avtandil',
      'Now tell me what you promised. What did that man hold over you? I am burning to know.',
    );
    yield act(() => {
      Stage.actor('pat').base = 'kneel';
    });
    yield say(
      'Patman',
      'I am not worthy to look at your face. My wounded heart is healed. Usen and I and our children are born again today. O lion, how can we praise you enough? Listen: I will tell you everything from the beginning.',
    );
    yield act(() => {
      Stage.actor('pat').base = 'stand';
      Stage.actor('avt').look = LOOK.avtandilMerchant;
    });
    yield card(
      [
        '"In this city," Patman said, "no one trades on New Year\'s Day, and no one sets out on a journey. We dress ourselves in our finest, and the king and queen hold a great feast. For ten days the cymbals sound everywhere, and in the square they tilt, and play at ball, and the horses stamp."',
        '"My husband leads the great merchants, and I lead their wives. That New Year we gave our gifts to the queen, and she gave hers to us, and we came away merry. In the evening I took the ladies into my garden, with minstrels, and I played like a girl."',
      ],
      'patmanTerrace',
    );
    yield* sceneArrival();
  }
  function* sceneArrival() {
    yield act(() => {
      Stage.close();
      Stage.boatK = 0;
      Stage.boatTo = 0;
      Stage.open(
        'patmanTerrace',
        [
          { id: 'pat', name: 'Patman', look: 'patman', x: 360, facing: 1 },
          { id: 'b1', name: 'A boatman', look: 'boatman', x: 960, facing: 1, alpha: 0 },
          { id: 'b2', name: 'A boatman', look: 'boatman', x: 1140, facing: -1, alpha: 0 },
          {
            id: 'nes',
            name: 'Nestan-Darejan',
            look: 'nestanCaptive',
            x: 1050,
            facing: -1,
            alpha: 0,
          },
          { id: 's1', name: "Patman's slave", look: 'patmanSlave', x: -80, facing: 1 },
          { id: 's2', name: "Patman's slave", look: 'patmanSlave', x: -160, facing: 1 },
          { id: 's3', name: "Patman's slave", look: 'patmanSlave', x: -240, facing: 1 },
          { id: 's4', name: "Patman's slave", look: 'patmanSlave', x: -320, facing: 1 },
        ],
        {
          scenery: ['nestanBoat'],
          under: () => {
            Stage.boatK = lerp(Stage.boatK, Stage.boatTo, 0.012);
            drawNestanBoat(Stage.boatK);
          },
        },
      );
    });
    yield fade(0, 0.8);
    yield narrate(
      '"In the garden there is a mansion high over the sea. While we were drinking there, a sadness came over me for no reason, and the ladies saw it and went away. I was left alone. I opened the window and looked out at the sea."',
    );
    yield act(() => {
      Stage.boatTo = 0.45;
    });
    yield wait(2.2);
    yield narrate(
      '"Far out I saw something small on the water: a bird, I thought, or a beast. When it came nearer, it was a boat. Two men in black stood in it, black of face too, and between them showed only a head."',
    );
    yield act(() => {
      Stage.boatTo = 1;
    });
    yield wait(2.6);
    yield act(() => {
      Stage.actor('b1').fadeTo = 1;
      Stage.actor('b2').fadeTo = 1;
    });
    yield narrate(
      '"They beached the boat below my garden, and looked this way and that, to see if anyone was watching. They saw no one. I kept quiet indoors and watched them."',
    );
    yield act(() => {
      Stage.actor('nes').fadeTo = 1;
    });
    yield wait(0.8);
    yield narrate(
      '"They took the lid off a chest, and out of it stepped a maiden. On her head was a black veil, and beneath it she wore green. The sun itself would be content to be as lovely. When she turned toward me, light rose on the rocks; I could no more look at her than at the sun."',
    );
    yield say(
      'Patman',
      '"I called four of my slaves. \'Do you see what beauty those men hold captive? Go down quietly. If they will sell her, pay whatever they ask. If they will not, take her from them, and bring her to me.\'"',
    );
    yield act(() => {
      for (const [id, x] of [
        ['s1', 840],
        ['s2', 900],
        ['s3', 1220],
        ['s4', 1280],
      ]) {
        Stage.actor(id).walkTo = x;
      }
    });
    yield wait(3.2);
    yield narrate(
      '"My slaves bargained; the men in black would not sell. I could see they were angry. I cried from the window: \'Kill them!\'"',
    );
    yield act(() => {
      for (const id of ['s1', 's2', 's3', 's4']) Stage.actor(id).base = 'strikeHigh';
      sfx('hit');
    });
    yield wait(0.35);
    yield act(() => {
      Stage.actor('b1').base = 'broken';
      Stage.actor('b2').base = 'broken';
      for (const id of ['s1', 's2', 's3', 's4']) Stage.actor(id).base = 'stand';
    });
    yield wait(0.6);
    yield act(() => {
      Stage.actor('b1').fadeTo = 0;
      Stage.actor('b2').fadeTo = 0;
    });
    yield narrate(
      '"They seized the two, and killed them, and threw them into the sea, and stood guard over the maiden. I ran down and took her in."',
    );
    yield act(() => {
      Stage.actor('pat').walkTo = 940;
    });
    yield wait(2.2);
    yield act(() => {
      Stage.actor('pat').base = 'heart';
      Stage.actor('nes').base = 'grief';
    });
    yield wait(1.0);
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open('patmanNight', [
        {
          id: 'avt',
          name: 'Avtandil',
          look: 'avtandilMerchant',
          x: 420,
          facing: 1,
          state: 'grief',
        },
        { id: 'pat', name: 'Patman', look: 'patman', x: 800, facing: -1, state: 'grief' },
      ]);
    });
    yield fade(0, 0.8);
    yield narrate(
      'Patman tore her face with her hands, and Avtandil wept too, hot tears. For a while they forgot each other altogether, and wept for her.',
    );
    const choice = yield choose('Avtandil', 'He cannot bear to wait.', [
      '"Do not stop! Go on, finish it."',
      '"Who was she? Did she tell you?"',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'Do not stop now. Go on; finish it.'
        : 'Who was she? Did she tell you anything?',
    );
    yield act(() => {
      Stage.actor('avt').base = 'stand';
      Stage.actor('pat').base = 'stand';
    });
    yield card(
      [
        '"I took her to my couch, and kissed her, and loved her," said Patman. "I asked her: \'Tell me who you are, O sun, and where those men were taking you.\' She did not answer. Tears ran from her eyes like a hundred springs."',
        '"At last she said: \'You are a mother to me, better than a mother. But what use is my story to you? I am a lone wanderer, and an unlucky one. Do not ask me.\' I saw that it was not the time to question the sun."',
        '"I hid her in a house of my own and told no one, not a living soul. A servant waited on her; I went in to her alone. Day and night she wept. She wanted no bed and no cover: only her veil and a short cloak, and her arm for a pillow. And I have seen every rare thing there is, but I do not know what that veil was made of: as soft as woven cloth, and as firm as forged metal."',
      ],
      'patmanNight',
    );
    yield* sceneCourt();
  }
  function* sceneCourt() {
    yield card(
      [
        "\"I could not trust my husband: I was afraid he would tell. But I could not carry it alone. So I made him swear first, a terrible oath, to tell no living soul. Then I showed her to him. He trembled at the light of her. 'If she is a creature of earth,' he said, 'may God look on me in anger.'\"",
        "\"After a while Usen said he had not paid his respects to the king for two days, and took a tray of pearls and gems to court. I begged him: 'Beware of the drunken courtiers.' He swore again: 'I will not tell; let swords split my head.'\"",
      ],
      'gulanCourt',
    );
    yield act(() => {
      Stage.open('gulanCourt', [
        { id: 'usen', name: 'Usen', look: 'usen', x: 560, facing: 1, scale: 0.96 },
        { id: 'king', name: 'King Melik Surkhavi', look: 'surkhavi', x: 900, facing: -1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.6);
    yield narrate(
      '"He found the king feasting. The king loves him and keeps him company. They drank many great goblets, and filled them again. Now see how hasty and rash a tipsy merchant is."',
    );
    yield say(
      'King Melik Surkhavi',
      'I wonder where you find these gems you give me, Usen. Such pearls, such rubies! By my head, I cannot repay a tenth of them.',
    );
    yield say(
      'Usen',
      'O mighty king, O sun, whatever I have, who gave it me but you? But wait: I have something else for you. A daughter-in-law! A bride for your son, like the sun herself. Then you will thank me.',
    );
    yield act(() => {
      Stage.actor('king').base = 'gesture';
    });
    yield narrate(
      '"He broke his oath, the power of religion, and told the king everything. A rose does not suit a crow, nor horns an ass."',
    );
    yield fade(1, 0.6);
    yield act(() => Stage.close());
    yield card(
      [
        "\"I was sitting at home, at peace, when the chief of the king's slaves came to my door with sixty slaves behind him. 'The king commands it: bring us the maiden Usen gave him today.' The sky fell on me. I could not stand, and I could not sit.\"",
        "\"I went in to her and said: 'Black fate has played me false. The king asks for you.' She said: 'Sister, do not wonder at it. Fate has always done me evil; it would be a wonder if it did me good.' She rose without fear, like a panther, like a hero, and asked me only to veil her well.\"",
        '"I went to my treasure-house and took out gems and pearls, each worth a city, and tied them round her waist under her clothes. \'They may be of use to you somewhere,\' I said. Then I gave her up to the slaves."',
        "\"The king met her with drums. He seated her beside him and spoke sweetly: 'Who are you? Whose are you?' She did not answer him. Her heart was elsewhere. 'Either she loves someone,' said the king, 'or she is a sage who looks on joy and grief alike. My son is away at the war. When he comes home victorious, she will be his bride.'\"",
        '"They dressed her as a princess, with a crown cut from a single ruby, and set her on a golden couch, with nine eunuchs at the door, and the feast went on and on."',
      ],
      'gulanCourt',
    );
    yield* sceneEscape();
  }
  function* sceneEscape() {
    yield card(
      [
        "\"She said to herself: 'What reasonable man kills himself before his death? When trouble comes, that is when one needs one's wits.' She called the eunuchs: 'Your lord is mistaken in me. I am not for your prince; my road goes elsewhere. Kill myself I will, and then your lord will kill you. Better this: take what is round my waist, and let me go.'\"",
        '"She gave them my pearls and gems, and the ruby crown. They forgot their fear of the king. See what gold does: a crook from the devil\'s root! One gave her his cloak, and they led her out by other doors, for the great hall was full of drunkards."',
        '"She came to my door and called for me. She would not come in. \'I have bought myself with what you gave me; may God repay you. You cannot hide me now. Give me a horse, quickly, before the king sends riders after me.\' I saddled my best horse, and she rode away, cheerful, not sighing at all. By evening the city was full of searchers; they found nothing."',
        '"Since then the king and all his household go in mourning. The sun has gone away from us."',
      ],
      'patmanNight',
    );
    yield act(() => {
      Stage.open('patmanNight', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilMerchant', x: 420, facing: 1 },
        { id: 'pat', name: 'Patman', look: 'patman', x: 800, facing: -1 },
      ]);
    });
    yield fade(0, 0.6);
    yield say(
      'Patman',
      'That young man, the Chachnagir... I loved him, and he loved me. My husband is lean and ill-favoured; he was a gentleman, high at court. Like a fool I told him the whole story, and he threatened to tell the king. Now that he is a corpse, how light I feel! God repay you; I am afraid of nothing now.',
    );
    yield say(
      'Avtandil',
      'Do not be afraid. The books say it: of all enemies the worst is the friend who turns. He is a corpse now. But tell me: since you sent her away, what have you heard of her?',
    );
    yield act(() => {
      Stage.actor('pat').base = 'grief';
    });
    yield say('Patman', 'The light that shone on the fields like the sun, they put it out.');
    yield* sceneKajis();
  }
  function* sceneKajis() {
    yield card(
      [
        "\"My house and children grew hateful to me. One evening, at sunset, I passed the hostel by the gate, sunk in thought of her. A slave was sitting there with three travellers, eating and drinking and telling stories. 'My story is the best,' the slave said. 'You sowed millet; I reap pearls.'\"",
        '"\'I am a slave of the king of the Kajis. He is dead; his sister rears his children, the little boys Rosan and Rodia. She is Dulardukht, and she is like a cliff: she wounds, and no one wounds her. Now she rules Kajeti.\'"',
        '"\'News came that her sister had died over the sea. Roshak, our chief, said: Why sit at a mourning? Let us go raiding, and come home rich. He took a hundred of us. We broke up many caravans.\'"',
        '"\'One black night on the plain we saw a great light, as if the sun had come down to earth. We circled it, and a voice called out: I am a messenger from Gulansharo to Kajeti; take care of me. It was a rider with a face like lightning. Roshak saw it was a maiden. She would tell us nothing; she wept, and looked at us like an angry snake. So we took her home, a gift for our queen.\'"',
      ],
      'kajetiRock',
    );
    yield act(() => {
      Stage.actor('pat').base = 'stand';
    });
    yield say(
      'Patman',
      'I knew every sign of her. My tears stopped. I had two slaves who are sorcerers: by their art they come and go unseen. I sent them to Kajeti. In three days they came back.',
    );
    yield card(
      [
        "\"'The queen of the Kajis has her,' they said. 'Dulardukht was just setting out over the sea to mourn her sister. She has betrothed the maiden to the boy Rosan: When I come home, I will make her my daughter-in-law. She has set her in the castle with one eunuch to wait on her. She took her sorcerers with her, for her road is dangerous, and left her bravest knights at home.'\"",
        '"\'No enemy has ever taken Kajeti. In the city stands a high rock, and a passage is cut up through it. At the gate of the passage stand ten thousand of her household knights; at each of the three city gates, three thousand. Alone up there sits that star.\'"',
      ],
      'kajetiRock',
    );
    yield narrate(
      'When Avtandil heard it, he was glad, and showed nothing else. He gave thanks to God.',
    );
    yield say(
      'Avtandil',
      'You are worthy to be loved, Patman: you have told me welcome news. But tell me more of Kajeti. Every Kaji is a demon without flesh, they say. What could demons want with a maiden?',
    );
    yield say(
      'Patman',
      'You are puzzled; I see it. They are not demons. They are men, who trust in steep rocks. They are called Kajis because they are banded together, and skilled in sorcery: they harm everyone, and no one can harm them. Those who go out to fight them come back blinded and shamed.',
    );
    yield say(
      'Patman',
      "They blind their enemies' eyes. They raise terrible winds and sink ships at sea; they dry up the water and run across it as on land; they make the day dark if they please, and the darkness light. That is why all around call them Kajis. But they are men of flesh, like us.",
    );
    yield say(
      'Avtandil',
      'You have put out my fire. O God, I thank You. You comfort my sorrow; You were, and You are, and no tongue can tell of You. Your mercy has come down on us all at once.',
    );
    yield ledger(
      'deed',
      'Learned from Patman where Nestan is: Kajeti, a castle on a rock, promised to the boy Rosan. Its queen and her sorcerers are away over the sea.',
    );
    yield fade(1, 1);
    yield act(() => Stage.close());
    yield prepareRegion('gulanMorning');
    yield card(
      [
        'Patman thought of herself again, and burned again. Avtandil kept his secret, and let her love him, for the sake of what she had given him.',
        'That night she had her wish. But the memory of Tinatin was killing him, and his heart ran off to the wild beasts and ran with them. His tears ran down to mingle with the sea. "Look at me, you lovers," he said to himself. "I have a rose of my own, and here I sit, a nightingale away from her, like a crow on a dung-heap."',
      ],
      'patmanNight',
    );
    yield act(() => {
      Story.flag('taleDone');
      Story.enterRegion('gulanMorning', [DOORS.serai[0], DOORS.serai[1] + 30, Math.PI / 2]);
      PORTRAIT.Avtandil = 'avtandil';
    });
    yield card(
      [
        'Day dawned. He went out to bathe. Patman sent him coats and cloaks and turbans, perfumes and clean shirts: "Wear whatever you like; do not be shy with me." That day he put off the merchant\'s dress and put on a knight\'s raiment, and the lion looked like the sun.',
      ],
      'gulanGarden',
    );
    yield fade(0, 1);
    yield narrate('Morning. Patman has made a meal and invited you. Go to her house.');
  }

  /* ---------- the knight unveiled, and the letters to Kajeti (stanzas 1233-1289) ---------- */
  function* sceneMeal() {
    yield act(() => Story.flag('mealDone'));
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open('patmanHall', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 460, facing: 1 },
        { id: 'pat', name: 'Patman', look: 'patman', x: 780, facing: -1 },
      ]);
      Music.set('gulan');
    });
    yield fade(0, 0.6);
    yield narrate(
      "He came in adorned and cheerful. Patman looked and wondered that he was not in his merchant's dress.",
    );
    yield say('Patman', 'So is better. It is better for those who are mad for you.');
    yield narrate(
      'He did not answer her; he smiled to himself. "It seems she does not know me yet," he thought.',
    );
    yield fade(1, 0.6);
    yield act(() => Stage.close());
    yield fade(0, 0.6);
    yield narrate(
      'When they had eaten, he went home to his lodging and slept. Go back to the caravanserai; at evening, send for Patman.',
    );
  }
  function* sceneReveal() {
    yield act(() => Story.flag('revealed'));
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open('patmanNight', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 420, facing: 1 },
        { id: 'pat', name: 'Patman', look: 'patman', x: 1300, facing: -1 },
      ]);
      Music.set('calm');
    });
    yield card(
      ['At evening he woke and sent for her: "Come and see me. I am alone, quite alone."'],
      'patmanNight',
    );
    yield fade(0, 0.6);
    yield stageWalk('pat', 760);
    yield say(
      'Patman',
      'There is no doubt about it: I am killed by the one whose form is like an aloe-tree.',
    );
    yield say(
      'Avtandil',
      'Patman, I know you now: a good friend, faithful and trusty. You will tremble at what I tell you, like someone bitten by a snake. You have not yet heard the truth about me.',
    );
    const choice = yield choose('Avtandil', 'Tell her who you are.', [
      '"I am no merchant. I am the commander of King Rostevan of Arabia."',
      '"The one who sent me is a sun. Her I serve; for her I came."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'You think me a merchant, the master of a caravan. I am the commander of the great king Rostevan of Arabia, and master of his treasuries and his armies.',
      );
      yield say(
        'Avtandil',
        'He has one daughter, a sun who lights the lands. She it is who burns me. She sent me, and I left my lord to come.',
      );
    } else {
      yield say(
        'Avtandil',
        'The one who sent me is a sun who lights the lands: the daughter of the great king Rostevan of Arabia. I am his commander. She it is who burns me; for her sake I left my lord.',
      );
    }
    yield say(
      'Avtandil',
      'And that maiden you had, the one like the sun: I have been over the whole world looking for her. I have seen the one who wanders for her sake. He lies wasting in the wilds, a pale lion.',
    );
    yield card(
      ["He told her his whole story, and how Tariel had put on the panther's skin."],
      'patmanNight',
    );
    yield ledger(
      'deed',
      "Revealed yourself to Patman: Rostevan's commander, and Tariel's sworn brother.",
    );
    yield say(
      'Avtandil',
      'You are the balm for a man you have never seen. Come, Patman, help me: let us be of use to them. Perhaps those two stars will meet again. Bring me your sorcerer slave. I will send him to Kajeti with all the news we know; she can tell us the truth, and we will do as she chooses.',
    );
    yield say(
      'Patman',
      'Glory to God! What things have happened to me! Today I have heard news as good as eternal life.',
    );
    yield* sceneSorcerer();
  }
  function* sceneSorcerer() {
    yield act(() => {
      Stage.close();
      Stage.open('patmanNight', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 420, facing: 1 },
        { id: 'pat', name: 'Patman', look: 'patman', x: 700, facing: -1 },
        { id: 'sor', name: 'The sorcerer slave', look: 'sorcerer', x: 1000, facing: -1 },
      ]);
    });
    yield say(
      'Patman',
      'I am sending you to Kajeti; it is a long road. Now your sorcery will be worth something to me. Put out the fire that is burning me: tell that sun how she may be healed.',
    );
    yield card(
      [
        'Patman wrote: "O star, sun of the world, who burns all those far from you; eloquent and lovely, crystal and ruby in one! You never told me your story, but I have learned the truth, and my heart is comforted. Comfort Tariel with news of yourself; he has gone mad for you. May you both have your wish: may he be a rose, and you a violet."',
        '"His sworn brother has come looking for you: Avtandil, a famous knight of Arabia, commander of King Rostevan. Write us news of yourself. Have the Kajis come home? How many warriors are there? Who guards you, and who is their chief? And send some token for the one who loves you."',
      ],
      'patmanNight',
    );
    const choice = yield choose('Avtandil', 'Add your own word to the letter.', [
      '"Tell her: Tariel lives, and is near."',
      '"Tell her: the knight who seeks you will not rest."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'Tell her this from me: Tariel lives, and he is nearer than she thinks.'
        : 'Tell her this from me: the knight who is seeking her will not rest until she is free.',
    );
    yield act(() => {
      const sorcerer = Stage.actor('sor');
      sorcerer.look = { ...LOOK.sorcerer, cloth: '#3a8a4a', clothDark: '#2a6a36' };
      sfx('select');
    });
    yield narrate(
      'The sorcerer put on a green mantle, and in that very moment he was lost to sight.',
    );
    yield act(() => {
      Stage.actor('sor').fadeTo = 0;
    });
    yield wait(1.4);
    yield ledger(
      'deed',
      "Sent Patman's sorcerer slave to Kajeti with her letter, and your word to Nestan.",
    );
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield card(
      [
        "He flew over the roofs like an arrow from a swift bow. He came to Kajeti at dusk, and passed the knights at the gates unseen, and went through the castle's locked gates as if they stood open.",
      ],
      'kajetiRock',
    );
    yield* sceneTower();
  }
  function* sceneTower() {
    yield act(() => {
      Stage.open('kajetiTower', [
        {
          id: 'nes',
          name: 'Nestan-Darejan',
          look: 'nestanCaptive',
          x: 380,
          facing: 1,
          state: 'grief',
        },
        { id: 'sor', name: 'The sorcerer slave', look: 'sorcerer', x: 940, facing: -1, alpha: 0 },
      ]);
      Music.set('sad');
    });
    yield fade(0, 1);
    yield act(() => {
      Stage.actor('sor').fadeTo = 1;
    });
    yield wait(1.0);
    yield act(() => {
      Stage.actor('nes').base = 'stand';
      Stage.actor('nes').facing = 1;
    });
    yield narrate(
      'A dark stranger, cloaked, long-haired, stood in her room. She was frightened, and thought he had come to do her harm. Her rose turned to saffron.',
    );
    yield stageWalk('sor', 720);
    yield say(
      'The sorcerer slave',
      "Do not be afraid of me. I am Patman's slave, sent to you; this letter will prove I am not lying. Let your rays come out again, O rose; do not fade so soon.",
    );
    yield narrate(
      'She marvelled, and opened her eyes wide. She read the letter, sighing, and wet it with her tears.',
    );
    yield say('Nestan-Darejan', 'Tell me: who is seeking me? Who even knows that I am alive?');
    yield say(
      'The sorcerer slave',
      "I can only tell you what I know. Since you went away, my lady's tears have not stopped. Now a knight has come, fair of face, with a hero's arm: he is seeking you. She told him everything. They begged me to hurry.",
    );
    yield say(
      'Nestan-Darejan',
      'I believe you. How else could Patman know who it was I was taken from? Somewhere he is alive, the one who burns me. I will write to her. And you, tell her how my heart is boiling.',
    );
    yield card(
      [
        'She wrote to Patman: "Mother, better than a mother! See what the world has done to me. You saved me from two sorcerers; now the whole might of the Kajis holds me here. A whole kingdom, many thousand heroes, guard one woman. Their queen has not come home, nor have the Kajis yet; but countless hosts keep watch, and bravely."',
        '"Whoever has come looking for me wears himself out for nothing. I beg you: write to my beloved, and ask him to have pity on me, and not to come. It is enough, what I suffer. Do not kill me with something worse: to see him dead. No one can help me; that is no idle talk. Here is the token you asked for: a strip cut from the veil he gave me. It is black, like my fate."',
      ],
      'kajetiTower',
    );
    yield act(() => {
      Stage.actor('nes').base = 'grief';
    });
    yield card(
      [
        'Then, weeping, she wrote to Tariel: "My own: this letter is the work of my hands. My pen is my own body, steeped in gall; for paper I fasten your heart to mine. Heart, sad heart: you are bound; do not loosen yourself."',
        '"See what the world does. However much light shines, for me it is darkness. Until now I did not think you were alive. Now I have heard, and I thank the Creator, and all my old grief I count as joy. Think of me as one lost to you. I sit nursing the love I planted."',
        '"I sit in a castle so high the eyes can hardly see the ground. The way in is a passage, with guards over it day and night. Do not think they are like other warriors. Do not kill me with a sorrow worse than this one. Since I am parted from you, give me up, with a heart harder than rock."',
        '"But, beloved: could there ever be anyone else for me? By your life, your moon will fall to no one but you, though three suns should rise. The great rocks are close to me here. I would throw myself down, and give my soul to you; perhaps heaven would give me wings."',
        '"Go to India; help my father, who is hard pressed by his enemies. Comfort him. And think of me, weeping for you. Here is the token: a strip from the veil that was yours. It is all that is left me of that great hope. The wheel of the seven heavens has turned against us in its anger."',
      ],
      'kajetiTower',
    );
    yield act(() => {
      Stage.actor('nes').base = 'stand';
    });
    yield narrate(
      'When she had finished, she cut a fringe from the veil. Her head was bare, and the long thick locks of her hair became her well.',
    );
    yield act(() => {
      Stage.actor('sor').fadeTo = 0;
    });
    yield wait(1.4);
    yield fade(1, 1);
    yield act(() => Stage.close());
    yield card(
      [
        "The slave went back to Gulansharo. He was at Patman's in an instant; he did not travel many days.",
      ],
      'gulanGarden',
    );
    yield act(() => {
      Stage.open('patmanHall', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 420, facing: 1 },
        { id: 'pat', name: 'Patman', look: 'patman', x: 760, facing: -1 },
      ]);
      Music.set('gulan');
    });
    yield fade(0, 0.8);
    yield act(() => {
      Stage.actor('avt').base = 'heart';
    });
    yield narrate(
      'Avtandil lifted up his hands and gave thanks to God, with full understanding, not like a man bewildered.',
    );
    yield ledger(
      'deed',
      "Received Nestan's letter to Tariel, and a strip cut from her black veil, to carry to him as a token.",
    );
    yield act(() => {
      Stage.actor('avt').base = 'stand';
    });
    yield say(
      'Avtandil',
      'What I wanted is done, and in good time; and your great kindness is still unpaid. I must go; I have no leisure to stay. The year is nearly gone. I will bring into Kajeti, quickly, the man who will destroy it.',
    );
    yield ledger(
      'oath',
      'To Patman: to bring Tariel into Kajeti, swiftly, before the Kajis come home.',
    );
    yield say(
      'Patman',
      'O lion, now the fire burns hotter: my heart will be parted from its light. But go quickly; do not grieve for me. If the Kajis come home before you, it will be hard to get in.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Story.flag('lettersBack');
    });
    yield fade(0, 0.8);
    yield narrate("Go down to the shore, where Pridon's slaves wait with the ship.");
  }

  /* ---------- Pridon's slaves, and the parting (stanzas 1290-1302) ---------- */
  function* sceneHarbour() {
    yield act(() => Story.flag('slavesSent'));
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('gulanGarden', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 420, facing: 1 },
        { id: 'p0', name: "Pridon's slave", look: 'pridonMan', x: 700, facing: -1 },
        { id: 'p1', name: "Pridon's slave", look: 'pridonMan', x: 820, facing: -1 },
        { id: 'p2', name: "Pridon's slave", look: 'pridonMan', x: 940, facing: -1 },
        { id: 'p3', name: "Pridon's slave", look: 'pridonMan', x: 1060, facing: -1 },
      ]);
      Music.set('calm');
    });
    yield fade(0, 0.8);
    yield say(
      'Avtandil',
      'Until now we were corpses; now we live again. We have heard what we wished. I will show you our enemies wounded and wretched yet.',
    );
    yield say(
      'Avtandil',
      'Go and tell Pridon the plain story. I cannot see him; my road is one of haste. Take all the treasure we won from the corsairs: it is little enough for what you have done. When I meet Pridon again, I will thank you better.',
    );
    const choice = yield choose('Avtandil', 'And the letter for their king?', [
      'Write to Pridon as a brother.',
      'Write to Pridon as a soldier.',
    ]);
    yield card(
      [
        choice === 0
          ? '"To Pridon, king of kings, lion-hearted, sun who sheds his rays without stint: your youngest brother greets you from far, far away. I have seen troubles, and been repaid for them. I have learned the whole story of the one like the sun, for whom that lion lies buried alive. The queen of the Kajis has her; she is captive in Kajeti. The Kajis are not yet home, but their host is beyond counting."'
          : '"To Pridon, king of kings, from his youngest brother, in haste. She is found: captive in Kajeti, the Kajis\' castle on its rock, guarded by a host beyond counting; their queen and her sorcerers are away. To go there seems sport to me, though the road is battle. Make your great voice bolder still."',
        '"Glad at heart, I rejoice. Wherever you and your brother Tariel are, the hard is made easy; no man can stand against you, and I think even rock softens before you. Forgive me that I could not see you: that moon is captive, and I have no leisure on the road. Soon we will come, merry; rejoice to see us. Help your brother like a brother. These slaves have served me beyond reward."',
      ],
      'gulanGarden',
    );
    yield narrate(
      "He rolled the letter and tied it, gave it to Pridon's slaves, and told them by word of mouth all that was needful. He gave them a ship full of fine things, a whole host of them.",
    );
    yield ledger(
      'deed',
      "Sent Pridon's four slaves home with a ship of the corsairs' treasure, and a letter: she is in Kajeti.",
    );
    yield act(() => {
      for (const [i, id] of ['p0', 'p1', 'p2', 'p3'].entries()) {
        Stage.actor(id).walkTo = 1400 + i * 60;
      }
    });
    yield wait(2.6);
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open(
        'gulanGardenDusk',
        [
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 760, facing: -1 },
          { id: 'pat', name: 'Patman', look: 'patman', x: 420, facing: 1, state: 'grief' },
          {
            id: 'usen',
            name: 'Usen',
            look: 'usen',
            x: 280,
            facing: 1,
            scale: 0.96,
            state: 'grief',
          },
          {
            id: 'ps',
            name: "Patman's slave",
            look: 'patmanSlave',
            x: 150,
            facing: 1,
            state: 'grief',
          },
        ],
        { leaves: 8, leafCol: '#f2c6c9' },
      );
    });
    yield fade(0, 0.8);
    yield narrate(
      'He found a ship sailing toward the country where Tariel was. But to leave Patman in her grief was heavy to him.',
    );
    yield say(
      'Patman',
      'O sun, what have you done to us? You burned us with your fire; why now do you leave us in the dark? Bury us with your own hands, then, since you are burying us anyway.',
    );
    const d = yield choose('Avtandil', 'Your last words to her.', [
      '"I will not forget what I owe you, Patman."',
      '"Weep less. You have done a great deed; you will hear of its end."',
    ]);
    yield say(
      'Avtandil',
      d === 0
        ? 'I will not forget what I owe you, Patman. Not as long as I live.'
        : 'Weep less. You have done a great deed, Patman; you will hear how it ends.',
    );
    yield act(() => {
      Stage.actor('avt').walkTo = 1400;
    });
    yield narrate(
      'Patman and Usen and their slaves wept hot tears, and those who parted from him shed a stream of blood.',
    );
    yield wait(1.2);
    yield ledger(
      'deed',
      "Left Gulansharo for the caves, with Nestan's letter and her token for Tariel.",
    );
    yield act(() => Story.flag('chapterDone'));
    yield* sceneEnd();
  }
  function* sceneEnd() {
    yield fade(1, 1.2);
    yield act(() => Stage.close());
    const lines = Story.chapterLedger().map(
      entry => (entry.kind === 'oath' ? '◆ ' : '• ') + entry.text,
    );
    const pages = [];
    for (let i = 0; i < lines.length; i += 4) {
      pages.push((i === 0 ? "Avtandil's oath ledger:\n" : '') + lines.slice(i, i + 4).join('\n'));
    }
    yield card(
      [
        { small: 'End of Chapter 5', title: 'Gulansharo' },
        ...(pages.length ? pages : ["Avtandil's oath ledger:\nEmpty."]),
      ],
      'gulanGardenDusk',
    );
    yield act(() => Story.nextChapter());
  }

  /* ---------- optional: the cutpurse, the tilt-yard, the verse (invented) ---------- */
  function* sceneCutpurse() {
    yield act(() => {
      Story.flag('cutpurseSeen');
    });
    yield say('A fruit-seller', 'Thief! Stop him! My purse, all I took today!');
    yield act(() => {
      const n = World.npc('cutpurse');
      if (n) {
        n.fleeing = true;
        n.visible = true;
      }
    });
    yield narrate(
      "A man in a brown scarf is running for the alleys behind the stalls with the fruit-seller's purse. Catch him.",
    );
  }
  function* sceneCatch() {
    yield act(() => {
      const n = World.npc('cutpurse');
      if (n) {
        n.fleeing = false;
        n.moving = false;
      }
    });
    yield say('A cutpurse', 'Back off, merchant! This knife is sharper than your prices.');
    const result = yield duel(0, { maxHp: avtHp() });
    yield act(() => {
      Story.flag('cutpurseDone');
      const n = World.npc('cutpurse');
      if (n) n.visible = false;
      Story.ledgerAdd(
        'deed',
        result.mercy === 'spare'
          ? 'Caught a cutpurse in the bazaar, gave the fruit-seller back her purse, and let the thief go.'
          : 'Caught a cutpurse in the bazaar and struck him down; the fruit-seller had her purse again.',
      );
    });
    yield say(
      'A fruit-seller',
      'God bless you, sir! A merchant who fights like a knight. Who ever heard of such a thing?',
    );
    yield say('Avtandil', 'A merchant has to guard his money, mother. Keep this one closer.');
  }
  function* talkChampion() {
    if (Story.has('tiltDone')) {
      yield say(
        'The tilt-yard champion',
        'Come back when you are tired of selling silk, merchant. We need a man like you.',
      );
      return;
    }
    if (!Story.has('waresDone')) {
      yield say(
        'The tilt-yard champion',
        'A merchant fresh off the boat! See to your bales first, friend, then come and watch real men.',
      );
      return;
    }
    yield say(
      'The tilt-yard champion',
      'You, the merchant everyone is staring at! They say you came through the corsairs alive. Take a stick and show us how, if you dare.',
    );
    const choice = yield choose('Avtandil', 'A merchant should not fight too well...', [
      'Take the stick. (A bout, optional)',
      '"I sell silk, friend; I do not fight."',
    ]);
    if (choice === 1) {
      yield say('The tilt-yard champion', 'Silk! Ha. Come back if you change your mind.');
      return;
    }
    yield duel(1, { maxHp: avtHp() });
    yield act(() => {
      Story.flag('tiltDone');
      const got = Kit.gain({ gold: 40 });
      Story.ledgerAdd(
        'deed',
        `Beat the tilt-yard champion of Gulansharo with a stick, in a merchant's coat, and took the tilt-yard's purse. (+${got})`,
      );
    });
    yield say(
      'The tilt-yard champion',
      'I yield, I yield! Never tell anyone a merchant did this to me.',
    );
  }
  function* sceneVerse() {
    yield narrate('He stood by the sea and looked west, toward Arabia, and sang.');
    yield shairi(VERSE);
    yield act(() => {
      Story.state.maxHp += 15;
      Story.flag('verseDone');
      Story.ledgerAdd(
        'deed',
        'Sang by the sea at Gulansharo of the rose far away. (+15 max health)',
      );
      const vista = World.npc('vista');
      if (vista) vista.visible = false;
    });
  }

  /* ---------- optional: the silk stall, the harbour's errands, the thief on the roofs (invented) ---------- */
  const STALL = [880, 860]; // Usam, by the caravanserai where the wares were laid out
  const HARBOUR = [800, 1330]; // the harbourmaster, on the quay below Usen's garden
  const BAZAAR = [1240, 1080]; // where the thief is seen, the morning after the raid
  // where the sea has put the three drifted bales ashore, along the sand below the city
  const BALES = [
    [180, 1400],
    [1380, 1405],
    [1620, 1420],
  ];
  const balesFound = () => BALES.filter((bale, i) => Story.has('bale' + i)).length;
  let roofTries = 0; // chases lost so far: each makes the thief a little slower (rooftops.js)

  // the buyers who come to the silk stall, in turn (market.js explains the numbers)
  const BUYERS = [
    {
      name: 'A spice merchant',
      look: 'bmerchant',
      low: 30,
      top: 54,
      speed: 0.55,
      patience: 3,
      drop: 5,
      greet:
        'Silk from Baghdad? Let me feel it. Hm. I have seen better. What do you want for a bolt?',
      offended: ['For that I could buy the loom!', "You are a thief in a merchant's coat."],
      sold: 'Done, and you have robbed me. My wife will be pleased.',
      cheap: 'Done! Done, before you change your mind.',
      leave: 'Keep your silk. There are other stalls.',
    },
    {
      name: 'A sea captain',
      look: 'seaCaptain',
      low: 40,
      top: 62,
      speed: 0.7,
      patience: 2,
      drop: 6,
      greet: 'I sail for Basra on the tide. Name a price for the blue, and be quick about it.',
      offended: ['The tide will not wait for that price, merchant.'],
      sold: 'A fair price. It will fetch double in Basra.',
      cheap: 'Ha! I will drink to you in Basra.',
      leave: 'The tide is turning. Good day.',
    },
    {
      name: 'A steward of the palace',
      look: 'eunuch',
      low: 52,
      top: 82,
      speed: 0.85,
      patience: 2,
      drop: 8,
      greet: "The palace needs silk for the king's new robes. The gold. Do not try my patience.",
      offended: ['You forget whose robes this silk will become, merchant.'],
      sold: 'The king will wear it. Be honoured.',
      cheap: 'Is that all? The palace thanks you.',
      leave: 'The palace will buy elsewhere.',
    },
  ];

  function* talkUsam() {
    if (!Story.has('waresDone')) {
      yield say(
        'Usam',
        'Show the wares first, master, and set aside the best for the king. That is the custom here.',
      );
      return;
    }
    if (Story.has('stallDone')) {
      yield say('Usam', 'The silk sells well, master; and not a man of us has said a word.');
      return;
    }
    yield say(
      'Usam',
      'Master, there are buyers at the stall, and every one of them thinks a merchant from Baghdad is a fool. Will you deal with them yourself? You are the hard bargainer, after all.',
    );
    const choice = yield choose('Avtandil', 'A merchant should act like one.', [
      'Take the stall. (Haggling, optional)',
      '"Not today, Usam."',
    ]);
    if (choice === 1) {
      yield say('Usam', 'As you say, master. They will keep.');
      return;
    }
    const result = yield mini(
      makeHaggle({
        title: 'The Silk Stall',
        sub: 'Call your price as the needle sweeps. Inside his band he pays it; past it he loses patience.',
        bg: 'gulanBazaar',
        sellerLook: 'avtandilMerchant',
        buyers: BUYERS,
      }),
    );
    yield act(() => {
      Story.flag('stallDone');
      const got = result.total > 0 ? Kit.gain({ gold: result.total }) : 'nothing';
      Story.ledgerAdd(
        'deed',
        `Kept the caravan's silk stall in the bazaar of Gulansharo, and haggled like a merchant born. (+${got})`,
      );
    });
    yield* scenePoorWoman();
  }
  // the last bolt, and a woman who cannot pay for it ("What you give away is yours", stanza 50)
  function* scenePoorWoman() {
    yield say(
      'A poor woman',
      "Sir... the last bolt of the red, for my daughter's wedding? I have only this.",
    );
    yield narrate(
      'She holds out a handful of copper: not a tenth of what the steward paid for his.',
    );
    const choice = yield choose('Avtandil', 'The last bolt of red silk.', [
      'Give it to her, and let her keep her copper.',
      'Keep it for a buyer who can pay.',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'Take it, mother, and keep your copper too. Let the bride wear it, and be happy.',
      );
      yield act(() => {
        Story.state.maxHp += 10;
        Story.ledgerAdd(
          'deed',
          "Gave the last bolt of red silk to a poor woman for her daughter's wedding, and would not take her copper. (+10 max health)",
        );
      });
      yield say('A poor woman', 'God keep you, merchant. You do not bargain like the others.');
      return;
    }
    yield say('Avtandil', 'I am sorry, mother. It is promised.');
    yield say(
      'Usam',
      "I will sell it to the steward's men this afternoon, master. Twenty-five gold, I should think.",
    );
    yield act(() => {
      const got = Kit.gain({ gold: 25 });
      Story.ledgerAdd('deed', `Sold the last bolt of red silk to the palace. (+${got})`);
    });
  }

  function* talkHarbourmaster() {
    if (Story.has('portersDone') && Story.has('balesDone')) {
      yield say(
        'The harbourmaster',
        'Gulansharo owes you, merchant. Come back when you are tired of silk; I can always use a man who can count and carry.',
      );
      return;
    }
    if (!Story.has('harbourMet')) {
      yield act(() => {
        Story.flag('harbourMet');
        BALES.forEach((spot, i) => {
          const bale = World.npc('bale' + i);
          if (bale) bale.visible = true;
        });
      });
      yield say(
        'The harbourmaster',
        'You are the merchant whose ship came through the corsairs? Then you are lucky, and I need luck. Two things are going wrong on my quay.',
      );
      yield say(
        'The harbourmaster',
        "My porters stand about boasting, and their head man swears no merchant alive could load a ship as fast as he does. And three bales of silk went over the side of a lighter in last week's wind. The sea has been putting them ashore somewhere along the beach.",
      );
      yield say(
        'The harbourmaster',
        'Shame my porters, or find my bales, and I will pay you for either.',
      );
    }
    const options = [];
    if (!Story.has('portersDone')) {
      options.push({ label: "Take up the porters' wager.", scene: scenePorters });
    }
    if (!Story.has('balesDone')) {
      if (balesFound() === BALES.length) {
        options.push({ label: 'Hand over the three bales.', scene: sceneBalesBack });
      } else {
        options.push({ label: 'Ask about the drifted bales.', scene: sceneBalesWhere });
      }
    }
    options.push({ label: '"Another time."', scene: null });
    const choice = yield choose(
      'Avtandil',
      'The harbourmaster waits.',
      options.map(option => option.label),
    );
    const scene = options[choice].scene;
    if (scene) yield* scene();
  }
  function* sceneBalesWhere() {
    yield say(
      'The harbourmaster',
      'Look along the sand, east and west of the garden. The sea puts things ashore there, when it is done with them.',
    );
  }
  function* sceneBalesBack() {
    yield say(
      'The harbourmaster',
      'All three! A little salt never hurt good silk. Here is the salvage, as I promised, and two pearls the divers brought me, for luck.',
    );
    yield act(() => {
      Story.flag('balesDone');
      const got = Kit.gain({ gold: 30, goods: { pearls: 2 } });
      Story.ledgerAdd(
        'deed',
        `Found the three bales the sea took from the harbour of Gulansharo, and brought them back. (+${got})`,
      );
    });
  }
  // a drifted bale, picked up off the sand
  function* takeBale(i) {
    yield act(() => {
      Story.flag('bale' + i);
      const npc = World.npc('bale' + i);
      if (npc) npc.visible = false;
      sfx('wood');
      const found = balesFound();
      Toast.show(
        'A drifted bale',
        found < BALES.length
          ? `${found} of ${BALES.length} found.`
          : 'All three found. Take them to the harbourmaster.',
      );
    });
  }
  function* talkHeadPorter() {
    if (Story.has('portersDone')) {
      yield say(
        'The head porter',
        "Here he is, the merchant with a porter's back! Mind the ropes, sir.",
      );
      return;
    }
    if (!Story.has('harbourMet')) {
      yield say(
        'The head porter',
        'Out of the way, merchant. Some of us work for a living. Talk to the harbourmaster if you want something.',
      );
      return;
    }
    yield* scenePorters();
  }
  function* scenePorters() {
    yield say(
      'The head porter',
      "A merchant, loading bales? Your hands are softer than your silk. Very well: we heave bales into that ship until the harbourmaster's glass runs out, and the man who loads more wins.",
    );
    const result = yield mini(
      makeLoading({
        title: "The Porters' Wager",
        sub: 'Press the keys over the bale, in order, to heave it aboard. Load more than the head porter.',
        bg: 'gulanGarden',
        heroLook: 'avtandilMerchant',
        rivalName: 'The head porter',
        rivalLook: 'headPorter',
        time: 25,
        rivalEvery: [1.5, 1.9],
      }),
    );
    if (!result.won) {
      yield say(
        'The head porter',
        'Ha! Merchants. Come back when your arms have grown, and we will go again.',
      );
      return;
    }
    yield say(
      'The head porter',
      'Well! I take it back, all of it. You heave like a man who has carried worse than silk.',
    );
    yield act(() => {
      Story.flag('portersDone');
      const got = Kit.gain({ gold: 35, goods: { silk: 1 } });
      Story.ledgerAdd(
        'deed',
        `Out-loaded the head porter on the quay of Gulansharo, and won the harbourmaster's wager. (+${got})`,
      );
    });
  }

  // the morning after the raid: a thief takes to the roofs with a pearl-seller's pearls
  function* sceneThief() {
    yield act(() => Story.flag('roofsSeen'));
    yield say('A pearl-seller', 'My pearls! He has my string of pearls! There, on the wall!');
    yield narrate(
      'A boy in a yellow scarf goes up a vine like a cat, the pearls in his teeth, and away over the flat roofs toward the harbour.',
    );
    yield* sceneChase();
  }
  function* talkPearlSeller() {
    if (Story.has('roofsDone')) {
      yield say('A pearl-seller', 'Every pearl, sir knight, every one. God bless you.');
      return;
    }
    if (!Story.has('roofsSeen')) {
      yield say('A pearl-seller', 'Pearls from the bay, sir! The best in Gulansharo.');
      return;
    }
    yield say(
      'A pearl-seller',
      'He is still up there, sir, I saw his scarf over by the harbour! Oh, my pearls...',
    );
    yield* sceneChase();
  }
  function* sceneChase() {
    const choice = yield choose('Avtandil', 'Up the vine after him?', [
      'After him! (A chase over the roofs, optional)',
      'Leave it to the watch.',
    ]);
    if (choice === 1) {
      yield say('A pearl-seller', 'The watch is asleep in the sun! Oh, my pearls...');
      return;
    }
    const result = yield mini(
      makeRooftops({
        title: 'Over the Roofs',
        sub: 'Jump the gaps and the jars with Space, slide under the washing with S. Catch him before the quay.',
        bg: 'gulanRoofs',
        heroLook: 'avtandil',
        thiefName: 'The boy',
        thiefLook: 'roofThief',
        seed: 517,
        tries: roofTries,
      }),
    );
    roofTries++;
    if (!result.caught) {
      yield narrate(
        'He is gone over the roofs. The pearl-seller is still wailing in the bazaar; ask her, and you may yet pick up his trail.',
      );
      return;
    }
    yield* sceneCaught();
  }
  function* sceneCaught() {
    yield act(() => Story.flag('roofsDone'));
    yield fade(1, 0.5);
    yield act(() => {
      Stage.open('gulanRoofTop', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 540, facing: 1 },
        { id: 'boy', name: 'The boy', look: 'roofThief', x: 760, facing: -1, scale: 0.86 },
      ]);
    });
    yield fade(0, 0.5);
    yield say('The boy', 'Let go! Let go, I will give them back! Here, take them, take them!');
    yield narrate('He is perhaps twelve, all ribs and elbows, and he has not eaten today.');
    yield say('Avtandil', 'Why steal pearls, when you cannot eat them?');
    yield say(
      'The boy',
      'To sell to the sailors at the harbour. They do not ask where things come from. My mother is sick, sir.',
    );
    const choice = yield choose('Avtandil', 'The pearls are in your hand.', [
      'Give him gold for bread, and let him go.',
      'Take him down to the city watch.',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'Here. Buy bread, and whatever your mother needs. And stay off the roofs: the next man may not be so kind.',
      );
      yield say('The boy', '...God keep you, sir!');
      yield act(() => {
        Story.state.maxHp += 10;
        Story.ledgerAdd(
          'deed',
          'Caught a boy who stole a string of pearls, gave them back to the pearl-seller, and let him go with gold for bread. (+10 max health)',
        );
      });
    } else {
      yield say('Avtandil', 'You will tell your story to the watch, not to me.');
      yield act(() => {
        const got = Kit.gain({ gold: 40 });
        Story.ledgerAdd(
          'deed',
          `Caught a boy who stole a string of pearls on the roofs of Gulansharo, and gave him to the watch; the pearl-seller paid a reward. (+${got})`,
        );
      });
    }
    yield fade(1, 0.5);
    yield act(() => Stage.close());
    yield fade(0, 0.5);
    yield say(
      'A pearl-seller',
      'My pearls! Every one! Bless you, sir knight. And they said you were a merchant!',
    );
  }

  /* ---------- chapter hooks ---------- */
  const SENTRIES = [
    // the Chachnagir's own men: they fight if they see you
    {
      id: 's0',
      look: 'seaSentry',
      x: 1780,
      y: 1105,
      patrol: [
        [1780, 1105],
        [2290, 1105],
      ],
      speed: 40,
      cone: 150,
      wait: 1.8,
    },
    {
      id: 's1',
      look: 'seaSentry2',
      x: 2130,
      y: 965,
      patrol: [
        [2170, 965],
        [2290, 965],
      ],
      speed: 35,
      cone: 140,
      wait: 2.0,
    },
    {
      id: 's2',
      look: 'seaSentry',
      x: 1760,
      y: 975,
      patrol: [
        [1760, 975],
        [1890, 975],
      ],
      speed: 40,
      cone: 140,
      wait: 1.6,
    },
    {
      id: 's3',
      look: 'seaSentry2',
      x: 1560,
      y: 1250,
      patrol: [
        [1560, 1250],
        [1560, 1390],
      ],
      speed: 40,
      cone: 140,
      wait: 1.5,
    },
  ];
  const CHAPTER = {
    num: 5,
    short: 'Chapter 5',
    title: 'Chapter 5: Gulansharo',
    saveKey: 'tigersSkin.ch5',
    // Avtandil's health earned in earlier chapters carries over on top of this
    hero: { name: 'Avtandil', look: 'avtandilMerchant' },
    maxHp: 105,
    titleBg: 'gulanGarden',
    titleLeaf: '#f2c6c9',
    portraits: {
      Avtandil: 'avtandilMerchant',
      'Nestan-Darejan': 'nestanCaptive',
      Nestan: 'nestanCaptive',
    },
    demo: [
      { name: 'Avtandil', look: 'avtandilMerchant', x: 560, facing: 1, state: 'stand' },
      { name: 'Patman', look: 'patman', x: 820, facing: -1, state: 'stand' },
    ],
    intro: sceneIntro,
    resume(flags) {
      if (flags.taleDone) PORTRAIT.Avtandil = 'avtandil';
      if (!flags.introDone) return { scene: sceneIntro };
      if (flags.chapterDone) return { region: 'gulanMorning', scene: sceneEnd };
      if (flags.taleDone) return { region: 'gulanMorning' };
      if (flags.raid) {
        safeSpots = [];
        return { region: 'gulanNight' };
      }
      return { region: 'gulansharo' };
    },
    populate(flags, add, key) {
      if (key === 'gulansharo') {
        add({
          id: 'gardener',
          name: 'The gardener',
          look: 'gardener',
          x: 600,
          y: 1260,
          ang: Math.PI,
          talk: function* () {
            yield say(
              'The gardener',
              flags.welcomed
                ? 'The lady Patman speaks of nothing but you, sir. I have never seen her so cheerful.'
                : "Up the hill, sir, with the lady's slaves. They will show you the way.",
            );
          },
        });
        if (!flags.welcomed) {
          ESCORT.forEach((id, i) =>
            add({
              id,
              name: "Patman's slave",
              look: 'patmanSlave',
              x: 470 + (i % 2) * 60,
              y: 1290 - Math.floor(i / 2) * 50,
              ang: -Math.PI / 2,
              ghost: true,
            }),
          );
        }
        CROWD_LINES.forEach(([who, line], i) =>
          add({
            id: 'crowd' + i,
            name: who,
            look: who === 'A townswoman' ? (i % 2 ? 'lady2' : 'lady') : 'townsman',
            x: [820, 1000, 1200, 1620][i],
            y: [920, 770, 770, 770][i],
            ang: [Math.PI, Math.PI / 2, Math.PI / 2, Math.PI / 2][i],
            talk: function* () {
              yield say(who, line);
            },
          }),
        );
        for (let i = 0; i < 4; i++) {
          add({
            id: 'pri' + i,
            name: "Pridon's slave",
            look: 'pridonMan',
            x: 420 + i * 50,
            y: 880,
            ang: -Math.PI / 2,
            talk: function* () {
              yield say(
                "Pridon's slave",
                'We are at your command, lord. Our king told us to guard you like his own eyes.',
              );
            },
          });
        }
        add({
          id: 'usam',
          name: 'Usam',
          look: 'usam',
          x: STALL[0],
          y: STALL[1],
          ang: Math.PI,
          talk: talkUsam,
        });
        // the quay: the harbourmaster, his porters, and the bales the sea put ashore
        add({
          id: 'harbourmaster',
          name: 'The harbourmaster',
          look: 'harbourMaster',
          x: HARBOUR[0],
          y: HARBOUR[1],
          ang: Math.PI,
          talk: talkHarbourmaster,
        });
        add({
          id: 'headPorter',
          name: 'The head porter',
          look: 'headPorter',
          x: HARBOUR[0] + 150,
          y: HARBOUR[1] + 20,
          ang: Math.PI,
          talk: talkHeadPorter,
        });
        [
          [HARBOUR[0] + 90, HARBOUR[1] + 50],
          [HARBOUR[0] + 210, HARBOUR[1] - 20],
        ].forEach(([x, y], i) =>
          add({
            id: 'porter' + i,
            name: 'A porter',
            look: 'porter',
            x,
            y,
            ang: Math.PI / 2,
            ghost: true,
          }),
        );
        // the bales are there from the start, but can be found only once the harbourmaster has asked (talkHarbourmaster)
        BALES.forEach(([x, y], i) => {
          if (flags['bale' + i]) return;
          add({
            id: 'bale' + i,
            name: 'A drifted bale',
            spot: true,
            visible: !!flags.harbourMet,
            x,
            y,
            reach: 70,
            prompt: 'Take up the drifted bale',
            talk: () => takeBale(i),
          });
        });
        add({
          id: 'gateA',
          name: 'A sentry',
          look: 'seaSentry',
          x: 1995,
          y: 905,
          ang: -Math.PI / 2,
          talk: function* () {
            yield say(
              'A sentry',
              "This is the house of the Chachnagir, a lord of the king's court. Merchants go round.",
            );
          },
        });
        add({
          id: 'gateB',
          name: 'A sentry',
          look: 'seaSentry2',
          x: 2055,
          y: 905,
          ang: -Math.PI / 2,
        });
        add({
          id: 'king0',
          name: 'A guard',
          look: 'kguard',
          x: 1000,
          y: 330,
          ang: Math.PI / 2,
          ghost: true,
        });
        add({
          id: 'king1',
          name: 'A guard',
          look: 'kguard',
          x: 1100,
          y: 330,
          ang: Math.PI / 2,
          ghost: true,
        });
        if (!flags.cutpurseDone) {
          add({
            id: 'fruit',
            name: 'A fruit-seller',
            look: 'poor',
            x: 1200,
            y: 1130,
            ang: 0,
            talk: function* () {
              yield say(
                'A fruit-seller',
                flags.cutpurseSeen
                  ? 'Catch him, sir, catch him!'
                  : 'Figs, sir? Pomegranates? Sweeter than any in Baghdad.',
              );
            },
          });
          add({
            id: 'cutpurse',
            name: 'A cutpurse',
            look: 'cutpurse',
            x: 1290,
            y: 1130,
            ang: Math.PI,
            visible: true,
            ghost: true,
            fleePath: [
              [1500, 1140],
              [1620, 1260],
              [1640, 1330],
            ],
          });
        }
        add({
          id: 'champ',
          name: 'The tilt-yard champion',
          look: 'tiltChamp',
          x: 350,
          y: 430,
          ang: 0,
          talk: talkChampion,
        });
        [
          [260, 380],
          [440, 380],
          [260, 480],
          [440, 480],
        ].forEach(([x, y], i) =>
          add({
            id: 'tilt' + i,
            name: 'A townsman',
            look: i % 2 ? 'townsman' : 'soldier',
            x,
            y,
            ang: Math.atan2(430 - y, 350 - x),
            ghost: true,
          }),
        );
        if (!flags.verseDone) {
          add({
            id: 'vista',
            name: 'The sea',
            spot: true,
            x: 1150,
            y: 1390,
            reach: 120,
            prompt: 'Stop, and sing',
            talk: sceneVerse,
          });
        }
      } else if (key === 'gulanNight') {
        safeSpots = [];
        add({
          id: 'w0',
          name: 'The city watch',
          look: 'watchman',
          x: 900,
          y: 830,
          patrol: [
            [900, 830],
            [1350, 830],
          ],
          speed: 50,
          cone: 140,
          wait: 1.4,
        });
        add({
          id: 'w1',
          name: 'The city watch',
          look: 'watchman',
          x: 1780,
          y: 760,
          patrol: [
            [1540, 760],
            [1780, 760],
          ],
          speed: 45,
          cone: 140,
          wait: 2.2,
        });
        for (const s of SENTRIES) {
          if (!flags['down_' + s.id]) add({ ...s, name: 'A sentry', fight: true });
        }
        if (!flags.doorDone) {
          add({
            id: 'dg0',
            name: 'A sentry',
            look: 'seaSentry',
            x: 1990,
            y: 1140,
            ang: Math.PI,
            ghost: true,
          });
          add({
            id: 'dg1',
            name: 'A sentry',
            look: 'seaSentry2',
            x: 2060,
            y: 1140,
            ang: 0,
            ghost: true,
          });
        }
        add({
          id: 'guide',
          name: "Patman's slave",
          look: 'patmanSlave',
          x: flags.atGate ? 1690 : 1450,
          y: flags.atGate ? 760 : 760,
          ang: 0,
          ghost: true,
        });
      } else if (key === 'gulanMorning') {
        add({
          id: 'gardener',
          name: 'The gardener',
          look: 'gardener',
          x: 600,
          y: 1260,
          ang: Math.PI,
          talk: function* () {
            yield say(
              'The gardener',
              'A knight! All this time, a knight. The whole city is talking, sir.',
            );
          },
        });
        add({
          id: 'pearlSeller',
          name: 'A pearl-seller',
          look: 'lady2',
          x: BAZAAR[0] - 40,
          y: BAZAAR[1] + 30,
          ang: Math.PI,
          talk: talkPearlSeller,
        });
        [
          ['A townswoman', 'He was a knight all along! I said so. Did I not say so?'],
          [
            'A townsman',
            "They found the Chachnagir's guards dead at his door, and no Chachnagir. The king's men are asking questions. Nobody saw anything.",
          ],
        ].forEach(([who, line], i) =>
          add({
            id: 'crowd' + i,
            name: who,
            look: i ? 'townsman' : 'lady',
            x: [1000, 1250][i],
            y: 770,
            ang: Math.PI / 2,
            talk: function* () {
              yield say(who, line);
            },
          }),
        );
        if (flags.lettersBack) {
          for (let i = 0; i < 4; i++) {
            add({
              id: 'pri' + i,
              name: "Pridon's slave",
              look: 'pridonMan',
              x: 600 + i * 50,
              y: 1330,
              ang: Math.PI / 2,
              ghost: true,
            });
          }
        } else {
          for (let i = 0; i < 4; i++) {
            add({
              id: 'pri' + i,
              name: "Pridon's slave",
              look: 'pridonMan',
              x: 420 + i * 50,
              y: 880,
              ang: -Math.PI / 2,
              talk: function* () {
                yield say(
                  "Pridon's slave",
                  "A knight's raiment suits you, lord. We never doubted it.",
                );
              },
            });
          }
        }
      }
    },
    trigger(flags, key, near) {
      if (key === 'gulansharo') {
        if (!flags.welcomed) followers(ESCORT);
        if (!flags.welcomed && near(DOORS.patman[0], DOORS.patman[1], 70)) return sceneWelcome;
        if (flags.welcomed && !flags.waresDone && near(DOORS.serai[0], DOORS.serai[1], 70)) {
          return sceneWares;
        }
        if (flags.waresDone && !flags.visitDone && near(DOORS.patman[0], DOORS.patman[1], 70)) {
          return sceneVisit;
        }
        if (flags.letterDone && near(DOORS.serai[0], DOORS.serai[1], 70)) return sceneDusk;
        // the cutpurse
        const cp = World.npc('cutpurse');
        if (cp && cp.visible && !flags.cutpurseDone) {
          if (flags.waresDone && !flags.cutpurseSeen && near(1240, 1080, 170)) return sceneCutpurse;
          if (cp.fleeing) {
            const dt = Math.min(0.05, World.t - (cp.lastT || World.t));
            cp.lastT = World.t;
            const tgt = cp.fleePath[cp.fi || 0];
            if (tgt && World.moveToward(cp, tgt[0], tgt[1], 112, dt)) cp.fi = (cp.fi || 0) + 1;
            if (!tgt) cp.moving = false;
          }
          if (flags.cutpurseSeen && Math.hypot(World.player.x - cp.x, World.player.y - cp.y) < 55) {
            return sceneCatch;
          }
        }
      } else if (key === 'gulanNight') {
        if (World.spotted) return World.spotted.fight ? sceneSentry : sceneWatch;
        if (!flags.atGate || flags.doorDone) followers(['guide'], 60);
        noteSafeSpot(flags);
        if (!flags.atGate && near(DOORS.gate[0], DOORS.gate[1], 80)) return sceneGate;
        if (flags.atGate && !flags.doorDone && near(DOORS.door[0], DOORS.door[1], 60)) {
          return sceneDoor;
        }
        if (flags.doorDone && near(DOORS.patman[0], DOORS.patman[1] + 10, 70)) return sceneReport;
      } else if (key === 'gulanMorning') {
        if (!flags.mealDone && near(DOORS.patman[0], DOORS.patman[1], 70)) return sceneMeal;
        if (flags.mealDone && !flags.roofsSeen && near(BAZAAR[0], BAZAAR[1], 200)) {
          return sceneThief;
        }
        if (flags.mealDone && !flags.revealed && near(DOORS.serai[0], DOORS.serai[1], 70)) {
          return sceneReveal;
        }
        if (
          flags.lettersBack &&
          !flags.slavesSent &&
          near(DOORS.landing[0], DOORS.landing[1], 110)
        ) {
          return sceneHarbour;
        }
      }
      return null;
    },
    objective(flags, k) {
      const target = (text, x, y) => ({ text, x, y });
      if (k === 'gulansharo') {
        if (!flags.welcomed) {
          return target(
            "Go up into the city with Patman's slaves, to her house",
            DOORS.patman[0],
            DOORS.patman[1],
          );
        }
        if (!flags.waresDone) {
          return target('Lay out your wares at the caravanserai', DOORS.serai[0], DOORS.serai[1]);
        }
        if (!flags.visitDone) return target('Call on Patman', DOORS.patman[0], DOORS.patman[1]);
        return target(
          'At nightfall, go to Patman: wait at the caravanserai until evening',
          DOORS.serai[0],
          DOORS.serai[1],
        );
      } else if (k === 'gulanNight') {
        if (!flags.atGate) {
          return target(
            "Follow Patman's slave to the Chachnagir's palace by the sea",
            DOORS.gate[0],
            DOORS.gate[1] - 20,
          );
        }
        if (!flags.doorDone) {
          return target(
            'Reach the palace door unseen (Shift to creep)',
            DOORS.door[0],
            DOORS.door[1],
          );
        }
        return target("Go back, unseen, to Patman's house", DOORS.patman[0], DOORS.patman[1] + 10);
      } else if (k === 'gulanMorning') {
        if (!flags.mealDone) {
          return target(
            'Patman has invited you to eat: go to her house',
            DOORS.patman[0],
            DOORS.patman[1],
          );
        }
        if (!flags.revealed) {
          return target(
            'Go back to the caravanserai, and at evening send for Patman',
            DOORS.serai[0],
            DOORS.serai[1],
          );
        }
        if (!flags.slavesSent) {
          return target(
            "Go down to the shore, where Pridon's slaves wait with the ship",
            DOORS.landing[0],
            DOORS.landing[1],
          );
        }
      }
      return null;
    },
    side(flags, k) {
      if (k === 'gulanMorning') {
        if (flags.mealDone && !flags.roofsDone) {
          return { text: 'Optional: a cry from the bazaar', x: BAZAAR[0], y: BAZAAR[1] };
        }
        return null;
      }
      if (k !== 'gulansharo' || !flags.waresDone) return null;
      if (!flags.stallDone) return { text: 'Optional: the silk stall', x: STALL[0], y: STALL[1] };
      if (!flags.cutpurseDone) return { text: 'Optional: the bazaar', x: BAZAAR[0], y: BAZAAR[1] };
      if (!flags.tiltDone) return { text: 'Optional: the tilt-yard', x: 350, y: 430 };
      if (!flags.portersDone || !flags.balesDone) {
        // once the harbourmaster has asked, the feather points to the next bale still on the sand
        const bale = BALES.findIndex((spot, i) => !flags['bale' + i]);
        if (flags.harbourMet && !flags.balesDone && bale >= 0 && flags.portersDone) {
          return { text: 'Optional: a drifted bale', x: BALES[bale][0], y: BALES[bale][1] };
        }
        return { text: 'Optional: the harbour', x: HARBOUR[0], y: HARBOUR[1] };
      }
      if (!flags.verseDone) return { text: 'Optional: sing by the sea', x: 1150, y: 1390 };
      return null;
    },
    // the drifted bales still on the sand (populate puts a spot on each to take it up); the 3D view lays them out too
    groundItems(key) {
      if (key !== 'gulansharo' || !Story.has('harbourMet')) return [];
      const bales = BALES.map(([x, y], i) => ({ type: 'bale', x, y, i, glint: true }));
      return bales.filter(bale => !Story.has('bale' + bale.i));
    },
    // the bales on the top-down map, with a glint so the eye finds them
    renderGround(key, cameraX, cameraY, t) {
      for (const { x, y, i } of this.groundItems(key)) {
        drawBale(x - cameraX, y - cameraY, 0.8, 0.3);
        const shine = 0.5 + 0.5 * Math.sin(t * 3 + i);
        ctx.globalAlpha = shine;
        star(x - cameraX + 14, y - cameraY - 14, 7, '#fff4c8', t);
        ctx.globalAlpha = 1;
      }
    },
  };

  return { REGIONS, DUELS, CHAPTER };
});
