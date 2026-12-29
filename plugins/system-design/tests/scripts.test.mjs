import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load, series, downtimeMinutes, parseArgs } from '../scripts/estimate.mjs';
import { lint, parse } from '../scripts/lint-requirements.mjs';
import { extractLinks } from '../scripts/check-links.mjs';

const good = `
### FR-ORDER-01: Place order
- Priority: Must
- Statement: When a customer submits an order, the system shall reserve stock.
- Failure: If stock is short, then the system shall reject it.
- Acceptance:
  \`\`\`gherkin
  # comment, not a heading
  Given 2 units, when 3 are ordered, then OUT_OF_STOCK
  \`\`\`
### NFR-PERF-01: Search latency
- Priority: Should
- Measure: p95 ≤ 300 ms at 200 rps
- Verify: load test
`;
const msgs = (t, d) => lint(t, d).findings.map(f => `${f.level}:${f.id}:${f.msg}`);

test('estimate: load', () => {
  const r = load({ dau: 86400, actions: 10, peak: 5, 'write-share': 0.2, 'latency-ms': 100, bytes: 1000, 'retention-days': 10, replicas: 1, overhead: 1, 'rps-per-instance': 10, utilisation: 0.5, spare: 1 });
  assert.equal(r.avgRps, 10); assert.equal(r.peakRps, 50); assert.equal(r.peakWriteRps, 10);
  assert.equal(r.concurrency, 5); assert.equal(r.instances, 11);
  assert.ok(Math.abs(r.storageBytes - 1.728e9) < 1);
});
test('estimate: availability', () => {
  assert.ok(Math.abs(downtimeMinutes(99.9, 30) - 43.2) < 1e-6);
  assert.ok(Math.abs(series([99.9, 99.9, 99.9]) - 99.7003) < 1e-4);
});
test('estimate: rejects bad input', () => {
  assert.throws(() => parseArgs(['--dau', 'x'])); assert.throws(() => parseArgs(['--nope', '1'])); assert.throws(() => parseArgs(['--dau']));
  assert.throws(() => parseArgs(['--dau', '1,000,000']), /without commas/); assert.throws(() => parseArgs(['--slo', '99,9'])); assert.throws(() => parseArgs(['--deps', '99.9,']));
  assert.deepEqual(parseArgs(['--deps', '99.9,99']).deps, [99.9, 99]);
});
test('lint: accepts a good file', () => assert.deepEqual(msgs(good), []));
test('lint: missing, duplicate, vague, unmeasured', () => {
  const m = msgs(good.replace('p95 ≤ 300 ms at 200 rps', 'must be fast') + '\n### FR-ORDER-01: Again\n- Priority: Must\n').join('\n');
  assert.match(m, /NFR-PERF-01:Measure has no number/); assert.match(m, /vague word "fast"/);
  assert.match(m, /duplicate ID/); assert.match(m, /missing "Acceptance"/);
});
test('lint: comparisons and generics are not placeholders', () => assert.deepEqual(msgs(good.replace('p95 ≤ 300 ms at 200 rps', 'p95 <200 ms at >1000 rps, List<string>')), []));
test('lint: Arabic vague words', () => assert.match(msgs(good.replace('p95 ≤ 300 ms at 200 rps', 'النظام سريع 100')).join(), /vague word "سريع"/));
test('lint: design coverage uses whole IDs', () => {
  assert.match(msgs(good, 'covers NFR-PERF-01 and FR-ORDER-011').join(), /error:FR-ORDER-01:not mentioned/);
  assert.match(msgs(good, 'covers FR-ORDER-01').join(), /warning:NFR-PERF-01:not mentioned/);
  assert.deepEqual(msgs(good, 'FR-ORDER-01, NFR-PERF-01'), []);
});
test('lint: the untouched template parses and fails', () => {
  const t = readFileSync(new URL('../skills/requirements/assets/requirements-template.md', import.meta.url), 'utf8');
  assert.equal(parse(t).length, 2); assert.match(msgs(t).join(), /unfilled placeholder/);
});
test('links: extraction', () => assert.deepEqual(extractLinks('[a](https://x.y/z) [b](./c.md) [a](https://x.y/z)'), ['https://x.y/z']));

