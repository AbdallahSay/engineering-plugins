import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan, RULES } from '../scripts/scan-backend.mjs';
import { check } from '../scripts/check-wiring.mjs';
import { diff } from '../scripts/openapi-diff.mjs';
import { inspect } from '../scripts/check-diff.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const ids = (s, lang = 'cs') => scan(s, lang).map(h => h.id);
const run = (script, args, opts = {}) => spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { encoding: 'utf8', ...opts });
const temp = f => { const d = mkdtempSync(join(tmpdir(), 'backend plugin ')); try { return f(d); } finally { rmSync(d, { recursive: true, force: true }); } };

// Every rule: [language, bad code that must be reported, good code that must stay quiet]
const CASES = {
  SYNC_OVER_ASYNC: ['cs', ['var x = LoadAsync(id).Result;', 'LoadAsync().Wait();', 'c.GetAsync(u).GetAwaiter().GetResult();'], ['var x = await LoadAsync(id);', 'return validation.Result;', 'context.Result = new OkResult();', 'task.Result = 1;']],
  ASYNC_VOID: ['cs', ['public async void Send(int id) { }'], ['public async Task Send(int id) { }', 'private async void OnClick(object sender, EventArgs e) { }']],
  ASYNC_LAMBDA_LOST: ['cs', ['Parallel.ForEach(items, async i => await Save(i));', 'items.ForEach(async i => await Save(i));'], ['await Parallel.ForEachAsync(items, async (i, ct) => await Save(i, ct));']],
  HTTPCLIENT_PER_CALL: ['cs', ['using var c = new HttpClient();'], ['private static readonly HttpClient Client = new HttpClient(handler);', 'factory.CreateClient("x");']],
  CATCH_EMPTY: ['cs', ['try { A(); } catch { }', 'try { A(); } catch (Exception) { /* ignore */ }'], ['try { A(); } catch (OperationCanceledException) when (t.IsCancellationRequested) { }', 'try { A(); } catch (FormatException) { }', 'try { A(); } catch (Exception e) { log.LogError(e, "x"); }']],
  CATCH_TODO: ['js', ['try { go(); } catch (e) { // TODO handle\n log.error(e); }'], ['try { go(); } catch (e) { log.error(e); }\n// TODO other', 'try { go(); /* TODO faster */ } catch (e) { log.error(e); }']],
  CATCH_FALLBACK: ['cs', ['try { return A(); } catch (Exception) { return null; }', 'try { return A(); } catch { return []; }', 'try { A(); } catch (Exception e) { return false; }'], ['try { return A(); } catch (Exception e) { log.LogError(e, "x"); return null; }', 'try { return P(); } catch (FormatException) { return null; }']],
  THROW_EX: ['cs', ['try { A(); } catch (Exception ex) { log.LogError(ex, "x"); throw ex; }'], ['try { A(); } catch (Exception ex) { log.LogError(ex, "x"); throw; }']],
  LOOP_ENDS_ON_TIMEOUT: ['cs', ['class W : BackgroundService { void X() { try { A(); } catch (OperationCanceledException) { } } }'], ['class W : BackgroundService { void X() { try { A(); } catch (OperationCanceledException) when (stop.IsCancellationRequested) { } } }', 'class S { void X() { try { A(); } catch (OperationCanceledException) { } } }']],
  LOCAL_TIME: ['cs', ['var t = DateTime.Now;', 'DateTimeOffset.Now'], ['var t = DateTime.UtcNow;', '// DateTime.Now', 'time.GetUtcNow()']],
  FIRE_AND_FORGET: ['cs', ['_ = Task.Run(() => Send());', '_ = SendAsync(x);', 'x();\nTask.Run(() => A());'], ['await Task.Run(() => Hash(x));', 'await SendAsync(x);']],
  NO_TOKEN: ['cs', ['await db.SaveChangesAsync();'], ['await db.SaveChangesAsync(ct);', 'await db.SaveChangesAsync(CancellationToken.None);']],
  LIST_WITHOUT_LIMIT: ['cs', ['return await db.Items.Where(x => x.On).ToListAsync(ct);'], ['return await db.Items.OrderBy(x => x.Id).Take(50).ToListAsync(ct);', 'await db.Items.Where(x => ids.Contains(x.Id)).ToListAsync(ct);']],
  LOG_TEMPLATE: ['cs', ['log.LogInformation($"order {id}");', 'log.LogError(ex, $"order {id}");', 'log.LogInformation("order " + id);'], ['log.LogInformation("order {OrderId}", id);']],
  LOG_MESSAGE_ONLY: ['cs', ['log.LogError("failed {M}", ex.Message);'], ['log.LogError(ex, "failed");']],
  ERROR_TEXT_TO_CLIENT: ['cs', ['return Results.Problem(ex.Message);', 'return BadRequest(new { error = e.ToString() });'], ['return Results.Problem(title: "Not possible");']],
  TRANSACTION_SCOPE: ['cs', ['using var t = new TransactionScope();'], ['using var t = new TransactionScope(TransactionScopeAsyncFlowOption.Enabled);']],
  REMOTE_CALL_IN_TRANSACTION: ['cs', ['await using var tx = await db.Database.BeginTransactionAsync(ct); await http.PostAsJsonAsync("x", o, ct); await tx.CommitAsync(ct);'], ['await using var tx = await db.Database.BeginTransactionAsync(ct); await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); await http.PostAsJsonAsync("x", o, ct);']],
  UNBOUNDED_QUEUE: ['cs', ['Channel.CreateUnbounded<int>()'], ['Channel.CreateBounded<int>(100)']],
  DROPPING_QUEUE: ['cs', ['FullMode = BoundedChannelFullMode.DropOldest'], ['FullMode = BoundedChannelFullMode.Wait']],
  STATIC_STATE: ['cs', ['private static readonly ConcurrentDictionary<string, Menu> Cache = new();', 'static Dictionary<int, string> C = new Dictionary<int, string>();'], ['private static readonly Dictionary<string, int> Codes = new() { ["a"] = 1 };', 'private readonly Dictionary<string, int> local = new();']],
  SECOND_CONTAINER: ['cs', ['var p = services.BuildServiceProvider();'], ['var app = builder.Build();']],
  THREAD_SLEEP: ['cs', ['Thread.Sleep(100);'], ['await Task.Delay(100, ct);']],
  TRANSACTION_WITH_RETRY: ['cs', ['o.UseSqlServer(cs, s => s.EnableRetryOnFailure()); db.Database.BeginTransactionAsync(ct);'], ['s.EnableRetryOnFailure(); var st = db.Database.CreateExecutionStrategy(); db.Database.BeginTransactionAsync(ct);', 'db.Database.BeginTransactionAsync(ct);']],
  PARALLEL_CONTEXT: ['cs', ['await Task.WhenAll(db.Items.CountAsync(ct), db.Orders.CountAsync(ct));', 'await Task.WhenAll(ids.Select(i => db.Items.FindAsync(i)));'], ['await Task.WhenAll(a.GetAsync(ct), b.GetAsync(ct));']],
  LOCAL_LOCK: ['cs', ['private static readonly SemaphoreSlim Gate = new(1, 1);'], ['private readonly SemaphoreSlim gate = new(1, 1);']],
  OUTDATED_API: ['cs', ['app.MapGet("/", F).WithOpenApi();', 'o.KnownNetworks.Clear();', 'Policy.Handle<HttpRequestException>()', '.AddPolicyHandler(p)'], ['o.KnownIPNetworks.Add(n);', 'options.AddPolicy("Owner", p => p.RequireRole("Owner"));']],
  PROMISE_CATCH_EMPTY: ['js', ['send().catch(() => {});'], ['send().catch(e => log.error(e));']],
  FOREACH_ASYNC: ['js', ['items.forEach(async i => { await save(i); });'], ['for (const i of items) await save(i);']],
  PROMISE_ASYNC_EXECUTOR: ['js', ['new Promise(async (r) => { r(await a()); })'], ['new Promise((r) => setTimeout(r, 5))']],
  FETCH_WITHOUT_TIMEOUT: ['js', ['await fetch(url, { method: "POST" });'], ['await fetch(url, { signal: AbortSignal.timeout(5000) });', 'await fetch(url, { ...options });', 'client.fetch(x)']],
  CONTINUE_AFTER_CRASH: ['js', ["process.on('uncaughtException', e => { log.error(e); });"], ["process.on('uncaughtException', e => { log.error(e); process.exit(1); });"]],
  BLOCKING_CRYPTO: ['js', ['const h = scryptSync(p, s, 64);'], ['const h = await scrypt(p, s, 64);']],
  REQUEST_WITHOUT_TIMEOUT: ['py', ['r = requests.get(url)'], ['r = requests.get(url, timeout=5)', '# requests.get(url)']],
  EXCEPT_PASS: ['py', ['try:\n    a()\nexcept Exception: pass'], ['try:\n    a()\nexcept KeyError:\n    log.warning("x")']],
  TASK_NOT_KEPT: ['py', ['    asyncio.create_task(send())'], ['    t = asyncio.create_task(send())']],
  SLEEP_IN_ASYNC: ['py', ['async def a():\n    x = 1\n    time.sleep(1)\n'], ['async def a():\n    await asyncio.sleep(1)\n\ndef b():\n    time.sleep(1)\n']],
  NAIVE_TIME: ['py', ['datetime.utcnow()', 'datetime.now()'], ['datetime.now(timezone.utc)']],
  GO_DEFAULT_CLIENT: ['go', ['resp, err := http.Get(url)', 'c := &http.Client{}'], ['c := &http.Client{Timeout: 5 * time.Second}']],
};
test('scan: every rule reports its bad form and leaves the good form alone', () => {
  assert.deepEqual(Object.keys(CASES).sort(), RULES.map(r => r[1]).sort());
  for (const [id, [lang, bad, good]] of Object.entries(CASES)) {
    for (const s of bad) assert.ok(ids(s, lang).includes(id), `${id} missed: ${s}`);
    for (const s of good) assert.ok(!ids(s, lang).includes(id), `${id} false alarm: ${s}`);
  }
});
test('scan: comments and strings do not shift lines or fire', () => {
  assert.deepEqual(scan('/* DateTime.Now\n */ var u = "http://x"; // DateTime.Now\nvar t = DateTime.Now;', 'cs').map(h => [h.id, h.line]), [['LOCAL_TIME', 3]]);
  assert.deepEqual(ids('var s = """\n{ "a": 1 }\n"""; var ok = 1;'), []);
});
test('scan: command line', () => temp(d => {
  mkdirSync(join(d, 'node_modules')); mkdirSync(join(d, 'src')); mkdirSync(join(d, 'tests'));
  writeFileSync(join(d, 'node_modules', 'a.js'), 'fetch(u)');
  writeFileSync(join(d, 'tests', 'a.js'), 'fetch(u)');
  writeFileSync(join(d, 'src', 'ui.ts'), "import { Component } from '@angular/core';\nfetch(u);");
  writeFileSync(join(d, 'src', 'ok.cs'), 'var a = 1;');
  let r = run('scan-backend.mjs', [d]);
  assert.equal(r.status, 0, r.stdout); assert.match(r.stdout, /node_modules/); assert.match(r.stdout, /1 test and tool files/); assert.match(r.stdout, /Skipped 1 browser/);
  assert.equal(run('scan-backend.mjs', ['--tests', d]).status, 1);
  writeFileSync(join(d, 'src', 'bad.cs'), 'var a = DateTime.Now;\nThread.Sleep(1);\nvar b = DateTime.Now;');
  r = run('scan-backend.mjs', [d]);
  assert.equal(r.status, 1); assert.match(r.stdout, /^BE-42 LOCAL_TIME .*bad\.cs:1,3 /m);
  assert.doesNotMatch(run('scan-backend.mjs', ['--only', 'BE-25', d]).stdout, /LOCAL_TIME/);
  for (const bad of [[], ['--nope', d], ['--only', 'XX', d], [join(d, 'missing')]]) assert.equal(run('scan-backend.mjs', bad).status, 2);
}));

