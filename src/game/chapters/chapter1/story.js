import { GROUND, Music, TAU, sfx, text } from '../../engine/core.js';
import { CHAPTER, Chapters, DUELS, REGIONS, Story, act, card, choose, duel, fade, focusOn, narrate, say, shairi, stageWalk, wait, walk, walkAll } from '../../engine/script.js';
import { Fade, Stage } from '../../engine/ui.js';
import { World } from '../../engine/world.js';
/* Chapter 1: The Weeping Knight. Regions, characters, scenes, triggers, objectives and saving.
   Scenes are generator functions; each `yield` hands the script runner one command and waits for it. */

/* The whole chapter lives inside this function, so its scenes and tables do not clash with the other chapters'.
   The engine loads one chapter at a time (Chapters.load), which makes its REGIONS, DUELS and CHAPTER the live ones. */
Chapters.define(1, () => {


/* ---------- regions ---------- */
const REGIONS = {
  hunt: {
    w: 2400, h: 1600, seed: 5, spawn: [220, 820, 0], trees: 150,
    pal: {
      grass: ['#6f8a45', '#7f9a50', '#5c7a3a'], light: '#a8b868', dark: '#3e5a2a', path: '#c8b080', pathDark: '#8a7450',
      water: '#4d7f8c', waterLight: '#a8d0d0', bank: '#5a5a3a', shallow: '#7fa8a8', tree: ['#33502a', '#4a6a34', '#7f9a50'],
      trunk: '#3a2a1c', rock: '#8a8378', rockDark: '#5a5448', flowers: ['#f2c6c9', '#f4e3a0', '#ffffff'],
      tint: 'rgba(255,190,140,0.08)', leaf: '#f2c6c9', leafN: 22, wind: 0.6, mood: 'calm',
    },
    paths: [[[0, 820], [300, 820], [520, 800]], [[520, 800], [800, 760], [1100, 700], [1400, 660], [1600, 640]]],
    water: [{ pts: [[1720, -30], [1680, 300], [1740, 640], [1700, 1000], [1760, 1300], [1720, 1640]], w: 84, fords: [[1712, 1000, 66]] }],
    clear: [[540, 800, 260], [1560, 650, 150], [1880, 620, 130], [1712, 1000, 90]],
    groves: [[1000, 1250, 260, 22], [900, 300, 240, 18], [2100, 300, 220, 14], [2150, 1250, 260, 18]],
    props: [
      { type: 'tent', x: 470, y: 700, col: '#8e2b22' }, { type: 'tent', x: 620, y: 670, col: '#2d3b5e' }, { type: 'tent', x: 410, y: 900, col: '#8e2b22' },
      { type: 'fire', x: 560, y: 830 }, { type: 'flowers', x: 1200, y: 920, r: 130 }, { type: 'flowers', x: 820, y: 1020, r: 100 },
      { type: 'rock', x: 1300, y: 450, r: 26 }, { type: 'rock', x: 1020, y: 560, r: 18 },
    ],
    deer: [[1150, 980], [1200, 1040], [1260, 960], [1000, 500], [1080, 450], [1320, 1180]],
  },
  wild: {
    w: 2800, h: 1800, seed: 17, spawn: [160, 950, 0], trees: 170,
    pal: {
      grass: ['#9a8448', '#a89050', '#86733c'], light: '#c8b070', dark: '#5a4a28', path: '#c9a878', pathDark: '#7d6440',
      water: '#4a6a70', waterLight: '#9ab8b8', bank: '#5a4a30', shallow: '#7a9a98', tree: ['#6a2e16', '#a8562a', '#d89a40'],
      trunk: '#2a1c12', rock: '#8a7a6a', rockDark: '#4a3e34', flowers: null,
      tint: 'rgba(255,130,60,0.09)', leaf: '#e0893a', leafN: 34, wind: 1.0, mood: 'wild',
    },
    paths: [
      [[0, 950], [400, 940], [760, 920], [1000, 880], [1250, 780], [1600, 880], [1900, 900], [2100, 900], [2300, 790], [2450, 700]],
      [[1000, 880], [1020, 1100], [1060, 1330]], [[1250, 780], [1250, 690]],
    ],
    cliffs: [
      { pts: [[1900, -40], [1960, 300], [2040, 600], [2060, 790]], w: 110 },
      { pts: [[2060, 1010], [2020, 1300], [1960, 1600], [1940, 1840]], w: 110 },
      { pts: [[2300, -40], [2380, 250], [2500, 460], [2650, 500], [2840, 500]], w: 100 },
    ],
    clear: [[1250, 650, 180], [1060, 1420, 160], [2000, 900, 170], [2380, 740, 170], [2580, 640, 200], [760, 920, 170], [160, 950, 120]],
    groves: [[600, 500, 300, 26], [600, 1400, 300, 26], [1500, 1400, 260, 20], [1500, 350, 240, 18], [2500, 1300, 300, 24]],
    props: [
      { type: 'fire', x: 1250, y: 645 },
      { type: 'bedroll', x: 1180, y: 600, a: 0.3, col: '#6d7a8a' }, { type: 'bedroll', x: 1320, y: 700, a: -0.4, col: '#8a6a44' }, { type: 'bedroll', x: 1300, y: 590, a: 0.8, col: '#5a4a62' },
      { type: 'vista', x: 1060, y: 1440 },
      { type: 'rocks', x: 2440, y: 830, r: 50, n: 5 },
      { type: 'cave', x: 2575, y: 560 },
      { type: 'rock', x: 1720, y: 760, r: 22 }, { type: 'rock', x: 900, y: 1100, r: 20 },
    ],
  },
};

/* ---------- duels ---------- */
const DUELS = [
  {
    num: 'I', title: 'The Sparring at Dawn', where: 'Royal hunting grounds, Arabia', theme: 'dawn', spar: true,
    lesson: 'Read his guard. Cut where it is open: {J} high, {K} low.',
    sparLine: 'Shermadin lowers his wooden blade, laughing. "Enough, my lord, enough!"',
    foe: { name: 'Shermadin', look: 'shermadin', hp: 60, comp: 60, scale: 0.98,
      ai: { wind: [0.8, 1.0], heavyChance: 0, combo: 0, comboChance: 0, think: [1.1, 1.7], aggro: 0.35, switch: 0.35, dmg: 7, reach: 125, speed: 110, compRegen: 4 } },
  },
  {
    num: 'II', title: 'The Road Bandit', where: 'The road through the wild country', theme: 'road',
    lesson: 'Tap {L} the moment the gold glint flashes to parry.', spareLine: 'He limps away into the dust. What you give away is yours.',
    foe: { name: 'Road bandit', look: 'bandit', hp: 100, comp: 80, scale: 1.0,
      ai: { wind: [0.45, 0.62], heavyChance: 0, combo: 1, comboChance: 0.45, think: [0.7, 1.1], aggro: 0.6, switch: 0.3, dmg: 11, reach: 128, speed: 150, compRegen: 5 } },
  },
  {
    num: 'III', title: 'The Robber Chief', where: 'The pass below the cliffs', theme: 'dusk',
    lesson: 'A red glint cannot be blocked. Dodge back with {Space}.', spareLine: 'He limps away into the dark. What you give away is yours.',
    foe: { name: 'Robber chief', look: 'chief', hp: 170, comp: 110, scale: 1.12,
      ai: { wind: [0.4, 0.65], heavyWind: [0.62, 0.85], heavyChance: 0.35, combo: 2, comboChance: 0.5, think: [0.55, 0.95], aggro: 0.7, switch: 0.4, dmg: 13, heavyDmg: 26, reach: 140, speed: 160, compRegen: 6 } },
  },
];


/* ---------- the verse ---------- */
const VERSE = {
  title: 'A shairi at the overlook',
  sub: 'Rustaveli\'s verse form: four long lines that all end on one rhyme.',
  lines: ['The sun goes down behind the hills, a fire without a flame,', 'and somewhere in this empty land a stranger weeps a name;'],
  slots: [
    { options: ['the wind is cold and bitter here, and I am growing tired,', 'I swore that I would find him, though the years may bring me shame,', 'the birds fly south, the river runs, the shadows stretch away,'], correct: 1 },
    { options: ['and so I will ride home again and sleep inside the hall.', 'the mountains are so very large, and I am very small.', 'for what is given freely is the only thing we claim.'], correct: 2 },
  ],
  reward: 'Your heart is steadier for it: +15 max health in every duel from now on.',
};

/* ---------- scenes: Arabia ---------- */
function* sceneIntro() {
  yield act(() => { Fade.a = 1; Fade.to(1); Music.set('court'); });
  yield card([
    { small: 'Tiger\'s Skin', title: 'Chapter 1: The Weeping Knight', sub: 'After Shota Rustaveli\'s The Knight in the Panther\'s Skin' },
    'In Arabia there ruled a king named Rostevan: just, generous, and growing old.',
    'He had no son, only a daughter, Tinatin, as bright as the sun. He asked his viziers whether she should rule after him. "A lion\'s cubs are lions alike," they answered, "be they male or female."',
    'So while he still lived, he set the crown on her head with his own hands. That same day Tinatin opened her treasury and gave everything away, as her father had taught her: what you give away is yours; what you keep is lost.',
    'Yet at the feast the old king hung his head. No one in Arabia, he said, had learned the knightly arts from him, except his commander Avtandil, and him only a little.',
    'Avtandil, who loved Tinatin in secret, smiled, and challenged his king to a contest of the bow. So at dawn they rode out to the royal hunting grounds.',
  ], 'palace');
  yield act(() => { Story.flag('introDone'); Story.enterRegion('hunt'); });
  yield fade(0, 1.2);
  yield narrate('The royal hunting grounds, at dawn. Ride with WASD or the arrow keys, and hold Shift to gallop. The gold star always points to what comes next.');
}

function* talkKing() {
  const S = Story;
  if (!S.has('talkedKing')) {
    yield say('King Rostevan', 'Avtandil. Have you come to smile at me again, the way you smiled at the feast last night?');
    yield say('Avtandil', 'My king, you said no man in Arabia was your equal with the bow. I only asked leave to prove you wrong.');
    yield say('King Rostevan', 'Ha! You challenge your king? Good. That is the first thing that has made me laugh in a month. The wager stands: whoever loses goes bareheaded for three days.');
    yield say('King Rostevan', 'Twelve of my men will bring my arrows and count my kills. Shermadin alone will do the same for you, and they will tell us the truth.');
    yield say('King Rostevan', 'But first, loosen your arm. Shermadin has been telling everyone that his wooden sword is quicker than your steel.');
    yield act(() => S.flag('talkedKing'));
  } else if (!S.has('sparred')) yield say('King Rostevan', 'Go on, then. Shermadin is by the tents, sharpening his tongue.');
  else yield say('King Rostevan', 'Patience. Let us see what the beaters drive out of the reeds.');
}
function* talkShermadin() {
  if (!Story.has('talkedKing')) { yield say('Shermadin', 'My lord! The king has been asking for you. He is by the fire.'); return; }
  if (!Story.has('sparred')) {
    yield say('Shermadin', 'My lord! They say you have grown slow, sitting all day at court.');
    const c = yield choose('Avtandil', 'Slow? Pick up your stick, Shermadin.', ['Spar with him. (Begins Duel I.)', 'Not yet.']);
    if (c === 1) { yield say('Shermadin', 'Whenever you are ready, my lord. I will be right here, getting faster.'); return; }
    yield duel(0);
    yield say('Shermadin', 'Fine, fine! Your arm is as quick as ever. I will stop telling stories.');
    yield say('Shermadin', 'The beaters are driving in the herds. The king has ridden on across the plain; we will find him resting by the stream.');
    yield act(() => { Story.flag('sparred'); Story.populate(); });
  } else yield say('Shermadin', 'Look at the king, my lord. He is smiling again.');
}
const SERVANT_LINES = [
  'The beaters went out before dawn, my lord. The deer are by the flowering meadow.',
  'Tinatin gave away her whole treasury yesterday. Every soldier in the camp is wearing something of hers.',
  'They say Tinatin will rule as well as her father. I hope I live to see it.',
];

function* sceneStream() {
  const knight = World.npc('knight'), horse = World.npc('knightHorse');
  yield narrate('All morning the king and Avtandil shot across the plain, until the game fled into the woods where no horse could follow. Now they rest in the shade by the stream, and the counters come to give their verdict.');
  yield say('King\'s man', 'We will tell the truth, my king, and you may kill us for it. You shot well. But Avtandil killed more than you by a score, and he missed nothing he aimed at.');
  yield say('King Rostevan', 'Then I go bareheaded for three days, and gladly! I taught him that arm myself.');
  yield focusOn(1780, 630);
  yield say('King Rostevan', 'Avtandil, look. Across the water. Who is that?');
  yield wait(0.4);
  yield narrate('A knight sat on the far bank, holding a black horse by the reins. He wore a panther\'s skin, and a hat of panther skin, and he held a whip thicker than a man\'s arm. He was weeping, and his tears fell into the stream.');
  yield say('King Rostevan', 'I have never seen him at my court. You there: go and ask him who he is, and bring him to me.');
  yield walk('serv1', 1810, 610, 90);
  yield say('King\'s man', 'My lord knight! The king of Arabia asks your name. Will you come and speak with him?');
  yield wait(0.8);
  yield narrate('The knight did not look up. He did not seem to hear a word.');
  yield walk('serv1', 1570, 560, 100);
  yield say('King\'s man', 'My king, he did not even turn his head. He only weeps.');
  yield say('King Rostevan', 'He ignores a king? Then take your weapons and bring him by force. All twelve of you, go!');
  yield act(() => { knight.weeping = false; World.face(knight, 1700, 650); });
  yield narrate('At the clank of their armour the stranger looked up at last. He wiped away his tears, made fast his sword and quiver, and mounted his horse.');
  yield act(() => { horse.visible = false; knight.mounted = true; knight.horse = '#1c1714'; });
  yield walkAll([['serv1', 1795, 585], ['serv2', 1790, 650], ['serv3', 1800, 715]], 120);
  yield act(() => sfx('clang'));
  yield wait(0.3);
  yield act(() => sfx('clang'));
  yield narrate('When they laid hands on him, he never drew his sword. He dashed one man against another, and struck with his whip, and men fell dead on the bank.');
  yield walkAll([['serv1', 1600, 520, 220], ['serv2', 1560, 700, 220], ['serv3', 1620, 800, 220]]);
  yield say('King Rostevan', 'After him! Avtandil, ride!');
  yield walk('knight', 2050, 450, 230);
  yield walk('knight', 2380, 160, 280);
  yield act(() => { knight.visible = false; });
  yield fade(1, 0.8);
  yield narrate('The king and Avtandil mounted and rode after him. When the stranger saw the king coming, he struck his horse with his whip, and in that moment he was gone, as if the earth had swallowed him. They found no hoofprint, no trace at all.');
  yield act(() => { World.focus = null; Story.flag('streamSeen'); });
  yield* sceneTinatin();
}

function* sceneTinatin() {
  yield act(() => { Fade.a = 1; Fade.to(1); });
  yield card([
    'The king went home in silence, and the harps fell silent in his hall.',
    'Tinatin counselled him: "If he was a man of flesh, others will have seen him. Send men to the four corners of the world, and you will know." For a year the king\'s men searched, and came back with nothing.',
    '"Then he was an evil spirit, sent to spoil my joy," said the king, and he put away his grief. But Tinatin could not put it away. At last she sent for Avtandil.',
  ], null);
  yield act(() => {
    Stage.open('hall', [
      { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 430, facing: 1 },
      { id: 'tin', name: 'Tinatin', look: 'tinatin', x: 850, facing: -1 },
    ]);
    Music.set('court');
  });
  yield fade(0, 0.8);
  yield say('Tinatin', 'Avtandil. Do you remember the stranger you and my father saw by the stream, wiping away his tears?');
  yield say('Avtandil', 'I remember him, my queen. I have not slept well since.');
  yield say('Tinatin', 'Nor have I. Since that day I cannot stop thinking of him. I know that you love me; I have seen it from afar. So I ask this of you, as a knight and as my lover: find him, to the ends of the earth.');
  yield say('Tinatin', 'Search three years. If you find him, come back and tell me, and I will be yours. If you do not, I will believe he was a vision, and you will find me waiting, unfaded.');
  yield say('Tinatin', 'And I swear it: if I marry anyone but you, even if the sun itself became a man for me, may I be shut out of Paradise forever.');
  yield act(() => { Stage.actor('avt').base = 'kneel'; });
  const c = yield choose('Avtandil', 'Avtandil kneels before the queen.', ['"I swear it. I will find him, or die searching."', '"I will try, my queen, though I do not know where the world ends."']);
  yield act(() => { Stage.actor('avt').base = 'heart'; });
  if (c === 0) {
    yield say('Avtandil', 'I swear it. I will find him, or die searching.');
    yield say('Tinatin', 'Then go with my blessing. A man who keeps his oath is worth more than a king\'s treasury.');
  } else {
    yield say('Avtandil', 'I will try, my queen, though I do not know where the world ends.');
    yield say('Tinatin', 'An honest answer. Doubt is no shame, so long as you do not stop walking.');
  }
  yield act(() => Story.ledgerAdd('oath', c === 0
    ? 'To Tinatin: find the knight in the panther skin within three years, or die searching. (Sworn with pride.)'
    : 'To Tinatin: find the knight in the panther skin within three years. (Sworn honestly, with doubt.)'));
  yield say('Avtandil', 'The king will never let his commander go for three years. But he will let me ride the borders, to proclaim your reign and bring the rebels to heel. I will ask for that.');
  yield fade(1, 0.8);
  yield act(() => Stage.close());
  yield card([
    'The king gave his leave gladly, and kissed Avtandil like a son.',
    'Avtandil rode to his own city and made his faithful Shermadin lord in his place. "Wait for me three years," he told him. "If I do not come back, tell the king I am dead, and give my treasure to the poor." Then he slipped away from his own men, and rode out alone.',
    'He searched the whole face of the earth, asking every traveller he met. No one had seen a knight in a panther\'s skin.',
    'Two years and nine months went by. He had decided to turn home when, in a wild country where he had seen no man for a month...',
  ], 'road');
  yield act(() => { Story.flag('leftHome'); Story.enterRegion('wild'); });
  yield fade(0, 1);
  yield narrate('The wild country, nearly three years later. Somewhere out here is the knight. The gold star points the way; the white feather marks something you may do if you wish.');
}

/* ---------- scenes: the wild country ---------- */
function* sceneAmbush() {
  const p = World.player, b = World.npc('bandit');
  yield act(() => { b.visible = true; b.x = p.x + 260; b.y = p.y - 60; });
  yield walk('bandit', p.x + 80, p.y - 8, 170);
  yield act(() => World.face(b, p.x, p.y));
  yield say('Road bandit', 'That\'s a fine horse, stranger. A fine sword, too. Leave them both and walk on, and you keep your skin.');
  const c = yield choose('Avtandil', 'I have ridden for three years. I am in no mood for this.', ['Draw your sword.', 'Offer him your purse instead.']);
  if (c === 1) {
    yield say('Road bandit', 'Your purse? Ha! I\'ll take the purse AND the horse.');
    yield act(() => Story.ledgerAdd('deed', 'Offered a road bandit your purse rather than your sword. He wanted both.'));
  }
  const r = yield duel(1);
  yield* afterMercy(r, 'road bandit');
  yield act(() => { b.visible = false; Story.flag('banditDone'); });
}
function* afterMercy(r, label) {
  yield act(() => Story.ledgerAdd('deed', r && r.mercy === 'spare' ? `Spared the ${label}.` : `Showed no mercy to the ${label}.`));
}
function* talkTraveller() {
  if (Story.has('travellersMet')) { yield say('Traveller', 'East, through the pass, toward the cliffs. He rides slowly. God keep you, rider.'); return; }
  yield say('Traveller', 'Peace, rider! We took you for a brigand. Help us if you can, or weep with us if you cannot.');
  yield say('Traveller', 'We are three brothers, from a fortress in Khataeti. We came here to hunt, and today we sent our men home and stayed to settle which of us three is the best archer.');
  yield say('Traveller', 'Then a knight came riding by on a black horse, clad in a panther\'s skin, as bright as the sun. We were bold, and wanted to seize him. Our youngest brother begged for the honour.');
  yield say('Traveller', 'The knight had no sword in his hand. He struck our brother once on the head with his whip, and rode on as if nothing had happened.');
  yield say('Avtandil', 'Nearly three years, and at last. Which way did he go?');
  yield say('Traveller', 'East, through the pass, toward the cliffs. He was not hurrying. Ride now and you may still see his dust.');
  const c = yield choose('Avtandil', 'Their wounded brother lies by the fire, pale, his head bleeding.', ['Give them your camp, your fire and your meat, and let the wounded man rest.', 'Thank them and ride on.']);
  if (c === 0) {
    yield say('Traveller', 'You are kind, stranger. What you give away is yours, the old people say. What you keep is lost.');
    yield act(() => { Story.state.maxHp += 10; Story.ledgerAdd('deed', 'Gave your camp and your meat to the wounded brothers. (+10 max health)'); });
  } else yield say('Traveller', 'Go well, then.');
  yield act(() => Story.flag('travellersMet'));
}
function* talkWounded() {
  yield say('Wounded traveller', 'One blow, with a whip. He did not even look angry, only sad. I have never seen a face so beautiful, or so full of grief.');
}
function* sceneVerse() {
  yield narrate('From the overlook the whole wild country lay below, gold and red with autumn. Avtandil sat on the warm rock and let the words come.');
  yield shairi(VERSE);
  yield act(() => {
    Story.state.maxHp += 15; Story.flag('verseDone');
    Story.ledgerAdd('deed', 'Composed a shairi at the overlook. (+15 max health)');
    const v = World.npc('vista'); if (v) v.visible = false;
  });
}
function* sceneChief() {
  yield focusOn(2010, 900);
  yield say('Robber chief', 'Stop there. This pass is mine, and everyone who crosses it pays. You look like a man who can pay a great deal.');
  yield say('Avtandil', 'I am looking for a knight in a panther\'s skin.');
  yield say('Robber chief', 'Then you are a fool twice over. Whatever passed this way, it did not stop to pay me, and neither will you, it seems. Pay me, or bleed.');
  yield focusOn(null);
  const r = yield duel(2);
  yield* afterMercy(r, 'robber chief');
  yield act(() => { for (const id of ['chief', 'hench1', 'hench2']) { const n = World.npc(id); if (n) n.visible = false; } Story.flag('chiefDone'); });
  yield narrate('His men scatter into the rocks. The pass is open. Avtandil followed the knight\'s trail for two days and two nights, without stopping to eat, until high cliffs rose before him, full of caves.');
}
function* sceneCave() {
  yield narrate('"If I ride up to a madman, one of us will kill the other," Avtandil told himself. He tied his horse at the foot of a great tree, climbed it, and watched.');
  yield act(() => {
    World.player.mounted = false;
    World.focus = { x: 2600, y: 640 };
    World.addNpc({ id: 'tariel', name: 'Tariel', look: 'tariel', x: 2860, y: 700, ang: Math.PI, mounted: true, horse: '#1c1714', ghost: true });
  });
  yield walk('tariel', 2640, 640, 150);
  yield act(() => { const a = World.npc('asmat'); a.visible = true; a.x = 2575; a.y = 590; });
  yield walk('asmat', 2585, 625, 50);
  yield narrate('A young woman in a black mantle came out of the cave to meet him. They held each other and wept until the rocks rang with it. Then she led his horse inside, and they went in together.');
  yield wait(0.8);
  yield narrate('At dawn she saddled the black horse for him. They wept again, and he rode away across the plain, back the way he had come.');
  yield walk('tariel', 2860, 760, 220);
  yield act(() => { World.npc('tariel').visible = false; World.focus = null; World.player.mounted = true; Story.flag('caveSeen'); });
  yield narrate('The woman stood alone at the mouth of the cave. "God has arranged this well for me," thought Avtandil. "She will tell me who he is, and I need not fight him."');
}
function* sceneAsmat() {
  yield fade(1, 0.6);
  yield act(() => {
    Stage.open('caveDusk', [
      { id: 'avt', name: 'Avtandil', look: 'avtandil', x: 380, facing: 1 },
      { id: 'asm', name: 'Asmat', look: 'asmat', x: 760, facing: -1 },
    ], { leaves: 14 });
    Music.set('sad');
  });
  yield fade(0, 0.6);
  yield narrate('Avtandil rode up to the cave. The woman ran out, thinking her lord had come back. When she saw a stranger\'s face she cried out and fled for the rocks, but he leapt from his horse and caught her like a partridge in a net.');
  yield say('Asmat', 'Tariel! Tariel, help me!');
  yield say('Avtandil', 'Hush. What harm can I do you? I am only a man. Tell me who he is, the knight who just rode away, and I will do nothing else to you.');
  yield say('Asmat', 'If you are mad, come to your senses and let me go. Ask me once, and a hundred times I will tell you no. That story cannot even be written with a pen.');
  const c = yield choose('Avtandil', 'Nearly three years, and the only person who knows will not speak.', ['Seize her by the hair, and put your knife to her throat.', 'Let her go, sit down apart from her, and weep.']);
  if (c === 0) {
    yield say('Avtandil', 'Tell me, or as God may kill my enemies, so I will kill you.');
    yield say('Asmat', 'Then kill me. Death would only free me from weeping. Dead, I will have no head to answer you with.');
    yield narrate('"This is not the way," Avtandil told himself. He let her go, sat down apart from her, and began to weep.');
    yield act(() => Story.ledgerAdd('deed', 'Seized Asmat and put a knife to her throat; then let her go and wept.'));
  } else {
    yield narrate('"Force will not open her," Avtandil told himself. He let her go, sat down apart from her, and began to weep.');
    yield act(() => Story.ledgerAdd('deed', 'Caught Asmat, then let her go and pleaded with tears.'));
  }
  yield narrate('She sat frowning a long while. But seeing him weep, her heart softened, and she wept too.');
  yield act(() => { Stage.actor('avt').base = 'kneel'; });
  yield say('Avtandil', 'Sister, a lover is pitied even by his enemies. I am a lover. My sun sent me to find that knight, and for nearly three years I have searched the world. Make me your prisoner or set me free; give me life, or kill me.');
  yield act(() => { Stage.actor('avt').base = 'stand'; });
  yield say('Asmat', 'That is better than what you tried before. You have found in me a sister, more than a sister.');
  yield say('Asmat', 'His name is Tariel. I am Asmat. More than that I cannot tell you; his story, only he can tell. Wait here. He may come soon, or late; I never know.');
  yield fade(1, 1);
  yield act(() => {
    Stage.open('caveNight', [
      { id: 'avt', name: 'Avtandil', look: 'avtandil', x: -160, facing: 1 },
      { id: 'asm', name: 'Asmat', look: 'asmat', x: 680, facing: -1 },
      { id: 'tar', name: 'Tariel', look: 'tariel', x: 1380, facing: -1 },
    ], { fire: [520, GROUND + 8] });
  });
  yield card(['They heard a splash in the stream below. Tariel was coming back, far sooner than Asmat had thought. She hid Avtandil inside the cave.'], null);
  yield fade(0, 1);
  yield stageWalk('tar', 900);
  yield act(() => { Stage.actor('tar').base = 'grief'; });
  yield say('Asmat', 'Why have you come back so soon, my lord?');
  yield say('Tariel', 'I came upon a king hunting on the plain, with a great army. I could not bear to see men. I hid in the woods, and came home.');
  yield say('Asmat', 'You roam alone with the beasts, and you will speak to no man. If I found you a man who came to you of his own free will, would you swear not to kill him, nor do him any harm?');
  yield say('Tariel', 'If you can show me such a man, I will be glad of it. By the love of her for whom I wander, I swear: I will do him no harm.');
  yield act(() => { Stage.actor('tar').base = 'stand'; });
  yield stageWalk('avt', 360);
  yield narrate('When they saw each other, they were not shy, though they were strangers. They embraced and kissed, and sat down together, and wept.');
  yield say('Tariel', 'Who are you? Where have you come from?');
  yield say('Avtandil', 'I am Avtandil, of the court of Arabia. Do you remember the king by the stream, whose men you struck down with your whip? I was with him. My lady, his daughter, sent me to find you.');
  yield say('Tariel', 'I remember. I pitied your king, for his crown\'s sake, so I did not touch him. I only fled.');
  yield say('Tariel', 'You have searched the world for a stranger because a lover must pity a lover. Then you have earned the truth. I will tell you who I am, and why I wear the skin of a panther, even if the telling burns me. It begins in India.');
  yield act(() => Story.flag('asmatMet'));
  yield* sceneEnd();
}
function* sceneEnd() {
  yield fade(1, 1.2);
  yield act(() => Stage.close());
  const L = Story.chapterLedger().map(e => (e.kind === 'oath' ? '◆ ' : '• ') + e.text).join('\n');
  yield card([
    { small: 'End of Chapter 1', title: 'The Weeping Knight' },
    'Avtandil\'s oath ledger:\n' + (L || 'Empty.'),
  ], 'night');
  yield act(() => Story.nextChapter());
}

/* ---------- chapter hooks: who is where, what triggers what, where the star points ---------- */
const CHAPTER = {
  num: 1, short: 'Chapter 1', title: 'Chapter 1: The Weeping Knight', saveKey: 'tigersSkin.ch1',
  hero: { name: 'Avtandil', look: 'avtandil' }, maxHp: 100,
  titleBg: 'dusk', titleLeaf: '#e0893a',
  demo: [
    { name: 'Avtandil', look: 'avtandil', x: 470, facing: 1, state: 'stand' },
    { name: 'Tariel', look: 'tariel', x: 810, facing: -1, state: 'grief' },
  ],
  intro: sceneIntro,
  resume(f) {
    if (!f.introDone) return { scene: sceneIntro };
    const region = f.leftHome ? 'wild' : 'hunt';
    if (f.asmatMet) return { region, scene: sceneEnd };
    if (f.streamSeen && !f.leftHome) return { region, scene: sceneTinatin };
    return { region };
  },
  populate(f, add, key) {
    if (key === 'hunt') {
      if (!f.sparred) {
        add({ id: 'rostevan', name: 'King Rostevan', look: 'rostevan', x: 660, y: 790, ang: Math.PI, talk: talkKing });
        add({ id: 'shermadin', name: 'Shermadin', look: 'shermadin', x: 700, y: 900, ang: Math.PI, talk: talkShermadin });
        SERVANT_LINES.forEach((line, i) => add({ id: 'camp' + i, name: 'King\'s man', look: 'servant', x: [330, 540, 470][i], y: [720, 610, 990][i], ang: Math.random() * TAU, talk: function* () { yield say('King\'s man', line); } }));
      } else if (!f.streamSeen) {
        add({ id: 'rostevan', name: 'King Rostevan', look: 'rostevan', x: 1600, y: 600, ang: 0, mounted: true, talk: talkKing });
        add({ id: 'shermadin', name: 'Shermadin', look: 'shermadin', x: 1560, y: 720, ang: 0, talk: talkShermadin });
        add({ id: 'serv1', name: 'King\'s man', look: 'servant', x: 1555, y: 545, ang: 0, ghost: true });
        add({ id: 'serv2', name: 'King\'s man', look: 'servant', x: 1520, y: 760, ang: 0, ghost: true });
        add({ id: 'serv3', name: 'King\'s man', look: 'servant', x: 1620, y: 790, ang: 0, ghost: true });
        add({ id: 'knightHorse', name: 'Black horse', look: 'tariel', x: 1905, y: 600, ang: -2.2, mounted: true, riderless: true, horse: '#1c1714', ghost: true });
        add({ id: 'knight', name: 'The knight', look: 'tariel', x: 1865, y: 640, ang: Math.PI, weeping: true, ghost: true });
      }
    } else if (key === 'wild') {
      if (!f.banditDone) add({ id: 'bandit', name: 'Road bandit', look: 'bandit', x: 900, y: 860, visible: false, ghost: true });
      add({ id: 'trav', name: 'Traveller', look: 'traveller', x: 1215, y: 595, ang: 0.4, talk: talkTraveller });
      add({ id: 'wounded', name: 'Wounded traveller', look: 'traveller', x: 1290, y: 665, ang: 0.3, pose: 'lie', talk: talkWounded, reach: 70 });
      [[1185, 680], [1320, 610], [1205, 545], [1330, 560]].forEach(([x, y], i) => add({ id: 'tr' + i, name: 'Traveller', look: 'traveller', x, y, ang: Math.atan2(645 - y, 1250 - x), talk: talkTraveller }));
      if (!f.verseDone) add({ id: 'vista', name: 'Overlook', spot: true, x: 1060, y: 1440, reach: 120, prompt: 'Sit and compose a verse', talk: sceneVerse });
      if (!f.chiefDone) {
        add({ id: 'chief', name: 'Robber chief', look: 'chief', x: 2010, y: 900, ang: Math.PI });
        add({ id: 'hench1', name: 'Robber', look: 'bandit', x: 2040, y: 845, ang: Math.PI });
        add({ id: 'hench2', name: 'Robber', look: 'bandit', x: 2040, y: 955, ang: Math.PI });
      }
      add({ id: 'asmat', name: 'Asmat', look: 'asmat', x: 2585, y: 625, ang: Math.PI * 0.75, visible: !!f.caveSeen, talk: sceneAsmat, prompt: 'Speak with the woman' });
    }
  },
  trigger(f, key, near) {
    if (key === 'hunt') {
      if (f.sparred && !f.streamSeen && near(1580, 650, 190)) return sceneStream;
    } else if (key === 'wild') {
      if (!f.banditDone && near(720, 925, 120)) return sceneAmbush;
      else if (!f.chiefDone && near(1880, 900, 130)) return sceneChief;
      else if (f.chiefDone && !f.caveSeen && near(2400, 760, 165)) return sceneCave;
    }
    return null;
  },
  objective(f, k) {
    const o = (text, x, y) => ({ text, x, y });
    if (k === 'hunt') {
      const n = id => World.npc(id) || { x: 0, y: 0 };
      if (!f.talkedKing) return o('Speak with King Rostevan', n('rostevan').x, n('rostevan').y);
      if (!f.sparred) return o('Spar with Shermadin', n('shermadin').x, n('shermadin').y);
      if (!f.streamSeen) return o('Join the king at the stream', 1580, 640);
    } else if (k === 'wild') {
      if (!f.travellersMet) return o('Search for the knight in the panther skin', 1250, 600);
      if (!f.chiefDone) return o('Ride east, toward the cliffs', 1880, 900);
      if (!f.caveSeen) return o('Find the cave in the cliffs', 2400, 760);
      if (!f.asmatMet) { const a = World.npc('asmat'); return o('Speak with the woman at the cave', a.x, a.y); }
    }
    return null;
  },
  side(f, k) {
    if (k === 'wild' && !f.verseDone) return { text: 'Optional: compose a verse at the overlook', x: 1060, y: 1440 };
    return null;
  },
};

return { REGIONS, DUELS, CHAPTER };
});
