import { Field, Mercy } from '../../engine/field.js';
import { Kit } from '../../engine/kit.js';
import { Story, act, choose, duel, focusOn, narrate, say, shairi } from '../../engine/script.js';
import { World } from '../../engine/world.js';
/* Chapter 3's errands: three optional side quests in the day regions, invented for the game. The poem has nothing
   between Avtandil's return to the border camp and his flight but the feast, the hunt and the vizier's errand, so these
   only add small deeds around them, and change nothing that happens in the poem.
     - The robbed merchant (the border): robbers took his silk; they are the men of the hidden bandit camp in the
       northern hills (FIELD['3/border'] in field.js). Clear the camp, and bring him the news.
     - The grey mare (the border): a horse thief took a young soldier's mare from the army's lines. Find the thief in
       the reeds south of the road, beat him, and spare him or finish him (Mercy in field.js), then bring the mare home.
     - The court poet (the city by day): help him finish his shairi on the king's hunt, for that night's feast.
   story.js calls populateErrands, errandScene and errandGoal from its own populate, trigger and side hooks.
   Flags: merchantAsked, merchantDone; thiefAsked, thiefDone, mareFound, mareDone, spared_thief or finished_thief;
   poemDone. */

// where the errands' people stand, in map pixels
const PLACES = {
  merchant: [1640, 820], // the border: the east bank of the ford, beside the road
  soldier: [330, 1060], // the border: behind the army's southern tents
  mareHome: [385, 1085], // the border: where the mare stands once she is home, beside the soldier
  thief: [1150, 1180], // the border: a hollow in the reeds, south of the road
  mare: [1215, 1195], // the border: the stolen mare, beside the thief
  poet: [1250, 1040], // the city: the flower garden by the fountain
};
// the hidden bandit camp in FIELD['3/border'] (the second one): the men who robbed the merchant
const ROBBERS_CAMP = 1;
const THIEF_PURSE = 20; // gold the horse thief carried, if you finish him
const POEM_HEALTH = 8; // max health for finishing the poet's verse
// gold given instead of a charm the hero already owns
const INSTEAD_OF_CHARM = 25;

/* A horse thief, met in the reeds: tuned with tools/duelsim.js to cost an average player about as much health as the
   captain's bout and Chapter 2's duels (about 88% of health left after 13 seconds). */
const THIEF_DUEL = {
  key: 'horseThief',
  kicker: 'The grey mare',
  title: 'The Horse Thief',
  where: 'A hollow in the reeds, south of the border road',
  theme: 'road',
  kneelLine: 'The horse thief throws down his knife and kneels in the mud.',
  spareLine: 'He runs for the reeds. What you give away is yours.',
  finishLine: 'You end it. The mare stands trembling.',
  foe: {
    name: 'A horse thief',
    look: 'banditB',
    hp: 150,
    comp: 100,
    scale: 1,
    ai: {
      trade: true,
      parriedT: 0.85,
      brokenT: 1.2,
      read: 0.4,
      wind: [0.45, 0.62],
      heavyWind: [0.62, 0.85],
      heavyChance: 0.2,
      combo: 2,
      comboChance: 0.5,
      think: [0.55, 0.9],
      aggro: 0.65,
      switch: 0.38,
      dmg: 11,
      heavyDmg: 22,
      reach: 132,
      speed: 150,
      compRegen: 5,
    },
  },
};

/* The poet's shairi on the king's hunt (the card before the vizier's scene tells of the hunt): four long lines,
   one rhyme. */
const HUNT_VERSE = {
  title: "A shairi for the king's hunt",
  sub: 'The court poet has two lines, and the rhyme has left him. Four long lines, one rhyme: choose the lines that keep it.',
  lines: [
    'The copper drums were beaten, and the hawks put out the sun;',
    'the king rode out at morning, and he bade the hounds to run;',
  ],
  slots: [
    {
      options: [
        'the deer went down in hundreds where the river meets the plain,',
        'the horses all were tired by noon, the falconers were cross,',
        'the plain was strewn with all the game his royal arrows won,',
      ],
      correct: 2,
    },
    {
      options: [
        'and no one tired of praising him until the day was done.',
        'and then we all went home to eat, and that was very nice.',
        'the lords rode back in pairs, and some of them were rather slow.',
      ],
      correct: 0,
    },
  ],
  reward: 'The poet copies it out in a hurry, beaming.',
};