const cs = (...t) => t.map((text, i) => ({ file: `f${i}.cs`, text }));
const wired = (code, settings) => check(cs(...[code].flat()), settings).map(l => l.id);
test('wiring: middleware', () => {
  assert.deepEqual(wired('b.Services.AddExceptionHandler<H>(); b.Services.AddProblemDetails();'), ['MIDDLEWARE_MISSING']);
  assert.deepEqual(wired('b.Services.AddExceptionHandler<H>(); b.Services.AddProblemDetails(); app.UseExceptionHandler();'), []);
  assert.deepEqual(wired('app.UseExceptionHandler();'), ['MIDDLEWARE_MISSING']);
  assert.deepEqual(wired('app.MapGet("/", F).CacheOutput();'), ['MIDDLEWARE_MISSING']);
  assert.deepEqual(wired('s.AddOutputCache(); app.UseOutputCache(); app.MapGet("/", F).CacheOutput();'), []);
});
test('wiring: things never registered or called', () => {
  assert.deepEqual(wired('public sealed class Worker(ILogger<Worker> log) : BackgroundService { }'), ['NEVER_REGISTERED']);
  assert.deepEqual(wired('public sealed class Worker : BackgroundService { public Worker(ILogger<Worker> l) { } } s.AddHostedService<Worker>();'), []);
  assert.deepEqual(wired('static class E { public static void MapOrders(this IEndpointRouteBuilder app) { } }'), ['NEVER_CALLED']);
  assert.deepEqual(wired(['static class E { public static void MapOrders(this IEndpointRouteBuilder app) { } }', 'app.MapOrders();']), []);
  const need = 'interface IMail { } class Mail : IMail { } class Orders(IMail mail) { } s.AddScoped<Orders>();';
  assert.deepEqual(wired(need), ['NOT_IN_CONTAINER']);
  assert.deepEqual(wired(need + 's.AddScoped<IMail, Mail>();'), []);
});
test('wiring: options and settings', () => {
  const o = 'class ShipOptions { } class C(IOptions<ShipOptions> o) { }', json = t => [{ file: 'appsettings.json', text: t }];
  assert.deepEqual(wired(o), ['OPTIONS_NOT_BOUND']);
  assert.deepEqual(wired(o + 's.Configure<ShipOptions>(c.GetSection("Ship"));', json('{ "Ship": { } }')), ['OPTIONS_NOT_CHECKED']);
  assert.deepEqual(wired(o + 's.AddOptions<ShipOptions>().BindConfiguration("Ship").ValidateOnStart();', json('{ // note\n "Ship": { }, }')), []);
  assert.deepEqual(wired('var x = c.GetSection("Shiping"); var y = config["Ship:Key"]; c.GetConnectionString("Main");', json('{ "Ship": { "Key": "" } }')), ['SETTING_UNKNOWN', 'SETTING_UNKNOWN']);
  assert.deepEqual(wired('var x = config["OTEL_ENDPOINT"]; c.GetConnectionString("Main");', [{ file: '.env.example', text: 'ConnectionStrings__Main=' }]), []);
});
test('wiring: captive dependency and validation', () => {
  assert.deepEqual(wired('class Db { } class Cache(Db db) { } s.AddDbContext<Db>(); s.AddSingleton<Cache>();'), ['CAPTIVE_DEPENDENCY']);
  assert.deepEqual(wired('class Db { } class Cache(IServiceScopeFactory f) { } s.AddDbContext<Db>(); s.AddSingleton<Cache>();'), []);
  const v = a => `${a} record Order([Required] string Sku); app.MapPost("/o", (Order o) => o);`, net = n => [{ file: 'a.csproj', text: `<TargetFramework>net${n}.0</TargetFramework>` }];
  assert.deepEqual(wired(v('public')), ['VALIDATION_OFF']);
  assert.deepEqual(wired('s.AddValidation();' + v('public')), []);
  assert.deepEqual(wired('s.AddValidation();' + v('internal'), net(10)), ['VALIDATION_SKIPS_TYPE']);
  assert.deepEqual(wired('s.AddValidation();' + v('internal'), net(11)), []);
});
test('wiring: command line', () => temp(d => {
  for (const a of [[], [join(d, 'none')], [d], ['--x']]) assert.equal(run('check-wiring.mjs', a).status, 2);
  writeFileSync(join(d, 'Program.cs'), 'app.Run();');
  assert.equal(run('check-wiring.mjs', [d]).status, 0);
}));

