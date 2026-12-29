#!/usr/bin/env node
// Facts to settle before a release: new settings nobody documented, new dependencies and their licences, leftovers, large or private files.
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { statSync } from 'node:fs';
import { openRepo, readChange, listFiles, readText, show, run, inSkipped, isTest, isDoc, isGenerated, isSource, isComment, some } from './lib/git.mjs';

const HELP = `usage: release-facts.mjs [repository folder] [--base <ref>] [--head <ref>]
Compares the change with its base. File contents outside the diff are read from the working tree.
Licences come from the lock file, node_modules and the local NuGet cache: nothing is downloaded or sent.
Codes such as FR-12 are explained in the ai-pitfalls skill. Prints leads, not verdicts. Exit 0 no leads, 1 leads, 2 bad input.`;

const LEFT = [
  ['CONFLICT', /^(?:<{7} |>{7} |={7}$)/, 'merge conflict marker', () => true],
  ['FR-18 FOCUSED_TEST', /\b(?:it|test|describe)\.only\s*\(|(?<![.\w])(?:fit|fdescribe)\s*\(/, 'only this test runs, the rest are silent', isTest],
  ['DEBUG', /(?<![.\w])debugger\s*;?\s*$|\bDebugger\.(?:Break|Launch)\s*\(|\bconsole\.(?:log|debug|dir|table)\s*\(|\bvar_dump\s*\(|\bpdb\.set_trace\s*\(|\bbinding\.pry\b|(?<![.\w])breakpoint\s*\(\)/, 'debug leftover?', p => isSource(p) && !isTest(p) && !/(?:^|\/)(?:scripts?|tools?|cli|bin)\//i.test(p)],
  ['FR-13 TODO', /\b(?:TODO|FIXME|HACK|XXX)\b/, 'unfinished work: blocker or ticket?', p => isSource(p)],
  ['FR-13 STUB', /NotImplementedException|NotImplementedError|\bnot (?:yet )?implemented\b|\blorem ipsum\b|\bcoming soon\b/i, 'placeholder that users can reach?', p => isSource(p) && !isTest(p)],
  ['LOCAL_PATH', /(?<![\w/])(?:[A-Z]:\\{1,2}(?:Users|Projects|dev|src)\\|\/(?:Users|home)\/[a-z][\w.-]+\/)/, 'path that exists on one computer', p => !isTest(p) && !isDoc(p)],
  ['LOCALHOST', /https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/, 'local address in shipped code or settings?', p => (isSource(p) || /appsettings(?:\.Production)?\.json$/.test(p)) && !isTest(p) && !/(?:^|\/)(?:scripts?|tools?|e2e)\/|Development|proxy\.conf|launchSettings|\.config\.[cm]?[jt]s$/.test(p)],
];
export function leftovers(file) {
  if (isGenerated(file.path)) return [];
  return file.added.flatMap(l => LEFT.filter(([id, re, , ok]) => ok(file.path) && re.test(l.text) && (['FR-13 TODO', 'CONFLICT'].includes(id) || !isComment(l.text))).map(([id, , msg]) => ({ id, where: `${file.path}:${l.n}`, msg })));
}

// Settings read by a line of code, in one spelling: A:B.
const READS = [
  /process\.env(?:\.([A-Z_][A-Z0-9_]*)|\[\s*['"]([^'"]+)['"]\s*\])/gi, /import\.meta\.env\.([A-Z_][A-Z0-9_]*)/g,
  /Environment\.GetEnvironmentVariable\s*\(\s*"([^"]+)"/g, /\b(?:os\.getenv|os\.environ\.get|System\.getenv|os\.Getenv|env\()\s*\(?\s*['"]([^'"]+)['"]/g, /os\.environ\[\s*['"]([^'"]+)['"]\s*\]/g,
  /\b(?:_?config(?:uration)?|Configuration)\s*\[\s*"([^"]+)"\s*\]/gi, /\.(?:GetSection|GetRequiredSection|BindConfiguration)\s*\(\s*"([^"]+)"/g, /\.GetValue<[^>]+>\s*\(\s*"([^"]+)"/g,
];
const BUILTIN = /^(?:NODE_ENV|CI|PATH|HOME|PORT|DEV|PROD|MODE|SSR|BASE_URL|TEMP|TMP|TMPDIR|USERPROFILE|APPDATA|LOCALAPPDATA|TZ|SHELL|PWD|GITHUB_\w+|RUNNER_\w+|NO_COLOR|FORCE_COLOR|ASPNETCORE_ENVIRONMENT|DOTNET_ENVIRONMENT|npm_\w+)$/i;
export function settingsRead(line) {
  const out = READS.flatMap(re => [...line.matchAll(re)].map(m => m[1] ?? m[2]));
  for (const m of line.matchAll(/\.GetConnectionString\s*\(\s*"([^"]+)"/g)) out.push(`ConnectionStrings:${m[1]}`);
  return [...new Set(out.map(k => k.replaceAll('__', ':')).filter(k => !BUILTIN.test(k)))];
}
const norm = k => k.toLowerCase().replaceAll('__', ':');
function jsonKeys(text) {
  try {
    const keys = [], walk = (o, p) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { const q = p ? `${p}:${k}` : k; keys.push(norm(q)); walk(v, q); } };
    walk(JSON.parse(text.replace(/^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1')), ''); return keys;
  } catch { return []; }
}
// Where a setting is declared: 'yes', 'development' (only there) or 'no'.
export function declared(key, places) {
  const k = norm(key); let dev = false;
  for (const { path, text, keys } of places) {
    const hit = keys ? keys.includes(k) : [k, k.replaceAll(':', '__')].some(v => text.includes(v));
    if (!hit) continue;
    if (/\.Development\.json$|launchSettings\.json$|\.env\.(?:development|local|test)$/i.test(path)) dev = true; else return 'yes';
  }
  return dev ? 'development' : 'no';
}
const isPlace = p => !isTest(p) && (/(?:^|\/)(?:appsettings[^/]*\.json|launchSettings\.json|\.env[^/]*|[^/]*\.env|[^/]*\.example|[^/]*(?:compose)[^/]*\.ya?ml|Dockerfile[^/]*|[^/]*\.(?:service|tf|tfvars))$/i.test(p) || /(?:^|\/)(?:\.github|deploy|infra|ops|k8s|helm)\//.test(p) || isDoc(p));

const OPEN = new Set(['MIT', 'MIT-0', 'ISC', 'APACHE-2.0', 'BSD-2-CLAUSE', 'BSD-3-CLAUSE', '0BSD', 'BLUEOAK-1.0.0', 'UNLICENSE', 'CC0-1.0', 'ZLIB', 'BSL-1.0', 'POSTGRESQL', 'PYTHON-2.0', 'WTFPL', 'UPL-1.0', 'MS-PL']);
// '' permissive, otherwise what to look at. OR needs one acceptable side, AND needs all.
export function licenceLead(l) {
  if (!l) return 'no licence found: no licence means no permission';
  const s = String(l).toUpperCase().replace(/[()]/g, '').trim();
  if (/ OR /.test(s) ? s.split(' OR ').some(x => !licenceLead(x)) : / AND /.test(s) ? s.split(' AND ').every(x => !licenceLead(x)) : OPEN.has(s.split(' WITH ')[0])) return '';
  if (/AGPL|SSPL/.test(s)) return 'strong copyleft that also covers network use';
  if (/LGPL|MPL|EPL|CDDL/.test(s)) return 'weak copyleft: read the conditions';
  if (/GPL|RPL/.test(s)) return 'copyleft';
  if (/^(?:CC-|OFL|HPND|IJG)/.test(s)) return 'content or font licence: attribution terms?';
  return 'not a standard permissive licence: read it';
}
const parse = t => { try { return JSON.parse(t ?? ''); } catch { return null; } };
const npmDirect = t => { const j = parse(t) ?? {}; return { ...j.optionalDependencies, ...j.devDependencies, ...j.dependencies }; };
const nuget = t => Object.fromEntries([...(t ?? '').matchAll(/<Package(?:Reference|Version)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/Package(?:Reference|Version)>)/g)].flatMap(m => { const id = /\b(?:Include|Update)="([^"]+)"/.exec(m[1])?.[1]; return id ? [[id, /\bVersion="([^"]+)"/.exec(m[1])?.[1] ?? /<Version>([^<]+)</.exec(m[2] ?? '')?.[1] ?? '']] : []; }));
const npmLock = t => Object.entries(parse(t)?.packages ?? {}).filter(([k, v]) => k.includes('node_modules/') && !v.link).map(([k, v]) => ({ name: k.slice(k.lastIndexOf('node_modules/') + 13), version: v.version, licence: v.license, dev: v.dev }));

function nugetLicence(id, version) {
  const t = readText(join(process.env.NUGET_PACKAGES ?? join(homedir(), '.nuget', 'packages'), id.toLowerCase(), version.toLowerCase(), `${id.toLowerCase()}.nuspec`));
  if (t === null) return undefined;
  const m = /<license\s+type="(expression|file)"[^>]*>([^<]+)</.exec(t);
  return m ? (m[1] === 'expression' ? m[2] : `its own file ${m[2]}`) : /<licenseUrl>([^<]+)</.exec(t)?.[1] ?? null;
}

function dependencies(repo, c) {
  const out = [], now = p => c.head ? show(repo, c.head, p) : readText(join(repo, p), 50_000_000), was = f => f.status === 'A' ? '' : show(repo, c.from, f.old ?? f.path);
  const versions = {};
  for (const f of c.files.filter(f => /(?:^|\/)Directory\.Packages\.props$/.test(f.path))) Object.assign(versions, nuget(now(f.path)));
  for (const f of c.files.filter(f => f.status !== 'D' && !inSkipped(f.path))) {
    if (/(?:^|\/)package\.json$/.test(f.path)) {
      const a = npmDirect(was(f)), lock = npmLock(now(join(dirname(f.path), 'package-lock.json').replaceAll('\\', '/')));
      for (const [name, v] of Object.entries(npmDirect(now(f.path)))) if (!(name in a)) {
        const l = lock.find(x => x.name === name)?.licence ?? parse(readText(join(repo, dirname(f.path), 'node_modules', name, 'package.json')))?.license;
        const lead = licenceLead(typeof l === 'string' ? l : '');
        out.push({ id: 'FR-39 NEW_PACKAGE', info: !lead, where: `${f.path} ${name}@${v}`, msg: `licence ${typeof l === 'string' ? l : 'unknown'}${lead && ` | ${lead}`}` });
      }
    } else if (/\.csproj$|(?:^|\/)Directory\.(?:Packages|Build)\.props$/.test(f.path)) {
      const a = nuget(was(f));
      for (const [id, v0] of Object.entries(nuget(now(f.path)))) {
        const v = v0 || versions[id] || '', major = x => (x ?? '').split('.')[0];
        if (id in a && (!a[id] || major(a[id]) === major(v))) continue;
        const l = v ? nugetLicence(id, v) : undefined;
        out.push({ id: id in a ? 'NEW_MAJOR' : 'FR-39 NEW_PACKAGE', info: !(id in a) && !!l && !licenceLead(l), where: `${f.path} ${id} ${id in a ? `${a[id]} -> ` : ''}${v || '(version set elsewhere)'}`, msg: l === undefined ? 'licence unknown: not in the local NuGet cache' : `licence ${l ?? 'none'}${licenceLead(l) && ` | ${licenceLead(l)}`}` });
      }
    } else if (/(?:^|\/)package-lock\.json$/.test(f.path)) {
      const old = new Set(npmLock(was(f)).map(x => x.name)), fresh = npmLock(now(f.path)).filter(x => !old.has(x.name));
      if (fresh.length) out.push({ id: 'LOCK', info: true, where: f.path, msg: `${fresh.length} packages are new, direct and indirect` });
      const groups = {};
      for (const x of fresh.filter(x => licenceLead(x.licence))) (groups[`${x.licence ?? 'none stated'}${x.dev ? ' (development only)' : ''}`] ??= []).push(x);
      for (const [k, xs] of Object.entries(groups)) out.push({ id: 'LICENCE', where: `${k}: ${some(xs.map(x => `${x.name}@${x.version}`), 4)}`, msg: licenceLead(xs[0].licence) });
    }
  }
  return out;
}

const PRIVATE = /(?:^|\/)(?:\.env(?!\.(?:example|sample|template)$)[^/]*|[^/]+\.(?:pfx|p12|pem|key|bak|mdf|ldf|dump|sqlite3?|log)|id_(?:rsa|ed25519)|\.DS_Store|Thumbs\.db)$/i;
export function collect(repo, c) {
  const out = c.files.filter(f => f.status !== 'D').flatMap(leftovers), cache = {};
  const places = listFiles(repo).filter(isPlace).map(path => { const t = readText(join(repo, path)); return { path, text: norm(t ?? ''), keys: path.endsWith('.json') && t ? jsonKeys(t) : null }; });
  for (const f of c.files) if (isSource(f.path) && !isTest(f.path) && f.status !== 'D') for (const l of f.added) if (!isComment(l.text)) for (const key of settingsRead(l.text)) {
    if (cache[key]) continue; cache[key] = 1; const d = declared(key, places);
    if (d !== 'yes') out.push({ id: 'FR-12 SETTING', where: `${f.path}:${l.n} ${key}`, msg: d === 'no' ? 'read by code, but in no example, settings, deploy file or document' : 'declared for development only: production value?' });
  }
  out.push(...dependencies(repo, c));
  for (const f of c.files) if (f.status === 'A') {
    if (PRIVATE.test(f.path)) out.push({ id: 'PRIVATE_FILE', where: f.path, msg: 'should this be in the repository?' });
    let size = 0; try { size = statSync(join(repo, f.path)).size; } catch { /* only in the compared commit */ }
    if (size > 500_000 && !isGenerated(f.path)) out.push({ id: 'LARGE_FILE', where: f.path, msg: `${(size / 1e6).toFixed(1)} MB stays in the history for good` });
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) run(HELP, ['base', 'head'], a => {
  const repo = openRepo(a._[0]), c = readChange(repo, a), found = collect(repo, c), order = [...new Set(found.map(x => x.id))];
  console.log(`Change: ${c.baseName}..${c.headName}, ${c.files.length} files`);
  for (const id of order) {
    const all = found.filter(x => x.id === id);
    for (const x of all.slice(0, 15)) console.log(`${id} ${x.where} | ${x.msg}`);
    if (all.length > 15) console.log(`${id} and ${all.length - 15} more`);
  }
  const n = found.filter(x => !x.info).length;
  console.log(`${n} leads. Not covered: settings read through constants or bound by convention, licences of indirect NuGet, Python, Java or Go packages, and secrets (use a secret scanner).`);
  return n ? 1 : 0;
});
