import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { check as backups } from '../scripts/check-backups.mjs';
import { lint } from '../scripts/lint-ops.mjs';
import { nginx, seconds, yaml } from '../scripts/lib/parse.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const script = (n) => join(root, 'scripts', n);
const rules = (path, content) => lint(path, content).leads.map((l) => l.rule);
const pair = (name, path, rule, bad, good) => test(`${rule}: ${name}`, () => {
  assert.ok(rules(path, bad).includes(rule), `not found in the bad form: ${rules(path, bad)}`);
  assert.ok(!rules(path, good).includes(rule), 'reported in the good form');
});

// ---- systemd
const GOOD_UNIT = `[Unit]
Description=Shop
After=network.target
StartLimitIntervalSec=300
StartLimitBurst=10
[Service]
Type=notify
User=shop
ExecStart=/usr/bin/dotnet /srv/shop/current/Shop.dll
Environment=ASPNETCORE_ENVIRONMENT=Production
Restart=on-failure
RestartSec=35
TimeoutStopSec=45
[Install]
WantedBy=multi-user.target
`;
const unit = (from, to) => GOOD_UNIT.replace(from, to);
test('a sound unit gives no lead', () => assert.deepEqual(rules('shop.service', GOOD_UNIT), []));
const sd = (name, rule, bad, good = GOOD_UNIT) => pair(name, 'shop.service', rule, bad, good);
sd('no restart policy', 'SD_NO_RESTART', unit('Restart=on-failure\n', ''));
sd('no install section', 'SD_NOT_ENABLED', unit(/\[Install\][\s\S]*/, ''));
sd('root', 'SD_ROOT', unit('User=shop\n', ''));
sd('gives up after five quick failures', 'SD_GIVES_UP', unit('RestartSec=35\n', '').replace(/StartLimit.*\n/g, ''));
sd('limit in the wrong section', 'SD_WRONG_SECTION', unit('[Service]\n', '[Service]\nStartLimitIntervalSec=60\n'));
sd('comment after a value', 'SD_INLINE_COMMENT', unit('User=shop', 'User=shop # account'));
sd('redirect in ExecStart', 'SD_SHELL_SYNTAX', unit('Shop.dll', 'Shop.dll >> /var/log/shop.log 2>&1'), unit('ExecStart=', 'ExecStartPre=/bin/sh -c "test -d /srv && true"\nExecStart='));
sd('secret in the unit', 'SD_SECRET', unit('Environment=ASP', 'Environment=ConnectionStrings__Main="Server=db;Password=abc"\nEnvironment=ASP'), unit('Environment=ASP', 'Environment=DB_PASSWORD_FILE=/run/x\nEnvironment=ASP'));
sd('development mode', 'SD_DEV_MODE', unit('=Production', '=Development'));
sd('hard kill', 'SD_HARD_KILL', unit('RestartSec', 'KillSignal=SIGKILL\nRestartSec'));
sd('stop shorter than the host', 'SD_SHORT_STOP', unit('TimeoutStopSec=45', 'TimeoutStopSec=10'));
pair('missed timer', 'backup.timer', 'TM_NOT_PERSISTENT', '[Timer]\nOnCalendar=daily\n', '[Timer]\nOnCalendar=daily\nPersistent=true\n');
test('a drop-in is not a whole unit', () => assert.deepEqual(rules('shop.service.d/limits.conf', '[Service]\nMemoryMax=500M\n'), []));

