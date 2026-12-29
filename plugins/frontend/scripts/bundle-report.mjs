#!/usr/bin/env node
// Reports what a browser downloads first from a finished build, and what waits. Reads files only.
import { readFileSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import { join, relative, extname, dirname, posix } from 'node:path';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';

const HELP = `usage: bundle-report.mjs [options] <browser-build-folder>
  --html=FILE         page that defines the first load, relative to the folder (default: index.html, then index.csr.html)
  --max-initial=SIZE  exit 1 when initial JS + CSS exceeds SIZE after brotli, for example 150kB
  --max-lazy=SIZE     exit 1 when any single lazy file exceeds SIZE after brotli
  --top=N             lazy files shown (default 15, 0 = all)
  --json              machine-readable output
Initial = scripts, styles and modulepreloads of the page plus everything they import statically.
Sizes: 1 kB = 1000 bytes. Brotli quality 11, gzip level 9; a server that compresses on the fly usually sends more.
Exit code: 0 fine, 1 over a limit, 2 bad input.`;

export function parseSize(s) { const m = /^(\d+(?:\.\d+)?)\s*(b|kb|mb)?$/i.exec(s ?? ''); return m ? Math.round(m[1] * { b: 1, kb: 1e3, mb: 1e6 }[(m[2] ?? 'b').toLowerCase()]) : NaN; }
export function pageAssets(html) {
  const out = [], at = (t, n) => new RegExp(`\\b${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(t)?.slice(1).find(Boolean);
  for (const [t] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    if (/^<script/i.test(t)) { const s = at(t, 'src'); if (s && !/\bnomodule\b/i.test(t)) out.push(s); }
    else if (/^(?:stylesheet|modulepreload)$/i.test(at(t, 'rel') ?? '') || (/^preload$/i.test(at(t, 'rel') ?? '') && /^(?:script|style)$/i.test(at(t, 'as') ?? ''))) out.push(at(t, 'href'));
  }
  return [...new Set(out.filter(Boolean))];
}
// import"./a.js" and import{x}from"./a.js" and export*from"./a.js", but not import("./a.js").
export const staticImports = js => [...new Set([...js.matchAll(/(?:^|[;}\s\n])(?:import|export)\s*(?:[\w$*{}\s,]+?from\s*)?["']([^"'\n]+\.m?js)["']/g)].map(m => m[1]))];

const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f), s = lstatSync(p); return s.isSymbolicLink() ? [] : s.isDirectory() ? walk(p) : [p]; });
export function report(dir, html) {
  const names = walk(dir).map(f => relative(dir, f).replaceAll('\\', '/')), known = new Set(names);
  const page = html ?? ['index.html', 'index.csr.html'].find(f => known.has(f));
  if (html && !known.has(html)) throw new Error(`${html} is not in the folder`);
  const find = (ref, from = '') => {
    if (/^(?:https?:)?\/\//.test(ref)) return;
    let p = ref.split(/[?#]/)[0]; try { p = decodeURIComponent(p); } catch {}
    if (/^\.\.?\//.test(p)) { const q = posix.normalize(posix.join(posix.dirname(from), p)); if (known.has(q)) return q; }
    // A deploy prefix such as /app/ is not part of the folder: drop leading parts until a file matches.
    for (let parts = p.replace(/^[./]+/, '').split('/'); parts.length; parts = parts.slice(1)) if (known.has(parts.join('/'))) return parts.join('/');
  };
  const refs = page ? pageAssets(readFileSync(join(dir, page), 'utf8')) : [], initial = new Set(), missing = [], external = refs.filter(r => /^(?:https?:)?\/\//.test(r));
  const queue = refs.filter(r => !external.includes(r)).map(r => find(r, page) ?? (missing.push(r), null)).filter(Boolean);
  for (let f; (f = queue.shift());) if (!initial.has(f)) { initial.add(f); if (/\.m?js$/.test(f)) for (const i of staticImports(readFileSync(join(dir, f), 'utf8'))) { const g = find(i, f); if (g) queue.push(g); } }
  const files = names.filter(f => /\.(?:m?js|css)$/.test(f)).map(name => {
    const b = readFileSync(join(dir, name));
    return { name, initial: initial.has(name), raw: b.length, gzip: gzipSync(b, { level: 9 }).length, brotli: brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }).length };
  }).sort((a, b) => b.brotli - a.brotli);
  const sum = l => l.reduce((s, f) => ({ raw: s.raw + f.raw, gzip: s.gzip + f.gzip, brotli: s.brotli + f.brotli }), { raw: 0, gzip: 0, brotli: 0 });
  const fonts = names.filter(f => /\.(?:woff2?|ttf|otf)$/.test(f)).map(name => ({ name, raw: lstatSync(join(dir, name)).size }));
  return { page, files, total: { initial: sum(files.filter(f => f.initial)), lazy: sum(files.filter(f => !f.initial)) }, fonts, external, missing, maps: names.filter(f => f.endsWith('.map')).length };
}

if (process.argv[1]?.endsWith('bundle-report.mjs')) {
  const args = process.argv.slice(2), opt = n => args.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  const dirs = args.filter(a => !a.startsWith('--')), bad = args.find(a => a.startsWith('--') && !/^--(?:json|html=.+|max-initial=.+|max-lazy=.+|top=\d+)$/.test(a));
  const [mi, ml] = ['max-initial', 'max-lazy'].map(n => opt(n) === undefined ? Infinity : parseSize(opt(n)));
  if (bad || dirs.length !== 1 || Number.isNaN(mi) || Number.isNaN(ml)) { console.error(bad ? `unknown option ${bad}` : Number.isNaN(mi) || Number.isNaN(ml) ? 'sizes look like 150kB' : HELP); process.exit(2); }
  let r; try { if (!existsSync(dirs[0]) || !lstatSync(dirs[0]).isDirectory()) throw new Error(`not a folder: ${dirs[0]}`); r = report(dirs[0], opt('html')); if (!r.files.length) throw new Error('no .js or .css files here: pass the folder the browser is served from'); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  const lazy = r.files.filter(f => !f.initial), over = [];
  if (r.page && r.total.initial.brotli > mi) over.push(`FE-39 initial ${r.total.initial.brotli} B is over ${mi} B`);
  if (r.page) for (const f of lazy) if (f.brotli > ml) over.push(`FE-39 ${f.name} ${f.brotli} B is over ${ml} B`);
  if (!r.page && mi !== Infinity) { console.error('error: no HTML page, so the initial load is unknown: use --html'); process.exit(2); }
  if (args.includes('--json')) console.log(JSON.stringify({ ...r, over }, null, 1));
  else {
    const k = n => (n / 1000).toFixed(1).padStart(9), row = f => console.log(`${k(f.raw)}${k(f.gzip)}${k(f.brotli)}  ${f.name}`), top = +(opt('top') ?? 15);
    console.log(`       raw     gzip   brotli  (kB)`);
    if (r.page) { console.log(`Initial, from ${r.page}`); r.files.filter(f => f.initial).forEach(row); row({ ...r.total.initial, name: 'TOTAL initial' }); }
    else console.log('No index page found: files are not split into initial and lazy. Use --html, or the framework\'s own analyser.');
    if (lazy.length) { console.log(r.page ? 'Lazy' : 'All files'); (top ? lazy.slice(0, top) : lazy).forEach(row); if (top && lazy.length > top) console.log(`  ... ${lazy.length - top} more`); row({ ...r.total.lazy, name: 'TOTAL' + (r.page ? ' lazy' : '') }); }
    if (r.fonts.length) { console.log('Fonts (already compressed)'); for (const f of r.fonts.sort((a, b) => b.raw - a.raw)) console.log(`${k(f.raw)}  ${f.name}`); }
    if (r.external.length) console.log(`From other hosts, not measured: ${r.external.map(u => u.split(/[?#]/)[0]).join(', ')}`);
    if (r.missing.length) console.log(`Referenced but not found: ${r.missing.join(', ')}`);
    if (r.maps) console.log(`${r.maps} source maps are in this folder: are they meant to be public?`);
    for (const o of over) console.log(`OVER LIMIT ${o}`);
  }
  process.exitCode = over.length ? 1 : 0;
}
