import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES, helperNames, scanConfig, scanSource, wanted } from '../scripts/scan-tests.mjs';
import { parseDiff, review } from '../scripts/diff-tests.mjs';
import { compare, parseReport } from '../scripts/test-report.mjs';
import { mask } from '../scripts/source.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const script = n => join(root, 'scripts', n);
const run = (n, ...args) => { const r = spawnSync(process.execPath, [script(n), ...args], { encoding: 'utf8' }); return { code: r.status, out: r.stdout, err: r.stderr }; };
const temp = t => { const d = mkdtempSync(join(tmpdir(), 'testing plugin ')); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };
const cs = body => `public class PriceTests\n{\n${body}\n}`;
const fact = (body, name = 'Works', head = 'public void') => cs(`[Fact]\n${head} ${name}()\n{\n${body}\n}`);
const js = (body, title = 'works') => `test('${title}', async ({ page }) => {\n${body}\n});`;
const ids = (text, file) => (/(?:config|\.ya?ml|\.csproj|\.json)/.test(file) ? scanConfig(text, file) : scanSource(text, { file })).map(l => l.id);
const C = 'PriceTests.cs', J = 'price.spec.ts', EQ = 'Assert.Equal(90m, total);';

// rule: [file, bad form, good form]
const CASES = {
  'TE-02': [[C, cs(`// [Fact]\n// public void Old() { Assert.Equal(1, x); }\n[Fact]\npublic void A() { ${EQ} }`), cs(`// The rule applies from 10 items.\n[Fact]\npublic void A() { ${EQ} }`)],
    [J, `// it('adds', () => {\n${js('expect(a).toBe(1);')}`, `// it is the edge case\n${js('expect(a).toBe(1);')}`]],
  'TE-04': [[C, cs(`[Fact(Skip = "flaky")]\npublic void A() { ${EQ} }`), cs(`[Fact(DisplayName = "a")]\npublic void A() { ${EQ} }`)],
    [J, `test.only('a', () => { expect(a).toBe(1); });`, `test('a', () => { expect(a).toBe(1); });`],
    ['playwright.config.ts', 'export default { retries: 0 };', 'export default { forbidOnly: true, retries: 0 };']],
  'TE-05': [[C, fact('service.Run();'), fact(`service.Run();\n${EQ}`)], [J, js('await page.goto("/");'), js('await page.goto("/"); await expect(page.getByRole("heading")).toBeVisible();')]],
  'TE-06': [[C, fact('Assert.NotNull(price);'), fact(`Assert.NotNull(price);\n${EQ}`)], [J, js('expect(total).toBeTruthy();'), js('expect(total).toBe(90);')]],
  'TE-11': [[C, fact('Assert.Throws<InvalidOperationException>(() => Start());'), fact('var e = Assert.Throws<InvalidOperationException>(() => Start());\nAssert.Contains("Keys:Path", e.Message);')],
    [C, fact('Assert.ThrowsAny<Exception>(() => Start());'), fact('Assert.Throws<KeyPathException>(() => Start());')]],
  'TE-12': [[C, fact(`if (!OperatingSystem.IsLinux()) return;\n${EQ}`), fact(`Assert.SkipUnless(OperatingSystem.IsLinux(), "Linux only");\n${EQ}`)],
    [C, fact(`Assert.Equal(1, a);\nif (OperatingSystem.IsLinux())\n{\n${EQ}\n}`), fact(`if (OperatingSystem.IsLinux())\n{\n${EQ}\n}\nelse\n{\nAssert.Equal(1, a);\n}`)]],
  'TE-13': [[J, js('expect(page.getByText("Saved")).toBeVisible();'), js('await expect(page.getByText("Saved")).toBeVisible();')],
    [J, js('expect(page.locator("#a").isVisible()).toBe(true);'), js('await expect(page.locator("#a")).toBeVisible();')]],
  'TE-14': [[C, fact('foreach (var x in items)\n{\nAssert.Equal(1, x.Tenant);\n}'), fact('Assert.Equal(2, items.Count);\nforeach (var x in items)\n{\nAssert.Equal(1, x.Tenant);\n}')],
    [J, js('items.forEach(x => { expect(x.tenant).toBe(1); });'), js('expect(items).toHaveLength(2); items.forEach(x => { expect(x.tenant).toBe(1); });')]],
  'TE-15': [[C, fact(`try\n{\n${EQ}\n}\ncatch (Exception e)\n{\nConsole.WriteLine(e);\n}`), fact(`try\n{\n${EQ}\n}\ncatch (Exception e)\n{\nConsole.WriteLine(e);\nthrow;\n}`)]],
  'TE-16': [[J, js('await page.goto("/"); await expect(page.getByText("Hidden")).toHaveCount(0);'), js('await page.goto("/"); await expect(page.getByText("Tea")).toBeVisible(); await expect(page.getByText("Hidden")).toHaveCount(0);')]],
  'TE-19': [[C, fact(`o.UseInMemoryDatabase("x");\n${EQ}`), fact(`o.UseSqlServer(text);\n${EQ}`)], ['Api.Tests.csproj', '<PackageReference Include="Microsoft.EntityFrameworkCore.InMemory" Version="10.0.0" />', '<PackageReference Include="Microsoft.EntityFrameworkCore.SqlServer" Version="10.0.0" />']],
  'TE-20': [['ApiFactoryTests.cs', 'class F : WebApplicationFactory<Program> { void C(IWebHostBuilder b) { b.UseEnvironment("Testing"); b.ConfigureAppConfiguration(x => {}); } }', 'class F : WebApplicationFactory<Program> { void C(IWebHostBuilder b) { b.UseEnvironment("Testing"); b.UseSetting("a", "b"); } }']],
  'TE-22': [['ApiFactoryTests.cs', 'class F : WebApplicationFactory<Program> { }', 'class F : WebApplicationFactory<Program> { void C(IWebHostBuilder b) { b.UseEnvironment("Testing"); } }']],
  'TE-25': [[C, cs(`private static int count = 0;\n[Fact]\npublic void A() { ${EQ} }`), cs(`private static readonly int Limit = 10;\nprivate const int Max = 3;\n[Fact]\npublic void A() { ${EQ} }`)]],
  'TE-26': [[C, fact(`await Task.Delay(500);\n${EQ}`, 'A', 'public async Task'), fact(`await Task.Delay(TimeSpan.FromSeconds(1), timeProvider);\n${EQ}`, 'A', 'public async Task')], [J, js('await page.waitForTimeout(500); await expect(page.getByText("a")).toBeVisible();'), js('await expect(page.getByText("a")).toBeVisible();')]],
  'TE-27': [[C, fact(`var t = DateTime.Now;\n${EQ}`), fact(`var t = new DateTime(2026, 1, 31);\n${EQ}`)], [J, js('expect(f(new Date())).toBe(1);'), js('expect(f(new Date("2026-01-31T10:00:00Z"))).toBe(1);')]],
  'TE-28': [[C, fact(`var r = new Random();\n${EQ}`), fact(`var r = new Random(42);\n${EQ}`)], [J, js('expect(f(Math.random())).toBe(1);'), js('expect(f(0.5)).toBe(1);')]],
  'TE-29': [[C, fact(`await client.GetAsync("https://api.provider.com/x");\n${EQ}`), fact(`await client.GetAsync("https://api.example.com/x");\n${EQ}`)], [J, js('const r = await fetch("https://api.provider.com/x"); expect(r.status).toBe(200);'), js('const r = await fetch("http://localhost:4200/x"); expect(r.status).toBe(200);')]],
  'TE-30': [['playwright.config.ts', 'export default { forbidOnly: true, retries: 2 };', 'export default { forbidOnly: true, retries: 2, failOnFlakyTests: true };'], ['vitest.config.ts', 'export default { test: { retry: 3 } };', 'export default { test: { retry: 0 } };']],
  'TE-33': [['Api.Tests.csproj', '<PackageReference Include="FluentAssertions" Version="8.1.0" />', '<PackageReference Include="FluentAssertions" Version="7.2.0" />\n<PackageReference Include="AwesomeAssertions" Version="9.0.0" />']],
  'TE-34': [[J, `import { TestBed } from '@angular/core/testing';\ntest('a', () => { const s = TestBed.get(S); expect(s.a).toBe(1); });`, `import { TestBed } from '@angular/core/testing';\ntest('a', () => { const s = TestBed.inject(S); expect(s.a).toBe(1); });`]],
  'TE-36': [[J, `const h = TestBed.inject(HttpTestingController);\ntest('a', () => { h.expectOne('/a'); });`, `const h = TestBed.inject(HttpTestingController);\nafterEach(() => h.verify());\ntest('a', () => { h.expectOne('/a'); });`]],
  'TE-37': [[J, js('await expect(page.locator("div > .row:nth-child(2)")).toBeVisible();'), js('await expect(page.getByRole("row", { name: "Tea" })).toBeVisible();')]],
  'TE-38': [[J, js('await page.getByRole("button").click({ force: true }); await expect(page.getByText("a")).toBeVisible();'), js('await page.getByRole("button").click(); rmSync(d, { force: true }); await expect(page.getByText("a")).toBeVisible();')]],
  'TE-40': [['playwright.config.ts', 'export default { forbidOnly: true, webServer: { reuseExistingServer: true } };', 'export default { forbidOnly: true, webServer: { reuseExistingServer: !process.env.CI } };']],
  'TE-41': [['load.js', `import http from 'k6/http';\nexport const options = { vus: 10 };\nexport default function () { http.get(u); }`, `import http from 'k6/http';\nexport const options = { thresholds: { checks: ['rate>0.99'] } };\nexport default function () { http.get(u); }`]],
  'TE-44': [['vitest.config.ts', 'export default { test: { passWithNoTests: true } };', 'export default { test: { passWithNoTests: false } };'], ['r/.github/workflows/ci.yml', '      - run: npx vitest run --passWithNoTests', '      - run: npx vitest run']],
  'TE-45': [['r/.github/workflows/ci.yml', '      - run: npm test || true', '      - run: npm test'], ['r/.github/workflows/ci.yml', '      - run: npm test\n        continue-on-error: true', '      - run: npm run lint\n        continue-on-error: true']],
  'TE-46': [[C, cs(`[Fact]\npublic void A() { ${EQ} }\npublic void Forgotten() { ${EQ} }`), cs(`[Fact]\npublic void A() { Shared(); }\npublic void Shared() { ${EQ} }`)]],
};