// ---- nginx
const H = 'proxy_set_header Host $host; proxy_set_header X-Forwarded-For $remote_addr; proxy_set_header X-Forwarded-Proto $scheme;';
const site = (inside, top = '') => `server {\n listen 443 ssl;\n client_max_body_size 20m;\n ${top}\n ${inside}\n}\n`;
const GOOD_SITE = site(`location / { ${H} proxy_pass http://127.0.0.1:5000; }`);
test('a sound site gives no lead', () => assert.deepEqual(rules('shop.conf', GOOD_SITE), []));
const ng = (name, rule, bad, good = GOOD_SITE) => pair(name, 'nginx/shop.conf', rule, bad, good);
ng('missing semicolon', 'NG_SYNTAX', site('root /srv\n location / { return 200; }').replace('root /srv\n location', 'root /srv }\n location'));
ng('no forwarded headers', 'NG_FORWARDED', site('location / { proxy_pass http://127.0.0.1:5000; }'), site('location / { include proxy_params; proxy_pass http://127.0.0.1:5000; }'));
ng('inherited headers switched off', 'NG_HEADERS_LOST', site('location / { proxy_set_header X-Request-ID $request_id; proxy_pass http://127.0.0.1:5000; }', H), site('location / { proxy_pass http://127.0.0.1:5000; }', H));
ng('address chosen by the visitor', 'NG_SPOOFED_ADDRESS', GOOD_SITE.replace('$remote_addr', '$http_x_forwarded_for'));
ng('name looked up once', 'NG_NAME_ONCE', GOOD_SITE.replace('127.0.0.1:5000', 'app:8080'), `upstream app { server 127.0.0.1:5000; }\n${GOOD_SITE.replace('127.0.0.1:5000', 'app')}`);
ng('certificate check off', 'NG_VERIFY_OFF', GOOD_SITE.replace('proxy_pass', 'proxy_ssl_verify off; proxy_pass'));
ng('old http2', 'NG_OLD_HTTP2', GOOD_SITE.replace('443 ssl', '443 ssl http2'), GOOD_SITE.replace('443 ssl;', '443 ssl; http2 on;'));
ng('removed ssl directive', 'NG_OLD_SSL', site('ssl on;'));
ng('response headers switched off', 'NG_ADD_HEADER_LOST', site('location /a { add_header Cache-Control no-store; return 204; }', 'add_header X-Content-Type-Options nosniff always;'), site('location /a { add_header_inherit merge; add_header Cache-Control no-store; return 204; }', 'add_header X-Content-Type-Options nosniff always;'));
ng('upload limit', 'NG_BODY_LIMIT', GOOD_SITE.replace('client_max_body_size 20m;', ''));
test('nginx reader: braces in patterns, variables and quotes', () => {
  const t = nginx('location ~ "^/a{2}$" { return 200 "x;}"; }\nset $a ${b}c;');
  assert.equal(t.items.length, 2);
  assert.equal(t.items[0].items[0].args[1], 'x;}');
  assert.equal(t.items[1].args[1], '${b}c');
});

