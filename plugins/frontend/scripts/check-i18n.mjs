#!/usr/bin/env node
// Compares translation files with a base language: missing keys, broken placeholders and tags, incomplete plurals. Reads files only.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, basename, dirname, extname } from 'node:path';

const HELP = `usage: check-i18n.mjs [--lang=CODE] [--max=N] <base.json|base-folder> <other.json|other-folder>...
  Compares each other file with the base. Folders are compared file by file, by name.
  --lang=CODE   language of the other file, when its name does not say (ar.json, messages.ar.json and ar/x.json are understood)
  --max=N       lines shown per kind (default 15, 0 = all)
Understands nested and flat JSON, {name}, {{name}}, %s, ICU plurals and i18next plural suffixes (key_one, key_other).
Exit code: 0 no problems (UNTRANSLATED alone does not fail), 1 problems, 2 bad input.`;

export function flatten(o, pre = '', out = {}) {
  for (const [k, v] of Object.entries(o)) { const key = pre ? `${pre}.${k}` : k; if (v && typeof v === 'object') flatten(v, key, out); else out[key] = v; }
  return out;
}
const SUFFIX = /_(zero|one|two|few|many|other)$/;
// Splits ICU arguments out of a message: { name, type, options } at the top level and inside plural branches.
export function icu(s) {
  const args = [];
  const parse = t => {
    for (let i = 0; i < t.length; i++) {
      if (t[i] !== '{') continue;
      let d = 0, j = i; for (; j < t.length; j++) { if (t[j] === '{') d++; else if (t[j] === '}' && !--d) break; }
      if (j >= t.length) { args.push({ broken: true }); return; }
      const body = t.slice(i + 1, j), m = /^\s*([\w.$-]+)\s*(?:,\s*(\w+)\s*(?:,([\s\S]*))?)?$/.exec(body);
      if (body.startsWith('{')) { const n = /^\{\s*-?\s*([\w.$-]+)/.exec(body); if (n) args.push({ name: n[1] }); }
      else if (m) {
        const a = { name: m[1], type: m[2] }; args.push(a);
        if (/^(?:plural|selectordinal|select)$/.test(m[2] ?? '')) {
          a.options = []; const o = m[3] ?? ''; let k = 0;
          while (k < o.length) { const h = /^\s*(?:offset:\d+\s*)?([=\w-]+)\s*\{/.exec(o.slice(k)); if (!h) break; a.options.push(h[1]); let e = k + h[0].length, n = 1; const from = e; for (; e < o.length && n; e++) n += o[e] === '{' ? 1 : o[e] === '}' ? -1 : 0; parse(o.slice(from, e - 1)); k = e; }
        }
      }
      i = j;
    }
  };
  parse(s); return args;
}
const names = s => [...new Set([...icu(s).map(a => a.name).filter(Boolean), ...(s.match(/%(?:\d+\$)?[sd]|\$t\([^)]*\)/g) ?? [])])].sort().join(' ');
const tagsIn = s => [...s.matchAll(/<\/?([a-z][\w-]*|\d+)\b[^>]*>/gi)].map(m => m[1].toLowerCase()).sort().join(' ');

export function compare(base, other, lang) {
  const b = flatten(base), o = flatten(other), out = [], add = (kind, key, note = '') => out.push({ kind, key, note });
  let need = []; try { need = new Intl.PluralRules(lang).resolvedOptions().pluralCategories; } catch {}
  const groups = x => { const g = {}; for (const k of Object.keys(x)) { const m = SUFFIX.exec(k); if (m) (g[k.slice(0, m.index)] ??= new Set()).add(m[1]); } for (const k in g) if (!g[k].has('other')) delete g[k]; return g; };
  const gb = groups(b), go = groups(o), plural = (k, g) => { const m = SUFFIX.exec(k); return m && g[k.slice(0, m.index)]; };
  for (const g of Object.keys(gb)) if (!go[g]) add('MISSING', g + '_*', 'plural group');
  for (const [g, have] of Object.entries(go)) { const gap = need.filter(c => !have.has(c)); if (gap.length) add('PLURAL', g + '_*', `no form for ${gap.join(', ')}`); }
  for (const [k, v] of Object.entries(b)) {
    if (plural(k, gb)) continue;
    if (!(k in o)) { add('MISSING', k); continue; }
    const w = o[k];
    if (typeof v !== 'string' || typeof w !== 'string') { if (typeof v !== typeof w) add('TYPE', k, `${typeof v} and ${typeof w}`); continue; }
    if (v.trim() && !w.trim()) { add('EMPTY', k); continue; }
    const p = names(v), q = names(w); if (p !== q) add('PLACEHOLDER', k, `base has [${p}], this has [${q}]`);
    if (tagsIn(v) !== tagsIn(w)) add('TAG', k, `base has [${tagsIn(v)}], this has [${tagsIn(w)}]`);
    if (v === w && /\p{L}{3,}.*\s.*\p{L}{3,}/u.test(v.replace(/\{[^}]*\}/g, ''))) add('UNTRANSLATED', k);
  }
  for (const k of Object.keys(o)) if (!(k in b) && !plural(k, go)) add('EXTRA', k); else if (plural(k, go) && !gb[k.replace(SUFFIX, '')] && k.endsWith('_other')) add('EXTRA', k.replace(SUFFIX, '_*'));
  for (const [k, w] of Object.entries(o)) if (typeof w === 'string') for (const a of icu(w)) {
    if (a.broken) add('SYNTAX', k, 'unbalanced {');
    else if (a.options && !a.options.includes('other')) add('SYNTAX', k, `${a.type} without other`);
    else if (a.type === 'plural') { const gap = need.filter(c => !a.options.includes(c)); if (gap.length) add('PLURAL', k, `${a.name}: no form for ${gap.join(', ')}`); }
  }
  return out;
}
const LANG = /^[a-z]{2,3}(?:[-_][A-Za-z]{2,4})?$/;
export const langOf = f => { const n = basename(f, extname(f)), tail = /[._-]([a-z]{2}(?:[-_][A-Z][A-Za-z]{1,3})?)$/.exec(n)?.[1]; return [n, tail, basename(dirname(f))].find(x => x && LANG.test(x))?.replace('_', '-'); };

