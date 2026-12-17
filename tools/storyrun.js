'use strict';
/* Story test driver. Paste into the console of a chapter page (or run it with a browser tool) to play every
   scene of the chapter without input: dialogue and cards advance on their own, every duel is won at once,
   mini-games (the hunts, the ram) end at once with a middling score, and the given choice index is taken at each choice. It never reads, writes or deletes the real save.
   Usage: await StoryRun.run(steps, pick, { chapter })  →  { log, errors, ... }   plays one chapter from its intro;
          await StoryRun.run(steps, pick, { resume: true }) goes on from where the last run stopped, in the same chapter;
          await StoryRun.run(steps, pick, { carryOn: true }) after a run that ended a chapter plays on into the next one,
          the way the game does (ledger and health carried over). A run stops where a chapter ends.
   steps: a list of ['talk', npcId] | ['go', x, y] | ['near', npcId] (step up beside someone) | ['tick', seconds] (let the world run)
   | ['move', npcId, x, y] (put someone else there) | ['wait'] run in order once the intro is done.
   { drawEvery: n } also draws a frame after every n updates, so errors in drawing are caught.
   tools/ci/playthrough.mjs runs this file in headless Chrome with the routes in tools/ci/routes.js (npm test). */
const StoryRun = (() => {
  const log = [];
  const errors = [];
  Story.save = () => {};
  pauseBackups(true); // starting a chapter would otherwise copy the real save into the backups
  Story.hasSave = () => false;
  const realStart = Duel.start;
  let pendingDuel = null;
  Duel.start = (i, o) => {
    log.push(
      `[duel ${typeof i === 'object' ? 'field' : i}: ${(typeof i === 'object' ? i : DUELS[i]).foe.name}]`,
    );
    if (Fade.target >= 0.5) errors.push(`duel ${i} starts under a black screen`);
    pendingDuel = o;
  };
  const origOpen = Dialog.open.bind(Dialog);
  Dialog.open = (who, str, choices) => {
    log.push(
      (who ? who + ': ' : '') +
        str +
        (choices ? '\n    ' + choices.map((c, i) => `${i + 1}) ${c}`).join('\n    ') : ''),
    );
    origOpen(who, str, choices);
  };
  const cardOpen = Card.open.bind(Card);
  Card.open = (paras, bg) => {
    for (const p of paras) {
      log.push(
        '[card] ' +
          (typeof p === 'string' ? p : [p.small, p.title, p.sub].filter(Boolean).join(' / ')),
      );
    }
    cardOpen(paras, bg);
  };
  let pick = 0;
  // draw a frame after every this many updates (0: never), so a scene that breaks only when drawn is caught too
  let drawEvery = 0;
  let updates = 0;
  function settle(max = 20000) {
    for (let n = 0; n < max; n++) {
      try {
        if (pendingDuel) {
          const o = pendingDuel;
          pendingDuel = null;
          o.onEnd({ result: 'win', mercy: pick % 2 ? 'finish' : 'spare', hp: 0.6 });
        }
        if (Mini.cur && !Mini.cur.done) {
          log.push('[mini-game]');
          if (Fade.target >= 0.5) errors.push('mini-game plays under a black screen');
          // a middling score that every game reads: the hunts (hits), Chapter 5's stall (total), wager (won) and chase (caught)
          Mini.cur.result = {
            hits: 2,
            shots: 3,
            rival: 1,
            tries: 2,
            total: 100,
            sales: [],
            won: true,
            caught: true,
          };
          Mini.cur.done = true;
        }
        if (Dialog.cur && !Dialog.cur.done) {
          Dialog.cur.shown = Dialog.cur.text.length;
          if (Dialog.cur.choices) {
            const ch = Dialog.cur.choices;
            let k = Math.min(pick, ch.length - 1);
            if (/^Not yet/.test(ch[k])) k = 0;
            Dialog.cur.result = k;
          }
          Dialog.cur.done = true;
        }
        if (Card.cur) Card.cur = null;
        if (Shairi.cur && !Shairi.cur.closed) {
          Shairi.cur.done = true;
          Shairi.cur.closed = true;
        }
        Fade.a = Fade.target;
        for (const a of Stage.actors || []) {
          if (a.walkTo != null) {
            a.x = a.walkTo;
            a.walkTo = null;
          }
        }
        update(1 / 30);
        updates++;
        if (drawEvery && updates % drawEvery === 0) Loop.render();
      } catch (e) {
        errors.push(String((e && e.stack) || e));
        return;
      }
      if (Story.pending != null && !Script.active) return;
      if (
        !Script.active &&
        !Dialog.cur &&
        !Card.cur &&
        !Shairi.cur &&
        !Duel.active &&
        !Mini.cur &&
        Game.mode !== 'title'
      ) {
        return;
      }
      if (Game.mode === 'title') return;
    }
    errors.push('settle: timed out');
  }
  async function run(steps, p = 0, o = {}) {
    pick = p;
    drawEvery = o.drawEvery || 0;
    log.length = 0;
    errors.length = 0;
    if (o.resume) {
      // go on from where the last run stopped, in the same chapter
    } else if (o.carryOn) {
      if (Story.pending == null) {
        errors.push('carryOn: the last run did not end a chapter');
        return { errors: errors.slice() };
      }
      update(1 / 30);
      settle(); // the main loop begins the next chapter
    } else {
      // not Story.newGame(): that would start a real journey; this one is never saved
      if (o.chapter) Chapters.load(o.chapter);
      Story.state = Story.fresh();
      Story.pending = null;
      Game.mode = 'play';
      Script.run(CHAPTER.intro);
      settle();
    }
    for (const s of steps) {
      if (Game.mode === 'title' || Story.pending != null) break;
      log.push(`>> ${s.join(' ')}`);
      // a player can only act once the screen is faded in and no scene holds the stage: catch soft-locks the steps would skip
      if (World.region && !Script.active && Fade.target >= 0.5) {
        errors.push(
          `world left dark before step ${s.join(' ')} (flags: ${Object.keys(Story.state.flags).join(',')})`,
        );
        break;
      }
      if (Stage.active && !Script.active) {
        errors.push(
          `stage left open with no scene before step ${s.join(' ')} (flags: ${Object.keys(Story.state.flags).join(',')})`,
        );
        break;
      }
      if (s[0] === 'talk') {
        const n = World.npc(s[1]);
        if (!n) {
          errors.push('no npc ' + s[1]);
          continue;
        }
        Story.interact(n);
      } else if (s[0] === 'go') {
        const pl = World.player;
        pl.x = s[1];
        pl.y = s[2];
        pl.vx = pl.vy = 0;
        Story.checkTriggers();
      } else if (s[0] === 'near') {
        const n = World.npc(s[1]);
        if (!n) {
          errors.push('no npc ' + s[1]);
          continue;
        }
        const pl = World.player;
        pl.x = n.x - 40;
        pl.y = n.y;
        pl.vx = pl.vy = 0;
        Story.checkTriggers();
      } else if (s[0] === 'move') {
        // put someone else on a spot, for games the player wins by moving others (Chapter 6's herd)
        const npc = World.npc(s[1]);
        if (!npc) {
          errors.push('no npc ' + s[1]);
          continue;
        }
        npc.x = s[2];
        npc.y = s[3];
      } else if (s[0] === 'tick') {
        for (let k = 0; k < s[1] * 30 && !Script.active; k++) update(1 / 30);
      }
      settle();
      if (errors.length) break;
    }
    if (!errors.length && Story.pending == null && Game.mode !== 'title' && !Script.active) {
      if (World.region && Fade.target >= 0.5) {
        errors.push(
          `world left dark after the last step (flags: ${Object.keys(Story.state.flags).join(',')})`,
        );
      }
      if (Stage.active) {
        errors.push(
          `stage left open after the last step (flags: ${Object.keys(Story.state.flags).join(',')})`,
        );
      }
    }
    return {
      log: log.slice(),
      errors: errors.slice(),
      chapter: CHAPTER.num,
      ended: Story.pending != null || Game.mode === 'title',
      maxHp: Story.state.maxHp,
      flags: { ...Story.state.flags },
      ledger: Story.state.ledger.map(e => `ch${e.ch} ${e.kind}: ${e.text}`),
      mode: Game.mode,
    };
  }
  return { run, realStart };
})();
