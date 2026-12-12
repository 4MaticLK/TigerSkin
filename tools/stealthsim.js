'use strict';
/* Dev tool: check that a night stealth route can be done. A bot creeps along a route of waypoints and waits
   whenever its next step would be inside a guard's view. Guards start at random points of their rounds.
   In the browser console of the game page (never in a tab someone is playing in; it stubs saving):
     const s = document.createElement('script'); s.src = 'tools/stealthsim.js'; document.body.append(s);
     Chapters.load(3); Story.state = Story.fresh();     // the chapter whose region you are testing
     stealthTrials('cityNight', [2300, 880, 0], [[2300, 870], [1990, 870], [1990, 425]], 20)
   → how often the bot reached the end, how often it was caught, and how long it took. */
window.stealthTrial = function (key, start, route, maxT = 240) {
  Story.save = () => {};
  Story.hasSave = () => false;
  Game.mode = 'play';
  Script.stop();
  Dialog.cur = null;
  Card.cur = null;
  Stage.close();
  Fade.a = 0;
  Fade.target = 0;
  Story.enterRegion(key, start);
  World.grace = 0;
  for (const n of World.npcs) {
    if (n.patrol) {
      const i = Math.floor(Math.random() * n.patrol.length);
      const j = (i + 1) % n.patrol.length;
      const k = Math.random();
      n.x = lerp(n.patrol[i][0], n.patrol[j][0], k);
      n.y = lerp(n.patrol[i][1], n.patrol[j][1], k);
      n.pi = j;
      n.waitT = Math.random() * 2;
      n.ang = Math.atan2(n.patrol[j][1] - n.y, n.patrol[j][0] - n.x);
    }
  }
  const p = World.player;
  const dt = 1 / 30;
  let wi = 0;
  let t = 0;
  let caught = 0;
  const danger = (x, y) =>
    World.npcs.some(n => {
      if (!n.patrol) return false;
      const dx = x - n.x;
      const dy = y - n.y;
      const d = Math.hypot(dx, dy);
      if (d < 80) return true;
      let da = Math.atan2(dy, dx) - n.ang;
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      return (
        d < World.sightRange(n, true, World.isLit(x, y)) * 1.15 &&
        Math.abs(da) < 0.8 &&
        World.sightClear(n.x, n.y, x, y)
      );
    });
  const keys = ['w', 'a', 's', 'd', 'shift'];
  // hold the keys for a step of dx, dy on the map; in 3D they point away from the camera, not up the map
  const creepToward = (dx, dy) => {
    const turn = View3D.isOn
      ? Math.atan2(dy, dx) - View3D.stage.view.looking
      : Math.atan2(dy, dx) + Math.PI / 2;
    down['shift'] = true;
    if (Math.cos(turn) > 0.38) down['w'] = true;
    if (Math.cos(turn) < -0.38) down['s'] = true;
    if (Math.sin(turn) > 0.38) down['d'] = true;
    if (Math.sin(turn) < -0.38) down['a'] = true;
  };
  while (t < maxT && wi < route.length) {
    const [tx, ty] = route[wi];
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 20) {
      wi++;
      continue;
    }
    for (const k of keys) down[k] = false;
    if (!danger(p.x + (dx / d) * 30, p.y + (dy / d) * 30)) {
      creepToward(dx, dy);
    }
    World.update(dt, true);
    t += dt;
    if (World.spotted) {
      caught++;
      for (const n of World.npcs) if (n.patrol) n.alert = 0;
      World.spotted = null;
      World.grace = 1.5;
    }
  }
  for (const k of keys) down[k] = false;
  return {
    reached: wi >= route.length,
    caught,
    t: Math.round(t),
    stuckAt: wi < route.length ? [Math.round(p.x), Math.round(p.y)] : null,
  };
};
window.stealthTrials = function (key, start, route, n = 20) {
  const r = [];
  for (let i = 0; i < n; i++) r.push(stealthTrial(key, start, route));
  const ok = r.filter(x => x.reached);
  return {
    reached: `${ok.length}/${n}`,
    cleanRuns: r.filter(x => x.reached && !x.caught).length,
    avgCaught: +(r.reduce((a, x) => a + x.caught, 0) / n).toFixed(2),
    avgTime: ok.length ? Math.round(ok.reduce((a, x) => a + x.t, 0) / ok.length) : null,
    stuck: r
      .filter(x => !x.reached)
      .map(x => x.stuckAt.join(','))
      .slice(0, 5),
  };
};