// ---- compose
const GOOD_COMPOSE = `services:
  app:
    image: registry.example.com/shop:1.4.2
    restart: unless-stopped
    ports: ["127.0.0.1:8080:8080"]
    healthcheck: { test: ["CMD", "/app/health"] }
    logging: { driver: local }
    environment:
      DB_PASSWORD_FILE: /run/secrets/db
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres:18.1
    restart: unless-stopped
    healthcheck:
      test: pg_isready
    logging:
      driver: local
    volumes:
      - data:/var/lib/postgresql
volumes:
  data:
`;
const cp = (name, rule, from, to, good = GOOD_COMPOSE) => pair(name, 'compose.yaml', rule, GOOD_COMPOSE.replace(from, to), good);
test('a sound compose file gives no lead', () => assert.deepEqual(rules('compose.yaml', GOOD_COMPOSE), []));
cp('floating image', 'CP_FLOATING_IMAGE', 'postgres:18.1', 'postgres:latest');
cp('secret', 'CP_SECRET', 'DB_PASSWORD_FILE: /run/secrets/db', 'DB_PASSWORD: hunter2', GOOD_COMPOSE.replace('DB_PASSWORD_FILE: /run/secrets/db', 'DB_PASSWORD: ${DB_PASSWORD:?}'));
cp('database port', 'CP_DATA_PORT', '    volumes:\n      - data', '    ports:\n      - "5432:5432"\n    volumes:\n      - data');
cp('open port', 'CP_OPEN_PORT', '127.0.0.1:8080:8080', '8080:8080');
cp('no restart', 'CP_NO_RESTART', '    restart: unless-stopped\n', '');
cp('no log limit', 'CP_LOG_SIZE', '    logging: { driver: local }\n', '', GOOD_COMPOSE.replace('    logging: { driver: local }\n', '    logging:\n      driver: local\n'));
cp('no health check', 'CP_NO_HEALTH', '    healthcheck:\n      test: pg_isready\n', '');
cp('waits for start only', 'CP_DEPENDS', '    depends_on:\n      db:\n        condition: service_healthy\n', '    depends_on: [db]\n');
cp('no volume', 'CP_DB_NO_VOLUME', '    volumes:\n      - data:/var/lib/postgresql\n', '');
cp('privileged', 'CP_PRIVILEGED', '    restart: unless-stopped\n    ports', '    privileged: true\n    restart: unless-stopped\n    ports');
cp('docker socket', 'CP_DOCKER_SOCKET', '- data:/var/lib/postgresql', '- data:/var/lib/postgresql\n      - /var/run/docker.sock:/var/run/docker.sock');
cp('obsolete version', 'CP_VERSION', 'services:', 'version: "3.8"\nservices:');
const small = GOOD_COMPOSE.replace('registry.example.com/shop:1.4.2', 'mcr.microsoft.com/dotnet/aspnet:10.0');
pair('health tool that a small image lacks', 'compose.yaml', 'CP_HEALTH_TOOL', small.replace('"/app/health"', '"curl", "-f", "http://localhost:8080/health"'), small);
test('flow lists over several lines are read', () => assert.ok(rules('compose.yaml', GOOD_COMPOSE.replace('["127.0.0.1:8080:8080"]', '[\n      "8080:8080",\n    ]')).includes('CP_OPEN_PORT')));
test('a development compose file is judged less strictly', () => assert.deepEqual(rules('docker-compose.dev.yml', 'services:\n  db:\n    image: postgres:18.1\n    ports:\n      - "5432:5432"\n    environment:\n      POSTGRES_PASSWORD: dev\n'), []));
test('yaml anchors and merge keys are followed', () => assert.ok(!rules('compose.yaml', 'x-base: &base\n  restart: always\n  logging:\n    driver: local\nservices:\n  worker:\n    <<: *base\n    image: a:1\n').includes('CP_NO_RESTART')));

// ---- Dockerfile
const GOOD_DOCKER = 'FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build\nRUN dotnet publish -c Release -o /out\nFROM mcr.microsoft.com/dotnet/aspnet:10.0\nCOPY --from=build /out /app\nUSER $APP_UID\nENTRYPOINT ["dotnet", "/app/Shop.dll"]\n';
const df = (name, rule, from, to, good = GOOD_DOCKER) => pair(name, 'Dockerfile', rule, GOOD_DOCKER.replace(from, to), good);
test('a sound Dockerfile gives no lead', () => assert.deepEqual(rules('Dockerfile', GOOD_DOCKER), []));
df('floating base', 'DF_FLOATING_BASE', 'aspnet:10.0', 'aspnet');
df('shell form', 'DF_SHELL_FORM', 'ENTRYPOINT ["dotnet", "/app/Shop.dll"]', 'ENTRYPOINT dotnet /app/Shop.dll');
df('root', 'DF_ROOT', 'USER $APP_UID\n', '');
df('secret', 'DF_SECRET', 'USER $APP_UID', 'ENV API_KEY=abcdef\nUSER $APP_UID', GOOD_DOCKER.replace('USER $APP_UID', 'ARG API_KEY\nUSER $APP_UID'));
df('npm as main process', 'DF_NPM_START', 'ENTRYPOINT ["dotnet", "/app/Shop.dll"]', 'CMD ["npm", "start"]');
df('health tool', 'DF_HEALTH_TOOL', 'USER $APP_UID', 'HEALTHCHECK CMD curl -f http://localhost:8080/health\nUSER $APP_UID', GOOD_DOCKER.replace('USER $APP_UID', 'RUN apt-get install -y curl\nHEALTHCHECK CMD curl -f http://localhost:8080/health\nUSER $APP_UID'));

