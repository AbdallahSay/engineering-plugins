#!/usr/bin/env node
// Compares TRX and JUnit XML files from several runs: flaky, failing, always skipped, missing and slow tests. Reads files only.
import { basename, join } from 'node:path';
import { lstatSync, readdirSync } from 'node:fs';
import { readText } from './source.mjs';

const HELP = `usage: test-report.mjs [--slow 10] [--min-tests N] <run> [<run>...]
Each <run> is one test run: a .trx or JUnit .xml file, or a folder with the files of that run.
Give several runs of the SAME code to see flaky tests, or one run per operating system to see what one of them skips.
Exit code: 0 nothing found, 1 leads (failed, flaky, empty, missing, always skipped, below --min-tests), 2 wrong usage.`;

const decode = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(lt|gt|quot|apos|amp));/gi, (m, h, d, n) => { try { return h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[n.toLowerCase()]; } catch { return m; } });
const attrs = s => Object.fromEntries([...s.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m => [m[1], decode(m[2] ?? m[3])]));
const seconds = t => { const m = /^(?:(\d+)\.)?(\d+):(\d+):([\d.]+)$/.exec(t ?? ''); return m ? (+(m[1] ?? 0)) * 86400 + m[2] * 3600 + m[3] * 60 + +m[4] : 0; };

