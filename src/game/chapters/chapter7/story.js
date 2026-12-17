import { Music, sfx } from '../../engine/core.js';
import { makeArchery, mini } from '../../engine/mini.js';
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
  wait,
} from '../../engine/script.js';
import { Fade, Stage } from '../../engine/ui.js';
import { Kit } from '../../engine/kit.js';
import { World } from '../../engine/world.js';
import { View3D } from '../../view3d/view3d.js';
/* Epilogue: Three Weddings. From Kajeti the three sworn brothers go to the King of the Seas, who makes Tariel and Nestan
   a wedding on the shore; they ride along the coast to Pridon's city, where Asmat meets them and Pridon makes them a
   second wedding; Tariel will not be refused, and goes with Avtandil to Arabia by way of the caves; he kneels to King
   Rostevan and asks for Tinatin's hand for Avtandil, and Rostevan gives his daughter and his throne; then Avtandil goes
   with Tariel to India, where Tariel is made king; and the three kings part, and rule, and the poet ends his tale.
   Follows Rustaveli's stanzas 1404-1576 (Wardrop's numbering). The race on the shore, the wedding games at Pridon's and
   the fight at the hill fort are invented: the poem says only that they sported like children on the road (1426), that
   the festivities lasted eight days (1444), and that those who disputed the three kings' rule were put to the sword
   (1570). The hunt on the road is the poem's (1470). All dialogue is original English that paraphrases Rustaveli; it
   does not quote any translation. */

