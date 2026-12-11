'use strict';
/* Georgian check. Run in a dev-server tab (it needs tools/storyrun.js loaded first, as window.StoryRun): plays
   chapters headlessly by following the gold star (and, with sides, the white feather), with the game in Georgian, and
   reports every string the player would have seen that still has English in it once translated.
   It never saves: storyrun stubs Story.save, and the language is switched without being remembered.
     await KaCheck.run(1)            one chapter;  await KaCheck.run(1, 7) chapters 1 to 7, carried on as the game does
   → { chapter, ended, steps, missed: [english...], errors } */
const KaCheck = (() => {
  const seen = new Set();
  const note = s => {
    if (typeof s === 'string' && s) seen.add(s);
  };
  const dOpen = Dialog.open.bind(Dialog);
  Dialog.open = (who, str, ch) => {
    note(who);
    note(str);
    (ch || []).forEach(note);
    dOpen(who, str, ch);
  };
  const cOpen = Card.open.bind(Card);
  Card.open = (paras, b) => {
    for (const p of paras) {
      if (typeof p === 'string') {
        note(p);
      } else {
        note(p.small);
        note(p.title);
        note(p.sub);
      }
    }
    cOpen(paras, b);
  };
  const tShow = Toast.show.bind(Toast);
  Toast.show = (t, b) => {
    note(t);
    note(b);
    tShow(t, b);
  };
  const sOpen = Shairi.open.bind(Shairi);
  Shairi.open = v => {
    note(v.title);
    note(v.sub);
    note(v.reward);
    v.lines.forEach(note);
    v.slots.forEach(s => {
      s.options.forEach(note);
      note(s.why);
    });
    sOpen(v);
  };
  const mOpen = Mini.start ? Mini.start.bind(Mini) : null;

  // what still reads as English once translated: Latin words other than key names
  const KEYS = /\b(WASD|Shift|Enter|Esc|Space|Tab|[A-Z])\b|\{[^}]+\}|\b[IVX]+\b/g;
  const english = s => /[A-Za-z]{2,}/.test(tr(s).replace(KEYS, ''));

  function look() {
    const f = Story.state.flags;
    const k = World.key;
    if (World.region) {
      const o = CHAPTER.objective && CHAPTER.objective(f, k);
      const s = CHAPTER.side && CHAPTER.side(f, k);
      if (o) note(o.text);
      if (s) note(s.text);
      for (const n of World.npcs) {
        if (n.visible) {
          note(n.name);
          note(n.prompt);
        }
      }
      if (World.region.spec && World.region.spec.name) note(World.region.spec.name);
    }
    for (const e of Story.state.ledger) note(e.text);
  }

  async function play(maxSteps, sides) {
    let steps = 0;
    let still = 0;
    let last = '';
    while (steps < maxSteps && Story.pending == null && Game.mode !== 'title') {
      steps++;
      look();
      const f = Story.state.flags;
      const k = World.key;
      if (!k) {
        await StoryRun.run([['wait']], 0, { resume: true });
        continue;
      }
      const side = sides && CHAPTER.side ? CHAPTER.side(f, k) : null;
      const o = still > 2 && side ? side : (CHAPTER.objective && CHAPTER.objective(f, k)) || side;
      if (!o) break;
      // stand on the spot, then speak with whoever is nearest it
      let r = await StoryRun.run([['go', o.x, o.y]], steps % 2, { resume: true });
      if (r.errors.length) return { steps, errors: r.errors };
      if (World.key === k && !Script.active && Story.pending == null) {
        const near = World.npcs
          .filter(n => n.visible && n.talk)
          .map(n => [Math.hypot(n.x - o.x, n.y - o.y), n])
          .sort((a, b) => a[0] - b[0])[0];
        if (near && near[0] < 140) {
          r = await StoryRun.run([['talk', near[1].id]], steps % 2, { resume: true });
        }
        if (r.errors.length) return { steps, errors: r.errors };
      }
      const key = JSON.stringify(Story.state.flags) + World.key;
      still = key === last ? still + 1 : 0;
      last = key;
      if (still > 6) return { steps, errors: [`stuck at "${o.text}" in ${k}`] };
    }
    look();
    return { steps, errors: [] };
  }

  async function run(from, to = from, o = {}) {
    Lang.set('ka', false);
    seen.clear();
    const out = [];
    for (let n = from; n <= to; n++) {
      const first = n === from;
      const r0 = first
        ? await StoryRun.run([], 0, { chapter: n })
        : await StoryRun.run([], 0, { carryOn: true });
      if (r0.errors.length) {
        out.push({ chapter: n, errors: r0.errors });
        break;
      }
      const r = await play(o.maxSteps || 120, o.sides !== false);
      out.push({ chapter: n, ended: Story.pending != null || Game.mode === 'title', ...r });
      if (r.errors.length || Story.pending == null) break;
    }
    const missed = [...seen].filter(english);
    return { runs: out, seen: seen.size, missed };
  }
  return { run, seen, english };
})();
window.KaCheck = KaCheck;
