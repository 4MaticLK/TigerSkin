'use strict';
/* Dev tool: draw characters side by side to compare their looks. In the console of the game page
   (in a tab nobody is playing in; it takes over the game loop's drawing until you reload the tab):
     const s = document.createElement('script'); s.src = 'tools/lineup.js'; document.body.append(s);
     lineup(['avtandil', 'tariel', 'asmat'], 'stand')         // one pose for all
     lineup(['avtandil', 'tariel'], ['guardHigh', 'strikeLow'])   // each look in each pose
   Then take a screenshot. Pass a backdrop key as the third argument (default 'dusk'). */
window.lineup = function (keys, poses = 'stand', bgKey = 'dusk', zoom = 0) {
  poses = [].concat(poses);
  Game.mode = 'play';
  Script.stop();
  Dialog.cur = null;
  Card.cur = null;
  Stage.close();
  World.region = null;
  Fade.a = 0;
  Fade.target = 0;
  const cells = [];
  for (const k of keys) for (const p of poses) cells.push([k, p]);
  // zoom > 0 draws one row that large, feet near the bottom edge, to look at details
  const per = zoom ? cells.length : Math.min(cells.length, 8);
  const rows = Math.ceil(cells.length / per);
  const sc = zoom || (rows > 1 ? 0.62 : 0.9);
  const top = zoom ? H - 30 - GROUND * sc : rows > 1 ? 40 : 60;
  const draw = () => {
    ctx.drawImage(bg(bgKey), 0, 0);
    cells.forEach(([k, p], i) => {
      const col = i % per;
      const row = Math.floor(i / per);
      const f = makeFighter({
        name: k,
        look: k,
        x: 0,
        facing: 1,
        pose: p,
        // a state that keeps the pose given: guard poses come from the fighter's own guard otherwise
        state: ['grief', 'kneel'].includes(p) ? p : 'stand',
      });
      f.pose = { ...POSES[p] };
      ctx.save();
      ctx.translate(((col + 0.5) * W) / per, row * 330 * sc + top);
      ctx.scale(sc, sc);
      drawFighter(f);
      ctx.restore();
      text(
        k + (poses.length > 1 ? ' · ' + p : ''),
        ((col + 0.5) * W) / per,
        Math.min(H - 12, row * 330 * sc + top + GROUND * sc + 22),
        15,
        '#fff4dc',
        'center',
        true,
      );
    });
  };
  Loop.render = draw;
  Loop.update = () => {};
  draw();
  return cells.length;
};
