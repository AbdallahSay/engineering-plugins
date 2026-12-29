#!/usr/bin/env node
// Facts about a whole repository: hotspots, knowledge held by one person, documents that no longer match, versions in use, weak checks.
import { pathToFileURL } from 'node:url';
import { join, posix } from 'node:path';
import { existsSync } from 'node:fs';
import { openRepo, git, listFiles, readText, run, some, inSkipped, isTest, isDoc, isGenerated, isSource, InputError } from './lib/git.mjs';

const HELP = `usage: repo-health.mjs [repository folder] [--months <n>]
Reads the tracked and untracked files and the history (default: last 12 months). People are counted, never named.
Prints facts and leads, not verdicts. Read-only. Exit 0 done, 2 bad input.`;

// Commands and links in documents that no longer match the repository.
export function docDrift(path, text, { exists, scripts }) {
  const out = []; let fence = false;
  text.split(/\r?\n/).forEach((line, i) => {
    if (/^\s*(?:```|~~~)/.test(line)) { fence = !fence; return; }
    const at = `${path}:${i + 1}`;
    for (const m of line.matchAll(/\b(?:npm|pnpm|yarn) run ([\w:.-]*\w)/g)) if (scripts && !scripts.has(m[1])) out.push(`${at} "${m[0]}": no such script`);
    if (fence) return;
    for (const m of line.matchAll(/\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g)) {
      const t = m[1].split('#')[0].split('?')[0]; if (!t || /^[a-z][a-z+.-]*:|^\/|[{}$*]/i.test(t)) continue;
      let d; try { d = decodeURIComponent(t); } catch { d = t; }
      if (!exists(posix.normalize(posix.join(posix.dirname(path), d)))) out.push(`${at} link to ${t}: no such file`);
    }
    for (const m of line.matchAll(/`((?:[\w.@-]+\/)+[\w.@-]+\.[A-Za-z]{1,8})`/g)) {
      const p = m[1]; if (/\.\.\.|(?:^|\/)(?:bin|obj|dist|node_modules|path|example|TestResults|test-results|playwright-report|coverage|\.lighthouseci)\/|^(?:https?|www)\b/i.test(p)) continue;
      if (!exists(posix.join(posix.dirname(path), p)) && !exists(p) && !exists(`*/${p}`)) out.push(`${at} \`${p}\`: no such file`);
    }
  });
  return out;
}

