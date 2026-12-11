import { Music, sfx } from './core.js';
import { Duel } from './duel.js';
import { Field } from './field.js';
import { Game } from './main.js';
import { Card, Dialog, Fade, Overlay, PORTRAIT, Shairi, Stage, Toast } from './ui.js';
import { World } from './world.js';
/* The script runner, the scene commands, and the story core shared by every chapter.
   Each chapter's story.js registers its REGIONS, DUELS and CHAPTER (its scenes and hooks) with Chapters.
   Scenes are generator functions; each `yield` hands the runner one command and waits for it to finish. */

export const Script = {
  gen: null, cmd: null,
  run(fn) { if (this.gen) return; this.gen = fn(); this.advance(undefined); },
  stop() { this.gen = null; this.cmd = null; },
  advance(val) {
    while (this.gen) {
      const r = this.gen.next(val);
      if (r.done) { this.gen = null; this.cmd = null; Story.save(); return; }
      const c = r.value;
      if (c.start) c.start();
      if (!c.update) { val = c.result; continue; }
      this.cmd = c; return;
    }
  },
  update(dt) {
    if (!this.cmd) return;
    if (this.cmd.update(dt)) { const v = this.cmd.result; this.cmd = null; this.advance(v); }
  },
  get active() { return !!this.gen; },
};

/* ---------- commands a scene can yield ---------- */
export const say = (who, str) => ({ start() { Dialog.open(who, str); }, update() { if (Dialog.cur && Dialog.cur.done) { Dialog.cur = null; return true; } return false; } });
export const narrate = str => say(null, str);
export const choose = (who, str, opts) => ({ start() { Dialog.open(who, str, opts); }, update() { const d = Dialog.cur; if (d && d.done) { this.result = d.result; Dialog.cur = null; return true; } return false; } });
export const wait = s => ({ t: 0, update(dt) { return (this.t += dt) >= s; } });
export const card = (paras, bgKey) => ({ start() { Card.open(paras, bgKey); }, update() { return !Card.cur; } });
export const fade = (to, s = 0.6) => ({ start() { Fade.to(to, s); }, update() { return Fade.done(); } });
export const act = fn => ({ start() { this.result = fn(); } });
export const ent = id => id === 'player' ? World.player : World.npc(id);
export const walk = (id, x, y, speed = 110) => ({ update(dt) { const e = ent(id); return !e || World.moveToward(e, x, y, speed, dt); } });
export const walkAll = (moves, speed = 110) => ({
  update(dt) { let all = true; for (const [id, x, y, sp] of moves) { const e = ent(id); if (e && !World.moveToward(e, x, y, sp || speed, dt)) all = false; } return all; },
});
/* A duel or a mini-game fills the screen with its own scene, so it always plays faded in, even when the scene
   before it faded to black; when it ends, the fade goes back to where the scene left it. */
export const unfade = () => { const was = Fade.target; Fade.a = 0; Fade.to(0); return was; };
export const refade = was => { Fade.a = was; Fade.target = was; };
export const duel = (i, o = {}) => ({
  start() { this.fadeWas = unfade(); Duel.start(i, { maxHp: o.maxHp || Story.state.maxHp, hpFrac: o.hpFrac, onEnd: r => { this.result = r; this.fin = true; } }); },
  update() { if (this.fin) { refade(this.fadeWas); Music.set(World.region ? World.region.spec.pal.mood : 'calm'); return true; } return false; },
});
export const shairi = v => ({ start() { Shairi.open(v); }, update() { if (Shairi.cur && Shairi.cur.closed) { Shairi.cur = null; return true; } return false; } });
export const stageWalk = (id, x) => ({ start() { Stage.actor(id).walkTo = x; }, update() { return Stage.actor(id).walkTo == null; } });
export const focusOn = (x, y) => act(() => { World.focus = x == null ? null : { x, y }; });
export const stagePose = (id, state) => act(() => { Stage.actor(id).base = state; });
export const ledger = (kind, str) => act(() => Story.ledgerAdd(kind, str));

/* ---------- chapters ----------
   Every chapter's story.js registers itself with Chapters.define(num, () => ({ REGIONS, DUELS, CHAPTER })).
   The game is one continuous story: one chapter is loaded at a time, and its tables become the engine's
   REGIONS, DUELS and CHAPTER. When a chapter's last scene calls Story.nextChapter(), the next one begins. */
