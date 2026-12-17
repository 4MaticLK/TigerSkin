import { Music, sfx } from './core.js';
import { configureSaveBackup, takeBackup, takeTimedBackup } from './saveBackup.js';
import { Duel } from './duel.js';
import { Field } from './field.js';
import { Game } from './main.js';
import { Card, Dialog, Fade, Overlay, PORTRAIT, Shairi, Stage, Toast } from './ui.js';
import { World } from './world.js';
import { Steed } from '../view3d/steed.js';
import { View3D } from '../view3d/view3d.js';
/* The script runner, the scene commands, and the story core shared by every chapter.
   Each chapter's story.js registers its REGIONS, DUELS and CHAPTER (its scenes and hooks) with Chapters.
   Scenes are generator functions; each `yield` hands the runner one command and waits for it to finish. */

export const Script = {
  gen: null,
  cmd: null,
  run(fn) {
    if (this.gen) return;
    this.gen = fn();
    this.advance(undefined);
  },
  stop() {
    this.gen = null;
    this.cmd = null;
  },
  advance(val) {
    while (this.gen) {
      const r = this.gen.next(val);
      if (r.done) {
        this.gen = null;
        this.cmd = null;
        Story.save();
        return;
      }
      const cmd = r.value;
      if (cmd.start) cmd.start();
      if (!cmd.update) {
        val = cmd.result;
        continue;
      }
      this.cmd = cmd;
      return;
    }
  },
  update(dt) {
    if (!this.cmd) return;
    if (this.cmd.update(dt)) {
      const result = this.cmd.result;
      this.cmd = null;
      this.advance(result);
    }
  },
  get active() {
    return !!this.gen;
  },
};

/* ---------- commands a scene can yield ---------- */
export const say = (who, str) => ({
  start() {
    Dialog.open(who, str);
  },
  update() {
    if (Dialog.cur && Dialog.cur.done) {
      Dialog.cur = null;
      return true;
    }
    return false;
  },
});
export const narrate = str => say(null, str);
export const choose = (who, str, opts) => ({
  start() {
    Dialog.open(who, str, opts);
  },
  update() {
    const d = Dialog.cur;
    if (d && d.done) {
      this.result = d.result;
      Dialog.cur = null;
      return true;
    }
    return false;
  },
});
export const wait = seconds => ({
  t: 0,
  update(dt) {
    return (this.t += dt) >= seconds;
  },
});
export const card = (paras, bgKey) => ({
  start() {
    Card.open(paras, bgKey);
  },
  update() {
    return !Card.cur;
  },
});
export const fade = (to, seconds = 0.6) => ({
  start() {
    Fade.to(to, seconds);
  },
  update() {
    return Fade.done();
  },
});
export const act = fn => ({
  start() {
    this.result = fn();
  },
});
/* Start getting a region ready, a little in every frame, while a card or a scene is still on show; entering it then does
   not stop the game. Put it a few lines of talk, or one card, before the Story.enterRegion it is for. */
export const prepareRegion = key => act(() => World.prepare(key));
export const entity = id => (id === 'player' ? World.player : World.npc(id));
export const walk = (id, x, y, speed = 110) => ({
  update(dt) {
    const ent = entity(id);
    return !ent || World.moveToward(ent, x, y, speed, dt);
  },
});
export const walkAll = (moves, speed = 110) => ({
  update(dt) {
    let all = true;
    for (const [id, x, y, sp] of moves) {
      const ent = entity(id);
      if (ent && !World.moveToward(ent, x, y, sp || speed, dt)) all = false;
    }
    return all;
  },
});
/* A duel or a mini-game fills the screen with its own scene, so it always plays faded in, even when the scene
   before it faded to black; when it ends, the fade goes back to where the scene left it. */
