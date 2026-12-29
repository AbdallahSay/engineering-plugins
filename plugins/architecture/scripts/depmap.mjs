#!/usr/bin/env node
// Dependency map of a codebase: modules, cycles and broken rules, from .csproj references, C# namespaces and TypeScript imports.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { args, buildGraph, cycles, defaultModule, glob, moduleMapper, parseJsonc, slash } from './lib.mjs';

const HELP = `usage: depmap.mjs <path> [options]
  --rules <file>      JSON: modules, rules, public, packages (see the enforce skill)
  --baseline <file>   known findings, one key per line; only new ones fail
  --keys              print finding keys only, to create a baseline by redirecting
  --include-tests     follow test projects and spec files too
  --mermaid           print the module graph as Mermaid
  --json              print everything as JSON
Findings start with the failure number explained in the ai-pitfalls skill:
  AR-08 CYCLE   AR-10 PRIVATE   AR-12 PACKAGE   AR-13 RULE   AR-15 SPLIT
  notes: AR-07 undeclared use, AR-21 rule that checks nothing
exit: 0 clean, 1 findings, 2 wrong input. Reads files only; writes nothing.`;

const NUMBER = { CYCLE: 'AR-08', PRIVATE: 'AR-10', PACKAGE: 'AR-12', RULE: 'AR-13', SPLIT: 'AR-15' };
const KNOWN = ['modules', 'rules', 'public', 'packages', 'invariants', 'frozen', 'cycles', '$schema', '$comment'];
export function checkConfig(c) {
  if (!c || typeof c !== 'object' || !c.modules || !Object.keys(c.modules).length) throw new Error('rules file needs a non-empty "modules" object');
  for (const k of Object.keys(c)) if (!KNOWN.includes(k)) throw new Error(`rules file: unknown key "${k}"`);
  for (const [kind, list] of [['rules', c.rules ?? []], ['packages', c.packages ?? []]]) for (const r of list) {
    if (typeof r.from !== 'string' || !(Array.isArray(r.allow) || Array.isArray(r.deny))) throw new Error(`${kind}: each entry needs "from" and an "allow" or "deny" list`);
  }
  for (const i of c.invariants ?? []) if (typeof i.never !== 'string' || !Array.isArray(i.data) || !i.data.length) throw new Error('invariants: each entry needs "never" (the sentence) and "data" (files or folders that the rule reads or writes)');
  for (const f of c.frozen ?? []) if (typeof f.path !== 'string') throw new Error('frozen: each entry needs a "path"');
  return c;
}

