import { drawFrontReeds, makeRamGame } from './art.js';
import { GROUND, Music, TAU, sfx } from '../../engine/core.js';
import { LOOK } from '../../engine/fighter.js';
import { makeArchery, mini } from '../../engine/mini.js';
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
import { Fade, Stage } from '../../engine/ui.js';
import { Kit } from '../../engine/kit.js';
import { World } from '../../engine/world.js';
/* Chapter 4: The Lion and the Panther. Avtandil searches three days and finds Tariel near death beside the lion and
   the panther he has killed; persuades him to ride again; brings him back to the cave and Asmat; swears to return
   within a year and a week; parts from him at the sea; finds Pridon at his ring hunt; takes the shore road; and saves
   a Baghdad caravan from corsairs. Follows Rustaveli's stanzas 841-1027 (Wardrop's numbering).
   The lion fight is the poem's own, as Tariel tells it (887-891), played as Tariel. The eagle shot (959), the hunt
   below the cave (921) and the corsair battle (1016-1023) are the poem's too; how they are played is invented.
   All dialogue is original English that paraphrases Rustaveli; it does not quote any translation. */

Chapters.define(4, () => {
  /* ---------- regions ---------- */
  const REED_PAL = {
    grass: ['#9a9258', '#aaa062', '#8a8248'],
    light: '#c8c08a',
    dark: '#5e5632',
    path: '#c9b488',
    pathDark: '#8a7450',
    water: '#4a6a70',
    waterLight: '#9ab8b8',
    bank: '#6a5a3a',
    shallow: '#7a9a98',
    tree: ['#3e4a26', '#56622e', '#8a8a48'],
    trunk: '#2a1c12',
    rock: '#9a8a74',
    rockDark: '#5a4e40',
    flowers: null,
    tint: 'rgba(255,200,140,0.08)',
    leaf: '#d8c88a',
    leafN: 22,
    wind: 0.9,
    mood: 'wild',
  };
  const CLUES = [
    [1880, 1120],
    [860, 1230],
    [640, 560],
  ];
  const HILL = [430, 250];
  const HORSE = [1120, 330];
  const FORD = [1700, 760];
  const CAVE = [2460, 380];
  const REGIONS = {
    reeds: {
      w: 2600,
      h: 1500,
      seed: 141,
      spawn: [2380, 470, Math.PI * 0.8],
      trees: 60,
      pal: REED_PAL,
      paths: [
        [
          [2440, 430],
          [2200, 560],
          [1900, 700],
          [1700, 760],
          [1300, 760],
          [900, 700],
          [600, 560],
          [430, 300],
        ],
      ],
      water: [
        {
          pts: [
            [1660, -40],
            [1720, 360],
            [1700, 760],
            [1760, 1100],
            [1700, 1540],
          ],
          w: 70,
          fords: [[1700, 765, 60]],
        },
      ],
      cliffs: [
        {
          pts: [
            [2640, 120],
            [2500, 260],
            [2380, 300],
            [2300, 200],
            [2340, -40],
          ],
          w: 110,
        },
      ],
      clear: [
        [2380, 470, 160],
        [FORD[0], FORD[1], 90],
        [HILL[0], HILL[1], 160],
        [HORSE[0], HORSE[1], 140],
        ...CLUES.map(c => [c[0], c[1], 110]),
      ],
      groves: [
        [2100, 1200, 260, 18],
        [400, 1150, 240, 16],
        [1300, 220, 200, 10],
      ],
      deer: [
        [1400, 1200],
        [1500, 1250],
        [600, 900],
        [2000, 900],
        [1000, 300],
      ],
      props: [
        { type: 'cave', x: CAVE[0], y: CAVE[1] },
        { type: 'reeds', x: 1250, y: 1000, r: 260 },
        { type: 'reeds', x: 900, y: 460, r: 220 },
        { type: 'reeds', x: 1950, y: 400, r: 200 },
        { type: 'reeds', x: 2150, y: 900, r: 200 },
        { type: 'reeds', x: 600, y: 1350, r: 200 },
        { type: 'reeds', x: 1250, y: 420, r: 160, n: 90 },
        { type: 'vista', x: HILL[0], y: HILL[1] },
        { type: 'rocks', x: 300, y: 380, r: 80, n: 6 },
        { type: 'rocks', x: 1000, y: 1350, r: 60, n: 4 },
        { type: 'fire', x: CLUES[0][0] + 40, y: CLUES[0][1] + 30 },
      ],
    },
    eastShore: {
      w: 2600,
      h: 1500,
      seed: 151,
      spawn: [120, 500, 0],
      trees: 80,
      pal: {
        ...REED_PAL,
        grass: ['#8a9a54', '#9aaa5e', '#7a8a4a'],
        sand: '#e0c896',
        sandDark: '#b89a6a',
        water: '#3a5a7a',
        waterLight: '#8ab0c8',
        bank: '#c8a878',
        shallow: '#7aa0b0',
        mood: 'wild',
      },
      sand: [
        {
          pts: [
            [-100, 1080],
            [700, 1040],
            [1500, 1090],
            [2100, 1040],
            [2700, 1070],
          ],
          w: 150,
        },
      ],
      water: [
        {
          pts: [
            [-300, 1500],
            [700, 1420],
            [1500, 1460],
            [2100, 1410],
            [2900, 1440],
          ],
          w: 560,
        },
      ],
      paths: [
        [
          [0, 500],
          [600, 560],
          [1100, 700],
          [1600, 860],
          [2100, 940],
          [2600, 960],
        ],
      ],
      clear: [
        [120, 500, 140],
        [1100, 1080, 200],
        [1500, 520, 140],
        [2500, 960, 140],
      ],
      groves: [
        [500, 900, 240, 18],
        [1700, 400, 260, 20],
        [900, 250, 220, 14],
      ],
      deer: [
        [800, 400],
        [1900, 620],
      ],
      props: [
        { type: 'boat', x: 1120, y: 1150, a: -0.2, col: '#3a5a7a' },
        { type: 'vista', x: 1500, y: 520 },
        { type: 'rocks', x: 2300, y: 1100, r: 60, n: 5 },
      ],
    },
    huntPlain: {
      w: 2600,
      h: 1500,
      seed: 161,
      spawn: [120, 760, 0],
      trees: 30,
      pal: { ...REED_PAL, grass: ['#a8a060', '#b8ae6a', '#968e52'], mood: 'court' },
      paths: [
        [
          [0, 760],
          [700, 760],
        ],
        [
          [1900, 520],
          [2600, 300],
        ],
      ],
      clear: [
        [1300, 760, 620],
        [1950, 480, 150],
      ],
      groves: [
        [300, 300, 220, 10],
        [400, 1250, 220, 10],
        [2400, 1200, 220, 12],
      ],
      props: [
        { type: 'vista', x: 1950, y: 480 },
        { type: 'banner', x: 1930, y: 440, col: '#3a5a8a' },
        { type: 'banner', x: 1990, y: 445, col: '#3a5a8a' },
        { type: 'reeds', x: 1300, y: 1200, r: 300 },
      ],
    },
    caravanShore: {
      w: 2600,
      h: 1500,
      seed: 171,
      spawn: [120, 560, 0],
      trees: 50,
      pal: {
        ...REED_PAL,
        grass: ['#a89a62', '#b8aa6e', '#968a56'],
        sand: '#e8d4a4',
        sandDark: '#c0a070',
        water: '#3a6a8a',
        waterLight: '#9ac0d0',
        bank: '#c8a878',
        shallow: '#7aaab8',
        mood: 'sea',
      },
      sand: [
        {
          pts: [
            [-100, 1000],
            [800, 960],
            [1600, 1010],
            [2700, 980],
          ],
          w: 180,
        },
      ],
      water: [
        {
          pts: [
            [-300, 1460],
            [800, 1380],
            [1600, 1420],
            [2900, 1390],
          ],
          w: 600,
        },
      ],
      paths: [
        [
          [0, 560],
          [700, 640],
          [1300, 780],
          [1800, 860],
          [2150, 900],
        ],
      ],
      clear: [
        [120, 560, 140],
        [2150, 920, 260],
        [1200, 300, 160],
      ],
      groves: [
        [700, 300, 240, 16],
        [1500, 300, 220, 14],
        [400, 850, 200, 10],
      ],
      props: [
        { type: 'tent', x: 2050, y: 850, col: '#2a5a4a' },
        { type: 'tent', x: 2260, y: 820, col: '#e8dcc0' },
        { type: 'tent', x: 2350, y: 950, col: '#2a5a4a' },
        { type: 'bedroll', x: 2120, y: 960, a: 0.3, col: '#c8a050' },
        { type: 'bedroll', x: 2160, y: 990, a: -0.2, col: '#8a2a22' },
        { type: 'bedroll', x: 2200, y: 970, col: '#c8a050' },
        { type: 'fire', x: 2180, y: 900 },
        { type: 'boat', x: 2150, y: 1130, a: 0.1, col: '#6a4428' },
        { type: 'boat', x: 2330, y: 1150, a: -0.1, col: '#6a4428' },
        { type: 'vista', x: 1200, y: 300 },
      ],
    },
  };

  /* ---------- duels ---------- */
  /* I is the lion, fought as Tariel in his own telling. II-IV are the corsairs on the merchant ship, fought one after
   another with no rest between: the health you have left carries on. Balance-tested with tools/duelsim.js. */
  const AVT_ARMED = { name: 'Avtandil', look: 'avtandilArmed' };
  const CORSAIR_AI = {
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
      title: 'The Lion',
      where: 'The hill above the reeds, as Tariel tells it',
      theme: 'steppe',
      bg: 'reedsLate',
      noMercy: true,
      hero: { name: 'Tariel', look: 'tariel' },
      lesson:
        'The lion rears before it strikes. Parry the gold glint with {L}; the red pounce cannot be parried: dodge with {Space}.',
      endLine: 'The lion lies still. Tariel throws his sword away.',
      foe: {
        name: 'The lion',
        look: 'lion',
        hp: 170,
        comp: 100,
        scale: 1.0,
        ai: {
          trade: true,
          parriedT: 0.85,
          brokenT: 1.3,
          read: 0.25,
          wind: [0.42, 0.6],
          heavyWind: [0.6, 0.85],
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
      num: 'II',
      title: 'The Corsairs Board',
      where: 'The deck of the merchant ship',
      theme: 'steppe',
      bg: 'shipDeck',
      deck: true,
      hero: AVT_ARMED,
      lesson:
        'Your mace is slower than a sabre but heavy. Parry with {L}, then strike: J high, K low.',
      kneelLine: 'The corsair throws down his sword: "Slay me not, by your faith!"',
      spareLine: 'You spare him. He will row in chains, alive.',
      finishLine: 'You strike him down, and he goes over the side.',
      foe: {
        name: 'A corsair',
        look: 'corsair',
        hp: 105,
        comp: 80,
        scale: 1.0,
        ai: { ...CORSAIR_AI },
      },
    },
    {
      num: 'III',
      title: 'Eight upon Nine',
      where: 'The deck of the merchant ship',
      theme: 'steppe',
      bg: 'shipDeck',
      deck: true,
      hero: AVT_ARMED,
      lesson: 'No rest between fights: the health you have left carries on. Parry, and punish.',
      kneelLine:
        'The corsair falls among the bodies and hides his face: "Slay me not, by your faith!"',
      spareLine: 'You spare him. He crawls away to sit with the captives.',
      finishLine: 'You strike him down. The sea takes him.',
      foe: {
        name: 'A corsair',
        look: 'corsair2',
        hp: 115,
        comp: 85,
        scale: 1.04,
        ai: { ...CORSAIR_AI, read: 0.4, heavyChance: 0.24, combo: 2, aggro: 0.7, dmg: 12 },
      },
    },
    {
      num: 'IV',
      title: 'The Corsair Captain',
      where: 'The deck of the merchant ship',
      theme: 'steppe',
      bg: 'shipDeck',
      deck: true,
      hero: AVT_ARMED,
      lesson: 'Their captain. Read his guard, parry the gold, dodge the red.',
      kneelLine: 'The captain kneels on his own blood: "Slay me not, by your faith!"',
      spareLine: 'You spare him, and bind him. His ship and all its treasure are yours.',
      finishLine: "You end it. The corsairs' banner comes down.",
      foe: {
        name: 'The corsair captain',
        look: 'corsairCaptain',
        hp: 150,
        comp: 105,
        scale: 1.08,
        ai: {
          ...CORSAIR_AI,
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
  ];

  /* ---------- the verse ---------- */
  const VERSE = {
    title: 'A shairi to the seven stars',
    sub: 'Alone on the road, Avtandil calls on the planets to carry word to Tinatin. Four long lines, one rhyme.',
    lines: [
      'O Saturn, heap my heart with grief, as men load down a beast;',
      'O Mars, come pierce me with your spear, and make my blood your feast;',
    ],
    slots: [
      {
        options: [
          'but go, and tell her how I burn: let her not cast me off,',
          'O Moon, you wane and wax like me, now full, now less, now least;',
          'the road is long, the sea is far, I wish I had a horse;',
        ],
        correct: 1,
      },
      {
        options: [
          'and I will buy a lamp tonight, and sleep beside the hill.',
          "you seven stars, bear witness: I am hers till I'm deceased.",
          "the dogs are barking in the town, I think it's going to rain.",
        ],
        correct: 1,
      },
    ],
    reward: 'The beasts came out to listen, and the stones from the water. (+15 max health)',
  };

  /* small helpers */
  const faceTo = (id, dir) =>
    act(() => {
      Stage.actor(id).facing = dir;
    });
  const tarielHp = () => 125 + ((Story.state.bonus || {}).Tariel || 0);
  function cluesFound(flags) {
    return ['clue0', 'clue1', 'clue2'].filter(k => flags[k]).length;
  }
  // companions riding behind you on the map (Tariel; later Pridon's four slaves)
  let followT = 0;
  function followers(ids) {
    const player = World.player;
    const dt = Math.min(0.05, World.t - followT);
    followT = World.t;
    ids.forEach((id, i) => {
      const n = World.npc(id);
      if (!n) return;
      const lead = i === 0 ? player : World.npc(ids[i - 1]) || player;
      const gap = i === 0 ? 70 : 52;
      World.follow(n, i, lead, gap, 380, dt);
    });
  }

  /* ---------- the search (stanzas 841-847) ---------- */
  function* sceneIntro() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Music.set('sad');
    });
    yield prepareRegion('reeds');
    yield card(
      [
        {
          small: "Tiger's Skin",
          title: 'Chapter 4: The Lion and the Panther',
          sub: "After Shota Rustaveli's The Knight in the Panther's Skin",
        },
      ],
      null,
    );
    yield card(
      [
        '"O God, what have I done against You?" Avtandil cried. "Why have You parted me from both my friends? If I die now, my blood is on my own head."',
        'Then he checked himself. "What use is a stream of tears? Better to think what must be done, and do it. I must find him."',
      ],
      'reeds',
    );
    yield act(() => {
      Story.flag('introDone');
      Story.enterRegion('reeds');
    });
    yield fade(0, 1.2);
    yield narrate(
      'The wild country below the caves: glens, reed beds, forest and open field. Search for Tariel. Look for any sign of where he went: the gold star leads you to the next place worth searching. WASD or the arrow keys; Shift to gallop; E to look closer.',
    );
  }
  const CLUE_TEXT = [
    [
      'A ring of trampled reeds, and a fire long cold. Someone slept here, alone, and did not eat.',
      'The first day ended. He sought, and called, and cried aloud, and watched by night as by day.',
    ],
    [
      'A deer, killed with a single arrow, and left where it fell. Whoever shot it did not want the meat; only the killing.',
      'The second day ended in the reeds. No one answered when he called.',
    ],
    [
      'Hoofprints in the mud of the stream bank: a great horse, ridden hard, heading north toward the high ground.',
      'It was the third day. If he could see the plain from above, he might see more.',
    ],
  ];
  function clueScene(i) {
    return function* () {
      yield narrate(CLUE_TEXT[i][0]);
      yield act(() => {
        Story.flag('clue' + i);
        const n = World.npc('clue' + i);
        if (n) n.visible = false;
      });
      yield narrate(
        cluesFound(Story.state.flags) === 3
          ? 'There was nothing more to find in the reeds. On the third day he climbed a hill.'
          : CLUE_TEXT[i][1],
      );
    };
  }
  function* sceneHill() {
    yield act(() => Story.flag('sawHorse'));
    yield narrate('He climbed the hill, and the plain lay below him in sunshine and shadow.');
    yield focusOn(HORSE[0], HORSE[1], 'horse');
    yield wait(1.2);
    yield narrate(
      'At the edge of the rushes stood a black horse, with the reins loose on its neck.',
    );
    yield say('Avtandil', 'That is his horse. It is he; there can be no doubt.');
    yield focusOn(null);
    yield narrate('His heart leaped. The colour came back to his face. Ride down to him.');
  }

  /* ---------- Tariel, the lion and the panther (stanzas 848-874) ---------- */
  function* sceneFound() {
    yield fade(1, 0.8);
    yield act(() => {
      Story.flag('found');
      Stage.open(
        'reedsLate',
        [
          { id: 'lion', name: 'The lion', look: 'lion', x: 250, facing: 1, state: 'kneel' },
          { id: 'pan', name: 'The panther', look: 'panther', x: 1060, facing: -1, state: 'kneel' },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 690, facing: -1, state: 'grief' },
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: -140, facing: 1 },
        ],
        { overlay: drawFrontReeds, scenery: ['frontReeds'] },
      );
      Music.set('sad');
    });
    yield fade(0, 1);
    yield narrate(
      'Tariel sat with his collar torn and his head bloodied, near to death. He no longer felt anything. On one side lay a slain lion and a blood-smeared sword; on the other, a panther, dead.',
    );
    yield stageWalk('avt', 470);
    yield narrate(
      "Avtandil called him by name, but could not make him hear. He wiped away Tariel's tears with his hand and his sleeve, and sat close by him.",
    );
    yield say(
      'Avtandil',
      'Do you not know me? It is Avtandil, who has gone mad wandering for your sake.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'kneel';
    });
    yield narrate(
      'Slowly Tariel came back to himself. He knew him, and kissed him, and held him like a brother.',
    );
    yield say(
      'Tariel',
      'Brother, I did not deceive you. I swore to see you again before I died, and I have seen you. Now leave me. I only ask you to bury me, so that the beasts do not have me.',
    );
    yield say(
      'Avtandil',
      'What is wrong with you? Why do such a thing? Who has not been a lover, whom has that furnace not burned? Who ever did as you do? Why kill yourself by your own will?',
    );
    const choice = yield choose('Avtandil', 'He is listening, barely.', [
      '"A man must be a man. In grief, he makes himself a stone wall."',
      '"Ask the rose why it has thorns."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'All the wise agree on this: a man must be manly, and weep as seldom as he can. In grief he must make himself like a stone wall.',
      );
      yield say(
        'Avtandil',
        'You weep in the fields and live with the beasts. What will that win you? If you give up the world, you will never reach her for whose sake you are dying.',
      );
    } else {
      yield say(
        'Avtandil',
        'They asked the rose: "Why are you so lovely, and why do you have thorns?" It said: "Sweet comes with bitter. What costs dear is worth more."',
      );
      yield say(
        'Avtandil',
        'If a rose can say that, who can gather joy without first bearing grief? Why do you murmur at fate? What has it done to you that it has done to no one else?',
      );
    }
    yield say(
      'Tariel',
      'Brother, what can I say? I can hardly govern my tongue. Death is near me, and I am glad of it. Lovers parted here may meet there. Leave me. If I live, what use am I to you, mad as I am?',
    );
    yield act(() => {
      Stage.actor('avt').base = 'grief';
    });
    yield narrate('Avtandil spoke again, every way he knew. Nothing he said could move him.');
    yield say(
      'Avtandil',
      'Then I will not weary you any more. If death is better for you, die. Let the rose wither; they all wither. But grant me one thing.',
    );
    yield say(
      'Avtandil',
      'I left my sun to come to you, and stole away from my king. Do not send me away heart-sore. Mount your horse once, only once, and let me see you on horseback. Then do as you will.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'stand';
    });
    yield wait(0.6);
    yield act(() => {
      Stage.actor('tar').base = 'stand';
    });
    yield say('Tariel', 'I will mount. Bring my horse.');
    yield narrate(
      'Avtandil brought the black horse and helped him up gently, without hurrying him, and led him out onto the plain.',
    );
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Story.flag('mounted');
      Story.enterRegion('reeds', [HORSE[0] + 60, HORSE[1] + 60, Math.PI * 0.3]);
    });
    yield fade(0, 1);
    yield narrate(
      'Riding seemed to do him good. Avtandil rode beside him and talked to him gently. Take him back to the caves, to Asmat.',
    );
  }

  /* ---------- the tale of the lion (stanzas 875-895) ---------- */
  function* sceneTale() {
    yield act(() => Story.flag('taleDone'));
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open(
        'reeds',
        [
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 470, facing: 1 },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 800, facing: -1 },
        ],
        { overlay: drawFrontReeds, scenery: ['frontReeds'] },
      );
    });
    yield fade(0, 0.8);
    yield narrate(
      'At the stream they let the horses drink, and began to talk. Avtandil spoke frankly.',
    );
    yield say(
      'Avtandil',
      'Tell me one thing. This armlet of hers that you wear: how much do you love it?',
    );
    yield say(
      'Tariel',
      'How can I tell you? It is my life. It is better to me than the whole world: water, earth and tree.',
    );
    yield say(
      'Avtandil',
      'I thought you would say so. Then hear me: it would be worse to lose Asmat than that armlet. It is gold, made by a smith, with no soul and no speech.',
    );
    yield say(
      'Avtandil',
      'Asmat was with your lady from the first. She is your sworn sister. She brought the two of you together. And you would leave her, and never see her again? A fine judgement!',
    );
    yield say(
      'Tariel',
      'What you say is true, too true. Asmat is to be pitied, who thinks of her and sees me. I did not think to live. But since I still live, come: let us go to her.',
    );
    yield say(
      'Tariel',
      'And I will tell you how I came to be as you found me. Judge it with a wise heart.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'gesture';
    });
    yield card(
      [
        '"I could not bear the cave any longer," Tariel said, "and rode out onto the plain. As I came up that hill, a lion and a panther met, and came walking together. They seemed to me like a picture of lovers, and it gladdened me to watch them."',
        '"First they played. Then they quarrelled, and struck at each other with their paws, with no fear of death. The panther lost heart and fled, and the lion chased her furiously. I said: \'Fie on such bravery! Why do you hurt the one you love?\'"',
        '"I drew my sword and rode at him."',
      ],
      'reedsLate',
    );
    yield act(() => Stage.close());
    yield duel(0, { maxHp: tarielHp() });
    yield act(() => {
      Stage.open(
        'reedsLate',
        [
          { id: 'lion', name: 'The lion', look: 'lion', x: 330, facing: 1, state: 'kneel' },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 700, facing: -1 },
          { id: 'pan', name: 'The panther', look: 'panther', x: 1030, facing: -1 },
        ],
        { overlay: drawFrontReeds, scenery: ['frontReeds'] },
      );
    });
    yield ledger('deed', 'Tariel told you how he killed the lion that hurt its beloved.');
    yield say(
      'Tariel',
      "I struck his head and killed him, and freed him from this world's woe. Then I threw my sword away, leaped down, and caught the panther in my arms. I wanted to kiss her, for the sake of the one for whom I burn.",
    );
    yield act(() => {
      const panther = Stage.actor('pan');
      panther.base = 'windup';
      panther.atk = { line: 'high', heavy: false };
      sfx('warn');
    });
    yield wait(0.4);
    yield act(() => {
      const panther = Stage.actor('pan');
      panther.base = 'strike';
      Stage.actor('tar').base = 'hurt';
      sfx('hit');
    });
    yield wait(0.5);
    yield act(() => {
      const panther = Stage.actor('pan');
      panther.base = 'idle';
      Stage.actor('tar').base = 'stand';
    });
    yield say(
      'Tariel',
      'She roared at me, and tore me with her claws. However I soothed her, she would not be calm. I grew angry. I dashed her to the ground and killed her too.',
    );
    yield act(() => {
      Stage.actor('pan').base = 'kneel';
      sfx('lose');
    });
    yield wait(1.0);
    yield act(() => {
      Stage.actor('tar').base = 'grief';
    });
    yield say(
      'Tariel',
      'And I remembered how I had quarrelled with my beloved. Why wonder, then, that I weep? Life itself does not befit me. I am cut off from life, and death is shy of me.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open(
        'reeds',
        [
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 470, facing: 1 },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 800, facing: -1, state: 'grief' },
        ],
        { overlay: drawFrontReeds, scenery: ['frontReeds'] },
      );
    });
    yield fade(0, 0.8);
    yield narrate('Avtandil wept with him.');
    const choice = yield choose('Avtandil', 'What do you tell him?', [
      '"If God had meant to part you, He would not first have brought you together."',
      '"Misfortune hunts the lover. But who bears the grief first, has the joy at last."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'Be patient. Do not die; do not tear your heart to pieces. God will be merciful. If He had meant to part you, He would never have brought you together.',
      );
    } else {
      yield say(
        'Avtandil',
        'Misfortune hunts the lover and makes his life bitter. But the one who bears the grief first is given the joy at last. Love brings you near death, but it teaches the untaught.',
      );
    }
    yield act(() => {
      Stage.actor('tar').base = 'stand';
    });
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield fade(0, 0.8);
    yield narrate('They wept, and rode on toward the caves.');
  }

  /* ---------- the cave, the promise, and the hunt (stanzas 896-924) ---------- */
  function* sceneCave() {
    yield act(() => Story.flag('atCave'));
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('caveDusk', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: -140, facing: 1 },
        { id: 'tar', name: 'Tariel', look: 'tariel', x: -260, facing: 1 },
        { id: 'asm', name: 'Asmat', look: 'asmat', x: 1000, facing: -1 },
      ]);
      Music.set('sad');
    });
    yield fade(0, 0.8);
    yield act(() => {
      Stage.actor('avt').walkTo = 460;
      Stage.actor('tar').walkTo = 330;
    });
    yield stageWalk('asm', 650);
    yield narrate(
      'When Asmat saw them she ran to meet them, weeping, and her tears wore channels in the rock. They kissed and wept aloud, and each made the other tell his news again.',
    );
    yield say(
      'Asmat',
      'O God, whom no tongue can praise enough: glory to You. You have not let me die of weeping for them.',
    );
    yield say(
      'Tariel',
      'Ah, sister, fate made us smile once, and now it makes us weep in turn. It is an old law of the world. If I did not pity you, death would be my joy.',
    );
    yield say(
      'Avtandil',
      'O my own, how can I live without you? How can the rose think it will not wither when the sun goes away? Harden yourself, heart. Perhaps you will see her again.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open(
        'caveNight',
        [
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 360, facing: 1 },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 760, facing: -1 },
          { id: 'asm', name: 'Asmat', look: 'asmat', x: 1040, facing: -1 },
        ],
        { fire: [560, GROUND + 8] },
      );
    });
    yield fade(0, 0.8);
    yield narrate(
      'Asmat spread the panther skin he used to lie on, and they sat down. They roasted meat; there was no bread, and no crowd of guests. They begged Tariel to eat. He chewed one morsel and spat it out.',
    );
    yield narrate(
      'It is a comfort to talk of troubles when a man has someone to talk to. That night they talked, and each told the other his woes; and when day came they talked again.',
    );
    yield say(
      'Tariel',
      'What you have done for me, God will repay. Oath for oath is enough. Now be merciful: go back to where your sun is. To cure me is hard even for the One who made me.',
    );
    yield say(
      'Avtandil',
      'How could God not heal the wound again? He raises everything that is planted or sown. I asked my sun\'s leave to come to you, and she said: "You do well; what you do for him, you do for me." If I go back now, she will say: "Why have you come back, like a coward?"',
    );
    yield say(
      'Avtandil',
      'If you are of no use to yourself, be of use to me. A brother must act like a brother. I ask only for leave: a year and a week.',
    );
    const choice = yield choose('Avtandil', 'Set the token of your return.', [
      '"When the roses bloom again, look for me here."',
      '"If I am not back by then, know that I am dead, and weep for me."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'Look for me here in the cave, when I have gathered news from every quarter. Here is your token: when these roses bloom again, the sight of them will make you start, and I will be near.',
      );
    } else {
      yield say(
        'Avtandil',
        'If I am not back in a year and a week, know that I am no longer alive. Then weep for me; that will be token enough. Then rejoice if you will, or grieve more.',
      );
    }
    yield ledger(
      'oath',
      'To Tariel, at the cave: to return within a year and a week, when the roses bloom again. If not, know that I am dead.',
    );
    yield say(
      'Tariel',
      'I will not weary you, nor say too much; you will not listen to me anyway. If a friend will not follow you, follow him. I will do what you have told me, however madness tortures me.',
    );
    yield say('Tariel', 'But if death comes to me while you are away, what can I do?');
    yield ledger('deed', 'Tariel promised to live, and to wait for you at the cave.');
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield card(
      [
        'They ended their talk, and gave each other their promise. Then they mounted and rode out onto the plain, and each killed game.',
      ],
      'cavePlain',
    );
    const hunt = yield mini(
      makeArchery({
        bg: 'cavePlain',
        title: 'The Hunt below the Caves',
        sub: 'Lead the running beasts: aim ahead of them. Tariel hunts beside you.',
        kinds: ['deer', 'deer', 'goat', 'hare'],
        every: [1.0, 2.0],
        max: 3,
        time: 45,
        rival: { name: 'Tariel', every: [2.6, 4.2], acc: 0.7 },
        hitWord: 'A clean shot!',
        endText: result =>
          result.hits > result.rival
            ? `You took ${result.hits}, Tariel ${result.rival}. "You shoot like a man with a reason to live," he says.`
            : result.hits === result.rival
              ? `You took ${result.hits} each. Tariel almost smiles.`
              : `Tariel took ${result.rival}, you ${result.hits}. For a moment he forgets his grief.`,
      }),
    );
    yield ledger(
      'deed',
      `Hunted with Tariel below the caves: you took ${hunt.hits}, he took ${hunt.rival}.`,
    );
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
    });
    yield card(
      [
        "They rode back, and their tearful hearts wept again: the thought of tomorrow's parting added grief to grief.",
        'In the morning they mounted and said goodbye to Asmat. She went with them down from the caves, weeping: "O lions! Whose tongue could lament you enough? Alas for my woes, alas for the sufferings of life!"',
        'All that day the two rode together, and came to the seashore.',
      ],
      'caveDusk',
    );
    yield* sceneShore();
  }

  /* ---------- the parting by the sea (stanzas 925-930) ---------- */
  function* sceneShore() {
    yield act(() => {
      Stage.open(
        'shoreNight',
        [
          { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 420, facing: 1 },
          { id: 'tar', name: 'Tariel', look: 'tariel', x: 780, facing: -1 },
        ],
        { fire: [600, GROUND + 8] },
      );
    });
    yield fade(0, 1);
    yield narrate(
      'That night they did not part. They killed a goat and made a fire on the shore, and lay together at the root of a tree.',
    );
    yield say(
      'Avtandil',
      'Why did you ever part from Pridon, who gave you this horse? News of her, and the means to find her, may be learned from him. I will go to him. Teach me the road to your sworn brother.',
    );
    yield say(
      'Tariel',
      'Go east, and keep to the seashore. If you find him, tell him of me. He will ask for news of his brother.',
    );
    yield ledger('deed', 'Tariel taught you the road to Pridon of Mulghazanzar.');
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Stage.open('shore', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 520, facing: 1, state: 'heart' },
        { id: 'tar', name: 'Tariel', look: 'tariel', x: 640, facing: -1, state: 'heart' },
      ]);
    });
    yield fade(0, 1);
    yield narrate(
      'At dawn they rose to part, and embraced, and stood a long time breast to breast. Words were said then that would have melted anyone who heard them.',
    );
    const choice = yield choose('Avtandil', 'Your last words to him.', [
      '"Live. Remember the roses."',
      '"A year and a week, brother."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'Live, brother. When the roses bloom, remember: I am on my way.'
        : 'A year and a week, brother. Wait for me.',
    );
    yield say('Tariel', 'Go, and God go with you.');
    yield act(() => {
      Stage.actor('avt').base = 'stand';
      Stage.actor('tar').base = 'stand';
    });
    yield faceTo('avt', 1);
    yield faceTo('tar', -1);
    yield act(() => {
      Stage.actor('avt').walkTo = 1400;
      Stage.actor('tar').walkTo = -160;
    });
    yield narrate(
      'They parted, one up the shore, one down, and as long as they could see each other they called out.',
    );
    yield fade(1, 1.2);
    yield act(() => {
      Stage.close();
      Story.flag('parted');
    });
    yield prepareRegion('eastShore');
    yield card(
      [
        'Alas, O world! Why do you whirl us round? Whoever trusts you weeps without end. But God does not abandon the man you have forsaken.',
        "Avtandil wept as he rode, and his voice reached to the heavens. He spoke to the sun, which was like Tinatin's cheek; and he called on the stars to bear her word of him.",
      ],
      'dawn',
    );
    yield act(() => {
      Story.enterRegion('eastShore');
    });
    yield fade(0, 1.2);
    yield narrate(
      "Seventy days along the road to the sea. Ride east; ask anyone you meet the way to Pridon's kingdom.",
    );
  }

  /* ---------- the road east, and the sailors (stanzas 931-955) ---------- */
  function* sceneVerse() {
    yield narrate(
      'He sang as he rode, and the beasts came out to listen. He called on the planets one by one.',
    );
    yield shairi(VERSE);
    yield act(() => {
      Story.state.maxHp += 15;
      Story.flag('verseDone');
      Story.ledgerAdd(
        'deed',
        'Sang to the seven planets on the road east; the beasts came to listen. (+15 max health)',
      );
      const vista = World.npc('vista');
      if (vista) vista.visible = false;
    });
  }
  function* talkSailors() {
    if (Story.has('sailorsDone')) {
      yield say('A sailor', 'Keep the sea on your right hand, and you will come to Mulghazanzar.');
      return;
    }
    yield narrate(
      'Out on the water a boat was coming in. Avtandil waited for the sailors on the shore.',
    );
    yield say(
      'Avtandil',
      'Who are you, friends? Tell me: whose land is this, and whose word does it obey?',
    );
    yield say(
      'A sailor',
      "You seem a stranger, and a fair one. This is the edge of the Turks' country, where it meets the land of Pridon. We are his men.",
    );
    yield say(
      'A sailor',
      'Nuradin-Pridon is king here: brave, generous, mighty, swift on horseback. He is our lord.',
    );
    yield say(
      'Avtandil',
      'Then in you I have found good men. It is your king I seek. How do I come to him?',
    );
    yield say(
      'A sailor',
      'This road goes to Mulghazanzar; our king will meet you there, he of the swift arrow and the keen sword. Ten days, and you will be there. But why do you burn us so, stranger, with your face like a flame?',
    );
    yield say(
      'Avtandil',
      'I wonder, brothers, why a faded winter rose pleases you so. If you had seen us when we sat proud and whole!',
    );
    yield act(() => Story.flag('sailorsDone'));
    yield narrate('Ride east along the shore road to Mulghazanzar.');
  }
  function* sceneToPridon() {
    yield fade(1, 1);
    yield prepareRegion('huntPlain');
    yield card(
      [
        'Whatever strangers he met on the road served him, and came to gaze at him, and could hardly bear to let him go. They gave him guides, and told him whatever he asked.',
        'On the tenth day he came near Mulghazanzar. On the plain he saw an army, and they were killing game: a ring of riders around the whole field, shooting and shouting, mowing down the beasts like standing corn.',
      ],
      'huntRing',
    );
    yield act(() => {
      Story.flag('atHunt');
      Story.enterRegion('huntPlain');
    });
    yield fade(0, 1.2);
    yield say(
      'A huntsman',
      'Pridon, King of Mulghazanzar, is hunting. He holds the whole edge of the sedgy plain in his ring.',
    );
    yield narrate('Ride into the ring.');
  }

  /* ---------- the eagle, and Pridon (stanzas 956-968) ---------- */
  function* sceneEagle() {
    yield act(() => Story.flag('eagleSeen'));
    yield narrate(
      'In the very midst of the hosts an eagle rose from somewhere and soared above the field. Avtandil urged his horse on, unafraid, and drew his bow.',
    );
    const result = yield mini(
      makeArchery({
        bg: 'huntRing',
        title: 'The Eagle',
        sub: 'One bird, high and fast. Aim ahead of it.',
        kinds: ['eagle'],
        single: true,
        goal: 1,
        arrows: 4,
        refill: 'It wheels away and comes round again. Another arrow!',
        hitWord: 'Down!',
        endTitle: 'The eagle falls',
        endText: result =>
          `It fell, and blood flowed from it. ${result.shots === 1 ? 'One arrow.' : result.shots + ' arrows.'} He dismounted, clipped its wings, and remounted calmly, not even breathing hard.`,
      }),
    );
    yield act(() => {
      Story.state.flags.eagleShots = result.shots;
    });
    yield ledger(
      'deed',
      `Shot the eagle above Pridon's ring hunt (${result.shots === 1 ? 'one arrow' : result.shots + ' arrows'}).`,
    );
    yield narrate(
      'When they saw it, the archers stopped shooting. They broke the ring and crowded round him from every side, and could not say a word.',
    );
    yield walkAll(
      [
        ['h0', 1080, 700],
        ['h1', 1100, 830],
        ['h2', 1220, 640],
        ['h3', 1220, 880],
        ['h4', 1340, 700],
        ['h5', 1340, 830],
      ],
      220,
    );
    yield focusOn(1950, 480, 'pridon');
    yield narrate(
      'On a hill in the meadow stood Pridon, with forty men fit to shoot beside him. He saw his ring broken, and was angry.',
    );
    yield walk('slave', 1500, 760, 260);
    yield focusOn(null);
    yield say("Pridon's slave", 'My lord sends to ask what this is, and why his ring is broken.');
    yield say(
      'Avtandil',
      'Tell your lord: "I am a stranger, alone, far from home. I am the sworn brother of Tariel, and I have been sent to you."',
    );
    yield walk('slave', 1950, 520, 300);
    yield focusOn(1950, 480, 'pridon');
    yield narrate(
      "When he heard the name of Tariel, tears sprang from Pridon's eyes. He came down from the hill to meet him.",
    );
    yield walk('pridon', 1520, 760, 240);
    yield focusOn(null);
    yield say('Nuradin-Pridon', 'If this is not the sun, then who is it?');
    yield narrate(
      'They both dismounted and embraced, and were not shy for being strangers; and the tears gushed up with joy.',
    );
    yield fade(1, 1);
    yield* scenePridonCourt();
  }

  /* ---------- Pridon's court (stanzas 969-1003) ---------- */
  function* scenePridonCourt() {
    yield act(() => {
      Stage.open('pridonHall', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 420, facing: 1 },
        { id: 'pri', name: 'Nuradin-Pridon', look: 'pridon', x: 820, facing: -1 },
        { id: 'man', name: "Pridon's man", look: 'pridonMan', x: 1080, facing: -1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 1);
    yield narrate(
      'They rode into the city, and found the palace adorned and every officer of state assembled. A hundred lords sat in rows; the two sat apart together.',
    );
    yield say(
      'Avtandil',
      'You want to know who I am. I am a knight of King Rostevan of Arabia, his commander. My name is Avtandil. Tariel calls me brother, though I am hardly fit to be his slave.',
    );
    yield card(
      [
        "He told Pridon how they first saw Tariel weeping by the stream; how he broke the king's men and vanished; how Avtandil sought him three years, and found him in the caves he had taken from the devis, with Asmat to serve him.",
        '"He roams like the moon and never rests," he said. "He sits on the horse you gave him and never dismounts. Now I am seeking balm for him. Counsel me where to seek that sun of his."',
      ],
      'pridonHall',
    );
    yield say(
      'Nuradin-Pridon',
      'Seven years apart! How can I praise you, Tariel, you who cannot be praised? Since I lost you, life has been hateful to me.',
    );
    yield narrate(
      'Both of them wept, and all the soldiers with them. That day they feasted, and the next morning they bathed Avtandil and dressed him in satin worth many thousands, with a belt beyond price.',
    );
    yield card(
      [
        'Avtandil stayed some days, though he could hardly bear the delay. He went out hunting with Pridon, and his archery put every bowman there to shame.',
      ],
      'huntRing',
    );
    if (!Story.has('contestDone')) {
      yield say(
        'The master of archers',
        "My lord Avtandil, the king's bowmen say no stranger can outshoot them. Will you show them?",
      );
      const choice = yield choose('Avtandil', 'Pridon is grinning.', [
        "Shoot against the king's archers. (Optional)",
        '"Another day, perhaps."',
      ]);
      if (choice === 0) {
        const result = yield mini(
          makeArchery({
            bg: 'huntRing',
            title: "Pridon's Archers",
            sub: "Beasts driven across the field. Take more than the king's bowmen.",
            kinds: ['deer', 'hare', 'goat', 'eagle'],
            every: [0.8, 1.6],
            max: 4,
            time: 45,
            rival: { name: 'The archers', every: [1.6, 2.8], acc: 0.65 },
            endText: result =>
              result.hits > result.rival
                ? `You took ${result.hits}, the archers ${result.rival}. They lower their bows to you. (+10 max health)`
                : `The archers took ${result.rival}, you ${result.hits}. "The stranger is good," they allow.`,
          }),
        );
        yield act(() => {
          Story.flag('contestDone');
          if (result.hits > result.rival) {
            Story.state.maxHp += 10;
            Story.ledgerAdd(
              'deed',
              `Outshot Pridon's archers, ${result.hits} to ${result.rival}. (+10 max health)`,
            );
          } else {
            Story.ledgerAdd(
              'deed',
              `Shot against Pridon's archers: ${result.hits} to their ${result.rival}.`,
            );
          }
        });
      }
    }
    yield say(
      'Avtandil',
      'Parting from you will be like death to me. But another fire burns me, and I have no time to stay. A long road, and an urgent deed. Lead me to the shore where you saw that sun.',
    );
    yield say(
      'Nuradin-Pridon',
      'I will not try to hold you; I know another lance pierces you. Go, and God guide you. But you must not go alone.',
    );
    yield narrate(
      'He gave him four slaves he trusted, with full armour for each, sixty pounds of red gold, a peerless stallion with all its harness, and a strong mule with bedding.',
    );
    yield act(() => {
      const got = Kit.gain({ gold: 150 });
      Story.ledgerAdd(
        'deed',
        `Received from Pridon four trusted slaves, armour, sixty pounds of gold and a peerless stallion. (+${got})`,
      );
    });
    yield fade(1, 1);
    yield act(() => Stage.close());
    yield card(
      [
        'The news of his going spread, and the city grieved: the silk-sellers and the fruit-sellers alike, their lament like thunder in the air. "The sun is leaving us; let us close our eyes."',
      ],
      'pridonHall',
    );
    yield act(() => {
      Stage.open('shore', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 420, facing: 1 },
        { id: 'pri', name: 'Nuradin-Pridon', look: 'pridon', x: 760, facing: -1 },
      ]);
    });
    yield fade(0, 1);
    yield say(
      'Nuradin-Pridon',
      'Here. The two slaves brought her here by ship: white-toothed, ruby-lipped, a sight to darken the day. I spurred my horse, meaning to take her by the sword. They saw me far off, and their boat flew like a bird.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'heart';
      Stage.actor('pri').base = 'heart';
    });
    yield narrate(
      'They embraced, and wept, and parted like brothers. Pridon stayed; the knight rode on.',
    );
    yield fade(1, 1.2);
    yield act(() => {
      Stage.close();
      Story.flag('leftPridon');
    });
    yield prepareRegion('caravanShore');
    yield card(
      [
        'Avtandil went on along the shore with his four slaves, seeking balm for Tariel. "I am far from you," he said to Tinatin. "You alone have the balsam for my wound." The whole world seemed to him as light as straw.',
        'Wherever he met travellers on the shore he asked them for news of that sun. He roamed a hundred days.',
      ],
      'shore',
    );
    yield act(() => Story.enterRegion('caravanShore'));
    yield fade(0, 1.2);
    yield narrate(
      "The shore road, with Pridon's four slaves riding behind you. Ask the travellers on the road for news; then climb the hill.",
    );
  }

  /* ---------- the caravan (stanzas 1007-1015) ---------- */
  const TRAVELLER_LINES = [
    'A maiden like the sun, in a boat with two black slaves? No, my lord. We have seen no such thing, not even in a dream.',
    'I have come from the west, my lord, along this whole shore. I have heard nothing of her. God help you find her.',
  ];
  function* sceneCaravanSeen() {
    yield act(() => Story.flag('caravanSeen'));
    yield narrate(
      'From the hill he saw camels loaded with goods, and merchants standing on the shore at a loss, neither going on nor turning back.',
    );
    yield focusOn(2180, 900);
    yield wait(1.0);
    yield focusOn(null);
    yield narrate('Ride down to the caravan.');
  }
  function* talkUsam() {
    if (Story.has('caravanDone')) return;
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('shore', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 360, facing: 1 },
        { id: 'usam', name: 'Usam', look: 'usam', x: 720, facing: -1 },
        { id: 'mer', name: 'A merchant', look: 'bmerchant', x: 880, facing: -1 },
        { id: 'sur', name: 'The survivor', look: 'poor', x: 1060, facing: -1 },
      ]);
      Music.set('calm');
    });
    yield fade(0, 0.8);
    yield say('Avtandil', 'Merchants, who are you?');
    yield say(
      'Usam',
      'O sun, you have come to us like life itself! Dismount, and we will tell you our story. I am Usam, the head of this caravan.',
    );
    yield say(
      'Usam',
      'We are merchants of Baghdad, of the faith of Muhammad; we never drink new wine. We are bound for the city of the king of the seas, with goods by the bale.',
    );
    yield say(
      'Usam',
      'Here on the shore we found this man lying senseless, and nursed him until he could speak. Hear what he told us.',
    );
    yield say(
      'The survivor',
      'We set out from Egypt with a caravan and a guard, and put to sea with every kind of goods. Corsairs came at us with ships whose wooden beams were shod with sharp iron. They killed us all. Everything was lost. I do not know how I came here.',
    );
    yield say(
      'Usam',
      'That is why we stand here. If we turn back, our loss will be a hundredfold. If we sail, they may kill us; we have no strength for battle. We cannot stay, and we cannot go.',
    );
    const choice = yield choose('Avtandil', 'They are watching your face.', [
      '"I am surety for your blood. Whoever fights you, my sword will wear itself out on him."',
      '"Whatever comes from above, we cannot escape. So let us sail, and I will go first."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'Whoever grieves is nothing, and strives in vain. I am surety for your blood: what you would shed, I take on myself. Whoever fights you, my sword will wear itself out on him.',
      );
    } else {
      yield say(
        'Avtandil',
        'Whatever comes from above, we cannot avoid. Let us sail. I will stand at the head of the ship; whoever comes at you will have to come through me.',
      );
    }
    yield ledger(
      'oath',
      'To Usam\'s caravan: "I am surety for your blood." To bring them safe through the corsairs.',
    );
    yield say(
      'A merchant',
      'He is some knight, some hero, not timid like us. He trusts himself. Let us take heart.',
    );
    yield fade(1, 1);
    yield act(() => {
      Stage.close();
      Story.flag('caravanDone');
    });
    yield* sceneVoyage();
  }

  /* ---------- the corsairs (stanzas 1016-1027) ---------- */
  function* sceneVoyage() {
    yield act(() => {
      Stage.open('shipDeck', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 520, facing: 1 },
        { id: 'usam', name: 'Usam', look: 'usam', x: 300, facing: 1 },
        { id: 'mer', name: 'A merchant', look: 'bmerchant', x: 160, facing: 1 },
      ]);
      Music.set('calm');
    });
    yield card(
      [
        'They went aboard and set out from the coast. The weather was fair, and they sailed without hardship, with Avtandil leading them, brave of heart.',
      ],
      'seaOpen',
    );
    yield fade(0, 1);
    yield act(() => {
      Music.set('tense');
      sfx('warn');
    });
    yield narrate(
      'Then a corsair ship appeared, flying a very long flag. At its bow was a beam of wood shod with an iron plough, for shattering ships. The corsairs yelled and came on, shouting and blowing trumpets.',
    );
    yield act(() => {
      Stage.actor('usam').base = 'grief';
      Stage.actor('mer').base = 'grief';
    });
    yield say(
      'Avtandil',
      'Do not be afraid of their boldness. Either I kill them all, or this is the day of my death. Nothing that is not decreed can happen to me, though all the armies of the earth come against me.',
    );
    yield say(
      'Avtandil',
      "You merchants are not men of war. Go below and shut the doors behind you, so their arrows cannot reach you. Watch me fight alone, and see how I make the corsairs' blood run.",
    );
    yield act(() => {
      const a = Stage.actor('avt');
      a.look = LOOK.avtandilArmed;
      a.base = 'stand';
      sfx('select');
    });
    yield narrate(
      'Swift as a panther he put on his armour, and took an iron mace in his hand, and stood at the head of the ship with a fearless heart.',
    );
    yield fade(1, 0.6);
    yield act(() => Stage.close());
    yield mini(makeRamGame());
    yield ledger('deed', "Broke the corsairs' iron-shod ram with your mace, and saved the ship.");
    yield card(
      [
        'The corsairs were afraid, and looked for shelter, and could not find it in time. Avtandil leaped onto their ship among them.',
      ],
      'shipDeck',
    );
    let hp = 1;
    let spared = 0;
    for (const i of [1, 2, 3]) {
      const result = yield duel(i, { hpFrac: hp });
      hp = Math.min(1, (result.hp || 0.5) + 0.2);
      if (result.mercy === 'spare') spared++;
      yield ledger(
        'deed',
        result.mercy === 'spare'
          ? i === 3
            ? 'Spared the corsair captain when he begged by his faith; took him captive.'
            : 'Spared a corsair who begged by his faith; he rows in chains.'
          : i === 3
            ? 'Struck down the corsair captain.'
            : 'Struck down a corsair on the deck.',
      );
      if (i < 3) {
        yield card(
          [
            i === 1
              ? 'He threw one upon another, eight upon nine and nine upon eight. More came at him.'
              : 'The last of them gathered round their captain.',
          ],
          'shipDeck',
        );
      }
    }
    yield act(() => {
      Story.state.flags.corsairsSpared = spared;
      Story.save();
    });
    yield* sceneVictory(spared);
  }
  function* sceneVictory(spared) {
    yield act(() => {
      Stage.open('shipDeck', [
        { id: 'avt', name: 'Avtandil', look: 'avtandilArmed', x: 560, facing: -1 },
        { id: 'usam', name: 'Usam', look: 'usam', x: 900, facing: -1 },
        { id: 'mer', name: 'A merchant', look: 'bmerchant', x: 1060, facing: -1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield narrate(
      spared
        ? 'Some of them begged him humbly: "Do not kill us, by your faith!" Those he did not kill; he made them captives, whoever survived their wounds. Truly the Apostle says: fear makes love.'
        : 'Of all the corsairs who came at him, none was left standing. Those who hid among the dead stifled their cries.',
    );
    yield narrate(
      'Do not boast of your strength, man. Might is nothing unless the Lord helps you. A tiny spark burns up great trees; if God protects you, a log cuts as well as a sword.',
    );
    yield narrate(
      'Avtandil found great treasure aboard the corsair ship. He lashed the two ships together, side by side, and called the caravan up from below.',
    );
    yield say(
      'Usam',
      'Lord, thanks to You! The sun has shed its beams on us; the dark night has broken into day. We are all saved by you, in such a hard mischance.',
    );
    yield narrate(
      'They came up to him and kissed his head, his face, his hands and his feet, and praised him without stint.',
    );
    const choice = yield choose('Avtandil', 'The merchants are waiting for you to speak.', [
      '"Thank God, not me. And keep the corsairs\' treasure for your losses."',
      '"I promised you your blood. I kept it."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? "Thank God, not me. And take the corsairs' treasure for what you have lost."
        : 'I said I was surety for your blood. Not a drop of it was shed.',
    );
    if (choice === 0) {
      yield ledger('deed', "Gave the corsairs' treasure to Usam's merchants for their losses.");
    }
    yield ledger(
      'deed',
      "Kept your word to Usam's caravan: they came through the corsairs unharmed.",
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
        { small: 'End of Chapter 4', title: 'The Lion and the Panther' },
        ...(pages.length ? pages : ["Avtandil's oath ledger:\nEmpty."]),
      ],
      'seaOpen',
    );
    yield act(() => Story.nextChapter());
  }

  /* ---------- chapter hooks ---------- */
  const CHAPTER = {
    num: 4,
    short: 'Chapter 4',
    title: 'Chapter 4: The Lion and the Panther',
    saveKey: 'tigersSkin.ch4',
    // Avtandil's health earned in earlier chapters carries over on top of this
    hero: { name: 'Avtandil', look: 'avtandil' },
    maxHp: 105,
    titleBg: 'reedsLate',
    titleLeaf: '#d8c88a',
    demo: [
      { name: 'Tariel', look: 'tariel', x: 560, facing: -1, state: 'stand' },
      { name: 'The lion', look: 'lion', x: 860, facing: -1, state: 'idle' },
    ],
    intro: sceneIntro,
    resume(flags) {
      if (!flags.introDone) return { scene: sceneIntro };
      if (flags.chapterDone) return { region: 'caravanShore', scene: sceneEnd };
      if (flags.caravanDone) return { region: 'caravanShore', scene: sceneVoyage };
      if (flags.leftPridon) return { region: 'caravanShore' };
      if (flags.eagleSeen) return { region: 'huntPlain', scene: scenePridonCourt };
      if (flags.atHunt) return { region: 'huntPlain' };
      if (flags.parted) return { region: 'eastShore' };
      if (flags.atCave) return { region: 'reeds', scene: sceneCave };
      if (flags.found && !flags.mounted) return { region: 'reeds', scene: sceneFound };
      return { region: 'reeds' };
    },
    populate(flags, add, key) {
      if (key === 'reeds') {
        CLUES.forEach(([x, y], i) => {
          if (!flags['clue' + i]) {
            add({
              id: 'clue' + i,
              name: 'Signs',
              spot: true,
              x,
              y,
              reach: 110,
              prompt: 'Search here',
              talk: clueScene(i),
            });
          }
        });
        if (!flags.found) {
          add({
            id: 'horse',
            name: 'The black horse',
            look: 'tariel',
            x: HORSE[0],
            y: HORSE[1],
            ang: 2.4,
            mounted: true,
            riderless: true,
            ghost: true,
          });
        }
        if (flags.mounted) {
          add({
            id: 'tariel',
            name: 'Tariel',
            look: 'tariel',
            x: HORSE[0],
            y: HORSE[1] + 40,
            ang: 0,
            mounted: true,
            ghost: true,
            talk: function* () {
              yield say(
                'Tariel',
                flags.taleDone
                  ? 'Asmat is waiting. Let us not make her wait longer.'
                  : 'Riding... yes. It is easier, riding.',
              );
            },
          });
        }
      } else if (key === 'eastShore') {
        if (!flags.verseDone) {
          add({
            id: 'vista',
            name: 'The stars',
            spot: true,
            x: 1500,
            y: 520,
            reach: 120,
            prompt: 'Stop, and sing',
            talk: sceneVerse,
          });
        }
        add({
          id: 'sailor',
          name: 'A sailor',
          look: 'sailor',
          x: 1120,
          y: 1060,
          ang: -Math.PI / 2,
          talk: talkSailors,
        });
        add({
          id: 'sailor2',
          name: 'A sailor',
          look: 'sailor',
          x: 1060,
          y: 1080,
          ang: -1.2,
          ghost: true,
        });
      } else if (key === 'huntPlain') {
        // the ring of riders round the field, and Pridon's party on the hill
        const ring = 22;
        for (let i = 0; i < ring; i++) {
          const angle = (i / ring) * TAU;
          const x = 1300 + Math.cos(angle) * 560;
          const y = 760 + Math.sin(angle) * 430;
          if (Math.abs(x - 740) < 90 && Math.abs(y - 760) < 140) continue; // the gap you ride in through
          add({
            id: 'r' + i,
            name: 'A huntsman',
            look: 'pridonMan',
            x,
            y,
            ang: angle + Math.PI,
            mounted: true,
            ghost: true,
          });
        }
        [
          [1180, 700],
          [1180, 830],
          [1300, 640],
          [1300, 890],
          [1420, 700],
          [1420, 830],
        ].forEach(([x, y], i) =>
          add({
            id: 'h' + i,
            name: 'A huntsman',
            look: 'pridonMan',
            x: x + 260,
            y,
            ang: Math.PI,
            mounted: true,
            ghost: true,
            visible: true,
          }),
        );
        add({
          id: 'pridon',
          name: 'Nuradin-Pridon',
          look: 'pridon',
          x: 1950,
          y: 470,
          ang: Math.PI,
          mounted: true,
          ghost: true,
        });
        add({
          id: 'slave',
          name: "Pridon's slave",
          look: 'pridonMan',
          x: 1900,
          y: 520,
          ang: Math.PI,
        });
        for (let i = 0; i < 5; i++) {
          add({
            id: 'p' + i,
            name: 'A huntsman',
            look: 'pridonMan',
            x: 1880 + (i % 3) * 60,
            y: 420 + Math.floor(i / 3) * 110 + (i % 2) * 20,
            ang: Math.PI,
            ghost: true,
          });
        }
        if (!flags.eagleSeen) {
          add({
            id: 'hunter0',
            name: 'A huntsman',
            look: 'pridonMan',
            x: 520,
            y: 700,
            ang: 0,
            mounted: true,
            talk: function* () {
              yield say(
                'A huntsman',
                'The king is on the hill yonder. Ride in, stranger; no one will stop you.',
              );
            },
          });
        }
      } else if (key === 'caravanShore') {
        for (let i = 0; i < 4; i++) {
          add({
            id: 'slave' + i,
            name: "Pridon's slave",
            look: 'pridonMan',
            x: 60 - i * 40,
            y: 560,
            ang: 0,
            mounted: true,
            ghost: true,
          });
        }
        TRAVELLER_LINES.forEach((line, i) =>
          add({
            id: 'trav' + i,
            name: 'Traveller',
            look: 'traveller',
            x: [700, 1400][i],
            y: [600, 800][i],
            ang: Math.PI,
            talk: function* () {
              yield say(
                'Avtandil',
                'Have you seen, anywhere on this shore, a maiden like the sun?',
              );
              yield say('Traveller', line);
            },
          }),
        );
        add({
          id: 'usam',
          name: 'Usam',
          look: 'usam',
          x: 2120,
          y: 880,
          ang: Math.PI,
          talk: talkUsam,
        });
        add({
          id: 'mer0',
          name: 'A merchant',
          look: 'bmerchant',
          x: 2240,
          y: 900,
          ang: Math.PI,
          ghost: true,
        });
        add({
          id: 'mer1',
          name: 'A merchant',
          look: 'merchant',
          x: 2190,
          y: 1000,
          ang: -2,
          ghost: true,
        });
        add({
          id: 'sur',
          name: 'The survivor',
          look: 'poor',
          x: 2280,
          y: 1030,
          ang: -2.6,
          ghost: true,
        });
      }
    },
    trigger(flags, key, near) {
      if (key === 'reeds') {
        if (flags.mounted) followers(['tariel']);
        if (cluesFound(flags) === 3 && !flags.sawHorse && near(HILL[0], HILL[1], 110)) {
          return sceneHill;
        }
        if (flags.sawHorse && !flags.found && near(HORSE[0], HORSE[1], 120)) return sceneFound;
        if (flags.mounted && !flags.taleDone && near(FORD[0], FORD[1], 110)) return sceneTale;
        if (flags.taleDone && !flags.atCave && near(CAVE[0], CAVE[1] + 40, 120)) return sceneCave;
      } else if (key === 'eastShore') {
        if (flags.sailorsDone && near(2560, 960, 110)) return sceneToPridon;
      } else if (key === 'huntPlain') {
        if (!flags.eagleSeen && near(1300, 760, 360)) return sceneEagle;
      } else if (key === 'caravanShore') {
        followers(['slave0', 'slave1', 'slave2', 'slave3']);
        if (!flags.caravanSeen && near(1200, 300, 120)) return sceneCaravanSeen;
      }
      return null;
    },
    objective(flags, k) {
      const target = (text, x, y) => ({ text, x, y });
      if (k === 'reeds') {
        const n = cluesFound(flags);
        if (n < 3) {
          const i = [0, 1, 2].find(j => !flags['clue' + j]);
          return target(`Search for any sign of Tariel (${n}/3)`, CLUES[i][0], CLUES[i][1]);
        }
        if (!flags.sawHorse) {
          return target('Climb the hill and look out over the plain', HILL[0], HILL[1]);
        }
        if (!flags.found) return target('Ride down to the black horse', HORSE[0], HORSE[1]);
        if (!flags.taleDone) return target('Ride with Tariel toward the caves', FORD[0], FORD[1]);
        return target('Bring Tariel home to the caves', CAVE[0], CAVE[1] + 40);
      } else if (k === 'eastShore') {
        if (!flags.sailorsDone) {
          return target('A boat is coming in to the shore: ask the sailors the way', 1120, 1060);
        }
        return target('Ride east along the shore to Mulghazanzar', 2560, 960);
      } else if (k === 'huntPlain') {
        if (!flags.eagleSeen) return target("Ride into Pridon's ring", 1300, 760);
      } else if (k === 'caravanShore') {
        if (!flags.caravanSeen) return target('Climb the hill and look along the shore', 1200, 300);
        return target('Ride down to the caravan', 2120, 880);
      }
      return null;
    },
    side(flags, k) {
      if (k === 'eastShore' && !flags.verseDone) {
        return { text: 'Optional: sing to the stars', x: 1500, y: 520 };
      }
      if (k === 'caravanShore' && !flags.caravanSeen) {
        return { text: 'Optional: ask the travellers for news', x: 700, y: 600 };
      }
      return null;
    },
  };

  return { REGIONS, DUELS, CHAPTER };
});