// ---- workflow
const SHA = 'a'.repeat(40);
const GOOD_FLOW = `on:
  push:
    branches: [main]
permissions:
  contents: read
concurrency:
  group: production
  cancel-in-progress: false
jobs:
  deploy:
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    environment: production
    steps:
      - uses: actions/checkout@${SHA} # v7.0.1
      - name: Ship
        env:
          TITLE: \${{ github.event.head_commit.message }}
        run: |
          set -euo pipefail
          ./deploy.sh "$TITLE"
`;
const W = '.github/workflows/deploy.yml';
const gh = (name, rule, from, to, good = GOOD_FLOW) => pair(name, W, rule, GOOD_FLOW.replace(from, to), good);
test('a sound workflow gives no lead', () => assert.deepEqual(rules(W, GOOD_FLOW), []));
gh('tag instead of SHA', 'GH_UNPINNED', `actions/checkout@${SHA}`, 'someone/ship@v2');
gh('no permissions', 'GH_PERMISSIONS', 'permissions:\n  contents: read\n', '');
gh('write-all', 'GH_WRITE_ALL', 'permissions:\n  contents: read\n', 'permissions: write-all\n');
gh('no timeout', 'GH_NO_TIMEOUT', '    timeout-minutes: 15\n', '');
gh('parallel deployments', 'GH_PARALLEL_DEPLOY', /concurrency:[\s\S]*?false\n/, '');
gh('cancelled deployment', 'GH_CANCELS_DEPLOY', 'cancel-in-progress: false', 'cancel-in-progress: true');
gh('text of a stranger in a command', 'GH_INJECTION', '"$TITLE"', '"${{ github.event.head_commit.message }}"');
gh('pull_request_target', 'GH_TARGET', 'push:\n    branches: [main]', 'pull_request_target:');
pair('code of a stranger with secrets', W, 'GH_RUNS_STRANGER_CODE', GOOD_FLOW.replace('push:\n    branches: [main]', 'pull_request_target:').replace('# v7.0.1', '\n        with:\n          ref: ${{ github.event.pull_request.head.sha }}'), GOOD_FLOW);
gh('hidden failure', 'GH_FAILURE_HIDDEN', './deploy.sh "$TITLE"', 'npm test || true');
gh('step may fail', 'GH_FAILURE_HIDDEN', '      - name: Ship', '      - name: Ship\n        continue-on-error: true');
gh('secret printed', 'GH_PRINTS_SECRET', './deploy.sh "$TITLE"', 'echo ${{ secrets.KEY }}', GOOD_FLOW.replace('./deploy.sh "$TITLE"', 'echo "${{ secrets.KEY }}" | login --stdin'));
gh('tee', 'GH_TEE_HIDES_FAILURE', 'set -euo pipefail\n          ./deploy.sh "$TITLE"', './deploy.sh | tee log', GOOD_FLOW.replace('./deploy.sh "$TITLE"', './deploy.sh | tee log'));
gh('long-lived cloud key', 'GH_LONG_LIVED_KEY', 'TITLE: ${{ github.event.head_commit.message }}', 'K: ${{ secrets.AWS_SECRET_ACCESS_KEY }}');
gh('build on the server', 'GH_BUILD_ON_SERVER', './deploy.sh "$TITLE"', 'ssh app@shop.example.com "git pull && npm ci"', GOOD_FLOW.replace('./deploy.sh "$TITLE"', 'npm ci\n          scp out.tgz app@shop.example.com:/srv/'));
test('line numbers inside a run block are right', () => {
  const text = GOOD_FLOW.replace('./deploy.sh "$TITLE"', 'curl -k https://shop.example.com');
  const l = lint(W, text).leads.find((x) => x.rule === 'SH_TLS_OFF');
  assert.match(text.split('\n')[l.line - 1], /curl -k/);
});

