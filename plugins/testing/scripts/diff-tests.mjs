#!/usr/bin/env node
// Lists what a change did to the tests: removed, skipped, loosened, re-recorded. Runs read-only git commands, nothing else.
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { langOf } from './source.mjs';

const HELP = `usage: diff-tests.mjs [--base <commit or branch>] [--staged] [folder]
Compares the working tree with HEAD, or with the point where the branch left --base.
Prints: <catalogue ID> <file>:<line> <what changed>. Leads, not verdicts: a changed requirement changes tests too.
Exit code: 0 no leads, 1 leads, 2 wrong usage or no git repository.`;

const TEST = /(?:\.(?:spec|test|e2e|cy)\.[cm]?[jt]sx?|Tests?\.cs|Specs?\.cs)$|(?:^|\/)(?:tests?|__tests__|e2e|specs?|[\w.]*\.(?:Unit|Integration|Functional|E2E|Api)?Tests?)\//i;
const SNAPSHOT = /\.snap$|__snapshots__\/|-snapshots\/|\.verified\.\w+$|\.approved\.\w+$/;
const CONFIG = /(?:^|\/)(?:(?:playwright|vitest|jest|stryker)[\w.-]*\.(?:config\.)?(?:[cm]?[jt]s|json)|vitest-base\.config\.\w+|coverlet\.runsettings|[\w.-]*\.runsettings|xunit\.runner\.json|angular\.json|package\.json|Directory\.Build\.(?:props|targets))$|\.github\/(?:workflows|actions)\/.*\.ya?ml$/;
const ASSERT = /\bAssert\w*\s*\.\s*\w+|\.Should\w*\(|\bexpect\w*\s*[(.]|\bassert\w*\s*[(.]|\.Received\w*\(|\.Verify\w*\(/;
const WEAK = /\bAssert\.(?:NotNull|NotEmpty|ThrowsAny\w*\s*<\s*(?:System\.)?Exception\b)|\.toBeTruthy\(|\.toBeDefined\(|\.not\s*\.\s*toBeNull\(|\.not\s*\.\s*toThrow\(|expect\.(?:any|anything)\(|Assert\.True\(\s*true/;
const SKIP = /\bSkip\s*=\s*"|\bExplicit\s*=\s*true|\[\s*Ignore\b|\bAssert\.Skip\w*\(|(?<![\w$])(?:it|test|describe|specify)\s*(?:\.\w+)*\.\s*(?:skip|fixme|todo|only)\b|(?<![\w$.])(?:xit|xtest|xdescribe|fit|fdescribe)\s*\(/;
const NAME_JS = /(?<![\w$.])(?:f|x)?(?:it|test|specify)\s*(?:\.\s*\w+\s*)*(?:\([^'"`]*\)\s*)?\(\s*(['"`])((?:\\.|(?!\1).)+)\1/;
const NAME_CS = /\bpublic\s+(?:(?:async|override|virtual|static)\s+)*(?:void|Task|ValueTask)\s+(\w+)\s*(?:<[^>]*>)?\s*\(/;
const NUMBERS = [['retries', 'up', 'TE-30'], ['retry', 'up', 'TE-30'], ['timeout', 'up', 'TE-26'], ['maxDiffPixels', 'up', 'TE-03'], ['maxDiffPixelRatio', 'up', 'TE-03'], ['threshold', 'down', 'TE-45'], ['break', 'down', 'TE-45'], ['break-at', 'down', 'TE-45'], ['minimum-expected-tests', 'down', 'TE-44'], ['statements', 'down', 'TE-45'], ['branches', 'down', 'TE-45'], ['functions', 'down', 'TE-45'], ['lines', 'down', 'TE-45']];

export function parseDiff(text) {
  const files = []; let f, oldLine = 0, newLine = 0, inHunk = false;
  for (const l of text.split('\n')) {
    if (l.startsWith('diff --git ')) { f = { path: '', from: '', removed: [], added: [], hunks: [] }; files.push(f); inHunk = false; continue; }
    if (!f) continue;
    const h = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(l);
    if (h) { oldLine = +h[1]; newLine = +h[2]; inHunk = true; f.hunks.push({ removed: [], added: [] }); continue; }
    if (!inHunk) {
      if (l.startsWith('--- ')) f.from = l.slice(4).replace(/\t$/, '').replace(/^a\//, '');
      else if (l.startsWith('+++ ')) f.path = l.slice(4).replace(/\t$/, '').replace(/^b\//, '');
      else if (l.startsWith('rename from ')) f.from = l.slice(12);
      else if (l.startsWith('rename to ')) f.path = l.slice(10);
      else if (l.startsWith('deleted file')) f.deleted = true;
      else if (/^Binary files /.test(l)) { const m = /^Binary files (?:a\/)?(.*) and (?:b\/)?(.*) differ$/.exec(l); f.binary = true; f.from ||= m?.[1]; f.path ||= m?.[2]; }
      continue;
    }
    const g = f.hunks.at(-1);
    if (l[0] === '-') { const x = { line: oldLine++, at: newLine, text: l.slice(1).replace(/\r$/, '') }; f.removed.push(x); g.removed.push(x); }
    else if (l[0] === '+') { const x = { line: newLine++, text: l.slice(1).replace(/\r$/, '') }; f.added.push(x); g.added.push(x); }
    else if (l[0] === ' ') { oldLine++; newLine++; }
  }
  for (const x of files) { if (x.path === '/dev/null' || !x.path) { x.path = x.from; x.deleted = true; } if (x.from === '/dev/null') x.created = true; }
  return files;
}

const isComment = t => /^\s*(?:\/\/|\*|\/\*)/.test(t);
const nameOf = t => { if (isComment(t)) return null; const js = NAME_JS.exec(t); if (js) return js[2]; return NAME_CS.exec(t)?.[1] ?? null; };
const shape = t => t.replace(/(["'`])(?:\\.|(?!\1).)*\1/g, '§').replace(/\b(?:\d[\d_.]*m?|true|false|null|undefined|(?:HttpStatusCode|StatusCodes)\.\w+)\b/g, '§').replace(/\s+/g, '');

export function review(files) {
  const out = [], add = (id, file, line, msg) => out.push({ id, file, line, msg });
  const tests = files.filter(f => (TEST.test(f.path) || TEST.test(f.from)) && !SNAPSHOT.test(f.path) && langOf(f.path));
  const addedNames = new Set(tests.flatMap(f => f.added.map(a => nameOf(a.text))).filter(Boolean));
  let production = 0;
  for (const f of files) {
    if (SNAPSHOT.test(f.path)) { if (!f.created) add('TE-09', f.path, f.added[0]?.line ?? 1, f.deleted ? 'recorded result deleted' : 'recorded result changed: who confirmed that the new one is right?'); continue; }
    if (tests.includes(f)) {
      const gone = f.removed.filter(r => { const n = nameOf(r.text); return n && !addedNames.has(n); });
      for (const r of gone) add('TE-02', f.path, r.at, `${f.deleted ? 'test file deleted' : 'test removed or renamed'}: ${nameOf(r.text)}`);
      if (f.deleted) continue;
      for (const h of f.hunks) {
        const minus = h.removed.filter(r => ASSERT.test(r.text) && !isComment(r.text)), plus = h.added.filter(a => ASSERT.test(a.text) && !isComment(a.text));
        const same = new Set(plus.map(p => p.text.trim())), free = plus.filter(p => !minus.some(m => m.text.trim() === p.text.trim()));
        const lost = [];
        for (const m of minus.filter(x => !same.has(x.text.trim()))) {
          const i = free.findIndex(p => shape(p.text) === shape(m.text));
          if (i >= 0) { const p = free.splice(i, 1)[0]; add('TE-03', f.path, p.line, `expected value changed: ${m.text.trim().slice(0, 90)}  ->  ${p.text.trim().slice(0, 90)}`); } else lost.push(m);
        }
        for (const p of free) if (WEAK.test(p.text) && lost.some(m => !WEAK.test(m.text))) add('TE-03', f.path, p.line, `replaced by a weaker check: ${p.text.trim().slice(0, 100)}`);
        const rewritten = lost.length <= free.length ? lost : [];
        rewritten.forEach((m, i) => { if (!WEAK.test(free[i].text) || WEAK.test(m.text)) add('TE-03', f.path, free[i].line, `assertion rewritten: ${m.text.trim().slice(0, 90)}  ->  ${free[i].text.trim().slice(0, 90)}`); });
        const inRemovedTest = h.removed.some(r => gone.includes(r));
        if (lost.length > free.length && !inRemovedTest) add('TE-03', f.path, lost[0].at, `${lost.length - free.length} assertion(s) removed, for example: ${lost[0].text.trim().slice(0, 90)}`);
      }
      const old = f.removed.map(r => r.text.trim());
      for (const a of f.added) {
        if (SKIP.test(a.text) && !isComment(a.text) && !old.includes(a.text.trim())) add('TE-04', f.path, a.line, `skip or focus added: ${a.text.trim().slice(0, 100)}`);
        if (/^\s*\/\//.test(a.text) && (ASSERT.test(a.text) || nameOf(a.text.replace(/^\s*\/\/\s*/, '')))) { const bare = a.text.replace(/^\s*\/\/\s*/, '').trim(); if (old.includes(bare)) add(ASSERT.test(bare) ? 'TE-03' : 'TE-02', f.path, a.line, `commented out: ${bare.slice(0, 100)}`); }
      }
    } else if (!CONFIG.test(f.path) && !/\.(?:md|txt|json|lock|ya?ml)$/i.test(f.path)) production++;
    if (tests.includes(f) || CONFIG.test(f.path)) for (const [key, bad, id] of NUMBERS) {
      const re = new RegExp(`(?:^|[^\\w-])["']?-{0,2}${key}["']?\\s*[:= ]\\s*([\\d_.]+)`, 'i');
      const val = list => list.map(x => ({ x, v: re.exec(x.text)?.[1]?.replace(/_/g, '') })).filter(o => o.v !== undefined);
      const before = val(f.removed), after = val(f.added);
      after.forEach((o, i) => { const b = before[i]; if (b && (bad === 'up' ? +o.v > +b.v : +o.v < +b.v)) add(id, f.path, o.x.line, `${key} ${b.v} -> ${o.v}`); });
    }
    if (/\.github\//.test(f.path)) for (const a of f.added) if (/continue-on-error:\s*true|\|\|\s*(?:true|exit 0)/.test(a.text)) add('TE-45', f.path, a.line, `failure ignored: ${a.text.trim().slice(0, 90)}`);
  }
  const bent = out.filter(o => o.id === 'TE-03' && o.msg.startsWith('expected'));
  if (bent.length && production) add('TE-01', bent[0].file, bent[0].line, `${bent.length} expected value(s) changed together with ${production} production file(s): find the requirement that says so`);
  return out;
}

if (process.argv[1]?.endsWith('diff-tests.mjs')) {
  const args = process.argv.slice(2); let base, staged = false, dir = '.';
  if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  const fail = m => { console.error(m); process.exit(2); };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--base') { base = args[++i]; if (!base || base.startsWith('-')) fail(HELP); }
    else if (args[i] === '--staged') staged = true;
    else if (args[i].startsWith('-')) fail(`unknown option ${args[i]}\n${HELP}`);
    else dir = args[i];
  }
  const git = (...a) => spawnSync('git', ['-c', 'core.quotepath=off', '-c', 'core.fsmonitor=false', ...a], { cwd: dir, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } });
  if (git('rev-parse', '--show-toplevel').status !== 0) fail(`error: ${dir} is not inside a git repository`);
  let from = 'HEAD';
  if (base) { const m = git('merge-base', base, 'HEAD'); if (m.status !== 0) fail(`error: can't compare with ${base}: ${m.stderr.trim()}`); from = m.stdout.trim(); }
  const d = git('diff', '--no-ext-diff', '--no-textconv', '--no-color', '--src-prefix=a/', '--dst-prefix=b/', '-M', '-U3', ...(staged ? ['--cached'] : []), from, '--', '.');
  if (d.status !== 0) fail(`error: ${d.stderr.trim()}`);
  const files = parseDiff(d.stdout), found = review(files);
  for (const o of found) console.log(`${o.id} ${o.file}:${o.line} ${o.msg}`);
  const loose = git('ls-files', '--others', '--exclude-standard').stdout.split('\n').filter(f => f && TEST.test(f));
  console.log(`${files.length} changed files, ${files.filter(f => TEST.test(f.path)).length} of them tests, ${found.length} leads.${loose.length ? ` ${loose.length} new test file(s) are not tracked yet and not compared: ${loose.slice(0, 3).map(f => basename(f)).join(', ')}` : ''}`);
  console.log('Each lead needs a reason that comes from the requirement, not from the failing run.');
  process.exitCode = found.length ? 1 : 0;
}
