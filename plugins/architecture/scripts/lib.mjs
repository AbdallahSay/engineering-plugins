// Shared helpers: walk a tree, blank out comments, find projects, map files to modules, resolve C# and TypeScript references.
// Reads files only. Text based: good enough for leads, not a compiler.
import { readFileSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import { join, dirname, basename, resolve, relative, extname } from 'node:path';

export const SKIP = new Set(['node_modules', '.git', 'bin', 'obj', 'dist', 'build', 'out', 'vendor', '.next', '.nuxt', '.angular', '.nx', 'coverage', '.venv', 'venv', '.vs', '.idea', 'TestResults', 'wwwroot']);
const TS = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs|vue|svelte)$/;
const TEST_FILE = /\.(?:spec|test|e2e|stories|cy)\.[cm]?[jt]sx?$|(?:^|\/)(?:__tests__|__mocks__|e2e|cypress|playwright)\//;
export const slash = p => p.replace(/\\/g, '/');
export const isTs = f => TS.test(f) && !/\.d\.[cm]?ts$/.test(f);

export function walk(root) {
  const files = [], skipped = new Set(), unreadable = [];
  const go = dir => {
    let names;
    try { names = readdirSync(dir).sort(); } catch { unreadable.push(slash(relative(root, dir)) || '.'); return; }
    for (const n of names) {
      const p = join(dir, n);
      let s;
      try { s = lstatSync(p); } catch { continue; }
      if (s.isSymbolicLink()) continue;
      if (s.isDirectory()) { if (SKIP.has(n)) skipped.add(n); else go(p); }
      else if (s.size < 2_000_000) files.push(slash(relative(root, p)));
    }
  };
  go(root);
  return { files, skipped: [...skipped].sort(), unreadable };
}

// Replaces comments by spaces and keeps line numbers. blankStrings also empties string contents (for C#, where text can look like code).
export function scrub(src, { cs = false } = {}) {
  let out = '', i = 0;
  const n = src.length, blank = s => s.replace(/[^\n]/g, ' ');
  const take = end => { out += src.slice(i, end); i = end; };
  const drop = end => { out += blank(src.slice(i, end)); i = end; };
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { const e = src.indexOf('\n', i); drop(e < 0 ? n : e); continue; }
    if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); drop(e < 0 ? n : e + 2); continue; }
    if (cs && c === '"') {
      const raw = /^"{3,}/.exec(src.slice(i, i + 12))?.[0];
      if (raw) { const e = src.indexOf(raw, i + raw.length); drop(e < 0 ? n : e + raw.length); continue; }
      const verbatim = src[i - 1] === '@' || (src[i - 1] === '$' && src[i - 2] === '@');
      let e = i + 1;
      while (e < n) {
        if (verbatim) { if (src[e] === '"') { if (src[e + 1] === '"') { e += 2; continue; } break; } }
        else { if (src[e] === '\\') { e += 2; continue; } if (src[e] === '"' || src[e] === '\n') break; }
        e++;
      }
      drop(Math.min(n, e + 1)); continue;
    }
    if (cs && c === "'") { const m = /^'(?:\\.[^']{0,8}|[^'\\\n])'/.exec(src.slice(i, i + 14)); if (m) { drop(i + m[0].length); continue; } }
    if (!cs && (c === '"' || c === "'")) {
      let e = i + 1;
      while (e < n && src[e] !== c && src[e] !== '\n') e += src[e] === '\\' ? 2 : 1;
      take(Math.min(n, e + 1)); continue;
    }
    if (!cs && c === '`') { let e = i + 1; while (e < n && src[e] !== '`') e += src[e] === '\\' ? 2 : 1; take(Math.min(n, e + 1)); continue; }
    if (!cs && c === '/' && /(?:^|[=(,:;!&|?{}[\n]|\breturn)\s*$/.test(out.slice(-12))) {
      const m = /^\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\//.exec(src.slice(i, i + 500));
      if (m) { drop(i + m[0].length); continue; }
    }
    take(i + 1);
  }
  return out;
}

