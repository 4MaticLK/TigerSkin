'use strict';
/* Dev tool: balance-test a chapter's duels with a bot that plays like a person.
   In the browser console of the game page (load the chapter whose duels you are testing first):
     const s = document.createElement('script'); s.src = 'tools/duelsim.js'; document.body.append(s);
     Chapters.load(2);
     matrix([120, 120, 120, 135])        // max health the hero has at each duel
   The bot sees a glint and reacts after a human-like delay (sometimes not at all), parries gold, dodges red,
   punishes openings, and pokes the unguarded line. It drives Duel.update itself, faster than real time,
   so run it in a tab nobody is playing in. */
window.SKILLS = {
  casual: { react: 0.27, jit: 0.06, err: 0.25, punish: 0.36, poke: 1.1 },
  average: { react: 0.23, jit: 0.05, err: 0.15, punish: 0.34, poke: 0.8 },
  good: { react: 0.19, jit: 0.04, err: 0.08, punish: 0.33, poke: 0.6 },
};
window.simDuel = function (idx, maxHp, skill, trials, cap = 180) {
  const dt = 1 / 60;
  const out = [];
  for (let n = 0; n < trials; n++) {
    Duel.start(idx, { maxHp });
    let t = 0;
    let lastAtk = null;
    let sched = null;
    let nextCut = 0;
    const R = () => Math.max(0.12, skill.react + (Math.random() - 0.5) * 2 * skill.jit);
    for (const k in hit) delete hit[k];
    hit['enter'] = true;
    Duel.update(dt);
    delete hit['enter'];
    while (t < cap) {
      const D = Duel.debug;
      const p = D.player;
      const e = D.foe;
      if (D.scene === 'end') break;
      if (e.atk && e.glinted && e.atk !== lastAtk) {
        lastAtk = e.atk;
        sched = { at: t + R(), heavy: e.atk.heavy, miss: Math.random() < skill.err };
      }
      if (sched && t >= sched.at) {
        if (sched.heavy) hit[' '] = true;
        else if (!sched.miss) hit['l'] = true;
        sched = null;
      }
      const d = Math.abs(e.x - p.x);
      if (!hit['l'] && !hit[' '] && !sched && (p.state === 'idle' || p.state === 'block')) {
        const open = ['parried', 'broken', 'overextended'].includes(e.state);
        const soft = ['hurt', 'idle', 'switch', 'recover'].includes(e.state) && e.chain < 2;
        if (d < 128 && t >= nextCut && (open || soft)) {
          const line =
            open || e.state === 'hurt' || e.state === 'switch'
              ? 'high'
              : e.guard === 'high'
                ? 'low'
                : 'high';
          hit[line === 'high' ? 'j' : 'k'] = true;
          nextCut = t + (open ? skill.punish : skill.poke);
        }
      }
      down['d'] = d > 125;
      Duel.update(dt);
      for (const k in hit) delete hit[k];
      t += dt;
    }
    down['d'] = false;
    const D = Duel.debug;
    out.push({
      win: D.player.hp > 0 && D.foe.hp <= 0,
      hp: D.player.hp,
      max: maxHp,
      time: D.stats.time,
      hits: D.stats.hitsTaken,
      parries: D.stats.parries,
    });
  }
  const wins = out.filter(o => o.win);
  const avg = f => +(out.reduce((s, o) => s + f(o), 0) / out.length).toFixed(1);
  return {
    win: +(wins.length / out.length).toFixed(2),
    hpLeft: wins.length
      ? Math.round((100 * wins.reduce((s, o) => s + o.hp / o.max, 0)) / wins.length)
      : 0,
    time: Math.round(avg(o => o.time)),
    hits: avg(o => o.hits),
    parries: avg(o => o.parries),
  };
};
window.matrix = function (hps, trials = 40, only) {
  const rows = [];
  for (const s of Object.keys(SKILLS)) {
    for (let i = 0; i < DUELS.length; i++) {
      if (only && !only.includes(i)) continue;
      const r = simDuel(i, hps[i], SKILLS[s], trials);
      rows.push(
        `${s.padEnd(8)} D${i} ${DUELS[i].foe.name.padEnd(20)} win ${r.win}  hpLeft ${r.hpLeft}%  ${r.time}s  hits ${r.hits}  parries ${r.parries}`,
      );
    }
  }
  return rows.join('\n');
};
