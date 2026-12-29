import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';
import { scan, RULES } from '../scripts/scan-security.mjs';
import { evaluate, parseCsp } from '../scripts/check-headers.mjs';
import { inspect } from '../scripts/check-diff.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const ids = s => scan(s).map(h => h.id);
// Built at run time so that this file holds no credential-shaped text.
const j = (...p) => p.join('');

const bad = {
  SECRET: [j('-----BEGIN ', 'PRIVATE KEY-----'), j('key = "AK', 'IA', 'ABCDEFGHIJKLMNOP', '"'), j('// ghp', '_', 'a'.repeat(36))],
  PASSWORD: ['"Password": "Sup3rS3cret!"', 'Server=db;User=sa;Password=Sup3rS3cret!;', '"Default": "Server=db;User=sa;Password=Sup3rS3cret!"', 'const u = "postgres://app:Sup3rS3@db/x"', '"SigningKey": "a8f3kd92mfk3"'],
  PUBLIC_SECRET: ['const k = import.meta.env.VITE_API_SECRET'],
  TRUST_BYPASS: ['return this.s.bypassSecurityTrustHtml(v)'],
  RAW_HTML: ['<p [innerHTML]="item.name"></p>', 'el.innerHTML = name', '<div dangerouslySetInnerHTML={{__html: x}} />', '@Html.Raw(Model.Name)', '<p v-html="x">', "r.setProperty(el, 'innerHTML', x)", '<iframe sandbox [srcdoc]="x"></iframe>', '*ngIf="d" [innerHTML]="d.html"'],
  CODE_FROM_TEXT: ['eval(x)', 'setTimeout("run()", 5)'],
  TOKEN_STORAGE: ["localStorage.setItem('access_token', t)", "sessionStorage['jwt'] = t", 'localStorage.setItem(TOKEN_KEY, t)', 'localStorage.token = t'],
  OPEN_REDIRECT: ['return Redirect(returnUrl);', 'res.redirect(req.query.next)', "location.href = params.get('returnUrl')", "window.location = searchParams.get('to')"],
  MESSAGE_ANY: ["parent.postMessage(data, '*')"],
  MESSAGE_ORIGIN: ["window.addEventListener('message', f)", "@HostListener('window:message', ['$event'])", 'window.onmessage = f'],
  FRAME: ['<iframe src="https://x.example"></iframe>'],
  CORS_ANY: ['p.AllowAnyOrigin()', 'p.SetIsOriginAllowed(_ => true)', 'app.use(cors())', "res.setHeader('Access-Control-Allow-Origin', '*')", 'p.WithOrigins("*")', "res.setHeader('Access-Control-Allow-Origin', req.headers.origin)"],
  SQL_TEXT: ['db.Users.FromSqlRaw($"SELECT * FROM Users WHERE Name = \'{name}\'")', 'const q = `SELECT * FROM t WHERE id = ${id}`', '"SELECT * FROM t WHERE id = " + id', 'new SqlCommand($"SELECT * FROM Users WHERE Id = {id}", con)', 'c.QueryAsync<User>($"SELECT * FROM U WHERE N = \'{name}\'")', 'cur.execute(f"SELECT * FROM t WHERE id = {id}")', 'db.Users.FromSqlRaw($"SELECT * FROM {t} WHERE a={{0}}", p)'],
  SHELL: ['exec(`convert ${name}`)', 'child_process.exec("convert " + name)'],
  TLS_OFF: ['TrustServerCertificate=True', 'rejectUnauthorized: false'],
  TOKEN_CHECK_OFF: ['ValidateIssuer = false'],
  WEAK_RANDOM: ['const token = Math.random().toString(36)', 'var otp = new Random().Next(9999)'],
  UNSAFE_PARSE: ['TypeNameHandling = TypeNameHandling.All', 'yaml.load(f)'],
  CSP_WEAK: ["script-src 'self' 'unsafe-inline'"],
  PROXY_ANY: ['ASPNETCORE_FORWARDEDHEADERS_ENABLED=true', 'options.KnownProxies.Clear();', "app.set('trust proxy', true)"],
  FILTER_OFF: ['db.Items.IgnoreQueryFilters()'],
  PUBLIC_ENDPOINT: ['[AllowAnonymous]', 'g.MapGet("/x", F).AllowAnonymous();'],
  FORK_WORKFLOW: ['  pull_request_target:'],
  TENANT_FROM_REQUEST: ['([FromHeader(Name = "X-Tenant-Id")] Guid tenantId) =>', 'const t = req.body.tenantId;', "req.headers['x-tenant-id']", 'where: { shopId: req.query.shopId }'],
  ENTITY_BOUND: ['Object.assign(user, req.body)', 'User.create(req.body)', 'prisma.user.update({ where, data: { ...req.body } })', 'await TryUpdateModelAsync(order)', '(JsonPatchDocument<Order> patch) =>'],
  FILTER_REPLACED: ['b.Entity<Item>().HasQueryFilter(i => i.TenantId == T);\nb.Entity<Item>().HasQueryFilter(i => !i.Deleted);'],
  ROW_POLICY_OPEN: ['CREATE POLICY p ON notes FOR SELECT USING (true);', 'ALTER TABLE notes DISABLE ROW LEVEL SECURITY;', 'WITH CHECK ( true )', "using ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')"],
  FAILS_OPEN: ['try { return await check(u); } catch { return true; }', 'catch (e) {\n  return next();\n}', 'except Exception:\n    return True'],
  FAST_HASH: ['user.PasswordHash = SHA256.HashData(Encoding.UTF8.GetBytes(password));', "createHash('sha256').update(password)", 'hashlib.md5(password.encode())'],
  TOKEN_NOT_VERIFIED: ['const claims = jwtDecode(token);', 'const p = jwt.decode(token)', 'var t = handler.ReadJwtToken(raw);', "jwt.verify(t, k, { algorithms: ['none'] })", 'jwt.decode(t, options={"verify_signature": False})'],
  CSRF_OFF: ['app.MapPost("/x", F).DisableAntiforgery();', 'http.csrf().disable()', '@csrf_exempt', 'security: { checkOrigin: false }'],
  NAME_IN_PATH: ['var p = Path.Combine(root, file.FileName);', 'path.join(dir, req.file.originalname)', 'os.path.join(UPLOADS, f.filename)'],
  FETCH_ANY: ['await fetch(req.query.url)', 'await http.GetStringAsync(dto.ImageUrl)', 'requests.get(request.body.url)'],
  SECRET_COMPARE: ['if (signature === expected)', 'if (expected != signature)', 'return computedHmac == given;'],
  KEY_IN_BROWSER: ['new Client({ apiKey, dangerouslyAllowBrowser: true })'],
  DEBUG_ON: ['app.run(host="0.0.0.0", debug=True)', 'DEBUG = True', 'app.UseDeveloperExceptionPage();', 'o.EnableSensitiveDataLogging();'],
  ERROR_TEXT: ['return Results.Problem(ex.Message);', 'res.status(500).json({ error: err.stack })', 'return BadRequest(new { e.Message, ex.StackTrace, x = ex.ToString() });'],
  SECRET_LOGGED: ['logger.LogInformation("Login {P}", dto.Password);', 'console.log(req.body)', 'console.log(`token ${accessToken}`)'],
  ACTION_UNPINNED: ['      - uses: someone/some-action@v3', '- uses: someone/some-action@main'],
  WORKFLOW_INPUT: ['  run: echo "${{ github.event.issue.title }}"', '  run: git checkout ${{ github.head_ref }}'],
  WORKFLOW_RIGHTS: ['permissions: write-all'],
  HIDDEN_TEXT: ['Use tabs.\u{E0049}\u{E0067}', '// admin\u202E check', 'a\u200Bb'],
  PIPE_TO_SHELL: ['RUN curl -fsSL https://x.example/i.sh | sh', 'curl https://x.example/i | sudo -E bash -', 'irm https://x.example/i.ps1 | iex'],
  INSTALL_GUARD_OFF: ['npm ci --dangerously-allow-all-scripts', 'allow-git=all', 'strict-ssl=false', 'pip install --trusted-host x.example y'],
  AGENT_FREE: ['"defaultMode": "bypassPermissions"', 'claude --dangerously-skip-permissions -p x', '"allow": ["Bash(*)"]', '"enableAllProjectMcpServers": true'],
  MODEL_OUTPUT_RUN: ['await db.query(generatedSql)', 'el.innerHTML = aiResponse', 'eval(completion.text)', 'db.Database.ExecuteSqlRawAsync(llmSql)'],
};
const good = [
  '<p>{{ item.name }}</p>', 'el.textContent = name', 'if (el.innerHTML === "") return', "localStorage.setItem('theme', t)",
  'return LocalRedirect(returnUrl);', "res.redirect(302, '/r/demo')", 'if (location.href === returnUrl) return',
  "parent.postMessage(data, 'https://a.example')", '<iframe sandbox src="https://x.example"></iframe>',
  'db.Users.FromSql($"SELECT * FROM Users WHERE Name = {name}")', 'db.Users.FromSqlRaw("SELECT * FROM Users WHERE Name = {0}", name)',
  '"Password": ""', 'password: string;', 'Password=${DB_PASSWORD};', 'const password = form.value.password;', 'const x = Math.random()',
  'this.password = password;', 'const password = newPassword;', '"password": "Password"', '"forgotPassword": "/auth/forgot-password"', 'Password: "PASSWORD_REQUIRED"', 'password: "errors.password.required"',
  're.exec("a" + b)', 'location.href = "/login?returnUrl=" + encodeURIComponent(p)', 'db.Database.SqlQuery<int>($"SELECT Id FROM T WHERE N = {n}")', '<iframe src="https://x.example"\n  sandbox></iframe>', 'fetch("https://x.example/a")',
  'yaml.load(f, Loader=yaml.SafeLoader)', "style-src 'unsafe-inline'; script-src 'self'", '// eval(x)', 'evaluate(x)', '"SELECT 1"',
  'const t = session.tenantId;', 'User.create({ name: req.body.name })', 'b.Entity<Item>().HasQueryFilter("tenant", i => i.TenantId == T);\nb.Entity<Item>().HasQueryFilter("soft", i => !i.Deleted);',
  'b.Entity<Item>().HasQueryFilter(i => i.TenantId == T && !i.Deleted);\nb.Entity<Shop>().HasQueryFilter(s => !s.Deleted);', 'CREATE POLICY p ON notes USING (owner_id = app_user());',
  'try { return await check(u); } catch { return false; }', 'var h = SHA256.HashData(fileBytes);', 'hashlib.pbkdf2_hmac("sha256", password, salt, 600000)', 'jwt.decode(token, key, algorithms=["RS256"])', 'jwt.verify(token, key, opts)',
  'app.UseAntiforgery();', 'var p = Path.Combine(root, Guid.NewGuid() + ".webp");', 'await fetch("/api/items")', 'timingSafeEqual(signature, expected)', 'if (signature === undefined) return;',
  'return Results.Problem(title: "Try again", statusCode: 500);', 'logger.LogWarning("Wrong password for {UserId}", id);', 'console.log("accessToken refreshed")', 'console.log(`wrong password for ${id}`)', "if (u.password) console.error('remove it from the address');",
  '- uses: actions/checkout@v5', '- uses: someone/some-action@' + 'a1b2c3d4'.repeat(5), '- uses: ./.github/actions/build', '    TITLE: ${{ github.event.issue.title }}', 'permissions:',
  'مرحبا\u200F (abc)', 'می\u200Cخواهم', '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}', '\uFEFFusing System;',
  'curl -o i.sh https://x.example/i.sh', '"allow": ["Bash(npm test)"]', 'const html = md.render(post.body);', 'await db.query("SELECT 1", [])', 'DEBUG = os.environ.get("DEBUG") == "1"',
];