const optional = (text, [x, y]) => ({ text: 'Optional: ' + text, x, y });
function robbersCamp() {
  if (Field.key !== '3/border' || !Field.cur) return null;
  return Field.cur.camps[ROBBERS_CAMP] || null;
}
const robbersBeaten = () => {
  const camp = robbersCamp();
  return !!camp && Field.done('camp', camp.i);
};
// a charm as a gift, or gold if the hero has it already
const charmOrGold = id => (Kit.owns(id) ? { gold: INSTEAD_OF_CHARM } : { items: [id] });

/* ---------- the robbed merchant ---------- */
function* talkMerchant() {
  const flags = Story.state.flags;
  if (flags.merchantDone) {
    yield say(
      'A robbed merchant',
      'I will tell every bazaar in Arabia how the commander himself cleared the road for a poor silk merchant.',
    );
    return;
  }
  if (!flags.merchantAsked) {
    yield say(
      'A robbed merchant',
      'My lord! You ride with the army? Then hear me. Robbers came down out of the hills two nights ago and took six bales of silk off my mules, and the mules with them.',
    );
    yield say(
      'A robbed merchant',
      'I followed them as far as I dared. Their smoke rises across the river, among the rocks of the northern hills, well away from the road. Two of them, I think. I am no fighter.',
    );
    yield act(() => Story.flag('merchantAsked'));
    if (robbersBeaten()) {
      yield say(
        'Avtandil',
        'A fire among the northern rocks? I have been there already. These bales were in their camp.',
      );
      yield* merchantReward();
      return;
    }
    const choice = yield choose('Avtandil', 'He is wringing his hands.', [
      '"I will see to them myself."',
      '"The road is the army\'s charge. I will see it kept."',
    ]);
    yield say(
      'Avtandil',
      choice === 0
        ? 'I will see to them myself. Wait for me here.'
        : "The road is the army's charge, and the army is mine. I will see it kept.",
    );
    yield say(
      'A robbed merchant',
      'God bless you, my lord! Across the river, in the northern hills.',
    );
    return;
  }
  if (!robbersBeaten()) {
    yield say(
      'A robbed merchant',
      'Their smoke still rises in the northern hills, my lord. Across the river, well off the road.',
    );
    return;
  }
  yield say(
    'Avtandil',
    'Your bales were in their camp, and your mules with them. Those robbers will take nothing more off this road.',
  );
  yield* merchantReward();
}
function* merchantReward() {
  yield say(
    'A robbed merchant',
    'All six! My lord, let me give you something. A tenth is the custom on the caravan roads, for whoever brings back what was lost.',
  );
  const choice = yield choose('Avtandil', 'He is already untying a bale.', [
    'Take the tenth he offers.',
    '"Keep your silk. Sell it well, and pray for the king."',
  ]);
  if (choice === 0) {
    yield act(() => {
      const got = Kit.gain({ gold: 20, goods: { silk: 2 } });
      Story.ledgerAdd(
        'deed',
        `Won back a robbed merchant's silk from the bandits in the hills, and took the tenth he offered. (+${got})`,
      );
    });
    yield say('A robbed merchant', 'Fairly given, and fairly taken. God keep you, my lord.');
  } else {
    yield say(
      'A robbed merchant',
      'Then I will pray for the king, and for you. And take this, at least. It is not silk, and it is not for sale: my own seal, cut in carnelian. It has always brought me luck.',
    );
    yield act(() => {
      const got = Kit.gain(charmOrGold('seal'));
      Story.ledgerAdd(
        'deed',
        `Won back a robbed merchant's silk from the bandits in the hills, and would take none of it. He gave you his seal. (+${got})`,
      );
    });
  }
  yield act(() => Story.flag('merchantDone'));
}

