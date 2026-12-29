#!/usr/bin/env node
// Looks at one change (merge base with a branch -> working tree) for steps that need somebody's decision, not only correct code.
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { args, glob, isTestFile, isTs, parseJsonc, slash } from './lib.mjs';

const HELP = `usage: gate.mjs <repository> --base <branch or commit> [options]
  --rules <file>      rules file, path inside the repository; its "frozen" list is read (default architecture.json)
  --records <folder>  decision records (default: docs/decisions, docs/adr, docs/adrs, doc/adr or adr)
  --only <globs>      what this task may change, comma separated: "src/Ordering/*,tests/*"
  --json              print everything as JSON
  AR-04 DEPLOYABLE  a new container, host project or cluster workload that no accepted record names
  AR-05 REPLACED    most of a source file (60+ lines) gone and new code in its place, and no accepted record names it
  AR-34 OUTSIDE     a changed file outside --only
  AR-40 UNSOURCED   a quantity in a changed decision record without "source:", "assumption", a link or \`a command\` on its line
  AR-41 FROZEN      a change to something the project agreed to leave alone
exit: 0 clean, 1 findings, 2 wrong input. Runs git read-only; writes nothing.`;

const SOURCE = f => /\.cs$/i.test(f) || isTs(f);
const isTest = f => isTestFile(f, []) || /tests?(?:\/|\.cs$)/i.test(f);
const DOCKER = /^(?:.*\.)?(?:Dockerfile|Containerfile)(?:\..*)?$/i, COMPOSE = /^(?:docker-)?compose[\w.-]*\.ya?ml$/i;
const norm = l => l.replace(/\s+/g, ' ').trim(), real = l => /[\p{L}\d]{2}/u.test(l) && l.length > 4;