export let REGIONS = {}, DUELS = [], CHAPTER = null;
export const Chapters = {
  list: [], faces: {},
  define(num, make) { this.list[num] = make(); },
  get count() { return this.list.length - 1; },
  has(num) { return !!this.list[num]; },
  load(num) {
    const c = this.list[num];
    REGIONS = c.REGIONS; DUELS = c.DUELS; CHAPTER = c.CHAPTER;
    // a chapter may show a speaker with another face (in Chapter 2, Tariel and Asmat are young): put back the faces
    // the last chapter changed, then apply this one's
    for (const k in this.faces) PORTRAIT[k] = this.faces[k];
    this.faces = {};
    for (const [k, v] of Object.entries(CHAPTER.portraits || {})) { this.faces[k] = PORTRAIT[k]; PORTRAIT[k] = v; }
  },
};

/* ---------- the story core ----------
   CHAPTER hooks: intro (scene), resume(flags) → {region?, scene?}, populate(flags, add, regionKey),
   trigger(flags, regionKey, near, player) → scene or null, objective(flags, regionKey) → {text, x, y} or null,
   side(flags, regionKey) → the same, for an optional goal.

   One save holds the whole journey: the chapter you are in, its flags, the oath ledger of every chapter so far,
   and each hero's earned health (bonus), and each hero's gear and purse (kit, see kit.js). starts[n] remembers the
   ledger, bonus and kit as chapter n began, so a chapter can be replayed from its beginning. */