const api = (schema, { dir = 'out', ...op } = {}) => ({ openapi: '3.1.1', paths: { '/a/{id}': { post: { ...(dir === 'in' ? { requestBody: { content: { j: { schema } } } } : {}), responses: { 200: { content: dir === 'out' ? { j: { schema } } : {} } }, ...op } } } });
const levels = (x, y, dir) => diff(api(x, { dir }), api(y, { dir })).map(c => c.level);
const obj = (properties, required = []) => ({ type: 'object', properties, required });
test('openapi: direction decides what breaks', () => {
  const s = { type: 'string' }, n = { type: ['string', 'null'] };
  assert.deepEqual(levels(s, n, 'out'), ['BREAKING']); assert.deepEqual(levels(n, s, 'out'), []);
  assert.deepEqual(levels(s, n, 'in'), []); assert.deepEqual(levels(n, s, 'in'), ['BREAKING']);
  assert.deepEqual(levels({ type: 'string', nullable: true }, n, 'out'), []);
  assert.deepEqual(levels({ type: 'integer' }, { type: 'number' }, 'out'), ['BREAKING']); assert.deepEqual(levels({ type: 'integer' }, { type: 'number' }, 'in'), []);
  assert.deepEqual(levels(obj({ a: s }), obj({}), 'out'), ['BREAKING']); assert.deepEqual(levels(obj({ a: s }), obj({}), 'in'), ['CHECK']);
  assert.deepEqual(levels(obj({}), obj({ a: s }, ['a']), 'in'), ['BREAKING']); assert.deepEqual(levels(obj({}), obj({ a: s }, ['a']), 'out'), ['ADDED']);
  assert.deepEqual(levels(obj({ a: s }, ['a']), obj({ a: s }), 'out'), ['BREAKING']);
  assert.deepEqual(levels({ enum: ['a'] }, { enum: ['a', 'b'] }, 'out'), ['CHECK']); assert.deepEqual(levels({ enum: ['a', 'b'] }, { enum: ['a'] }, 'in'), ['BREAKING']);
  assert.deepEqual(levels({ type: 'string', maxLength: 50 }, { type: 'string', maxLength: 20 }, 'in'), ['BREAKING']); assert.deepEqual(levels({ type: 'string', maxLength: 20 }, { type: 'string', maxLength: 50 }, 'in'), []);
});
test('openapi: references, cycles, allOf, null variants', () => {
  const doc = (a, extra = {}) => ({ ...api({ $ref: '#/components/schemas/Node' }), components: { schemas: { Node: obj({ v: { type: a }, next: { $ref: '#/components/schemas/Node' } }), ...extra } } });
  assert.deepEqual(diff(doc('string'), doc('string')), []);
  assert.deepEqual(diff(doc('string'), doc('integer')).map(c => c.level), ['BREAKING']);
  const base = { Base: obj({ id: { type: 'string' } }, ['id']) }, all = p => ({ ...api({ allOf: [{ $ref: '#/components/schemas/Base' }, obj(p)] }), components: { schemas: base } });
  assert.deepEqual(diff({ ...api(obj({ id: { type: 'string' }, x: { type: 'string' } }, ['id'])) }, all({ x: { type: 'string' } })), []);
  assert.deepEqual(levels({ type: 'string' }, { oneOf: [{ type: 'null' }, { type: 'string' }] }, 'out'), ['BREAKING']);
});
test('openapi: operations, parameters, security', () => {
  const a = api({ type: 'string' }), b = structuredClone(a);
  b.paths = { '/a/{key}': b.paths['/a/{id}'] };
  assert.deepEqual(diff(a, b).map(c => c.level), ['CHECK']);
  assert.deepEqual(diff(a, { openapi: '3.1.0', paths: {} }).map(c => c.msg), ['path removed']);
  const c = structuredClone(a); c.paths['/a/{id}'].post.parameters = [{ in: 'query', name: 'q', required: true, schema: { type: 'string' } }];
  assert.deepEqual(diff(a, c).map(x => x.level), ['BREAKING']);
  const s = structuredClone(a); s.security = [{ bearer: [] }];
  assert.match(diff(a, s)[0].msg, /needs authentication/);
  assert.deepEqual(diff(a, a), []);
});
test('openapi: command line', () => temp(d => {
  const w = (n, v) => { const p = join(d, n); writeFileSync(p, typeof v === 'string' ? v : JSON.stringify(v)); return p; };
  const a = w('a.json', api({ type: 'string' })), b = w('b.json', api({ type: 'integer' })), y = w('c.yaml', 'openapi: 3.1.0\n'), two = w('s.json', { swagger: '2.0' });
  assert.equal(run('openapi-diff.mjs', [a, a]).status, 0);
  const r = run('openapi-diff.mjs', [a, b]); assert.equal(r.status, 1); assert.match(r.stdout, /^BE-41 BREAKING/);
  for (const bad of [[a], [a, y], [a, two], [a, join(d, 'no')], ['--x', a, b]]) assert.equal(run('openapi-diff.mjs', bad).status, 2);
  assert.match(run('openapi-diff.mjs', [a, y]).stderr, /YAML/);
}));

