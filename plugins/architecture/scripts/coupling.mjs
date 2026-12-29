#!/usr/bin/env node
// Change coupling from git history: files and modules that keep changing together, and hot spots (often changed and large).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { args, defaultModule, isTestFile, moduleMapper, parseJsonc, readProjects, slash, SKIP } from './lib.mjs';

const HELP = `usage: coupling.mjs <repository or folder in it> [options]
  --since <date>     default "12 months ago"
  --rules <file>     same JSON as depmap.mjs; only "modules" is used
  --depth <n>        without --rules: module = first n folders (default: one per project, or feature folder)
  --max-files <n>    ignore commits touching more files (default 30: formatting, renames, imports)
  --min-shared <n>   pairs need this many common commits (default 5)
  --min-degree <n>   and this percentage (default 30)
  --include-tests    count test files too
  --top <n>          rows per table (default 15)
  --json             machine-readable output
exit: 0 done, 2 wrong input or no git history. Read-only.`;
const NOISE = /(?:^|\/)(?:package-lock\.json|yarn\.lock|pnpm-lock\.yaml|packages\.lock\.json|composer\.lock|Cargo\.lock|go\.sum|poetry\.lock|CHANGELOG\.md|[^/]*ModelSnapshot\.cs|[^/]*\.Designer\.cs)$|\.(?:snap|svg|png|jpe?g|webp|gif|ico|woff2?|map|min\.js|min\.css|pdf)$/i;

const CODE = /\.(?:cs|fs|vb|razor|cshtml|ts|tsx|js|jsx|mjs|cjs|vue|svelte|html|css|scss|less|sql|java|kt|go|py|rb|php|rs|swift|dart|scala|c|cc|cpp|h|hpp)$/i;

export function parseLog(raw) {
  // Format: \x01hash\x02date then -z numstat records. Newest first, so an old name can be mapped to the current one.
  const alias = new Map(), now = f => alias.get(f) ?? f;
  return raw.split('\x01').slice(1).map(block => {
    const [head, ...rest] = block.split('\0'), [hash, date] = head.split('\x02'), files = new Set();
    const tokens = [head.split('\n').slice(1).join('\n'), ...rest].map(t => t.replace(/^\n+/, '')).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const m = /^(\d+|-)\t(\d+|-)\t([\s\S]*)$/.exec(tokens[i]);
      if (!m) continue;
      if (m[3]) { files.add(now(m[3])); continue; }
      const from = tokens[++i], to = tokens[++i];
      if (to === undefined) break;
      const cur = now(to); alias.set(from, cur); files.add(cur);
    }
    return { hash: hash.trim(), date: (date ?? '').split('\n')[0].trim(), files: [...files] };
  });
}

export function pairs(commits, minShared, minDegree) {
  const count = new Map(), both = new Map();
  for (const set of commits) {
    const l = [...set].sort();
    for (let i = 0; i < l.length; i++) { count.set(l[i], (count.get(l[i]) ?? 0) + 1); for (let j = i + 1; j < l.length; j++) { const k = `${l[i]}\0${l[j]}`; both.set(k, (both.get(k) ?? 0) + 1); } }
  }
  const out = [];
  for (const [k, shared] of both) {
    const [a, b] = k.split('\0'), degree = Math.round(200 * shared / (count.get(a) + count.get(b)));
    if (shared >= minShared && degree >= minDegree) out.push({ a, b, shared, degree });
  }
  return { count, list: out.sort((x, y) => y.shared * y.degree - x.shared * x.degree) };
}