export const unfade = () => {
  const was = Fade.target;
  Fade.a = 0;
  Fade.to(0);
  return was;
};
export const refade = was => {
  Fade.a = was;
  Fade.target = was;
};
export const duel = (i, opts = {}) => ({
  start() {
    this.fadeWas = unfade();
    Duel.start(i, {
      maxHp: opts.maxHp || Story.state.maxHp,
      hpFrac: opts.hpFrac,
      onEnd: result => {
        this.result = result;
        this.fin = true;
      },
    });
  },
  update() {
    if (this.fin) {
      refade(this.fadeWas);
      Music.set(World.region ? World.region.spec.pal.mood : 'calm');
      return true;
    }
    return false;
  },
});
export const shairi = verse => ({
  start() {
    Shairi.open(verse);
  },
  update() {
    if (Shairi.cur && Shairi.cur.closed) {
      Shairi.cur = null;
      return true;
    }
    return false;
  },
});
export const stageWalk = (id, x) => ({
  start() {
    Stage.actor(id).walkTo = x;
  },
  update() {
    return Stage.actor(id).walkTo == null;
  },
});
// look at a map point; with the id of someone standing there, a 3D region's camera frames and follows them
export const focusOn = (x, y, onWhom = null) =>
  act(() => {
    World.focus = x == null ? null : { x, y, onWhom };
  });
export const stagePose = (id, state) =>
  act(() => {
    Stage.actor(id).base = state;
  });
export const ledger = (kind, str) => act(() => Story.ledgerAdd(kind, str));

/* ---------- chapters ----------
   Every chapter's story.js registers itself with Chapters.define(num, () => ({ REGIONS, DUELS, CHAPTER })).
   The game is one continuous story: one chapter is loaded at a time, and its tables become the engine's
   REGIONS, DUELS and CHAPTER. When a chapter's last scene calls Story.nextChapter(), the next one begins. */
export let REGIONS = {};
export let DUELS = [];
export let CHAPTER = null;
export const Chapters = {
  list: [],
  faces: {},
  define(num, make) {
    this.list[num] = make();
  },
  get count() {
    return this.list.length - 1;
  },
  has(num) {
    return !!this.list[num];
  },
  load(num) {
    const chapter = this.list[num];
    REGIONS = chapter.REGIONS;
    DUELS = chapter.DUELS;
    CHAPTER = chapter.CHAPTER;
    // a chapter may show a speaker with another face (in Chapter 2, Tariel and Asmat are young): put back the faces
    // the last chapter changed, then apply this one's
    for (const k in this.faces) PORTRAIT[k] = this.faces[k];
    this.faces = {};
    for (const [k, v] of Object.entries(CHAPTER.portraits || {})) {
      this.faces[k] = PORTRAIT[k];
      PORTRAIT[k] = v;
    }
  },
};

/* ---------- the story core ----------
   CHAPTER hooks: intro (scene), resume(flags) → {region?, scene?}, populate(flags, add, regionKey),
   trigger(flags, regionKey, near, player) → scene or null, objective(flags, regionKey) → {text, x, y} or null,
   side(flags, regionKey) → the same, for an optional goal.

   One save holds the whole journey: the chapter you are in, its flags, the oath ledger of every chapter so far,
   and each hero's earned health (bonus), and each hero's gear and purse (kit, see kit.js). starts[n] remembers the
   ledger, bonus and kit as chapter n began, so a chapter can be replayed from its beginning. */