export const lineAt = (text, index) => { let l = 1; for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) l++; return l; };
const escape = s => s.replace(/[.+^${}()|[\]\\]/g, '\\$&');
export const glob = p => new RegExp('^' + escape(p).replace(/\*/g, '.*') + '$');
const under = (f, dir) => dir === '.' || dir === '' || f === dir || f.startsWith(dir + '/');
const clean = p => slash(p).replace(/^\.\//, '').replace(/\/+$/, '') || '.';

// modules: { "Name": "path" | ["path"], "feature:*": "src/app/features/*" }. The longest matching path wins.
export function moduleMapper(modules) {
  const rules = Object.entries(modules).flatMap(([name, paths]) => [].concat(paths).map(raw => {
    const p = clean(raw), stars = (p.match(/\*/g) || []).length;
    if (stars > 1) throw new Error(`module "${name}": at most one * in "${raw}"`);
    if (stars !== (name.includes('*') ? 1 : 0)) throw new Error(`module "${name}": use * in both the name and the path, or in neither`);
    return { name, re: p === '.' ? /^/ : new RegExp('^' + escape(p).replace(/\*/g, '([^/]+)') + (stars ? '/' : '(?:/|$)')), size: p.replace('*', '').length, path: raw };
  })).sort((a, b) => b.size - a.size);
  const used = new Set();
  const map = f => { for (const r of rules) { const m = r.re.exec(f); if (m) { used.add(r); return r.name.replace('*', m[1] ?? ''); } } return null; };
  map.unused = () => rules.filter(r => !used.has(r)).map(r => `${r.name} (${r.path})`);
  return map;
}

export function parseJsonc(text) {
  let out = '', i = 0, s = text.replace(/^\uFEFF/, '');
  while (i < s.length) {
    if (s[i] === '"') { let e = i + 1; while (e < s.length && s[e] !== '"') e += s[e] === '\\' ? 2 : 1; out += s.slice(i, e + 1); i = e + 1; }
    else if (s.startsWith('//', i)) { while (i < s.length && s[i] !== '\n') i++; }
    else if (s.startsWith('/*', i)) { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; }
    else if (s[i] === ',' && /^,\s*(?:(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)\s*)*[}\]]/.test(s.slice(i, i + 2000))) i++;
    else out += s[i++];
  }
  return JSON.parse(out);
}

const attr = (tag, name) => new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1];
export function readProjects(root, files) {
  return files.filter(f => /\.(?:cs|fs|vb)proj$/i.test(f)).map(file => {
    const xml = readFileSync(join(root, file), 'utf8').replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ' '));
    const dir = dirname(file), items = kind => [...xml.matchAll(new RegExp(`<${kind}\\b[^>]*>`, 'gi'))].map(m => ({ value: attr(m[0], 'Include'), line: lineAt(xml, m.index) })).filter(x => x.value);
    const packages = [...items('PackageReference'), ...items('FrameworkReference')];
    return {
      file, dir, name: basename(file).replace(/\.\w+$/, ''),
      refs: items('ProjectReference').map(r => ({ file: clean(slash(join(dir, slash(r.value)))), line: r.line })),
      packages, usings: items('Using').map(u => ({ ns: u.value, line: u.line })),
      test: /<IsTestProject>\s*true/i.test(xml) || packages.some(p => /^(?:Microsoft\.NET\.Test\.Sdk|xunit|NUnit|MSTest|TUnit)/i.test(p.value)) || /(?:Tests?|Specs?|Benchmarks?)$/.test(basename(file).replace(/\.\w+$/, '')),
    };
  });
}

export function isTestFile(f, projects) {
  if (TEST_FILE.test(f)) return true;
  const p = projects.filter(x => under(f, x.dir)).sort((a, b) => b.dir.length - a.dir.length)[0];
  return !!p?.test || /(?:^|\/)tests?\//.test(f);
}

const TYPE = /(?<![\w.])(?:(?:public|internal|private|protected|static|sealed|abstract|partial|readonly|ref|file|unsafe|new)\s+)*(class|interface|enum|struct|record(?:\s+(?:class|struct))?)\s+([A-Z_]\w*)/g;
export function parseCs(text) {
  const code = scrub(text, { cs: true });
  const namespaces = [...code.matchAll(/^\s*namespace\s+([\w.]+)/gm)].map(m => ({ ns: m[1], index: m.index }));
  const types = [...code.matchAll(TYPE)].map(m => ({ kind: m[1].split(/\s/)[0], name: m[2], index: m.index, ns: namespaces.filter(n => n.index < m.index).at(-1)?.ns ?? '' }));
  const usings = [...code.matchAll(/^\s*(global\s+)?using\s+(static\s+)?(?:\w+\s*=\s*)?([A-Za-z_][\w.]*)\s*(?:<[^;\n]*>)?\s*;/gm)].map(m => ({ ns: m[3], isStatic: !!m[2], global: !!m[1], line: lineAt(code, m.index + m[0].search(/\S/)) }));
  return { code, namespaces: [...new Set(namespaces.map(n => n.ns))], types, usings };
}

