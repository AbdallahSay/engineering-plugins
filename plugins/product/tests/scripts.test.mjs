import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDecision, checkLedger, compareLedgers, parseDate, parseLedger } from '../scripts/check-evidence.mjs';
import { check } from '../scripts/check-questions.mjs';
import { plan, wilson } from '../scripts/read-result.mjs';
import { calc, parseRange, ranges } from '../scripts/unit-economics.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const today = parseDate('2027-02-20');
const A = o => ({ id: 'A1', claim: 'Owners pay before we build', risk: 'high', status: 'supported', kill: 'Stop if fewer than 5 of 25 pay by 2027-02-15', set: '2027-01-20', ...o });
const E = o => ({ id: 'E1', for: 'A1', supports: 'yes', kind: 'paid', source: 'receipts folder', scope: 'two districts', date: '2027-02-12', opened: '', note: '9 of 25 paid 300', ...o });
const run = (a = {}, e = {}) => {
  const l = { assumptions: (Array.isArray(a) ? a : [a]).map(A), evidence: (Array.isArray(e) ? e : [e]).map(E) };
  return checkLedger(parseLedger(JSON.stringify(l)), { today });
};
const has = (out, id, level) => out.some(f => f.id === id && (!level || f.level === level));
const web = { kind: 'published', source: 'https://example.com/r', opened: '2027-02-01', scope: 'one country, 2026', note: '', date: '2026-12-01' };

test('a complete ledger gives no findings', () => assert.deepEqual(run(), []));

// id, level, bad, good: each a [assumption, evidence] pair
const rules = [
  ['PR-01', 'ERROR', [{}, { source: '' }], [{}, {}]],
  ['PR-01', 'WARN', [{ claim: '40% of owners pay', status: 'open', kill: 'Stop if under 5 of 25 by 2027-03-15' }, []], [{ claim: '40% of owners pay' }, {}]],
  ['PR-02', 'ERROR', [{}, { ...web, source: 'a report' }], [{}, web]],
  ['PR-02', 'ERROR', [{}, { ...web, opened: '' }], [{}, web]],
  ['PR-04', 'ERROR', [{}, { date: 'last spring' }], [{}, {}]],
  ['PR-04', 'WARN', [{}, { ...web, date: '2024-01-01' }], [{}, web]],
  ['PR-05', 'WARN', [{}, { ...web, scope: '' }], [{}, web]],
  ['PR-07', 'WARN', [{ claim: 'There are no competitors' }, {}], [{ claim: 'Owners use a notebook today' }, {}]],
  ['PR-07', 'WARN', [{ claim: 'مفيش منافسين' }, {}], [{ claim: 'المحلات بتستخدم دفتر' }, {}]],
  ['PR-09', 'ERROR', [{}, { source: 'ChatGPT personas' }], [{}, { note: 'uses a driving simulator, 9 of 25 paid' }]],
  ['PR-09', 'ERROR', [{}, { source: 'عملاء افتراضيين' }], [{}, { source: 'دفتر الإيصالات' }]],
  ['PR-09', 'ERROR', [{}, { kind: 'simulated' }], [{}, {}]],
  ['PR-10', 'ERROR', [{}, { date: '2027-05-01' }], [{}, {}]],
  ['PR-11', 'ERROR', [{}, { kind: 'compliment' }], [{}, {}]],
  ['PR-12', 'ERROR', [{}, { kind: 'intention' }], [{}, {}]],
  ['PR-12', 'ERROR', [{}, { kind: 'strong' }], [{}, {}]],
  ['PR-12', 'WARN', [{}, { kind: 'past-event' }], [{}, {}]],
  ['PR-12', 'WARN', [{}, { note: '9 of 25 said they would pay' }], [{}, {}]],
  ['PR-14', 'WARN', [{}, { source: 'my cousin' }], [{}, { source: 'a shop owner, P07' }]],
  ['PR-15', 'WARN', [{}, { note: '36% paid' }], [{}, { note: '40% paid, n=90' }]],
  ['PR-15', 'WARN', [{}, { note: '٣٦٪ دفعوا' }], [{}, { note: '٩ من ٢٥ دفعوا' }]],
  ['PR-16', 'WARN', [{}, [{}, { id: 'E2', supports: 'no' }]], [{ status: 'mixed' }, [{}, { id: 'E2', supports: 'no' }]]],
  ['PR-16', 'WARN', [{}, [1, 2, 3, 4, 5].map(i => ({ id: `E${i}` }))], [{ status: 'mixed' }, [1, 2, 3, 4, 5].map(i => ({ id: `E${i}`, supports: i === 5 ? 'no' : 'yes' }))]],
  ['PR-18', 'ERROR', [{}, { source: 'someone@example.com' }], [{}, { source: 'P07' }]],
  ['PR-18', 'ERROR', [{}, { source: '+20 100 000 0000' }], [{}, { note: 'market of 12500000000 a year' }]],
  ['PR-18', 'ERROR', [{}, { source: '٠١٠٠٠٠٠٠٠٠٠' }], [{}, {}]],
  ['PR-23', 'ERROR', [{}, { for: 'A9' }], [{}, {}]],
  ['PR-23', 'ERROR', [{}, [{}, {}]], [{}, [{}, { id: 'E2' }]]],
  ['PR-25', 'ERROR', [{ kill: '' }, {}], [{}, {}]],
  ['PR-25', 'ERROR', [{ kill: 'Stop if nobody cares by 2027-02-15' }, {}], [{}, {}]],
  ['PR-25', 'ERROR', [{ kill: 'Stop if fewer than 5 of 25 pay' }, {}], [{}, {}]],
  ['PR-26', 'ERROR', [{ set: '2027-02-14' }, {}], [{}, {}]],
  ['PR-26', 'WARN', [{ set: '' }, {}], [{}, {}]],
  ['PR-26', 'ERROR', [{ status: 'open' }, {}], [{ status: 'open', kill: 'Stop if fewer than 5 of 25 pay by 2027-03-15' }, {}]],
  ['PR-27', 'WARN', [{ risk: 'low' }, {}], [{}, {}]],
  ['PR-43', 'ERROR', [{}, []], [{}, {}]],
  ['PR-43', 'ERROR', [{ status: 'refuted' }, {}], [{ status: 'refuted' }, { supports: 'no' }]],
];
rules.forEach(([id, level, bad, good], i) => test(`ledger rule ${i + 1}: ${id} ${level}`, () => {
  assert.ok(has(run(...bad), id, level), JSON.stringify(run(...bad)));
  assert.ok(!has(run(...good), id, level), JSON.stringify(run(...good)));
}));