Chapters.define(7, () => {
  /* ---------- regions ---------- */
  // the coast of Nuradin's land: Chapter 6's pastures, with Pridon's city to the east
  const P6 = Chapters.list[6].REGIONS.pastures;
  const GATE = [2330, 760];
  const MINSTREL = [1500, 1040];
  const RACE_START = [420, 760];
  const RACE_END = [2150, 760];
  const COAST = {
    ...P6,
    seed: 701,
    spawn: [140, 760, 0],
    heroLook: 'avtandil',
    pal: { ...P6.pal, mood: 'feast' },
    clear: [
      ...P6.clear,
      [700, 760, 170],
      [1900, 760, 260],
      [RACE_END[0], RACE_END[1], 140],
      [MINSTREL[0], MINSTREL[1], 110],
      [RACE_START[0], RACE_START[1], 140],
    ],
    props: [
      ...P6.props.filter(prop => prop.type !== 'fire'),
      { type: 'fire', x: MINSTREL[0] + 70, y: MINSTREL[1] + 40 },
      { type: 'banner', x: RACE_END[0], y: RACE_END[1] - 80, col: '#3a5a8a' },
      { type: 'banner', x: RACE_END[0], y: RACE_END[1] + 80, col: '#3a5a8a' },
      { type: 'flowers', x: 1700, y: 560, r: 90 },
      { type: 'flowers', x: 900, y: 1000, r: 80 },
    ],
  };
  // Arabia: Rostevan's city in the west, villages along the road, and the meadow before the city
  const ARABIA_PAL = {
    ...Chapters.list[1].REGIONS.hunt.pal,
    wall: '#e8dcc4',
    wallDark: '#c8b08a',
    trimCol: '#b02e36',
    dome: '#efe0c0',
    mood: 'sad',
  };
  const CITY_GATE = [300, 760];
  const ROST = [760, 760];
  const TENT = [1560, 600];
  const DUST = [1780, 760];
  function arabiaSpec(mode) {
    const props = [
      { type: 'building', x: 10, y: 260, w: 220, h: 220, domes: [[120, 370, 70]] },
      { type: 'building', x: 10, y: 940, w: 220, h: 240 },
      { type: 'banner', x: 280, y: 680, col: '#b02e36' },
      { type: 'banner', x: 280, y: 840, col: '#b02e36' },
      { type: 'building', x: 1930, y: 470, w: 130, h: 110 },
      { type: 'building', x: 2120, y: 500, w: 110, h: 100 },
      { type: 'building', x: 1950, y: 920, w: 140, h: 110 },
      { type: 'building', x: 1380, y: 440, w: 120, h: 110 },
      { type: 'building', x: 1360, y: 950, w: 130, h: 110 },
      { type: 'flowers', x: 1000, y: 1000, r: 110 },
      { type: 'flowers', x: 1200, y: 500, r: 90 },
    ];
    if (mode === 'meadow') props.push({ type: 'tent', x: TENT[0], y: TENT[1], col: '#d6a12e' });
    if (mode === 'home') {
      props.push(
        { type: 'banner', x: 1900, y: 690, col: '#d9a441' },
        { type: 'banner', x: 1400, y: 690, col: '#d9a441' },
        { type: 'flowers', x: 600, y: 600, r: 100 },
        { type: 'flowers', x: 600, y: 920, r: 100 },
      );
    }
    return {
      w: 2600,
      h: 1500,
      seed: 711,
      trees: 60,
      spawn: mode === 'meadow' ? [TENT[0] - 60, TENT[1] + 110, Math.PI] : [2480, 760, Math.PI],
      heroLook: mode === 'meadow' ? 'tariel' : mode === 'home' ? 'avtandilKing' : 'avtandil',
      onFoot: mode === 'meadow',
      pal: mode === 'home' ? { ...ARABIA_PAL, mood: 'feast' } : ARABIA_PAL,
      paths: [
        [
          [2600, 760],
          [1800, 760],
          [1000, 760],
          [CITY_GATE[0] - 60, 760],
        ],
      ],
      cliffs: [
        {
          pts: [
            [250, 120],
            [250, 700],
          ],
          w: 26,
          wall: true,
        },
        {
          pts: [
            [250, 820],
            [250, 1400],
          ],
          w: 26,
          wall: true,
        },
      ],
      clear: [
        [ROST[0] + 120, 760, 380],
        [TENT[0], TENT[1] + 40, 150],
        [2050, 760, 200],
        [1500, 760, 220],
        [2480, 760, 130],
        [CITY_GATE[0], 760, 160],
      ],
      groves: [
        [900, 300, 240, 14],
        [900, 1250, 260, 16],
        [2300, 260, 200, 10],
        [2300, 1250, 220, 12],
      ],
      props,
    };
  }
  // India: the road to Tariel's capital in the east, and a fort in the hills to the north
  const INDIA_PAL = { ...Chapters.list[2].REGIONS.garden.pal, mood: 'india' };
  const PALACE = [2240, 760];
  const FORT_GATE = [1300, 430];
  const INDIA = {
    w: 2600,
    h: 1500,
    seed: 721,
    spawn: [140, 800, 0],
    trees: 70,
    heroLook: 'avtandilDevi',
    pal: INDIA_PAL,
    paths: [
      [
        [0, 800],
        [700, 800],
        [1300, 780],
        [2000, 760],
        [PALACE[0], 760],
      ],
      [
        [1300, 780],
        [1300, FORT_GATE[1]],
      ],
    ],
    cliffs: [
      {
        pts: [
          [960, 60],
          [1120, 180],
          [1170, 360],
        ],
        w: 90,
      },
      {
        pts: [
          [1430, 360],
          [1480, 180],
          [1660, 60],
        ],
        w: 90,
      },
    ],
    clear: [
      [140, 800, 170],
      [700, 800, 220],
      [1300, 780, 260],
      [FORT_GATE[0], FORT_GATE[1] + 40, 140],
      [1300, 600, 120],
      [2000, 760, 240],
      [PALACE[0], 760, 220],
    ],
    groves: [
      [500, 300, 220, 14],
      [600, 1250, 240, 14],
      [1900, 1250, 240, 12],
      [1900, 320, 200, 10],
    ],
    props: [
      {
        type: 'building',
        x: 2330,
        y: 520,
        w: 250,
        h: 480,
        domes: [
          [2455, 640, 70],
          [2455, 880, 60],
        ],
      },
      { type: 'banner', x: 2310, y: 690, col: '#1f5e5a' },
      { type: 'banner', x: 2310, y: 830, col: '#1f5e5a' },
      {
        type: 'building',
        x: 1210,
        y: 230,
        w: 180,
        h: 140,
        wall: '#6a5a5a',
        wallDark: '#4a3e3e',
        trim: '#2a2226',
        domes: [[1300, 300, 34]],
      },
      { type: 'banner', x: 1240, y: 395, col: '#4a2a3a' },
      { type: 'banner', x: 1360, y: 395, col: '#4a2a3a' },
      { type: 'pool', x: 1950, y: 560, w: 160, h: 60 },
      { type: 'flowers', x: 1600, y: 1000, r: 110 },
      { type: 'flowers', x: 800, y: 1050, r: 100 },
    ],
  };
  const REGIONS = {
    coast: COAST,
    arabia: arabiaSpec('border'),
    arabiaMeadow: arabiaSpec('meadow'),
    arabiaHome: arabiaSpec('home'),
    india: INDIA,
  };

  /* ---------- duels ---------- */
  /* I-II are the wedding games at Pridon's (invented): bouts with blunted swords, no one is meant to die. III-IV are the
   fort in the hills of India (invented, after 1570). */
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
  const DUELS = [
    {
      num: 'I',
      title: 'The Wedding Games',
      where: "The square before Pridon's palace, Mulghazanzar",
      theme: 'dawn',
      spar: true,
      hero: AVT,
      lesson:
        "Blunted swords, for the bridegroom's honour. Parry the gold glint with {L}, then strike: J high, K low. He yields when beaten.",
      endLine: 'He laughs, and yields, and the square cheers.',
      foe: {
        name: "Pridon's champion",
        look: 'pridonMan',
        hp: 110,
        comp: 85,
        scale: 1.02,
        ai: { ...BASE_AI, aggro: 0.62 },
      },
    },
    {
      num: 'II',
      title: 'A Bout with Pridon',
      where: "The square before Pridon's palace, Mulghazanzar",
      theme: 'dawn',
      spar: true,
      hero: AVT,
      lesson:
        'Pridon himself, who fought beside you at Kajeti. He knows how you fight. Read his guard; parry the gold, dodge the red.',
      endLine: 'Pridon throws down his sword and embraces you.',
      foe: {
        name: 'Pridon',
        look: 'pridon',
        hp: 140,
        comp: 100,
        scale: 1.04,
        ai: {
          ...BASE_AI,
          read: 0.42,
          wind: [0.42, 0.6],
          heavyChance: 0.26,
          combo: 2,
          comboChance: 0.5,
          think: [0.5, 0.85],
          aggro: 0.7,
          switch: 0.4,
          dmg: 12,
          heavyDmg: 24,
          reach: 136,
          speed: 168,
          compRegen: 6,
        },
      },
    },
    {
      num: 'III',
      title: 'The Hill Fort',
      where: 'The gate of a fort in the hills of India',
      theme: 'india',
      bg: 'indiaCity',
      hero: AVT_ARMED,
      lesson:
        'His men hold the gate. Parry with {L}, then strike. When he is beaten, spare him (S) or finish him (F).',
      spareLine: 'He throws down his sword and runs, and does not stop until he is over the hill.',
      finishLine: 'He falls in the gateway. The others look at each other.',
      endLine: 'The gate is open.',
      foe: {
        name: 'One of his men',
        look: 'hillMan',
        hp: 115,
        comp: 85,
        scale: 1.0,
        ai: { ...BASE_AI, read: 0.4, heavyChance: 0.22, combo: 2, aggro: 0.7, dmg: 12 },
      },
    },
    {
      num: 'IV',
      title: 'The Lord of the Hill Fort',
      where: 'The courtyard of the fort',
      theme: 'india',
      bg: 'indiaCity',
      noMercy: true,
      hero: AVT_ARMED,
      lesson:
        'He would not bow to Tariel, and he will not yield to you. Parry the gold; dodge the red.',
      endLine: 'The lord of the hill fort falls. His banner comes down.',
      foe: {
        name: 'The lord of the hill fort',
        look: 'hillLord',
        hp: 175,
        comp: 110,
        scale: 1.08,
        ai: {
          ...BASE_AI,
          read: 0.45,
          wind: [0.42, 0.6],
          heavyChance: 0.3,
          combo: 2,
          comboChance: 0.55,
          think: [0.48, 0.82],
          aggro: 0.74,
          switch: 0.42,
          dmg: 13,
          heavyDmg: 27,
          reach: 140,
          speed: 170,
          compRegen: 6,
        },
      },
    },
  ];

  /* ---------- the verse: a song for the wedding (invented; the minstrels sang, 1440) ---------- */
  const VERSE = {
    title: 'A song for the wedding',
    sub: "A minstrel on the road to Pridon's city has a tune for the wedding but no words. Help him: four long lines, one rhyme.",
    lines: [
      'The lion has found his sun again, whom the dragons held away;',
      'the rose that froze in Kajeti blooms warm and red today;',
    ],
    slots: [
      {
        options: [
          'the road was long, the sea was wide, and now we want our meat;',
          'let harp and lute sound night and day, let gold be thrown in play,',
          'the horses ran into the glen, and Pridon was surprised;',
        ],
        correct: 1,
      },
      {
        options: [
          'and weep no more, who wept for them: their grief has passed away.',
          'and then we all went home to bed, and nobody was hurt.',
          'the cups are full, the bread is good, I think that it is May.',
        ],
        correct: 0,
      },
    ],
    reward: 'He sang it at the wedding, and no one knew the words were yours. (+15 max health)',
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
      const gap = i === 0 ? gap0 : 52;
      World.follow(n, i, lead, gap, 380, dt);
    });
  }
  function ledgerPages(L, head) {
    const pages = [];
    for (let i = 0; i < L.length; i += 4) {
      pages.push((i === 0 ? head + '\n' : '') + L.slice(i, i + 4).join('\n'));
    }
    return pages.length ? pages : [head + '\nEmpty.'];
  }

  /* ---------- the King of the Seas (stanzas 1404-1425) ---------- */
  function* sceneIntro() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Music.set('court');
    });
    yield card(
      [
        {
          small: "Tiger's Skin",
          title: 'Epilogue: Three Weddings',
          sub: "After Shota Rustaveli's The Knight in the Panther's Skin",
        },
      ],
      null,
    );
    yield card(
      [
        'From Kajeti, Tariel sent a messenger to the King of the Seas: "I, Tariel, am coming, with my sun whom I have won back. All my good came to me from your city: there Patman freed her, and was a mother and a sister to her. What can I give you for that?"',
        '"I give you the kingdom of the Kajis outright. Send your men to hold the castle. I am in haste and cannot come to you, so come out and meet me on the way. And tell Usen to bring Patman: who would she rather see than the one she saved?"',
        'The King of the Seas gave thanks to God, loaded his baggage, and set out with Patman. In ten days they met.',
      ],
      'kajetiDawn',
    );
    yield act(() => {
      Stage.open('seaCamp', [
        { id: 'kos', name: 'The King of the Seas', look: 'kingOfSeas', x: 1460, facing: -1 },
        { id: 'pat', name: 'Patman', look: 'patman', x: 1600, facing: -1 },
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 560, facing: 1 },
        { id: 'tar', name: 'Tariel', look: 'tariel', x: 440, facing: 1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 300, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: 180, facing: 1 },
      ]);
    });
    yield fade(0, 1);
    yield act(() => {
      Stage.actor('kos').walkTo = 880;
      Stage.actor('pat').walkTo = 1010;
    });
    yield wait(2.2);
    yield narrate(
      'A host of men rode with him. The three dismounted, and the king kissed them humbly. When he saw the lady, he could not take his eyes off her.',
    );
    yield act(() => {
      Stage.actor('pat').walkTo = 660;
      Stage.actor('nes').walkTo = 600;
    });
    yield wait(1.4);
    yield act(() => {
      Stage.actor('pat').base = 'heart';
      Stage.actor('nes').base = 'heart';
    });
    yield narrate(
      'Patman burned at the sight of her. She embraced her, and kissed her hands, her feet, her face.',
    );
    yield say(
      'Patman',
      'O God, I will serve you all my days: my darkness is made light. Evil is short, and your goodness has no end.',
    );
    yield say(
      'Nestan-Darejan',
      'God has lit my torn and faded heart again. I was waning, and now I am full. The sun has shone on me, and I am a rose that has thawed.',
    );
    yield act(() => {
      Stage.actor('pat').base = 'stand';
      Stage.actor('nes').base = 'stand';
      Music.set('feast');
    });
    yield narrate(
      'There, on the shore, the King of the Seas made them a great wedding. For seven days he would not let them go. Gold coins were thrown down so thick that they trod them flat, like a bridge.',
    );
    yield narrate(
      'He gave Tariel a crown cut from a single yellow jacinth, and a throne of red gold; to Nestan, a mantle sewn with rubies; to Avtandil and Pridon, each a horse, a saddle, and a coat that shed rare rays.',
    );
    const choice = yield choose('Avtandil', 'The King of the Seas is waiting for your thanks.', [
      '"What thanks can we give? May your kingdom prosper."',
      '"We came to Kajeti because your city showed us the way. The gift is the other way round."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'What thanks can we give you, king? May your kingdom prosper for ever.'
        : 'We only found Kajeti because your city showed us the way, king. The gift should be going the other way.',
    );
    yield say(
      'The King of the Seas',
      'Lion, slayer of those who cannot even look at you: what can I give you that is like you? When you are gone, what use will anything be to me?',
    );
    yield say(
      'Tariel',
      'Patman, I take you as my sister. My debt to you can never be paid. Whatever treasure I brought out of Kajeti is yours. Take it; I am not selling it to you.',
    );
    yield say(
      'Patman',
      'O king, parting from you burns me already. When you are gone, what will I do? Happy are those who are near you.',
    );
    yield say(
      'Tariel',
      'Be our father, king. We ask only one thing more: a ship. It is time; we must go.',
    );
    yield say(
      'The King of the Seas',
      'I would make myself the ground under your feet. Since you are in haste, what can I say? Go, and may your arm guide you.',
    );
    yield ledger(
      'deed',
      'Saw Patman meet the one she saved. Tariel took her as his sister and gave her the treasure of Kajeti.',
    );
    yield fade(1, 1);
    yield act(() => Stage.close());
    yield prepareRegion('coast');
    yield card(
      [
        "Those who were left behind wept, and tore their hair and beards. Patman's tears ran into the sea and made it deeper.",
        'The three sworn brothers crossed the sea together, and swore again what they had sworn before. They sang and laughed: they had earned it.',
        'From the far shore they sent a messenger ahead to Asmat, and to the families of Pridon\'s men who had fought at Kajeti: "He is coming, rising like the sun. We who were frozen will freeze no more."',
        "They set Nestan in a litter, and rode along the coast toward Pridon's city. They played like children on the way: the passing of their sorrows made them glad.",
      ],
      'seaOpen',
    );
    yield act(() => {
      Story.flag('introDone');
      Story.enterRegion('coast');
    });
    yield fade(0, 1);
    yield narrate(
      "The coast of Nuradin's land. Pridon's city is to the east. WASD or the arrow keys; Shift to gallop; E to talk.",
    );
  }

  /* ---------- the race on the shore (invented: they played like children on the road, 1426) ---------- */
  const RACE_WAY = [
    [740, 785],
    [1100, 790],
    [1600, 770],
    [RACE_END[0] + 70, 760],
  ];
  // map pixels a second; in 3D the hero can spur his horse, and then so do they
  const RACE_PACE = { pridon: 286, tariel: 274 };
  const RACE_SPURRED = 1.26;
  let raceWinner = null;
  function* sceneRace() {
    yield act(() => {
      Story.flag('raceOffered');
      Music.set('feast');
    });
    yield say(
      'Pridon',
      "Brother! My city is just ahead. The first to ride between my banners by the road takes the other's horse. Tariel, are you in?",
    );
    yield say(
      'Tariel',
      'I am in. Avtandil, do not let him win; he will never stop talking about it.',
    );
    const choice = yield choose('Avtandil', 'Race them to the banners?', [
      '"Lead on. Mind the ford."',
      '"Not today. Let the horses rest."',
    ]);
    if (choice === 1) {
      yield say('Avtandil', 'Not today, brothers. Let the horses rest.');
      yield say('Pridon', 'Then I win by default! Come on, then, at a walk.');
      yield act(() => {
        Story.flag('raceDone');
        Story.flag('raceSkipped');
      });
      return;
    }
    yield say('Avtandil', 'Lead on. Mind the ford.');
    yield act(() => {
      const player = World.player;
      player.x = RACE_START[0];
      player.y = RACE_START[1];
      player.ang = 0;
      player.vx = player.vy = 0;
      const pr = World.npc('pridon');
      const ta = World.npc('tariel');
      pr.x = RACE_START[0];
      pr.y = RACE_START[1] - 60;
      pr.ang = 0;
      pr.wi = 0;
      ta.x = RACE_START[0];
      ta.y = RACE_START[1] + 60;
      ta.ang = 0;
      ta.wi = 0;
      const ns = World.npc('nestan');
      if (ns) {
        ns.x = RACE_START[0] - 160;
        ns.y = RACE_START[1] + 40;
      }
      World.snapCam();
      raceWinner = null;
      raceUpdate.t = null;
    });
    yield narrate(
      View3D.isOn
        ? "Between Pridon's banners, by the road. Cross the river at the ford. Hold Shift to gallop, and press F to spur. Ready..."
        : "Between Pridon's banners, by the road. Cross the river at the ford. Hold Shift to gallop. Ready...",
    );
    yield act(() => {
      Story.flag('racing');
      sfx('warn');
    });
  }
  function raceUpdate() {
    const dt = Math.min(0.05, World.t - (raceUpdate.t || World.t));
    raceUpdate.t = World.t;
    for (const [id, pace] of Object.entries(RACE_PACE)) {
      const n = World.npc(id);
      if (!n || n.wi == null || n.wi >= RACE_WAY.length) continue;
      const w = RACE_WAY[n.wi];
      const speed = View3D.isOn ? pace * RACE_SPURRED : pace;
      if (World.moveToward(n, w[0], w[1], speed, dt)) n.wi++;
      if (n.x >= RACE_END[0] && !raceWinner) raceWinner = id;
    }
    if (
      !raceWinner &&
      World.player.x >= RACE_END[0] &&
      Math.abs(World.player.y - RACE_END[1]) < 90
    ) {
      raceWinner = 'you';
    }
  }
  function* sceneRaceEnd() {
    const won = raceWinner === 'you';
    yield act(() => {
      Story.flag('raceDone');
      delete Story.state.flags.racing;
      for (const id of ['pridon', 'tariel']) {
        const n = World.npc(id);
        if (n) {
          n.wi = null;
          n.moving = false;
        }
      }
      if (won) {
        Story.flag('raceWon');
        Story.state.maxHp += 5;
      }
    });
    if (won) {
      yield say(
        'Pridon',
        'Ha! Between the banners by a head! Take my horse, then; I have more. Tariel, you were no help at all.',
      );
      yield say('Tariel', 'I was enjoying the view.');
      yield ledger(
        'deed',
        "Beat Pridon and Tariel in a race along the shore to Pridon's banners. (+5 max health)",
      );
    } else {
      yield say(
        raceWinner === 'pridon' ? 'Pridon' : 'Tariel',
        raceWinner === 'pridon'
          ? 'Mine! The sea air suits me. Keep your horse, brother; I only wanted to win.'
          : 'Pridon, you are slow. Avtandil, you are slower. Asmat will hear of this.',
      );
      yield ledger(
        'deed',
        `Raced Pridon and Tariel along the shore. ${raceWinner === 'pridon' ? 'Pridon' : 'Tariel'} won.`,
      );
    }
    yield narrate("Ride on to the gate of Pridon's city, in the east.");
  }
  function* sceneMinstrel() {
    if (Story.has('verseDone')) {
      yield say(
        'A minstrel',
        'They will be singing it in the square tonight. And I will say I wrote it.',
      );
      return;
    }
    yield say(
      'A minstrel',
      'Knights! You are with the bridegroom? Then help me. I have the tune for his wedding, and the first two lines, and nothing after.',
    );
    yield shairi(VERSE);
    yield act(() => {
      Story.state.maxHp += 15;
      Story.flag('verseDone');
    });
    yield ledger(
      'deed',
      "Helped a minstrel finish a song for Tariel and Nestan's wedding. (+15 max health)",
    );
  }

  /* ---------- Asmat, and Pridon's city (stanzas 1426-1438) ---------- */
  function* sceneGate() {
    yield act(() => Story.flag('atGate'));
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('steppe', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 240, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: 120, facing: 1 },
        { id: 'tar', name: 'Tariel', look: 'tariel', x: 380, facing: 1 },
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 520, facing: 1 },
        { id: 'asm', name: 'Asmat', look: 'asmat', x: 1500, facing: -1 },
        { id: 'm1', name: 'A magnate', look: 'magnate', x: 1640, facing: -1 },
        { id: 'm2', name: 'A magnate', look: 'magnate', x: 1760, facing: -1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield narrate(
      "They came to the land of the hero Nuradin. All Pridon's nobles came out to meet them with singing, and with them came Asmat, full of joy. Her wounds no longer showed.",
    );
    yield act(() => {
      Stage.actor('asm').walkTo = 580;
      Stage.actor('nes').walkTo = 540;
      Stage.actor('m1').walkTo = 900;
      Stage.actor('m2').walkTo = 1020;
    });
    yield wait(2.2);
    yield act(() => {
      Stage.actor('asm').base = 'heart';
      Stage.actor('nes').base = 'heart';
    });
    yield narrate(
      'Asmat clung to Nestan-Darejan so that an axe could not have parted them. Her long service was ended.',
    );
    yield say(
      'Nestan-Darejan',
      'My own, I have filled you with grief too. Now God has been kind to us. How can I ever repay a heart like yours?',
    );
    yield say(
      'Asmat',
      'Thanks be to God: I have seen the roses thawed. When I see you happy, even death would feel like life. There is nothing better than a lord and a servant who love each other.',
    );
    yield act(() => {
      Stage.actor('asm').base = 'stand';
      Stage.actor('nes').base = 'stand';
      Stage.actor('m1').base = 'kneel';
      Stage.actor('m2').base = 'kneel';
    });
    yield say(
      'A magnate',
      'God has made us glad; blessed be he. He has shown us your face. The one who gave the wound has healed it.',
    );
    yield act(() => {
      Stage.actor('m1').base = 'stand';
      Stage.actor('m2').base = 'stand';
      Stage.actor('tar').base = 'grief';
      Music.set('sad');
    });
    yield say(
      'Tariel',
      'For our sake your brothers gave their lives at Kajeti. Their death is bitter to me. But they have found a joy that is no dream; their glory is increased a hundredfold.',
    );
    yield narrate(
      'He wept softly as he said it, and everyone who had lost someone wept with him. Then they fell silent.',
    );
    yield say(
      'A magnate',
      'Who is worth such tears from you? To die for you is better than to walk the earth. You are like the sun: those who look on you should be glad.',
    );
    yield say(
      'Pridon',
      'Do not make yourself bitter, king. God will give you a thousand joys for this one grief.',
    );
    const choice = yield choose('Avtandil', 'Tariel is still weeping.', [
      '"The lost lion has found his sun. Let us weep no more."',
      '"They died for her. Let her see them honoured."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'Brother, the lost lion has found the sun that vanished. We will not weep any longer for what is done; we will not dig canals with our eyes.',
      );
    } else {
      yield say(
        'Avtandil',
        'They died so she could stand here. Let her see them honoured, brother, and let their families be rich. Then let us smile.',
      );
    }
    yield act(() => {
      Stage.actor('tar').base = 'stand';
      Music.set('feast');
    });
    yield ledger(
      'deed',
      "Saw Asmat meet Nestan again. Tariel mourned Pridon's men who died at Kajeti.",
    );
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield card(
      [
        'They rode on into the great city of Mulghazanzar. Trumpets and drums sounded; the merchants left their stalls, and the whole bazaar came running. The guards with weapons in their hands could hardly hold back the crowd, who begged only to look at them.',
        "At Pridon's palace slaves with golden belts came out to meet them, and they walked on cloth of gold. Gold was thrown over their heads, and the crowd picked it up in heaps.",
      ],
      'pridonHall',
    );
    yield* sceneWedding();
  }

  /* ---------- Tariel and Nestan's wedding, and the games (stanzas 1439-1444) ---------- */
  function* sceneWedding() {
    yield act(() => {
      Stage.open('pridonHall', [
        { id: 'tar', name: 'Tariel', look: 'tarielKing', x: 600, facing: 1 },
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 700, facing: -1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 340, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: 960, facing: -1 },
        { id: 'asm', name: 'Asmat', look: 'asmat', x: 1080, facing: -1 },
        { id: 'min', name: 'A minstrel', look: 'minstrel', x: 160, facing: 1 },
      ]);
      Music.set('feast');
    });
    yield fade(0, 0.8);
    yield narrate(
      'Pridon set a throne of white and coral for the bride and groom, sprinkled with red and yellow gems, and one of yellow and black for Avtandil. The minstrels came out, and the wedding began.',
    );
    if (Story.has('verseDone')) {
      yield narrate(
        'One minstrel sang a new song about a rose that froze in Kajeti. Avtandil kept his face straight.',
      );
    }
    yield narrate(
      'Pridon brought out gifts beyond price: nine pearls as big as goose eggs, and a gem so bright that a painter could have worked by its light at night. To each a necklace of whole jacinths; and to Avtandil a tray of plump pearls so heavy it could hardly be held.',
    );
    yield act(() => {
      Stage.actor('nes').base = 'heart';
      Stage.actor('tar').base = 'heart';
    });
    yield narrate(
      'A smile, a glimpse of her teeth, made Nestan-Darejan more beautiful still. A youth and a maiden worthy of each other had found each other.',
    );
    yield act(() => {
      Stage.actor('nes').base = 'stand';
      Stage.actor('tar').base = 'stand';
    });
    yield say(
      'Pridon',
      'Eight days, brothers! Eight days of feasting, and tomorrow my knights hold games in the square for the bridegroom. Avtandil, they all want to try their swords on the man who took the west gate.',
    );
    const choice = yield choose('Avtandil', "Pridon's knights are waiting in the square.", [
      '"Then let them come."',
      '"Only with blunted swords. I am a guest."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'Then let them come, one after another.'
        : 'With blunted swords, then. I am your guest, and I would like to stay one.',
    );
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield card(
      [
        'In the square the crowd stood packed to the rooftops. Tariel sat with his bride under an awning, and laughed to see Avtandil take off his coat.',
      ],
      'pridonHall',
    );
    yield duel(0, { maxHp: avtHp() });
    yield card(
      [
        'Then Pridon came down from his seat himself, calling for a sword. "I have fought beside him. Now I want to fight against him, once, while no one is dying."',
      ],
      'pridonHall',
    );
    yield duel(1, { maxHp: avtHp() });
    yield act(() => {
      Story.flag('wed1');
      Kit.give('goldHilt');
    });
    yield ledger(
      'deed',
      "Fought in the wedding games at Pridon's, and beat his champion and Pridon himself. Pridon gave you his own gold-hilted sabre for it (wear it from the gear screen, I).",
    );
    yield* sceneOffer();
  }

  /* ---------- Tariel will not be refused (stanzas 1445-1467) ---------- */
  function* sceneOffer() {
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open('pridonHall', [
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 300, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: 560, facing: -1 },
        { id: 'tar', name: 'Tariel', look: 'tarielKing', x: 1500, facing: -1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.6);
    yield narrate(
      'One day Tariel spoke to Pridon from his heart, and sent him to Avtandil with a message.',
    );
    yield say(
      'Pridon',
      'Tariel says: "Brother, what can repay the grief you have seen for my sake? Tell me what you want. I choose to go with you to Arabia. We will bring the gentle round with words and the warlike with swords. If you are not joined to your wife, I will be no husband to mine."',
    );
    yield narrate('Avtandil laughed, and the laugh became him.');
    const choice = yield choose('Avtandil', 'What answer will you send Tariel?', [
      '"I need no helper. My sun sits on her throne; no one wrongs her."',
      '"Tell him: let me see him on his throne in India first."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        "What do I need a helper for? No wound hurts me. The Kajis do not hold my sun: she sits on her throne by God's will, honoured and proud, and no one wrongs her. When heaven wills it, I will have my joy. Until then, all my running about is in vain.",
      );
    } else {
      yield say(
        'Avtandil',
        'Tell him I was born to be his servant. What I want is to see him powerful in India, on his throne, with his sun beside him and no enemy left in sight. When that is done, I will go to Arabia, and she will put out this fire when she wills.',
      );
    }
    yield say(
      'Avtandil',
      'And tell him: in this, my sword does not cut, and my tongue is not broad enough. Better to wait for what heaven will do. I hate flattery; that is all I want from him.',
    );
    yield act(() => {
      Stage.actor('pri').walkTo = 1200;
    });
    yield wait(1.6);
    yield act(() => {
      Stage.actor('pri').walkTo = 560;
      Stage.actor('tar').walkTo = 900;
    });
    yield wait(1.8);
    yield say(
      'Pridon',
      "He says: \"That I will not do. As he found the one I live for, so he will see a brother's valour used for him. I will see his foster-father: I suspect I killed many of his servants, so I will beg his pardon. Tell him to send me no more messages. Tomorrow I set out; I am done with the word 'if'.\"",
    );
    yield narrate(
      'It hurt Avtandil. The smoke and the glow burned his heart again: so much respect is owed to kings, and so much devotion is owed by knights.',
    );
    yield act(() => {
      Stage.actor('avt').walkTo = 820;
    });
    yield wait(1.4);
    yield act(() => {
      Stage.actor('avt').base = 'kneel';
      Music.set('sad');
    });
    yield narrate('He went to Tariel, knelt, and kissed his feet.');
    const k = yield choose('Avtandil', 'Plead with him.', [
      '"I have sinned against Rostevan enough this year. Do not make me break faith again."',
      '"If she is angry, she will send me no word, and I will waste away for a sight of her."',
    ]);
    if (k === 0) {
      yield say(
        'Avtandil',
        'What I sinned against Rostevan this year is enough. Do not make me break faith with him again. How could I lift my hand against the man who went pale for my sake? How can the servant draw his sword on his master?',
      );
    } else {
      yield say(
        'Avtandil',
        'Such a deed would set my beloved against me. If she is angry, she will send me no news, and I will waste away for a sight of her. No man of flesh can make her forgive me.',
      );
    }
    yield act(() => {
      Stage.actor('avt').base = 'stand';
      Stage.actor('tar').base = 'gesture';
      Music.set('court');
    });
    yield narrate('Tariel laughed, took his hand, and raised him to his feet.');
    yield say(
      'Tariel',
      'Your help has done me every good. Now it is better that you rejoice in my joy, and I in yours. I hate too much fear and ceremony in a friend. If a man is a true friend, let him come to me; if not, we are better apart.',
    );
    yield say(
      'Tariel',
      "I know your beloved's heart. My coming will not displease her. I will say to the king only this, humbly: let him give you his daughter of his own free will. The end of love is union; why should you two fade apart?",
    );
    yield act(() => (Stage.actor('tar').base = 'stand'));
    yield narrate(
      'When Avtandil saw that nothing would stop him, he did not argue any more, and gave his consent. Pridon chose men to ride with them, and went with them himself.',
    );
    yield ledger(
      'deed',
      `Begged Tariel not to make you break faith with Rostevan. He would not be refused. ${k === 0 ? 'You did not draw your sword on your master.' : "You feared Tinatin's anger more than any sword."}`,
    );
    yield act(() => Story.flag('offerDone'));
    yield* sceneHunt();
  }

  /* ---------- the road to the caves (stanzas 1468-1478) ---------- */
  function* sceneHunt() {
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield card(
      [
        "They set out from Pridon's country, the sun-faced maiden among them, her raven hair coiled by her crystal brow. She rode in a litter; they hunted as they went, and made blood flow.",
        'Many days they rode, merry, talking wisely, across great plains that no one owned, until they came near the rocks where Tariel had lived in his madness.',
      ],
      'cavePlain',
    );
    const hunt = yield mini(
      makeArchery({
        bg: 'cavePlain',
        title: 'The Chase on the Road',
        sub: 'Lead the running beasts: aim ahead of them. Tariel hunts beside you, laughing this time.',
        kinds: ['deer', 'deer', 'goat', 'hare', 'eagle'],
        every: [1.0, 1.9],
        max: 3,
        time: 45,
        rival: { name: 'Tariel', every: [2.4, 4.0], acc: 0.74 },
        hitWord: 'A clean shot!',
        endText: result =>
          result.hits > result.rival
            ? `You took ${result.hits}, Tariel ${result.rival}. "Asmat will have plenty to smoke," he says.`
            : result.hits === result.rival
              ? `You took ${result.hits} each. "Even again," says Tariel. "As it should be."`
              : `Tariel took ${result.rival}, you ${result.hits}. "A bridegroom's eye," says Pridon. "He sees nothing but her."`,
      }),
    );
    yield ledger(
      'deed',
      `Hunted on the road with Tariel and Pridon: you took ${hunt.hits}, Tariel took ${hunt.rival}.`,
    );
    yield act(() => Story.flag('huntDone'));
    yield* sceneCave();
  }
  function* sceneCave() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Stage.open('caveDusk', [
        { id: 'asm', name: 'Asmat', look: 'asmat', x: 640, facing: -1 },
        { id: 'tar', name: 'Tariel', look: 'tariel', x: 860, facing: -1 },
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 980, facing: -1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 380, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: 240, facing: 1 },
      ]);
      Music.set('calm');
    });
    yield fade(0, 0.8);
    yield say(
      'Tariel',
      'Today I will be your host. We will go where I lived when I was mad. Asmat has smoked meat for us, and afterwards I will show you a treasure you will praise.',
    );
    yield narrate(
      'They dismounted at the cave in the great rocks. Asmat had venison, and carved it for the guests. They were merry, and joked about everything that had happened, and thanked God for turning their days of grief to joy.',
    );
    const choice = yield choose('Avtandil', 'Asmat hands you a cup.', [
      '"To Asmat, who never stopped weeping."',
      '"To the cave. May no one ever have to live in it again."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'To Asmat, who never stopped weeping, and never stopped serving.'
        : 'To this cave. May no one ever have to live in it again.',
    );
    yield say(
      'Asmat',
      choice === 0
        ? 'I have stopped now, knight. You may drink to something else.'
        : 'I will keep it swept, all the same. Just in case.',
    );
    yield fade(1, 0.6);
    yield act(() => {
      Stage.close();
      Stage.open('treasury', [
        { id: 'tar', name: 'Tariel', look: 'tariel', x: 560, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: 820, facing: -1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 340, facing: 1 },
      ]);
    });
    yield fade(0, 0.6);
    yield narrate(
      "They explored the hollow hill, playing like boys, and found the treasures Tariel had sealed up, uncounted by anyone. He gave fair gifts to everyone, and made every man of Pridon's rich; and still the treasure looked untouched.",
    );
    yield say(
      'Tariel',
      'Pridon, it will be hard for me to pay what I owe you. But they say a man who does good never loses in the end. All the treasure that lies here is yours. Take it away; it belongs to you.',
    );
    yield act(() => (Stage.actor('pri').base = 'kneel'));
    yield say(
      'Pridon',
      'O king, why do you think me such a fool? To you every enemy is like straw, however thick a cudgel he is. My joy lasts only as long as I can look at you.',
    );
    yield act(() => (Stage.actor('pri').base = 'stand'));
    yield narrate(
      'Pridon sent men back for camels to carry it all home. Then they set out on the road to Arabia, and Avtandil was a waning moon, longing to be joined to his sun.',
    );
    yield ledger(
      'deed',
      "Feasted in the cave where Tariel lived in his madness. Tariel gave Pridon the devis' treasure.",
    );
    yield act(() => Story.flag('caveDone'));
    yield fade(1, 1);
    yield act(() => Stage.close());
    yield prepareRegion('arabia');
    yield card(
      [
        'After many days they came to the borders of Arabia. They saw village after village, castle after castle; and the people in them were all dressed in blue and green, weeping for Avtandil.',
        'Tariel sent a man ahead to King Rostevan: "I, the King of India, come to your court full of longing. Before, when I passed through your land, you were angry; you tried to capture me, and I killed many of your servants. Forgive me that, and let your anger be enough. I bring no gifts, as Pridon can tell you. The only gift I bring you is your Avtandil."',
      ],
      'road',
    );
    yield act(() => {
      Story.flag('atArabia');
      Story.enterRegion('arabia');
    });
    yield fade(0, 1);
    yield narrate("Arabia. Rostevan's city lies to the west, beyond the meadow.");
  }

  /* ---------- Arabia (stanzas 1479-1524) ---------- */
  function* sceneDust() {
    yield act(() => {
      Story.flag('sawDust');
      Music.set('tense');
      const player = World.player;
      player.vx = player.vy = 0;
    });
    yield prepareRegion('arabiaMeadow');
    yield narrate(
      "When the messenger came to the king, no tongue could tell how they rejoiced. Three rays were added to the light on Tinatin's cheeks. The kettledrums beat; the knights ran for their horses. The king mounted, and his whole army with him, and rode out to meet them.",
    );
    yield say(
      'Avtandil',
      'Brother, do you see the dust over the plain? My heart is fevered. That is my foster-father, coming to meet you. I cannot go to him. No living man was ever so ashamed.',
    );
    yield say(
      'Tariel',
      "You do well to honour your lord. Stay here; do not come. I will go alone, and tell the king why you are hiding. With God's help, I will soon join you to your sun.",
    );
    yield fade(1, 0.8);
    yield act(() => {
      Story.enterRegion('arabiaMeadow');
      World.grace = 3;
    });
    yield fade(0, 0.8);
    yield narrate(
      'A little tent was put up, and Avtandil stayed in it, with Nestan-Darejan. Now go as Tariel across the field to King Rostevan, on foot, openly. Pridon walks with you.',
    );
  }
  function* sceneKneel() {
    yield act(() => {
      Story.flag('metRostevan');
      Music.set('court');
    });
    yield fade(1, 0.6);
    yield act(() => {
      Stage.open('meadowHost', [
        { id: 'tar', name: 'Tariel', look: 'tariel', x: 420, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: 260, facing: 1 },
        { id: 'ros', name: 'Rostevan', look: 'rostevan', x: 980, facing: -1 },
        { id: 's1', name: "One of Rostevan's men", look: 'arabSoldier', x: 1130, facing: -1 },
        { id: 's2', name: "One of Rostevan's men", look: 'arabSoldier', x: 1230, facing: -1 },
      ]);
    });
    yield fade(0, 0.6);
    yield act(() => {
      Stage.actor('tar').walkTo = 760;
    });
    yield wait(1.6);
    yield act(() => {
      Stage.actor('ros').base = 'kneel';
    });
    yield narrate(
      'Rostevan dismounted and bowed to him as to a father; Tariel bowed too, and went to embrace him. The king kissed his neck, and marvelled at his beauty and the strength of his arms.',
    );
    yield act(() => {
      Stage.actor('ros').base = 'stand';
    });
    yield say(
      'Rostevan',
      'You are the sun. When you are gone, day turns to night. But where is Avtandil? Why does he not come?',
    );
    yield say(
      'Tariel',
      'Do you wonder that you do not see him? Come, king, let us sit down on this green meadow. I will tell you why I could not bring him to you. I have a favour to ask.',
    );
    yield narrate(
      "The kings sat down; the army stood around them. A smile brighter than a lamp passed over Tariel's face.",
    );
    yield say(
      'Tariel',
      'I am not worthy to speak of this, but I have come to beg. And the one who begs with me is my light: Avtandil. He gave me the balm I needed, and forgot that his own grief was as great as mine.',
    );
    const choice = yield choose('Tariel', 'Ask the king.', [
      '"Your children love each other. Give your daughter to him."',
      '"He has been burned long enough. Let them burn no longer."',
    ]);
    yield say(
      'Tariel',
      choice === 0
        ? 'Your children love each other: she loves him, and he loves her. On my knees I beg you: give your daughter to that strong-armed, stout-hearted man.'
        : 'He has burned long enough, and so has she. On my knees I beg you: let them burn no longer. Give your daughter to him.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'kneel';
    });
    yield narrate(
      'He drew out his kerchief, tied it round his neck like a man who gives himself up, and knelt like a pupil before his teacher. Everyone who saw it was amazed.',
    );
    yield act(() => {
      Stage.actor('ros').walkTo = 1120;
    });
    yield wait(1.0);
    yield act(() => {
      Stage.actor('ros').base = 'kneel';
    });
    yield narrate(
      'The king was dismayed. He drew back a long way, and threw himself down on the ground.',
    );
    yield say(
      'Rostevan',
      'O king, all my joy is blown away to see you abase yourself so. How could any man refuse you anything? I would not grudge you my daughter if you asked for her as a slave.',
    );
    yield say(
      'Rostevan',
      'I could not find a better son-in-law than Avtandil. I have given her my kingdom already. The rose blooms again. If I did not love him, why did I long for him so? God, you are my witness.',
    );
    yield act(() => {
      Stage.actor('ros').walkTo = 980;
      Stage.actor('ros').base = 'stand';
      Stage.actor('tar').base = 'stand';
    });
    yield narrate(
      'Tariel bowed to the ground, and the king bowed to him, and they thanked each other.',
    );
    yield ledger(
      'deed',
      "As Tariel: knelt to King Rostevan with a kerchief round your neck, and asked for Tinatin's hand for Avtandil. He gave it gladly.",
    );
    yield act(() => Story.flag('knelt'));
    yield* sceneBride();
  }
  function* sceneBride() {
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open('meadowHost', [
        { id: 'ros', name: 'Rostevan', look: 'rostevan', x: 1000, facing: -1 },
        { id: 'tar', name: 'Tariel', look: 'tariel', x: 1140, facing: -1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandil', x: -80, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: -200, facing: 1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield narrate(
      'Pridon mounted and galloped to Avtandil with the news, and brought him back. But Avtandil was ashamed before the king, and his light was dim.',
    );
    yield act(() => {
      Stage.actor('avt').walkTo = 640;
      Stage.actor('pri').walkTo = 440;
    });
    yield wait(2.4);
    yield act(() => {
      Stage.actor('avt').base = 'grief';
    });
    yield narrate(
      'He dismounted, and hid his face in a kerchief. The sun was behind a cloud; the rose had gone cold. But nothing could hide his beauty.',
    );
    yield act(() => {
      Stage.actor('ros').walkTo = 760;
    });
    yield wait(1.2);
    yield act(() => {
      Stage.actor('avt').base = 'kneel';
    });
    yield say(
      'Rostevan',
      'Get up! Do not be ashamed. You have shown your prowess, and you are loyal to me. Why should you be ashamed before me?',
    );
    yield act(() => {
      Stage.actor('avt').base = 'heart';
      Stage.actor('ros').base = 'heart';
    });
    yield say(
      'Rostevan',
      'You have put out my fire, though you came to me late, like water. Tomorrow, lion, I will join you to the sun. Come to her quickly.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'stand';
      Stage.actor('ros').base = 'stand';
    });
    const choice = yield choose('Avtandil', 'The king is holding your hands.', [
      '"Why do you not go and meet the other sun, king?"',
      '"Forgive me for going without your leave."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'King, I wonder that you talk of anything else. Why do you not go to meet the sun who came with us? Go and greet her gladly, and lead her to your house.',
      );
    } else {
      yield say(
        'Avtandil',
        'Forgive me, king, for going without your leave. I could not break my oath to him.',
      );
      yield say(
        'Rostevan',
        'You kept your word to him and your faith with me. What is there to forgive? Now, where is this sun of his?',
      );
    }
    yield fade(1, 0.8);
    yield act(() => Stage.close());
    yield card(
      [
        'They mounted and rode to meet the lady. The king dismounted far off and greeted her, and the lightning of her cheeks blinded him. She kissed him from her litter, and he began to praise her, and quite lost his wits.',
        '"O sun, how shall I praise you? I will not look at roses and violets any more." All who saw her marvelled; wherever she appeared, crowds came running.',
      ],
      'meadowHost',
    );
    yield* sceneWedding2();
  }
  function* sceneWedding2() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Stage.open('hall', [
        { id: 'tin', name: 'Tinatin', look: 'tinatin', x: 760, facing: -1 },
        { id: 'ros', name: 'Rostevan', look: 'rostevan', x: 940, facing: -1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandilCourt', x: 220, facing: 1 },
        { id: 'tar', name: 'Tariel', look: 'tariel', x: 380, facing: 1 },
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 480, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: 100, facing: 1 },
      ]);
      Music.set('feast');
    });
    yield fade(0, 1);
    yield narrate(
      "They came to the king's palace, and saw Tinatin, who brings woe to all who look on her. The purple became her, and the sceptre and the crown.",
    );
    yield act(() => {
      Stage.actor('tar').walkTo = 560;
      Stage.actor('nes').walkTo = 640;
    });
    yield wait(1.4);
    yield narrate(
      'Tariel and his wife greeted the maiden humbly. They kissed, and talked sweetly, and lit up the hall.',
    );
    yield say('Tinatin', 'Come up and sit on the throne with me.');
    yield say(
      'Tariel',
      'Sit there yourself: the Judge on high wills it. Today, more than any day, the throne becomes you. And I will set the lion of lions beside you, the sun of suns.',
    );
    yield act(() => {
      Stage.actor('tar').walkTo = 400;
      Stage.actor('nes').walkTo = 480;
      Stage.actor('avt').walkTo = 660;
    });
    yield wait(2.2);
    yield narrate(
      'Tariel and the king took Avtandil by the hand and seated him beside her, for whose sake he had nearly died. Do not think any lovers were ever like them, not even Ramin and Vis.',
    );
    yield narrate(
      'The maiden was shy to have him beside her. Her colour paled; her heart trembled.',
    );
    yield say(
      'Rostevan',
      'Child, why are you so shy before me? The wise say that love, in its end, does not fail. Children, God give you a thousand years, and joy, and glory. May my fate be to have the earth heaped over me by your hands.',
    );
    yield say('Tinatin', 'You came back.');
    const choice = yield choose('Avtandil', 'She is looking at you at last.', [
      '"I said I would. I keep my word."',
      '"I never left. Only my body went."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'I said I would, if I lived. I have kept every word I gave you.'
        : 'Only my body went away, my sun. The rest of me never left this hall.',
    );
    yield narrate(
      'Then the king commanded the army to bow to Avtandil: "This is your king. Such is God\'s will. From today he has my throne." The soldiers and the nobles bowed down.',
    );
    yield say(
      'Tariel',
      'You are joined at last; the fire does not burn you any more. Your husband is my brother, and I want you to be my sister. I will bring to nothing anyone who is false to you.',
    );
    yield ledger(
      'deed',
      'Married Tinatin. Rostevan gave you his throne, and the army of Arabia bowed to you as king.',
    );
    yield act(() => Story.flag('wed2'));
    yield fade(1, 1);
    yield act(() => Stage.close());
    yield card(
      [
        'That day Avtandil sat as lord and king, and Tariel sat with him; Nestan-Darejan sat with Tinatin. It was as if heaven had bent down to earth, and two suns were together.',
        'Beeves and sheep were killed more plentiful than moss. The bowls were jacinth and the cups were ruby. The women minstrels came from every side; a fountain of wine ran from a hundred spouts; from twilight to dawn there was noise.',
        'No one went without a gift, not the lame nor the crippled. For three days the King of India was groomsman to Avtandil. So a whole month went by.',
      ],
      'hall',
    );
    yield* sceneLeave();
  }
  function* sceneLeave() {
    yield act(() => {
      Stage.open('hall', [
        { id: 'tar', name: 'Tariel', look: 'tariel', x: 880, facing: -1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandilKing', x: 400, facing: 1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield say(
      'Tariel',
      'To be near you is joy enough for me. But my enemies hold my kingdom, and they are eating up the land. I must go, before the waiting does me harm.',
    );
    yield say(
      'Avtandil',
      'Rostevan says: do whatever is best for you. And I will go with you, with a great host. We will cut your enemies to pieces.',
    );
    yield say(
      'Tariel',
      'Do not say so. Keep your mouth shut on that. How can the sun leave the moon he has only just been joined to?',
    );
    const choice = yield choose('Avtandil', 'He is trying to leave you behind.', [
      '"So you can go about saying I forsook you for my wife? Ugh!"',
      '"I followed you to Kajeti. I can follow you to India."',
    ]);
    if (choice === 0) {
      yield say(
        'Avtandil',
        'I see what you are doing. You will go off and tell everyone: "He loves his wife, of course; he forsook me; just like him!" A man forsake his friend? Ugh! Ugh! No.',
      );
    } else {
      yield say(
        'Avtandil',
        'I followed you to Kajeti, brother. I can follow you to India. You will not get rid of me with sweet words.',
      );
    }
    yield narrate("Tariel's smile was like crystal sprinkled with roses.");
    yield say(
      'Tariel',
      'Apart from you I would lament more than you would. Since you want it, come. And do not call me a flatterer.',
    );
    yield ledger('deed', 'Would not let Tariel go home to India alone.');
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      Stage.open('hall', [
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 560, facing: 1 },
        { id: 'tin', name: 'Tinatin', look: 'tinatin', x: 720, facing: -1 },
        { id: 'ros', name: 'Rostevan', look: 'rostevan', x: 1000, facing: -1 },
      ]);
      Music.set('sad');
    });
    yield fade(0, 0.8);
    yield narrate(
      'Eighty thousand men of Arabia were mustered, man and horse in armour of Khwarazm. The two ladies, sworn sisters now, wept with breast pressed to breast, neck to neck.',
    );
    yield act(() => {
      Stage.actor('nes').base = 'heart';
      Stage.actor('tin').base = 'heart';
    });
    yield say(
      'Nestan-Darejan',
      'I wish I had never known you; then I would not melt like this at parting. Send me news of you, and write to me. As I burn for you, you shall melt for me.',
    );
    yield say(
      'Tinatin',
      'O sun, how can I give you up? Instead of praying for days of life, I will pray for death. May you have as many days as the tears I shall shed.',
    );
    yield act(() => {
      Stage.actor('nes').base = 'stand';
      Stage.actor('tin').base = 'grief';
      Stage.actor('nes').walkTo = 200;
    });
    yield wait(1.8);
    yield narrate(
      'They parted; and the one who stayed could not take her eyes off the one who went. Rostevan was madder than a madman with grief. "Your being here seems like a dream to me," he told Tariel. "You gave us life, and by going you will kill us."',
    );
    yield fade(1, 1);
    yield act(() => Stage.close());
    yield prepareRegion('india');
    yield card(
      [
        'They set out with many troops and much baggage: Tariel, Pridon and Avtandil, eighty thousand men behind them, the three riding on together, each a help to the other.',
        'God can never make their like again. They were met on the way, and no one dared stand against them.',
      ],
      'road',
    );
    yield act(() => {
      Story.flag('atIndia');
      Story.enterRegion('india');
    });
    yield fade(0, 1);
    yield narrate("India. Ride with the host to Tariel's capital in the east.");
  }

  /* ---------- India (stanzas 1553-1568) ---------- */
  function* sceneThrone() {
    yield act(() => {
      Story.flag('enthroned');
    });
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('indiaHall', [
        { id: 'tar', name: 'Tariel', look: 'tarielKing', x: 600, facing: 1 },
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 700, facing: -1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandilKing', x: 320, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: 980, facing: -1 },
        { id: 'asm', name: 'Asmat', look: 'asmat', x: 1100, facing: -1 },
      ]);
      Music.set('feast');
    });
    yield fade(0, 0.8);
    yield narrate(
      'What Tariel and his wife had longed for came to them: seven royal thrones of India. The trumpets blew and proclaimed him king; they gave him the keys of the treasuries, and gave themselves into his hands. "This is our king!"',
    );
    yield narrate(
      'They set up two thrones for Avtandil and Pridon too, and the Indians called them their allies, and came to pay them court. A man who has not known sorrow cannot taste joy.',
    );
    yield act(() => {
      Stage.actor('asm').walkTo = 820;
    });
    yield wait(1.2);
    yield say(
      'Tariel',
      'Asmat, sharer of my sorrows. What you have done, no nurse and no nursling ever did for each other. I give you a seventh part of the kingdom of India. Marry whom you choose, and rule it.',
    );
    yield act(() => (Stage.actor('asm').base = 'kneel'));
    yield say('Asmat', 'All my power comes from you. What better service could I find than yours?');
    yield act(() => {
      Stage.actor('asm').base = 'stand';
      Music.set('tense');
    });
    yield narrate('A rider came in, dusty from the hills.');
    yield say(
      'Pridon',
      'Not every castle sent its keys. There is a lord in the hills to the north who held his fort while India had no king, and says he will hold it still.',
    );
    yield say(
      'Tariel',
      'Then we will go and ask him for it. Brother, will you ride with me one more time?',
    );
    const choice = yield choose('Avtandil', 'Tariel is already reaching for his sword.', [
      '"One more time. Then I go home."',
      '"Always."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'One more time, brother. Then I go home to my wife.'
        : 'Always, brother. You know that.',
    );
    yield fade(1, 0.8);
    yield act(() => {
      Stage.close();
      World.grace = 3;
    });
    yield fade(0, 0.8);
    yield narrate('Ride north to the fort in the hills.');
  }
  function* sceneFort() {
    yield act(() => {
      Story.flag('atFort');
      Music.set('battle');
    });
    yield fade(1, 0.5);
    yield card(
      [
        'The lord of the hill fort shut his gate and sent his men out to hold it. Tariel and Pridon rode at the walls; Avtandil went for the gate.',
      ],
      'indiaCity',
    );
    const result = yield duel(2, { maxHp: avtHp() });
    const spared = result.mercy === 'spare';
    yield card(
      [
        spared
          ? 'The man ran, and the gate stood open. Its lord came down into the courtyard himself, sword in hand.'
          : 'The gate stood open. Its lord came down into the courtyard himself, sword in hand.',
      ],
      'indiaCity',
    );
    yield duel(3, { hpFrac: Math.min(1, (result.hp || 0.5) + 0.3), maxHp: avtHp() });
    yield act(() => {
      Story.flag('fortDone');
      Story.state.maxHp += 10;
    });
    yield ledger(
      'deed',
      `Took the hill fort with Tariel and Pridon, and killed its lord, who disputed Tariel's rule. ${spared ? 'You spared the man at the gate.' : 'You killed the man at the gate.'} (+10 max health)`,
    );
    yield* sceneParting();
  }
  function* sceneParting() {
    yield act(() => {
      Fade.a = 1;
      Fade.to(1);
      Stage.open('indiaHall', [
        { id: 'tar', name: 'Tariel', look: 'tarielKing', x: 760, facing: -1 },
        { id: 'nes', name: 'Nestan-Darejan', look: 'nestan', x: 900, facing: -1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandilKing', x: 420, facing: 1 },
        { id: 'pri', name: 'Pridon', look: 'pridon', x: 260, facing: 1 },
      ]);
      Music.set('sad');
    });
    yield fade(0, 1);
    yield narrate(
      "The three sworn brothers stayed together a few days more. But longing for Tinatin drew lines on Avtandil's face, and Tariel saw it.",
    );
    yield say(
      'Tariel',
      'Your heart is angry with me, I know it. Thinking of her has made your seven griefs eight. I must let you go. Fate grudges me my joy.',
    );
    yield say(
      'Pridon',
      'I will go home too. My feet will often tread this court, if you will command me as an elder commands a younger. I will long for you as the deer longs for the spring.',
    );
    yield say(
      'Tariel',
      'Take these to Rostevan, brother: little mantles, and a vessel of cut gems; not a spoonful, not a ladleful. Take them, and do not argue.',
    );
    yield say(
      'Nestan-Darejan',
      'And give Tinatin this cloak and this veil, and this jewel. At night it gives light like the sun; you can see it wherever you look.',
    );
    const choice = yield choose('Avtandil', 'It is time to say goodbye.', [
      '"I do not know how I will live without you."',
      '"The poison of this world is parting. Farewell, brother."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'I do not know how I will live without you, brother.'
        : 'The poison of this world is parting, brother. Farewell.',
    );
    yield act(() => {
      Stage.actor('tar').base = 'heart';
      Stage.actor('avt').base = 'heart';
    });
    yield narrate(
      'The flame of parting burned them both. All the Indians wept; their tears wet the meadow.',
    );
    yield ledger(
      'deed',
      'Saw Tariel crowned King of India, and parted from him and Pridon as brothers.',
    );
    yield act(() => Story.flag('parted'));
    yield fade(1, 1);
    yield act(() => Stage.close());
    yield prepareRegion('arabiaHome');
    yield card(
      [
        'Pridon and Avtandil rode together a few days, until the road divided them, and each went his way weeping. Everything they had planned had turned out well.',
        "None of Avtandil's troubles had been in vain.",
      ],
      'road',
    );
    yield act(() => Story.enterRegion('arabiaHome'));
    yield fade(0, 1);
    yield narrate('Arabia. Ride home to Tinatin.');
  }

  /* ---------- home, and the end of the tale (stanzas 1569-1576) ---------- */
  function* sceneHome() {
    yield act(() => Story.flag('homeDone'));
    yield fade(1, 0.8);
    yield act(() => {
      Stage.open('palace', [
        { id: 'tin', name: 'Tinatin', look: 'tinatin', x: 760, facing: -1 },
        { id: 'ros', name: 'Rostevan', look: 'rostevan', x: 940, facing: -1 },
        { id: 'avt', name: 'Avtandil', look: 'avtandilKing', x: -80, facing: 1 },
      ]);
      Music.set('court');
    });
    yield fade(0, 0.8);
    yield narrate(
      'The Arabs came out to meet him, and he made the kingdom beautiful. He saw his sun, and all the pain of longing fled.',
    );
    yield act(() => {
      Stage.actor('avt').walkTo = 620;
    });
    yield wait(2.2);
    yield say(
      'Tinatin',
      'The last time you went, you left my father a letter and rode away in the night. Do not do that again.',
    );
    const choice = yield choose('Avtandil', 'She is smiling.', [
      '"Then I will not go anywhere for a long time."',
      '"Tariel sends you a jewel that shines at night. And his love."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'Then I will not go anywhere for a very long time.'
        : 'Nestan sends you a cloak and a veil, and a jewel that shines at night like the sun. And Tariel sends his love to his sister.',
    );
    yield act(() => {
      Stage.actor('avt').base = 'heart';
      Stage.actor('tin').base = 'heart';
    });
    yield narrate(
      'He sat with her on the throne, and was glad at the joy of those who looked on them. And God on high gave his crown its power.',
    );
    yield ledger('deed', 'Came home to Arabia, and to Tinatin, and sat beside her on the throne.');
    yield act(() => Story.flag('chapterDone'));
    yield* sceneEnd();
  }
  function* sceneEnd() {
    yield fade(1, 1.2);
    yield act(() => {
      Stage.close();
      Music.set('calm');
    });
    yield card(
      [
        'The three kings loved one another and visited one another. Their wishes were fulfilled. Those who disputed their rule were put to the sword; they made their kingdoms greater, and their power grew.',
        'They poured out mercy like snow on everyone alike. They made orphans and widows rich, and the poor did not have to beg. Evildoers feared them. In their lands the goat and the wolf grazed together.',
      ],
      'palace',
    );
    yield card(
      [
        'Their tale has ended, like a dream in the night. They have passed away, gone out of the world. See how time betrays us: even to one who thinks it long, it is only a moment.',
        'I, a poet of Meskheti, of the town of Rustavi, wrote this. I put this story into verse for the pleasure of Tamar, queen of the Georgians.',
        'This world cannot be trusted. It lasts as long as a blink of the eyelashes. What are you looking for? What are you doing? Fate mocks us. Happy is the one whom it does not deceive.',
      ],
      'caveNight',
    );
    const all = Story.state.ledger
      .filter(entry => entry.kind === 'oath')
      .map(entry => '◆ ' + entry.text);
    const mine = Story.chapterLedger().map(
      entry => (entry.kind === 'oath' ? '◆ ' : '• ') + entry.text,
    );
    yield card(
      [
        { small: 'End of the Epilogue', title: 'Three Weddings' },
        ...ledgerPages(mine, 'The ledger of the epilogue:'),
        ...ledgerPages(all, 'Every oath sworn on the journey:'),
        'Every one of them kept.',
        {
          small: 'The End',
          title: "Tiger's Skin",
          sub: "After The Knight in the Panther's Skin, by Shota Rustaveli (12th century)",
        },
        "The story follows the poem in Marjory Scott Wardrop's English translation of 1912, and the Georgian original. Every line of dialogue is a new English paraphrase. The fights against bandits, corsairs and captains, the chases, races and games, and the verses you finished are this game's inventions, added around the poem without changing what happens in it.",
        { small: 'Thank you for playing', title: "Tiger's Skin" },
      ],
      'palace',
    );
    yield act(() => Story.nextChapter());
  }

  /* ---------- chapter hooks ---------- */
  const MOURN_LINES = [
    'Have you not heard? Our Avtandil rode away to look for a stranger, and never came back. The king has not smiled since.',
    'We wear blue and green for him. The princess sits on the throne and says nothing.',
    'He was the best of us. They say he swore an oath, and went to die keeping it.',
  ];
  const REVEL_LINES = [
    'Our king is home! And they say the King of India knelt to old Rostevan for him!',
    'Blue and green are burned. Red and gold for us now!',
    'Go on, go on, she is waiting for you!',
  ];
  const CHAPTER = {
    num: 7,
    short: 'Epilogue',
    title: 'Epilogue: Three Weddings',
    saveKey: 'tigersSkin.ch7',
    // Avtandil's health earned in earlier chapters carries over on top of this
    hero: { name: 'Avtandil', look: 'avtandil' },
    maxHp: 105,
    titleBg: 'seaCamp',
    titleLeaf: '#f2c6c9',
    demo: [
      { name: 'Tariel', look: 'tarielKing', x: 560, facing: 1, state: 'stand' },
      { name: 'Nestan-Darejan', look: 'nestan', x: 700, facing: -1, state: 'stand' },
    ],
    portraits: { 'Nestan-Darejan': 'nestan' },
    intro: sceneIntro,
    resume(flags) {
      if (!flags.introDone) return { scene: sceneIntro };
      if (flags.chapterDone || flags.homeDone) return { scene: sceneEnd };
      if (flags.atFort && !flags.fortDone) return { region: 'india', scene: sceneFort };
      if (flags.parted) return { region: 'arabiaHome' };
      if (flags.fortDone) return { scene: sceneParting };
      if (flags.atIndia) return { region: 'india' };
      if (flags.wed2) return { scene: sceneLeave };
      if (flags.knelt) return { scene: sceneBride };
      if (flags.metRostevan) return { scene: sceneKneel };
      if (flags.sawDust) return { region: 'arabiaMeadow' };
      if (flags.atArabia) return { region: 'arabia' };
      if (flags.caveDone) return { scene: sceneCave };
      if (flags.huntDone) return { scene: sceneCave };
      if (flags.offerDone) return { scene: sceneHunt };
      if (flags.wed1) return { scene: sceneOffer };
      if (flags.atGate) return { scene: sceneWedding };
      if (!flags.raceDone) {
        delete flags.racing;
        delete flags.raceOffered;
      }
      return { region: 'coast' };
    },
    populate(flags, add, key) {
      if (key === 'coast') {
        add({
          id: 'pridon',
          name: 'Pridon',
          look: 'pridon',
          x: 60,
          y: 720,
          ang: 0,
          mounted: true,
          ghost: true,
          talk: function* () {
            yield say(
              'Pridon',
              flags.raceDone
                ? 'My city! Wait until you see what my cooks can do.'
                : 'Ride on, brother; my banners are by the road ahead.',
            );
          },
        });
        add({
          id: 'tariel',
          name: 'Tariel',
          look: 'tariel',
          x: 40,
          y: 800,
          ang: 0,
          mounted: true,
          ghost: true,
          talk: function* () {
            yield say('Tariel', 'Look at her. I keep looking, to be sure she is still there.');
          },
        });
        add({
          id: 'nestan',
          name: 'Nestan-Darejan',
          look: 'nestan',
          x: -20,
          y: 760,
          ang: 0,
          mounted: true,
          ghost: true,
          talk: function* () {
            yield say(
              'Nestan-Darejan',
              'Asmat is in that city. I have not seen her since the day they took me.',
            );
          },
        });
        add({
          id: 'minstrel',
          name: 'A minstrel',
          look: 'minstrel',
          x: MINSTREL[0],
          y: MINSTREL[1],
          ang: Math.PI,
          ghost: true,
          talk: sceneMinstrel,
        });
        [
          [2380, 690],
          [2380, 830],
        ].forEach(([x, y], i) =>
          add({
            id: 'gw' + i,
            name: "One of Pridon's men",
            look: 'pridonMan',
            x,
            y,
            ang: Math.PI,
            ghost: true,
          }),
        );
      } else if (key === 'arabia' || key === 'arabiaHome') {
        const home = key === 'arabiaHome';
        if (!home) {
          add({
            id: 'tariel',
            name: 'Tariel',
            look: 'tariel',
            x: 2540,
            y: 720,
            ang: Math.PI,
            mounted: true,
            ghost: true,
            talk: function* () {
              yield say('Tariel', 'They are mourning you, brother. Shall we spoil it for them?');
            },
          });
          add({
            id: 'pridon',
            name: 'Pridon',
            look: 'pridon',
            x: 2560,
            y: 800,
            ang: Math.PI,
            mounted: true,
            ghost: true,
            talk: function* () {
              yield say('Pridon', 'So this is Arabia. Your people grieve beautifully.');
            },
          });
          add({
            id: 'nestan',
            name: 'Nestan-Darejan',
            look: 'nestan',
            x: 2580,
            y: 760,
            ang: Math.PI,
            mounted: true,
            ghost: true,
            talk: function* () {
              yield say(
                'Nestan-Darejan',
                'Which way is her palace? I want to see the woman who sent you to find me.',
              );
            },
          });
        }
        const spots = [
          [2000, 640],
          [2120, 880],
          [1450, 640],
          [1430, 880],
          [1800, 700],
          [700, 640],
        ];
        spots.forEach(([x, y], i) =>
          add({
            id: 'folk' + i,
            name: i % 2 ? 'A man of Arabia' : 'A woman of Arabia',
            look: home ? (i % 2 ? 'reveller2' : 'reveller') : i % 2 ? 'mourner2' : 'mourner',
            x,
            y,
            ang: Math.PI / 2,
            ghost: true,
            talk: function* () {
              yield say(
                i % 2 ? 'A man of Arabia' : 'A woman of Arabia',
                (home ? REVEL_LINES : MOURN_LINES)[i % 3],
              );
            },
          }),
        );
        if (home) {
          add({
            id: 'tinGate',
            name: "Tinatin's guard",
            look: 'arabSoldier',
            x: CITY_GATE[0] + 60,
            y: 700,
            ang: 0,
            ghost: true,
          });
        }
      } else if (key === 'arabiaMeadow') {
        add({
          id: 'pridon',
          name: 'Pridon',
          look: 'pridon',
          x: TENT[0] - 20,
          y: TENT[1] + 160,
          ang: Math.PI,
          ghost: true,
          talk: function* () {
            yield say('Pridon', 'Go on. I am right behind you.');
          },
        });
        add({
          id: 'avt',
          name: 'Avtandil',
          look: 'avtandil',
          x: TENT[0] + 70,
          y: TENT[1] + 40,
          ang: Math.PI,
          ghost: true,
          talk: function* () {
            yield say('Avtandil', 'Go, brother. I cannot look at him.');
          },
        });
        add({
          id: 'nestan',
          name: 'Nestan-Darejan',
          look: 'nestan',
          x: TENT[0] + 80,
          y: TENT[1] - 40,
          ang: Math.PI,
          ghost: true,
          talk: function* () {
            yield say('Nestan-Darejan', 'Kneel if you must. He is worth it.');
          },
        });
        add({
          id: 'ros',
          name: 'Rostevan',
          look: 'rostevan',
          x: ROST[0],
          y: ROST[1],
          ang: 0,
          mounted: true,
          ghost: true,
        });
        for (let i = 0; i < 10; i++) {
          add({
            id: 'host' + i,
            name: "One of Rostevan's men",
            look: 'arabSoldier',
            x: ROST[0] - 100 - (i % 5) * 60,
            y: ROST[1] - 160 + Math.floor(i / 5) * 320 + (i % 2) * 20,
            ang: 0,
            mounted: true,
            ghost: true,
          });
        }
      } else if (key === 'india') {
        add({
          id: 'tariel',
          name: 'Tariel',
          look: 'tarielDevi',
          x: 60,
          y: 760,
          ang: 0,
          mounted: true,
          ghost: true,
          talk: function* () {
            yield say(
              'Tariel',
              flags.enthroned
                ? 'North, to the hills. He will open his gate or lose it.'
                : 'My country. I left it mad. I come back with her.',
            );
          },
        });
        add({
          id: 'pridon',
          name: 'Pridon',
          look: 'pridonDevi',
          x: 40,
          y: 840,
          ang: 0,
          mounted: true,
          ghost: true,
          talk: function* () {
            yield say(
              'Pridon',
              'Eighty thousand behind us, and not one arrow. I almost miss Kajeti.',
            );
          },
        });
        for (let i = 0; i < 6; i++) {
          add({
            id: 'ar' + i,
            name: "One of Rostevan's men",
            look: 'arabSoldier',
            x: -40 - i * 40,
            y: 780 + (i % 2) * 40,
            ang: 0,
            mounted: true,
            ghost: true,
          });
        }
        [
          [700, 690],
          [700, 910],
          [1600, 680],
          [1650, 880],
          [2050, 650],
        ].forEach(([x, y], i) =>
          add({
            id: 'ind' + i,
            name: 'A man of India',
            look: i % 2 ? 'courtier' : 'poor',
            x,
            y,
            ang: Math.PI / 2,
            ghost: true,
            talk: function* () {
              yield say(
                'A man of India',
                flags.enthroned
                  ? 'Long live King Tariel! And Queen Nestan!'
                  : [
                      'It is Tariel! He is alive!',
                      'The king has come home! Open the gates!',
                      'They said he was mad. Look at him now.',
                    ][i % 3],
              );
            },
          }),
        );
        if (!flags.fortDone) {
          [
            [FORT_GATE[0] - 60, FORT_GATE[1] + 10],
            [FORT_GATE[0] + 60, FORT_GATE[1] + 10],
          ].forEach(([x, y], i) =>
            add({
              id: 'hill' + i,
              name: 'One of his men',
              look: 'hillMan',
              x,
              y,
              ang: Math.PI / 2,
              ghost: true,
              talk: function* () {
                yield say('One of his men', 'Our lord holds this fort. He kneels to no one.');
              },
            }),
          );
        }
      }
    },
    trigger(flags, key, near) {
      const player = World.player;
      if (key === 'coast') {
        if (flags.racing && !flags.raceDone) {
          raceUpdate();
          if (raceWinner) return sceneRaceEnd;
          return null;
        }
        followers(['pridon', 'tariel', 'nestan']);
        if (!flags.raceOffered && near(RACE_START[0], RACE_START[1], 130)) return sceneRace;
        if (flags.raceDone && !flags.atGate && near(GATE[0], GATE[1], 120)) return sceneGate;
      } else if (key === 'arabia') {
        followers(['tariel', 'pridon', 'nestan']);
        if (!flags.sawDust && player.x < DUST[0]) return sceneDust;
      } else if (key === 'arabiaMeadow') {
        followers(['pridon'], 60);
        if (!flags.metRostevan && near(ROST[0] + 60, ROST[1], 150)) return sceneKneel;
      } else if (key === 'india') {
        followers(['tariel', 'pridon', 'ar0', 'ar1', 'ar2', 'ar3', 'ar4', 'ar5']);
        if (!flags.enthroned && near(PALACE[0], PALACE[1], 140)) return sceneThrone;
        if (flags.enthroned && !flags.atFort && near(FORT_GATE[0], FORT_GATE[1] + 30, 110)) {
          return sceneFort;
        }
      } else if (key === 'arabiaHome') {
        if (!flags.homeDone && near(CITY_GATE[0], CITY_GATE[1], 120)) return sceneHome;
      }
      return null;
    },
    objective(flags, k) {
      const target = (text, x, y) => ({ text, x, y });
      if (k === 'coast') {
        if (flags.racing) {
          return target("Race to Pridon's banners! (Shift to gallop)", RACE_END[0], RACE_END[1]);
        }
        if (!flags.raceOffered) {
          return target('Ride east along the coast', RACE_START[0], RACE_START[1]);
        }
        return target("Ride on to the gate of Pridon's city", GATE[0], GATE[1]);
      } else if (k === 'arabia') {
        return target("Ride west, toward Rostevan's city", DUST[0] - 100, DUST[1]);
      } else if (k === 'arabiaMeadow') {
        return target('Walk across the meadow to King Rostevan', ROST[0] + 60, ROST[1]);
      } else if (k === 'india') {
        if (!flags.enthroned) {
          return target("Ride with the host to Tariel's capital", PALACE[0], PALACE[1]);
        }
        return target('Ride north to the fort in the hills', FORT_GATE[0], FORT_GATE[1] + 30);
      } else if (k === 'arabiaHome') {
        return target('Ride home to Tinatin', CITY_GATE[0], CITY_GATE[1]);
      }
      return null;
    },
    side(flags, k) {
      if (k === 'coast' && !flags.verseDone && !flags.racing) {
        return { text: 'Optional: a minstrel by the road', x: MINSTREL[0], y: MINSTREL[1] };
      }
      return null;
    },
  };

  return { REGIONS, DUELS, CHAPTER };
});
