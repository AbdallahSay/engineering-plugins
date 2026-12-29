// Shared read-only helpers: asks git about a change, and lists the project's own files. Never writes, never runs project code.
import { spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

export class InputError extends Error {}

export const SKIP = ['node_modules', '.git', 'bin', 'obj', 'dist', 'build', 'out', 'vendor', 'coverage', '.next', '.nuxt', '.angular', '.venv', 'venv', '__pycache__', 'target', 'packages-cache'];
const skipRe = new RegExp(`(?:^|/)(?:${SKIP.map(s => s.replace('.', '\\.')).join('|')})/`);
export const inSkipped = p => skipRe.test(p);

export function git(repo, args, { allowFail = false } = {}) {
  const r = spawnSync('git', ['-c', 'core.quotepath=false', '-c', 'core.fsmonitor=false', '-C', repo, ...args], {
    encoding: 'utf8', maxBuffer: 1 << 29, windowsHide: true,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_PAGER: 'cat', LC_ALL: 'C' },
  });
  if (r.error) throw new InputError(r.error.code === 'ENOENT' ? 'git is not installed or not on PATH, or the folder does not exist' : r.error.message);
  if (r.status !== 0) { if (allowFail) return null; throw new InputError(r.stderr.trim().split('\n')[0] || `git ${args[0]} failed`); }
  return r.stdout;
}

export function openRepo(dir = '.') {
  let s; try { s = statSync(dir); } catch { throw new InputError(`no such folder: ${dir}`); }
  if (!s.isDirectory()) throw new InputError(`not a folder: ${dir}`);
  const top = git(resolve(dir), ['rev-parse', '--show-toplevel'], { allowFail: true });
  if (!top) throw new InputError(`not a git repository: ${dir}`);
  return top.trim();
}