test('an older publication is not counted as looking early', () => assert.ok(!has(run({}, [{}, { id: 'E2', ...web }]), 'PR-26')));
test('personal data is masked in messages', () => {
  const out = run({}, { id: '', note: 'call someone@example.com' });
  assert.ok(!JSON.stringify(out).includes('someone@'));
});

test('comparison with an earlier copy', () => {
  const l = (a, e) => ({ assumptions: a.map(A), evidence: e.map(E) }), old = l([{}], [{}]);
  assert.deepEqual(compareLedgers(l([{}], [{}]), old), []);
  assert.ok(has(compareLedgers(l([{ kill: 'Stop if fewer than 3 of 25 pay by 2027-02-15' }], [{}]), old), 'PR-26', 'ERROR'));
  assert.ok(has(compareLedgers(l([{ claim: 'Owners like it' }], [{}]), old), 'PR-26', 'WARN'));
  assert.ok(has(compareLedgers(l([], [{}]), old), 'PR-44', 'ERROR'));
  assert.ok(has(compareLedgers(l([{}], []), old), 'PR-44', 'ERROR'));
  assert.ok(has(compareLedgers(l([{ risk: 'low' }], [{}]), old), 'PR-44', 'WARN'));
  assert.ok(has(compareLedgers(l([{}], [{ kind: 'observed' }]), old), 'PR-44', 'WARN'));
});