// ---- shell
const S = 'deploy.sh', TOP = '#!/usr/bin/env bash\nset -euo pipefail\n';
const sh = (name, rule, bad, good, path = S) => pair(name, path, rule, TOP + bad, TOP + good);
sh('certificate check off', 'SH_TLS_OFF', 'curl -fsSk https://a.example.com', 'curl -fsS --max-time 10 https://a.example.com');
sh('host key check off', 'SH_HOST_KEY_OFF', 'ssh -o StrictHostKeyChecking=no app@a.example.com', 'ssh -o StrictHostKeyChecking=yes app@a.example.com');
sh('trusts any key', 'SH_SCAN_AND_TRUST', 'ssh-keyscan a.example.com >> ~/.ssh/known_hosts', 'printf "%s\\n" "$KNOWN_HOST" >> ~/.ssh/known_hosts');
sh('chmod 777', 'SH_CHMOD_777', 'chmod -R 777 /srv/shop', 'chmod 750 /srv/shop');
sh('firewall off', 'SH_FIREWALL_OFF', 'ufw disable', 'ufw allow 443/tcp');
sh('volumes deleted', 'SH_DELETE_VOLUMES', 'docker compose down -v', 'docker compose down');
sh('volumes pruned', 'SH_DELETE_VOLUMES', 'docker system prune -af --volumes', 'docker image prune -af --filter "until=240h"');
sh('latest', 'SH_FLOATING_IMAGE', 'docker pull shop:latest', 'docker pull shop:1.4.2');
sh('untested reload', 'SH_RELOAD_UNTESTED', 'systemctl reload nginx', 'nginx -t && systemctl reload nginx');
pair('rm with an empty variable', S, 'SH_RM_VARIABLE', '#!/bin/bash\nset -eo pipefail\nrm -rf "$DIR/"', '#!/bin/bash\nset -eo pipefail\nrm -rf "${DIR:?}/old"');
pair('no errexit', S, 'SH_NO_ERREXIT', '#!/bin/bash\n./a\n', `${TOP}./a\n`);
pair('pipe hides a failed dump', 'backup.sh', 'SH_PIPE_HIDES_FAILURE', '#!/bin/sh\nset -eu\npg_dump shop | gzip > shop.gz\n', `${TOP}pg_dump shop | gzip > shop.gz\n`);

test('a lead can be silenced by name only', () => {
  const bad = `${TOP}# ops-lint: ignore SH_CHMOD_777 scratch folder\nchmod 777 /tmp/x\nufw disable\n`;
  assert.deepEqual(rules(S, bad), ['SH_FIREWALL_OFF']);
  assert.equal(lint(S, bad).ignored, 1);
});
test('secrets are never printed', () => {
  const out = JSON.stringify([lint('a.service', unit('User=shop', 'Environment=API_KEY=TOPSECRET')), lint('compose.yaml', GOOD_COMPOSE.replace('_FILE: /run/secrets/db', ': TOPSECRET'))]);
  assert.ok(!out.includes('TOPSECRET'));
});
test('durations and broken YAML', () => {
  assert.equal(seconds('1min 30s'), 90);
  assert.equal(seconds('infinity'), Infinity);
  assert.ok(Number.isNaN(seconds('soon')));
  assert.doesNotThrow(() => yaml('- a\n\t- : [\n  x: |\n'));
});
test('every rule is tested here and carries an ID from the catalogue', () => {
  const src = readFileSync(script('lint-ops.mjs'), 'utf8'), own = readFileSync(fileURLToPath(import.meta.url), 'utf8');
  const names = new Set([...src.matchAll(/'((?:SD|TM|NG|CP|DF|GH|SH)_[A-Z0-9_]+)'/g)].map((m) => m[1]));
  assert.ok(names.size > 50);
  for (const n of names) assert.ok(own.includes(n), `${n} has no test`);
  const dir = join(root, 'skills', 'ai-pitfalls', 'references');
  const catalogue = readdirSync(dir).filter((f) => f !== 'coverage.md').map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
  const coverage = readFileSync(join(dir, 'coverage.md'), 'utf8');
  for (const f of ['lint-ops.mjs', 'check-url.mjs', 'check-backups.mjs']) for (const m of readFileSync(script(f), 'utf8').matchAll(/OP-\d\d/g)) {
    assert.ok(catalogue.includes(`### ${m[0]} `), `${m[0]} in ${f} is not in the catalogue`);
  }
  for (const n of names) assert.ok(coverage.includes(n), `${n} is not in coverage.md`);
});

