#!/usr/bin/env node
// ASP.NET Core: code that compiles but is never connected - handlers without middleware, workers never
// registered, options never bound, settings that exist nowhere. Leads, not verdicts. Reads files only.
import { existsSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { collect, read, stripComments, closing, lineOf, footer } from './files.mjs';

const HELP = `usage: check-wiring.mjs <solution-folder>
Pass the folder that holds everything the app registers, or registrations elsewhere are reported as missing.
BE-nn is the entry in the ai-pitfalls skill. Exit code: 0 no leads, 1 leads, 2 bad input.`;

const PAIRS = [
  ['BE-05', /\.AddExceptionHandler</, /\.UseExceptionHandler\s*\(/, 'IExceptionHandler is registered but UseExceptionHandler is never called'],
  ['BE-05', /\.CacheOutput\s*\(|\[OutputCache\b|\.AddOutputCache\s*\(/, /\.UseOutputCache\s*\(/, 'output caching is configured but UseOutputCache is never called: nothing is cached'],
  ['BE-05', /\.RequireRateLimiting\s*\(|\[EnableRateLimiting\b|\.AddRateLimiter\s*\(/, /\.UseRateLimiter\s*\(/, 'rate limits are configured but UseRateLimiter is never called: nothing is limited'],
  ['BE-05', /\.WithRequestTimeout\s*\(|\[RequestTimeout\b|\.AddRequestTimeouts\s*\(/, /\.UseRequestTimeouts\s*\(/, 'request timeouts are configured but UseRequestTimeouts is never called'],
  ['BE-05', /\.AddResponseCompression\s*\(/, /\.UseResponseCompression\s*\(/, 'UseResponseCompression is never called'],
  ['BE-05', /\.RequireCors\s*\(|\[EnableCors\b|\.AddCors\s*\(/, /\.UseCors\s*\(/, 'UseCors is never called'],
  ['BE-05', /\.UseExceptionHandler\s*\(\s*\)/, /\.AddProblemDetails\s*\(/, 'UseExceptionHandler() without AddProblemDetails throws at start'],
];
const NEEDS_REGISTRATION = /\b(BackgroundService|IHostedService|IHostedLifecycleService|IExceptionHandler|DelegatingHandler|IHealthCheck|IMiddleware|IValidateOptions|AbstractValidator|SaveChangesInterceptor)\b/;
const ASSEMBLY_SCAN = /\.Scan\s*\(|FromAssembl|RegisterAssemblyTypes|\.GetExportedTypes\(|\.GetTypes\(\)/;
const ATTRIBUTE = /\[(?:property:\s*)?(?:Required|Range|MaxLength|MinLength|StringLength|RegularExpression|EmailAddress)\b/;

function flatten(value, prefix, keys) {
  if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { const p = prefix ? `${prefix}:${k}` : k; keys.add(p.toLowerCase()); flatten(v, p, keys); }
}

function findTypes(files) {
  const types = [];
  for (const f of files) for (const m of f.code.matchAll(/\b(?:(public|internal|file|private)\s+)?(?:(?:sealed|abstract|static|partial|readonly)\s+)*(class|record(?:\s+class)?|interface)\s+(\w+)(?:<[^>{(]*>)?\s*(\()?/g)) {
    let i = m.index + m[0].length, params = '';
    if (m[4]) { const e = closing(f.code, i - 1); params = f.code.slice(i, e); i = e + 1; }
    const open = f.code.indexOf('{', i), semi = f.code.indexOf(';', i);
    const head = f.code.slice(i, Math.min(open < 0 ? Infinity : open, semi < 0 ? Infinity : semi));
    const body = open >= 0 && (semi < 0 || open < semi) ? f.code.slice(open, closing(f.code, open)) : '';
    let ctors = params;
    for (const c of body.matchAll(new RegExp(`\\b(?:public|internal|protected)\\s+${m[3]}\\s*\\(`, 'g'))) { const o = c.index + c[0].length - 1; ctors += ',' + body.slice(o + 1, closing(body, o)); }
    types.push({ f, i: m.index, name: m[3], kind: m[2], access: m[1], abstract: /\babstract\b/.test(m[0]), bases: head.replace(/^\s*:/, '').split(/\bwhere\b/)[0], params, ctors, body });
  }
  return types;
}

// sources, settings: [{ file, text }] -> leads
export function check(sources, settings = []) {
  const files = sources.map(s => ({ file: s.file, code: stripComments(s.text, 'cs') }));
  const all = files.map(f => f.code).join('\n'), leads = [], seen = new Set();
  const add = (be, id, f, i, msg) => { const line = lineOf(f.code, i), k = id + f.file + line + msg; if (!seen.has(k)) { seen.add(k); leads.push({ be, id, file: f.file, line, msg }); } };
  const types = findTypes(files), own = new Set(types.map(t => t.name)), scans = ASSEMBLY_SCAN.test(all);

  for (const [be, uses, needs, msg] of PAIRS) {
    if (needs.test(all)) continue;
    for (const f of files) { const m = uses.exec(f.code); if (m) { add(be, 'MIDDLEWARE_MISSING', f, m.index, msg); break; } }
  }

  // Framework parts that only work once something mentions them
  if (!scans) for (const t of types) {
    const base = !t.abstract && t.kind !== 'interface' && t.bases.match(NEEDS_REGISTRATION)?.[1];
    if (!base) continue;
    const uses = all.replace(new RegExp(`\\b(?:class|record)\\s+${t.name}\\b|I?Logger<${t.name}>|\\b(?:public|internal)\\s+${t.name}\\s*\\(`, 'g'), ' ');
    if (!new RegExp(`\\b${t.name}\\b`).test(uses)) add('BE-06', 'NEVER_REGISTERED', t.f, t.i, `${t.name} (${base}) is mentioned nowhere else, so it never runs`);
  }
  for (const f of files) for (const m of f.code.matchAll(/\bstatic\s+[\w<>?.]+\s+(\w+)(?:<[^>(]*>)?\s*\(\s*this\s+(?:IServiceCollection|IEndpointRouteBuilder|WebApplication|RouteGroupBuilder|IApplicationBuilder|WebApplicationBuilder|IHostApplicationBuilder)\b/g))
    if (!new RegExp(`[.\\s(]${m[1]}\\s*(?:<[^>(]*>)?\\s*\\((?!\\s*this\\b)`).test(all)) add('BE-06', 'NEVER_CALLED', f, m.index, `${m[1]} is defined but never called`);

  // Own interfaces that are injected and registered nowhere
  if (!scans) for (const t of types) for (const m of t.ctors.matchAll(/(?:^|,)\s*(?:\[[^\]]*\]\s*)*(I[A-Z]\w+)\s+\w+/g)) {
    const n = m[1];
    if (!own.has(n) || t.kind === 'interface') continue;
    const registered = new RegExp(`(?:Add|TryAdd|Replace|Decorate)\\w*\\s*(?:<[^;(]*\\b${n}\\b|\\([^;]*typeof\\(${n}\\))|ServiceDescriptor[^;]*\\b${n}\\b`).test(all);
    const inUse = new RegExp(`\\b(?:Add\\w+|Map\\w+|GetRequiredService)\\b[^;]*\\b${t.name}\\b`).test(all);
    if (!registered && inUse) add('BE-09', 'NOT_IN_CONTAINER', t.f, t.i, `${t.name} asks for ${n}, which is registered nowhere`);
  }

  // Options
  for (const f of files) for (const m of f.code.matchAll(/\bIOptions(?:Monitor|Snapshot)?<(\w+)>/g)) {
    const n = m[1];
    if (own.has(n) && !new RegExp(`\\b(?:Configure|PostConfigure|AddOptions|AddOptionsWithValidateOnStart|ConfigureOptions)<${n}[,>]|IConfigureOptions<${n}>|Options\\.Create`).test(all))
      add('BE-07', 'OPTIONS_NOT_BOUND', f, m.index, `${n} is injected but never bound: every value is its default`);
  }
  for (const f of files) for (const m of f.code.matchAll(/\b(?:Configure|AddOptions)<(\w+)>\s*\(/g)) {
    if (!own.has(m[1])) continue;
    const end = f.code.indexOf(';', m.index), chain = f.code.slice(m.index, end < 0 ? undefined : end);
    const everywhere = (all.match(new RegExp(`AddOptions(?:WithValidateOnStart)?<${m[1]}[,>][^;]*`, 'g')) ?? []).join();
    if (/GetSection|BindConfiguration|\.Bind\s*\(/.test(chain) && !/ValidateOnStart/.test(chain + everywhere))
      add('BE-07', 'OPTIONS_NOT_CHECKED', f, m.index, `${m[1]} is not validated at start: a missing setting shows up at first use, or never`);
  }

  // Settings read in code that no settings file mentions
  const conf = settings.filter(s => !/proj$|\.props$/i.test(s.file));
  if (conf.length) {
    const keys = new Set(); let other = '';
    for (const s of conf) {
      if (/\.json$/i.test(s.file)) { try { flatten(JSON.parse(stripComments(s.text, 'js').replace(/,(\s*[}\]])/g, '$1')), '', keys); continue; } catch { /* treated as text below */ } }
      other += s.text;
    }
    other = other.toLowerCase().replaceAll('__', ':');
    const reported = new Set();
    for (const f of files) for (const m of f.code.matchAll(/(?:\bGet(?:Required)?Section\s*\(|\bBindConfiguration\s*\(|\bGetValue<[^>]+>\s*\(|\b[cC]onfig(?:uration)?\s*\[|\bGet(ConnectionString)\s*\()\s*"([^"{}]+)"/g)) {
      const key = (m[1] ? 'ConnectionStrings:' : '') + m[2], low = key.toLowerCase();
      if (/^[A-Z0-9_]+$/.test(key) || reported.has(low) || keys.has(low) || other.includes(low) || [...keys].some(k => k.endsWith(`:${low}`))) continue; // environment names, sub-sections
      reported.add(low);
      add('BE-07', 'SETTING_UNKNOWN', f, m.index, `"${key}" is in no settings file: typed wrong, or undocumented?`);
    }
  }

  // Process-wide objects that hold something per-request
  const scoped = new Set(['IOptionsSnapshot']), singles = new Set();
  for (const m of all.matchAll(/\.(?:Try)?AddScoped<\s*(\w+)(?:\s*,\s*(\w+))?/g)) { scoped.add(m[1]); if (m[2]) scoped.add(m[2]); }
  for (const m of all.matchAll(/\.AddDbContext(?:Pool)?<\s*(?:\w+\s*,\s*)?(\w+)/g)) scoped.add(m[1]);
  for (const m of all.matchAll(/\.(?:(?:Try)?AddSingleton|AddHostedService)<\s*(\w+)(?:\s*,\s*(\w+))?/g)) singles.add(m[2] ?? m[1]);
  for (const t of types) if (!t.abstract && (singles.has(t.name) || /\b(?:BackgroundService|IHostedService)\b/.test(t.bases)))
    for (const m of t.ctors.matchAll(/(?:^|,)\s*(?:\[[^\]]*\]\s*)*(\w+)(?:<[^,]*>)?\s+\w+/g))
      if (scoped.has(m[1])) add('BE-30', 'CAPTIVE_DEPENDENCY', t.f, t.i, `${t.name} lives for the whole process but holds ${m[1]}, which is per request`);

  // Validation attributes that nothing evaluates (Minimal APIs)
  const bound = new Set([...all.matchAll(/\.Map(?:Post|Put|Patch)\s*\([^;]*/g)].flatMap(m => [...m[0].matchAll(/\b([A-Z]\w+)\??\s+\w+\s*[,)]/g)].map(x => x[1])));
  for (const m of all.matchAll(/\.Map(?:Post|Put|Patch)\s*\([^;]*?,\s*(?:\w+\.)?(\w+)\s*\)/g)) for (const d of all.matchAll(new RegExp(`\\b${m[1]}\\s*\\(([^)]*)\\)`, 'g'))) for (const x of d[1].matchAll(/\b([A-Z]\w+)\??\s+\w+/g)) bound.add(x[1]);
  const annotated = types.filter(t => bound.has(t.name) && ATTRIBUTE.test(t.params + t.body));
  if (annotated.length) {
    const t = annotated[0], modern = settings.some(s => /proj$|\.props$/i.test(s.file) && /<TargetFrameworks?>[^<]*net(?:1[1-9]|[2-9]\d)\./.test(s.text));
    if (!/\.AddValidation\s*\(/.test(all)) { if (!/Validator\.(?:Try)?Validate|MiniValidator/.test(all)) add('BE-08', 'VALIDATION_OFF', t.f, t.i, `${annotated.length} request type(s) have validation attributes, but Minimal APIs ignore them without AddValidation()`); }
    else if (!modern) for (const a of annotated) if (a.access !== 'public') add('BE-08', 'VALIDATION_SKIPS_TYPE', a.f, a.i, `${a.name} is not public: AddValidation in .NET 10 skips it without a warning`);
  }
  return leads.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}

if (process.argv[1]?.endsWith('check-wiring.mjs')) {
  const args = process.argv.slice(2);
  if (args.includes('--help')) { console.log(HELP); process.exit(0); }
  const bad = args.length !== 1 || args[0].startsWith('--') ? HELP : !existsSync(args[0]) ? `error: no such folder: ${args[0]}` : !statSync(args[0]).isDirectory() ? 'error: pass a folder' : '';
  if (bad) { console.error(bad); process.exit(2); }
  const cs = collect(args, new Set(['.cs']));
  if (!cs.files.length) { console.error('error: no C# files here'); process.exit(2); }
  const conf = collect(args, new Set(['.json', '.yml', '.yaml', '.env', '.example', '.csproj', '.props'])).files.filter(f => /appsettings|launchSettings|compose|\.env|proj$|\.props$/i.test(basename(f)));
  const load = files => files.map(file => ({ file, text: read(file) }));
  const leads = check(load(cs.files), load(conf));
  for (const l of leads) console.log(`${l.be} ${l.id} ${l.file}:${l.line} ${l.msg}`);
  const foot = footer(cs);
  if (foot) console.log(foot);
  console.log(`${cs.files.length} C# files, ${conf.length} settings and project files, ${leads.length} leads. Text matching only: reflection, source generators and registrations inside packages are invisible to it.`);
  process.exitCode = leads.length ? 1 : 0;
}
