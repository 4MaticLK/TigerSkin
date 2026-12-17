'use strict';
/* Dev tool: balance-test a chapter's duels with a bot that plays like a person.
   In the browser console of the game page (load the chapter whose duels you are testing first):
     const s = document.createElement('script'); s.src = 'tools/duelsim.js'; document.body.append(s);
     Chapters.load(2);
     matrix([120, 120, 120, 135])        // max health the hero has at each duel
   The bot sees a glint and reacts after a human-like delay (sometimes not at all), parries gold, dodges red,
   punishes openings, and pokes the unguarded line. A skill's `circle` is how much of the time it walks round the foe,
   and `roll` how often it dodges a red glint to the side instead of back. It drives Duel.update itself, faster than
   real time, so run it in a tab nobody is playing in. */
window.SKILLS = {
  casual: { react: 0.27, jit: 0.06, err: 0.25, punish: 0.36, poke: 1.1, circle: 0.2, roll: 0.3 },
  average: { react: 0.23, jit: 0.05, err: 0.15, punish: 0.34, poke: 0.8, circle: 0.3, roll: 0.4 },
  good: { react: 0.19, jit: 0.04, err: 0.08, punish: 0.33, poke: 0.6, circle: 0.4, roll: 0.5 },
  // never parries or dodges, only runs round the foe and cuts: this must not be a way to win
  runner: { react: 9, jit: 0, err: 1, punish: 0.34, poke: 0.6, circle: 1, roll: 0 },
};
const MOVES = ['w', 'a', 's', 'd'];
const OPEN = ['parried', 'broken', 'overextended']; // states of the foe in which every cut lands
const SOFT = ['hurt', 'idle', 'switch', 'recover']; // and in which a cut may land

// one key tapped for one frame
function tap(key) {
  hit[key] = true;
}

// one fight; returns how it went
function fightOnce(which, maxHp, skill, cap) {
  const dt = 1 / 60;
  const bot = { time: 0, lastAttack: null, answer: null, nextCut: 0, side: 'd', sideUntil: 0 };
  Duel.start(which, { maxHp, isUnseen: true });
  for (const key in hit) delete hit[key];
  tap('enter');
  Duel.update(dt);
  while (bot.time < cap && Duel.debug.scene !== 'end') {
    for (const key in hit) delete hit[key];
    for (const key of MOVES) down[key] = false;
    playOn(bot, skill, Duel.debug);
    Duel.update(dt);
    bot.time += dt;
  }
  for (const key of MOVES) down[key] = false;
  const { player, foe, stats } = Duel.debug;
  return {
    win: player.hp > 0 && foe.hp <= 0,
    hp: player.hp / maxHp,
    time: stats.time,
    hits: stats.hitsTaken,
    parries: stats.parries,
  };
}

// what the bot does in this frame
function playOn(bot, skill, { player, foe, ground }) {
  const gap = Math.hypot(foe.x - player.x, foe.z - player.z);
  if (ground.isLine) {
    down['d'] = gap > 125;
  } // the painted fight, without 3D
  else {
    move(bot, skill, gap);
  }
  watchGlint(bot, skill, foe);
  if (bot.answer && bot.time >= bot.answer.at) {
    answerBlow(bot, skill);
    return;
  }
  if (!bot.answer && ['idle', 'block'].includes(player.state)) cutIfOpen(bot, skill, foe, gap);
}

function move(bot, skill, gap) {
  down['w'] = gap > 125;
  if (bot.time > bot.sideUntil) {
    bot.side = Math.random() < 0.5 ? 'a' : 'd';
    bot.isCircling = Math.random() < skill.circle;
    bot.sideUntil = bot.time + 0.6 + Math.random();
  }
  down[bot.side] = bot.isCircling;
}

function watchGlint(bot, skill, foe) {
  if (!foe.atk || !foe.glinted || foe.atk === bot.lastAttack) return;
  bot.lastAttack = foe.atk;
  const delay = Math.max(0.12, skill.react + (Math.random() - 0.5) * 2 * skill.jit);
  const { heavy } = foe.atk;
  bot.answer = { at: bot.time + delay, heavy, isMissed: Math.random() < skill.err };
}

function answerBlow(bot, skill) {
  const { heavy, isMissed } = bot.answer;
  bot.answer = null;
  if (!heavy) {
    if (!isMissed) tap('l');
    return;
  }
  for (const key of MOVES) down[key] = false;
  if (Math.random() < skill.roll) down[bot.side] = true;
  tap(' ');
}

function cutIfOpen(bot, skill, foe, gap) {
  const isOpen = OPEN.includes(foe.state);
  const isSoft = SOFT.includes(foe.state) && foe.chain < 2;
  if (gap >= 128 || bot.time < bot.nextCut || (!isOpen && !isSoft)) return;
  const isUnguarded = isOpen || foe.state === 'hurt' || foe.state === 'switch';
  tap(isUnguarded || foe.guard === 'low' ? 'j' : 'k');
  bot.nextCut = bot.time + (isOpen ? skill.punish : skill.poke);
}

window.simDuel = function (which, maxHp, skill, trials, cap = 180) {
  const fights = [];
  for (let n = 0; n < trials; n++) fights.push(fightOnce(which, maxHp, skill, cap));
  const wins = fights.filter(fight => fight.win);
  const average = (list, of) =>
    list.length ? list.reduce((sum, fight) => sum + of(fight), 0) / list.length : 0;
  return {
    win: +(wins.length / fights.length).toFixed(2),
    hpLeft: Math.round(100 * average(wins, fight => fight.hp)),
    time: Math.round(average(fights, fight => fight.time)),
    hits: +average(fights, fight => fight.hits).toFixed(1),
    parries: +average(fights, fight => fight.parries).toFixed(1),
  };
};
window.matrix = function (hps, trials = 40, only) {
  const rows = [];
  for (const name of Object.keys(SKILLS)) {
    for (let i = 0; i < DUELS.length; i++) {
      if (only && !only.includes(i)) continue;
      const result = simDuel(i, hps[i], SKILLS[name], trials);
      rows.push(
        `${name.padEnd(8)} D${i} ${DUELS[i].foe.name.padEnd(20)} win ${result.win}  hpLeft ${result.hpLeft}%  ` +
          `${result.time}s  hits ${result.hits}  parries ${result.parries}`,
      );
    }
  }
  return rows.join('\n');
};