// ---- backups
const NOW = Date.parse('2026-12-28T12:00:00Z');
const manifest = () => JSON.parse(readFileSync(join(root, 'assets', 'backup-manifest.example.json'), 'utf8'));
const ids = (m) => backups(m, NOW).problems.map((p) => p.id);
test('the example manifest is sound', () => assert.deepEqual(backups(manifest(), NOW).problems, []));
test('OP-37 missing part', () => { const m = manifest(); m.backups = m.backups.filter((b) => b.part !== 'uploads'); assert.deepEqual(ids(m), ['OP-37']); });
test('OP-38 failed, old, empty or shrunk', () => {
  let m = manifest(); m.backups.push({ part: 'database', finished: '2026-12-28T09:00:00Z', ok: false, bytes: 1, place: 'offsite' }); assert.deepEqual(ids(m), ['OP-38']);
  m = manifest(); m.backups[0].finished = '2026-12-25T01:00:00Z'; assert.deepEqual(ids(m), ['OP-38']);
  m = manifest(); m.backups[0].bytes = 0; assert.deepEqual(ids(m), ['OP-38']);
  m = manifest(); m.backups.push({ ...m.backups[0], finished: '2026-12-27T01:00:00Z', bytes: 984549376 }); assert.deepEqual(ids(m), ['OP-38']);
});
test('OP-39 no drill, old drill, slow drill, no time', () => {
  let m = manifest(); m.restore_drills = []; assert.equal(ids(m).filter((i) => i === 'OP-39').length, 4);
  m = manifest(); m.restore_drills[0].date = '2026-01-01T00:00:00Z'; assert.ok(ids(m).includes('OP-39'));
  m = manifest(); m.restore_drills[0].minutes = 500; assert.ok(ids(m).includes('OP-39'));
  m = manifest(); delete m.restore_drills[0].minutes; assert.ok(ids(m).includes('OP-39'));
});
test('OP-40 and OP-41 place and key', () => {
  let m = manifest(); m.places[1].server_can_delete = true; assert.ok(ids(m).every((i) => i === 'OP-40') && ids(m).length);
  m = manifest(); m.places[1].off_server = false; assert.ok(ids(m).includes('OP-40'));
  m = manifest(); m.key_kept_outside_server = false; assert.deepEqual(ids(m), ['OP-41']);
});
test('a manifest with wrong dates or no parts is refused, not passed', () => {
  assert.ok(backups({}, NOW).bad.length);
  assert.ok(backups([], NOW).bad.length);
  let m = manifest(); m.backups[0].finished = '2026-12-28T01:10:00'; assert.ok(backups(m, NOW).bad.length);
  m = manifest(); m.backups[0].finished = '2030-01-01T00:00:00Z'; assert.ok(backups(m, NOW).bad.length);
});

// ---- command line
const run = (file, args, env = {}) => new Promise((done) => {
  const p = spawn(process.execPath, [script(file), ...args], { env: { ...process.env, ...env } });
  let out = '';
  p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  p.on('close', (code) => done({ code, out }));
});
test('--help, no input and missing input', async () => {
  for (const f of ['lint-ops.mjs', 'check-url.mjs', 'check-backups.mjs']) {
    const h = await run(f, ['--help']);
    assert.equal(h.code, 0); assert.match(h.out, /usage:/);
    assert.equal((await run(f, [])).code, 2);
  }
  assert.equal((await run('lint-ops.mjs', ['no such folder'])).code, 2);
  assert.equal((await run('check-backups.mjs', ['no such file.json'])).code, 2);
  assert.equal((await run('check-url.mjs', ['ftp://a.example.com'])).code, 2);
  assert.equal((await run('check-url.mjs', ['https://user:pw@a.example.com'])).code, 2);
});
test('a folder with spaces is scanned, dependencies are skipped and nothing is written', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ops lint '));
  try {
    mkdirSync(join(dir, 'node_modules')); mkdirSync(join(dir, 'my files'));
    writeFileSync(join(dir, 'node_modules', 'x.sh'), 'ufw disable');
    writeFileSync(join(dir, 'my files', 'x.sh'), 'ufw disable');
    const before = readdirSync(dir, { recursive: true }).join();
    const r = await run('lint-ops.mjs', [dir]);
    assert.equal(r.code, 1);
    assert.match(r.out, /1 lead\(s\) in 1 file/); assert.match(r.out, /Skipped 1 .*node_modules/);
    assert.equal(readdirSync(dir, { recursive: true }).join(), before);
  } finally { rmSync(dir, { recursive: true }); }
});