const page = (body = '', verdict = 'Verdict: build') => `# An idea\n\n## Decision\n${verdict}\nA1 is supported by E1.\n${body}\n`;
const led = (a = {}) => ({ assumptions: [A(a)], evidence: [E()] });
test('decision page rules, bad and good', () => {
  const d = (b, v, a) => checkDecision(page(b, v), led(a));
  assert.deepEqual(d(), []);
  assert.deepEqual(d('', 'القرار: نبني'), []);
  for (const v of ['', 'Verdict: promising', 'Verdict: build, change or stop', 'Verdict: do not build']) assert.ok(has(d('', v), 'PR-31'), v);
  assert.ok(has(checkDecision('# Decision: build a boat\n\nA1 E1', led()), 'PR-31'), 'a title is not a verdict');
  assert.ok(has(checkDecision('Verdict: stop', led()), 'PR-31'), 'high-risk assumption must be named');
  assert.ok(has(d('', undefined, { status: 'open' }), 'PR-30'));
  assert.ok(has(d('', 'القرار: نبني', { status: 'open' }), 'PR-30'));
  assert.ok(!has(d('', 'Verdict: change', { status: 'open' }), 'PR-30'));
  for (const [id, bad, good] of [
    ['PR-01', 'The market has 50,000 restaurants.', 'The market has 50,000 restaurants [E1].'],
    ['PR-01', 'We charge 300 EGP.', 'We charge 300 EGP (assumed).'],
    ['PR-01', 'السوق فيه ٥٠٠ مطعم', 'السوق فيه ٥٠٠ مطعم (افتراض)'],
    ['PR-02', 'See E7.', 'See E1.'],
    ['PR-07', 'There is no competition.', 'They use a notebook.'],
    ['PR-38', 'Success: many downloads.', 'Success: weekly use in week four.'],
    ['PR-41', 'The service is legal.', 'Is the service allowed? A lawyer answers by March.'],
    ['PR-43', 'Demand is validated.', 'Demand is not validated.'],
  ]) { assert.ok(has(d(bad), id), bad); assert.ok(!has(d(good), id), good); }
});

const md = `| ID | Claim | Risk | Status | Kill | Set |
| --- | --- | --- | --- | --- | --- |
| A1 | Owners pay before we build | high | supported | Stop if fewer than 5 of 25 pay by 2027-02-15 | 2027-01-20 |

| ID | For | Supports | Kind | Source | Scope | Date | Opened | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E1 | A1 | yes | paid | receipts folder | two districts | 2027-02-12 | | 9 of 25 paid 300 |
`;
test('Markdown, CRLF and JSON are read the same way', () => {
  const pick = l => [l.assumptions[0].claim, l.evidence[0].note, l.evidence[0].kind];
  const json = JSON.stringify({ assumptions: [A()], evidence: [E()] });
  assert.deepEqual(pick(parseLedger(md)), pick(parseLedger(json)));
  assert.deepEqual(pick(parseLedger(md.replace(/\n/g, '\r\n'))), pick(parseLedger(json)));
  assert.throws(() => parseLedger('```\n' + md + '```\n'), /no assumptions/);
  assert.throws(() => parseLedger('{"assumptions": 3}'));
  assert.throws(() => parseLedger('{"assumptions": [null]}'));
  assert.throws(() => parseLedger('hello'));
  assert.ok(has(checkLedger(parseLedger(md.replace('receipts folder', 'a | b')), { today }), 'PR-23'), 'unescaped pipe');
});
test('the documented example is clean and the templates load', () => {
  const doc = readFileSync(join(root, 'skills/test-assumption/references/evidence-ledger.md'), 'utf8');
  const sample = /```markdown\r?\n([\s\S]*?)```/.exec(doc)[1];
  assert.deepEqual(checkLedger(parseLedger(sample), { today }), []);
  assert.ok(parseLedger(readFileSync(join(root, 'skills/test-assumption/assets/ledger-template.md'), 'utf8')).assumptions.length);
  assert.ok(has(checkDecision(readFileSync(join(root, 'skills/decide/assets/decision-template.md'), 'utf8'), led()), 'PR-31'), 'unfilled template must not pass');
});

test('question rules, bad and good, English and Arabic', () => {
  const names = t => check(t).out.map(f => f.name);
  const past = '\nTell me about the last time you closed a day?';
  for (const [name, bad, good] of [
    ['price', 'How much would you pay for this?', 'What did you pay last month?'],
    ['price', 'هتدفع كام في الشهر؟', 'دفعت كام الشهر اللي فات؟'],
    ['hypothetical', 'Would you use an app for this?', 'What did you use yesterday?'],
    ['hypothetical', 'لو عملنا تطبيق هيفيدك؟', 'احكيلي عن آخر مرة حصل كده؟'],
    ['hypothetical', 'هل ستستخدم الخدمة؟', 'ماذا فعلت في آخر مرة؟'],
    ['leading', "Don't you find it slow?", "What don't you like about it?"],
    ['leading', 'الموضوع متعب مش كده؟', 'عملت إيه ساعتها؟'],
    ['pitch', 'What about our app?', 'What about the notebook?'],
    ['pitch', 'إيه رأيك في تطبيقنا؟', 'بتستخدم إيه دلوقتي؟'],
    ['closed', '3. Do you count stock?', '3. How did you count stock?'],
    ['double', 'What do you use? Is it good?', 'What do you use?'],
  ]) { assert.ok(names(bad + past).includes(name), bad); assert.ok(!names(good + past).includes(name), good); }
  assert.ok(names('What do you use?').includes('no-past'));
  assert.ok(!names('What did you do last week?').includes('no-past'));
  assert.equal(check('See https://example.com/?q=1 for more').asked, 0);
  assert.equal(check('```\nWould you buy it?\n```').asked, 0);
});

