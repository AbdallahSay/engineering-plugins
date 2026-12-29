import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyse, checkConfig } from '../scripts/depmap.mjs';
import { audit } from '../scripts/audit-types.mjs';
import { pairs, parseLog } from '../scripts/coupling.mjs';
import { builtServices, inspect, unsourced } from '../scripts/gate.mjs';
import { moduleMapper, parseJsonc, scrub, tsImports, parseCs } from '../scripts/lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (script, ...a) => spawnSync(process.execPath, [join(root, 'scripts', script), ...a], { encoding: 'utf8' });
const tree = (files, fn) => {
  const d = mkdtempSync(join(tmpdir(), 'arch test-'));
  try { for (const [f, c] of Object.entries(files)) { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), c); } return fn(d); }
  finally { rmSync(d, { recursive: true, force: true }); }
};
const proj = (refs = [], extra = '') => `<Project Sdk="Microsoft.NET.Sdk"><ItemGroup>${refs.map(r => `<ProjectReference Include="..\\${r}\\${r}.csproj" />`).join('')}${extra}</ItemGroup></Project>`;
const ids = r => r.findings.map(f => f.id);

const dotnet = {
  'src/Shop.Domain/Shop.Domain.csproj': proj(),
  'src/Shop.Domain/Order.cs': 'namespace Shop.Domain;\npublic class Order {}',
  'src/Shop.Infra/Shop.Infra.csproj': proj(['Shop.Domain']),
  'src/Shop.Infra/Db.cs': 'using Microsoft.EntityFrameworkCore;\nusing Shop.Domain;\nnamespace Shop.Infra;\npublic class Db { Order o; }',
  'src/Shop.Api/Shop.Api.csproj': proj(['Shop.Infra']),
  'src/Shop.Api/P.cs': 'using Shop.Infra;\nnamespace Shop.Api;\n// using Shop.Fake;\npublic class P { Db d; string s = "using Shop.Nope;"; }',
  'tests/Shop.Tests/Shop.Tests.csproj': '<Project><ItemGroup><PackageReference Include="xunit.v3" /></ItemGroup></Project>',
  'tests/Shop.Tests/T.cs': 'using Shop.Api;\nnamespace Shop.Tests;\npublic class T { P p; }',
};
test('depmap: .NET projects, no false findings, tests left out', () => tree(dotnet, d => {
  const r = analyse(d, null);
  assert.deepEqual(r.modules.map(m => m.name), ['Shop.Api', 'Shop.Domain', 'Shop.Infra']);
  assert.deepEqual(r.links.map(l => `${l.from}>${l.to}`).sort(), ['Shop.Api>Shop.Infra', 'Shop.Infra>Shop.Domain']);
  assert.deepEqual(r.findings, []);
  assert.equal(analyse(d, null, { includeTests: true }).modules.length, 4);
}));
test('depmap: rules, packages, undeclared transitive use', () => tree({ ...dotnet, 'src/Shop.Api/Q.cs': 'namespace Shop.Api;\npublic class Q { Shop.Domain.Order o; }' }, d => {
  const r = analyse(d, { modules: { Domain: 'src/Shop.Domain', Infra: 'src/Shop.Infra', Api: './src/Shop.Api/' }, rules: [{ from: 'Api', deny: ['Domain'], why: 'use contracts' }], packages: [{ from: 'Infra', deny: ['Microsoft.EntityFrameworkCore*'] }] });
  assert.deepEqual(ids(r).sort(), ['PACKAGE', 'RULE']);
  assert.match(r.findings.find(f => f.id === 'RULE').text, /Q\.cs:2 .*use contracts/);
  assert.ok(r.notes.some(n => /undeclared project use Shop\.Api -> Shop\.Domain/.test(n)));
}));
test('depmap: folders in one project, cycle, parent namespace without using, private parts', () => tree({
  'App/App.csproj': proj(),
  'App/Orders/Contracts/IOrders.cs': 'namespace App.Orders.Contracts;\npublic interface IOrders {}',
  'App/Orders/Order.cs': 'using App.Catalog;\nnamespace App.Orders;\nclass Order { Item i; }',
  'App/Catalog/Item.cs': 'namespace App.Catalog\n{\n  class Item { App.Orders.Contracts.IOrders o; }\n}',
  'App/Shared/Clock.cs': 'namespace App;\nclass Clock {}',
  'App/Catalog/Uses.cs': 'namespace App.Catalog;\nclass Uses { Clock c; }',
}, d => {
  const config = { modules: { '*': 'App/*' }, public: { Orders: 'App/Orders/Contracts', Catalog: 'App/Catalog/Contracts' } };
  const r = analyse(d, config);
  assert.ok(r.links.some(l => l.from === 'Catalog' && l.to === 'Shared'), 'parent namespace');
  assert.deepEqual(ids(r).sort(), ['CYCLE', 'PRIVATE']);
  assert.match(r.findings.find(f => f.id === 'PRIVATE').text, /Orders reaches inside Catalog: App\/Orders\/Order\.cs:1/);
  assert.equal(ids(analyse(d, { ...config, cycles: false })).includes('CYCLE'), false);
}));
const ng = {
  'web/package.json': '{"name":"web"}',
  'web/tsconfig.json': '{ // comment\n "compilerOptions": { "baseUrl": "./", "paths": { "@app/*": ["src/app/*"], }, }, }',
  'web/src/app/app.routes.ts': "export const r = [{ loadComponent: () => import('./features/a/a') }];",
  'web/src/app/features/a/a.ts': "import { b } from '@app/features/b/b';\nimport type { T } from '../b/t';\nimport { Component } from '@angular/core';\nexport const a = b;",
  'web/src/app/features/a/a.spec.ts': "import { x } from '../c/c';",
  'web/src/app/features/b/b.ts': "// import '../a/a'\nconst re = /['\"`]/;\nexport const b = 1;",
  'web/src/app/features/b/t.ts': 'export interface T {}',
};
test('depmap: TypeScript aliases, lazy and type imports, features may not import each other', () => tree(ng, d => {
  assert.ok(analyse(d, null).links.some(l => l.from === 'web:features/a' && l.to === 'web:features/b'));
  const r = analyse(d, { modules: { app: 'web/src/app', 'feature:*': 'web/src/app/features/*' }, rules: [{ from: 'feature:*', deny: ['feature:*', 'app'] }], packages: [{ from: 'feature:b', deny: ['@angular/*'] }] });
  assert.equal(r.findings.length, 2); assert.ok(r.findings.every(f => f.id === 'RULE'));
  assert.ok(r.links.some(l => l.from === 'app' && l.to === 'feature:a'));
}));
test('depmap: rules that check nothing are reported', () => tree(ng, d => {
  const r = analyse(d, { modules: { app: 'web/src/app', gone: 'web/src/nope' }, rules: [{ from: 'Domian', deny: ['app'] }, { from: 'app', deny: ['Infra'] }] });
  assert.match(r.notes.join('\n'), /matches no file: gone[\s\S]*"Domian" matches no module[\s\S]*"Infra" in the rule/);
  for (const bad of [{}, { modules: {} }, { modules: { a: 'x' }, rule: [] }, { modules: { a: 'x' }, rules: [{ from: 'a' }] }]) assert.throws(() => checkConfig(bad));
  assert.throws(() => moduleMapper({ 'a*': 'x' })); assert.throws(() => moduleMapper({ '*': '*/x/*' }));
}));
test('depmap: command line, baseline, bad input', () => tree({ ...ng, 'r.json': '{"modules":{"feature:*":"web/src/app/features/*"},"rules":[{"from":"feature:*","deny":["feature:*"]}]}' }, d => {
  const rules = ['--rules', join(d, 'r.json')], first = run('depmap.mjs', d, ...rules);
  assert.equal(first.status, 1, first.stderr); assert.match(first.stdout, /AR-13 RULE feature:a must not use feature:b/);
  writeFileSync(join(d, 'known.txt'), `# accepted\n${run('depmap.mjs', d, ...rules, '--keys').stdout}\nRULE old -> gone x -> y\n`);
  const second = run('depmap.mjs', d, ...rules, '--baseline', join(d, 'known.txt'));
  assert.equal(second.status, 0); assert.match(second.stdout, /0 new, 2 known[\s\S]*FIXED .*RULE old/);
  assert.match(run('depmap.mjs', d, '--mermaid').stdout, /^graph TD/);
  assert.equal(JSON.parse(run('depmap.mjs', d, '--json').stdout).files, 4);
  for (const a of [[], [join(d, 'missing')], [d, '--nope'], [d, '--rules', join(d, 'none.json')], [join(d, 'web/src/app/features/b/t.ts')]]) assert.equal(run('depmap.mjs', ...a).status, 2, a.join(' '));
}));
test('parsers', () => {
  assert.deepEqual(tsImports("import a, { b } from 'x';\nimport 'y';\nexport * from './z';\nimport type { T } from 't';\nimport type from 'u';\nconst s = \"import q from 'no'\";\n/* import n from 'no' */").map(i => `${i.spec}:${i.kind}`).slice(0, 5), ['x:static', 'y:static', './z:static', 't:type', 'u:static']);
  const cs = parseCs('global using static A.B;\nusing X = A.C.D;\nnamespace N.M;\npublic sealed record R(int A);\n// class No {}\nvar s = """\nclass No2 {}\n""";\nusing var f = Open();');
  assert.deepEqual(cs.usings.map(u => u.ns), ['A.B', 'A.C.D']); assert.deepEqual(cs.types.map(t => `${t.ns}.${t.name}`), ['N.M.R']);
  assert.equal(scrub('a // x\nb').split('\n').length, 2);
  assert.deepEqual(parseJsonc('{"a":"http://x", /* c */ "b":[1,],}'), { a: 'http://x', b: [1] });
});
test('audit: unwired, single implementation, repeated names', () => tree({
  'A/A.csproj': proj(),
  'A/x.cs': `namespace A;
public class Cleanup : BackgroundService {}
public class Used {}
public interface IClock {}
public sealed class Clock : IClock { public Clock() {} }
public interface ITwo {} public class One : ITwo {} public class Two : ITwo {}
public class HomeController : ControllerBase { Used u; IClock c; One a; Two b; }
public class Orphan { public Orphan() {} }
public static class Ext { public static void MapGhost(this object app) {} public static void MapReal(this object app) {} }`,
  'A/p.cs': 'namespace A;\nclass Program { void Main() { app.MapReal(); services.Add<IClock, Clock>(); } static string Slug(string s) => s; }',
  'A/B/y.cs': 'namespace A.B;\npublic record Used(int X);\nclass K { static string Slug(string s) { return s; } }',
  'w/package.json': '{}', 'w/src/m.ts': "import { used } from './n';\nused();", 'w/src/n.ts': 'export function used() {}\nexport function lost() {}\nexport const local = 1; console.log(local);',
}, d => {
  const r = audit(d), has = (id, re) => r.leads.some(l => l.id === id && re.test(l.text));
  assert.ok(has('UNWIRED', /Cleanup.*AddHostedService/)); assert.ok(has('UNWIRED', /Orphan/)); assert.ok(has('UNWIRED', /MapGhost/)); assert.ok(has('UNWIRED', /function lost/));
  assert.ok(!has('UNWIRED', /MapReal|HomeController|class Clock|Ext |local|used /));
  assert.ok(has('ONE_IMPL', /IClock has one implementation, Clock/)); assert.ok(!has('ONE_IMPL', /ITwo/));
  assert.ok(has('SAME_NAME', /^Used /)); assert.ok(has('SAME_HELPER', /^Slug /));
  assert.equal(run('audit-types.mjs', d).status, 1); assert.equal(run('audit-types.mjs', d, '--only', 'NOPE').status, 2); assert.equal(run('audit-types.mjs').status, 2);
}));
test('audit: each trap is caught and its good form is left alone', () => {
  const only = (files, id) => tree(files, d => audit(d).leads.filter(l => l.id === id).map(l => `${l.failure} ${l.text}`));
  const cs = body => ({ 'A/A.csproj': proj(), 'A/a.cs': `namespace A;\n${body}` });
  const hit = (id, no, files, re) => { const r = only(files, id); assert.equal(r.length, 1, `${id}: ${r}`); assert.match(r[0], re); assert.ok(r[0].startsWith(no)); };
  const quiet = (id, files) => assert.deepEqual(only(files, id), []);
  hit('GENERIC_REPO', 'AR-03', cs('class Db : DbContext {} interface IRepository<T> {}'), /IRepository/);
  quiet('GENERIC_REPO', cs('class Db : DbContext {} interface IOrderStore {}')); quiet('GENERIC_REPO', cs('interface IRepository<T> {}'));
  hit('HIDDEN_CTRL', 'AR-18', cs('internal sealed class XController(IFoo f) : ControllerBase {}'), /XController is internal/);
  quiet('HIDDEN_CTRL', cs('public class XController : ControllerBase {} internal class Y : Z {}'));
  hit('TWO_SAVES', 'AR-14', cs('class S { async Task Go() { await orders.SaveChangesAsync(ct); await stock.SaveChangesAsync(ct); } }'), /orders is already committed when stock fails/);
  quiet('TWO_SAVES', cs('class S { async Task Go() { await db.SaveChangesAsync(); await db.SaveChangesAsync(); }\n public void B() { x.SaveChanges(); }\n public void C() { y.SaveChanges(); } }'));
  quiet('TWO_SAVES', cs('class S { void Go() { using var t = a.Database.BeginTransaction(); a.SaveChanges(); b.SaveChanges(); } }'));
  hit('SUPPRESSED', 'AR-25', { 'A/A.csproj': proj([], '<InternalsVisibleTo Include="Billing" />'), 'A/a.cs': 'class A {}' }, /Billing/);
  hit('SUPPRESSED', 'AR-25', { 'a.ts': "// eslint-disable-next-line boundaries/element-types\nimport x from './b';" }, /import rule/);
  quiet('SUPPRESSED', { 'A/A.csproj': proj([], '<InternalsVisibleTo Include="A.Tests" />'), 'A/a.cs': 'class A {}', 'a.ts': '// eslint-disable-next-line no-console\n' });
  hit('LICENCE', 'AR-37', { 'Directory.Packages.props': '<Project><ItemGroup><PackageVersion Include="MediatR" Version="13.0.0" /></ItemGroup></Project>', 'a.ts': '' }, /MediatR 13/);
  quiet('LICENCE', { 'A/A.csproj': proj([], '<PackageReference Include="MediatR" Version="12.5.0" /><PackageReference Include="Serilog" Version="99.0.0" />'), 'A/a.cs': '' });
});
test('coupling: numbers, renames, noise, real repository', () => {
  const { list } = pairs([['a', 'b'], ['a', 'b'], ['a', 'c'], ['b', 'a']], 2, 30);
  assert.deepEqual(list, [{ a: 'a', b: 'b', shared: 3, degree: 86 }]);
  const log = parseLog('\x01h2\x022026-01-02\n\0' + '1\t1\t\0old.ts\0new.ts\0' + '\x01h1\x022026-01-01\n\0' + '3\t0\told.ts\0-\t-\tb.png\0');
  assert.deepEqual(log.map(c => c.files), [['new.ts'], ['new.ts', 'b.png']]);
  tree({ 'src/a/x.ts': '1', 'src/b/y z.ts': '1' }, d => {
    assert.equal(run('coupling.mjs', d).status, 2);
    const git = (...a) => execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { stdio: 'pipe' });
    git('init', '-q');
    for (let i = 0; i < 6; i++) { writeFileSync(join(d, 'src/a/x.ts'), `${i}`); writeFileSync(join(d, 'src/b/y z.ts'), `${i}`); git('add', '.'); git('commit', '-qm', 'c'); }
    const r = run('coupling.mjs', d, '--depth', '2'); assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /src\/a \+ src\/b {3}6 {3}100%[\s\S]*src\/a\/x\.ts \+ src\/b\/y z\.ts {3}6 {3}100%/);
    assert.equal(run('coupling.mjs', d, '--min-shared', 'x').status, 2);
  });
});
test('depmap: an invariant whose data lies in two modules', () => {
  const files = { 'Booking/Room.cs': 'namespace Booking; class Room {}', 'Calendar/Slot.cs': 'namespace Calendar; class Slot {}' };
  const go = (data, f = files) => tree(f, d => analyse(d, checkConfig({ modules: { Booking: 'Booking', Calendar: 'Calendar' }, invariants: [{ never: 'A room is never booked twice', data }] })));
  const bad = go(['Booking/Room.cs', 'Calendar/Slot.cs']); assert.deepEqual(ids(bad), ['SPLIT']); assert.match(bad.findings[0].text, /Booking \(Booking\/Room\.cs\) and Calendar/);
  const good = go(['Booking']); assert.deepEqual(ids(good), []); assert.deepEqual(good.notes, []);
  assert.ok(go(['Booking', 'Gone/X.cs']).notes.some(n => /AR-21 invariant .* Gone\/X\.cs matches no file/.test(n)));
  for (const bad of [{ invariants: [{ never: 'x' }] }, { frozen: [{}] }]) assert.throws(() => checkConfig({ modules: { a: 'x' }, ...bad }));
});
test('gate: each step that needs a decision is caught, and its good form is left alone', () => {
  const code = (p, n) => Array.from({ length: n }, (_, i) => `  void ${p}${i}() { Do${p}(${i}); }`).join('\n');
  const base = { 'src/Shop/Old.cs': `class Old {\n${code('Keep', 80)}\n}`, 'src/Api/Contract.cs': 'class Contract {}', 'docs/decisions/0001.md': '# 1\nStatus: accepted\nOne host.\n', 'compose.yaml': 'services:\n  web:\n    build: .\n', 'architecture.json': '{ "modules": { "a": "src" }, "frozen": [{ "path": "src/Api", "why": "partners use it" }] }', 'tests/OldTests.cs': 'class OldTests {}' };
  const change = (files, opts = {}, remove = []) => tree(base, d => {
    const git = (...a) => execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', '-c', 'core.hooksPath=/dev/null', ...a], { stdio: 'pipe' });
    git('init', '-q', '-b', 'main'); git('add', '.'); git('commit', '-qm', 'base');
    for (const f of remove) rmSync(join(d, f));
    for (const [f, c] of Object.entries(files)) { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), c); }
    if (opts.commit) { git('checkout', '-qb', 'work'); git('add', '.'); git('commit', '-qm', 'work'); }
    return inspect(d, 'main', opts);
  });
  const is = (r, ...want) => assert.deepEqual(r.findings.map(f => `${f.failure} ${f.item}`).sort(), want.sort(), JSON.stringify(r.findings));
  is(change({ 'src/Shop/New.cs': 'class New {}' }));
  // AR-04
  const web = '<Project Sdk="Microsoft.NET.Sdk.Web" />', yes = 'Status: accepted\nNotify runs alone.\n';
  is(change({ 'src/Notify/Notify.csproj': web, 'src/Notify/Dockerfile': 'FROM x' }), 'AR-04 Notify', 'AR-04 src/Notify');
  is(change({ 'src/Notify/Notify.csproj': web }, { commit: true }), 'AR-04 Notify');
  const ok = change({ 'src/Notify/Notify.csproj': web, 'docs/decisions/0002.md': yes }); is(ok); assert.match(ok.notes[0], /0002\.md accepts "Notify" and was changed together/);
  is(change({ 'src/Notify/Notify.csproj': web, 'docs/decisions/0002.md': yes.replace('accepted', 'proposed') }), 'AR-04 Notify');
  is(change({ 'src/Lib/Lib.csproj': proj(), 'tests/Web.Tests/Web.Tests.csproj': web }));
  is(change({ 'compose.yaml': 'services:\n  web:\n    build: .\n  mail:\n    build:\n      context: mail\n  db:\n    image: postgres\n' }), 'AR-04 mail');
  is(change({ 'deploy/a.yaml': 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: mail\n' }), 'AR-04 mail');
  assert.deepEqual(builtServices('volumes:\n  x:\nservices:\n  # note\n  "a":\n    build: .\n  b:\n    image: y\nnetworks:\n  n:\n    build: 1\n'), ['a']);
  // AR-05: rewritten in place and by a new file; moved code, a split and plain deletion are fine
  is(change({ 'src/Shop/Old.cs': `class Old {\n${code('Fresh', 50)}\n}` }), 'AR-05 src/Shop/Old.cs');
  const re = change({ 'src/Shop/Better.cs': `class Better {\n${code('Fresh', 50)}\n}`, 'tests/OldTests.cs': 'class OldTests { int x; }' }, {}, ['src/Shop/Old.cs']); is(re, 'AR-05 src/Shop/Old.cs'); assert.match(re.findings[0].text, /1 existing test file/);
  is(change({ 'src/Shop/A.cs': `class A {\n${code('Keep', 40)}\n}`, 'src/Shop/B.cs': `class B {\n${code('Keep', 80).split('\n').slice(40).join('\n')}\n}` }, {}, ['src/Shop/Old.cs']));
  is(change({}, {}, ['src/Shop/Old.cs']));
  is(change({ 'src/Shop/Old.cs': `class Old {\n${code('Fresh', 50)}\n}`, 'docs/decisions/0002.md': 'Status: accepted\nReplace src/Shop/Old.cs.\n' }));
  // AR-41, also when the entry is removed in the same step
  is(change({ 'src/Api/Contract.cs': 'class Contract { int x; }' }), 'AR-41 src/Api/Contract.cs');
  is(change({ 'src/Api/Contract.cs': 'class Contract { int x; }', 'architecture.json': '{ "modules": { "a": "src" } }' }), 'AR-41 src/Api/Contract.cs');
  // AR-34
  is(change({ 'src/Shop/New.cs': 'class New {}', 'README.md': 'x' }, { only: 'src/Shop' }), 'AR-34 README.md');
  // AR-40
  is(change({ 'docs/decisions/0002.md': 'Status: proposed\nWe expect 100,000 users.\nMeasured 40 ms (source: load test of 2 May).\nVersion 10 of the SDK.\n```\n5 users\n```\n' }), 'AR-40 docs/decisions/0002.md:2');
  for (const l of ['Assumption: 3 teams', 'In 20 commits, from `git log`', 'See https://example.com for 5%', 'Decision 0004, 2026-05-12', 'محتاج 500 مستخدم (افتراض)']) assert.ok(!unsourced(l), l);
  for (const l of ['three to 5 teams', 'about 40% of requests', 'عندنا 500 مستخدم']) assert.ok(unsourced(l), l);
  tree(base, d => { assert.equal(run('gate.mjs', d, '--base', 'main').status, 2); assert.equal(run('gate.mjs', d).status, 2); });
});
test('help works everywhere', () => { for (const s of ['depmap.mjs', 'coupling.mjs', 'audit-types.mjs', 'gate.mjs']) { const r = run(s, '--help'); assert.equal(r.status, 0); assert.match(r.stdout, /usage:/); } });

test('hook, skills, references and evals fit together', () => {
  const text = execFileSync(process.execPath, [join(root, 'scripts/session-context.mjs')], { encoding: 'utf8' });
  assert.ok(text.trim().split(/\s+/).length <= 70);
  const skills = readdirSync(join(root, 'skills')), linked = new Set();
  assert.ok(skills.length <= 10);
  for (const s of skills) {
    assert.match(text, new RegExp(`\\b${s}\\b`));
    const md = readFileSync(join(root, 'skills', s, 'SKILL.md'), 'utf8').replace(/\r/g, '');
    const desc = new RegExp(`^---\\nname: ${s}\\ndescription: (.+)\\n`).exec(md)?.[1];
    assert.ok(desc && desc.length <= 350 && desc.length > 80, `${s}: ${desc?.length}`);
    if (s !== 'learn') assert.match(md, /\n## Prove it\n/, s);
    for (const [ref] of md.matchAll(/references\/[\w-]+\.md/g)) { assert.ok(existsSync(join(root, 'skills', s, ref)), `${s}/${ref}`); linked.add(`${s}/${ref}`); }
    for (const [ref] of md.matchAll(/scripts\/[\w-]+\.mjs/g)) assert.ok(existsSync(join(root, ref)), ref);
    for (const f of existsSync(join(root, 'skills', s, 'references')) ? readdirSync(join(root, 'skills', s, 'references')) : []) assert.ok(linked.has(`${s}/references/${f}`), `${s}/${f} is linked from nowhere`);
  }
  const cases = JSON.parse(readFileSync(join(root, 'evals/cases.json'), 'utf8')).cases;
  assert.equal(cases.length, 11);
  for (const c of cases) for (const k of ['id', 'prompt', 'fixture', 'failures', 'pass_criteria', 'common_mistake']) assert.ok(c[k]?.length, `${c.id} ${k}`);
});
test('the documented rules file is valid', () => {
  const md = readFileSync(join(root, 'skills/enforce/references/rules-file.md'), 'utf8');
  for (const m of md.matchAll(/```json\n([\s\S]*?)```/g)) { const c = checkConfig(parseJsonc(m[1])); moduleMapper(c.modules); }
});
test('every failure has an entry, a control and a row in the coverage table', () => {
  const dir = join(root, 'skills/ai-pitfalls/references'), read = f => readFileSync(join(dir, f), 'utf8').replace(/\r/g, '');
  const entries = readdirSync(dir).filter(f => f !== 'coverage.md').flatMap(f => read(f).split(/\n(?=### AR-)/).slice(1).map(t => ({ id: t.slice(4, 9), t })));
  const rows = new Map(read('coverage.md').split('\n').filter(l => /^\| AR-\d\d /.test(l)).map(l => [l.slice(2, 7), l]));
  const ids = entries.map(e => e.id); assert.equal(new Set(ids).size, ids.length); assert.ok(ids.length >= 30);
  assert.deepEqual([...rows.keys()].sort(), [...ids].sort());
  for (const e of entries) { const level = /\*\*Control \((\d)\)\.\*\*/.exec(e.t)?.[1]; assert.ok(level, e.id); assert.match(e.t, /\*\*(?:Documented|Tested|Judgement)\b/, e.id); assert.equal(rows.get(e.id).split('|')[4].trim(), level, e.id); if (level === '4') assert.match(e.t, /Nothing stronger/, e.id); }
  const known = new Set(ids), cases = JSON.parse(readFileSync(join(root, 'evals/cases.json'), 'utf8')).cases;
  for (const c of cases) for (const f of c.failures) { assert.ok(known.has(f), f); assert.match(rows.get(f), new RegExp(`\\b${c.id}\\b`), `${f} row must name ${c.id}`); }
  for (const s of ['depmap.mjs', 'audit-types.mjs', 'gate.mjs']) for (const [n] of readFileSync(join(root, 'scripts', s), 'utf8').matchAll(/AR-\d\d/g)) assert.ok(known.has(n), n);
  for (const s of readdirSync(join(root, 'skills'))) for (const [n] of readFileSync(join(root, 'skills', s, 'SKILL.md'), 'utf8').matchAll(/AR-\d\d/g)) assert.ok(known.has(n), `${s} ${n}`);
});