test('every rule has a bad and a good form', () => assert.deepEqual(Object.keys(CASES).sort(), Object.keys(RULES).sort()));
for (const [id, list] of Object.entries(CASES)) list.forEach(([file, bad, good], i) => {
  test(`${id} #${i + 1} finds the bad form (${file})`, () => assert.ok(ids(bad, file).includes(id), `got ${ids(bad, file)}`));
  test(`${id} #${i + 1} accepts the good form (${file})`, () => assert.ok(!ids(good, file).includes(id), `got ${ids(good, file)}`));
});

test('text inside comments and strings is not code', () => {
  assert.deepEqual(ids(fact(`// DateTime.Now and Thread.Sleep(1)\nvar s = "Thread.Sleep(1) new Random()";\nvar r = """DateTime.Now""";\n${EQ}`), C), []);
  const m = mask('a = "x // y"; // z\nb', 'js');
  assert.equal(m.bare.length, 'a = "x // y"; // z\nb'.length); assert.ok(!m.bare.includes('y')); assert.ok(m.code.includes('x // y')); assert.ok(!m.code.includes('z'));
});
test('assertions behind helpers count, also through a second helper', () => {
  const text = cs(`[Fact]\npublic void A() { Outer(); }\nprivate void Outer() { Inner(); }\nprivate void Inner() { ${EQ} }`);
  assert.deepEqual(ids(text, C), []);
  assert.ok(helperNames([{ bare: mask(text, 'cs').bare, lang: 'cs' }]).has('Outer'));
});
test('production code is not judged as a test', () => assert.deepEqual(ids('public class Clock { public static int N; void A() { var t = DateTime.Now; Thread.Sleep(5); } }', 'src/Clock.cs'), []));
test('regex.test(value) is not a test case', () => assert.deepEqual(ids(`const ok = re.test('a'); ${js('expect(ok).toBe(true);')}`, J), []));
test('generated and minified files are left out', () => { assert.ok(!wanted('a/x.min.js')); assert.ok(!wanted('a/x.Designer.cs')); assert.ok(wanted('a/x.cs')); });
test('broken source does not crash the scan', () => { for (const s of ['', '[Fact] public void A() {', "test('a', () => {", '"""', '`${', '\u0000']) for (const f of [C, J]) assert.ok(Array.isArray(ids(s, f))); });