test('ranges and plans for small counts', () => {
  const near = (x, y) => assert.ok(Math.abs(x - y) < 0.001, `${x} is not ${y}`);
  near(wilson(7, 40)[0], 0.0875); near(wilson(7, 40)[1], 0.3195); near(wilson(0, 12)[1], 0.2425);
  assert.equal(wilson(0, 12)[0], 0); assert.equal(wilson(5, 5)[1], 1);
  const p = plan(0.1, 0.25); assert.deepEqual([p.n, p.pass], [40, 8]);
  for (const [a, b, n, c] of [[0.05, 0.2, 27, 4], [0.1, 0.3, 25, 6], [0.2, 0.4, 35, 12]]) { const q = plan(a, b); assert.deepEqual([q.n, q.pass], [n, c]); }
  assert.equal(plan(0.1, 0.101), null);
});

test('unit economics', () => {
  const base = { price: 114, variable: 40, cac: 100, churn: 0, tax: 0.14, fee: 0, 'fee-fixed': 0, uncollected: 0, setup: 20, fixed: 600, horizon: 12 };
  const r = calc(base);
  assert.ok(Math.abs(r.contribution - 60) < 1e-9); assert.equal(r.payback, 2); assert.equal(r.breakeven, 10); assert.ok(Math.abs(r.profit - 600) < 1e-6);
  assert.equal(calc({ ...base, variable: 200 }).payback, Infinity);
  assert.deepEqual(parseRange('3..10%'), [3, 10]);
  for (const x of ['10..3', 'abc', '-3', '', undefined]) assert.equal(parseRange(x), null);
  const i = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, [v, v]]));
  const out = ranges({ ...i, price: [57, 114], cac: [90, 100] });
  assert.equal(out.swing[0].key, 'price'); assert.ok(out.res.profit[0] < out.res.profit[1]);
});