const patch = (name, minus, plus, head = '') => `diff --git a/${name} b/${name}\n${head}--- a/${name}\n+++ b/${name}\n@@ -1,1 +1,1 @@\n${minus.map(l => '-' + l + '\n').join('')}${plus.map(l => '+' + l + '\n').join('')}`;
const found = d => inspect(d).leads.map(l => l.id);
test('diff: tests weakened', () => {
  const t = 'tests/ATests.cs';
  assert.ok(found(patch(t, ['[Fact]'], ['[Fact(Skip = "flaky")]'])).includes('TEST_SKIPPED'));
  assert.ok(found(patch(t, ['  Assert.Equal(1, x);'], [])).includes('ASSERTIONS_REMOVED'));
  assert.ok(found(patch('a.spec.ts', [], ["it.only('x', f)"])).includes('TEST_ONLY'));
  assert.ok(found(patch(t, ['[Fact]'], [], 'deleted file mode 100644\n')).includes('TEST_FILE_DELETED'));
  assert.deepEqual(found(patch(t, [], ['[Fact]', '  Assert.Equal(1, x);'])), []);
  assert.ok(found(patch('src/A.cs', ['return 1;'], ['return 2;']) + patch(t, ['Assert.Equal(1, x);'], ['Assert.Equal(2, x);'])).includes('EXPECTATION_CHANGED'));
});
test('diff: checks silenced, guards removed, packages, unfinished work', () => {
  const s = 'src/A.cs';
  assert.ok(found(patch(s, [], ['#pragma warning disable CS8602'])).includes('WARNING_SILENCED'));
  assert.ok(found(patch('.github/workflows/ci.yml', [], ['  continue-on-error: true'])).includes('FAILURE_IGNORED'));
  assert.ok(found(patch(s, ['g.MapPost("/", F).RequireAuthorization();'], ['g.MapPost("/", F);'])).includes('GUARD_REMOVED'));
  assert.ok(!found(patch(s, ['g.MapPost("/", F).RequireAuthorization();'], ['g.MapPost("/x", F).RequireAuthorization();'])).includes('GUARD_REMOVED'));
  assert.ok(found(patch(s, ['  [Required] public string A;'], ['  public string A;'])).includes('VALIDATION_REMOVED'));
  assert.ok(found(patch('a.csproj', [], ['<PackageReference Include="Some.Pkg" Version="1.0.0" />'])).includes('NEW_PACKAGE'));
  assert.ok(!found(patch('a.csproj', ['<PackageReference Include="Some.Pkg" Version="1.0.0" />'], ['<PackageReference Include="Some.Pkg" Version="1.0.1" />'])).includes('NEW_PACKAGE'));
  assert.ok(found(patch(s, [], ['throw new NotImplementedException();'])).includes('UNFINISHED'));
  assert.ok(found(patch('Migrations/20260101_A.cs', ['a'], ['b'])).includes('MIGRATION_EDITED'));
  assert.ok(found(patch('obj/a.g.cs', ['a'], ['b'])).includes('GENERATED_EDITED'));
  assert.ok(found(patch(s, ['return 1;'], ['return 2;'])).includes('NO_TEST_CHANGED'));
  assert.deepEqual(found(patch('README.md', [], ['TODO: write'])), []);
});
test('diff: command line reads a real repository and changes nothing', () => temp(d => {
  const git = (...a) => execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { encoding: 'utf8' });
  git('init', '-q'); writeFileSync(join(d, 'a.cs'), 'int a;\n'); git('add', '.'); git('commit', '-qm', 'x');
  assert.equal(run('check-diff.mjs', ['--repo', d]).status, 0);
  writeFileSync(join(d, 'a.cs'), 'int a;\n// TODO later\n'); writeFileSync(join(d, 'new.cs'), '');
  const before = git('status', '--porcelain'), r = run('check-diff.mjs', ['--repo', d]);
  assert.equal(r.status, 1); assert.match(r.stdout, /BE-53 UNFINISHED a\.cs:2/); assert.match(r.stdout, /not inspected: new\.cs/); assert.equal(git('status', '--porcelain'), before);
  assert.equal(run('check-diff.mjs', ['-'], { input: patch('a.cs', [], ['int b;']) }).status, 1);
  assert.equal(run('check-diff.mjs', ['-'], { input: 'hello' }).status, 2);
  for (const bad of [['--repo', join(d, 'none')], ['--output=x'], ['--repo', d, 'no-such-ref']]) assert.equal(run('check-diff.mjs', bad).status, 2);
}));