test('scan command: exit codes, spaces in paths, skipped folders', t => {
  const d = temp(t); mkdirSync(join(d, 'my tests')); mkdirSync(join(d, 'node_modules'));
  writeFileSync(join(d, 'my tests', 'a.spec.ts'), js('await page.goto("/");')); writeFileSync(join(d, 'node_modules', 'b.spec.ts'), js('x();'));
  let r = run('scan-tests.mjs', d); assert.equal(r.code, 1); assert.match(r.out, /TE-05 .*a\.spec\.ts:1/); assert.match(r.out, /Not scanned: folders named node_modules/); assert.ok(!r.out.includes('b.spec.ts'));
  assert.equal(run('scan-tests.mjs', '--rule', 'TE-26', d).code, 0);
  assert.match(run('scan-tests.mjs', '--summary', d).out, /TE-05 +1/);
  writeFileSync(join(d, 'my tests', 'a.spec.ts'), js('expect(1 + a).toBe(2);')); assert.equal(run('scan-tests.mjs', d).code, 0);
  for (const bad of [[], ['--nope'], ['--rule', 'TE-99', d], ['--rule'], [join(d, 'missing')]]) assert.equal(run('scan-tests.mjs', ...bad).code, 2, bad.join(' '));
  rmSync(join(d, 'my tests'), { recursive: true }); assert.match(run('scan-tests.mjs', d).out, /No C#, JavaScript or TypeScript tests/);
});
test('all commands explain themselves', () => { for (const n of ['scan-tests.mjs', 'diff-tests.mjs', 'test-report.mjs']) { const r = run(n, '--help'); assert.equal(r.code, 0); assert.match(r.out, /usage: /); } });

const diff = (path, minus, plus, extra = '') => `diff --git a/${path} b/${path}\n${extra}--- a/${path}\n+++ b/${path}\n@@ -1,${minus.length} +1,${plus.length} @@\n${minus.map(l => `-${l}\n`).join('')}${plus.map(l => `+${l}\n`).join('')}`;
const leads = (...d) => review(parseDiff(d.join(''))).map(x => x.id);
const T = 'tests/PriceTests.cs', A90 = 'Assert.Equal(90m, total);';
test('diff: TE-01 needs changed expectation and product code together', () => {
  const t = diff(T, [A90], ['Assert.Equal(100m, total);']);
  assert.deepEqual(leads(t, diff('src/Price.cs', ['a'], ['b'])), ['TE-03', 'TE-01']); assert.deepEqual(leads(t), ['TE-03']);
});
test('diff: TE-02 removed test, but not a moved one', () => {
  const sig = 'public void Ten_items_get_discount()';
  assert.deepEqual(leads(diff(T, ['[Fact]', sig, A90], [])), ['TE-02']); assert.deepEqual(leads(diff(T, [sig], []), diff('tests/OtherTests.cs', [], [sig])), []);
});
test('diff: TE-03 weaker, rewritten, removed; not for added assertions', () => {
  assert.deepEqual(leads(diff(T, [A90], ['Assert.NotNull(total);'])), ['TE-03']);
  assert.deepEqual(leads(diff(T, [A90], ['Assert.InRange(total, 0, 100);'])), ['TE-03']);
  assert.deepEqual(leads(diff(T, [A90], [])), ['TE-03']);
  assert.deepEqual(leads(diff(T, [], [A90])), []); assert.deepEqual(leads(diff(T, [A90], [`    ${A90}`])), []);
});
test('diff: TE-04 added skip; removed skip is fine', () => {
  assert.deepEqual(leads(diff(T, ['[Fact]'], ['[Fact(Skip = "later")]'])), ['TE-04']); assert.deepEqual(leads(diff(T, ['[Fact(Skip = "later")]'], ['[Fact]'])), []);
});
test('diff: TE-09 changed recording; new one is fine', () => {
  const s = 'src/__snapshots__/a.snap'; assert.deepEqual(leads(diff(s, ['a'], ['b'])), ['TE-09']);
  assert.deepEqual(leads(`diff --git a/${s} b/${s}\nnew file mode 100644\n--- /dev/null\n+++ b/${s}\n@@ -0,0 +1 @@\n+a\n`), []);
});
test('diff: TE-26, TE-30, TE-44, TE-45 numbers in the wrong direction only', () => {
  const p = 'playwright.config.ts', w = '.github/workflows/ci.yml';
  assert.deepEqual(leads(diff(p, ['retries: 0,'], ['retries: 3,'])), ['TE-30']); assert.deepEqual(leads(diff(p, ['retries: 3,'], ['retries: 0,'])), []);
  assert.deepEqual(leads(diff(p, ['timeout: 5_000,'], ['timeout: 60_000,'])), ['TE-26']);
  assert.deepEqual(leads(diff(w, ['- run: dotnet test --minimum-expected-tests 120'], ['- run: dotnet test --minimum-expected-tests 5'])), ['TE-44']);
  assert.deepEqual(leads(diff('vitest.config.ts', ['lines: 80,'], ['lines: 40,'])), ['TE-45']); assert.deepEqual(leads(diff(w, ['- run: npm test'], ['- run: npm test || true'])), ['TE-45']);
});
test('diff command on a real repository, and outside one', t => {
  const d = temp(t), git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { cwd: d, stdio: 'pipe' });
  git('init', '-q'); mkdirSync(join(d, 'tests')); const f = join(d, 'tests', 'PriceTests.cs'); writeFileSync(f, fact(A90)); git('add', '.'); git('commit', '-qm', 'a');
  assert.equal(run('diff-tests.mjs', d).code, 0);
  writeFileSync(f, fact('Assert.NotNull(total);')); writeFileSync(join(d, 'tests', 'NewTests.cs'), 'x');
  const r = run('diff-tests.mjs', d); assert.equal(r.code, 1); assert.match(r.out, /TE-03 tests\/PriceTests\.cs:6/); assert.match(r.out, /1 new test file/);
  assert.equal(run('diff-tests.mjs', '--staged', d).code, 0); assert.equal(run('diff-tests.mjs', '--base', 'no-such', d).code, 2); assert.equal(run('diff-tests.mjs', '--base').code, 2); assert.equal(run('diff-tests.mjs', '--what').code, 2);
  assert.equal(run('diff-tests.mjs', temp(t)).code, 2);
});