export function versions(path, t) {
  const g = (re, label) => [...t.matchAll(re)].map(m => `${label} ${m[1]}`);
  if (/\.csproj$|Directory\.Build\.props$/.test(path)) return g(/<TargetFrameworks?>([^<]+)</g, '.NET target');
  if (/(?:^|\/)global\.json$/.test(path)) return g(/"version"\s*:\s*"([^"]+)"/g, '.NET SDK');
  if (/(?:^|\/)\.(?:nvmrc|node-version)$/.test(path)) return [`Node ${t.trim()}`];
  if (/(?:^|\/)package\.json$/.test(path)) return [...g(/"node"\s*:\s*"([^"]+)"/g, 'Node engine'), ...g(/"@angular\/core"\s*:\s*"([^"]+)"/g, 'Angular'), ...g(/"react"\s*:\s*"([^"]+)"/g, 'React'), ...g(/"vue"\s*:\s*"([^"]+)"/g, 'Vue'), ...g(/"next"\s*:\s*"([^"]+)"/g, 'Next.js')];
  if (/(?:^|\/)Dockerfile[^/]*$/.test(path)) return g(/^\s*FROM\s+(?:--\S+\s+)?(\S+)/gmi, 'image').filter(x => /[:/]/.test(x));
  if (/compose[^/]*\.ya?ml$/.test(path)) return g(/^\s*image:\s*["']?([^\s"']+)/gm, 'image');
  if (/\.github\/workflows\//.test(path)) return g(/\b(?:node|dotnet|python|java)-version:\s*["']?([\w.x-]+)/g, 'CI runtime');
  return [];
}
const WEAK = [[/continue-on-error:\s*true|\|\|\s*true\b/, 'FR-04 failure is ignored'], [/pull_request_target/, 'runs with secrets for outside changes?'], [/uses:\s*(?!\.\/|docker:)[^@\s]+@(?![0-9a-f]{40}\b)\S+/, 'action not pinned to a commit'], [/--passWithNoTests|--pass-with-no-tests/, 'FR-03 passes with no tests']];

export function facts(repo, months) {
  const files = listFiles(repo).filter(p => !inSkipped(p)), text = new Map(), get = p => text.get(p) ?? text.set(p, readText(join(repo, p))).get(p);
  const lines = p => (get(p)?.match(/\n/g)?.length ?? 0) + 1, src = files.filter(p => isSource(p) && !isGenerated(p) && !isDoc(p) && get(p) !== null), tests = src.filter(isTest), code = src.filter(p => !isTest(p));
  const sum = l => l.reduce((s, p) => s + lines(p), 0), o = [`${files.length} files. Code: ${code.length} files, ${sum(code)} lines. Tests: ${tests.length} files, ${sum(tests)} lines.`];
  const log = git(repo, ['log', '--no-merges', `--since=${months} months ago`, '--name-only', '--format=%x01%ae%x02%cs', '-z'], { allowFail: true })?.split('\x01').slice(1) ?? [];
  const touch = new Map(), authors = {}; let last = '';
  for (const c of log) {
    const [head, ...names] = c.split('\0'), [who, day] = head.split('\x02'), a = who.toLowerCase(); last = day.trim() > last ? day.trim() : last; authors[a] = (authors[a] ?? 0) + 1;
    for (const f of new Set(names.map(x => x.trim()).filter(Boolean))) { const t = touch.get(f) ?? { n: 0, by: {} }; t.n++; t.by[a] = (t.by[a] ?? 0) + 1; touch.set(f, t); }
  }
  const top = Math.max(0, ...Object.values(authors)), share = log.length ? Math.round(100 * top / log.length) : 0;
  o.push(log.length ? `History, last ${months} months: ${log.length} commits by ${Object.keys(authors).length} addresses; the most active one made ${share}%. Last commit ${last}.` : `No commits in the last ${months} months.`);
  if (git(repo, ['rev-parse', '--is-shallow-repository']).trim() === 'true') o.push('Shallow clone: history figures are incomplete.');
  const hot = code.filter(p => touch.has(p)).map(p => ({ p, n: touch.get(p).n, l: lines(p) })).filter(x => x.n >= 3).sort((a, b) => b.n * b.l - a.n * a.l).slice(0, 10);
  o.push('', 'Hotspots: changed often and large (review and test these first)'); for (const h of hot) o.push(`  ${h.p} | ${h.n} commits, ${h.l} lines`); if (!hot.length) o.push('  not enough history');
  if (share < 90) { const solo = [...touch].filter(([p, t]) => code.includes(p) && t.n >= 5 && Object.keys(t.by).length === 1); if (solo.length) o.push('', `Only one person ever changed (5 or more commits): ${some(solo.map(x => x[0]), 8)}`); }
  const big = code.filter(p => lines(p) > 800); if (big.length) o.push('', `Over 800 lines: ${some(big.sort((a, b) => lines(b) - lines(a)).map(p => `${p} (${lines(p)})`), 8)}`);
  const need = [['a README', /^README/i], ['a licence', /^(?:LICEN[CS]E|COPYING)/i], ['a lock file', /(?:^|\/)(?:package-lock\.json|yarn\.lock|pnpm-lock\.yaml|packages\.lock\.json|poetry\.lock|uv\.lock|Cargo\.lock|go\.sum|composer\.lock|Gemfile\.lock)$/], ['a pipeline', /\.github\/workflows\/|\.gitlab-ci|azure-pipelines|Jenkinsfile/], ['an example of settings', /\.env\.(?:example|sample|template)$|appsettings.*\.json$/i], ['a runbook or operations document', /runbook|operations|deploy|incident/i], ['anything about backup or restore', /backup|restore/i]];
  const missing = need.filter(([, re]) => !files.some(f => re.test(f))).map(x => x[0]);
  if (missing.includes('anything about backup or restore') && files.some(f => isDoc(f) && /\brestore\b.*\bbackups?\b|\bbackups?\b.*\brestore\b/i.test(get(f) ?? ''))) missing.pop();
  o.push('', `By file name, not found: ${missing.join(', ') || 'nothing on the short list'}`);
  const v = new Map(); for (const p of files) for (const x of /\.(?:csproj|props|json|ya?ml)$|Dockerfile|\.nvmrc$|\.node-version$/.test(p) ? versions(p, get(p) ?? '') : []) v.set(x, [...(v.get(x) ?? []), p]);
  o.push('', 'Versions in use (compare each with its support end date)'); for (const [x, ps] of v) o.push(`  ${x} | ${some(ps, 2)}`); if (!v.size) o.push('  none recognised');
  const weak = files.filter(p => /\.github\/workflows\/|\.gitlab-ci|azure-pipelines/.test(p)).flatMap(p => (get(p) ?? '').split('\n').flatMap((l, i) => WEAK.filter(([re]) => re.test(l)).map(([, m]) => `  ${p}:${i + 1} ${m}`)));
  if (weak.length) o.push('', 'Pipeline', ...weak.slice(0, 12), ...(weak.length > 12 ? [`  and ${weak.length - 12} more`] : []));
  const scripts = new Set(files.filter(p => /(?:^|\/)package\.json$/.test(p)).flatMap(p => { try { return Object.keys(JSON.parse(get(p)).scripts ?? {}); } catch { return []; } })), set = new Set(files), hasPkg = files.some(p => /(?:^|\/)package\.json$/.test(p));
  const exists = p => p.startsWith('*/') ? files.some(f => f.endsWith(p.slice(1))) : set.has(p) || set.has(p.replace(/\/$/, '')) || files.some(f => f.startsWith(`${p.replace(/\/$/, '')}/`)) || (!p.startsWith('..') && existsSync(join(repo, p)));
  const drift = files.filter(p => /\.mdx?$/i.test(p)).flatMap(p => docDrift(p, get(p) ?? '', { exists, scripts: hasPkg ? scripts : null }));
  o.push('', `FR-40 Documents that point to something missing: ${drift.length}`, ...drift.slice(0, 15).map(x => `  ${x}`)); if (drift.length > 15) o.push(`  and ${drift.length - 15} more`);
  const todo = code.reduce((s, p) => s + (get(p).match(/\b(?:TODO|FIXME|HACK)\b/g)?.length ?? 0), 0); o.push('', `TODO, FIXME and HACK in code: ${todo}`, 'Folders such as node_modules, bin, obj, dist and build were not read.');
  return o;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) run(HELP, ['months'], a => {
  const m = Number(a.months ?? 12); if (!Number.isInteger(m) || m < 1 || m > 600) throw new InputError('--months needs a whole number from 1 to 600');
  console.log(facts(openRepo(a._[0]), m).join('\n'));
});