const cli = (name, ...args) => { const r = spawnSync(process.execPath, [join(root, 'scripts', name), ...args], { encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
test('command lines: help, exit codes, spaces in paths, byte order mark', () => {
  const dir = mkdtempSync(join(tmpdir(), 'product test '));
  try {
    const put = (n, t) => { const f = join(dir, n); writeFileSync(f, t); return f; };
    for (const s of ['check-evidence.mjs', 'check-questions.mjs', 'read-result.mjs', 'unit-economics.mjs']) {
      const h = cli(s, '--help'); assert.equal(h.code, 0); assert.match(h.out, /usage/);
      assert.equal(cli(s).code, 2, s);
    }
    const good = put('my ledger.md', '\uFEFF' + md), bad = put('bad ledger.md', md.replace('receipts folder', 'someone@example.com')), dec = put('page.md', '\uFEFF' + page());
    let r = cli('check-evidence.mjs', good, '--today', '2027-02-20', '--decision', dec, '--against', good); assert.equal(r.code, 0, r.out);
    r = cli('check-evidence.mjs', bad, '--today', '2027-02-20'); assert.equal(r.code, 1); assert.match(r.out, /PR-18/); assert.ok(!r.out.includes('someone@'));
    for (const a of [[join(dir, 'none.md')], [dir], [dec], [good, '--today', 'soon'], [good, '--what'], [good, '--decision'], [good, '--max-age', 'x']]) assert.equal(cli('check-evidence.mjs', ...a).code, 2, a.join(' '));
    assert.equal(cli('check-questions.mjs', put('q 1.md', 'Would you buy it?')).code, 1);
    assert.equal(cli('check-questions.mjs', put('q 2.md', 'What did you do last week?')).code, 0);
    assert.equal(cli('check-questions.mjs', put('q 3.md', 'nothing')).code, 2);
    assert.match(cli('read-result.mjs', '20/40', '--kill', '10%').out, /ABOVE/);
    assert.match(cli('read-result.mjs', '0/60', '--kill', '10%').out, /BELOW/);
    r = cli('read-result.mjs', '3/12', '--kill', '10%', '--planned', '40'); assert.match(r.out, /UNCLEAR/); assert.match(r.out, /PR-15/); assert.match(r.out, /PR-28/);
    assert.doesNotMatch(cli('read-result.mjs', '7/40', '--planned', '40').out, /PR-15|PR-28/);
    for (const a of [['5/3'], ['1/0'], ['x'], ['1/2', '--kill', '0'], ['--plan', '20', '10']]) assert.equal(cli('read-result.mjs', ...a).code, 2, a.join(' '));
    const u = ['--variable', '40..90', '--cac', '400..1500'];
    r = cli('unit-economics.mjs', '--price', '300', ...u, '--churn', '0'); assert.equal(r.code, 0); assert.match(r.out, /PR-34/); assert.match(r.out, /zero churn/); assert.match(r.out, /PR-36/);
    r = cli('unit-economics.mjs', '--price', '300..500', ...u, '--churn', '3..10%', '--tax', '14', '--fee', '2.75', '--fixed', '40000'); assert.doesNotMatch(r.out, /PR-36|zero churn|given as one/); assert.match(r.out, /165 to 385/); assert.match(r.out, /104 to 243/);
    for (const a of [['--price', '300'], ['--price', '0', ...u, '--churn', '5'], ['--price', '3', ...u, '--churn', '300'], ['--what', '3']]) assert.equal(cli('unit-economics.mjs', ...a).code, 2, a.join(' '));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the plugin is consistent with itself', () => {
  const read = f => readFileSync(join(root, f), 'utf8');
  const skills = readdirSync(join(root, 'skills')); assert.ok(skills.length <= 10);
  const refs = f => readdirSync(join(root, 'skills', f, 'references')).map(n => `skills/${f}/references/${n}`);
  const catalogue = refs('ai-pitfalls').filter(f => !f.endsWith('coverage.md')).map(read).join('\n');
  const known = new Set(catalogue.match(/^#+ .*PR-\d\d/gm).join().match(/PR-\d\d/g)); assert.equal(known.size, 45);
  const rows = new Set(read('skills/ai-pitfalls/references/coverage.md').match(/^\| PR-\d\d/gm).map(x => x.slice(2))); assert.deepEqual([...rows].sort(), [...known].sort());
  const files = [...readdirSync(join(root, 'scripts')).map(n => `scripts/${n}`), 'evals/cases.json', ...skills.map(s => `skills/${s}/SKILL.md`), ...skills.flatMap(s => existsSync(join(root, 'skills', s, 'references')) ? refs(s) : [])];
  for (const f of files) for (const id of read(f).match(/PR-\d\d/g) ?? []) assert.ok(known.has(id), `${f}: ${id}`);
  let count = 0;
  for (const s of skills) {
    const t = read(`skills/${s}/SKILL.md`), d = /^description: '(.*)'$/m.exec(t.replace(/\r/g, ''))[1];
    assert.ok(d.length <= 350, `${s}: ${d.length}`); assert.match(t, /^## (?:Prove it|Limits)/m, s);
    for (const m of t.matchAll(/`((?:references|assets)\/[\w.-]+)`/g)) assert.ok(existsSync(join(root, 'skills', s, m[1])), `${s}: ${m[1]}`);
    for (const m of t.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/g)) assert.ok(existsSync(join(root, m[1])), `${s}: ${m[1]}`);
    if (existsSync(join(root, 'skills', s, 'references'))) for (const f of refs(s)) { count++; assert.ok(read(f).split(/\s+/).length <= 1200, f); }
  }
  assert.ok(count <= 35);
  const cases = JSON.parse(read('evals/cases.json')).cases; assert.ok(cases.length >= 10 && cases.filter(c => c.trap).length >= 3);
  const h = JSON.parse(read('handoff.json'));
  for (const [item, s] of [...Object.entries(h.receives), ...Object.entries(h.delivers)]) assert.ok(read(`skills/${s}/SKILL.md`).includes(`\`${item}\``), `${s} does not mention ${item}`);
  const note = cli('session-context.mjs').out.trim().split(/\s+/).length; assert.ok(note <= 70, `note has ${note} words`);
});