export function analyse(root, config, opts = {}) {
  const g = buildGraph(root, opts), map = config ? moduleMapper(config.modules) : defaultModule(g.files, g.projects);
  const mod = new Map(), of = f => { if (!mod.has(f)) mod.set(f, map(f)); return mod.get(f); };
  const code = [...g.cs.keys(), ...g.ts], sizes = new Map();
  for (const f of [...code, ...g.projects.filter(p => opts.includeTests || !p.test).map(p => p.file)]) { const m = of(f); if (m) sizes.set(m, (sizes.get(m) ?? 0) + (/proj$/i.test(f) ? 0 : 1)); }
  const outside = code.filter(f => !of(f)).length;

  const links = new Map(), findings = [], ambiguous = [];
  const report = (id, key, text) => findings.push({ failure: NUMBER[id], id, key: `${id} ${key}`, text });
  for (const e of g.edges) {
    const a = of(e.from); if (!a) continue;
    // A using without a recognisable type counts only when one module owns the namespace.
    if (!e.sure) { const owners = new Set(e.toAny.map(of)); if (owners.size > 1) { ambiguous.push(e); continue; } }
    const b = of(e.to); if (!b || a === b) continue;
    const k = `${a}\0${b}`; if (!links.has(k)) links.set(k, { from: a, to: b, uses: [] }); links.get(k).uses.push(e);
  }
  const names = [...sizes.keys()].sort(), adj = new Map(names.map(n => [n, []]));
  // References that exist only as types vanish at run time, but they still couple the modules.
  for (const l of links.values()) { if (!adj.has(l.from)) adj.set(l.from, []); adj.get(l.from).push(l.to); }
  const match = (list, n) => list.some(p => glob(p).test(n));
  const used = new Set();
  if (config) {
    for (const l of links.values()) for (const [i, r] of (config.rules ?? []).entries()) {
      if (!glob(r.from).test(l.from)) continue;
      used.add(i);
      const bad = (r.allow && !match(r.allow, l.to)) || (r.deny && match(r.deny, l.to) && !(r.except && match(r.except, l.to)));
      if (bad) for (const e of l.uses) report('RULE', `${l.from} -> ${l.to} ${e.from} -> ${e.to}`, `${l.from} must not use ${l.to}: ${e.from}:${e.line} (${e.kind} ${e.what})${r.why ? ' - ' + r.why : ''}`);
    }
    for (const [name, paths] of Object.entries(config.public ?? {})) {
      const allowed = [].concat(paths).map(p => slash(p).replace(/^\.\//, '').replace(/\/+$/, ''));
      for (const l of links.values()) if (glob(name).test(l.to)) for (const e of l.uses) {
        if (e.kind === 'project') continue;
        const star = glob(name).source.includes('.*') ? l.to.slice(name.indexOf('*'), l.to.length - (name.length - name.indexOf('*') - 1)) : '';
        const ok = f => allowed.map(p => p.replace('*', star)).some(p => f === p || f.startsWith(p + '/'));
        if (!(e.sure ? ok(e.to) : e.toAny.some(ok))) report('PRIVATE', `${l.from} -> ${l.to} ${e.from} -> ${e.to}`, `${l.from} reaches inside ${l.to}: ${e.from}:${e.line} uses ${e.to} (${e.what})`);
      }
    }
    for (const r of config.packages ?? []) for (const x of g.externals) {
      const m = of(x.from); if (!m || !glob(r.from).test(m)) continue;
      if ((r.deny && match(r.deny, x.name)) || (r.allow && !match(r.allow, x.name))) report('PACKAGE', `${m} ${x.name} ${x.from}`, `${m} must not use ${x.name}: ${x.from}:${x.line}${r.why ? ' - ' + r.why : ''}`);
    }
  }
  const lost = [];
  for (const i of config?.invariants ?? []) {
    const owners = new Map();
    for (const raw of i.data) {
      const p = slash(raw).replace(/^\.\//, '').replace(/\/+$/, ''), hit = code.filter(f => f === p || f.startsWith(p + '/'));
      if (!hit.length) { lost.push(`AR-21 invariant "${i.never}": ${raw} matches no file`); continue; }
      for (const f of hit) { const m = of(f) ?? '(no module)'; if (!owners.has(m)) owners.set(m, f); }
    }
    if (owners.size > 1) report('SPLIT', `${[...owners.keys()].sort().join(' ')} ${i.never}`, `"${i.never}" is split between ${[...owners].map(([m, f]) => `${m} (${f})`).join(' and ')}: no single transaction or owner keeps it true`);
  }
  if (config?.cycles !== false) for (const c of cycles(names, adj)) {
    const hops = c.example.map((a, i) => links.get(`${a}\0${c.example[(i + 1) % c.example.length]}`));
    report('CYCLE', c.group.join(' '), `${[...c.example, c.example[0]].join(' -> ')}${c.group.length > c.example.length ? ` (${c.group.length} modules are entangled)` : ''}\n` + hops.map(h => { const e = h.uses.find(u => u.kind !== 'type') ?? h.uses[0]; return `    ${h.from} -> ${h.to}: ${e.from}:${e.line} (${h.uses.every(u => u.kind === 'type') ? 'types only, ' : ''}${h.uses.length} use${h.uses.length > 1 ? 's' : ''})`; }).join('\n'));
  }
  // Code that uses a project it never declares: it arrives through another reference.
  const hidden = new Map();
  for (const e of g.edges) if (e.sure && e.from.endsWith('.cs') && e.to.endsWith('.cs')) {
    const a = g.projectOf(e.from), b = g.projectOf(e.to);
    if (a && b && a !== b && !a.refs.some(r => r.file.toLowerCase() === b.file.toLowerCase())) { const k = `${a.name} -> ${b.name}`; if (!hidden.has(k)) hidden.set(k, e); }
  }
  const notes = [...g.notes, ...lost];
  for (const [k, e] of hidden) notes.push(`AR-07 undeclared project use ${k}: ${e.from}:${e.line} (reaches it through another reference, or shares a type name)`);
  if (config) {
    for (const u of map.unused()) notes.push(`AR-21 module path matches no file: ${u}`);
    for (const r of [...(config.rules ?? []), ...(config.packages ?? [])]) if (!names.some(n => glob(r.from).test(n))) notes.push(`AR-21 rule for "${r.from}" matches no module, so it checks nothing`);
    for (const r of config.rules ?? []) for (const t of [...(r.allow ?? []), ...(r.deny ?? [])]) if (!names.some(n => glob(t).test(n))) notes.push(`AR-21 "${t}" in the rule for "${r.from}" matches no module`);
    for (const n of Object.keys(config.public ?? {})) if (!names.some(m => glob(n).test(m))) notes.push(`AR-21 "public" entry "${n}" matches no module`);
  }
  const unique = [...new Map(findings.map(f => [f.key, f])).values()];
  return { modules: names.map(n => ({ name: n, files: sizes.get(n), uses: (adj.get(n) ?? []).length, usedBy: [...links.values()].filter(l => l.to === n).length })), links: [...links.values()].map(l => ({ from: l.from, to: l.to, count: l.uses.length, example: `${l.uses[0].from}:${l.uses[0].line}` })), findings: unique, notes, outside, ambiguous: ambiguous.length, unresolved: g.unresolved, skipped: g.skipped, unreadable: g.unreadable, files: code.length };
}

const main = () => {
  const o = args(process.argv.slice(2), { rules: 'value', baseline: 'value', keys: 'flag', 'include-tests': 'flag', mermaid: 'flag', json: 'flag', help: 'flag' });
  if (o.help) { console.log(HELP); return 0; }
  if (o._.length !== 1) { console.error(HELP); return 2; }
  const root = resolve(o._[0]);
  if (!statSync(root).isDirectory()) throw new Error('path is not a folder');
  const config = o.rules ? checkConfig(parseJsonc(readFileSync(o.rules, 'utf8'))) : null;
  const known = new Set(o.baseline ? readFileSync(o.baseline, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#')) : []);
  const r = analyse(root, config, { includeTests: !!o['include-tests'] });
  if (!r.files) { console.error('error: no C# or TypeScript/JavaScript source files found'); return 2; }
  const fresh = r.findings.filter(f => !known.has(f.key)), keys = new Set(r.findings.map(f => f.key)), gone = [...known].filter(k => !keys.has(k));
  if (o.keys) { console.log(r.findings.map(f => f.key).sort().join('\n')); return 0; }
  if (o.json) { console.log(JSON.stringify({ ...r, known: r.findings.length - fresh.length, fresh, gone }, null, 2)); return fresh.length ? 1 : 0; }
  if (o.mermaid) {
    const id = new Map(r.modules.map((m, i) => [m.name, `m${i}`]));
    console.log(['graph TD', ...r.modules.map(m => `  ${id.get(m.name)}["${m.name.replace(/"/g, "'")}"]`), ...r.links.map(l => `  ${id.get(l.from)} -->|${l.count}| ${id.get(l.to)}`)].join('\n'));
    return 0;
  }
  console.log(`Modules (${r.modules.length})   files   uses   used by`);
  for (const m of r.modules) console.log(`  ${m.name}   ${m.files}   ${m.uses}   ${m.usedBy}`);
  console.log(`\nDependencies (${r.links.length})`);
  for (const l of r.links.sort((a, b) => a.from.localeCompare(b.from) || b.count - a.count)) console.log(`  ${l.from} -> ${l.to}  x${l.count}  e.g. ${l.example}`);
  const shown = 60;
  console.log(`\nFindings (${fresh.length}${known.size ? ` new, ${r.findings.length - fresh.length} known` : ''})`);
  for (const f of fresh.slice(0, shown)) console.log(`  ${f.failure} ${f.id} ${f.text}`);
  if (fresh.length > shown) console.log(`  ... ${fresh.length - shown} more: use --json`);
  for (const k of gone) console.log(`  FIXED remove from the baseline: ${k}`);
  if (r.notes.length) { console.log('\nNotes'); for (const n of r.notes) console.log(`  ${n}`); }
  if (r.unresolved.length) console.log(`\n${r.unresolved.length} local imports could not be resolved, e.g. ${r.unresolved[0].from}:${r.unresolved[0].line} "${r.unresolved[0].spec}". Their edges are missing (AR-22).`);
  console.log(`\n${r.files} files read${r.outside ? `, ${r.outside} outside every module` : ''}${r.ambiguous ? `, ${r.ambiguous} usings shared by several modules ignored` : ''}${o['include-tests'] ? '' : ', tests left out'}.${r.skipped.length ? ` Skipped folders: ${r.skipped.join(', ')}.` : ''}${r.unreadable.length ? ` Unreadable: ${r.unreadable.join(', ')}.` : ''}`);
  console.log('Text based: reflection, dependency injection, routes, SQL and generated code are invisible here. Open each finding before acting on it.');
  return fresh.length ? 1 : 0;
};
if (basename(process.argv[1] ?? '') === 'depmap.mjs') {
  try { process.exitCode = main(); } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 2; }
}