/* ---------- the grey mare ---------- */
function* talkSoldier() {
  const flags = Story.state.flags;
  if (flags.mareDone) {
    yield say(
      'A young soldier',
      'She eats from my hand again, my lord. God keep you on every road.',
    );
    return;
  }
  if (flags.mareFound) {
    yield* mareHome();
    return;
  }
  if (flags.thiefAsked) {
    yield say(
      'A young soldier',
      'The tracks went south of the road, my lord, into the reeds below the grove.',
    );
    return;
  }
  yield say(
    'A young soldier',
    'My lord commander! Forgive me, I should not trouble you on the day of your return. But my grey mare was taken from the horse lines last night.',
  );
  yield say(
    'A young soldier',
    'I followed the tracks at first light, south of the road, toward the reeds below the grove. One man, on foot, leading her. The captain says a mare is a mare, and I should be glad it was not my head.',
  );
  const choice = yield choose('Avtandil', 'He is trying not to look as miserable as he is.', [
    '"I will look for her. What is she like?"',
    '"The captain is right. But I will keep my eyes open."',
  ]);
  yield say(
    'Avtandil',
    choice === 0
      ? 'I will look for her myself. What is she like?'
      : 'The captain is right. But I will keep my eyes open. What is she like?',
  );
  yield say(
    'A young soldier',
    'Grey, my lord, with a white blaze, and the army brand on her flank. She comes if you whistle twice.',
  );
  yield act(() => Story.flag('thiefAsked'));
}
function* sceneThief() {
  const flags = Story.state.flags;
  yield focusOn(PLACES.thief[0], PLACES.thief[1], 'thief');
  yield narrate(
    "In a hollow among the reeds a man was rubbing mud over the army's brand on a grey mare's flank, and the mare would not stand still for him.",
  );
  yield say(
    'Avtandil',
    flags.thiefAsked
      ? 'Grey, with a white blaze. That mare belongs to one of my men.'
      : "That brand is my army's. Whose mare is that?",
  );
  yield say(
    'A horse thief',
    'Your army has a thousand horses, my lord, and I have none. Who will miss one grey?',
  );
  yield say('Avtandil', 'The man who raised her. Step away from her.');
  yield say('A horse thief', 'Then come and take her.');
  yield focusOn(null);
  const result = yield duel(THIEF_DUEL);
  yield* judgeThief(result);
  yield act(() => {
    World.npc('thief').visible = false;
    // the mare trots home on her own (the narration says so); she waits beside the soldier
    const mare = World.npc('mare');
    mare.x = PLACES.mareHome[0];
    mare.y = PLACES.mareHome[1];
    Story.flag('thiefDone');
    Story.flag('mareFound');
  });
  yield narrate(
    flags.thiefAsked
      ? 'You whistled twice, and the mare came. Then she trotted off toward the camp ahead of you, as if she knew the way home.'
      : 'The mare let you take her bridle, then pulled free and trotted off toward the camp, as if she knew the way home.',
  );
}
// finishing pays now; sparing is remembered (field.js Mercy), and may pay on a later road
function* judgeThief(result) {
  if (result && result.mercy === 'spare') {
    yield act(() => {
      Story.flag('spared_thief');
      Mercy.spare('a horse thief at the border camp');
      Story.ledgerAdd(
        'deed',
        'Spared a horse thief in the reeds at the border. Sparing pays later.',
      );
    });
  } else if (result && result.mercy === 'finish') {
    yield act(() => {
      Story.flag('finished_thief');
      const got = Kit.gain({ gold: THIEF_PURSE }, { loot: true });
      Story.ledgerAdd(
        'deed',
        `Cut down a horse thief in the reeds at the border, and took his purse. (+${got})`,
      );
    });
  }
}
function* mareHome() {
  const flags = Story.state.flags;
  yield say(
    'Avtandil',
    flags.thiefAsked
      ? 'Is this the one?'
      : 'Does anyone here know this mare? She carries our brand.',
  );
  yield say(
    'A young soldier',
    'My grey! Look at her, she knows me. My lord, I have nothing worth giving a commander... only this.',
  );
  if (flags.spared_thief) {
    yield say(
      'A young soldier',
      'And the thief? You let him go? Well. Then he owes you his life, and I owe you my mare.',
    );
  }
  yield say(
    'A young soldier',
    "My mother sewed a crane's feather into my cap when I first rode out under your banner. It has kept me whole on every border since. Take it.",
  );
  const choice = yield choose('Avtandil', 'He holds it out with both hands.', [
    'Take the feather, and thank him.',
    '"Keep it. Your mother meant it for you."',
  ]);
  if (choice === 0) {
    yield act(() => {
      const got = Kit.gain(charmOrGold('crane'));
      Story.ledgerAdd(
        'deed',
        `Brought a young soldier's stolen mare home to the border camp. He gave you his mother's crane feather. (+${got})`,
      );
    });
  } else {
    yield say(
      'A young soldier',
      'Then I will wear it, and remember whose hand brought her home. The men will drink to you tonight, my lord.',
    );
    yield act(() => {
      Story.ledgerAdd(
        'deed',
        "Brought a young soldier's stolen mare home to the border camp, and would not take his mother's feather.",
      );
    });
  }
  yield act(() => Story.flag('mareDone'));
}

