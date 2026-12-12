/* The Georgian tables: what is still to translate, and whether the tables are sound.
   The game is written in English. Every on-screen English string is looked up at run time by a hash of its text
   (engine/lang.js), so the Georgian lives in src/game/lang/ka/*.txt as lines of "hash<space>Georgian", one file per
   chapter (ui.txt for the engine). Strings built at run time from pieces (`You took ${n}`) are templates instead, kept
   with their English in src/game/lang/ka/templates.js.

     node tools/i18n.mjs todo [group]   English strings with no Georgian yet, as "hash<tab>English", grouped by file
     node tools/i18n.mjs dyn            template literals and + joins that need a template or a code change
     node tools/i18n.mjs check          totals, missing lines, unused hashes, and lines whose {keys} or \n differ
     node tools/i18n.mjs pairs [group]  English and Georgian side by side, for reading the translation over
*/
import { parseAst } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src/game');
const KA = path.join(SRC, 'lang/ka');

export function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

// what reads like words a player sees, not a flag, a colour or a key code
const CODE =
  /^(#|rgba?\(|hsla?\(|\.\/|\.\.\/)|px\b|^(Key|Digit|Arrow)[A-Z0-9]|^(source-over|lighter|multiply|screen|destination-\w+)$|^[\w-]+:[\w/.-]+$/;
export function prose(s) {
  if (!/[A-Za-z]/.test(s) || CODE.test(s)) return false;
  if (
    /^(Georgia|Times New Roman|Sylfaen|serif|sans-serif|monospace|Escape|Enter|Shift|Space|Tab|Backspace)$/.test(
      s,
    )
  ) {
    return false;
  }
  return /\s/.test(s.trim()) || /^["“']?[A-Z][a-z']/.test(s) || (/^[A-Z]{1,4}$/.test(s) && false);
}

export function groupOf(file) {
  const m = file.replace(/\\/g, '/').match(/chapters\/chapter(\d)\//);
  return m ? 'ch' + m[1] : 'ui';
}

function walk(node, fn, parent, key) {
  if (!node || typeof node.type !== 'string') return;
  fn(node, parent, key);
  for (const k of Object.keys(node)) {
    if (k === 'start' || k === 'end') continue;
    const v = node[k];
    if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && walk(c, fn, node, k));
    else if (v && typeof v.type === 'string') walk(v, fn, node, k);
  }
}

export function sourceFiles() {
  const out = [];
  const go = d => {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) {
        // lang holds the translations themselves; view3d shows no words, and its shaders read like prose
        if (f !== 'lang' && f !== 'view3d') go(p);
      } else if (f.endsWith('.js') && f !== 'lang.js') {
        out.push(p);
      }
    }
  };
  go(SRC);
  return out.sort();
}

/* Every prose string, once, with the group (file) it first appears in; templates and joins separately. */
export function extract() {
  const strings = new Map();
  const dyn = [];
  for (const file of sourceFiles()) {
    const src = fs.readFileSync(file, 'utf8');
    const group = groupOf(file);
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const lineOf = pos => src.slice(0, pos).split('\n').length;
    let ast;
    try {
      ast = parseAst(src);
    } catch (e) {
      console.error('cannot parse', rel, e.message);
      continue;
    }
    walk(ast, (n, parent, key) => {
      if (parent && parent.type === 'ImportDeclaration') return;
      if (parent && parent.type === 'Property' && key === 'key') return;
      let s = null;
      if (n.type === 'Literal' && typeof n.value === 'string') {
        s = n.value;
      } else if (n.type === 'TemplateLiteral' && !n.expressions.length) {
        s = n.quasis[0].value.cooked;
      } else if (n.type === 'TemplateLiteral') {
        const pat = n.quasis
          .map((q, i) => q.value.cooked + (i < n.expressions.length ? `{${i}}` : ''))
          .join('');
        if (prose(pat.replace(/\{\d\}/g, ' x '))) {
          dyn.push({
            kind: 'template',
            rel,
            line: lineOf(n.start),
            pat,
            code: src.slice(n.start, n.end),
          });
        }
        return;
      }
      if (n.type === 'BinaryExpression' && n.operator === '+') {
        const lit = [n.left, n.right].some(
          c => c.type === 'Literal' && typeof c.value === 'string' && prose(c.value),
        );
        if (lit && !(parent && parent.type === 'BinaryExpression' && parent.operator === '+')) {
          dyn.push({ kind: 'join', rel, line: lineOf(n.start), code: src.slice(n.start, n.end) });
        }
      }
      if (s != null && prose(s) && !strings.has(s)) {
        strings.set(s, { group, rel, line: lineOf(n.start) });
      }
    });
  }
  return { strings, dyn };
}