const main = () => {
  const o = args(process.argv.slice(2), { since: 'value', rules: 'value', depth: 'number', 'max-files': 'number', 'min-shared': 'number', 'min-degree': 'number', top: 'number', 'include-tests': 'flag', json: 'flag', help: 'flag' });
  if (o.help) { console.log(HELP); return 0; }
  if (o._.length !== 1) { console.error(HELP); return 2; }
  const at = resolve(o._[0]);
  if (!statSync(at).isDirectory()) throw new Error('path is not a folder');
  const git = (...a) => execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.quotepath=false', '-c', 'log.showSignature=false', '-C', at, ...a], { encoding: 'utf8', maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_PAGER: 'cat' } });
  let root, raw;
  try {
    root = git('rev-parse', '--show-toplevel').trim();
    raw = git('log', '--no-merges', `--since=${o.since ?? '12 months ago'}`, '--no-ext-diff', '--no-textconv', '-M', '--relative', '--numstat', '-z', '--format=%x01%H%x02%aI');
  } catch (e) { throw new Error(e.code === 'ENOENT' ? 'git is not installed' : `git: ${String(e.stderr || e.message).trim().split('\n')[0]}`); }
  const list = git('ls-files', '-z').split('\0').filter(Boolean).map(slash), projects = readProjects(at, list.filter(f => existsSync(join(at, f))));
  const current = new Set(list);
  const keep = f => current.has(f) && CODE.test(f) && (o['include-tests'] || !isTestFile(f, projects)) && !NOISE.test(f) && !f.split('/').slice(0, -1).some(d => SKIP.has(d));
  const all = parseLog(raw), max = o['max-files'] ?? 30;
  const commits = all.map(c => ({ ...c, all: c.files.length, files: c.files.filter(keep) })).filter(c => c.files.length);
  const used = commits.filter(c => c.all <= max);
  if (!used.length) { console.error(`error: no usable commits since ${o.since ?? '12 months ago'} (${all.length} found)`); return 2; }

  const mapper = o.rules ? moduleMapper(parseJsonc(readFileSync(o.rules, 'utf8')).modules ?? {})
    : o.depth ? f => f.split('/').slice(0, -1).slice(0, o.depth).join('/') || '(root)' : defaultModule(list, projects);
  const module = f => mapper(f) ?? null;
  const top = o.top ?? 15, { count, list: filePairs } = pairs(used.map(c => c.files), o['min-shared'] ?? 5, o['min-degree'] ?? 30);
  const cross = filePairs.filter(p => module(p.a) && module(p.b) && module(p.a) !== module(p.b));
  const sets = used.map(c => new Set(c.files.map(module).filter(Boolean))).filter(s => s.size), modulePairs = pairs(sets, o['min-shared'] ?? 5, 0).list;
  const spread = sets.filter(s => s.size > 1).length;
  const hot = [...count].map(([f, n]) => { let lines = 0; try { lines = readFileSync(join(at, f), 'utf8').split('\n').length; } catch { /* deleted in the working tree */ } return { file: f, commits: n, lines, score: n * lines }; }).filter(h => h.commits > 1 && h.lines).sort((a, b) => b.score - a.score);
  if (o.json) { console.log(JSON.stringify({ commits: used.length, ignored: commits.length - used.length, spread, withModule: sets.length, modulePairs, filePairs, hot }, null, 2)); return 0; }

  const say = (title, rows, f) => { console.log(`\n${title}`); console.log(rows.length ? rows.slice(0, top).map(r => '  ' + f(r)).join('\n') : '  none above the thresholds'); if (rows.length > top) console.log(`  ... ${rows.length - top} more: raise --top`); };
  console.log(`${used.length} commits read since ${o.since ?? '12 months ago'}; ${commits.length - used.length} ignored for touching more than ${max} files.${o['include-tests'] ? '' : ' Tests, documents and data files left out.'}`);
  if (used.length < 50) console.log('Few commits: treat every number below as anecdote.');
  console.log(`${spread} of ${sets.length} commits (${Math.round(100 * spread / (sets.length || 1))}%) changed more than one module.`);
  say('Modules that change together (common commits, degree)', modulePairs, p => `${p.a} + ${p.b}   ${p.shared}   ${p.degree}%`);
  say('Files that change together across a module border', cross, p => `${p.a} + ${p.b}   ${p.shared}   ${p.degree}%`);
  say('Hot spots (commits x lines)', hot, h => `${h.file}   ${h.commits} x ${h.lines}`);
  console.log('\nLeads only. A contract and its caller, or a feature and its test, change together by design. Squash merges hide coupling; commits that mix tasks invent it. Lines are a rough stand-in for complexity.');
  return 0;
};
if (basename(process.argv[1] ?? '') === 'coupling.mjs') {
  try { process.exitCode = main(); } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 2; }
}
