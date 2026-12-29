#!/usr/bin/env node
// Lints systemd units, Nginx files, Compose files, Dockerfiles, GitHub workflows and shell scripts for mistakes that hurt in production.
// Reads files only. Prints leads, never values of settings. It does not replace systemd-analyze, nginx -t, docker compose config or actionlint.
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { child, list, nginx, seconds, text, unit, yaml } from './lib/parse.mjs';

const HELP = `usage: lint-ops.mjs <file or folder>... [--json]
Checks systemd units, Nginx files, Compose files, Dockerfiles, GitHub workflows and shell scripts.
Each line: file:line  ID  RULE  fix|check  message. "fix": almost always wrong. "check": depends on your case.
IDs are explained in skills/ai-pitfalls. Silence one lead with a comment on the same line or the line above:
  # ops-lint: ignore RULE_NAME reason
Exit code: 0 no leads, 1 leads, 2 wrong usage. Reads only; runs and sends nothing.`;
const SKIP = new Set(['node_modules', 'bin', 'obj', 'dist', '.git', 'vendor', '.angular', '.next', 'coverage', '.venv', 'venv']);
const SECRET_NAME = /(?:passw(?:or)?d|pwd|secret|token|api_?key|private_?key|access_?key|connectionstrings?__)/i;
const NOT_SECRET_NAME = /(?:_FILE|_PATH|_DIR|_TTL|_EXPIR\w*|_LENGTH|_URL)$/i;
const literalSecret = (name, value) => {
  const v = value.trim().replace(/^["']|["']$/g, '');
  if (!v || /^\$|^\$\{|^%|^</.test(v) || NOT_SECRET_NAME.test(name)) return false;
  if (/connectionstrings?__/i.test(name)) return /(?:password|pwd)\s*=\s*[^;$\s{]/i.test(v);
  return SECRET_NAME.test(name) && !/^(?:true|false|\d{1,4})$/i.test(v);
};

export function kindOf(path, content) {
  const p = path.replace(/\\/g, '/'), name = basename(p);
  if (/\.service$|\.timer$|\.(?:service|timer)\.d\/[^/]+\.conf$/.test(p)) return 'systemd';
  if (/\.github\/workflows\/[^/]+\.ya?ml$/.test(p)) return 'workflow';
  if (/^(?:docker-)?compose[\w.-]*\.ya?ml$/i.test(name)) return 'compose';
  if (/^(?:Dockerfile|Containerfile)(?:[.-][\w.-]+)?$|\.dockerfile$/i.test(name) && !/ignore$/.test(name)) return 'docker';
  if (/\.(?:sh|bash)$/.test(name) || (!name.includes('.') && /^#!.*\b(?:ba|da)?sh\b/.test(content))) return 'shell';
  if ((/\.conf$|\.nginx$|\.vhost$/.test(name) || /\/(?:nginx|sites-(?:available|enabled)|conf\.d|snippets)\//.test(p)) && /^\s*(?:server|upstream|location|proxy_pass|proxy_set_header|http)\b[^=\n]*[{;]/m.test(content)) return 'nginx';
  return null;
}

// ---------- systemd
function systemd(src, path, ctx) {
  const e = unit(src), out = [];
  const put = (line, id, rule, level, msg) => out.push({ line, id, rule, level, msg });
  const get = (k, s) => e.filter((x) => x.key === k && (!s || x.section === s));
  const last = (k, s) => get(k, s).at(-1);
  const val = (k, s) => last(k, s)?.value ?? '';
  const dropIn = /\.d[\\/]/.test(path);
  for (const x of e) {
    if (/^(?!Exec|Environment|Description|Documentation)/.test(x.key) && /\s#/.test(x.value)) put(x.line, 'OP-14', 'SD_INLINE_COMMENT', 'fix', `systemd has no comments at the end of a line: the text becomes part of ${x.key}. Put it on its own line`);
    if (/^Exec/.test(x.key) && /(?:\s(?:\|\|?|&&|>>?|2>&1|&)(?:\s|$)|\s2?>>?\s*\/)/.test(x.value) && !/\b(?:ba|da)?sh\s+-\w*c\b/.test(x.value)) put(x.line, 'OP-14', 'SD_SHELL_SYNTAX', 'fix', `${x.key} is not run by a shell: pipes, redirects and && arrive as arguments. Use a script`);
    if (x.key === 'StartLimitIntervalSec' && x.section === 'Service') put(x.line, 'OP-14', 'SD_WRONG_SECTION', 'fix', 'StartLimitIntervalSec belongs in [Unit]; here it is ignored. Confirm with systemd-analyze verify');
    if (x.key === 'Environment') for (const m of x.value.matchAll(/"?([A-Za-z_]\w*)=("[^"]*"|'[^']*'|[^"]*"|\S+)/g)) if (literalSecret(m[1], m[2])) put(x.line, 'OP-19', 'SD_SECRET', 'fix', `${m[1]} has a literal value in the unit, which every local user can read (systemctl show). Use LoadCredential or a file only the service can read; change the secret`);
    if (/^Exec|^Environment$/.test(x.key) && /\bdotnet\s+(?:run|watch)\b|\bng\s+serve\b|\bnpm\s+run\s+(?:dev|start:dev|serve)\b|\bvite\b(?!\s+preview)|ASPNETCORE_ENVIRONMENT=Development|DOTNET_ENVIRONMENT=Development|NODE_ENV=development|\bflask\s+run\b|\bnodemon\b/.test(x.value)) put(x.line, 'OP-25', 'SD_DEV_MODE', 'check', 'development server or development mode in a unit');
  }
  if (/\.timer$/.test(path)) {
    const cal = last('OnCalendar', 'Timer');
    if (cal && !/^(?:1|yes|true|on)$/i.test(val('Persistent', 'Timer'))) put(cal.line, 'OP-34', 'TM_NOT_PERSISTENT', 'check', 'a run missed while the machine was off is skipped silently. Persistent=true catches up');
    return out;
  }
  const exec = last('ExecStart', 'Service');
  if (!exec || dropIn) return out;
  const oneshot = val('Type', 'Service') === 'oneshot';
  const restart = val('Restart', 'Service') || 'no';
  if (!oneshot) {
    if (restart === 'no') put(last('Restart', 'Service')?.line ?? exec.line, 'OP-12', 'SD_NO_RESTART', 'fix', 'the service stays down after a crash. Set Restart=on-failure (or always) with RestartSec');
    const template = /@\.service$/.test(path);
    const other = ['.timer', '.socket', '.path'].some((x) => existsSync(path.replace(/\.service$/, x)));
    if (!get('WantedBy', 'Install').length && !get('RequiredBy', 'Install').length && !get('Alias', 'Install').length && !other && !template) put(exec.line, 'OP-12', 'SD_NOT_ENABLED', 'fix', 'no [Install] section: it cannot be enabled and will not start after a reboot');
    if (!val('User', 'Service') && !/^(?:1|yes|true|on)$/i.test(val('DynamicUser', 'Service'))) put(exec.line, 'OP-19', 'SD_ROOT', 'check', 'runs as root: no User= or DynamicUser=');
    if (restart !== 'no') {
      const wait = val('RestartSec', 'Service') ? seconds(val('RestartSec', 'Service')) : 0.1;
      const window = val('StartLimitIntervalSec', 'Unit') || val('StartLimitInterval') ? seconds(val('StartLimitIntervalSec', 'Unit') || val('StartLimitInterval')) : 10;
      const burst = +(val('StartLimitBurst') || 5);
      if (window && wait * burst < window) put(last('RestartSec', 'Service')?.line ?? last('Restart', 'Service').line, 'OP-13', 'SD_GIVES_UP', 'check', `${burst} quick failures within ${window}s and systemd stops trying for good. Raise RestartSec, or watch for the failed state`);
    }
    if (/^SIGKILL$|^9$/.test(val('KillSignal', 'Service')) || val('KillMode', 'Service') === 'none') put((last('KillSignal', 'Service') ?? last('KillMode', 'Service')).line, 'OP-07', 'SD_HARD_KILL', 'fix', 'requests in progress are cut, or processes are left behind, at every stop');
    const stop = last('TimeoutStopSec', 'Service');
    if (stop) {
      const need = /\bdotnet\b/.test(exec.value) ? 30 : 10;
      if (seconds(stop.value) < need) put(stop.line, 'OP-07', 'SD_SHORT_STOP', 'check', need === 30 ? 'shorter than the 30 seconds .NET allows itself to shut down by default; systemd kills it first' : 'little time to finish requests before the kill');
    }
  }
  return out;
}

// ---------- Nginx
function nginxFile(src) {
  const out = [];
  const put = (line, id, rule, level, msg) => out.push({ line, id, rule, level, msg });
  let tree;
  try { tree = nginx(src); } catch (e) { put(e.line ?? 1, 'OP-14', 'NG_SYNTAX', 'fix', `${e.message}. Confirm with nginx -t`); return out; }
  const all = [];
  (function walk(n) { for (const c of n.items) { all.push(c); walk(c); } })(tree);
  const upstreams = new Set(all.filter((d) => d.name === 'upstream').map((d) => d.args[0]));
  const own = (n, name) => n.items.filter((d) => d.name === name);
  const above = (n, name) => { for (let p = n.parent; p; p = p.parent) if (own(p, name).length) return own(p, name); return []; };
  const level = (n, name) => { for (let p = n; p; p = p.parent) if (own(p, name).length) return p; return null; };
  const key = (d) => (d.args[0] ?? '').toLowerCase();
  const seen = new Set();
  for (const d of all) {
    if (d.name === 'proxy_pass' && !seen.has(d.parent)) {
      seen.add(d.parent);
      let loc = d.parent;
      while (loc && loc.name === 'if') loc = loc.parent;
      const at = level(loc, 'proxy_set_header');
      const have = at ? own(at, 'proxy_set_header').map(key) : [];
      const inherited = above(at ?? loc, 'proxy_set_header').map(key);
      const lost = at ? [...new Set(inherited)].filter((h) => !have.includes(h)) : [];
      let included = false;
      for (let p = loc; p && !included; p = p.parent) included = own(p, 'include').some((i) => !/mime\.types/.test(i.args[0] ?? ''));
      if (lost.length && at === loc && !own(loc, 'include').length) put(own(loc, 'proxy_set_header')[0].line, 'OP-15', 'NG_HEADERS_LOST', 'fix', `one proxy_set_header here switches off all inherited ones; no longer sent: ${lost.join(', ')}`);
      else if (!included) {
        const missing = [['host', 'Host'], ['x-forwarded-for', 'X-Forwarded-For'], ['x-forwarded-proto', 'X-Forwarded-Proto']].filter(([h]) => !have.includes(h)).map(([, n]) => n);
        if (missing.length) put(d.line, 'OP-15', 'NG_FORWARDED', 'check', `the application does not learn ${missing.join(', ')}: wrong links, redirect loops, one address for all visitors`);
      }
      const target = (d.args[0] ?? '').match(/^https?:\/\/(\[[^\]]+\]|[^/:$]+)(?=[/:]|$)/i)?.[1];
      if (target && !upstreams.has(target) && target.includes('.') && !/^[\d.]+$|^\[/.test(target) && !/\.localhost$/.test(target)) put(d.line, 'OP-23', 'NG_NAME_ONCE', 'check', 'the name is looked up once, at start or reload. If its address can change, use an upstream with "resolve" and a zone (1.27.3 or later), or a variable with a resolver');
      else if (target && !upstreams.has(target) && !target.includes('.') && !/^(?:localhost|unix)$/.test(target) && !target.startsWith('[')) put(d.line, 'OP-23', 'NG_NAME_ONCE', 'check', 'a container or service name, looked up once: after it is recreated with another address Nginx answers 502 until a reload');
    }
    if (d.name === 'proxy_set_header' && key(d) === 'x-forwarded-for' && /^\$http_x_forwarded_for$/.test(d.args[1] ?? '')) put(d.line, 'OP-15', 'NG_SPOOFED_ADDRESS', 'fix', 'passes on what the visitor sent, so anyone chooses their own address. At the first proxy use $remote_addr');
    if (d.name === 'proxy_ssl_verify' && d.args[0] === 'off') put(d.line, 'OP-52', 'NG_VERIFY_OFF', 'check', 'the certificate of the backend is not checked');
    if (d.name === 'listen' && d.args.includes('http2') && !out.some((x) => x.rule === 'NG_OLD_HTTP2')) put(d.line, 'OP-49', 'NG_OLD_HTTP2', 'check', '"listen ... http2" is deprecated since 1.25.1; use "http2 on;"');
    if (d.name === 'ssl' && d.args[0] === 'on') put(d.line, 'OP-49', 'NG_OLD_SSL', 'fix', 'the "ssl on" directive was removed in 1.25.1; use "listen 443 ssl"');
    if (d.block && /^(?:location|server|if)$/.test(d.name) && own(d, 'add_header').length) {
      const have = own(d, 'add_header').map(key);
      const lost = [...new Set(above(d, 'add_header').map(key))].filter((h) => !have.includes(h));
      let merge = false;
      for (let p = d; p; p = p.parent) { const m = own(p, 'add_header_inherit').at(-1); if (m) { merge = m.args[0] === 'merge'; break; } }
      if (lost.length && !merge && !own(d, 'include').length) put(own(d, 'add_header')[0].line, 'OP-15', 'NG_ADD_HEADER_LOST', 'fix', `one add_header here switches off all inherited ones; lost: ${lost.join(', ')}. Repeat them, or "add_header_inherit merge" (1.29.3 or later)`);
    }
  }
  const pass = all.find((d) => d.name === 'proxy_pass');
  if (pass && !all.some((d) => d.name === 'client_max_body_size')) put(pass.line, 'OP-15', 'NG_BODY_LIMIT', 'check', 'client_max_body_size is not set here: uploads over 1 MB get 413 before they reach the application');
  return out;
}

// ---------- images, shared by Compose, Dockerfile and shell
const floating = (image) => {
  if (!image || /\$/.test(image) || /@sha256:/.test(image) || image === 'scratch') return false;
  const tag = image.split('/').at(-1).split(':')[1];
  return !tag || tag === 'latest';
};
const DATA_PORTS = { 5432: 'PostgreSQL', 3306: 'MySQL', 1433: 'SQL Server', 6379: 'Redis', 27017: 'MongoDB', 9200: 'Elasticsearch', 5672: 'RabbitMQ', 15672: 'RabbitMQ admin', 11211: 'Memcached', 2375: 'Docker API' };
const DB_IMAGE = /(?:^|\/)(?:postgres|postgis|mysql|mariadb|mongo|mssql\/server|server|percona)(?::|@|$)/;
const isDb = (image) => DB_IMAGE.test(image) && (!/(?:^|\/)server(?::|@|$)/.test(image) || /mssql/.test(image));

function compose(src, path) {
  const out = [], t = yaml(src);
  const put = (line, id, rule, level, msg) => out.push({ line, id, rule, level, msg });
  const services = child(t, 'services')?.items ?? [];
  const local = /(?:^|[._-])(?:dev|development|local|test|tests|ci|override|e2e)(?=[._-])/i.test(basename(path));
  const version = child(t, 'version');
  if (version) put(version.line, 'OP-49', 'CP_VERSION', 'check', 'the top-level "version" is obsolete and ignored');
  const oneTime = new Set(), noLogs = [], noHealth = [];
  for (const s of services) for (const d of child(s, 'depends_on')?.items ?? []) if (text(child(d, 'condition')) === 'service_completed_successfully') oneTime.add(d.key);
  for (const s of services) {
    const image = text(child(s, 'image')), extended = child(s, 'extends');
    if (floating(image) && !child(s, 'build')) put(child(s, 'image').line, 'OP-05', 'CP_FLOATING_IMAGE', local ? 'check' : 'fix', `${s.key}: no fixed version. The next pull can bring another one, and "back" has no name`);
    for (const e of child(s, 'environment')?.items ?? []) {
      const pair = e.key === '-' ? text(e).match(/^([^=]+)=(.*)$/s) : [0, e.key, text(e)];
      if (pair && literalSecret(pair[1], pair[2]) && !local) put(e.line, 'OP-19', 'CP_SECRET', 'fix', `${s.key}: ${pair[1]} has a literal value. Use "secrets:" or a variable from outside the repository; change the secret`);
    }
    if (local) continue;
    if (text(child(s, 'privileged')) === 'true') put(child(s, 'privileged').line, 'OP-19', 'CP_PRIVILEGED', 'fix', `${s.key}: privileged gives the container the machine`);
    for (const v of child(s, 'volumes')?.items ?? []) if (/docker\.sock/.test(text(v) + text(child(v, 'source')))) put(v.line, 'OP-19', 'CP_DOCKER_SOCKET', 'check', `${s.key}: access to the Docker socket equals root on the machine`);
    if (isDb(image) && !child(s, 'volumes')) put(s.line, 'OP-37', 'CP_DB_NO_VOLUME', 'fix', `${s.key}: a database without a volume loses its data when the container is recreated`);
    for (const p of child(s, 'ports')?.items ?? []) {
      const short = text(p).replace(/\/(?:tcp|udp)$/, '');
      const target = child(p, 'target') ? text(child(p, 'target')) : short.split(':').at(-1);
      const published = child(p, 'target') ? text(child(p, 'published')) : short.split(':').at(-2);
      const bound = child(p, 'target') ? !!child(p, 'host_ip') : /^(?:127\.|\[::1\]|localhost|10\.|192\.168\.|\$\{?\w*(?:IP|ADDR|BIND|HOST))/i.test(short);
      if (bound || !published) continue;
      if (DATA_PORTS[target]) put(p.line, 'OP-20', 'CP_DATA_PORT', 'fix', `${s.key}: ${DATA_PORTS[target]} is published on every address, and Docker goes around ufw. Remove the port, or bind it to 127.0.0.1`);
      else if (!/^(?:80|443)$/.test(published)) put(p.line, 'OP-20', 'CP_OPEN_PORT', 'check', `${s.key}: port ${published} is reachable from outside, past the proxy and ufw. Behind a proxy on the same machine bind it to 127.0.0.1`);
    }
    if (extended || oneTime.has(s.key) || child(s, 'profiles') || /migrat|(?:^|[-_])(?:init|seed|setup|backup)(?:$|[-_])/i.test(s.key)) continue;
    if (!child(s, 'restart') && !child(s, 'deploy', 'restart_policy') || text(child(s, 'restart')) === 'no') put(s.line, 'OP-12', 'CP_NO_RESTART', 'fix', `${s.key}: no restart policy, so it stays down after a crash or a reboot`);
    const driver = text(child(s, 'logging', 'driver'));
    if (!child(s, 'logging', 'options', 'max-size') && (!driver || driver === 'json-file')) noLogs.push(s);
    const h = child(s, 'healthcheck');
    if (!h && (child(s, 'ports') || child(s, 'expose') || services.some((o) => child(o, 'depends_on', s.key) || list(child(o, 'depends_on')).includes(s.key)))) noHealth.push(s);
    if (h && isDb(image) === false && /\b(?:curl|wget)\b/.test([text(child(h, 'test')), ...list(child(h, 'test'))].join(' ')) && /aspnet|chiseled|distroless/.test(image)) put(h.line, 'OP-26', 'CP_HEALTH_TOOL', 'check', `${s.key}: does this image contain curl or wget? Without it the container is always unhealthy`);
    const dep = child(s, 'depends_on');
    if (dep && list(dep).some((n) => services.some((o) => o.key === n && isDb(text(child(o, 'image')))))) put(dep.line, 'OP-26', 'CP_DEPENDS', 'check', `${s.key}: the short form waits for the database container to start, not to be ready. Use condition: service_healthy`);
  }
  if (noLogs.length) put(noLogs[0].line, 'OP-18', 'CP_LOG_SIZE', 'check', `no log limit for: ${noLogs.map((s) => s.key).join(', ')}. Docker's default keeps logs without end, unless daemon.json on the server sets a limit`);
  if (noHealth.length) put(noHealth[0].line, 'OP-02', 'CP_NO_HEALTH', 'check', `no healthcheck for: ${noHealth.map((s) => s.key).join(', ')}. Compose cannot tell "started" from "works"; images may bring their own`);
  return out;
}

function docker(src) {
  const out = [];
  const put = (line, id, rule, level, msg) => out.push({ line, id, rule, level, msg });
  const lines = src.replace(/\r/g, '').split('\n'), ins = [];
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i].trim();
    const at = i + 1;
    if (!l || l.startsWith('#')) continue;
    while (/\\$/.test(l) && i + 1 < lines.length) { const n = lines[++i].trim(); l = l.slice(0, -1) + (n.startsWith('#') ? ' \\' : ` ${n}`); }
    const m = l.match(/^(\w+)\s+(.*)$/s);
    if (m) ins.push({ op: m[1].toUpperCase(), arg: m[2].trim(), line: at });
  }
  const stages = new Set();
  let from = null;
  for (const x of ins) {
    if (x.op === 'FROM') {
      const [image, as, name] = x.arg.replace(/^(?:--\S+\s+)+/, '').split(/\s+/);
      if (floating(image) && !stages.has(image.toLowerCase())) put(x.line, 'OP-05', 'DF_FLOATING_BASE', 'fix', 'base image without a fixed version: the same commit builds another image tomorrow');
      if (/^as$/i.test(as ?? '')) stages.add(name.toLowerCase());
      from = { ...x, image, rest: [] };
    } else from?.rest.push(x);
    if (/^(?:ENV|ARG)$/.test(x.op)) for (const m of x.arg.matchAll(/([A-Za-z_]\w*)[= ]("[^"]*"|\S+)/g)) if (literalSecret(m[1], m[2])) put(x.line, 'OP-19', 'DF_SECRET', 'fix', `${m[1]} stays readable in the image. Use a build secret; change the secret`);
  }
  if (!from) return out;
  const run = [...from.rest].reverse().find((x) => x.op === 'ENTRYPOINT') ?? [...from.rest].reverse().find((x) => x.op === 'CMD');
  const cmd = [...from.rest].reverse().find((x) => x.op === 'CMD');
  if (run && !/^\[/.test(run.arg) && !/^exec\s/.test(run.arg)) put(run.line, 'OP-07', 'DF_SHELL_FORM', 'fix', `${run.op} in shell form: the shell receives SIGTERM, the application does not, and every stop ends in a kill. Use ["program", "argument"]`);
  for (const x of new Set([run, cmd])) if (x && /^\[?\s*"?(?:npm|yarn|pnpm)\b/.test(x.arg)) put(x.line, 'OP-07', 'DF_NPM_START', 'check', 'a package manager as the main process adds a layer that can lose signals; start node directly');
  const h = from.rest.find((x) => x.op === 'HEALTHCHECK');
  if (h && /\b(curl|wget)\b/.test(h.arg) && /aspnet|chiseled|distroless/.test(from.image) && !from.rest.some((x) => x.op === 'RUN' && /\b(?:curl|wget)\b/.test(x.arg))) put(h.line, 'OP-26', 'DF_HEALTH_TOOL', 'check', 'does the final image contain curl or wget? Without it the container is always unhealthy');
  if (!from.rest.some((x) => x.op === 'USER') && !stages.has(from.image?.toLowerCase()) && !/nonroot|distroless|chiseled/.test(from.image)) put(from.line, 'OP-19', 'DF_ROOT', 'check', 'the final stage has no USER; unless the base image sets one, the process is root');
  return out;
}

// ---------- shell lines, also used for "run:" in workflows
const LINES = [
  ['OP-52', 'SH_TLS_OFF', 'fix', /\bcurl\b[^|;&]*\s(?:-[a-zA-Z]*k[a-zA-Z]*|--insecure)(?:\s|$)|\bwget\b[^|;&]*--no-check-certificate|NODE_TLS_REJECT_UNAUTHORIZED=['"]?0|http\.sslVerify\s*=?\s*false/, 'certificate check switched off: it hides the fault you want to see'],
  ['OP-52', 'SH_HOST_KEY_OFF', 'fix', /StrictHostKeyChecking[= ](?:no|off)|UserKnownHostsFile[= ]\/dev\/null/, 'any machine can pretend to be the server. Store the known host key'],
  ['OP-52', 'SH_SCAN_AND_TRUST', 'check', /\bssh-keyscan\b[^|;&]*>>?/, 'trusts whatever answers at that moment. Store the key once, after comparing it'],
  ['OP-52', 'SH_CHMOD_777', 'fix', /\bchmod\s+(?:-\w+\s+)*0?777\b/, 'everyone may write. Give the service account the folder instead'],
  ['OP-21', 'SH_FIREWALL_OFF', 'fix', /\bufw\s+(?:--force\s+)?(?:disable|reset)\b|\biptables\s+(?:-F|--flush)\b|\bsetenforce\s+0\b|\bnft\s+flush\s+ruleset\b/, 'opens the machine to make something work'],
  ['OP-45', 'SH_DELETE_VOLUMES', 'fix', /\bdocker\s+(?:system|volume)\s+prune\b[^|;&]*(?:--volumes|\s-\w*a|--all)[^|;&]*(?:--volumes)|\bdocker\s+system\s+prune\b[^|;&]*--volumes|\bdocker[ -]compose\b[^|;&]*\bdown\b[^|;&]*\s(?:-v|--volumes)(?:\s|$)|\bdocker\s+volume\s+(?:rm|prune)\b/, 'deletes volumes, which may hold the database'],
  ['OP-05', 'SH_FLOATING_IMAGE', 'check', /\bdocker\s+(?:pull|run|push|tag)\b[^|;&]*:latest(?:\s|$)/, '"latest" has no way back'],
];
function shellLines(body, first, put, strict) {
  const rows = body.split('\n');
  rows.forEach((l, i) => {
    if (/^\s*#/.test(l)) return;
    for (const [id, rule, level, re, msg] of LINES) if (re.test(l)) put(first + i, id, rule, level, msg);
    if (!strict.nounset && /\brm\s+-\w*r\w*\s+[^|;&\n]*"?\$(?:\w+|\{\w+\})"?(?:\/|\s*$|")/.test(l)) put(first + i, 'OP-45', 'SH_RM_VARIABLE', 'fix', 'if the variable is empty this deletes another folder. Use ${NAME:?} and set -u');
    if (!strict.pipefail && /\b(?:pg_dump|pg_dumpall|mysqldump|mongodump|tar|restic|sqlcmd|dotnet\s+(?:test|build|publish)|npm\s+(?:test|run))\b[^|;]*\|(?!\|)/.test(l)) put(first + i, 'OP-38', 'SH_PIPE_HIDES_FAILURE', 'fix', 'without pipefail only the last command of the pipe counts: a failed dump or test looks like success');
  });
}
function shell(src, path) {
  const out = [], put = (line, id, rule, level, msg) => out.push({ line, id, rule, level, msg });
  const s = src.replace(/\r/g, '');
  const flags = [...s.matchAll(/^\s*set\s+((?:-\w+|\s|[a-z]+)+)/gm)].map((m) => m[1]).join(' ') + ' ' + (s.match(/^#!.*/)?.[0].match(/\s-\w+/g) ?? []).join(' ');
  const strict = { errexit: /-\w*e|errexit/.test(flags), nounset: /-\w*u|nounset/.test(flags), pipefail: /pipefail/.test(flags) };
  shellLines(s, 1, put, strict);
  if (!strict.errexit && /deploy|release|backup|restore|migrat|publish/i.test(basename(path))) put(1, 'OP-30', 'SH_NO_ERREXIT', 'fix', 'goes on after a failed step and ends with success. Start with set -euo pipefail');
  if (!/\bnginx\s+(?:-\w+\s+)*-t\b/.test(s)) s.split('\n').forEach((l, i) => { if (!/^\s*#/.test(l) && /\bnginx\s+-s\s+reload\b|\bsystemctl\s+(?:reload|restart)\s+nginx\b/.test(l)) put(i + 1, 'OP-14', 'SH_RELOAD_UNTESTED', 'check', 'run nginx -t first: a restart with a broken file takes every site down'); });
  return out;
}

function workflow(src) {
  const out = [], t = yaml(src);
  const put = (line, id, rule, level, msg) => out.push({ line, id, rule, level, msg });
  const jobs = child(t, 'jobs')?.items ?? [];
  const on = child(t, 'on');
  const events = [...(on?.items ?? []).map((n) => (n.key === '-' ? text(n) : n.key)), text(on)];
  const target = events.includes('pull_request_target') || events.includes('workflow_run');
  if (events.includes('pull_request_target')) put(on.line, 'OP-29', 'GH_TARGET', 'check', 'pull_request_target runs with secrets and write access for pull requests from strangers');
  const top = child(t, 'permissions');
  if (text(top) === 'write-all') put(top.line, 'OP-28', 'GH_WRITE_ALL', 'fix', 'every job may change everything in the repository');
  const noTimeout = [], noPerm = [], official = [];
  let deploys = null;
  const defaultShell = text(child(t, 'defaults', 'run', 'shell'));
  for (const j of jobs) {
    const perm = child(j, 'permissions');
    if (text(perm) === 'write-all') put(perm.line, 'OP-28', 'GH_WRITE_ALL', 'fix', `${j.key}: may change everything in the repository`);
    if (!top && !perm) noPerm.push(j);
    if (!child(j, 'uses') && !child(j, 'timeout-minutes')) noTimeout.push(j);
    if (child(j, 'environment') || /deploy|release/i.test(j.key)) deploys ??= j;
    if (text(child(j, 'continue-on-error')) === 'true') put(child(j, 'continue-on-error').line, 'OP-30', 'GH_FAILURE_HIDDEN', 'check', `${j.key}: the workflow is green when this job fails`);
    const uses = [child(j, 'uses'), ...(child(j, 'steps')?.items ?? []).map((s) => child(s, 'uses'))].filter(Boolean);
    for (const u of uses) {
      const ref = text(u);
      if (/^\.{1,2}\//.test(ref) || /@[0-9a-f]{40}$/i.test(ref) || /@sha256:/.test(ref)) continue;
      const first = /^(?:actions|github)\//.test(ref);
      if (first) official.push({ line: u.line, name: ref.split('@')[0] });
      else put(u.line, 'OP-27', 'GH_UNPINNED', 'fix', `${ref.split('@')[0]}: a tag of a third party can be moved to other code. Pin the full commit SHA`);
    }
    for (const s of child(j, 'steps')?.items ?? []) {
      if (text(child(s, 'continue-on-error')) === 'true') put(child(s, 'continue-on-error').line, 'OP-30', 'GH_FAILURE_HIDDEN', 'check', `${j.key}: this step may fail without anyone seeing it`);
      const ref = text(child(s, 'with', 'ref'));
      if (target && /pull_request\.head|workflow_run\.head|github\.head_ref/.test(ref)) put(child(s, 'with', 'ref').line, 'OP-29', 'GH_RUNS_STRANGER_CODE', 'fix', 'checks out code from the pull request in a workflow that has secrets');
      const run = child(s, 'run'), script = child(s, 'with', 'script');
      for (const n of [run, script].filter(Boolean)) {
        const body = n.value, first = n.blockStart ?? n.line;
        body.split('\n').forEach((l, i) => {
          if (/\$\{\{[^}]*(?:github\.head_ref|github\.event\.(?:issue|pull_request|comment|review|discussion|head_commit|commits|workflow_run)\b[^}]*\b(?:title|body|ref|label|message|name|email|head_branch|description|default_branch)\b)[^}]*\}\}/.test(l)) put(first + i, 'OP-29', 'GH_INJECTION', 'fix', 'text written by a stranger becomes part of the command. Pass it through env and use "$NAME"');
        });
      }
      if (!run) continue;
      const first = run.blockStart ?? run.line, body = run.value;
      const sh = text(child(s, 'shell')) || text(child(j, 'defaults', 'run', 'shell')) || defaultShell;
      const strict = { pipefail: /^bash$/.test(sh) || /pipefail/.test(body + sh), nounset: /set\s+-\w*u|nounset/.test(body) };
      if (/pwsh|powershell/.test(sh)) continue;
      shellLines(body, first, put, strict);
      body.split('\n').forEach((l, i) => {
        if (/^\s*#/.test(l)) return;
        if (/\|\|\s*(?:true|:|exit 0)\s*$/.test(l)) put(first + i, 'OP-30', 'GH_FAILURE_HIDDEN', 'check', 'the result of this command is thrown away');
        if (/\b(?:echo|printf|cat <<<)\b[^>|]*\$\{\{\s*secrets\./.test(l) && !/>|\|/.test(l.replace(/\$\{\{.*?\}\}/g, ''))) put(first + i, 'OP-56', 'GH_PRINTS_SECRET', 'fix', 'prints a secret; masking does not cover changed forms of it');
        if (/\|\s*tee\b/.test(l) && !strict.pipefail && !/pg_dump|dotnet|npm/.test(l)) put(first + i, 'OP-30', 'GH_TEE_HIDES_FAILURE', 'check', 'without "shell: bash" a pipe into tee reports success whatever happened');
      });
      if (/\bssh\b|\bscp\b|appleboy|\brsync\b/.test(body) && /\bgit\s+pull\b|\bnpm\s+(?:ci|install|run\s+build)\b|\bdotnet\s+(?:build|publish)\b|\bdocker\s+(?:compose\s+)?build\b/.test(body) && /\bssh\b[\s\S]*(?:\bgit\s+pull\b|\bnpm\s+(?:ci|i|install|run\s+build)\b|\bdotnet\s+(?:build|publish)\b|\bdocker\s+(?:compose\s+)?build\b)/.test(body)) put(first, 'OP-06', 'GH_BUILD_ON_SERVER', 'check', 'builds on the production server: another result than the tested one, and it uses the memory of the live site');
    }
  }
  const keys = [...src.matchAll(/secrets\.(AWS_SECRET_ACCESS_KEY|AZURE_CREDENTIALS|AZURE_CLIENT_SECRET|GCP_SA_KEY|GCP_CREDENTIALS|GOOGLE_CREDENTIALS)\b/g)];
  if (keys.length) put(src.slice(0, keys[0].index).split('\n').length, 'OP-28', 'GH_LONG_LIVED_KEY', 'check', `${keys[0][1]}: a stored cloud key that never expires. OpenID Connect gives one for a few minutes`);
  if (official.length) put(official[0].line, 'OP-27', 'GH_UNPINNED', 'check', `by tag, not by commit SHA: ${[...new Set(official.map((x) => x.name))].join(', ')}`);
  if (noPerm.length) put(noPerm[0].line, 'OP-28', 'GH_PERMISSIONS', 'check', `no permissions set for: ${noPerm.map((j) => j.key).join(', ')}. The token gets the default of the repository, which may be write`);
  if (noTimeout.length) put(noTimeout[0].line, 'OP-30', 'GH_NO_TIMEOUT', 'check', `no timeout-minutes for: ${noTimeout.map((j) => j.key).join(', ')}. A stuck job runs up to 6 hours`);
  if (deploys) {
    const c = child(t, 'concurrency') ?? child(deploys, 'concurrency');
    if (!c) put(deploys.line, 'OP-09', 'GH_PARALLEL_DEPLOY', 'fix', `${deploys.key}: two deployments can run at the same time. Add a concurrency group`);
    else if (text(child(c, 'cancel-in-progress')) === 'true') put(child(c, 'cancel-in-progress').line, 'OP-09', 'GH_CANCELS_DEPLOY', 'fix', 'a new run stops the previous one in the middle of its deployment');
  }
  return out;
}

const CHECK = { systemd, nginx: nginxFile, compose, docker, shell, workflow };
export function lint(path, content) {
  const kind = kindOf(path, content);
  if (!kind) return null;
  const lines = content.split(/\r?\n/);
  const ignored = (h) => [lines[h.line - 1], lines[h.line - 2]].some((l) => new RegExp(`ops-lint:\\s*ignore\\s+[\\w, ]*\\b${h.rule}\\b`).test(l ?? ''));
  const all = CHECK[kind](content, path);
  const leads = all.filter((h) => !ignored(h));
  return { kind, leads: leads.sort((a, b) => a.line - b.line), ignored: all.length - leads.length };
}

function collect(path, files, skipped) {
  const s = lstatSync(path);
  if (s.isSymbolicLink()) { skipped.push(`${path} (link)`); return; }
  if (s.isFile()) { files.push(path); return; }
  if (!s.isDirectory()) return;
  for (const d of readdirSync(path)) {
    if (SKIP.has(d)) { skipped.push(join(path, d)); continue; }
    collect(join(path, d), files, skipped);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), json = args.includes('--json');
  const paths = args.filter((a) => a !== '--json');
  if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  if (!paths.length || paths.some((p) => p.startsWith('-'))) { console.error(HELP); process.exit(2); }
  const files = [], skipped = [], results = [];
  for (const p of paths) {
    if (!existsSync(p)) { console.error(`not found: ${p}`); process.exit(2); }
    collect(p, files, skipped);
  }
  const counts = {};
  let ignored = 0;
  for (const f of files) {
    if (lstatSync(f).size > 1_000_000) continue;
    let content;
    try { content = readFileSync(f, 'utf8'); } catch { skipped.push(`${f} (cannot read)`); continue; }
    const r = lint(resolve(f), content);
    if (!r) continue;
    counts[r.kind] = (counts[r.kind] ?? 0) + 1;
    ignored += r.ignored;
    for (const h of r.leads) results.push({ file: relative(process.cwd(), resolve(f)) || f, ...h });
  }
  if (json) console.log(JSON.stringify({ checked: counts, leads: results, ignored, skipped }, null, 2));
  else {
    for (const h of results) console.log(`${h.file}:${h.line}  ${h.id}  ${h.rule}  ${h.level}  ${h.msg}`);
    const n = Object.values(counts).reduce((a, b) => a + b, 0);
    console.log(`\n${results.length} lead(s) in ${n} file(s): ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ') || 'nothing of a known kind found'}.${ignored ? ` ${ignored} silenced by comment.` : ''}`);
    if (skipped.length) console.log(`Skipped ${skipped.length} folder(s) or link(s): ${[...new Set(skipped.map((s) => basename(s)))].slice(0, 8).join(', ')}`);
    if (n) console.log('Not a syntax check: also run systemd-analyze verify, nginx -t, docker compose config --quiet, actionlint.');
  }
  process.exit(results.length ? 1 : 0);
}