export function readTables() {
  const tables = {};
  if (!fs.existsSync(KA)) return tables;
  for (const f of fs.readdirSync(KA)) {
    if (!f.endsWith('.txt')) continue;
    const g = f.slice(0, -4);
    const rows = new Map();
    fs.readFileSync(path.join(KA, f), 'utf8')
      .split(/\r?\n/)
      .forEach((ln, i) => {
        if (!ln.trim() || ln.startsWith('#')) return;
        const m = ln.match(/^([0-9a-f]{8}) (.*)$/);
        if (!m) {
          console.error(`${f}:${i + 1}: not "hash text": ${ln.slice(0, 60)}`);
          return;
        }
        if (rows.has(m[1])) console.error(`${f}:${i + 1}: ${m[1]} given twice`);
        rows.set(m[1], m[2].replace(/\\n/g, '\n'));
      });
    tables[g] = rows;
  }
  return tables;
}

function main() {
  const [cmd = 'check', arg] = process.argv.slice(2);
  const { strings, dyn } = extract();
  const tables = readTables();
  const all = new Map();
  for (const rows of Object.values(tables)) for (const [h, t] of rows) all.set(h, t);
  const byHash = new Map();
  for (const [s, info] of strings) {
    const h = hash(s);
    if (byHash.has(h) && byHash.get(h) !== s) {
      console.error('hash collision:', JSON.stringify(s), JSON.stringify(byHash.get(h)));
    }
    byHash.set(h, s);
  }
  if (cmd === 'todo') {
    let last = null;
    let n = 0;
    for (const [s, info] of strings) {
      if (arg && info.group !== arg) continue;
      if (all.has(hash(s))) continue;
      if (info.rel !== last) {
        console.log(`\n## ${info.rel}`);
        last = info.rel;
      }
      console.log(`${hash(s)}\t${s.replace(/\n/g, '\\n')}`);
      n++;
    }
    console.error(`\n${n} to translate${arg ? ' in ' + arg : ''}`);
  } else if (cmd === 'dyn') {
    for (const d of dyn) {
      if (!arg || groupOf(d.rel) === arg) {
        console.log(
          `${d.rel}:${d.line}  [${d.kind}]  ${d.kind === 'template' ? d.pat : d.code}`.replace(
            /\n/g,
            ' ',
          ),
        );
      }
    }
  } else if (cmd === 'pairs') {
    for (const [s, info] of strings) {
      if (arg && info.group !== arg) continue;
      const t = all.get(hash(s));
      console.log(`${s}\n  → ${t == null ? '(missing)' : t}\n`);
    }
  } else {
    const groups = {};
    let bad = 0;
    for (const [s, info] of strings) {
      const g = groups[info.group] || (groups[info.group] = { total: 0, done: 0 });
      g.total++;
      const t = all.get(hash(s));
      if (t == null) continue;
      g.done++;
      const keys = x => (x.match(/\{[^}]+\}/g) || []).sort().join(' ');
      if (keys(s) !== keys(t)) {
        console.log(`{keys} differ: ${hash(s)}  ${s.slice(0, 70)}  |  ${t.slice(0, 70)}`);
        bad++;
      }
      if ((s.match(/\n/g) || []).length !== (t.match(/\n/g) || []).length) {
        console.log(`line breaks differ: ${hash(s)}  ${s.slice(0, 70)}`);
        bad++;
      }
    }
    for (const [g, rows] of Object.entries(tables)) {
      for (const h of rows.keys()) {
        if (!byHash.has(h)) console.log(`unused: ${g}.txt ${h}  ${rows.get(h).slice(0, 60)}`);
      }
    }
    for (const [g, c] of Object.entries(groups).sort()) {
      console.log(`${g.padEnd(4)} ${String(c.done).padStart(5)} / ${c.total}`);
    }
    console.log(bad ? `${bad} lines to look at` : 'keys and line breaks match');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
