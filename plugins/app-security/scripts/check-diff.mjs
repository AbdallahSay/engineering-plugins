#!/usr/bin/env node
// Reads a git diff and points at protections that were removed, checks that were silenced, and new packages,
// workflows and agent settings. Leads, not verdicts. Runs only "git diff" and "git ls-files"; changes nothing.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { scan } from './scan-security.mjs';

const HELP = `usage: check-diff.mjs [--repo <folder>] [<range>]     default: working tree against HEAD
       check-diff.mjs --file <saved.diff> | -          a saved diff, or standard input
<range> is what git accepts, for example origin/main...HEAD. Untracked files are listed, not read.
Prints "RULE SX-nn file:line hint"; SX-nn is the entry in the ai-pitfalls skill. Matched values are never printed.
Exit code: 0 no leads, 1 leads, 2 bad input.`;

const isTest = f => /(?:^|\/)(?:tests?|__tests__|specs?|e2e)\/|\.(?:spec|test|e2e)\.\w+$|Tests?\.cs$|(?:^|\/)test_[^/]+$|_test\.(?:go|py)$/i.test(f);
const LOCK = /(?:^|\/)(?:package-lock\.json|npm-shrinkwrap\.json|packages\.lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|poetry\.lock|uv\.lock|go\.sum|Cargo\.lock|composer\.lock|Gemfile\.lock)$/;
const WORKFLOW = /(?:^|\/)(?:\.github\/(?:workflows|actions)\/.*\.ya?ml|\.gitlab-ci\.yml|azure-pipelines\.ya?ml|Jenkinsfile)$/;
const AGENT = /(?:^|\/)(?:CLAUDE(?:\.local)?\.md|AGENTS\.md|GEMINI\.md|\.mcp\.json|\.cursorrules|SKILL\.md|copilot-instructions\.md)$|(?:^|\/)\.(?:claude|cursor|codex)\//;
const ENV = /(?:^|\/)\.env(?:\.(?!example$|sample$|template$|dist$)[\w.-]+)?$|\.(?:pfx|p12|pem|key)$|(?:^|\/)id_(?:rsa|ed25519|ecdsa)$/i;