// Services with their own image build. Published images (a database, a broker) are infrastructure, not a split of this code.
export function builtServices(yaml) {
  const out = []; let inside = false, indent = 0, name = '';
  for (const raw of yaml.split(/\r?\n/)) {
    const l = raw.replace(/\s+#.*$/, ''); if (!l.trim() || /^\s*#/.test(l)) continue;
    const pad = l.length - l.trimStart().length;
    if (!pad) { inside = /^services\s*:/.test(l); indent = 0; continue; }
    if (!inside) continue;
    if (!indent) indent = pad;
    if (pad === indent) name = l.trim().replace(/\s*:.*$/, '').replace(/^["']|["']$/g, '');
    else if (/^\s+build\s*:/.test(l) && !out.includes(name)) out.push(name);
  }
  return out;
}
const isHost = xml => /Sdk\s*=\s*["']Microsoft\.NET\.Sdk\.(?:Web|Worker|BlazorWebAssembly)\b/i.test(xml);
const workloads = yaml => [...yaml.split(/^---.*$/m)].flatMap(d => /^kind:\s*(?:Deployment|StatefulSet|DaemonSet|CronJob)\s*$/m.test(d) ? [/^metadata:[\s\S]*?^\s+name:\s*["']?([\w.-]+)/m.exec(d)?.[1] ?? 'unnamed'] : []);

const QUANTITY = /(?<![\w.#/-])\d[\d.,]*\s*(?:%|(?:k|m|ms|s|sec|seconds?|minutes?|hours?|days?|[kmgt]b|rps|users?|customers?|tenants?|requests?|orders?|rows?|records?|people|developers?|teams?|times|changes|commits|files|lines)\b|(?:مستخدم|عميل|طلب|ثانية|دقيقة|مطور|فريق|صف))/iu;
export const unsourced = line => QUANTITY.test(line) && !/\bsources?\s*:|\bassum|https?:\/\/|`[^`]+`|مصدر|افتراض/i.test(line);

export function inspect(root, base, opts = {}) {
  const git = (...a) => execFileSync('git', ['-C', root, '-c', 'core.quotepath=off', '-c', 'core.fsmonitor=false', ...a], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
  let from; try { from = git('merge-base', base, 'HEAD').trim(); } catch { throw new Error(`cannot find a common commit with "${base}": fetch it first (in CI: full history)`); }
  if (realpathSync.native(git('rev-parse', '--show-toplevel').trim()) !== realpathSync.native(root)) throw new Error('give the top folder of the repository');
  const old = f => { try { return git('cat-file', 'blob', `${from}:${f}`); } catch { return null; } };
  const now = f => { try { return readFileSync(join(root, f), 'utf8'); } catch { return ''; } };
  const parts = git('diff', '--name-status', '-M', '-z', '--no-ext-diff', from).split('\0'), changes = [];
  for (let i = 0; i < parts.length - 1;) { const s = parts[i++][0]; if (s === 'R' || s === 'C') changes.push({ s, was: parts[i++], file: parts[i++] }); else changes.push({ s, file: parts[i++] }); }
  for (const f of git('ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)) changes.push({ s: 'A', file: f });

  const findings = [], notes = [], report = (failure, id, item, text) => findings.push({ failure, id, item, text });
  const folder = slash(opts.records ?? ['docs/decisions', 'docs/adr', 'docs/adrs', 'doc/adr', 'adr'].find(d => existsSync(join(root, d))) ?? '').replace(/\/+$/, '');
  if (opts.records && !existsSync(join(root, folder))) throw new Error(`no folder ${folder}`);
  const inRecords = f => folder && f.startsWith(folder + '/') && /\.md$/i.test(f), touched = new Set(changes.map(c => c.file));
  const records = !folder ? [] : readdirSync(join(root, folder), { recursive: true }).map(f => `${folder}/${slash(f)}`).filter(inRecords).map(f => ({ f, text: now(f) }))
    .filter(r => /^\W*status\W*(?:\r?\n\s*)*\W*accepted\b/im.test(r.text));
  const decided = item => {
    const w = new RegExp(`(?<![\\w.-])${item.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`, 'i'), r = records.find(x => w.test(x.text));
    if (r && touched.has(r.f)) notes.push(`${r.f} accepts "${item}" and was changed together with it: check that its owner accepted it`);
    return !!r;
  };
  const deployable = (item, file, what) => { if (!decided(item)) report('AR-04', 'DEPLOYABLE', item, `${file}: new ${what} "${item}". Which measured need or blocked team requires it? Name it in an accepted decision record`); };

  for (const c of changes) {
    const name = basename(c.file), text = c.s === 'D' ? '' : /\.(?:\w+proj|ya?ml)$/i.test(name) ? now(c.file) : '', before = f => c.s === 'A' ? '' : old(c.was ?? f) ?? '';
    if (c.s === 'A' && DOCKER.test(name)) deployable(slash(dirname(c.file)) === '.' ? name : dirname(c.file), c.file, 'container image');
    else if (/\.\w+proj$/i.test(name) && isHost(text) && !isHost(before(c.file)) && !/tests?\.\w+proj$/i.test(name)) deployable(name.replace(/\.\w+$/, ''), c.file, 'host project');
    else if (COMPOSE.test(name)) { const had = builtServices(before(c.file)); for (const s of builtServices(text)) if (!had.includes(s)) deployable(s, c.file, 'service in the compose file'); }
    else if (/\.ya?ml$/i.test(name) && text) { const had = workloads(before(c.file)); for (const s of workloads(text)) if (!had.includes(s)) deployable(s, c.file, 'cluster workload'); }
  }

  // Lines that only moved to another file are not lost; what counts is old text gone and unknown text in its place.
  const lines = t => t.split(/\r?\n/).map(norm).filter(real), src = changes.filter(c => SOURCE(c.file) && !isTest(c.file));
  const pair = src.map(c => ({ c, was: c.s === 'A' ? [] : lines(old(c.was ?? c.file) ?? ''), is: c.s === 'D' ? [] : lines(now(c.file)) }));
  const all = k => new Set(pair.flatMap(p => p[k])), wasAll = all('was'), isAll = all('is');
  const fresh = l => l.filter(x => !wasAll.has(x)).length, added = pair.filter(p => p.c.s === 'A').reduce((n, p) => n + fresh(p.is), 0);
  const tests = changes.filter(c => c.s !== 'A' && isTest(c.file)).length;
  for (const p of pair) {
    const gone = p.was.filter(x => !isAll.has(x)).length, put = p.c.s === 'D' ? added : fresh(p.is) + added;
    if (gone < 60 || gone < p.was.length * 0.6 || put < gone * 0.4 || decided(p.c.was ?? p.c.file)) continue;
    report('AR-05', 'REPLACED', p.c.file, `${p.c.was ?? p.c.file}: ${gone} of ${p.was.length} lines are gone and new code stands in their place${tests ? `; ${tests} existing test file(s) changed in the same step` : ''}. Record the old behaviour first, or name the file in an accepted decision record`);
  }

  const rules = slash(opts.rules ?? 'architecture.json'), frozen = new Map();
  if (opts.rules && !existsSync(join(root, rules)) && old(rules) === null) throw new Error(`no rules file ${rules} in the repository`);
  // The version before this change counts too, so that removing the entry in the same step doesn't help.
  for (const t of [old(rules), now(rules)]) if (t) for (const f of parseJsonc(t).frozen ?? []) frozen.set(f.path, f.why);
  const hits = new Set(), covers = (p, f) => { const q = slash(p).replace(/^\.\//, '').replace(/\/+$/, ''); return glob(q).test(f) || f.startsWith(q + '/'); };
  const tracked = frozen.size ? git('ls-tree', '-r', '--name-only', '-z', from).split('\0') : [];
  for (const [p, why] of frozen) {
    for (const c of changes) if ([c.file, c.was].some(f => f && covers(p, f))) { hits.add(c.file); report('AR-41', 'FROZEN', c.file, `${c.file} is under "${p}", which was agreed to stay as it is${why ? `: ${why}` : ''}`); }
    if (!tracked.some(f => covers(p, f))) notes.push(`AR-21 frozen path "${p}" matches no file, so it protects nothing`);
  }
  if (opts.only) { const may = opts.only.split(',').map(s => s.trim()).filter(Boolean); for (const c of changes) if (!may.some(p => covers(p, c.file))) report('AR-34', 'OUTSIDE', c.file, `${c.file} is outside what this task may change (${may.join(', ')})`); }

  for (const c of changes) if (inRecords(c.file) && c.s !== 'D') {
    const was = new Set((c.s === 'A' ? '' : old(c.was ?? c.file) ?? '').split(/\r?\n/).map(norm)); let code = false;
    now(c.file).split(/\r?\n/).forEach((l, i) => { if (/^\s*```/.test(l)) code = !code; else if (!code && !was.has(norm(l)) && unsourced(l)) report('AR-40', 'UNSOURCED', `${c.file}:${i + 1}`, `${c.file}:${i + 1} has a number without its origin: ${norm(l).slice(0, 110)}`); });
  }
  if (!folder) notes.push('no folder with decision records found: nothing can count as decided');
  return { from, changed: changes.length, findings, notes: [...new Set(notes)] };
}

const main = () => {
  const o = args(process.argv.slice(2), { base: 'value', rules: 'value', records: 'value', only: 'value', json: 'flag', help: 'flag' });
  if (o.help) { console.log(HELP); return 0; }
  if (o._.length !== 1 || !o.base) { console.error(HELP); return 2; }
  if (o.base.startsWith('-')) throw new Error('--base needs a branch or commit');
  const root = resolve(o._[0]); if (!statSync(root).isDirectory()) throw new Error('path is not a folder');
  const r = inspect(root, o.base, o);
  if (o.json) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`${r.changed} changed files since ${r.from.slice(0, 10)}\nFindings (${r.findings.length})`);
    for (const f of r.findings.slice(0, 60)) console.log(`  ${f.failure} ${f.id} ${f.text}`);
    if (r.findings.length > 60) console.log(`  ... ${r.findings.length - 60} more: use --json`);
    for (const n of r.notes) console.log(`  note: ${n}`);
    console.log('Each finding asks for a decision by the owner; it does not say that the change is wrong. A record can claim approval falsely: review who accepted it.');
  }
  return r.findings.length ? 1 : 0;
};
if (basename(process.argv[1] ?? '') === 'gate.mjs') {
  try { process.exitCode = main(); } catch (e) { console.error(`error: ${e.message}`); process.exitCode = 2; }
}