if (process.argv[1]?.endsWith('check-i18n.mjs')) {
  const args = process.argv.slice(2), opt = n => args.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  const bad = args.find(a => a.startsWith('--') && !/^--(?:lang=.+|max=\d+)$/.test(a)), files = args.filter(a => !a.startsWith('--')), max = +(opt('max') ?? 15);
  if (bad || files.length < 2) { console.error(bad ? `unknown option ${bad}` : HELP); process.exit(2); }
  const read = f => { try { const j = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); if (!j || typeof j !== 'object') throw new Error('not an object'); return j; } catch (e) { throw new Error(`${f}: ${e.message}`); } };
  let fail = 0;
  try {
    const pairs = [], [base, ...others] = files;
    for (const o of others) {
      if (statSync(base).isDirectory() !== statSync(o).isDirectory()) throw new Error('compare a file with a file, or a folder with a folder');
      if (statSync(base).isDirectory()) { const l = d => readdirSync(d).filter(f => f.endsWith('.json')); const a = l(base), b = l(o); if (!a.length) throw new Error(`no .json files in ${base}`); for (const f of a) if (b.includes(f)) pairs.push([join(base, f), join(o, f)]); else { console.log(`MISSING FILE ${join(o, f)}`); fail = 1; } for (const f of b) if (!a.includes(f)) console.log(`EXTRA FILE ${join(o, f)}`); }
      else pairs.push([base, o]);
    }
    for (const [a, b] of pairs) {
      const lang = opt('lang') ?? langOf(b), r = compare(read(a), read(b), lang), by = Object.groupBy(r, x => x.kind);
      console.log(`\n${b} against ${a}${lang ? `, plural rules for ${lang}` : ', language unknown: plural forms not checked, use --lang'}`);
      for (const [k, l] of Object.entries(by)) { if (k !== 'UNTRANSLATED' && k !== 'EXTRA') fail = 1; console.log(`FE-52 ${k} (${l.length})`); for (const x of max ? l.slice(0, max) : l) console.log(`  ${x.key}${x.note ? `  ${x.note}` : ''}`); if (max && l.length > max) console.log(`  ... ${l.length - max} more`); }
      if (!r.length) console.log('No differences found.');
    }
  } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  console.log('\nKeys built at run time and the quality of the wording are not checked.');
  process.exitCode = fail;
}