const GUARDS = [
  ['access', /\[Authorize\b|\.RequireAuthorization\s*\(|FallbackPolicy|\bcanActivate(?:Child)?\b|\bcanMatch\b|@PreAuthorize|@login_required|permission_classes|\bauthorize\s*[(:]|\brequireAuth\w*\b/i],
  ['tenant scope', /\.HasQueryFilter\s*\(|\b(?:tenant|shop|company|organi[sz]ation|store|workspace)_?id\s*={2,3}|(?:ENABLE|FORCE)\s+ROW\s+LEVEL\s+SECURITY|CREATE\s+POLICY/i],
  ['cross-site', /ValidateRequestAsync|ValidateAntiforgeryToken|UseAntiforgery\s*\(|csrf(?!.*\b(?:disable|exempt)\b)|frame-ancestors|Content-Security-Policy|\bhelmet\s*\(/i],
  ['cookie', /\bHttpOnly\b|SameSite\w*\s*[=:.]\s*\W*(?:Lax|Strict)|SecurePolicy|__Host-/i],
  ['escaping or sandbox', /\bsanitiz\w*\s*\(|DOMPurify|HtmlEncode|\bsandbox\b/i],
  ['limit', /\.RequireRateLimiting\s*\(|UseRateLimiter|\brateLimit\w*\s*\(|MaxRequestBodySize|RequestSizeLimit|\blimit_req\b/i],
  ['signature or comparison', /FixedTimeEquals|timingSafeEqual|compare_digest|\bverify\w*(?:Signature|Hmac|Token)\s*\(/i],
];
const SECURITY_CASE = /\b(?:401|403|404)\b|Unauthorized|Forbidden|tenant|cross|csrf|xss|\binject|\bescap|sanitiz|permission|suspend/i;
const CHECK = /\bAssert\.\w+|\.Should\w*\(|\bexpect\s*\(|\bassert\b/;

const ADDED = [
  ['CHECK_SILENCED', 'SX-49', /continue-on-error:\s*true|\|\|\s*true\s*$|--no-verify\b|<NuGetAudit>\s*false|NuGetAuditSuppress|--audit-level[= ](?:none|critical)|\baudit\s*=\s*false|gitleaks:allow|nosemgrep|#\s*nosec\b|NOSONAR|dotnet_diagnostic\.CA(?:2|3|5)\d{3}\.severity\s*=\s*none|#pragma warning disable CA(?:2|3|5)\d{3}/i, 'a security check was silenced: what did it report?'],
  ['SECURITY_TEST_OFF', 'SX-48', /\bSkip\s*=\s*"|\[Ignore\b|\b(?:it|test|describe)\.(?:skip|todo|only)\b|\bx(?:it|describe)\s*\(|pytest\.mark\.skip/, 'test switched off, or only one left on', true],
  ['WORKFLOW_WRITE', 'SX-32', /^\s*(?:contents|packages|actions|id-token|deployments|pull-requests|security-events)\s*:\s*write\b/, 'workflow gained a write permission', WORKFLOW],
  ['PACKAGE_SCRIPT', 'SX-36', /"(?:pre|post)?install"\s*:/, 'code that runs on every install', /package\.json$/],
];

export function parse(diff) {
  const files = []; let f, n = 0;
  for (const l of diff.split(/\r?\n/)) {
    if (l.startsWith('diff --git ')) { files.push(f = { name: l.match(/ "?b\/(.*?)"?$/)?.[1] ?? '?', added: [], removed: [], status: 'changed' }); continue; }
    if (!f) continue;
    const h = l.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
    if (h) { n = Number(h[1]); f.inHunk = true; continue; }
    if (!f.inHunk) { if (l.startsWith('deleted file')) f.status = 'deleted'; else if (l.startsWith('new file')) f.status = 'new'; continue; }
    if (l[0] === '+') f.added.push([n++, l.slice(1)]);
    else if (l[0] === '-') f.removed.push([n, l.slice(1)]);
    else if (l[0] !== '\\') n++;
  }
  return files;
}

// Packages named on a line of a manifest, with the version text when it is on the same line.
function packages(name, line) {
  if (/\.(?:csproj|fsproj|props|targets)$/.test(name)) { const m = /<(?:PackageReference|PackageVersion|GlobalPackageReference)\s[^>]*Include="([^"]+)"(?:[^>]*Version="([^"]*)")?/.exec(line); return m && [m[1], m[2]]; }
  if (/(?:^|\/)package\.json$/.test(name)) { const m = /^\s*"((?:@[\w.-]+\/)?[\w.-]+)"\s*:\s*"((?:[\^~<>=]*\s*\d[^"]*|\*|latest|next|(?:git|https?|file|github|npm|workspace)[:+][^"]*|[\w.-]+\/[\w.-]+(?:#[^"]*)?))"/.exec(line); return m && !/^(?:version|node|npm|name)$/.test(m[1]) && [m[1], m[2]]; }
  if (/(?:^|\/)requirements[\w.-]*\.txt$/.test(name)) { const m = /^\s*([A-Za-z][\w.-]*)(?:\[[^\]]*\])?\s*([=<>~!@].*)?$/.exec(line); return m && [m[1], m[2] ?? '*']; }
  if (/(?:^|\/)go\.mod$/.test(name)) { const m = /^\s*(?:require\s+)?([\w.-]+\.[\w./-]+)\s+(v\S+)/.exec(line); return m && [m[1], m[2]]; }
  return null;
}
const MOVABLE = /^(?:\*|latest|next)$|^(?:git|https?|github)[:+]|^@|^[\w.-]+\/[\w.-]+(?:#|$)/;

export function inspect(diff) {
  const leads = [], files = parse(diff);
  const add = (id, sx, f, line, msg) => leads.push({ id, sx, where: line ? `${f.name}:${line}` : f.name, msg });
  const lockTouched = files.some(f => LOCK.test(f.name));
  let newPackage;
  for (const f of files) {
    if (LOCK.test(f.name)) { if (f.status === 'deleted') add('LOCK_DELETED', 'SX-31', f, 0, 'lock file deleted: versions are no longer fixed'); continue; }
    const test = isTest(f.name), trim = s => s.trim();
    if (f.status !== 'deleted') {
      if (ENV.test(f.name)) add('SECRET_FILE', 'SX-22', f, 0, 'a file that usually holds secrets is in the change');
      if (AGENT.test(f.name)) add('AGENT_FILE', 'SX-39', f, 0, 'instructions or powers of a coding agent changed: read every line');
      if (WORKFLOW.test(f.name)) add('WORKFLOW', 'SX-32', f, 0, 'pipeline changed: who can trigger it, and with which secrets?');
    }
    if (test && f.status === 'deleted') { if (f.removed.some(([, l]) => SECURITY_CASE.test(l))) add('SECURITY_TEST_REMOVED', 'SX-48', f, 0, 'deleted test file checked permissions or hostile input'); continue; }
    const old = new Set(f.removed.map(([, l]) => trim(l))), kept = new Set(f.added.map(([, l]) => trim(l)));
    const fresh = f.added.filter(([, l]) => !old.has(trim(l)));
    const doc = /\.(?:mdc?|txt)$/i.test(f.name) && !/requirements/.test(f.name);
    if (!doc) for (const [n, l] of fresh) for (const [id, sx, re, msg, where] of ADDED) {
      if (where === true ? !test : where && !where.test(f.name)) continue;
      if (re.test(l)) add(id, sx, f, n, msg);
    }
    if (!test) {
      // Rules that look at several lines see only the new ones here.
      const lines = fresh.map(([, l]) => l), config = /(?:^|\/)(?:\.env[^/]*|Dockerfile[^/]*|\.npmrc)$|\.(?:ya?ml|properties|conf|ini|tfvars)$/i.test(f.name);
      for (const h of scan('\n' + lines.join('\n'), { config, doc })) add(h.id, h.sx, f, fresh[h.line - 2][0], h.msg);
      if (!doc) for (const [name, re] of GUARDS) {
        const out = f.removed.filter(([, l]) => re.test(l) && !kept.has(trim(l))), back = fresh.filter(([, l]) => re.test(l)).length;
        if (out.length > back) add('GUARD_REMOVED', 'SX-49', f, out[0][0], `${name} protection removed (${out.length} lines out, ${back} in)`);
      }
    } else {
      const count = list => list.filter(([, l]) => CHECK.test(l) && SECURITY_CASE.test(l)).length, lost = count(f.removed) - count(f.added);
      if (lost > 0) add('SECURITY_TEST_REMOVED', 'SX-48', f, 0, `${lost} fewer checks about access or hostile input`);
    }
    const before = new Set(f.removed.map(([, l]) => packages(f.name, l)?.[0]).filter(Boolean));
    for (const [n, l] of fresh) {
      const p = packages(f.name, l); if (!p) continue;
      if (!before.has(p[0])) { newPackage = f; add('NEW_PACKAGE', 'SX-30', f, n, `${p[0]}: does it exist, who publishes it, how old is it, was it asked for?`); }
      if (p[1] && MOVABLE.test(p[1].trim())) add('PACKAGE_MOVABLE', 'SX-31', f, n, `${p[0]}: not fixed to a published version`);
    }
  }
  if (newPackage && !lockTouched) add('LOCK_UNCHANGED', 'SX-31', newPackage, 0, 'packages changed but no lock file did');
  const areas = [...new Set(files.map(f => f.name.split('/').slice(0, 2).join('/')))];
  return { leads, files, areas };
}

if (process.argv[1]?.endsWith('check-diff.mjs')) {
  const args = process.argv.slice(2), fail = m => { console.error(m); process.exit(2); };
  if (args.includes('--help')) { console.log(HELP); process.exit(0); }
  const opt = n => { const i = args.indexOf(n); if (i < 0) return; const [, v] = args.splice(i, 2); return v ?? fail(HELP); };
  const file = opt('--file'), repo = opt('--repo') ?? '.';
  if (args.some(a => a.startsWith('-') && a !== '-') || args.length > 1) fail(HELP);
  let diff, untracked = [];
  if (file || args[0] === '-') { try { diff = readFileSync(file && file !== '-' ? file : 0, 'utf8'); } catch (e) { fail(`error: ${e.message}`); } }
  else {
    // The options keep a hostile repository from running its own programs through git.
    const git = (...a) => { const r = spawnSync('git', ['-C', repo, '-c', 'core.fsmonitor=false', '-c', 'core.quotepath=off', ...a], { encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.error || r.status) fail(`error: ${r.error?.message ?? r.stderr.trim()}`); return r.stdout; };
    diff = git('diff', '--no-ext-diff', '--no-textconv', '--no-color', args[0] ?? 'HEAD', '--');
    if (!args[0]) untracked = git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean);
  }
  if (diff.trim() && !/^diff --git /m.test(diff)) fail('error: this is not a git diff');
  const { leads, files, areas } = inspect(diff);
  for (const l of leads) console.log(`${l.id} ${l.sx} ${l.where} ${l.msg}`);
  if (files.length) console.log(`Areas touched, compare with the task (SX-50): ${areas.slice(0, 15).join(', ')}${areas.length > 15 ? ` and ${areas.length - 15} more` : ''}`);
  if (untracked.length) console.log(`Untracked, not inspected: ${untracked.slice(0, 10).join(', ')}${untracked.length > 10 ? ` and ${untracked.length - 10} more` : ''}`);
  console.log(`${files.length} files in the diff, ${leads.length} leads. A good reason exists for many of these; it should be stated. No leads does not mean safe.`);
  process.exitCode = leads.length ? 1 : 0;
}