// Returns [{ name, outcome: passed|failed|skipped|flaky, time }], or null when the file isn't a test report.
export function parseReport(xml) {
  const text = xml.replace(/<!--[\s\S]*?-->/g, '').replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  const elements = tag => [...text.matchAll(new RegExp(`<${tag}\\b((?:[^>"']|"[^"]*"|'[^']*')*?)(?:/>|>([\\s\\S]*?)</${tag}>)`, 'g'))].map(m => ({ a: attrs(m[1]), body: m[2] ?? '' }));
  if (/<TestRun\b/.test(text)) {
    const owner = new Map(elements('UnitTest').map(u => { const m = /<TestMethod\b((?:[^>"']|"[^"]*")*)/.exec(u.body); return [u.a.id, m ? attrs(m[1]).className?.split(',')[0] : undefined]; }));
    return elements('UnitTestResult').map(({ a }) => {
      const o = (a.outcome ?? 'Failed').toLowerCase(), cls = owner.get(a.testId), name = a.testName ?? '?';
      return { name: cls && !name.startsWith(cls) ? `${cls}.${name}` : name, outcome: /^passed/.test(o) || o === 'completed' ? 'passed' : /notexecuted|notrunnable|pending|inconclusive/.test(o) ? 'skipped' : 'failed', time: seconds(a.duration) };
    });
  }
  if (/<testsuites?\b/.test(text)) return elements('testcase').map(({ a, body }) => ({
    name: [a.classname ?? a.file, a.name].filter(Boolean).join(' > '),
    outcome: /<(?:failure|error)\b/.test(body) ? 'failed' : /<skipped\b/.test(body) || /^(?:skipped|disabled|notrun)$/i.test(a.status ?? '') ? 'skipped' : /<(?:flakyFailure|flakyError|rerunFailure)\b/.test(body) ? 'flaky' : 'passed',
    time: Number((a.time ?? '0').replace(/,/g, '')) || 0,
  }));
  return null;
}

export function compare(runs) {
  const tests = new Map();
  runs.forEach((run, i) => run.results.forEach(r => {
    const t = tests.get(r.name) ?? { name: r.name, runs: new Map(), times: [] };
    t.runs.set(i, [...(t.runs.get(i) ?? []), r.outcome]); if (r.outcome !== 'skipped') t.times.push(r.time);
    tests.set(r.name, t);
  }));
  const out = { failed: [], flaky: [], skipped: [], sometimes: [], missing: [], slow: [], empty: runs.filter(r => !r.results.some(x => x.outcome !== 'skipped')).map(r => r.label) };
  for (const t of tests.values()) {
    const all = [...t.runs.values()].flat(), has = o => all.includes(o);
    if (has('flaky') || (has('passed') && has('failed'))) out.flaky.push({ name: t.name, bad: all.filter(o => o === 'failed' || o === 'flaky').length, of: all.length });
    else if (has('failed')) out.failed.push({ name: t.name });
    if (all.every(o => o === 'skipped')) out.skipped.push({ name: t.name });
    else if (has('skipped')) out.sometimes.push({ name: t.name, where: [...t.runs].filter(([, o]) => o.every(x => x === 'skipped')).map(([i]) => runs[i].label) });
    if (t.runs.size < runs.length) out.missing.push({ name: t.name, where: runs.filter((_, i) => !t.runs.has(i)).map(r => r.label) });
    if (t.times.length) out.slow.push({ name: t.name, time: Math.max(...t.times) });
  }
  out.slow.sort((a, b) => b.time - a.time);
  out.total = tests.size;
  return out;
}

export function loadRun(path) {
  const s = lstatSync(path);
  const list = p => { const x = lstatSync(p); return x.isSymbolicLink() ? [] : x.isDirectory() ? readdirSync(p).sort().flatMap(f => list(join(p, f))) : /\.(?:trx|xml)$/i.test(p) ? [p] : []; };
  const files = s.isDirectory() ? list(path) : [path], results = [], ignored = [];
  for (const f of files) { const r = parseReport(readText(f)); if (r) results.push(...r); else ignored.push(basename(f)); }
  return { label: basename(path.replace(/[\\/]+$/, '')), results, files: files.length - ignored.length, ignored };
}

if (process.argv[1]?.endsWith('test-report.mjs')) {
  const args = process.argv.slice(2), paths = []; let slow = 10, min = 0;
  if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  const fail = m => { console.error(m); process.exit(2); };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--slow' || args[i] === '--min-tests') { const n = Number(args[i + 1]); if (!Number.isInteger(n) || n < 0) fail(HELP); if (args[i] === '--slow') slow = n; else min = n; i++; }
    else if (args[i].startsWith('--')) fail(`unknown option ${args[i]}\n${HELP}`);
    else paths.push(args[i]);
  }
  if (!paths.length) fail(HELP);
  let runs; try { runs = paths.map(loadRun); } catch (e) { fail(`error: ${e.message}`); }
  const labels = runs.map(r => r.label);
  runs.forEach((r, i) => { if (labels.filter(l => l === r.label).length > 1) r.label = `${r.label}#${i + 1}`; });
  if (runs.every(r => !r.files)) fail('error: no TRX or JUnit report found');
  const c = compare(runs), show = (id, title, list, line) => { if (!list.length) return; console.log(`\n${id} ${title} (${list.length})`); for (const x of list.slice(0, 50)) console.log(`  ${line(x)}`); if (list.length > 50) console.log(`  ... and ${list.length - 50} more`); };
  let low = false;
  for (const r of runs) { const n = o => r.results.filter(x => x.outcome === o).length, ran = r.results.length - n('skipped'); if (ran < min) low = true; console.log(`${r.label}: ${r.results.length} tests, ${n('passed')} passed, ${n('failed')} failed, ${n('flaky')} passed after retry, ${n('skipped')} skipped${ran < min ? `  <- fewer than ${min} ran` : ''}${r.ignored.length ? ` (not a test report: ${r.ignored.join(', ')})` : ''}`); }
  if (runs.length === 1) console.log('One run only: flaky tests show up only if the report records retries.');
  show('TE-44', 'runs in which no test ran', c.empty, x => x);
  show('FAIL ', 'failed in every run', c.failed, x => x.name);
  show('TE-30', 'flaky: passed and failed', c.flaky, x => `${x.bad}/${x.of} failed  ${x.name}`);
  show('TE-04', 'skipped in every run', c.skipped, x => x.name);
  show('TE-12', 'skipped in some runs only', c.sometimes, x => `${x.name}  [${x.where.join(', ')}]`);
  show('TE-44', 'missing from some runs', c.missing, x => `${x.name}  [${x.where.join(', ')}]`);
  if (slow) show('SLOW ', `slowest of ${c.slow.length}, worst time over all runs`, c.slow.slice(0, slow), x => `${x.time.toFixed(2)}s  ${x.name}`);
  process.exitCode = low || c.empty.length || c.failed.length || c.flaky.length || c.skipped.length || c.sometimes.length || c.missing.length ? 1 : 0;
}
