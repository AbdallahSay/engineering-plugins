#!/usr/bin/env node
// Reads a git diff and points at the habits that turn a check green without fixing anything, and at edits
// outside the task. Leads, not verdicts. Runs only "git diff", changes nothing.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const HELP = `usage: check-diff.mjs [--repo <folder>] [<range>]     default: working tree against HEAD
       check-diff.mjs --file <saved.diff> | -          a saved diff, or standard input
<range> is what git accepts, for example origin/main...HEAD. Untracked files are listed, not read.
BE-nn is the entry in the ai-pitfalls skill. Exit code: 0 no leads, 1 leads, 2 bad input.`;

const isTest = f => /(?:^|\/)(?:tests?|__tests__|specs?|e2e)(?:\/|$)|\.(?:spec|test|e2e)\.\w+$|Tests?\.cs$|(?:^|\/)test_\w+\.py$|_test\.(?:go|py)$/i.test(f);
const ASSERT = /\bAssert\.\w+|\.Should\w*\(|\bexpect\s*\(|\bassert(?:\.\w+)?\s*\(|^\s*assert\s|\.Verify\s*\(/;
const TEST_CASE = /\[(?:Fact|Theory|Test|TestMethod|TestCase|InlineData)\b|^\s*(?:it|test)(?:\.each)?\s*\(|^\s*(?:async\s+)?def test_|^func Test/;

const ADDED = [
  ['BE-48', 'TEST_SKIPPED', /\[(?:Fact|Theory)\s*\([^)]*\bSkip\s*=|\[Ignore\b|\b(?:it|test|describe)\.(?:skip|todo)\b|\bx(?:it|describe)\s*\(|@pytest\.mark\.skip|\bt\.Skip\w*\(/, 'test switched off'],
  ['BE-48', 'TEST_ONLY', /\b(?:it|test|describe)\.only\b|\bf(?:it|describe)\s*\(/, 'only this test runs'],
  ['BE-49', 'WARNING_SILENCED', /#pragma warning disable|<NoWarn>|\bSuppressMessage\b|eslint-disable|@ts-(?:ignore|nocheck|expect-error)|#\s*(?:noqa|type:\s*ignore)|\/\/nolint|<TreatWarningsAsErrors>\s*false|dotnet_diagnostic\.\w+\.severity\s*=\s*none/i, 'a check was silenced: what did it say?'],
  ['BE-49', 'FAILURE_IGNORED', /continue-on-error:\s*true|\|\|\s*(?:true|exit 0)\b|--no-verify\b|--passWithNoTests\b|-warnaserror-/i, 'a failure no longer stops the build'],
  ['BE-49', 'AUDIT_OFF', /<NuGetAudit>\s*false|NuGetAuditSuppress|--legacy-peer-deps|--force\b(?=.*\b(?:install|ci)\b)|\b(?:install|ci)\b.*\s--force\b/i, 'dependency check weakened'],
  ['BE-01', 'NEW_PACKAGE', /<Package(?:Reference|Version)\s+[^>]*Include="([^"]+)"/, 'new package: does it exist, who publishes it, what licence, was it asked for?'],
  ['BE-53', 'UNFINISHED', /\bNotImplementedException\b|\b(?:TODO|FIXME|HACK)\b|in a real (?:app|application|implementation|system)|for now,? (?:just|we)|placeholder implementation|raise NotImplementedError/i, 'left unfinished: is that reported?'],
];
const REMOVED = [
  ['BE-49', 'GUARD_REMOVED', /\.RequireAuthorization\s*\(|\[Authorize\b|\.RequireRateLimiting\s*\(|\.HasQueryFilter\s*\(|\.IsConcurrencyToken\s*\(|\.IsRowVersion\s*\(|\[Timestamp\]|\.IsUnique\s*\(|\.ValidateOnStart\s*\(|\bRESTRICT\b|ValidateAntiforgery/, 'a protection was removed'],
  ['BE-49', 'VALIDATION_REMOVED', /\[(?:property:\s*)?(?:Required|Range|MaxLength|StringLength|RegularExpression)\b|\.RuleFor\s*\(|ArgumentNullException\.ThrowIf|ArgumentOutOfRangeException\.ThrowIf/, 'a validation was removed'],
];
const GENERATED = /\.(?:g|designer|generated)\.cs$|ModelSnapshot\.cs$|(?:^|\/)(?:bin|obj|dist|node_modules)\/|\.min\.js$|(?:^|\/)wwwroot\/.*\.bundle\./i;
const MIGRATION = /(?:^|\/)migrations?\/.*\.(?:cs|sql|ts|js|py)$/i;
const LOCK = /(?:package-lock\.json|packages\.lock\.json|pnpm-lock\.yaml|yarn\.lock|poetry\.lock|go\.sum)$/;

export function parse(diff) {
  const files = []; let f, n = 0;
  for (const l of diff.split(/\r?\n/)) {
    if (l.startsWith('diff --git ')) { files.push(f = { name: l.match(/ b\/(.*?)"?$/)?.[1] ?? '?', added: [], removed: [], status: 'changed' }); continue; }
    if (!f) continue;
    if (!f.inHunk || l.startsWith('@@')) {
      const h = l.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
      if (h) { n = Number(h[1]); f.inHunk = true; }
      else if (l.startsWith('deleted file')) f.status = 'deleted';
      else if (l.startsWith('new file')) f.status = 'new';
      continue;
    }
    if (l[0] === '+') f.added.push([n++, l.slice(1)]);
    else if (l[0] === '-') f.removed.push([n, l.slice(1)]);
    else if (l[0] !== '\\') n++;
  }
  return files;
}

export function inspect(diff) {
  const leads = [], files = parse(diff);
  const add = (be, id, f, line, msg) => leads.push({ be, id, where: line ? `${f.name}:${line}` : f.name, msg });
  for (const f of files) {
    if (LOCK.test(f.name)) continue;
    const test = isTest(f.name), doc = /\.(?:md|txt)$/i.test(f.name);
    if (GENERATED.test(f.name) && f.status !== 'deleted' && !/ModelSnapshot|Designer/.test(f.name)) add('BE-52', 'GENERATED_EDITED', f, 0, 'generated or build output: edit the source instead');
    if (MIGRATION.test(f.name) && !/ModelSnapshot/.test(f.name) && f.status === 'changed') add('BE-52', 'MIGRATION_EDITED', f, 0, 'existing migration changed: already applied somewhere?');
    if (test && f.status === 'deleted') { add('BE-48', 'TEST_FILE_DELETED', f, 0, 'test file deleted'); continue; }
    if (doc) continue;
    const text = l => l.trim(), kept = new Set(f.added.map(([, l]) => text(l)));
    for (const [n, l] of f.added) for (const [be, id, re, msg] of ADDED) {
      const m = re.exec(l);
      if (m && !f.removed.some(([, r]) => (id === 'NEW_PACKAGE' ? r.includes(`"${m[1]}"`) : text(r) === text(l)))) add(be, id, f, n, id === 'NEW_PACKAGE' ? `${m[1]}: ${msg}` : msg);
    }
    if (!test && f.status !== 'deleted') for (const [be, id, re, msg] of REMOVED) {
      const out = f.removed.filter(([, l]) => re.test(l) && !kept.has(text(l))), back = f.added.filter(([, l]) => re.test(l)).length;
      if (out.length > back) add(be, id, f, out[0][0], `${msg} (${out.length} lines out, ${back} in)`);
    }
    if (test) {
      const c = (list, re) => list.filter(([, l]) => re.test(l)).length, a = c(f.removed, ASSERT) - c(f.added, ASSERT), t = c(f.removed, TEST_CASE) - c(f.added, TEST_CASE);
      if (a > 0) add('BE-48', 'ASSERTIONS_REMOVED', f, 0, `${a} fewer assertions`);
      if (t > 0) add('BE-48', 'TESTS_REMOVED', f, 0, `${t} fewer test cases`);
    }
  }
  const code = files.filter(f => /\.(?:cs|ts|tsx|js|mjs|py|go|java|kt)$/.test(f.name)), src = code.filter(f => !isTest(f.name) && f.added.length), tests = code.filter(f => isTest(f.name) && f.added.length);
  if (src.length && !tests.length) leads.push({ be: 'BE-53', id: 'NO_TEST_CHANGED', where: `${src.length} source files`, msg: 'behaviour changed but no test did: which existing test covers it?' });
  if (src.length && tests.length) for (const f of tests) if (f.removed.some(([, l]) => ASSERT.test(l)) && f.status === 'changed') leads.push({ be: 'BE-48', id: 'EXPECTATION_CHANGED', where: f.name, msg: 'expected result and code changed together: requirement, or fitted to the output?' });
  const areas = [...new Set(files.map(f => f.name.split('/').slice(0, 2).join('/')))];
  return { leads, files, areas };
}

if (process.argv[1]?.endsWith('check-diff.mjs')) {
  const args = process.argv.slice(2), fail = m => { console.error(m); process.exit(2); };
  if (args.includes('--help')) { console.log(HELP); process.exit(0); }
  const opt = n => { const i = args.indexOf(n); if (i < 0) return; const [, v] = args.splice(i, 2); return v ?? fail(HELP); };
  const file = opt('--file'), repo = opt('--repo') ?? '.';
  if (args.some(a => a.startsWith('-') && a !== '-') || args.length > 1) fail(HELP);
  let diff, untracked = [];
  if (file || args[0] === '-') { try { diff = readFileSync(file && file !== '-' ? file : 0, 'utf8'); } catch (e) { fail(`error: ${e.message}`); } }
  else {
    const git = (...a) => { const r = spawnSync('git', ['-C', repo, '-c', 'core.fsmonitor=false', '-c', 'core.quotepath=off', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.error || r.status) fail(`error: ${r.error?.message ?? r.stderr.trim()}`); return r.stdout; };
    diff = git('diff', '--no-ext-diff', '--no-textconv', '--no-color', args[0] ?? 'HEAD', '--');
    if (!args[0]) untracked = git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean);
  }
  if (diff.trim() && !/^diff --git /m.test(diff)) fail('error: this is not a git diff');
  const { leads, files, areas } = inspect(diff);
  for (const l of leads) console.log(`${l.be} ${l.id} ${l.where} ${l.msg}`);
  if (files.length) console.log(`BE-50 Areas touched, compare with the task: ${areas.slice(0, 15).join(', ')}${areas.length > 15 ? ` and ${areas.length - 15} more` : ''}`);
  if (untracked.length) console.log(`Untracked, not inspected: ${untracked.slice(0, 10).join(', ')}${untracked.length > 10 ? ` and ${untracked.length - 10} more` : ''}`);
  console.log(`${files.length} files in the diff, ${leads.length} leads. A legitimate reason exists for most of these; it should be stated.`);
  process.exitCode = leads.length ? 1 : 0;
}
