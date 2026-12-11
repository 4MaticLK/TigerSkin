/* Languages: English, in which the game is written, and Georgian.
   Nothing in the story files changes for Georgian. Every string the player sees passes through tr() on its way to the
   screen (core.js text, keyText and wrap; ui.js Dialog), and in Georgian tr() looks it up in the tables in
   src/game/lang/ka: one file per chapter of lines "hash<space>Georgian", keyed by a hash of the English text.
   Strings built at run time ("You took 3.") are matched against templates ("You took {0}."), whose pieces are
   translated in turn. A string with no Georgian yet stays English, so a half-translated game still plays.
   tools/i18n.mjs lists what is still to translate. */
import { TEMPLATES, WORDS } from '../lang/ka/templates.js';

const TABLES = import.meta.glob('../lang/ka/*.txt', { query: '?raw', import: 'default', eager: true });
const KEY = 'tigersSkin.lang';
const LATIN = /[A-Za-z]/;

export function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

const ka = { rows: new Map(), words: new Map(), tpl: [] };
for (const src of Object.values(TABLES)) {
  for (const ln of src.split(/\r?\n/)) {
    const m = ln.match(/^([0-9a-f]{8}) (.*)$/);
    if (m) ka.rows.set(m[1], m[2].replace(/\\n/g, '\n'));
  }
}
for (const [en, g] of Object.entries(WORDS)) ka.words.set(en, g);
const esc = s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
for (const [en, g] of TEMPLATES) {
  const re = new RegExp('^' + en.split(/(\{\d\})/).map(p => /^\{\d\}$/.test(p) ? '([\\s\\S]+?)' : esc(p).replace(/[{}]/g, '\\$&')).join('') + '$');
  const order = (en.match(/\{\d\}/g) || []).map(p => +p[1]);
  ka.tpl.push({ re, order, g });
}

export const Lang = {
  cur: 'en',
  cache: new Map(),
  missed: new Set(),
  names: { en: 'English', ka: 'ქართული' },
  init() {
    let l = null;
    try { l = new URLSearchParams(location.search).get('lang') || localStorage.getItem(KEY); } catch (e) { /* no storage */ }
    if (!l && typeof navigator !== 'undefined' && /^ka\b/i.test(navigator.language || '')) l = 'ka';
    this.set(l === 'ka' ? 'ka' : 'en', false);
  },
  set(l, remember = true) {
    this.cur = l; this.cache.clear();
    if (remember) try { localStorage.setItem(KEY, l); } catch (e) { /* no storage */ }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = l;
      document.title = l === 'ka' ? 'ვეფხის ტყავი' : 'Tiger\'s Skin';
    }
  },
  toggle() { this.set(this.cur === 'ka' ? 'en' : 'ka'); },
  get other() { return this.names[this.cur === 'ka' ? 'en' : 'ka']; },
};

// a piece cut out of a template: "the road bandit", "Pearls", "3 arrows."; tried as given, then capitalised, then
// without its article, since the code that builds these strings often lowercases a name or puts "the" before it
let failed = false;
function piece(a) {
  if (!LATIN.test(a)) return a;
  const bare = a.replace(/^(the|a|an) /i, '');
  for (const v of [a, cap(a), bare, cap(bare), 'The ' + bare]) {
    const r = find(v);
    if (r != null) return r;
  }
  failed = true;
  return a;
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* Georgian case endings for a translated piece, on its last word: enough for the names and nouns the templates take. */
const CASES = {
  gen: w => /[იაე]$/.test(w) ? w.slice(0, -1) + 'ის' : /[ოუ]$/.test(w) ? w + 'ს' : w + 'ის',
  dat: w => /ი$/.test(w) ? w.slice(0, -1) + 'ს' : w + 'ს',
  erg: w => /ი$/.test(w) ? w.slice(0, -1) + 'მა' : w + 'მ',
  voc: w => /ი$/.test(w) ? w.slice(0, -1) : w,
};

function find(s) {
  const r = ka.rows.get(hash(s));
  if (r != null) return r;
  const w = ka.words.get(s);
  if (w != null) return w;
  // several lines (a card listing the ledger): each line on its own, before a catch-all template can split them
  if (s.includes('\n')) return s.split('\n').map(l => piece(l)).join('\n');
  for (const t of ka.tpl) {
    const m = t.re.exec(s);
    if (m) return t.g.replace(/\{(\d)(?::(\w+))?\}/g, (_, i, c) => {
      const p = piece(m[t.order.indexOf(+i) + 1]);
      return c && CASES[c] && !LATIN.test(p) ? CASES[c](p) : p;
    });
  }
  return null;
}

Lang.init();

/* The player's language for this English string. */
export function tr(s) {
  if (Lang.cur === 'en' || typeof s !== 'string' || !LATIN.test(s)) return s;
  let r = Lang.cache.get(s);
  if (r !== undefined) return r;
  failed = false;
  r = find(s);
  if (r != null && failed && import.meta.env && import.meta.env.DEV && Lang.missed.size < 2000) Lang.missed.add(s);
  if (r == null) {
    r = s;
    // whitespace around a string (a padded label) should not stop it being found
    const t = s.trim();
    if (t !== s) { const f = find(t); if (f != null) r = s.replace(t, f); }
    if (r === s && import.meta.env && import.meta.env.DEV && Lang.missed.size < 2000) Lang.missed.add(s);
  }
  if (Lang.cache.size > 5000) Lang.cache.clear();
  Lang.cache.set(s, r);
  return r;
}