const commit = (repo, ref) => git(repo, ['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}^{commit}`], { allowFail: true })?.trim() || null;

export function pickBase(repo) {
  const remote = git(repo, ['symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD'], { allowFail: true })?.trim();
  for (const r of [remote, 'origin/main', 'origin/master', 'main', 'master', 'origin/develop', 'develop']) if (r && commit(repo, r)) return r;
  throw new InputError('cannot guess the base branch: pass --base <branch or commit>');
}

const unquote = p => !p.startsWith('"') ? p : Buffer.from(p.slice(1, -1).replace(/\\([0-7]{3}|.)/g, (_, c) =>
  /^\d/.test(c) ? String.fromCharCode(parseInt(c, 8)) : ({ n: '\n', t: '\t', r: '\r' })[c] ?? c), /\\[0-7]{3}/.test(p) ? 'latin1' : 'utf8').toString('utf8');

// Parses `git diff -U0`. Hunk sizes decide what is content, so a line such as "++ x" is never taken for a header.
export function parseDiff(text) {
  const files = new Map(); let cur = null, minus = 0, plus = 0, at = 0, old = null;
  const name = s => { s = unquote(s.replace(/\t$/, '')); return s === '/dev/null' ? null : s.slice(2); };
  for (const line of text.split('\n')) {
    if (minus > 0 && line[0] === '-') { cur?.removed.push(line.slice(1).replace(/\r$/, '')); minus--; continue; }
    if (plus > 0 && line[0] === '+') { cur?.added.push({ n: at++, text: line.slice(1).replace(/\r$/, '') }); plus--; continue; }
    const h = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (h) { minus = +(h[1] ?? 1); at = +h[2]; plus = +(h[3] ?? 1); continue; }
    if (line.startsWith('diff --git ')) { cur = null; old = null; continue; }
    if (line.startsWith('--- ')) { old = name(line.slice(4)); continue; }
    if (line.startsWith('+++ ')) { const p = name(line.slice(4)) ?? old; cur = files.get(p) ?? { added: [], removed: [] }; files.set(p, cur); }
  }
  return files;
}

export function readText(path, limit = 2_000_000) {
  try {
    if (statSync(path).size > limit) return null;
    const b = readFileSync(path);
    return b.subarray(0, 8000).includes(0) ? null : b.toString('utf8').replace(/^\uFEFF/, '');
  } catch { return null; }
}

// The change: from the point where the branch left `base` to `head`, or to the working tree (untracked files included).
export function readChange(repo, { base, head } = {}) {
  const baseName = base ?? pickBase(repo);
  const b = commit(repo, baseName); if (!b) throw new InputError(`unknown base: ${baseName}`);
  const h = commit(repo, head ?? 'HEAD'); if (!h) throw new InputError(head ? `unknown head: ${head}` : 'this repository has no commits yet');
  const from = git(repo, ['merge-base', b, h], { allowFail: true })?.trim();
  if (!from) throw new InputError(`no common history between ${baseName} and ${head ?? 'HEAD'} (shallow clone? run: git fetch --unshallow)`);
  const range = head ? [from, h] : [from];
  const opts = ['--no-ext-diff', '--no-textconv', '--no-color', '-M'];
  const text = parseDiff(git(repo, ['diff', ...opts, '-U0', '--src-prefix=a/', '--dst-prefix=b/', ...range, '--']));
  const files = [], parts = git(repo, ['diff', ...opts, '--name-status', '-z', ...range, '--']).split('\0');
  for (let i = 0; i < parts.length - 1;) {
    const status = parts[i++][0], first = parts[i++], path = status === 'R' || status === 'C' ? parts[i++] : first;
    files.push({ path, old: path === first ? null : first, status, ...(text.get(path) ?? { added: [], removed: [] }) });
  }
  if (!head) for (const path of git(repo, ['ls-files', '--others', '--exclude-standard', '-z']).split('\0').filter(Boolean)) {
    if (path.endsWith('/')) continue; // a nested repository
    const t = readText(join(repo, path)), lines = t ? t.split(/\r?\n/) : [];
    if (lines.at(-1) === '') lines.pop();
    files.push({ path, old: null, status: 'A', untracked: true, added: lines.map((l, i) => ({ n: i + 1, text: l })), removed: [] });
  }
  return { baseName, from, head: head ? h : null, headName: head ?? 'working tree', files, commits: +git(repo, ['rev-list', '--count', `${from}..${h}`]), shallow: git(repo, ['rev-parse', '--is-shallow-repository']).trim() === 'true' };
}

export const show = (repo, ref, path) => git(repo, ['show', '--no-textconv', '--end-of-options', `${ref}:${path}`], { allowFail: true });

export const listFiles = repo => [...new Set(git(repo, ['ls-files', '--cached', '--others', '--exclude-standard', '-z']).split('\0'))].filter(p => p && !p.endsWith('/'));

export const isTest = p => /(?:^|\/)(?:tests?|specs?|__tests__|e2e|cypress|fixtures?)\/|[._-](?:test|spec|e2e|cy|stories)\.[a-z]+$|Tests?\.(?:cs|java|kt)$|(?:^|\/)test_[^/]+\.py$|_test\.(?:go|py)$|\.Tests?\//i.test(p);
export const isGenerated = p => /\.(?:Designer|g|g\.i|generated)\.cs$|ModelSnapshot\.cs$|\.min\.(?:js|css)$|\.(?:js|css)\.map$|(?:^|\/)(?:generated|__generated__)\/|\.pb\.(?:go|cs)$|(?:^|\/)(?:evidence|reports?|playwright-report|test-results)\/.*\.html?$/i.test(p) || isLock(p);
export const isLock = p => /(?:^|\/)(?:package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|packages\.lock\.json|poetry\.lock|uv\.lock|Pipfile\.lock|Cargo\.lock|go\.sum|composer\.lock|Gemfile\.lock)$/.test(p);
export const isDoc = p => /\.(?:md|mdx|txt|rst|adoc)$/i.test(p) || /(?:^|\/)docs?\//i.test(p);
export const isSource = p => /\.(?:cs|cshtml|razor|fs|vb|ts|tsx|mts|cts|js|jsx|mjs|cjs|vue|svelte|html|css|scss|less|java|kt|go|py|rb|php|rs|swift|dart|sql)$/i.test(p);
export const isComment = t => /^\s*(?:\/\/|\/\*|\*(?:\s|\/|$)|#(?!\w+\s*=|\[)|--(?:\s|$)|<!--)/.test(t);

export function args(argv, { flags = [], help }) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { console.log(help); process.exit(0); }
    const f = /^--([a-z-]+)(?:=(.*))?$/.exec(a);
    if (!f) { if (a.startsWith('-')) throw new InputError(`unknown option ${a}`); o._.push(a); continue; }
    if (!flags.includes(f[1])) throw new InputError(`unknown option --${f[1]}`);
    const v = f[2] ?? argv[++i]; if (!v || (v.startsWith('-') && v !== '-')) throw new InputError(`--${f[1]} needs a value`);
    o[f[1]] = v;
  }
  if (o._.length > 1) throw new InputError('give one folder; quote a path that contains spaces');
  return o;
}

export function run(help, flags, main) {
  try { process.exitCode = main(args(process.argv.slice(2), { flags, help })) ?? 0; }
  catch (e) { if (!(e instanceof InputError)) throw e; console.error(`error: ${e.message}\nTry --help.`); process.exitCode = 2; }
}
export const some = (list, n = 5) => list.slice(0, n).join(', ') + (list.length > n ? ` and ${list.length - n} more` : '');