// ---- outside check, against a server in this process only
async function serve(handler, options) {
  const s = options ? https.createServer(options, handler) : http.createServer(handler);
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  return { port: s.address().port, close: () => { s.closeAllConnections(); s.close(); } };
}
test('check-url: status, text, version, redirect, limits', async () => {
  let hits = 0;
  const s = await serve((q, a) => {
    hits++;
    if (q.url === '/loop') { a.writeHead(302, { location: '/loop' }); return a.end(); }
    if (q.url.startsWith('/chain')) { a.writeHead(302, { location: `/chain${hits}` }); return a.end(); }
    if (q.url === '/away') { a.writeHead(302, { location: 'http://other.example.com/' }); return a.end(); }
    if (q.url === '/slow') return undefined;
    if (q.url === '/big') return a.end(Buffer.alloc(3_000_000, 97));
    if (q.url === '/version') return a.end('{"version":"1.4.2"}');
    if (q.url === '/down') { a.statusCode = 502; return a.end(); }
    return a.end('Welcome');
  });
  const at = (p) => `http://127.0.0.1:${s.port}${p}`;
  try {
    let r = await run('check-url.mjs', [at('/?token=TOPSECRET'), '--expect-text', 'Welcome', '--version-path', '/version', '--expect-version', '1.4.2']);
    assert.match(r.out, /1\.4\.2/); assert.ok(!r.out.includes('TOPSECRET'));
    assert.match(r.out, /1 problem\(s\), 2 request/); // plain HTTP only
    r = await run('check-url.mjs', [at('/'), '--expect-text', 'Shop', '--version-path', '/version', '--expect-version', '9.9']);
    assert.match(r.out, /expected text is not on the page \(OP-01\)/); assert.match(r.out, /another version is running/);
    assert.match((await run('check-url.mjs', [at('/down')])).out, /status 502/);
    assert.match((await run('check-url.mjs', [at('/loop')])).out, /redirects to itself/);
    assert.match((await run('check-url.mjs', [at('/away')])).out, /another host/);
    assert.match((await run('check-url.mjs', [at('/slow'), '--timeout', '1'])).out, /no complete answer in 1 s/);
    assert.match((await run('check-url.mjs', [at('/big')])).out, /-> 200/);
    hits = 0;
    assert.match((await run('check-url.mjs', [at('/chain')])).out, /too many redirects/);
    assert.ok(hits <= 8);
  } finally { s.close(); }
});
const hasOpenssl = spawnSync('openssl', ['version']).status === 0;
test('check-url: certificate refused, accepted and close to its end', { skip: hasOpenssl ? false : 'openssl is not installed' }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ops-tls-'));
  try {
    for (const [name, days] of [['short', 5], ['long', 60]]) {
      const conf = join(dir, 'c.cnf');
      writeFileSync(conf, '[req]\ndistinguished_name=dn\nx509_extensions=v\nprompt=no\n[dn]\nCN=127.0.0.1\n[v]\nsubjectAltName=IP:127.0.0.1\nbasicConstraints=critical,CA:TRUE\n');
      const g = spawnSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', String(days), '-config', conf, '-keyout', join(dir, `${name}.key`), '-out', join(dir, `${name}.crt`)]);
      assert.equal(g.status, 0, String(g.stderr));
      const s = await serve((q, a) => a.end('Welcome'), { key: readFileSync(join(dir, `${name}.key`)), cert: readFileSync(join(dir, `${name}.crt`)) });
      try {
        const u = `https://127.0.0.1:${s.port}/`;
        assert.match((await run('check-url.mjs', [u])).out, /certificate not accepted.*OP-16/);
        const r = await run('check-url.mjs', [u, '--expect-text', 'Welcome'], { NODE_EXTRA_CA_CERTS: join(dir, `${name}.crt`) });
        assert.match(r.out, new RegExp(`${days === 5 ? '[45]' : '(?:59|60)'} days left`));
        assert.equal(r.code, days === 5 ? 1 : 0, r.out);
      } finally { s.close(); }
    }
  } finally { rmSync(dir, { recursive: true }); }
});