/* ---------- the court poet ---------- */
function* talkPoet() {
  if (Story.has('poemDone')) {
    yield say(
      'A court poet',
      'They will hear it tonight, my lord. And I will tell no one who found the last two lines.',
    );
    return;
  }
  yield say(
    'A court poet',
    "My lord Avtandil! Forgive me, I am in torment. The king wants a shairi on yesterday's hunt for tonight's feast. I have two lines, and the rhyme has flown off like a hawk that will not come back to the glove.",
  );
  yield say(
    'A court poet',
    'You rode at his side. And they say you have a way with verses. Would you hear what I have?',
  );
  const choice = yield choose('Avtandil', 'He holds out a tablet covered in crossings-out.', [
    'Help him finish it. (A verse, optional)',
    '"Another time."',
  ]);
  if (choice === 1) {
    yield say('A court poet', 'Then I will be here, chewing my pen.');
    return;
  }
  yield shairi(HUNT_VERSE);
  yield act(() => {
    Story.state.maxHp += POEM_HEALTH;
    Story.flag('poemDone');
    Story.ledgerAdd(
      'deed',
      `Helped a court poet finish his shairi on the king's hunt. (+${POEM_HEALTH} max health)`,
    );
  });
  yield say(
    'A court poet',
    '"And no one tired of praising him until the day was done." The king will be delighted. Thank you, my lord.',
  );
}

/* ---------- hooks, called from story.js ---------- */
// the errands' people in a region (populate)
export function populateErrands(flags, add, key) {
  if (key === 'border') {
    add({
      id: 'merchantRobbed',
      name: 'A robbed merchant',
      look: 'merchant',
      x: PLACES.merchant[0],
      y: PLACES.merchant[1],
      ang: Math.PI,
      talk: talkMerchant,
    });
    add({
      id: 'youngSoldier',
      name: 'A young soldier',
      look: 'arabSoldier',
      x: PLACES.soldier[0],
      y: PLACES.soldier[1],
      ang: 0,
      talk: talkSoldier,
    });
    if (!flags.thiefDone) {
      add({
        id: 'thief',
        name: 'A horse thief',
        look: 'banditB',
        x: PLACES.thief[0],
        y: PLACES.thief[1],
        ang: 0.2,
        ghost: true,
      });
    }
    const mareSpot = flags.mareFound ? PLACES.mareHome : PLACES.mare;
    add({
      id: 'mare',
      name: 'The grey mare',
      look: 'greyMare',
      x: mareSpot[0],
      y: mareSpot[1],
      ang: Math.PI,
      mounted: true,
      riderless: true,
      ghost: true,
    });
  } else if (key === 'city' && flags.welcomed) {
    add({
      id: 'poet',
      name: 'A court poet',
      look: 'courtier',
      x: PLACES.poet[0],
      y: PLACES.poet[1],
      ang: -Math.PI / 2,
      talk: talkPoet,
    });
  }
}
// a scene that starts where the player rides (trigger): the horse thief in the reeds
export function errandScene(flags, key, near) {
  if (key === 'border' && !flags.thiefDone && near(PLACES.thief[0], PLACES.thief[1], 170)) {
    return sceneThief;
  }
  return null;
}
// where the white feather points (side), one errand at a time
export function errandGoal(flags, key) {
  if (key === 'border') {
    if (!flags.merchantDone) {
      const camp = robbersCamp();
      if (flags.merchantAsked && camp && !robbersBeaten()) {
        return optional("the robbers' camp in the northern hills", [camp.x, camp.y]);
      }
      if (flags.merchantAsked) return optional('bring the merchant the news', PLACES.merchant);
      return optional('a robbed merchant by the ford', PLACES.merchant);
    }
    if (!flags.mareDone) {
      if (flags.mareFound) {
        return optional('the grey mare is home: tell the young soldier', PLACES.soldier);
      }
      if (flags.thiefAsked) {
        return optional("follow the mare's tracks into the reeds", PLACES.thief);
      }
      return optional('a young soldier behind the tents', PLACES.soldier);
    }
  } else if (key === 'city' && flags.welcomed && !flags.poemDone) {
    return optional('a court poet in the fountain garden', PLACES.poet);
  }
  return null;
}
