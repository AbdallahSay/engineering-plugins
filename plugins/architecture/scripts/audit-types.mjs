#!/usr/bin/env node
// Finds what compiles but may not be needed, connected or allowed: unwired types, one-implementation interfaces, repeats, and structural traps.
import { readFileSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { buildGraph, args, lineAt, scrub, isTs } from './lib.mjs';

const HELP = `usage: audit-types.mjs <path> [--only ID,ID] [--json]
  AR-02 ONE_IMPL       a C# interface with exactly one implementation
  AR-03 GENERIC_REPO   a generic repository interface in a code base that uses a DbContext
  AR-14 TWO_SAVES      saves on two different contexts close together, no transaction in the file
  AR-17 UNWIRED        a C# type, extension method or TypeScript export that no other production code mentions
  AR-18 HIDDEN_CTRL    an internal MVC controller: it is never discovered
  AR-25 SUPPRESSED     a boundary switched off: lint comment, or internals opened to a project that is no test
  AR-27 SAME_NAME      the same type name declared in different namespaces or folders
  AR-27 SAME_HELPER    the same static or exported helper name declared in several files
  AR-37 LICENCE        a package version that is under different licence terms than earlier ones
exit: 0 nothing found, 1 leads, 2 wrong input. Reads files only.`;

// Found by the framework through reflection or convention, so silence elsewhere is normal.
const BY_CONVENTION = /(?:Controller|Hub|PageModel|Migration|ModelSnapshot|Program|Startup|DesignTimeDbContextFactory)$/;
const WIRING = [
  [/\b(?:BackgroundService|IHostedService)\b/, 'register it with AddHostedService'],
  [/\bIExceptionHandler\b/, 'register it with AddExceptionHandler'],
  [/\bAbstractValidator\b/, 'is an assembly scan or registration present, and does something call it?'],
  [/\bIHealthCheck\b/, 'register it with AddHealthChecks().AddCheck'],
  [/\b(?:SaveChangesInterceptor|DbCommandInterceptor|I\w*Interceptor)\b/, 'add it with AddInterceptors'],
  [/\bIEntityTypeConfiguration\b/, 'is ApplyConfigurationsFromAssembly called?'],
  [/\bDelegatingHandler\b/, 'add it with AddHttpMessageHandler'],
  [/\b(?:IEndpointFilter|IAuthorizationHandler|AuthorizationHandler|IMiddleware)\b/, 'registered and added to the pipeline?'],
];
const COMMON = new Set(['Program', 'Startup', 'Result', 'Error', 'Request', 'Response', 'Query', 'Command', 'Handler', 'Validator', 'Endpoint', 'Constants', 'DependencyInjection', 'Main', 'Dispose', 'Create', 'Map', 'Handle', 'ToString', 'Equals', 'GetHashCode', 'Configure', 'Parse', 'TryParse', 'From', 'of', 'main', 'default', 'handler', 'config', 'routes']);

const NUMBER = { ONE_IMPL: 'AR-02', GENERIC_REPO: 'AR-03', TWO_SAVES: 'AR-14', UNWIRED: 'AR-17', HIDDEN_CTRL: 'AR-18', SUPPRESSED: 'AR-25', SAME_NAME: 'AR-27', SAME_HELPER: 'AR-27', LICENCE: 'AR-37' };
// First major version under the newer terms. Checked 2026-12-28; sources are in structure/references/dotnet-libraries.md.
const LICENCE = { mediatr: 13, automapper: 15, masstransit: 9, fluentassertions: 8 };

export function audit(root) {
  const g = buildGraph(root), leads = [], add = (id, file, line, text) => leads.push({ failure: NUMBER[id], id, file, line, text });
  const words = new Map();
  for (const [f, p] of g.cs) for (const w of new Set(p.code.match(/[A-Za-z_]\w*/g) ?? [])) words.set(w, (words.get(w) ?? new Set()).add(f));
  for (const f of g.files) if (/\.(?:razor|cshtml|xaml)$/.test(f)) for (const w of new Set(readFileSync(join(root, f), 'utf8').match(/[A-Za-z_]\w*/g) ?? [])) words.set(w, (words.get(w) ?? new Set()).add(f));
  const all = [...g.cs.values()].map(p => p.code).join('\n');
  const scan = { config: /ApplyConfigurationsFromAssembly/.test(all), validator: /AddValidatorsFromAssembly/.test(all), any: /\.Scan\s*\(|RegisterServicesFromAssembl|\bGetExportedTypes\(|\bGetTypes\(/.test(all) };

  const usesDbContext = /:\s*(?:\w+\.)*\w*DbContext\b/.test(all) || g.externals.some(x => /EntityFrameworkCore/.test(x.name));
  for (const [f, p] of g.cs) {
    if (usesDbContext) for (const m of p.code.matchAll(/\binterface\s+(I\w*Repository)\s*</g)) add('GENERIC_REPO', f, lineAt(p.code, m.index), `${m[1]}<> wraps an ORM that already is one: which rule does it protect?`);
    for (const m of p.code.matchAll(/\binternal\s+(?:(?:sealed|abstract|partial)\s+)*class\s+(\w+)(?:\s*\([^{;]*\))?\s*:\s*(?:Controller|ControllerBase)\b/g)) add('HIDDEN_CTRL', f, lineAt(p.code, m.index), `${m[1]} is internal: MVC does not discover it, its routes answer 404`);
    const saves = [...p.code.matchAll(/\b(\w+)\s*\.\s*SaveChanges(?:Async)?\s*\(/g)];
    if (!/BeginTransaction|UseTransaction|TransactionScope/.test(p.code)) for (let i = 1; i < saves.length; i++) {
      const between = p.code.slice(saves[i - 1].index, saves[i].index);
      if (saves[i][1] !== saves[i - 1][1] && !/^\s*(?:public|private|internal|protected)\s[^;=\n]*\(/m.test(between)) add('TWO_SAVES', f, lineAt(p.code, saves[i].index), `${saves[i - 1][1]} is already committed when ${saves[i][1]} fails`);
    }
  }
  for (const f of g.files) {
    if (/\.(?:cs|vb|fs)proj$|\.props$|\.targets$/i.test(f)) {
      const xml = readFileSync(join(root, f), 'utf8').replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ' '));
      for (const m of xml.matchAll(/<Package(?:Reference|Version)\b[^>]*\b(?:Include|Update)\s*=\s*"([^"]+)"[^>]*\bVersion\s*=\s*"[\[(]?(\d+)/gi)) { const from = LICENCE[m[1].toLowerCase()]; if (from && Number(m[2]) >= from) add('LICENCE', f, lineAt(xml, m.index), `${m[1]} ${m[2]}: from ${from} on the licence differs from earlier versions; has the owner agreed?`); }
      for (const m of xml.matchAll(/<InternalsVisibleTo\b[^>]*Include\s*=\s*"([^"]+)"/gi)) if (!/test|spec|bench|DynamicProxyGenAssembly2/i.test(m[1])) add('SUPPRESSED', f, lineAt(xml, m.index), `internals opened to ${m[1]}`);
    } else if (/\.cs$/i.test(f)) {
      for (const m of readFileSync(join(root, f), 'utf8').matchAll(/^\s*\[assembly:\s*InternalsVisibleTo\s*\(\s*"([^",]+)/gm)) if (!/test|spec|bench|DynamicProxyGenAssembly2/i.test(m[1])) add('SUPPRESSED', f, lineAt(m.input, m.index + m[0].search(/\S/)), `internals opened to ${m[1]}`);
    } else if (isTs(f)) {
      const text = readFileSync(join(root, f), 'utf8');
      for (const m of text.matchAll(/^.*(?:\/\/|\/\*)\s*eslint-disable[^\n]*(?:boundaries\/|sheriff\/|enforce-module-boundaries|no-restricted-(?:imports|paths)|no-cycle)[^\n]*/gm)) add('SUPPRESSED', f, lineAt(text, m.index), 'import rule switched off by a comment');
    }
  }

  const declared = new Map(), impl = new Map(), interfaces = [], helpers = new Map();
  for (const [f, p] of g.cs) {
    for (const t of p.types) {
      const head = p.code.slice(t.index, t.index + 600).split(/[{;]/)[0], line = lineAt(p.code, t.index + p.code.slice(t.index).search(/\S/));
      const generic = new RegExp(`\\b${t.name}\\s*<`).test(head), bases = (/\)?\s*:\s*([^{;]*)$/s.exec(head.replace(/\bwhere\b[\s\S]*$/, ''))?.[1]) ?? '';
      const key = t.name + (generic ? '<>' : '');
      if (!/\bfile\s+(?:\w+\s+)*(?:class|record|struct|interface|enum)/.test(head)) declared.set(key, [...(declared.get(key) ?? []), { f, line, ns: t.ns }]);
      if (t.kind === 'interface') interfaces.push({ name: t.name, f, line });
      else for (const m of bases.matchAll(/(?<![\w.<,]\s?)\b(I[A-Z]\w*)|,\s*(I[A-Z]\w*)/g)) { const n = m[1] ?? m[2]; impl.set(n, (impl.get(n) ?? new Set()).add(t.name)); }
      const elsewhere = [...(words.get(t.name) ?? [])].filter(x => x !== f).length || words.get(t.name.replace(/Attribute$/, ''))?.size > (t.name.endsWith('Attribute') ? 0 : 1);
      const again = (p.code.match(new RegExp(`\\b${t.name}\\b`, 'g')) ?? []).length - p.types.filter(x => x.name === t.name).length;
      const ctor = new RegExp(`(?:public|internal|private|protected)\\s+${t.name}\\s*\\(`).test(p.code) ? 1 : 0;
      if (elsewhere || again > ctor || BY_CONVENTION.test(t.name) || /\b(?:Migration|ControllerBase|Controller|Hub|ComponentBase|PageModel|IDesignTimeDbContextFactory)\b/.test(bases)) continue;
      // A static class with extension methods is used through its methods, reported below.
      if (/\bstatic\b/.test(head) && /\(\s*this\s/.test(p.code)) continue;
      if (scan.any && bases) continue;
      if ((scan.config && /IEntityTypeConfiguration/.test(bases)) || (scan.validator && /AbstractValidator/.test(bases))) continue;
      const hint = WIRING.find(([re]) => re.test(bases))?.[1];
      add('UNWIRED', f, line, `${t.kind} ${t.name} is mentioned nowhere else${hint ? ': ' + hint : ''}`);
    }
    for (const m of p.code.matchAll(/\bstatic\s+(?:async\s+|partial\s+)*[\w<>,.?[\]\s()]+?\s(\w+)\s*(?:<[^>(]*>)?\s*\(\s*(this\s)?/g)) {
      const name = m[1], line = lineAt(p.code, m.index);
      if (m[2] && (words.get(name)?.size ?? 0) < 2 && (p.code.match(new RegExp(`\\b${name}\\b`, 'g')) ?? []).length < 2) add('UNWIRED', f, line, `extension method ${name} is never called${/^(?:Add|Use|Map)/.test(name) ? ': its registrations or endpoints do not run' : ''}`);
      if (!COMMON.has(name)) helpers.set(name, (helpers.get(name) ?? new Map()).set(f, line));
    }
  }
  for (const i of interfaces) if (impl.get(i.name)?.size === 1) add('ONE_IMPL', i.f, i.line, `${i.name} has one implementation, ${[...impl.get(i.name)][0]}`);

  const imported = new Set(), nsImported = new Set(), scripts = new Map();
  for (const f of g.ts) {
    const code = scrub(readFileSync(join(root, f), 'utf8')); scripts.set(f, code);
    for (const m of code.matchAll(/\b(?:import|export)\b\s*(?:type\s+)?([^;'"`()]*?)\bfrom\s*['"]/g)) { for (const x of m[1].matchAll(/([\w$]+)(?:\s+as\s+[\w$]+)?/g)) imported.add(x[1]); }
    for (const m of code.matchAll(/\.then\s*\(\s*\(?\s*(?:\{([^}]*)\}|(\w+))\s*\)?\s*=>\s*([^\n]*)/g)) for (const x of `${m[1] ?? ''} ${m[3]}`.matchAll(/[\w$]+/g)) imported.add(x[0]);
    for (const m of code.matchAll(/\{([^}]*)\}\s*=\s*(?:await\s+import|require)\s*\(/g)) for (const x of m[1].matchAll(/[\w$]+/g)) imported.add(x[0]);
  }
  for (const e of g.edges) if (isTs(e.from) && /\*\s+as\s|export\s*\*/.test(scripts.get(e.from).split('\n')[e.line - 1] ?? '')) nsImported.add(e.to);
  const target = new Set(g.edges.filter(e => isTs(e.from)).map(e => e.to)), typeNames = new Map();
  for (const [f, code] of scripts) for (const m of code.matchAll(/^\s*export\s+(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(class|interface|type|enum|function|const)\s+(?:enum\s+)?\*?\s*([\w$]+)/gm)) {
    const name = m[2], line = lineAt(code, m.index + m[0].search(/\S/));
    const again = (code.match(new RegExp(`(?<![\\w$])${name.replace(/\$/g, '\\$')}(?![\\w$])`, 'g')) ?? []).length;
    // Files nobody imports are entry points or loaded by a tool; report only what sits beside exports that are used.
    if (target.has(f) && !nsImported.has(f) && !imported.has(name) && again < 2) add('UNWIRED', f, line, `export ${m[1]} ${name} is never imported`);
    if (/class|interface|type|enum/.test(m[1])) typeNames.set(name, [...(typeNames.get(name) ?? []), { f, line }]);
    else if (m[1] === 'function' && !COMMON.has(name)) helpers.set(name, (helpers.get(name) ?? new Map()).set(f, line));
  }
  for (const [name, list] of declared) { const spaces = new Set(list.map(x => x.ns)); if (spaces.size > 1 && !COMMON.has(name.replace('<>', ''))) add('SAME_NAME', list[0].f, list[0].line, `${name} is declared in ${[...spaces].map(s => s || '(global)').join(', ')}`); }
  for (const [name, list] of typeNames) if (new Set(list.map(x => x.f)).size > 1) add('SAME_NAME', list[0].f, list[0].line, `${name} is also declared in ${[...new Set(list.map(x => x.f))].slice(1).join(', ')}`);
  for (const [name, m] of helpers) { const kinds = new Set([...m.keys()].map(isTs)); if (m.size > 1 && kinds.size === 1 && !/^(?:Add|Use|Map)/.test(name)) { const [[f, line], ...rest] = m; add('SAME_HELPER', f, line, `${name} also in ${rest.map(r => r[0]).join(', ')}`); } }
  return { leads, files: g.cs.size + g.ts.length, skipped: g.skipped, scan: scan.any };
}

const main = () => {
  const o = args(process.argv.slice(2), { only: 'value', json: 'flag', help: 'flag' });
  if (o.help) { console.log(HELP); return 0; }
  if (o._.length !== 1) { console.error(HELP); return 2; }
  const root = resolve(o._[0]);
  if (!statSync(root).isDirectory()) throw new Error('path is not a folder');
  const only = o.only?.split(',').map(s => s.trim().toUpperCase()), ids = Object.keys(NUMBER);
  for (const x of only ?? []) if (!ids.includes(x) && !Object.values(NUMBER).includes(x)) throw new Error(`unknown check ${x}; use ${ids.join(', ')}`);
  const r = audit(root), leads = r.leads.filter(l => !only || only.includes(l.id) || only.includes(l.failure));
  if (!r.files) { console.error('error: no C# or TypeScript/JavaScript source files found'); return 2; }
  if (o.json) { console.log(JSON.stringify({ ...r, leads }, null, 2)); return leads.length ? 1 : 0; }
  for (const id of ids) for (const l of leads.filter(x => x.id === id)) console.log(`${l.failure} ${id} ${l.file}:${l.line} ${l.text}`);
  console.log(`${r.files} files, ${leads.length} leads.${r.scan ? ' Assembly scanning found: classes with a base type are not reported as unwired.' : ''}${r.skipped.length ? ` Skipped folders: ${r.skipped.join(', ')}.` : ''}`);
  console.log('The AR numbers are explained in the ai-pitfalls skill. Names are matched as text and tests are ignored. Reflection, configuration, templates and other repositories may still use a type: check before deleting. One implementation is a question, not a fault.');
  return leads.length ? 1 : 0;
};
if (basename(process.argv[1] ?? '') === 'audit-types.mjs') {
  try { process.exitCode = main(); } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 2; }
}