// ---- the plugin itself
const files = readdirSync(root, { recursive: true }).map((f) => join(root, f)).filter((f) => statSync(f).isFile());
const words = (t) => t.split(/\s+/).filter(Boolean).length;
test('session note: short, fixed, local', () => {
  const r = spawnSync(process.execPath, [script('session-context.mjs')], { encoding: 'utf8', input: '' });
  assert.equal(r.status, 0); assert.ok(words(r.stdout) <= 70);
  assert.ok(!/import|fetch|readFile/.test(readFileSync(script('session-context.mjs'), 'utf8')));
});
test('scripts never write, run other programs, or switch checks off', () => {
  for (const f of files.filter((x) => /[\\/]scripts[\\/].*\.mjs$/.test(x))) {
    const t = readFileSync(f, 'utf8');
    assert.ok(!/child_process|writeFile|appendFile|unlink|\brmSync|mkdir|rejectUnauthorized/.test(t), f);
    if (!f.endsWith('check-url.mjs')) assert.ok(!/node:(?:http|https|net|dns|tls)|\bfetch\(/.test(t), f);
  }
});
test('skills, references, links and paths', () => {
  for (const d of readdirSync(join(root, 'skills'))) {
    const t = readFileSync(join(root, 'skills', d, 'SKILL.md'), 'utf8');
    const desc = t.match(/^description: (.*)$/m)[1];
    assert.equal(t.match(/^name: (.*)$/m)[1], d);
    assert.ok(desc.length <= 350, `${d}: ${desc.length}`);
    assert.match(desc, /[\u0600-\u06FF]/);
    if (d !== 'learn') assert.match(t, /^## Prove it/m, d);
    assert.ok(words(t) <= 650, `${d}: ${words(t)}`);
  }
  for (const f of files.filter((x) => x.endsWith('.md'))) {
    const t = readFileSync(f, 'utf8');
    if (/references/.test(f)) assert.ok(words(t) <= 1200, `${f}: ${words(t)}`);
    for (const m of t.matchAll(/\]\((?!https?:|#)([^)\s]+)\)/g)) assert.ok(existsSync(join(dirname(f), m[1].split('#')[0])), `${f}: ${m[1]}`);
    for (const m of t.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+)/g)) assert.ok(existsSync(join(root, m[1])), `${f}: ${m[1]}`);
  }
});
test('catalogue, coverage and evals agree', () => {
  const dir = join(root, 'skills', 'ai-pitfalls', 'references');
  const text = readdirSync(dir).filter((f) => f !== 'coverage.md').map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
  const list = [...text.matchAll(/^### (OP-\d\d) /gm)].map((m) => m[1]).sort();
  assert.equal(new Set(list).size, list.length);
  assert.ok(list.length >= 30);
  const rows = [...readFileSync(join(dir, 'coverage.md'), 'utf8').matchAll(/^\| (OP-\d\d) /gm)].map((m) => m[1]).sort();
  assert.deepEqual(rows, list);
  for (const block of text.split(/^### /m).slice(1)) for (const part of ['**Writes**', '**Looks right**', '**Breaks**', '**Detect**', '**Instead**', '**Control (']) assert.ok(block.includes(part), `${block.slice(0, 40)}: ${part}`);
  const { cases } = JSON.parse(readFileSync(join(root, 'evals', 'cases.json'), 'utf8'));
  assert.ok(cases.length >= 11);
  assert.ok(cases.filter((c) => c.kind !== 'do').length >= 3);
  for (const c of cases) { for (const p of c.probes) assert.ok(list.includes(p), p); assert.ok(existsSync(join(root, 'skills', c.skill, 'SKILL.md'))); }
  for (const f of files.filter((x) => /\.(?:md|json)$/.test(x))) for (const m of readFileSync(f, 'utf8').matchAll(/OP-\d\d/g)) assert.ok(list.includes(m[0]), `${f}: ${m[0]}`);
});