// the backups are named after chapters, and the chapters register themselves after this file loads: ask when needed
configureSaveBackup(
  number => (Chapters.has(number) ? Chapters.list[number].CHAPTER.title : 'Chapter ' + number),
  () => Chapters.count,
);
export const SAVE_KEY = 'tigersSkin.game';
export const Story = {
  state: { chapter: 1, flags: {}, ledger: [], maxHp: 100, bonus: {}, reached: [1], starts: {} },
  pending: null,
  has(k) {
    return !!this.state.flags[k];
  },
  flag(k) {
    this.state.flags[k] = true;
    this.save();
  },
  ledgerAdd(kind, str) {
    this.state.ledger.push({ kind, text: str, ch: CHAPTER.num });
    if (kind === 'oath') {
      Toast.show('Oath sworn', str);
      sfx('oath');
    } else {
      Toast.show('Oath ledger', str);
    }
    this.save();
  },
  // this chapter's entries, oldest first
  chapterLedger(n = CHAPTER.num) {
    return this.state.ledger.filter(entry => (entry.ch || this.state.chapter) === n);
  },
  fresh() {
    return {
      chapter: CHAPTER.num,
      flags: {},
      ledger: [],
      maxHp: CHAPTER.maxHp || 100,
      bonus: {},
      reached: [CHAPTER.num],
      starts: {},
      kit: {},
    };
  },
  save() {
    takeTimedBackup(); // before the write, so the copy holds the older progress
    try {
      const player = World.player;
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          ...this.state,
          region: World.key,
          pos: player ? [player.x, player.y] : null,
        }),
      );
    } catch {
      // no storage (private browsing): play on without saving
    }
  },
  readSave() {
    let save = null;
    try {
      save = JSON.parse(localStorage.getItem(SAVE_KEY));
    } catch {
      // no storage (private browsing): play on without saving
    }
    if (!save) save = this.migrate();
    return save && Chapters.has(save.chapter) ? save : null;
  },
  hasSave() {
    return !!this.readSave();
  },
  /* Saves from before the game was one story lived under one key per chapter. Join them into one journey
     (read only: the old saves are left where they are). */
  migrate() {
    const olds = [];
    for (let n = 1; n <= Chapters.count; n++) {
      try {
        const save = JSON.parse(localStorage.getItem('tigersSkin.ch' + n));
        if (save) olds[n] = save;
      } catch {
        // no storage (private browsing): play on without saving
      }
    }
    const last = olds.length - 1;
    if (last < 1) return null;
    // every chapter up to the one you were in counts as reached, even if its old save is gone
    const ledger = [];
    const bonus = {};
    const starts = {};
    const reached = [];
    for (let n = 1; n <= last; n++) reached.push(n);
    for (let n = 1; n <= last; n++) {
      const save = olds[n];
      if (!save) continue;
      starts[n] = { ledger: ledger.map(entry => ({ ...entry })), bonus: { ...bonus } };
      for (const e of save.ledger || []) ledger.push({ ...e, ch: n });
      if (n < last) {
        const chapter = Chapters.list[n].CHAPTER;
        const h = chapter.hero.name;
        bonus[h] = (bonus[h] || 0) + Math.max(0, (save.maxHp || chapter.maxHp) - chapter.maxHp);
      }
    }
    const save = olds[last];
    return {
      chapter: last,
      flags: save.flags || {},
      ledger,
      maxHp: save.maxHp,
      bonus,
      reached,
      starts,
      region: save.region,
      pos: save.pos,
    };
  },
  newGame() {
    takeBackup('new game'); // starting over by mistake can be undone from the backups
    this.startChapter(1, { ledger: [], bonus: {} }, { reached: [], starts: {} });
  },
  /* Begin chapter n with the ledger and bonus carried in; `keep` holds the journey's reached and starts. */
  startChapter(n, carry, keep) {
    takeBackup('chapter');
    Script.stop();
    Dialog.cur = null;
    Card.cur = null;
    Shairi.cur = null;
    Stage.close();
    Overlay.mode = null;
    World.region = null;
    World.key = null;
    this.pending = null;
    Chapters.load(n);
    const copy = list => list.map(entry => ({ ...entry }));
    const bonus = { ...(carry.bonus || {}) };
    const kit = JSON.parse(JSON.stringify(carry.kit || keep.kit || {})); // replaying a chapter takes back the gear it began with
    this.state = {
      chapter: n,
      flags: {},
      ledger: copy(carry.ledger || []),
      maxHp: (CHAPTER.maxHp || 100) + (bonus[CHAPTER.hero.name] || 0),
      bonus,
      reached: [...new Set([...(keep.reached || []), n])].sort((a, b) => a - b),
      starts: {
        ...(keep.starts || {}),
        [n]: {
          ledger: copy(carry.ledger || []),
          bonus: { ...bonus },
          kit: JSON.parse(JSON.stringify(kit)),
        },
      },
      kit,
      sayings: [...(keep.sayings || [])], // the scrolls of verses found on the road, the whole journey long
      spared: (keep.spared || []).map(entry => ({ ...entry })), // the men you spared, who may repay you later (field.js Mercy)
    };
    Game.mode = 'play';
    Fade.a = 1;
    Fade.to(1);
    this.save();
    Script.run(CHAPTER.intro);
  },
  // the last scene of a chapter calls this; the next chapter begins once that scene has finished
  nextChapter() {
    this.pending = CHAPTER.num + 1;
  },
  beginPending() {
    const n = this.pending;
    this.pending = null;
    const state = this.state;
    const hero = CHAPTER.hero.name;
    const bonus = { ...state.bonus, [hero]: Math.max(0, state.maxHp - (CHAPTER.maxHp || 100)) };
    if (!Chapters.has(n)) {
      state.bonus = bonus;
      this.save();
      Game.toTitle();
      return;
    }
    this.startChapter(n, { ledger: state.ledger, bonus }, state);
  },
  // play chapter n again from its beginning, with the ledger it began with; `from` is the journey (a save or the state)
  replayChapter(n, from = this.state) {
    const start = (from.starts || {})[n] || {
      ledger: (from.ledger || []).filter(entry => (entry.ch || from.chapter) < n),
      bonus: {},
    };
    this.startChapter(n, start, from);
  },
  continueGame() {
    const save = this.readSave();
    if (!save) return this.newGame();
    Chapters.load(save.chapter);
    this.pending = null;
    this.state = {
      chapter: save.chapter,
      flags: save.flags || {},
      ledger: (save.ledger || []).map(entry => ({ ch: save.chapter, ...entry })),
      maxHp: save.maxHp || CHAPTER.maxHp || 100,
      bonus: save.bonus || {},
      reached: save.reached || [save.chapter],
      starts: save.starts || {},
      sayings: save.sayings || [],
      spared: save.spared || [],
      kit: save.kit || {},
    };
    Game.mode = 'play';
    Fade.a = 0;
    Fade.to(0);
    const r = CHAPTER.resume(this.state.flags);
    if (r.region) {
      this.enterRegion(r.region, save.region === r.region && save.pos ? save.pos : null);
    }
    if (r.scene) Script.run(r.scene);
  },
  restart() {
    takeBackup('restart');
    this.replayChapter(CHAPTER.num);
  },
  enterRegion(key, pos) {
    World.load(key, pos || REGIONS[key].spawn);
    Field.enter();
    this.populate();
  },
  populate() {
    World.npcs = [];
    CHAPTER.populate(this.state.flags, npc => World.addNpc(npc), World.key);
    Field.populate(npc => World.addNpc(npc));
    Steed.rejoin(World);
  },
  interact(n) {
    if (n.talk) Script.run(n.talk);
  },
  checkTriggers() {
    const player = World.player;
    const near = (x, y, r) => Math.hypot(player.x - x, player.y - y) < r;
    const scene = CHAPTER.trigger(this.state.flags, World.key, near, player);
    if (!scene) return;
    Steed.fetchForScene(World, View3D.stage);
    Script.run(scene);
  },
  objective() {
    const target = CHAPTER.objective(this.state.flags, World.key);
    return target && { region: World.key, ...target };
  },
  side() {
    const target = CHAPTER.side ? CHAPTER.side(this.state.flags, World.key) : null;
    return target && { region: World.key, ...target };
  },
};