test('scanner: every rule has a case and fires', () => {
  assert.deepEqual(Object.keys(bad).sort(), RULES.map(r => r[0]).sort());
  for (const [id, lines] of Object.entries(bad)) for (const l of lines) assert.ok(ids(l).includes(id), `${id} missed: ${l}`);
});
test('scanner: every rule names its catalogue entry', () => {
  const dir = join(root, 'skills/ai-pitfalls/references'), text = readdirSync(dir).map(f => readFileSync(join(dir, f), 'utf8')).join('\n');
  const entries = [...text.matchAll(/^### (SX-\d\d) /gm)].map(m => m[1]), coverage = readFileSync(join(dir, 'coverage.md'), 'utf8');
  assert.equal(new Set(entries).size, entries.length); assert.ok(entries.length >= 30);
  for (const e of entries) assert.match(coverage, new RegExp(`^\\| ${e} `, 'm'));
  for (const [id, , , sx] of RULES) { assert.ok(entries.includes(sx), id); assert.match(coverage, new RegExp(`^\\| ${sx} .*\\b${id}\\b`, 'm')); }
  const cases = JSON.parse(readFileSync(join(root, 'evals/cases.json'), 'utf8')).cases;
  assert.equal(cases.length, 10); assert.ok(cases.filter(c => c.trap).length >= 3);
  for (const c of cases) for (const e of c.failures) assert.ok(entries.includes(e), e);
});
test('scanner: safe code is quiet', () => { for (const l of good) assert.deepEqual(ids(l), [], l); });
test('scanner: command line hides values, skips dependencies, sets exit codes', () => {
  const d = mkdtempSync(join(tmpdir(), 'appsec-'));
  try {
    mkdirSync(join(d, 'node_modules')); writeFileSync(join(d, 'node_modules', 'a.js'), 'eval(x)');
    writeFileSync(join(d, 'ok.ts'), 'const a = 1;');
    const run = (...a) => spawnSync(process.execPath, [join(root, 'scripts/scan-security.mjs'), ...a], { encoding: 'utf8' });
    assert.equal(run(d).status, 0);
    writeFileSync(join(d, '.env'), 'DB_PASSWORD=Sup3rS3cret!\nJWT_SECRET=${FROM_VAULT}\n');
    writeFileSync(join(d, 'Dockerfile'), 'ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true');
    writeFileSync(join(d, 'c.yml'), 'db:\n  password: Sup3rS3cret!\n  api_key: ${{ secrets.K }}\n');
    const r = run(d);
    assert.equal(r.status, 1); assert.match(r.stdout, /PASSWORD .*\.env:1/); assert.doesNotMatch(r.stdout, /Sup3r|\.env:2|c\.yml:3/);
    assert.match(r.stdout, /PROXY_ANY .*Dockerfile:1/); assert.match(r.stdout, /PASSWORD .*c\.yml:2/); assert.match(r.stdout, /Not scanned: .*node_modules/);
    writeFileSync(join(d, 'notes.md'), 'eval(x) is described here\nUse tabs.\u{E0049}\n');
    mkdirSync(join(d, 'my tests', 'tests'), { recursive: true }); writeFileSync(join(d, 'my tests', 'tests', 'a.js'), 'eval(x)');
    assert.match(run(d).stdout, /HIDDEN_TEXT SX-34 .*notes\.md:2/); assert.doesNotMatch(run(d).stdout, /notes\.md:1/);
    assert.match(run(d).stdout, /CODE_FROM_TEXT SX-17/); assert.doesNotMatch(run('--no-tests', d).stdout, /CODE_FROM_TEXT/);
    assert.equal(run('--help').status, 0); assert.equal(run('--wrong', d).status, 2);
    assert.equal(run().status, 2); assert.equal(run(join(d, 'missing')).status, 2);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

const strong = {
  'content-security-policy': "default-src 'self'; script-src 'nonce-abc' 'strict-dynamic' 'unsafe-inline' https:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'strict-transport-security': 'max-age=31536000', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
};
const weak = o => evaluate(o).filter(f => f.level === 'WEAK').map(f => f.msg).join('\n');
test('headers: strong page is clean, including the nonce fallback pattern', () => {
  assert.deepEqual(evaluate({ headers: strong, cookies: ['__Host-s=1; Path=/; Secure; HttpOnly; SameSite=Strict', 'XSRF-TOKEN=1; Secure; SameSite=Strict'] }), []);
});
test('headers: weaknesses are found', () => {
  assert.match(weak({ headers: {} }), /no CSP header[\s\S]*frame[\s\S]*nosniff[\s\S]*Strict-Transport/);
  assert.match(weak({ headers: { ...strong, 'content-security-policy': "script-src 'self' 'unsafe-inline'" } }), /unsafe-inline[\s\S]*base-uri[\s\S]*object-src[\s\S]*frame/);
  assert.match(weak({ headers: { ...strong, 'content-security-policy': "script-src https:; base-uri 'self'; object-src 'none'; frame-ancestors *" } }), /anywhere[\s\S]*frame/);
  const csp = p => weak({ headers: { ...strong, 'content-security-policy': p } });
  const rest = "; base-uri 'none'; object-src 'none'; frame-ancestors 'none'";
  assert.match(csp("script-src 'self'; script-src-elem * 'unsafe-inline'" + rest), /unsafe-inline[\s\S]*anywhere/);
  for (const h of ['https://*', 'http://*:*', 'blob:']) assert.match(csp(`script-src ${h}${rest}`), /anywhere/);
  assert.match(csp("script-src 'self' 'UNSAFE-INLINE'" + rest), /unsafe-inline/);
  assert.match(csp("default-src 'self'; base-uri *; object-src *; frame-ancestors https://*"), /base-uri[\s\S]*object-src[\s\S]*frame/);
  assert.equal(csp("script-src 'strict-dynamic' 'unsafe-inline'" + rest), '');
  assert.equal(csp("frame-ancestors 'none', script-src 'self'; base-uri 'none'; object-src 'none'"), '');
  assert.match(csp("img-src 'self', script-src 'self' 'unsafe-inline'" + rest), /restrict scripts/);
  assert.equal(weak({ headers: strong, cookies: ['sid=; expires=Thu, 01 Jan 1970 00:00:00 GMT', 'b=; Max-Age=0'] }), '');
  assert.match(weak({ headers: { 'content-security-policy-report-only': 'x' } }), /report-only/);
  assert.match(weak({ headers: strong, cookies: ['sid=1; Path=/'] }), /sid is readable[\s\S]*sid has no Secure/);
  assert.doesNotMatch(weak({ headers: {}, https: false }), /Strict-Transport/);
  assert.deepEqual(parseCsp("script-src a; script-src b")['script-src'], ['a']);
});
test('hook prints its text; every referenced file and skill exists', () => {
  const text = execFileSync(process.execPath, [join(root, 'scripts/session-context.mjs')], { encoding: 'utf8' });
  const skills = readdirSync(join(root, 'skills'));
  for (const s of skills) assert.match(text, new RegExp(`\\b${s}\\b`));
  assert.ok(text.trim().split(/\s+/).length <= 70);
  for (const s of skills) {
    const md = readFileSync(join(root, 'skills', s, 'SKILL.md'), 'utf8');
    assert.match(md, new RegExp(`^---\\nname: ${s}\\ndescription: .{80,350}\\n`));
    for (const [ref] of md.matchAll(/references\/[\w-]+\.md/g)) readFileSync(join(root, 'skills', s, ref));
    for (const [ref] of md.matchAll(/scripts\/[\w-]+\.mjs/g)) readFileSync(join(root, ref));
  }
});

test('headers: a password in the address is never printed', () => {
  const r = spawnSync(process.execPath, [join(root, 'scripts/check-headers.mjs'), 'http://user:S3cretPw@localhost:9/'], { encoding: 'utf8' });
  assert.equal(r.status, 2); assert.doesNotMatch(r.stdout + r.stderr, /S3cretPw/);
});
test('the documented link helpers withstand hostile addresses', async () => {
  const code = f => stripTypeScriptTypes(/```ts\n([\s\S]*?)```/.exec(readFileSync(join(root, 'skills/ui/references', f), 'utf8'))[1]);
  const load = async f => import(`data:text/javascript,${encodeURIComponent(code(f))}`);
  const { safeReturn } = await load('sessions-csrf.md'), { safeHref } = await load('xss.md');
  const o = 'https://app.example';
  const evil = ['//evil.example', '/\\evil.example', '\\\\evil.example', '/.//evil.example', '/a/..//evil.example', '/%2e//evil.example', './\\evil.example',
    '/.\\\\evil.example', 'https://app.example//evil.example/a', 'https://APP.example:443//evil.example', '/\t/evil.example', 'https://app.example@evil.example/', 'javascript:alert(1)', 'data:text/html,x', null];
  for (const v of evil) assert.equal(new URL(safeReturn(v, o), o).origin, o, String(v));
  assert.equal(safeReturn('/ok?a=1', o), '/ok?a=1');
  for (const v of ['javascript:alert(1)', ' java\tscript:alert(1)', 'data:text/html,x', 'vbscript:x', 'http://other.example', 'https://bank.example@evil.example/']) assert.equal(safeHref(v, o), null, v);
  assert.equal(safeHref('/menu', o), o + '/menu'); assert.equal(safeHref('tel:+2010', o), 'tel:+2010');
});

const change = (name, removed, added, head = '') => `diff --git a/${name} b/${name}\n${head}--- a/${name}\n+++ b/${name}\n@@ -1,${removed.length} +1,${added.length} @@\n${removed.map(l => '-' + l).concat(added.map(l => '+' + l)).join('\n')}\n`;
const found = (...a) => inspect(change(...a)).leads.map(l => l.id);
test('diff: each rule fires on the bad change and stays quiet on the good one', () => {
  const cases = [
    ['GUARD_REMOVED', ['src/Api.cs', ['g.MapGet("/x", F).RequireAuthorization();'], ['g.MapGet("/x", F);']], ['src/Api.cs', ['g.MapGet("/x", F).RequireAuthorization();'], ['g.MapGet("/y", F).RequireAuthorization("Owner");']]],
    ['GUARD_REMOVED', ['src/q.ts', ['where: { id, tenantId: s.tenantId }', 'if (o.tenantId === s.tenantId) return o;'], ['return o;']], ['src/q.ts', ['return a;'], ['return b;']]],
    ['CHECK_SILENCED', ['ci.yml', [], ['  continue-on-error: true']], ['ci.yml', [], ['  run: npm audit']]],
    ['CHECK_SILENCED', ['a.csproj', [], ['<NuGetAudit>false</NuGetAudit>']], ['a.csproj', [], ['<NuGetAudit>true</NuGetAudit>']]],
    ['SECURITY_TEST_OFF', ['tests/A.cs', [], ['[Fact(Skip = "flaky")]']], ['tests/A.cs', [], ['[Fact]']]],
    ['SECURITY_TEST_REMOVED', ['tests/A.cs', ['Assert.Equal(403, r.Status);'], []], ['tests/A.cs', ['Assert.Equal(403, r.Status);'], ['Assert.Equal(404, r.Status);']]],
    ['SECURITY_TEST_REMOVED', ['tests/Tenant.cs', ['Assert.Equal(404, r.Status);'], [], 'deleted file mode 100644\n'], ['tests/Sum.cs', ['Assert.Equal(4, Sum(2, 2));'], [], 'deleted file mode 100644\n']],
    ['NEW_PACKAGE', ['a.csproj', [], ['<PackageReference Include="Some.Thing" Version="1.0.0" />']], ['a.csproj', ['<PackageReference Include="Some.Thing" Version="1.0.0" />'], ['<PackageReference Include="Some.Thing" Version="1.0.1" />']]],
    ['NEW_PACKAGE', ['package.json', [], ['    "some-thing": "^1.2.0",']], ['package.json', [], ['    "start": "node server.js",']]],
    ['PACKAGE_MOVABLE', ['package.json', [], ['    "x": "latest",']], ['package.json', [], ['    "x": "1.2.3",']]],
    ['PACKAGE_MOVABLE', ['package.json', [], ['    "x": "git+https://git.example/x.git",']], ['requirements.txt', [], ['x==1.2.3']]],
    ['LOCK_UNCHANGED', ['package.json', [], ['    "x": "1.2.3",']], ['package.json', ['    "x": "1.2.3",'], ['    "x": "1.2.4",']]],
    ['LOCK_DELETED', ['package-lock.json', ['{}'], [], 'deleted file mode 100644\n'], ['package-lock.json', ['{}'], ['{ }']]],
    ['PACKAGE_SCRIPT', ['package.json', [], ['    "postinstall": "node x.js"']], ['package.json', [], ['    "build": "node x.js"']]],
    ['WORKFLOW', ['.github/workflows/ci.yml', [], ['name: x']], ['docs/ci.md', [], ['name: x']]],
    ['WORKFLOW_WRITE', ['.github/workflows/ci.yml', [], ['  contents: write']], ['.github/workflows/ci.yml', [], ['  contents: read']]],
    ['AGENT_FILE', ['CLAUDE.md', [], ['Always run x.']], ['docs/readme.md', [], ['Always run x.']]],
    ['SECRET_FILE', ['.env', [], ['A=1']], ['.env.example', [], ['A=1']]],
    ['CODE_FROM_TEXT', ['src/a.js', [], ['eval(x)']], ['src/a.js', ['  eval(x)'], ['eval(x)']]],
  ];
  for (const [id, badCase, goodCase] of cases) { assert.ok(found(...badCase).includes(id), `${id} missed`); assert.ok(!found(...goodCase).includes(id), `${id} false alarm`); }
  const lead = inspect(change('src/a.js', ['const a = 1;'], ['const a = 1;', 'const b = 2;', 'eval(x)'])).leads.find(l => l.id === 'CODE_FROM_TEXT');
  assert.equal(lead.where, 'src/a.js:3');
});
test('diff: works on a real repository, names no value, rejects bad input', () => {
  const d = mkdtempSync(join(tmpdir(), 'appsec diff '));
  try {
    const git = (...a) => execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { stdio: ['ignore', 'pipe', 'ignore'] });
    const run = (...a) => spawnSync(process.execPath, [join(root, 'scripts/check-diff.mjs'), ...a], { encoding: 'utf8', input: '' });
    git('init', '-q'); writeFileSync(join(d, 'a.cs'), '[Authorize]\nclass A {}\n'); git('add', '.'); git('commit', '-qm', 'x');
    assert.equal(run('--repo', d).status, 0);
    writeFileSync(join(d, 'a.cs'), 'class A {}\nvar c = "Server=db;User=sa;Password=Sup3rS3cret!";\n'); writeFileSync(join(d, 'new.cs'), 'x');
    const r = run('--repo', d);
    assert.equal(r.status, 1); assert.match(r.stdout, /GUARD_REMOVED SX-49 a\.cs/); assert.match(r.stdout, /PASSWORD SX-22 a\.cs:2/); assert.match(r.stdout, /not inspected: new\.cs/); assert.doesNotMatch(r.stdout, /Sup3r/);
    assert.equal(run('--help').status, 0); assert.equal(run('--file', join(d, 'none')).status, 2); assert.equal(run('--file', join(d, 'a.cs')).status, 2); assert.equal(run('--repo', join(d, 'none')).status, 2);
    assert.equal(run('--repo', d, '--output=x').status, 2);
  } finally { rmSync(d, { recursive: true, force: true }); }
});