// 0.2.0: rules that carry failure IDs, and the design linter
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { amplification, drainSeconds, perZone } from '../scripts/estimate.mjs';
import { flowchart, lint as lintDesign, parse as parseDesign } from '../scripts/lint-design.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (script, ...args) => spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { encoding: 'utf8' });
const rules = (t, d, b) => lint(t, d, b).findings.map(f => f.rule).filter(Boolean);
const ids = t => lintDesign(t).map(f => f.id);
const has = (list, id) => assert.ok(list.includes(id), `${id} not in ${list}`);
const hasNot = (list, id) => assert.ok(!list.includes(id), `${id} wrongly in ${list}`);
const nfr = (measure, extra = '') => `### FR-A-01: x\n- Priority: Must\n- Statement: When a, the system shall b.\n- Failure: c\n- Acceptance: d\n- Source: Mona\n### NFR-PERF-01: Latency\n- Priority: Should\n- Measure: ${measure}\n- Verify: test\n${extra}`;

test('requirements: SD-02 number without a source', () => {
  has(rules(nfr('p95 300 ms')), 'SD-02'); hasNot(rules(nfr('p95 300 ms', '- Source: Assumption A-01\n')), 'SD-02');
});
test('requirements: SD-03 no failure behaviour', () => {
  has(rules(good.replace(/- Failure:.*\n/, '')), 'SD-03'); hasNot(rules(good), 'SD-03');
});
test('requirements: SD-05 product inside a requirement', () => {
  has(rules(good.replace('reserve stock', 'publish to Kafka')), 'SD-05'); hasNot(rules(good), 'SD-05');
});
test('requirements: SD-06 vague or unmeasured', () => {
  has(rules(good.replace('p95 ≤ 300 ms at 200 rps', 'must be fast')), 'SD-06'); hasNot(rules(good), 'SD-06');
});
test('requirements: SD-07 everything is Must', () => {
  const many = p => Array.from({ length: 8 }, (_, i) => `### FR-A-0${i}: t\n- Priority: ${i ? 'Must' : p}\n- Statement: s\n- Failure: f\n- Acceptance: a\n`).join('');
  has(rules(many('Must')), 'SD-07'); hasNot(rules(many('Could')), 'SD-07');
});
test('requirements: SD-08 average or missing percentile', () => {
  has(rules(nfr('average 300 ms')), 'SD-08'); has(rules(nfr('300 ms')), 'SD-08');
  for (const m of ['p95 300 ms', 'every reply within 2 s', '95% within 300 ms']) hasNot(rules(nfr(m)), 'SD-08');
});
test('requirements: SD-09 promises nobody pays for', () => {
  const av = (m, s) => rules(`### NFR-AVAIL-01: Up\n- Priority: Must\n- Measure: ${m}\n- Verify: v\n- Source: ${s}\n`);
  has(av('100% uptime', 'Mona'), 'SD-09'); has(av('99.99% per 30 days', 'Assumption A-01'), 'SD-09');
  hasNot(av('99.99% per 30 days', 'Mona, contract 7'), 'SD-09'); hasNot(av('99.9% per 30 days', 'Assumption A-01'), 'SD-09');
});
test('requirements: SD-10 silence about a quality', () => {
  has(rules(good + '\n## Not a concern\nCost: internal tool\n'), 'SD-10');
  hasNot(rules(good + '\n## Not a concern\nAvailability, recovery, security, privacy, monitoring, cost, accessibility: see the platform contract\n'), 'SD-10');
});
test('requirements: SD-11 and SD-12 trace both ways', () => {
  const r = rules(good, 'FR-ORDER-01 and FR-GHOST-09'); has(r, 'SD-11'); has(r, 'SD-12');
  const clean = rules(good, 'FR-ORDER-01 and NFR-PERF-01'); hasNot(clean, 'SD-11'); hasNot(clean, 'SD-12');
});
test('requirements: SD-43 removed or lowered since before', () => {
  has(rules(good.replace('p95 ≤ 300 ms', 'p95 ≤ 3000 ms'), undefined, good), 'SD-43');
  has(rules(good.replace('Priority: Must', 'Priority: Could'), undefined, good), 'SD-43');
  has(rules(good.replace(/### NFR-PERF[\s\S]*/, ''), undefined, good), 'SD-43');
  hasNot(rules(good, undefined, good), 'SD-43');
  hasNot(rules(good + '\n### FR-NEW-01: n\n- Priority: Could\n- Statement: s\n- Failure: f\n- Acceptance: a\n', undefined, good), 'SD-43');
});

const design = `# Shop design
Orders are saved, then an event is published to the search service through the outbox.
Retries carry an idempotency key. Backups run nightly and are restored every month.
## Numbers
| Input | Value | Source |
| --- | --- | --- |
| Orders | 200 per day | measured |
## Architecture
\`\`\`mermaid
flowchart LR
  user([Customer]) --> app[Web app]
  app -->|reads| db[(PostgreSQL)]
  app -- sends --> pay["Payment provider"] & mail[Mail service]
\`\`\`
| Component | Responsibility | Exists because of |
| --- | --- | --- |
| Web app | pages | FR-SHOP-01 |
| PostgreSQL | data | FR-SHOP-02 |
| Payment provider | cards | C-01 |
| Mail service | receipts | FR-SHOP-04 |
## Failure walk
| Call | Slow | Down | Duplicated | Done but reply lost | Detected by |
| --- | --- | --- | --- | --- | --- |
| App → PostgreSQL | 2 s | error page | safe | read again | alert |
| App → Payment provider | 5 s | queue | key | ask status | alert |
| App → Mail services | 5 s | queue | key | send again | age alert |
`;
test('design: a complete design gives no leads', () => assert.deepEqual(lintDesign(design), []));
test('design: Mermaid parsing', () => {
  const { nodes, edges } = flowchart(parseDesign(design).diagrams[0]);
  assert.deepEqual([...nodes.values()].map(n => n.label), ['Customer', 'Web app', 'PostgreSQL', 'Payment provider', 'Mail service']);
  assert.equal(edges.length, 4);
  const chain = flowchart({ lines: ['graph TD', '  a[One] --> b[Two] -.-> c[Three]', '  subgraph x', '  c ==> d[(Four)]', '  end', '  %% note --> x'].map((line, n) => ({ n, line })) });
  assert.deepEqual(chain.edges.map(e => e.from + e.to), ['ab', 'bc', 'cd']);
  assert.equal(flowchart({ lines: [{ n: 1, line: 'sequenceDiagram' }, { n: 2, line: 'A->>B: hi' }] }).edges.length, 0);
});
test('design: SD-02 number without a source', () => has(ids(design.replace('| measured |', '| |')), 'SD-02'));
test('design: SD-09 absolute promise', () => { has(ids(design + '\nThe platform scales infinitely.'), 'SD-09'); hasNot(ids(design + '\nWe cannot promise 100% uptime.'), 'SD-09'); });
test('design: SD-13 part without a reason, or not explained', () => {
  has(ids(design.replace('| Mail service | receipts | FR-SHOP-04 |', '| Mail service | receipts | |')), 'SD-13');
  has(ids(design.replace('| Mail service | receipts | FR-SHOP-04 |\n', '')), 'SD-13');
});
test('design: SD-16 one option is no comparison', () => {
  const t = b => `${design}\n## Options\n| Option | For | Against |\n| --- | --- | --- |\n| A | cheap | slow |\n${b}`;
  has(ids(t('| B | | |')), 'SD-16'); hasNot(ids(t('| B | fast | dear |')), 'SD-16');
});
test('design: SD-20 dual write', () => {
  has(ids(design.replace(' through the outbox', '')), 'SD-20');
  hasNot(ids(design.replace(' through the outbox', '').replace('Orders are saved, then', 'We never save orders and then')), 'SD-20');
});
test('design: SD-21 exactly once', () => {
  const bare = design.replace('Retries carry an idempotency key. ', '');
  has(ids(bare + '\nThe broker gives exactly-once delivery.'), 'SD-21');
  hasNot(ids(bare + '\nExactly-once effect: a unique key on the message ID.'), 'SD-21');
});
test('design: SD-23 lock used for correctness', () => {
  has(ids(design + '\nA Redis lock protects the stock.'), 'SD-23'); hasNot(ids(design + '\nA Redis lock protects the stock, with a fencing token.'), 'SD-23');
});
test('design: SD-28 calls without an answer', () => {
  has(ids(design.replace(/\| App → Mail.*\n/, '')), 'SD-28'); has(ids(design.replace('| ask status |', '| |')), 'SD-28');
  has(ids(design.replace(/## Failure walk[\s\S]*/, '')), 'SD-28');
});
test('design: SD-29 retries without a reason why repeating is safe', () => {
  has(ids(design.replace('Retries carry an idempotency key.', 'Failed calls are retried three times.')), 'SD-29'); hasNot(ids(design), 'SD-29');
  hasNot(ids('Too many calls get 429 with `Retry-After`.'), 'SD-29');
});
test('design: SD-31 fallback to the database', () => {
  has(ids(design + '\nIf the cache is down we fall back to the database.'), 'SD-31');
  has(ids(design + '\nIf the cache is down, read from the database.'), 'SD-31');
  hasNot(ids(design + '\nIf the cache is down we fall back to the database, with a limit of 50 queries.'), 'SD-31');
});
test('design: SD-34 backup without restore', () => { has(ids(design.replace(' and are restored every month', '')), 'SD-34'); hasNot(ids(design), 'SD-34'); });
test('estimate: zones, connections, backlog, retries', () => {
  assert.equal(perZone(8, 3), 4); assert.throws(() => perZone(8, 1));
  const r = load({ dau: 86400, actions: 10, peak: 5, 'rps-per-instance': 10, utilisation: 0.5, zones: 3, pool: 20 });
  assert.equal(r.instances, 15); assert.equal(r.connections, 300);
  assert.equal(drainSeconds(300, 5, 8), 100); assert.equal(drainSeconds(1, 5, 5), Infinity); assert.equal(amplification(4, 3), 64);
});
test('estimate: SD-17, SD-19, SD-29, SD-32 leads, and silence when fine', () => {
  const bad = run('estimate.mjs', ...'--dau 200000 --actions 20 --rps-per-instance 50 --pool 100 --db-connections 100 --slo 99.95 --deps 99.9,99.95 --backlog 9 --arrive 5 --drain 5 --attempts 3 --layers 3'.split(' ')).stdout;
  for (const id of ['SD-17', 'SD-19', 'SD-29', 'SD-32']) assert.match(bad, new RegExp(id));
  const fine = run('estimate.mjs', ...'--dau 2000 --actions 20 --rps-per-instance 50 --pool 20 --db-connections 100 --slo 99.5 --deps 99.9,99.95 --backlog 9 --arrive 5 --drain 8 --attempts 3 --layers 1'.split(' ')).stdout;
  for (const id of ['SD-17', 'SD-19', 'SD-29', 'SD-32']) assert.doesNotMatch(fine, new RegExp(id));
});
test('all scripts: help, no input, missing file, path with spaces', () => {
  for (const s of ['estimate.mjs', 'lint-requirements.mjs', 'lint-design.mjs', 'check-links.mjs']) {
    const h = run(s, '--help'); assert.equal(h.status, 0, s); assert.match(h.stdout, /usage/);
    assert.equal(run(s).status, 2, s);
  }
  for (const s of ['lint-requirements.mjs', 'lint-design.mjs', 'check-links.mjs']) assert.equal(run(s, 'no such file.md').status, 2, s);
  const dir = mkdtempSync(join(tmpdir(), 'sd test '));
  try {
    writeFileSync(join(dir, 'my design.md'), design.replace(/\n/g, '\r\n')); writeFileSync(join(dir, 'reqs.md'), good);
    assert.equal(run('lint-design.mjs', join(dir, 'my design.md')).status, 0);
    assert.equal(run('lint-requirements.mjs', join(dir, 'reqs.md')).status, 0);
    assert.equal(run('lint-requirements.mjs', join(dir, 'reqs.md'), '--design', join(dir, 'my design.md'), '--before', join(dir, 'reqs.md')).status, 1);
    assert.equal(run('lint-requirements.mjs', join(dir, 'reqs.md'), '--nope', 'x').status, 2);
    assert.equal(run('check-links.mjs', dir).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('catalogue, coverage table, evals and scripts name the same IDs', () => {
  const dir = join(root, 'skills/ai-pitfalls/references');
  const md = f => readFileSync(join(dir, f), 'utf8');
  const entries = readdirSync(dir).filter(f => f !== 'coverage.md').flatMap(f => [...md(f).matchAll(/^### (SD-\d+)/gm)].map(m => m[1])).sort();
  const table = [...md('coverage.md').matchAll(/^\| (SD-\d+) \|/gm)].map(m => m[1]).sort();
  assert.equal(new Set(entries).size, entries.length); assert.deepEqual(table, entries);
  const cases = JSON.parse(readFileSync(join(root, 'evals/cases.json'), 'utf8')).cases;
  const probed = {};
  for (const c of cases) for (const f of c.probes) { has(entries, f); (probed[f] ??= []).push(c.id); }
  for (const row of md('coverage.md').matchAll(/^\| (SD-\d+) \|.*\| ([^|]+) \|$/gm)) assert.equal(row[2].trim(), (probed[row[1]] ?? ['-']).join(', '), row[1]);
  for (const s of ['estimate.mjs', 'lint-requirements.mjs', 'lint-design.mjs'])
    for (const [, id] of readFileSync(join(root, 'scripts', s), 'utf8').matchAll(/['[](SD-\d+)['\]]/g)) has(entries, id);
});
test('session note stays short', () => {
  const words = run('session-context.mjs').stdout.trim().split(/\s+/).length; assert.ok(words <= 70, `${words} words`);
});