function tsPaths(root, files) {
  const configs = files.filter(f => /(?:^|\/)tsconfig[\w.-]*\.json$/.test(f)), out = [], bad = [];
  const load = (file, seen = new Set()) => {
    if (seen.has(file)) return {};
    seen.add(file);
    const json = parseJsonc(readFileSync(file, 'utf8')), own = json.compilerOptions ?? {};
    let base = {};
    for (const e of [].concat(json.extends ?? [])) {
      if (!e.startsWith('.')) continue;
      const p = [resolve(dirname(file), e), resolve(dirname(file), e + '.json')].find(x => existsSync(x) && lstatSync(x).isFile());
      if (p) base = { ...base, ...load(p, seen) };
    }
    const here = {};
    if (own.baseUrl) here.baseUrl = resolve(dirname(file), own.baseUrl);
    if (own.paths) { here.paths = own.paths; here.from = here.baseUrl ?? base.baseUrl ?? dirname(file); }
    return { ...base, ...here };
  };
  for (const c of configs) {
    try { const r = load(resolve(root, c)); if (r.paths || r.baseUrl) out.push({ dir: dirname(c), ...r }); } catch { bad.push(c); }
  }
  return { list: out.sort((a, b) => b.dir.length - a.dir.length), bad };
}

const IMPORT = /\b(?:import|export)\b([^'"`;]*?)\bfrom\s*(['"])([^'"\n]+)\2|\bimport\s*(['"])([^'"\n]+)\4|\bimport\s*\(\s*(['"`])([^'"`\n$]+)\6|\brequire\s*\(\s*(['"])([^'"\n]+)\8/g;
export function tsImports(text) {
  const code = scrub(text);
  return [...code.matchAll(IMPORT)].map(m => ({
    spec: m[3] ?? m[5] ?? m[7] ?? m[9], line: lineAt(code, m.index),
    kind: m[7] ? 'lazy' : m[3] && /^\s*type\s+[^,\s]/.test(m[1]) ? 'type' : 'static',
  }));
}

export function tsResolver(root, files) {
  const set = new Set(files), { list, bad } = tsPaths(root, files);
  const packages = new Map(files.filter(f => /(?:^|\/)package\.json$/.test(f)).flatMap(f => { try { const n = JSON.parse(readFileSync(join(root, f), 'utf8')).name; return n && f !== 'package.json' ? [[n, dirname(f)]] : []; } catch { return []; } }));
  const tryFile = p => {
    p = clean(p);
    const bare = p.replace(/\.[cm]?jsx?$/, '');
    for (const base of [p, bare]) for (const x of ['', '.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.vue', '.svelte', '/index.ts', '/index.tsx', '/index.js', '/src/index.ts', '/src/index.tsx']) if (set.has(base + x) && TS.test(base + x)) return base + x;
    return null;
  };
  const rel = p => slash(relative(root, p));
  const resolveSpec = (from, spec) => {
    if (spec.startsWith('.')) return { file: tryFile(slash(join(dirname(from), spec))), internal: true };
    for (const c of list) {
      if (!under(from, c.dir)) continue;
      const keys = Object.keys(c.paths ?? {}).sort((a, b) => b.length - a.length);
      for (const k of keys) {
        const [pre, post] = k.split('*');
        if (k.includes('*') ? spec.startsWith(pre) && spec.endsWith(post) && spec.length >= k.length - 1 : spec === k) {
          const star = k.includes('*') ? spec.slice(pre.length, spec.length - post.length) : '';
          for (const t of c.paths[k]) { const f = tryFile(rel(resolve(c.from, t.replace('*', star)))); if (f) return { file: f, internal: true }; }
        }
      }
      if (c.baseUrl) { const f = tryFile(rel(resolve(c.baseUrl, spec))); if (f) return { file: f, internal: true }; }
    }
    for (const [name, dir] of packages) if (spec === name || spec.startsWith(name + '/')) { const f = tryFile(dir + spec.slice(name.length)) ?? tryFile(dir + '/src/index') ?? tryFile(dir + '/index'); return { file: f, internal: true, dir }; }
    return { file: null, internal: false };
  };
  return { resolveSpec, bad };
}

// Default modules when no rules file is given: one per .NET project, and for TypeScript the first folder under src/app or src of each package.
export function defaultModule(files, projects) {
  const projectDirs = projects.map(p => ({ dir: p.dir, name: p.name })).sort((a, b) => b.dir.length - a.dir.length);
  const pkgs = files.filter(f => /(?:^|\/)package\.json$/.test(f)).map(f => dirname(f)).sort((a, b) => b.length - a.length);
  return f => {
    if (/\.(?:cs|fs|vb|csproj|fsproj|vbproj)$/i.test(f)) return projectDirs.find(p => under(f, p.dir))?.name ?? null;
    if (!TS.test(f)) return null;
    const pkg = pkgs.find(d => under(f, d)) ?? '.', inside = pkg === '.' ? f : f.slice(pkg.length + 1), label = pkg === '.' ? '' : basename(pkg) + ':';
    const m = /^((?:projects|apps|libs)\/[^/]+\/)?(src\/app\/|src\/|app\/|lib\/)?(.*)$/.exec(inside), rest = m[3].split('/');
    const head = (m[1] ? m[1].split('/')[1] + '/' : '') + (/^(?:features?|modules|domains|pages)$/.test(rest[0]) && rest.length > 2 ? `${rest[0]}/${rest[1]}` : rest.length > 1 ? rest[0] : '(root)');
    return label + head;
  };
}

// Builds every reference between files. edges: { from, to, toFiles, line, kind, what }
export function buildGraph(root, { includeTests = false } = {}) {
  const { files, skipped, unreadable } = walk(root), projects = readProjects(root, files);
  const byDir = [...projects].sort((a, b) => b.dir.length - a.dir.length);
  const projectOf = f => byDir.find(p => under(f, p.dir)) ?? null;
  const isTest = f => (/\.cs$/i.test(f) ? !!projectOf(f)?.test : TEST_FILE.test(f));
  const keep = f => includeTests || !isTest(f);
  const cs = new Map(), edges = [], externals = [], unresolved = [], notes = [];
  for (const f of files) if (/\.cs$/i.test(f) && !/\.(?:g|designer|generated)\.cs$/i.test(f) && keep(f)) cs.set(f, parseCs(readFileSync(join(root, f), 'utf8')));

  const nsFiles = new Map(), typesIn = new Map();
  for (const [f, p] of cs) {
    for (const ns of p.namespaces) nsFiles.set(ns, [...(nsFiles.get(ns) ?? []), f]);
    for (const t of p.types) { const k = t.ns; if (!typesIn.has(k)) typesIn.set(k, new Map()); const m = typesIn.get(k); m.set(t.name, [...(m.get(t.name) ?? []), f]); }
  }
  for (const [f, p] of cs) {
    const words = new Map();
    for (const m of p.code.matchAll(/(?<![\w])[A-Z_]\w*/g)) if (!words.has(m[0])) words.set(m[0], m.index);
    const mentioned = ns => { const out = new Map(); for (const [t, fs] of typesIn.get(ns) ?? []) { const at = words.get(t) ?? words.get(t.replace(/Attribute$/, '')); if (at !== undefined) for (const x of fs) if (x !== f && !out.has(x)) out.set(x, { t, at }); } return out; };
    const own = projectOf(f), seen = new Set();
    const add = (ns, line, kind) => {
      if (seen.has(ns)) return; seen.add(ns);
      const hit = mentioned(ns), declared = nsFiles.get(ns).filter(x => x !== f);
      if (hit.size) for (const [to, { t, at }] of hit) edges.push({ from: f, to, line: line ?? lineAt(p.code, at), kind, what: `${ns}.${t}`, sure: true });
      else if (line && declared.length) edges.push({ from: f, to: declared[0], toAny: declared, line, kind, what: ns, sure: false });
    };
    const usings = [...p.usings, ...(own?.usings ?? []).map(u => ({ ns: u.ns, line: null, project: true }))];
    for (const u of usings) {
      let ns = u.ns;
      if (!nsFiles.has(ns)) { const parent = ns.split('.').slice(0, -1).join('.'); if (typesIn.get(parent)?.has(ns.split('.').at(-1))) ns = parent; }
      if (nsFiles.has(ns)) add(ns, u.project ? undefined : u.line, 'using');
      else if (!u.project) externals.push({ from: f, name: u.ns, line: u.line });
    }
    for (const ns of p.namespaces) { const parts = ns.split('.'); for (let i = parts.length; i > 0; i--) { const a = parts.slice(0, i).join('.'); if (nsFiles.has(a)) add(a, undefined, 'same-namespace'); } }
    for (const m of p.code.matchAll(/\b(?:global::)?([A-Z]\w*(?:\.[A-Z]\w*)+)/g)) {
      if (/^\s*(?:global\s+)?(?:using|namespace)\b[^\n]*$/.test(p.code.slice(p.code.lastIndexOf('\n', m.index) + 1, m.index + 1))) continue;
      const parts = m[1].split('.');
      for (let i = parts.length - 1; i > 0; i--) {
        const ns = parts.slice(0, i).join('.'), to = typesIn.get(ns)?.get(parts[i])?.filter(x => x !== f);
        if (to?.length) { if (!seen.has(ns)) edges.push({ from: f, to: to[0], line: lineAt(p.code, m.index), kind: 'full-name', what: `${ns}.${parts[i]}`, sure: true }); break; }
      }
    }
  }
  const byFile = new Map(projects.map(p => [p.file.toLowerCase(), p]));
  for (const p of projects) if (includeTests || !p.test) {
    for (const r of p.refs) { const t = byFile.get(r.file.toLowerCase()); if (t) edges.push({ from: p.file, to: t.file, line: r.line, kind: 'project', what: t.name, sure: true }); else unresolved.push({ from: p.file, line: r.line, spec: r.file }); }
    for (const x of p.packages) externals.push({ from: p.file, name: x.value, line: x.line });
  }
  const { resolveSpec, bad } = tsResolver(root, files);
  for (const b of bad) notes.push(`could not parse ${b}: its path aliases are not followed`);
  const ts = files.filter(f => isTs(f) && keep(f));
  for (const f of ts) for (const i of tsImports(readFileSync(join(root, f), 'utf8'))) {
    const r = resolveSpec(f, i.spec);
    if (r.file) { if (r.file !== f) edges.push({ from: f, to: r.file, line: i.line, kind: i.kind, what: i.spec, sure: true }); }
    else if (r.internal) { if (!/\.(?:css|scss|less|json|svg|png|html|wasm)$/.test(i.spec)) unresolved.push({ from: f, line: i.line, spec: i.spec }); }
    else externals.push({ from: f, name: i.spec, line: i.line });
  }
  return { files, cs, ts, projects, projectOf, edges, externals, unresolved, skipped, unreadable, notes };
}

export function cycles(nodes, adj) {
  let n = 0; const idx = new Map(), low = new Map(), stack = [], on = new Set(), out = [];
  const visit = v => {
    idx.set(v, n); low.set(v, n++); stack.push(v); on.add(v);
    for (const w of adj.get(v) ?? []) { if (!idx.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); } else if (on.has(w)) low.set(v, Math.min(low.get(v), idx.get(w))); }
    if (low.get(v) === idx.get(v)) { const c = []; let w; do { w = stack.pop(); on.delete(w); c.push(w); } while (w !== v); if (c.length > 1) out.push(c.sort()); }
  };
  for (const v of nodes) if (!idx.has(v)) visit(v);
  // One shortest cycle per group, as an example.
  return out.map(group => {
    const set = new Set(group); let best = null;
    for (const s of group) {
      const prev = new Map([[s, null]]), q = [s];
      search: while (q.length) { const v = q.shift(); for (const w of adj.get(v) ?? []) { if (w === s) { const path = [v]; for (let x = prev.get(v); x !== null && x !== undefined; x = prev.get(x)) path.unshift(x); if (!best || path.length < best.length) best = path; break search; } if (set.has(w) && !prev.has(w)) { prev.set(w, v); q.push(w); } } }
    }
    return { group, example: best };
  });
}

export function args(argv, spec) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const [k, inline] = a.slice(2).split(/=(.*)/s), type = spec[k];
    if (!type) throw new Error(`unknown option --${k}`);
    if (type === 'flag') { o[k] = true; continue; }
    const v = inline ?? argv[++i];
    if (v === undefined) throw new Error(`--${k} needs a value`);
    o[k] = type === 'number' ? Number(v) : v;
    if (type === 'number' && !(o[k] >= 0)) throw new Error(`--${k} needs a number`);
  }
  return o;
}