test('scripts: help works and nothing sends or writes', () => {
  for (const f of readdirSync(join(root, 'scripts'))) {
    const src = readFileSync(join(root, 'scripts', f), 'utf8');
    assert.doesNotMatch(src, /(?<!['\w.\\])fetch\(|node:https?|writeFile|unlink|rmSync/, f);
    if (/^(?:scan|check|openapi)/.test(f)) { const r = run(f, ['--help']); assert.equal(r.status, 0); assert.match(r.stdout, /usage:/); }
  }
});
test('plugin: short note, valid descriptions, live references, catalogue covers every rule', () => {
  const note = run('session-context.mjs', []).stdout; assert.ok(note.trim().split(/\s+/).length <= 70, 'session note too long');
  const files = readdirSync(root, { recursive: true }).map(f => join(root, String(f))).filter(f => f.endsWith('.md'));
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(/`((?:\.\.\/)*(?:[\w-]+\/)*references\/[\w-]+\.md)`/g)) assert.ok([dirname(f), join(root, 'skills'), join(f, '..', '..')].some(b => existsSync(join(b, m[1]))), `${f}: ${m[1]}`);
    for (const m of text.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/g)) assert.ok(existsSync(join(root, m[1])), `${f}: ${m[1]}`);
    if (f.endsWith('SKILL.md')) { const d = text.match(/^description: (.*)$/m)[1]; assert.ok(d.length <= 350, `${f}: description ${d.length}`); }
  }
  const pit = join(root, 'skills', 'ai-pitfalls', 'references'), read = f => readFileSync(join(pit, f), 'utf8');
  const defined = readdirSync(pit).filter(f => f !== 'coverage.md').flatMap(f => [...read(f).matchAll(/^### (BE-\d\d)/gm)].map(m => m[1])).sort();
  const covered = [...read('coverage.md').matchAll(/^\| (BE-\d\d) /gm)].map(m => m[1]);
  assert.equal(new Set(defined).size, defined.length); assert.deepEqual(covered, defined);
  for (const f of readdirSync(join(root, 'scripts'))) for (const m of readFileSync(join(root, 'scripts', f), 'utf8').matchAll(/'(BE-\d\d)'/g)) assert.ok(defined.includes(m[1]), m[1]);
  const cases = JSON.parse(readFileSync(join(root, 'evals', 'cases.json'), 'utf8')).cases;
  assert.equal(cases.length, 10); for (const c of cases) for (const i of c.probes) assert.ok(defined.includes(i), `${c.id}: ${i}`);
});
