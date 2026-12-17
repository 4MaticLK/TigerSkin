import { GROUND, Music, TAU, sfx } from '../../engine/core.js';
import { LOOK, makeFighter } from '../../engine/fighter.js';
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
  walk,
} from '../../engine/script.js';
import { Fade, Stage } from '../../engine/ui.js';
import { World } from '../../engine/world.js';
import { errandGoal, errandScene, populateErrands } from './errands.js';
/* Chapter 3: Two Oaths. Avtandil leaves Tariel at the cave, rides home to Arabia, tells the king and Tinatin what
   he found, is refused leave to go back, writes his testament and steals away by night; then rides back to the
   caves and finds Tariel gone. Follows Rustaveli's stanzas 641-840 (Wardrop's numbering).
   All dialogue is original English that paraphrases Rustaveli; it does not quote any translation. */

/* The whole chapter lives inside this function, so its scenes and tables do not clash with the other chapters'.
   The engine loads one chapter at a time (Chapters.load), which makes its REGIONS, DUELS and CHAPTER the live ones. */
Chapters.define(3, () => {
  /* ---------- regions ---------- */
  const BORDER_DAY = {
    grass: ['#9a8a52', '#a8985c', '#8a7a46'],
    light: '#c8b878',
    dark: '#5a4e2c',
    path: '#c9a878',
    pathDark: '#7d6440',
    water: '#4a6a70',
    waterLight: '#9ab8b8',
    bank: '#5a4a30',
    shallow: '#7a9a98',
    tree: ['#5a3a1e', '#8a5a2a', '#c89a50'],
    trunk: '#2a1c12',
    rock: '#8a7a6a',
    rockDark: '#4a3e34',
    flowers: null,
    tint: 'rgba(255,170,130,0.10)',
    leaf: '#e0b070',
    leafN: 24,
    wind: 0.8,
    mood: 'wild',
  };
  const BORDER_NIGHT = {
    ...BORDER_DAY,
    tint: 'rgba(40,60,140,0.12)',
    night: 'rgba(6,10,30,0.62)',
    leaf: '#6a5a4a',
    leafN: 4,
    wind: 0.5,
    mood: 'night',
  };
  function borderSpec(night) {
    const props = [
      { type: 'cave', x: 2290, y: 620 },
      { type: 'rocks', x: 1860, y: 900, r: 60, n: 5 },
      { type: 'rock', x: 1980, y: 560, r: 24 },
      { type: 'rock', x: 1050, y: 560, r: 20 },
    ];
    if (night) {
      props.push({ type: 'vista', x: 1100, y: 1110 });
    } else {
      props.push(
        { type: 'tent', x: 300, y: 620, col: '#8e2b22' },
        { type: 'tent', x: 470, y: 600, col: '#2d3b5e' },
        { type: 'tent', x: 260, y: 930, col: '#2d3b5e' },
        { type: 'tent', x: 450, y: 950, col: '#8e2b22' },
        { type: 'tent', x: 620, y: 640, col: '#8e2b22' },
        { type: 'tent', x: 610, y: 930, col: '#2d3b5e' },
        { type: 'banner', x: 540, y: 700, col: '#8e2b22' },
        { type: 'banner', x: 540, y: 850, col: '#8e2b22' },
        { type: 'fire', x: 380, y: 780 },
      );
    }
    return {
      w: 2400,
      h: 1400,
      seed: 83,
      spawn: night ? [120, 760, 0] : [2180, 640, Math.PI],
      trees: 120,
      pal: night ? BORDER_NIGHT : BORDER_DAY,
      paths: [
        [
          [2200, 640],
          [1900, 700],
          [1700, 760],
          [1490, 760],
          [1200, 790],
          [900, 770],
          [600, 770],
          [0, 770],
        ],
        ...(night
          ? [
              [
                [1100, 790],
                [1100, 1040],
              ],
            ]
          : []),
      ],
      water: [
        {
          pts: [
            [1470, -40],
            [1530, 400],
            [1490, 760],
            [1520, 1100],
            [1480, 1440],
          ],
          w: 80,
          fords: [[1490, 765, 64]],
        },
      ],
      cliffs: [
        {
          pts: [
            [2400, -40],
            [2350, 300],
            [2340, 540],
          ],
          w: 120,
        },
        {
          pts: [
            [2340, 720],
            [2360, 1000],
            [2420, 1440],
          ],
          w: 120,
        },
      ],
      clear: [
        [2170, 640, 170],
        [1490, 765, 90],
        [420, 780, 330],
        [1100, 1100, 150],
        [1860, 760, 120],
      ],
      groves: [
        [900, 300, 260, 20],
        [800, 1200, 260, 20],
        [1900, 300, 220, 16],
        [1950, 1180, 240, 18],
      ],
      props,
    };
  }
  const CITY_PAL = {
    grass: ['#c8b484', '#d4c090', '#b8a274'],
    light: '#e4d4a4',
    dark: '#9a865a',
    path: '#ead8b0',
    pathDark: '#b89a6a',
    water: '#4d7f8c',
    waterLight: '#a8d0d0',
    bank: '#8a7a5a',
    shallow: '#7fa8a8',
    tree: ['#3a5a2a', '#4e7034', '#86a04e'],
    trunk: '#4a3420',
    rock: '#9a8a78',
    rockDark: '#6a5c4c',
    flowers: ['#f2c6c9', '#f4e3a0', '#ffffff', '#e86a4a'],
    wall: '#e8d6b4',
    wallDark: '#c9a878',
    trimCol: '#d9a441',
    dome: '#e9dcc0',
    palms: 0.75,
    tint: 'rgba(255,200,140,0.07)',
    leaf: '#f2c6c9',
    leafN: 14,
    wind: 0.5,
    mood: 'court',
  };
  const CITY_NIGHT_PAL = {
    ...CITY_PAL,
    tint: 'rgba(30,50,120,0.12)',
    night: 'rgba(6,10,30,0.78)',
    leaf: 'rgba(0,0,0,0)',
    leafN: 1,
    mood: 'night',
  };
  const DOORS = {
    palace: [1350, 425],
    mosque: [1990, 405],
    vizier: [1610, 1125],
    home: [2300, 905],
    gate: [1000, 830], // the west gate at night; the day city's gate stays further west, at x 620
  };
  function citySpec(night) {
    /* By night the west wall stands 380 px nearer the middle of the city than by day: the long walk to the gate made
       the sneak out of the city too slow, and the guards' rounds are moved by the same amount (see populate). */
    const wallX = night ? DOORS.gate[0] : 620; // map pixels
    return {
      w: 2600,
      h: 1700,
      seed: 91,
      spawn: night ? [2300, 880, -Math.PI / 2] : [120, 830, 0],
      trees: 34,
      pal: night ? CITY_NIGHT_PAL : CITY_PAL,
      onFoot: night,
      watched: night, // guards on their rounds (see WATCHED_FOOT_SCALE in view3d/walking.js)
      paths: [
        [
          [0, 830],
          [2500, 830],
        ],
        [
          [1350, 830],
          [1350, 400],
        ],
        [
          [1990, 830],
          [1990, 380],
        ],
        [
          [1610, 830],
          [1610, 1150],
        ],
        [
          [2300, 830],
          [2300, 930],
        ],
        [
          [1000, 470],
          [1850, 470],
        ],
        [
          [700, 470],
          [700, 760],
        ],
        [
          [700, 1000],
          [1450, 1000],
        ],
      ],
      cliffs: [
        {
          pts: [
            [wallX, -40],
            [wallX, 750],
          ],
          w: 34,
          wall: true,
        },
        {
          pts: [
            [wallX, 910],
            [wallX, 1740],
          ],
          w: 34,
          wall: true,
        },
      ],
      clear: [
        [1350, 900, 170],
        [300, 830, 220],
        [1990, 470, 110],
      ],
      groves: [
        [2400, 1450, 200, 10],
        [300, 300, 200, 10],
        [300, 1350, 220, 12],
      ],
      props: [
        {
          type: 'building',
          x: 1050,
          y: 120,
          w: 600,
          h: 280,
          domes: [
            [1350, 260, 90],
            [1150, 250, 45],
            [1550, 250, 45],
          ],
        },
        { type: 'building', x: 1850, y: 160, w: 280, h: 220, domes: [[1990, 270, 78]] },
        { type: 'building', x: 2150, y: 930, w: 300, h: 220 },
        { type: 'building', x: 1450, y: 1150, w: 320, h: 220 },
        // two houses of the west quarter, which by night lies outside the wall
        ...(night
          ? []
          : [
              { type: 'building', x: 750, y: 250, w: 240, h: 190 },
              { type: 'building', x: 760, y: 1060, w: 260, h: 220 },
            ]),
        { type: 'building', x: 1050, y: 1400, w: 300, h: 200 },
        { type: 'building', x: 1850, y: 1330, w: 260, h: 200 },
        { type: 'building', x: 2250, y: 250, w: 220, h: 200 },
        { type: 'building', x: 1700, y: 530, w: 170, h: 140 },
        { type: 'building', x: 1050, y: 540, w: 180, h: 150 },
        { type: 'building', x: 2100, y: 540, w: 200, h: 160 },
        { type: 'fountain', x: 1350, y: 960 },
        { type: 'flowers', x: 1200, y: 1080, r: 70 },
        { type: 'flowers', x: 1500, y: 1060, r: 70 },
        { type: 'banner', x: wallX - 30, y: 720, col: '#8e2b22' },
        { type: 'banner', x: wallX - 30, y: 940, col: '#8e2b22' },
        { type: 'banner', x: 1260, y: 412, col: '#8e2b22' },
        { type: 'banner', x: 1440, y: 412, col: '#8e2b22' },
        { type: 'lantern', x: wallX + 50, y: 745, r: 120 },
        { type: 'lantern', x: wallX + 50, y: 915, r: 120 },
        { type: 'lantern', x: 1350, y: 830, r: 170 },
        { type: 'lantern', x: 1430, y: 445 },
        { type: 'lantern', x: 1610, y: 890 },
        // by night this street lamp would stand in the gateway, so it is set a little inside the gate
        night ? { type: 'lantern', x: wallX + 110, y: 900 } : { type: 'lantern', x: 1000, y: 860 },
        { type: 'lantern', x: 2150, y: 800 },
        { type: 'lantern', x: 1925, y: 440, r: 120 },
      ],
    };
  }
  const REGIONS = {
    border: borderSpec(false),
    city: citySpec(false),
    cityNight: citySpec(true),
    borderNight: borderSpec(true),
  };

  /* ---------- duels ---------- */
  /* The poem has no fight in this part of the story. This one is invented, optional, and only a friendly bout.
   Balance-tested with tools/duelsim.js at 120 max health: a careless player wins about 88% of the time. */
  const DUELS = [
    {
      num: 'I',
      title: 'A Bout at the Border',
      where: 'The army camp on the borders of Arabia',
      theme: 'dawn',
      spar: true,
      lesson:
        'A friendly bout with wooden blades. Read his guard, parry the gold glint with {L}, dodge the red with {Space}.',
      sparLine: 'The captain lowers his blade, laughing. "The commander is home, lads!"',
      foe: {
        name: 'The captain',
        look: 'arabCaptainSpar',
        hp: 170,
        comp: 115,
        scale: 1.04,
        ai: {
          trade: true,
          parriedT: 0.85,
          brokenT: 1.2,
          read: 0.45,
          wind: [0.45, 0.62],
          heavyWind: [0.62, 0.85],
          heavyChance: 0.22,
          combo: 2,
          comboChance: 0.5,
          think: [0.55, 0.9],
          aggro: 0.68,
          switch: 0.38,
          dmg: 12,
          heavyDmg: 24,
          reach: 132,
          speed: 150,
          compRegen: 5,
        },
      },
    },
  ];
  LOOK.arabCaptainSpar = { ...LOOK.arabCaptain, blade: '#8a5a2b', wood: true };

  /* ---------- the verse ---------- */
  const VERSE = {
    title: 'A shairi to the moon',
    sub: 'Avtandil rides by night, and speaks to the moon. Four long lines, one rhyme: choose the lines that keep it.',
    lines: [
      'O moon, you give the plague of love to all who love and burn,',
      'and yours the balm of patience, too, for which the lovers yearn;',
    ],
    slots: [
      {
        options: [
          'the night is long, the road is rough, my horse is getting slow,',
          'so light the road to him I left, and show me where to turn,',
          'the stars are out, the wind is cold, I hear an owl somewhere;',
        ],
        correct: 1,
      },
      {
        options: [
          "and then I'll have some bread and cheese and sleep beside the stream.",
          'the mountains here are very tall, the valleys very wide.',
          "then bring me to my brother's side, and let me home in turn.",
        ],
        correct: 2,
      },
    ],
    reward: 'The night seems shorter after it.',
  };

  /* small stage helper */
  const faceTo = (id, dir) =>
    act(() => {
      Stage.actor(id).facing = dir;
    });

  /* ---------- the cave: the oath, and the parting (stanzas 641-653) ---------- */
  function* sceneIntro() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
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
    yield card(
      [
        {
          small: "Tiger's Skin",
          title: 'Chapter 3: Two Oaths',
          sub: "After Shota Rustaveli's The Knight in the Panther's Skin",
        },
      ],
      null,
    );
    yield fade(0, 1);
    yield narrate(
      "The tale was told. Tariel beat his face and tore his cheeks, and Avtandil's tears fell one by one. Asmat knelt before her lord and soothed him until he was calm.",
    );
    yield act(() => {
      Stage.actor('tar').base = 'stand';
    });
    yield say(
      'Tariel',
      'I have given you what you came for, Avtandil, I who never found any joy for myself. Now go and see your sun. The time you promised her is near.',
    );
    yield say(
      'Avtandil',
      'I cannot bear to part from you. And do not be angry at my boldness: your dying will not comfort her for whose sake you die.',
    );
    yield say(
      'Avtandil',
      'When a physician falls sick, however skilled he is, he calls in another and tells him what burns him. Another man sees better what will cure you. A man so wild with grief can do nothing well.',
    );
    yield say(
      'Avtandil',
      'I will go to her and tell her what I have learned; I have nothing else to do there. But promise me you will not leave this place, and I will swear never to forsake you.',
    );
    const choice = yield choose('Avtandil', 'He looks at you across the embers.', [
      '"I will come again. For you I will roam, and for you I will die."',
      '"If God wills, I will make you stop weeping for her."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'I will come again. For you I will roam, and for you I will die.'
        : 'If God wills, I will come back, and make you stop weeping for her for whom you die.',
    );
    yield say(
      'Tariel',
      'How is it that you, a stranger, love a stranger so? Parting from me grieves you like the nightingale leaving the rose. How could I forget you?',
    );
    yield say(
      'Tariel',
      'While I can see you in my mind, my heart will not run off into the fields like a deer. I will wait for you here. If I lie to you, may God judge me in His anger.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'heart';
      Stage.actor('avt').base = 'heart';
    });
    yield narrate(
      'There the two friends swore to each other, and from that night they loved each other always. They spent it together by the fire.',
    );
    yield ledger(
      'oath',
      'To Tariel, sworn at the cave: brotherhood, and never to forsake him. He swore to wait for you.',
    );
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Stage.open('caveDusk', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 420, facing: 1 },
        { id: 'asm', name: 'Asmat', look: 'asmat', x: 1180, facing: -1 },
      ]);
    });
    yield fade(0, 1);
    yield narrate(
      'At dawn Avtandil kissed him and rode away, and Tariel did not know what to do with himself for grief. Asmat went down with Avtandil to the foot of the rocks.',
    );
    yield stageWalk('asm', 720);
    yield act(() => {
      Stage.actor('asm').base = 'kneel';
    });
    yield prepareRegion('border');
    yield say(
      'Asmat',
      'Swear to me you will come back soon, my lord. Swear it. I do not know how long I can keep him here.',
    );
    yield say(
      'Avtandil',
      'Sister, what else could I think of but you two? I will come soon; I will not waste my time at home. Only do not let him go anywhere else.',
    );
    yield say(
      'Avtandil',
      'If I am not back within two months, know that some misfortune has fallen on me.',
    );
    yield act(() => {
      Stage.actor('asm').base = 'stand';
    });
    yield ledger('oath', 'To Asmat: to be back at the cave within two months.');
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Story.flag('introDone');
      Story.enterRegion('border');
    });
    yield fade(0, 1.2);
    yield narrate(
      'The wild country, at dawn. Avtandil wept as he rode through the rushes. Ride west, to where you left your army at the border: WASD or the arrow keys, Shift to gallop. The gold star points the way.',
    );
  }

  /* ---------- the border camp: Shermadin (stanzas 654-662) ---------- */
  const SOLDIER_LINES = [
    'Nearly three years, my lord, and we told every messenger you were riding the far borders. Not one of them guessed.',
    'Look at Shermadin. He has not smiled like that since you left.',
    'They say you found the knight in the panther skin. Is it true he weeps blood?',
  ];
  function* sceneCamp() {
    yield focusOn(420, 770, 'shermadin');
    yield narrate(
      'The soldiers saw him and knew him, and ran to Shermadin: "He has come, for whose sake all our joy was bitter!"',
    );
    yield walk('shermadin', World.player.x - 60, World.player.y, 230);
    yield focusOn(null);
    yield say(
      'Shermadin',
      'O God, am I awake, or dreaming? How have I deserved to see you again, safe and whole?',
    );
    yield say('Avtandil', 'Thank God no grief has touched you, Shermadin.');
    yield narrate(
      'The lords did homage to him and kissed him, great and small rejoiced, and that day there was a feast in the camp.',
    );
    yield say(
      'Avtandil',
      'I found him, Shermadin: the knight we saw weeping at the stream. He is like the sun. And without him, a palace and a hut seem the same to me.',
    );
    yield say(
      'Shermadin',
      'No one at home knows you were ever gone, my lord. I did everything you told me.',
    );
    const choice = yield choose('Avtandil', 'At dawn you will ride for the city.', [
      '"Ride ahead to the king. Tell him I come in joy, and will tell him all."',
      '"Ride ahead, and tell Tinatin too: I bring her news she will want."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'Tell him: "I thought myself worthless, because I had learned nothing of that knight. Now I know, and I will tell you everything. I come in joy and safety."',
      );
    } else {
      yield say(
        'Avtandil',
        'Tell the king I come in joy and safety, and will tell him everything. And tell Tinatin I bring her news she will be glad of.',
      );
    }
    yield say('Shermadin', 'I will be there before you have saddled your horse, my lord.');
    yield act(() => {
      const shermadin = World.npc('shermadin');
      shermadin.mounted = true;
    });
    yield walk('shermadin', 40, 770, 300);
    yield act(() => {
      World.npc('shermadin').visible = false;
      Story.flag('campDone');
    });
    yield narrate(
      "Shermadin rode a ten days' journey in three. Rest in the camp if you like; then take the west road home.",
    );
  }
  function* talkShermadinCamp() {
    if (!Story.has('campDone')) yield* sceneCamp();
  }
  function* talkCaptain() {
    if (Story.has('sparDone')) {
      yield say('The captain', 'The men will talk of nothing else for a month, my lord.');
      return;
    }
    yield say(
      'The captain',
      "My lord! The men have grown fat and lazy, sitting on this border. Show them their commander's arm is as quick as ever. Wooden blades, of course.",
    );
    const choice = yield choose('Avtandil', 'The soldiers are already gathering in a ring.', [
      'A friendly bout. (Begins an optional duel.)',
      'Not yet.',
    ]);
    if (choice === 1) {
      yield say('The captain', 'Whenever you like, my lord. We are not going anywhere.');
      return;
    }
    yield duel(0);
    yield act(() => Story.flag('sparDone'));
    yield say(
      'The captain',
      'Three years in the wilderness, and you are quicker than ever. What were you fighting out there, lions?',
    );
  }
  function* sceneLeaveCamp() {
    yield fade(1, 1);
    yield act(() => {
      Music.set('court');
    });
    yield prepareRegion('city');
    yield card(
      [
        'Avtandil followed on the road home. Shermadin brought the king his message, and the king said: "Now I have what I begged God for."',
        "Shermadin went to Tinatin too. When she heard, light flashed from her face, brighter than the sun's, and she gave him a gift, and robes to all Avtandil's people.",
      ],
      'palace',
    );
    yield act(() => {
      Story.flag('homeRoad');
      Story.enterRegion('city');
    });
    yield fade(0, 1.2);
    yield narrate(
      'The royal city of Arabia. King Rostevan has ridden out of the gate to meet you.',
    );
  }

  /* ---------- the king, the feast, and Tinatin (stanzas 663-709) ---------- */
  function* sceneWelcome() {
    yield narrate(
      'When Avtandil came near, he dismounted and did homage to the king. Rostevan, beside himself with joy, kissed him.',
    );
    yield say(
      'King Rostevan',
      'My son! Shermadin told me you have found him. God has answered what I prayed for.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('hall', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilCourt', x: 330, facing: 1 },
        { id: 'ros', name: 'King Rostevan', look: 'rostevan', x: 760, facing: -1 },
        { id: 'tin', name: 'Tinatin', look: 'tinatin', x: 930, facing: -1 },
        { id: 'lord', name: 'A lord', look: 'magnate', x: 1130, facing: -1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield narrate(
      'They went up into the palace together, and Avtandil bowed before Tinatin; her face was brighter than the light of heaven. That day there was a feast, and gifts were given, pearls like small coin. The king gazed at his knight like a tender father on his son.',
    );
    yield narrate(
      'When the drinking was done, the king kept the great lords by him and set Avtandil close, and asked him what he had suffered, and what he had seen and heard of the stranger.',
    );
    yield say(
      'Avtandil',
      'Do not wonder if I cannot speak of him without sighing. I can only liken him to the sun: to a rose wilting among thorns. And he is far away.',
    );
    yield say(
      'Avtandil',
      "He took his caves from the devis in battle, and lives there. The maid of his beloved serves him. He wears a panther's skin and scorns brocade and cloth of gold. He no longer sees the world; a fire that is always new consumes him.",
    );
    yield narrate(
      "Then, with tears on his cheeks, he told them Tariel's whole story, as he had heard it.",
    );
    yield say(
      'A lord',
      'Three years, and you came back with him found! This deed is glory enough for any man.',
    );
    yield say(
      'King Rostevan',
      'You have undone my grief, my son. Sit by me. Tomorrow we ride out to hunt, as we used to.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open('hall', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilCourt', x: 380, facing: 1 },
        { id: 'tin', name: 'Tinatin', look: 'tinatin', x: 880, facing: -1 },
      ]);
    });
    yield fade(0, 0.8);
    yield narrate(
      'That evening a slave met Avtandil at his chamber with a courteous word: Tinatin bade him come to her. She sat on her throne, as bold and bright as the sun, and had a seat set for him before her.',
    );
    yield say('Tinatin', 'So you have found him, for whose sake you met so many misfortunes?');
    yield say(
      'Avtandil',
      "When the world gives a man his heart's desire, it is not fitting to remember grief that is past. I found him: a tree of aloe, a face like the rose, but wan now. He roams with the beasts, and weeps in the fields.",
    );
    yield say(
      'Avtandil',
      'Like a panther he lives in a cave, and a maiden there keeps him alive and bears his sorrows with him.',
    );
    yield narrate(
      'Then he told her everything, as he had heard it from Tariel. Her face shone like the full moon.',
    );
    yield say(
      'Tinatin',
      'What answer can I make that would comfort him? What balm is there for his wound?',
    );
    yield say(
      'Avtandil',
      'He would let himself burn for my sake. I have set the time of my return, and promised to give my life for him. A friend must spare himself no trouble for his friend: heart for heart, love as a road and a bridge. Without him, joy is nothing to me.',
    );
    yield say(
      'Tinatin',
      'Then everything my heart wished for is fulfilled. You came back safe, you found what was lost, and the love I planted in you has grown.',
    );
    yield say(
      'Tinatin',
      'You do well not to break the oath you swore. A friend must be sought out, and cured. But tell me: what shall I do, luckless, while the sun of my heaven is hidden from me?',
    );
    const choice = yield choose('Avtandil', 'She is giving you leave to go.', [
      '"Near you, I have added an eighth woe to my seven. Vain is the kiss of the setting sun."',
      '"I hear you, and I understand. Only be wholly a sun to me, and let me carry some token of hope."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'Near you, I have added an eighth woe to my seven. It is no use for a frozen man to blow on water to warm himself, or to love the setting sun. My heart is the mark for every arrow.',
      );
      yield say(
        'Avtandil',
        'But I have heard you, and I will go. The rose shows its thorn; why should I prick myself on it? Let me carry some token of hope with me.',
      );
    } else {
      yield say(
        'Avtandil',
        'I have heard what you command. The rose shows its thorn; why should I prick myself on it? Only be wholly a sun to me, and let me carry some token of hope.',
      );
    }
    yield act(() => {
      Stage.actor('avt').base = 'heart';
      Stage.actor('tin').base = 'heart';
    });
    yield narrate(
      'She took the pearls from her arm, white as her teeth, and gave them to him. They found all their joy in gazing at each other. Then he went away dazed, and she wept: "Fate is never sated with drinking my blood."',
    );
    yield ledger('deed', "Received the pearls from Tinatin's own arm, as a token of hope.");
    yield fade(1, 1);
    yield act(() => Stage.close());
    yield card(
      [
        'In his chamber he sat, now weeping, now fainting. He put her pearls to his lips and kissed them, and his tears ran like a river.',
        'At dawn the king rode out to hunt. The copper drums drowned every word, and the hawks darkened the sun. At the feast afterward Avtandil sat by the king; and no one spoke a word without speaking of Tariel.',
        'That night again he could not sleep. "Patience is the fountain of wisdom," he told his heart. "But hide it. It ill becomes a lover to show his love." At first light he dressed, and rode to the house of the vizier.',
      ],
      'palace',
    );
    yield act(() => {
      Story.flag('welcomed');
      Story.enterRegion('city', [DOORS.palace[0], DOORS.palace[1] + 135, Math.PI / 2]);
    });
    yield fade(0, 1);
  }

  /* ---------- the vizier (stanzas 710-754) ---------- */
  function* sceneVizier() {
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('vizierHouse', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilCourt', x: 380, facing: 1 },
        { id: 'viz', name: 'Vizier Sograt', look: 'vizier', x: 900, facing: -1 },
      ]);
    });
    yield fade(0, 0.8);
    yield stageWalk('viz', 640);
    yield say(
      'Vizier Sograt',
      'The sun has risen on my house! I woke this morning feeling that good news was coming. Spread the rug of Cathay for him, there!',
    );
    yield narrate(
      'The household crowded in to gaze at him, and sighed a thousand times, until they were sent away and the house was empty.',
    );
    yield say(
      'Avtandil',
      'In the council nothing is hidden from you, Sograt, and in every matter the king does what you advise. Hear my trouble, and cure me with what will heal me.',
    );
    yield say(
      'Avtandil',
      'The fire of that knight burns me. When I left him I swore a fearful oath: "I will come back; I will seek light for your darkness." The time has come, and I cannot set out. I cannot break my vow. When did a breaker of oaths ever prevail?',
    );
    yield say(
      'Avtandil',
      'Go to the king and tell him for me: "That knight has taken my heart, and without him I cannot live. If I can serve him, the glory will be yours first. Do not be angry at my going. If I do not come back, still may you reign, and your enemies fear you."',
    );
    const choice = yield choose('Avtandil', 'He has not said yes.', [
      '"Ask him gently for my leave, and a hundred thousand red gold pieces are yours."',
      '"Ask him gently for my leave. I know what I am asking of you."',
    ]);
    yield act(() => {
      if (choice === 0) Story.flag('bribe');
    });
    yield say(
      'Vizier Sograt',
      choice === 0
        ? 'Keep your gold, my lord. It is favour enough that you found the road to my door.'
        : 'You do know, my lord. It is favour enough that you found the road to my door.',
    );
    yield say(
      'Vizier Sograt',
      'But how can I dare say this to the king? By his head, he will kill me on the spot; I doubt he will wait a moment. A road cannot run past its own end.',
    );
    yield say(
      'Vizier Sograt',
      'And even if the king let you go, why would the army? If you leave, our enemies will grow bold. Sparrows cannot turn into hawks.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'grief';
    });
    yield say(
      'Avtandil',
      'Must I drive a knife into my own heart? You do not know what love is, vizier, nor friendship, nor an oath. What use am I to the king, mad as I am, with tears that never stop? Oaths prove a man.',
    );
    yield say(
      'Avtandil',
      'If he will not give me leave, I will steal away. He will do nothing to you because of me. Only promise me you will speak, whatever happens to you.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'stand';
    });
    yield say(
      'Vizier Sograt',
      'Your fire burns me too. I cannot look at your tears. Sometimes speech is better than silence. I will speak. If I die for it, it does not matter.',
    );
    yield* sceneKingRage();
  }
  function* sceneKingRage() {
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open('hall', [
        { id: 'viz', name: 'Vizier Sograt', look: 'vizier', x: 200, facing: 1 },
        { id: 'ros', name: 'King Rostevan', look: 'rostevan', x: 880, facing: -1 },
      ]);
      Music.set('tense');
    });
    yield card(['Meanwhile, at the palace.'], null);
    yield fade(0, 0.8);
    yield stageWalk('viz', 520);
    yield narrate(
      "The vizier found the king arrayed in state, and the king's face looked straight at him. He stood dumb, afraid to bring such news.",
    );
    yield say(
      'King Rostevan',
      'What grieves you, Sograt? What do you know? Why have you come here so sad?',
    );
    yield say(
      'Vizier Sograt',
      'I know nothing at all, my king, except that I am wretched. You will be right to kill me when you hear it. Avtandil bids you farewell. He begs; he does not quarrel. Without that knight, he says, the world and life are nothing to him.',
    );
    yield narrate('The king lost his colour, and became terrible to look at.');
    yield say(
      'King Rostevan',
      'What has made a madman of you? You bring me this as if it were good news! What more could anyone do to me, except murder me by treachery?',
    );
    yield say(
      'King Rostevan',
      'If he had not sent you, by my head, I would have cut off yours. Go! Out of my sight!',
    );
    yield act(() => {
      sfx('break');
      Stage.actor('viz').base = 'grief';
    });
    yield narrate(
      "He seized the chairs and hurled them, and they smashed against the wall. Tears ran down the vizier's white cheeks.",
    );
    yield faceTo('viz', -1);
    yield stageWalk('viz', -160);
    yield narrate(
      'The vizier crept away like a fox. He had come in a courtier; he went out in gloom. No enemy can harm a man as much as his own tongue.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open('vizierHouse', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilCourt', x: 380, facing: 1 },
        { id: 'viz', name: 'Vizier Sograt', look: 'vizier', x: 760, facing: -1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.8);
    if (Story.has('bribe')) {
      yield say(
        'Vizier Sograt',
        'Well, my lord! Where is my bribe? A man who does not pay what he promised... Thanks to you, see what a fine courtier I have become!',
      );
    } else {
      yield say(
        'Vizier Sograt',
        'Well, my lord! Thanks to you, see what a fine courtier I have become!',
      );
    }
    yield narrate('He made jokes, though his tears were not yet dry.');
    yield say(
      'Vizier Sograt',
      'What he said to me I cannot repeat. Idiot, madman, traitor... I wonder he did not kill me; God must have given him patience. I knew what I was doing. Still, for your sake, death would have been a joy.',
    );
    yield say(
      'Avtandil',
      'Sograt, it is wholly impossible for me not to go. When the rose withers, the nightingale dies, unless it can find a drop of dew; it must roam everywhere to seek it. Why should the king want a man in my state to fight his enemies?',
    );
    yield say(
      'Avtandil',
      'I will send to him once more; surely he can see how my heart burns. If he will not give me leave, then, when hope is gone, I will steal away.',
    );
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield card(
      [
        'The vizier made him a feast, and gave gifts to all his people, young and old. At sunset Avtandil rode home.',
        'He sent word to the king once more: "How can I ever repay what I owe you? If I live, I will die for you; I will make myself your slave." The king would not hear a word of it.',
      ],
      'dusk',
    );
    yield act(() => {
      Story.flag('vizierDone');
      Story.enterRegion('city', [DOORS.vizier[0], DOORS.vizier[1] - 40, -Math.PI / 2]);
    });
    yield fade(0, 1);
    yield narrate('Go home, and send for Shermadin.');
  }

  /* ---------- Shermadin and the testament (stanzas 755-789) ---------- */
  function* sceneTestament() {
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('avtChamber', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilCourt', x: 420, facing: 1 },
        { id: 'she', name: 'Shermadin', look: 'shermadin', x: 840, facing: -1 },
      ]);
      Music.set('sad');
    });
    yield fade(0, 0.8);
    yield say(
      'Avtandil',
      "Shermadin, today you can show me what you can do for me. Rostevan has refused me leave; he would not hear a single word. He does not know how one man's life can lie in another's. Without Tariel I cannot live, at home or abroad.",
    );
    yield say(
      'Avtandil',
      'A friend shows his friendship three ways: he longs to be near, and cannot bear to be far; he gives, and never grudges; and he roams the fields to help him. Now stealing away is the only cure for my heart.',
    );
    yield say(
      'Avtandil',
      'You will lead in my place. Serve the king and Tinatin, keep my household, command my troops. Keep our enemies out of the marches. If I come back, you will be well repaid.',
    );
    yield act(() => {
      Stage.actor('she').base = 'grief';
    });
    yield say(
      'Shermadin',
      'What will I do without you? My heart will be dark. Take me with you! I will serve you however you wish. Who ever heard of a knight hanging back while his lord is in trouble?',
    );
    const choice = yield choose('Avtandil', 'He is weeping.', [
      '"I cannot take you, Shermadin. I cannot. I cannot."',
      '"Who but you could I trust with my house?"',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'How could I doubt your love for me? But I cannot take you, however many tears you shed. I cannot. I cannot.',
      );
    } else {
      yield say(
        'Avtandil',
        'How could I doubt your love for me? But to whom else could I trust my house? Who is fit for it, but you?',
      );
    }
    yield say(
      'Avtandil',
      'A lover must run mad alone in the fields; wandering is the business of lovers. Think of me while I am far away, and love me. I do not fear my enemies. I have left my sun, and she gave me leave; if I can leave her, I can leave anything.',
    );
    yield say(
      'Avtandil',
      "And if I die, do not kill yourself; that is the devil's deed. Weep for me, and that is all.",
    );
    yield act(() => {
      Stage.actor('she').base = 'stand';
    });
    yield narrate('Then he sat down to write his testament to the king.');
    yield fade(1, 0.6);
    yield prepareRegion('cityNight');
    yield card(
      [
        '"O king! I have stolen away, in quest of him I must seek. I cannot stay parted from him. Forgive me, and be merciful, as God is."',
        '"You will not blame me in the end. Remember what Plato taught: falsehood and double-dealing harm the body, and then the soul. Why should I abandon my friend, a brother by a stronger tie than birth? The apostles write that love exalts us."',
        '"Do not grieve. What is decreed above cannot be avoided. Better to win glory than all goods; better a glorious death than a shameful life."',
        '"If fate destroys me on the road, I will die an orphan, unmourned. Then give my treasure to the poor, free my slaves, and enrich every orphan; build homes for orphans with the rest, and bridges. And be gracious to Shermadin, my chosen servant, as I was."',
        '"My testament is ended, written with my own hand. Do not be grieved for my sake; reign, and be feared by your enemies."',
      ],
      null,
    );
    yield fade(0, 0.6);
    yield ledger(
      'deed',
      'Wrote your testament to the king: your treasure to the poor, your slaves freed, Shermadin commended to his favour.',
    );
    yield narrate(
      'He gave the testament to Shermadin. "Take this to the king, discreetly. No one can do it better than you." Then he embraced him, and wept tears the colour of blood.',
    );
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Story.flag('testament');
      Story.enterRegion('cityNight');
    });
    yield fade(0, 1);
    yield narrate(
      'Night. Shermadin has gone ahead to wait with your horse in the shadow of the west gate. First go to the mosque and pray; then slip out of the city.',
    );
    yield narrate(
      'The king has refused you leave: if the night watch sees you, word will reach the palace. Keep to the dark. Buildings hide you; lantern light lets the watch see you from further off. Hold Shift to creep. If a watchman grows suspicious, get out of his sight before he is sure.',
    );
  }

  /* ---------- the night: the mosque and the gate (stanzas 790-793) ---------- */
  function* sceneMosque() {
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open('mosque', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilUnarmed', x: 640, facing: 1, state: 'kneel' },
      ]);
    });
    yield fade(0, 0.8);
    yield say(
      'Avtandil',
      'Great God of earth and heaven, who sometimes punishes and sometimes rewards; unknowable, unspeakable, Lord of lords: give me strength to bear my longing.',
    );
    yield say(
      'Avtandil',
      'You created love, and decreed its law. Fate has parted me from my sun; do not uproot the love she sowed in me.',
    );
    yield say(
      'Avtandil',
      'I have no one but You. I beg Your help on the road, however long it is. Shelter me from my enemies, from the storms of the sea, and from the evil one by night. If I live, I will serve You.',
    );
    yield fade(1, 0.6);
    yield act(() => {
      Stage.close();
      Story.flag('prayed');
    });
    yield fade(0, 0.6);
    yield narrate('Now the west gate, unseen.');
  }
  function* sceneGateEarly() {
    yield narrate('Not yet. Avtandil would not set out on such a road without a prayer.');
    yield walk('player', DOORS.gate[0] + 120, DOORS.gate[1], 120);
  }
  /* The night city remembers safe spots the player passes (dark, unseen, far from every watchman, and nearer the
   gate than the last one), so that being seen sends them back a little, not all the way home. */
  let citySafe = [];
  let citySafeT = 0;
  function citySafeAt(x, y, calm = true) {
    if (World.isLit(x, y)) return false;
    return World.npcs.every(
      npc =>
        !npc.patrol ||
        (Math.hypot(npc.x - x, npc.y - y) > 250 && (!calm || (npc.alert || 0) < 0.05)),
    );
  }
  function noteSafeSpot() {
    if (World.t - citySafeT < 0.5) return;
    citySafeT = World.t;
    const player = World.player;
    const goal = Story.has('prayed') ? DOORS.gate : DOORS.mosque;
    const toGoal = Math.hypot(player.x - goal[0], player.y - goal[1]);
    const last = citySafe[citySafe.length - 1];
    const lastToGoal = last ? Math.hypot(last[0] - goal[0], last[1] - goal[1]) : Infinity;
    if (toGoal < lastToGoal - 140 && toGoal > 150 && citySafeAt(player.x, player.y)) {
      citySafe.push([player.x, player.y, player.ang]);
    }
  }
  function safeReturn() {
    for (let i = citySafe.length - 1; i >= 0; i--) {
      if (citySafeAt(citySafe[i][0], citySafe[i][1], false)) {
        citySafe.length = i + 1;
        return citySafe[i];
      }
    }
    citySafe = [];
    return Story.has('prayed')
      ? [DOORS.mosque[0], DOORS.mosque[1] + 40, Math.PI / 2]
      : REGIONS.cityNight.spawn;
  }
  function* sceneCaught() {
    yield act(() => sfx('warn'));
    yield say('Watchman', 'Who walks there at this hour? Show yourself!');
    yield narrate(
      'You turn back into the dark before he can see your face, and wait for the street to settle.',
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
  function* sceneFlight() {
    yield act(() => {
      Story.flag('fled');
    });
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('gateNight', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 420, facing: 1 },
        { id: 'she', name: 'Shermadin', look: 'shermadin', x: 760, facing: -1 },
      ]);
      Music.set('sad');
    });
    yield fade(0, 0.8);
    yield narrate(
      'Shermadin was waiting in the dark beyond the gate with the horse. Avtandil mounted, and no one saw him pass.',
    );
    yield say(
      'Avtandil',
      'Go back now, Shermadin. Take the testament to the king in the morning. God keep you.',
    );
    yield act(() => {
      Stage.actor('she').base = 'grief';
    });
    yield narrate(
      'He sent Shermadin back, though Shermadin lamented aloud. The servant beat his breast and wept floods of tears. What joy is left to a man who may not see his lord?',
    );
    yield faceTo('avt', 1);
    yield stageWalk('avt', 1000);
    yield fade(1, 1);
    yield act(() => Stage.close());
    yield* sceneKingMorning();
  }

  /* ---------- the king learns of it (stanzas 794-810) ---------- */
  function* sceneKingMorning() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Stage.open('hall', [
        { id: 'viz', name: 'Vizier Sograt', look: 'vizier', x: 420, facing: 1 },
        { id: 'ros', name: 'King Rostevan', look: 'rostevan', x: 880, facing: -1 },
      ]);
      Music.set('court');
    });
    yield card(
      [
        'Meanwhile, in the palace. There had been no audience that day for the angry king. In the morning he rose sullen, and sent for the vizier, who came pale with fear.',
      ],
      null,
    );
    yield fade(0, 0.8);
    yield say(
      'King Rostevan',
      'I do not remember what you said to me yesterday, Sograt. You angered me so that I could not calm my soul for a long while; that is why I scolded you. The wise say truly: spite is a net of woes. Tell me again.',
    );
    yield narrate(
      'The vizier told it all again. The king made him no long answer: "Let me hear no more of this, or I will be done with you."',
    );
    yield faceTo('viz', -1);
    yield stageWalk('viz', -160);
    yield narrate(
      'The vizier went to find Avtandil, and found only his slaves, weeping. He dared not go back to court. The king sent a man, and the man learned the news, and stood outside the door; no one dared report it. Then the king began to suspect.',
    );
    yield say(
      'King Rostevan',
      'He who alone overpowers hundreds has stolen away. Bring that vizier here. Let him come in and tell me.',
    );
    yield faceTo('viz', 1);
    yield stageWalk('viz', 460);
    yield say('King Rostevan', 'Is the sun gone, then? Has he become as fickle as the moon?');
    yield say(
      'Vizier Sograt',
      'The sun no longer shines on us, my king. He has gone away in secret.',
    );
    yield act(() => {
      sfx('lose');
      Stage.actor('ros').base = 'grief';
    });
    yield narrate(
      'The king cried out with a great cry. He scratched his face and tore his beard, until all who saw it marvelled.',
    );
    yield say(
      'King Rostevan',
      'Alas, my foster-son! My dazed eyes will never see you again. When will I see you coming home from the hunt, or after the ball game? What shall I do now with my throne, and this whole palace?',
    );
    yield say(
      'King Rostevan',
      'I know hunger will not kill you, however far you roam: your bow and your arrows will feed you. Perhaps God in His mercy will lighten our sorrow. But if I die, my son, who will mourn me?',
    );
    yield act(() => {
      Stage.actor('ros').base = 'stand';
      const fighter = makeFighter({
        name: 'Shermadin',
        look: 'shermadin',
        x: -160,
        facing: 1,
        pose: 'stand',
        state: 'stand',
      });
      fighter.id = 'she';
      fighter.base = 'stand';
      fighter.alpha = 1;
      Stage.actors.push(fighter);
    });
    yield prepareRegion('borderNight');
    yield narrate(
      'The courtiers crowded into the palace, tearing at their beards: "Darkness is on us, our sun has gone from the sky!" Then Shermadin came in, afraid and ashamed, and gave the king the testament.',
    );
    yield stageWalk('she', 240);
    yield say(
      'Shermadin',
      'I found this written in his chamber, my king, with his slaves weeping round it. He has stolen away alone; no one is with him. If you kill me, it will be just. A life like this shames me.',
    );
    yield narrate(
      'They read the testament, and wept a long time. Then the king commanded: "Let my troops wear no bright colours while our sun is gone from us. Let the poor, the orphans and the widows pray for him, that God may give him paths of peace."',
    );
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Story.flag('kingGrieves');
      Story.enterRegion('borderNight');
    });
    yield fade(0, 1.2);
    yield narrate(
      'The wild country, by night. Avtandil rode east toward the caves, weeping, and turned back at every step toward his sun. When night fell, he took comfort in the rising of the stars, and talked with them.',
    );
  }

  /* ---------- the road back, and the cave (stanzas 811-840) ---------- */
  function* sceneStream() {
    yield act(() => Story.flag('streamSeen'));
    yield narrate(
      'Where he found a stream, he dismounted, and watched the water run, and mixed with it the stream of his tears. Then he rode on.',
    );
  }
  function* sceneGoat() {
    yield act(() => Story.flag('goatSeen'));
    yield narrate(
      'Among the rocks of the plain he shot a wild goat, roasted it and ate, and rode on. "I left roses," he said, "and see me here, in my woe."',
    );
  }
  function* sceneVerse() {
    yield narrate('He looked up at the moon, and spoke to it.');
    yield shairi(VERSE);
    yield act(() => {
      Story.flag('verseDone');
      Story.ledgerAdd('deed', 'Spoke a shairi to the moon on the road back to the caves.');
      const vista = World.npc('vista');
      if (vista) vista.visible = false;
    });
  }
  function* sceneCave() {
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('caveDusk', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: -160, facing: 1 },
        { id: 'asm', name: 'Asmat', look: 'asmat', x: 980, facing: -1 },
      ]);
      Music.set('sad');
    });
    yield fade(0, 0.8);
    yield narrate('When he saw the caves he was glad, and rode up to the door.');
    yield stageWalk('avt', 420);
    yield stageWalk('asm', 640);
    yield narrate(
      'Asmat saw him and ran to meet him, weeping for joy. He dismounted, embraced her and kissed her.',
    );
    yield say('Avtandil', 'Where is your lord, sister? How is he?');
    yield act(() => {
      Stage.actor('asm').base = 'grief';
    });
    yield say(
      'Asmat',
      'When you were gone, he could not bear the cave, and roamed about. Now I know nothing of him. I have not seen him, nor heard any word.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'grief';
      sfx('lose');
    });
    const choice = yield choose('Avtandil', 'It strikes you like a lance through the heart.', [
      '"How could he break his oath? I did not deceive him; how could he be false to me?"',
      '"Why could he not wait? What troubled him, that he forgot me?"',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'Sister, a man should not be like this! How could he break his oath? I did not deceive him; how could he be false to me? If he could not keep it, why did he promise?',
      );
    } else {
      yield say(
        'Avtandil',
        'Why did he forget me when I left? Why could he not endure; what troubled him? How did he dare break the oath he swore? But why should I wonder at evil from my fate?',
      );
    }
    yield say(
      'Asmat',
      'You are right to grieve. But judge fairly, and do not think I only flatter him: is not a heart needed to keep an oath? He has none left. He only waits for his days to end. You did not see what fires consumed him.',
    );
    yield say(
      'Asmat',
      'When he went, I asked him: "What will Avtandil do when he comes?" He said: "Let him come and seek me. I will not leave these parts. I will not break my promise; I will wait till the time we set."',
    );
    yield say(
      'Asmat',
      '"If he finds me dead, let him bury me, and mourn. If he finds me living, let him marvel, for my life is a doubtful thing." It is written on a stone in China: whoever does not seek his friend is his own enemy. If you seek him, then seek him. Do what is fitting.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'stand';
      Stage.actor('asm').base = 'stand';
    });
    yield say(
      'Avtandil',
      'You are right not to let me blame him. But think what I have done, one prisoner of love for another. I fled my home. I left her, and could not make her happy. I stole away from my king, who raised me, and repaid all his kindness with grief.',
    );
    yield say(
      'Avtandil',
      'Sister, there is no more time for talk. I go. I will seek him: either I find him, or I bring my death on early.',
    );
    yield ledger('oath', 'To seek Tariel until you find him, or die.');
    yield faceTo('avt', -1);
    yield narrate(
      'He said no more. He wept, and rode away: past the rocks, across the water, through the reeds, and out onto the plain.',
    );
    yield stageWalk('avt', -160);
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
        { small: 'End of Chapter 3', title: 'Two Oaths' },
        ...(pages.length ? pages : ["Avtandil's oath ledger:\nEmpty."]),
      ],
      'caveNight',
    );
    yield act(() => Story.nextChapter());
  }

  /* ---------- the city by day: side talk ---------- */
  const CITY_LINES = [
    [
      'A lord',
      'They say the stranger in the panther skin weeps blood. The king can talk of nothing else.',
    ],
    ['A lord', 'The king has not been so merry since the day he crowned Tinatin.'],
    [
      'A merchant',
      'Pearls, my lord? Finest in Arabia... Ah, but I see you have some already. Very fine ones.',
    ],
    ['A soldier', 'The king is in his hall, my lord. He has been asking for you.'],
  ];
  function* talkWidow() {
    if (Story.has('widowDone')) {
      yield say('A widow', 'God keep you on every road, my lord.');
      return;
    }
    yield say(
      'A widow',
      'My lord commander! God bless your return. My husband fell on the border under your banner, three winters ago. These are his children.',
    );
    const choice = yield choose('Avtandil', 'The children stare at you from behind her skirts.', [
      'Give her a purse of gold, and each child a coin.',
      'Tell her to ask Shermadin for help in your name.',
    ]);
    if (choice === 0) {
      yield say(
        'A widow',
        'Gold! My lord... What you give away is yours forever. We will pray for you, every night.',
      );
      yield ledger('deed', "Gave gold to a soldier's widow and her children at the mosque steps.");
    } else {
      yield say('A widow', 'Shermadin... yes, my lord. Thank you.');
      yield ledger('deed', "Sent a soldier's widow to Shermadin for help.");
    }
    yield act(() => Story.flag('widowDone'));
  }

  /* ---------- chapter hooks ---------- */
  const CHAPTER = {
    num: 3,
    short: 'Chapter 3',
    title: 'Chapter 3: Two Oaths',
    saveKey: 'tigersSkin.ch3',
    // Avtandil's health earned in Chapter 1 (up to +25) carries over on top of this
    hero: { name: 'Avtandil', look: 'avtandil' },
    maxHp: 105,
    titleBg: 'palace',
    titleLeaf: '#f2c6c9',
    demo: [
      { name: 'Avtandil', look: 'avtandil', x: 470, facing: 1, state: 'stand' },
      { name: 'King Rostevan', look: 'rostevan', x: 820, facing: -1, state: 'stand' },
    ],
    intro: sceneIntro,
    resume(flags) {
      if (!flags.introDone) return { scene: sceneIntro };
      const region = flags.kingGrieves
        ? 'borderNight'
        : flags.testament
          ? 'cityNight'
          : flags.homeRoad
            ? 'city'
            : 'border';
      if (flags.chapterDone) return { region, scene: sceneEnd };
      if (flags.fled && !flags.kingGrieves) return { region, scene: sceneKingMorning };
      return { region };
    },
    populate(flags, add, key) {
      if (key === 'border') {
        if (!flags.campDone) {
          add({
            id: 'shermadin',
            name: 'Shermadin',
            look: 'shermadin',
            x: 430,
            y: 780,
            ang: 0,
            talk: talkShermadinCamp,
          });
        }
        add({
          id: 'captain',
          name: 'The captain',
          look: 'arabCaptain',
          x: 520,
          y: 880,
          ang: -0.4,
          talk: talkCaptain,
        });
        SOLDIER_LINES.forEach((line, i) =>
          add({
            id: 'sol' + i,
            name: 'A soldier',
            look: 'arabSoldier',
            x: [330, 560, 260][i],
            y: [720, 760, 840][i],
            ang: Math.random() * TAU,
            talk: function* () {
              yield say('A soldier', line);
            },
          }),
        );
        populateErrands(flags, add, key);
      } else if (key === 'city') {
        if (!flags.welcomed) {
          add({
            id: 'rostevan',
            name: 'King Rostevan',
            look: 'rostevan',
            x: 470,
            y: 830,
            ang: Math.PI,
            mounted: true,
          });
          add({
            id: 'lord0',
            name: 'A lord',
            look: 'magnate',
            x: 520,
            y: 770,
            ang: Math.PI,
            mounted: true,
            ghost: true,
          });
          add({
            id: 'lord1',
            name: 'A lord',
            look: 'magnate',
            x: 520,
            y: 890,
            ang: Math.PI,
            mounted: true,
            ghost: true,
          });
          return;
        }
        add({
          id: 'l0',
          name: 'A lord',
          look: 'magnate',
          x: 1280,
          y: 520,
          ang: Math.PI / 2,
          talk: function* () {
            yield say(...CITY_LINES[0]);
          },
        });
        add({
          id: 'l1',
          name: 'A lord',
          look: 'magnate',
          x: 1420,
          y: 530,
          ang: Math.PI / 2,
          talk: function* () {
            yield say(...CITY_LINES[1]);
          },
        });
        add({
          id: 'merchant',
          name: 'A merchant',
          look: 'merchant',
          x: 1180,
          y: 880,
          ang: 0,
          talk: function* () {
            yield say(...CITY_LINES[2]);
          },
        });
        add({
          id: 'guard',
          name: 'A soldier',
          look: 'arabSoldier',
          x: 1290,
          y: 440,
          ang: Math.PI / 2,
          talk: function* () {
            yield say(...CITY_LINES[3]);
          },
        });
        add({
          id: 'widow',
          name: 'A widow',
          look: 'poor',
          x: 2060,
          y: 480,
          ang: Math.PI,
          talk: talkWidow,
        });
        populateErrands(flags, add, key);
        add({
          id: 'kid0',
          name: 'An orphan boy',
          look: 'poor',
          x: 2100,
          y: 455,
          ang: Math.PI,
          scale: 0.8,
          ghost: true,
        });
        add({
          id: 'kid1',
          name: 'An orphan boy',
          look: 'poor',
          x: 2105,
          y: 510,
          ang: Math.PI,
          scale: 0.8,
          ghost: true,
        });
      } else if (key === 'cityNight') {
        citySafe = [];
        add({
          id: 'w0',
          name: 'Watchman',
          look: 'watchman',
          x: 1750,
          y: 830,
          patrol: [
            [1750, 830],
            [2450, 830],
          ],
          speed: 45,
          cone: 140,
          wait: 1.6,
        });
        add({
          id: 'w1',
          name: 'Watchman',
          look: 'watchman',
          x: 1200,
          y: 760,
          patrol: [
            [1200, 760],
            [1500, 760],
            [1500, 1050],
            [1200, 1050],
          ],
          speed: 50,
          cone: 150,
          wait: 1.0,
        });
        add({
          id: 'w2',
          name: 'Watchman',
          look: 'watchman',
          x: 1130,
          y: 830,
          patrol: [
            [1130, 830],
            [1330, 830],
          ],
          speed: 50,
          cone: 150,
          wait: 1.4,
        });
        add({
          id: 'w3',
          name: 'Watchman',
          look: 'watchman',
          x: 1350,
          y: 500,
          patrol: [
            [1350, 500],
            [1350, 720],
          ],
          speed: 40,
          cone: 140,
          wait: 2.0,
        });
        add({
          id: 'w4',
          name: 'Watchman',
          look: 'watchman',
          x: 1080,
          y: 690,
          patrol: [
            [1080, 690],
            [1080, 970],
          ],
          speed: 35,
          cone: 130,
          wait: 2.4,
        });
        add({
          id: 'w5',
          name: 'Watchman',
          look: 'watchman',
          x: 1050,
          y: 1000,
          patrol: [
            [1050, 1000],
            [1300, 1000],
          ],
          speed: 50,
          cone: 145,
          wait: 1.4,
        });
        add({
          id: 'shermadin',
          name: 'Shermadin',
          look: 'shermadin',
          x: DOORS.gate[0] - 190,
          y: 800,
          ang: 0,
          ghost: true,
        });
        add({
          id: 'horse',
          name: 'Your horse',
          look: 'avtandil',
          x: DOORS.gate[0] - 180,
          y: 860,
          ang: 0,
          mounted: true,
          riderless: true,
          ghost: true,
        });
      } else if (key === 'borderNight') {
        if (!flags.verseDone) {
          add({
            id: 'vista',
            name: 'The moon',
            spot: true,
            x: 1100,
            y: 1110,
            reach: 120,
            prompt: 'Stop, and speak to the moon',
            talk: sceneVerse,
          });
        }
      }
    },
    trigger(flags, key, near) {
      const errand = errandScene(flags, key, near);
      if (errand) return errand;
      if (key === 'border') {
        if (!flags.campDone && near(430, 780, 200)) return sceneCamp;
        if (flags.campDone && near(40, 770, 90)) return sceneLeaveCamp;
      } else if (key === 'city') {
        if (!flags.welcomed && near(470, 830, 130)) return sceneWelcome;
        if (flags.welcomed && !flags.vizierDone && near(DOORS.vizier[0], DOORS.vizier[1], 70)) {
          return sceneVizier;
        }
        if (flags.vizierDone && !flags.testament && near(DOORS.home[0], DOORS.home[1], 70)) {
          return sceneTestament;
        }
      } else if (key === 'cityNight') {
        if (World.spotted) return sceneCaught;
        noteSafeSpot();
        if (!flags.prayed && near(DOORS.mosque[0], DOORS.mosque[1], 60)) return sceneMosque;
        if (near(DOORS.gate[0], DOORS.gate[1], 55)) {
          return flags.prayed ? sceneFlight : sceneGateEarly;
        }
      } else if (key === 'borderNight') {
        if (!flags.streamSeen && near(1490, 765, 110)) return sceneStream;
        if (!flags.goatSeen && near(1860, 760, 120)) return sceneGoat;
        if (near(2200, 640, 110)) return sceneCave;
      }
      return null;
    },
    objective(flags, k) {
      const target = (text, x, y) => ({ text, x, y });
      if (k === 'border') {
        if (!flags.campDone) return target('Ride west to your army at the border', 430, 780);
        return target('Take the west road home', 40, 770);
      } else if (k === 'city') {
        if (!flags.welcomed) return target('King Rostevan has ridden out to meet you', 470, 830);
        if (!flags.vizierDone) {
          return target("Ride to the vizier Sograt's house", DOORS.vizier[0], DOORS.vizier[1]);
        }
        if (!flags.testament) return target('Go home', DOORS.home[0], DOORS.home[1]);
      } else if (k === 'cityNight') {
        if (!flags.prayed) return target('Pray at the mosque', DOORS.mosque[0], DOORS.mosque[1]);
        return target('Slip out through the west gate unseen', DOORS.gate[0], DOORS.gate[1]);
      } else if (k === 'borderNight') {
        return target('Ride east, back to the caves', 2200, 640);
      }
      return null;
    },
    side(flags, k) {
      // the errands (errands.js) first, one at a time; then the bout, the widow and the verse
      const errand = errandGoal(flags, k);
      if (errand) return errand;
      if (k === 'border' && !flags.sparDone) {
        return { text: 'Optional: a bout with the captain', x: 520, y: 880 };
      }
      if (k === 'city' && flags.welcomed && !flags.widowDone) {
        return { text: 'Optional: the widow at the mosque steps', x: 2060, y: 480 };
      }
      if (k === 'borderNight' && !flags.verseDone) {
        return { text: 'Optional: speak to the moon in verse', x: 1100, y: 1110 };
      }
      return null;
    },
  };

  return { REGIONS, DUELS, CHAPTER };
});