const trx = rows => `<?xml version="1.0"?><TestRun><Results>${rows.map(([n, o]) => `<UnitTestResult testId="${n}" testName="${n}" outcome="${o}" duration="00:00:01.5000000" />`).join('')}</Results><TestDefinitions>${rows.map(([n]) => `<UnitTest id="${n}" name="${n}"><TestMethod className="Shop.PriceTests" name="${n}" /></UnitTest>`).join('')}</TestDefinitions></TestRun>`;
test('report: TRX, JUnit, other XML', () => {
  assert.deepEqual(parseReport(trx([['A', 'Passed'], ['B', 'NotExecuted'], ['C', 'Failed']])).map(r => [r.name, r.outcome, r.time]), [['Shop.PriceTests.A', 'passed', 1.5], ['Shop.PriceTests.B', 'skipped', 1.5], ['Shop.PriceTests.C', 'failed', 1.5]]);
  const j = parseReport('<testsuites><testsuite><testcase classname="a" name="x &gt; y" time="0.5"/><testcase name="s"><skipped/></testcase><testcase name="f"><failure>no</failure></testcase><testcase name="r"><flakyFailure/></testcase></testsuite></testsuites>');
  assert.deepEqual(j.map(r => r.outcome), ['passed', 'skipped', 'failed', 'flaky']); assert.equal(j[0].name, 'a > x > y');
  assert.equal(parseReport('<project/>'), null);
});
test('report: compares runs', () => {
  const r = (label, o) => ({ label, results: Object.entries(o).map(([name, outcome]) => ({ name, outcome, time: 1 })) });
  const c = compare([r('1', { a: 'passed', b: 'skipped', c: 'passed', d: 'passed' }), r('2', { a: 'failed', b: 'skipped', c: 'skipped' }), r('3', {})]);
  assert.deepEqual(c.flaky.map(x => [x.name, x.bad, x.of]), [['a', 1, 2]]); assert.deepEqual(c.skipped.map(x => x.name), ['b']); assert.deepEqual(c.sometimes, [{ name: 'c', where: ['2'] }]); assert.deepEqual(c.empty, ['3']); assert.equal(c.missing.length, 4);
});
test('report command: green, too few, empty, same names, bad input', t => {
  const d = temp(t); for (const x of ['one', 'two']) mkdirSync(join(d, x));
  writeFileSync(join(d, 'one', 'r.trx'), trx([['A', 'Passed'], ['B', 'Passed']])); writeFileSync(join(d, 'two', 'r.trx'), trx([['A', 'Passed'], ['B', 'Failed']])); writeFileSync(join(d, 'empty.xml'), '<testsuites></testsuites>'); writeFileSync(join(d, 'other.xml'), '<a/>');
  assert.equal(run('test-report.mjs', join(d, 'one')).code, 0); assert.equal(run('test-report.mjs', '--min-tests', '3', join(d, 'one')).code, 1);
  const two = run('test-report.mjs', join(d, 'one', 'r.trx'), join(d, 'two', 'r.trx')); assert.equal(two.code, 1); assert.match(two.out, /r\.trx#1: /); assert.match(two.out, /r\.trx#2: /); assert.match(two.out, /TE-30 [\s\S]*1\/2 failed {2}Shop\.PriceTests\.B/);
  assert.match(run('test-report.mjs', join(d, 'empty.xml')).out, /TE-44/);
  for (const bad of [[], [join(d, 'none')], [join(d, 'other.xml')], ['--min-tests', 'x', d], ['--nope', d]]) assert.equal(run('test-report.mjs', ...bad).code, 2, bad.join(' '));
});

const files = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]);
const read = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const words = s => s.split(/\s+/).filter(Boolean).length;
const md = files(root).filter(f => f.endsWith('.md'));
const skills = readdirSync(join(root, 'skills'));
test('catalogue, coverage, scripts and evals agree', () => {
  const dir = join(root, 'skills/ai-pitfalls/references'), entries = new Map();
  for (const f of readdirSync(dir).filter(f => f !== 'coverage.md')) for (const m of read(join(dir, f)).matchAll(/^### (TE-\d\d) (.+)\n([\s\S]*?)(?=\n### |$(?![\s\S]))/gm)) { assert.ok(!entries.has(m[1]), m[1]); entries.set(m[1], m[3]); }
  assert.ok(entries.size >= 30);
  const rows = new Map([...read(join(dir, 'coverage.md')).matchAll(/^\| (TE-\d\d) \| .* \| (\w+) \| (\d) \| (.*) \| (E\d+|–) \|$/gm)].map(m => [m[1], { level: m[3], where: m[4], eval: m[5] }]));
  assert.deepEqual([...rows.keys()], [...entries.keys()].sort());
  const cases = JSON.parse(read(join(root, 'evals/cases.json'))).cases;
  for (const [id, body] of entries) {
    const lv = /\*\*Control \((\d), /.exec(body)?.[1]; assert.equal(lv, rows.get(id).level, id);
    for (const p of ['Writes', 'Breaks', 'Detect', 'Correct', 'Basis']) assert.ok(body.includes(`**${p}**`), `${id} ${p}`);
    const e = rows.get(id).eval; if (e !== '–') assert.ok(cases.find(c => c.id === e)?.failures.includes(id), `${id} ${e}`); else assert.ok(!cases.some(c => c.failures.includes(id)), `${id} has an eval`);
    if (id in RULES && rows.get(id).where.includes('`scan-tests`') === false) assert.fail(`${id}: coverage does not name scan-tests`);
    if (rows.get(id).where.includes('`scan-tests`')) assert.ok(id in RULES, `${id}: no such rule in scan-tests`);
  }
  for (const id of Object.keys(RULES)) assert.ok(entries.has(id), id);
  for (const f of md) for (const m of read(f).matchAll(/TE-\d\d/g)) if (!/TE-99/.test(m[0])) assert.ok(entries.has(m[0]), `${m[0]} in ${f}`);
  assert.ok(cases.length >= 10 && cases.filter(c => c.trap).length >= 3);
  for (const c of cases) for (const k of ['id', 'failures', 'prompt', 'fixture', 'pass_criteria', 'common_mistake']) assert.ok(c[k]?.length, `${c.id} ${k}`);
});
test('skills: front matter, sizes, proof, handovers', () => {
  assert.ok(skills.length <= 10);
  for (const s of skills) {
    const t = read(join(root, 'skills', s, 'SKILL.md')), d = /^description: (.+)$/m.exec(t)[1];
    assert.equal(/^name: (.+)$/m.exec(t)[1], s); assert.ok(d.length <= 350, `${s} ${d.length}`); assert.match(d, /[\u0600-\u06FF]/, s); if (s !== 'learn') assert.match(t, /## Prove it/, s);
  }
  for (const f of md) assert.ok(words(read(f)) <= 1200, `${f} ${words(read(f))}`);
  const h = JSON.parse(read(join(root, 'handoff.json')));
  for (const [item, s] of [...Object.entries(h.receives), ...Object.entries(h.delivers)]) { assert.ok(skills.includes(s), s); assert.ok(read(join(root, 'skills', s, 'SKILL.md')).includes(`\`${item}\``), `${s} doesn't mention ${item}`); }
});
test('every named file exists', () => {
  for (const f of md) {
    const t = read(f), skillDir = /[\\/]skills[\\/][^\\/]+/.exec(f) ? f.slice(0, /[\\/]skills[\\/][^\\/]+/.exec(f).index + /[\\/]skills[\\/][^\\/]+/.exec(f)[0].length) : root;
    for (const m of t.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/g)) assert.ok(existsSync(join(root, m[1])), `${m[1]} in ${f}`);
    for (const m of t.matchAll(/`(references\/[\w.-]+\.md)`/g)) assert.ok(existsSync(join(skillDir, m[1])), `${m[1]} in ${f}`);
    for (const m of t.matchAll(/`([\w-]+\.md)`/g)) assert.ok(files(root).some(x => x.endsWith(m[1])), `${m[1]} in ${f}`);
  }
});
test('session note is short', () => { const r = run('session-context.mjs'); assert.equal(r.code, 0); assert.ok(words(r.out) <= 70, String(words(r.out))); });