export const SAVE_KEY = 'tigersSkin.game';
export const Story = {
  state: { chapter: 1, flags: {}, ledger: [], maxHp: 100, bonus: {}, reached: [1], starts: {} },
  pending: null,
  has(k) { return !!this.state.flags[k]; },
  flag(k) { this.state.flags[k] = true; this.save(); },
  ledgerAdd(kind, str) {
    this.state.ledger.push({ kind, text: str, ch: CHAPTER.num });
    if (kind === 'oath') { Toast.show('Oath sworn', str); sfx('oath'); } else Toast.show('Oath ledger', str);
    this.save();
  },
  // this chapter's entries, oldest first
  chapterLedger(n = CHAPTER.num) { return this.state.ledger.filter(e => (e.ch || this.state.chapter) === n); },
  fresh() { return { chapter: CHAPTER.num, flags: {}, ledger: [], maxHp: CHAPTER.maxHp || 100, bonus: {}, reached: [CHAPTER.num], starts: {}, kit: {} }; },
  save() {
    try { const p = World.player; localStorage.setItem(SAVE_KEY, JSON.stringify({ ...this.state, region: World.key, pos: p ? [p.x, p.y] : null })); } catch (e) { }
  },
  readSave() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { }
    if (!s) s = this.migrate();
    return s && Chapters.has(s.chapter) ? s : null;
  },
  hasSave() { return !!this.readSave(); },
  /* Saves from before the game was one story lived under one key per chapter. Join them into one journey
     (read only: the old saves are left where they are). */
  migrate() {
    const olds = [];
    for (let n = 1; n <= Chapters.count; n++) {
      try { const s = JSON.parse(localStorage.getItem('tigersSkin.ch' + n)); if (s) olds[n] = s; } catch (e) { }
    }
    const top = olds.length - 1;
    if (top < 1) return null;
    // every chapter up to the one you were in counts as reached, even if its old save is gone
    const ledger = [], bonus = {}, starts = {}, reached = [];
    for (let n = 1; n <= top; n++) reached.push(n);
    for (let n = 1; n <= top; n++) {
      const s = olds[n]; if (!s) continue;
      starts[n] = { ledger: ledger.map(e => ({ ...e })), bonus: { ...bonus } };
      for (const e of s.ledger || []) ledger.push({ ...e, ch: n });
      if (n < top) { const c = Chapters.list[n].CHAPTER, h = c.hero.name; bonus[h] = (bonus[h] || 0) + Math.max(0, (s.maxHp || c.maxHp) - c.maxHp); }
    }
    const s = olds[top];
    return { chapter: top, flags: s.flags || {}, ledger, maxHp: s.maxHp, bonus, reached, starts, region: s.region, pos: s.pos };
  },
  newGame() { this.startChapter(1, { ledger: [], bonus: {} }, { reached: [], starts: {} }); },
  /* Begin chapter n with the ledger and bonus carried in; `keep` holds the journey's reached and starts. */
  startChapter(n, carry, keep) {
    Script.stop(); Dialog.cur = null; Card.cur = null; Shairi.cur = null; Stage.close(); Overlay.mode = null;
    World.region = null; World.key = null; this.pending = null;
    Chapters.load(n);
    const copy = L => L.map(e => ({ ...e })), bonus = { ...(carry.bonus || {}) };
    const kit = JSON.parse(JSON.stringify(carry.kit || keep.kit || {}));   // replaying a chapter takes back the gear it began with
    this.state = {
      chapter: n, flags: {}, ledger: copy(carry.ledger || []),
      maxHp: (CHAPTER.maxHp || 100) + (bonus[CHAPTER.hero.name] || 0), bonus,
      reached: [...new Set([...(keep.reached || []), n])].sort((a, b) => a - b),
      starts: { ...(keep.starts || {}), [n]: { ledger: copy(carry.ledger || []), bonus: { ...bonus }, kit: JSON.parse(JSON.stringify(kit)) } },
      kit,
      sayings: [...(keep.sayings || [])],   // the scrolls of verses found on the road, the whole journey long
      spared: (keep.spared || []).map(e => ({ ...e })),   // the men you spared, who may repay you later (field.js Mercy)
    };
    Game.mode = 'play'; Fade.a = 1; Fade.to(1);
    this.save();
    Script.run(CHAPTER.intro);
  },
  // the last scene of a chapter calls this; the next chapter begins once that scene has finished
  nextChapter() { this.pending = CHAPTER.num + 1; },
  beginPending() {
    const n = this.pending; this.pending = null;
    const s = this.state, hero = CHAPTER.hero.name;
    const bonus = { ...s.bonus, [hero]: Math.max(0, s.maxHp - (CHAPTER.maxHp || 100)) };
    if (!Chapters.has(n)) { s.bonus = bonus; this.save(); Game.toTitle(); return; }
    this.startChapter(n, { ledger: s.ledger, bonus }, s);
  },
  // play chapter n again from its beginning, with the ledger it began with; `from` is the journey (a save or the state)
  replayChapter(n, from = this.state) {
    const st = (from.starts || {})[n] || { ledger: (from.ledger || []).filter(e => (e.ch || from.chapter) < n), bonus: {} };
    this.startChapter(n, st, from);
  },
  continueGame() {
    const s = this.readSave();
    if (!s) return this.newGame();
    Chapters.load(s.chapter);
    this.pending = null;
    this.state = {
      chapter: s.chapter, flags: s.flags || {}, ledger: (s.ledger || []).map(e => ({ ch: s.chapter, ...e })),
      maxHp: s.maxHp || CHAPTER.maxHp || 100, bonus: s.bonus || {}, reached: s.reached || [s.chapter], starts: s.starts || {}, sayings: s.sayings || [], spared: s.spared || [],
      kit: s.kit || {},
    };
    Game.mode = 'play'; Fade.a = 0; Fade.to(0);
    const r = CHAPTER.resume(this.state.flags);
    if (r.region) this.enterRegion(r.region, s.region === r.region && s.pos ? s.pos : null);
    if (r.scene) Script.run(r.scene);
  },
  restart() { this.replayChapter(CHAPTER.num); },
  enterRegion(key, pos) {
    World.load(key, pos || REGIONS[key].spawn);
    Field.enter();
    this.populate();
  },
  populate() {
    World.npcs = [];
    CHAPTER.populate(this.state.flags, o => World.addNpc(o), World.key);
    Field.populate(o => World.addNpc(o));
  },
  interact(n) { if (n.talk) Script.run(n.talk); },
  checkTriggers() {
    const p = World.player, near = (x, y, r) => Math.hypot(p.x - x, p.y - y) < r;
    const sc = CHAPTER.trigger(this.state.flags, World.key, near, p);
    if (sc) Script.run(sc);
  },
  objective() { const o = CHAPTER.objective(this.state.flags, World.key); return o && { region: World.key, ...o }; },
  side() { const o = CHAPTER.side ? CHAPTER.side(this.state.flags, World.key) : null; return o && { region: World.key, ...o }; },
};
