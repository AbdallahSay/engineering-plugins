#!/usr/bin/env node
// Pattern scanner for common web security mistakes. Produces leads, not verdicts. Never prints matched values.
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

const HELP = `usage: scan-security.mjs [--no-tests] <path>...
Reads source, configuration, workflow and Markdown files and prints "RULE SX-nn file:line hint".
SX-nn is the entry in the ai-pitfalls skill. Matched values are never printed. Changes and sends nothing.
--no-tests   leave out test files. Exit code: 0 no leads, 1 leads, 2 bad input.`;

const EXT = new Set(['.cs', '.cshtml', '.razor', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue', '.svelte', '.html', '.java', '.kt', '.go', '.py', '.php', '.rb', '.json', '.yml', '.yaml', '.config', '.conf', '.properties', '.env', '.pem', '.key', '.sh', '.ps1', '.xml', '.csproj', '.props', '.tf', '.tfvars', '.ini', '.npmrc', '.sql', '.md', '.mdc']);
const CONFIG = /(?:^|[\\/])(?:\.env[^\\/]*|Dockerfile[^\\/]*|\.npmrc|\.cursorrules)$|\.(?:ya?ml|properties|conf|ini|env|tfvars)$/i;
const SKIP = new Set(['node_modules', '.git', 'bin', 'obj', 'dist', 'build', 'vendor', '.next', '.angular', 'coverage', '.venv', 'venv']);
const RETURN = '(?:return_?(?:url|to)|redirect_?(?:url|uri|to)?|next_?(?:url)?|continue|callback_?url)';
const FROM_URL = '(?:req(?:uest)?\\.query|searchParams|query(?:Param)?Map|queryParams|\\$_GET|route\\.query)';

const KEY = '(?:password|passwd|pwd|secret|(?:api|signing|access|private|secret)_?key)';
const PLACEHOLDER = /^(?:\$|[<{(%*[]|changeme|your|example|xxx|placeholder|dummy)/i;
// Paths, translation keys, constants and plain words are labels, not secrets.
const LABEL = /^(?:[./]|[A-Z][A-Z_]*$|[A-Za-z][a-z]*(?:[-_.][A-Za-z][a-z]*)*$)/;
const inQuotes = new RegExp(`${KEY}["']?\\s*[:=]\\s*(["'])([^\\s"']{8,})\\1`, 'gi');
const inConfig = new RegExp(`^\\s*(?:export\\s+|ENV\\s+|-\\s+)?[\\w.-]*${KEY}[\\w.-]*\\s*[:=]\\s*()([^\\s"'#]{8,})\\s*(?:#.*)?$`, 'gi');
const inConnection = /(?:password|pwd)\s*=\s*()([^;"'\s]{6,})(?=[;"']|\s*$)/gi;
const inUrl = /\b[a-z][a-z0-9+.-]{1,20}:\/\/[^\s:/@"']{1,100}:()([^\s@"'/]{3,200})@/gi;
export function literalSecret(l, config = false) {
  const found = (re, label) => [...l.matchAll(re)].some(m => !PLACEHOLDER.test(m[2]) && !(label && LABEL.test(m[2])));
  return found(inQuotes, true) || (config && found(inConfig, true)) || found(inUrl)
    || (/\b(?:server|data source|host|user(?: id)?|uid|database)\s*=/i.test(l) && found(inConnection));
}

const TENANT = '(?:tenant|organi[sz]ation|org|company|shop|store|workspace)';
const MODEL_TEXT = '(?:completion|llm|modelOutput|ai(?:Response|Output|Reply|Text|Answer)|generated(?:Sql|Code|Html|Query|Command))';
const near = (all, i, n) => all.slice(i, i + n).join(' ').slice(0, 2000);
// Emoji flags are built from the same invisible characters, so they are removed first. A mark at the very start is a byte order mark.
const HIDDEN = /[\u{E0000}-\u{E007F}\u{202A}-\u{202E}\u{2066}-\u{2069}\u{200B}\u{2060}\u{FEFF}]/u;
const hidden = (l, _, all, i) => HIDDEN.test((i ? l : l.replace(/^\uFEFF/, '')).replace(/\u{1F3F4}[\u{E0020}-\u{E007F}]+/gu, ''));
// A second filter without a name replaces the first one on the same entity.
const filterReplaced = (l, _, all, i) => {
  const e = /Entity<(\w+)>\s*\(\s*\)\s*\.HasQueryFilter\s*\(\s*(?!["'])/.exec(l)?.[1];
  return !!e && all.slice(0, i).some(p => new RegExp(`Entity<${e}>\\s*\\(\\s*\\)\\s*\\.HasQueryFilter\\s*\\(\\s*(?!["'])`).test(p));
};
// Words inside plain quotes are messages; only names and template parts can carry a value.
const secretLogged = l => {
  const call = /(?:\blog(?:ger)?\w*\.\w+|\bconsole\.\w+|\bprint|Console\.Write(?:Line)?)\s*\((.*)/i.exec(l)?.[1];
  if (!call) return false;
  const values = call.replace(/(?<!\$)"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '').replace(/`[^`]*`?/g, t => (t.match(/\$\{[^}]*\}/g) ?? []).join(' '));
  return /\b(?:\w*password|access_?token|refresh_?token|id_?token|api_?key|client_?secret|connection_?string|req(?:uest)?\.(?:body|headers|cookies))\b/i.test(values);
};

export const RULES = [
  ['SECRET', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_\w{40,}|\b(?:sk|rk)_live_[A-Za-z0-9]{10,}|\bsk-ant-[\w-]{20,}|\bxox[abprs]-[\w-]{10,}|\bAIza[\w-]{35}/, 'credential in a file: rotate it', 'SX-22'],
  ['PASSWORD', literalSecret, 'literal password or key?', 'SX-22'],
  ['PUBLIC_SECRET', /\b(?:NEXT_PUBLIC|VITE|REACT_APP)_\w*(?:SECRET|PRIVATE|PASSWORD|SERVICE_ROLE)/, 'this variable is shipped to every browser', 'SX-23'],
  ['TRUST_BYPASS', /bypassSecurityTrust\w+\s*\(/, 'Angular protection switched off: who controls the value?', 'SX-14'],
  ['RAW_HTML', /\[(?:innerHTML|outerHTML|srcdoc)\]|\.(?:inner|outer)HTML\s*\+?=(?!=)|setProperty\s*\([^,\n]*,\s*['"](?:inner|outer)HTML|dangerouslySetInnerHTML|\bv-html\b|\{@html\b|insertAdjacentHTML\s*\(|document\.write(?:ln)?\s*\(|Html\.Raw\s*\(|\(MarkupString\)|new MarkupString\s*\(/, 'raw HTML: sanitised, and from whom?', 'SX-14'],
  ['CODE_FROM_TEXT', /\beval\s*\(|\bnew Function\s*\(|\bset(?:Timeout|Interval)\s*\(\s*['"`]/, 'text run as code', 'SX-17'],
  ['TOKEN_STORAGE', /(?:local|session)Storage\s*(?:\.setItem\s*\([^\n]*|\[[^\]\n]*|\.\w*)(?:token|jwt|session|password|secret)/i, 'credential readable by any script', 'SX-12'],
  ['OPEN_REDIRECT', new RegExp(`(?:\\bRedirect\\s*\\(|\\.redirect\\s*\\(|location(?:\\.href)?\\s*=(?!=)|location\\.(?:assign|replace)\\s*\\(|window\\.open\\s*\\()(?!\\s*["'\`]/\\w)[^;\\n]{0,60}(?:\\b${RETURN}\\b|${FROM_URL})`, 'i'), 'redirect to an address from the request', 'SX-15'],
  ['MESSAGE_ANY', /\.postMessage\s*\([^;\n]*,\s*['"]\*['"]/, "message sent to any origin", 'SX-15'],
  ['MESSAGE_ORIGIN', /addEventListener\s*\(\s*['"]message['"]|['"]window:message['"]|\bwindow\.onmessage\s*=/, 'is event.origin compared with an exact list?', 'SX-15'],
  ['FRAME', (l, _, all, i) => /<iframe\b/i.test(l) && /<iframe\b(?![^>]*\bsandbox\b)/i.test(all.slice(i, i + 12).join(' ').slice(0, 4000)), 'embedded frame without sandbox', 'SX-15'],
  ['CORS_ANY', /AllowAnyOrigin\s*\(|WithOrigins\s*\(\s*"\*"|Access-Control-Allow-Origin[^;\n]*headers(?:\.origin|\[['"]origin)|SetIsOriginAllowed\s*\(\s*\w+\s*=>\s*true|Access-Control-Allow-Origin['"]?\s*[:,=]?\s*['"]?\*|\bcors\s*\(\s*\)|\borigin\s*:\s*(?:true|['"]\*['"])/i, 'any site may read responses', 'SX-24'],
  ['SQL_TEXT', /Sql(?:Query)?Raw(?:Async)?(?:<\w+>)?\s*\(\s*(?:\$@?|@\$)"[^"]*\{\w|(?<!\b(?:FromSql|FromSqlInterpolated|ExecuteSql(?:Interpolated)?(?:Async)?|SqlQuery)(?:<\w+>)?\s*\(\s*)(?:(?:\$@?|@\$)"{1,3}|\bf"{1,3})\s*(?:SELECT|INSERT INTO|UPDATE|DELETE FROM|EXEC)\b[^"\n]*\{\w|(?:SELECT|INSERT INTO|UPDATE|DELETE FROM)\b[^"'`\n]*(?:["']\s*\+\s*\w|\$\{)/, 'SQL built from text', 'SX-16'],
  ['SHELL', /(?:(?<!\.)\b|\b(?:child_process|cp)\.)exec(?:Sync)?\s*\(\s*(?:`[^`]*\$\{|['"][^'"]*['"]\s*\+)|shell\s*[:=]\s*true|\bos\.system\s*\(/i, 'shell command built from text?', 'SX-17'],
  ['TLS_OFF', /rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED|DangerousAcceptAnyServerCertificateValidator|ServerCertificate(?:Custom)?ValidationCallback\s*\+?=[^;\n]*true|TrustServerCertificate\s*=\s*true|verify\s*=\s*False/i, 'certificate check disabled', 'SX-25'],
  ['TOKEN_CHECK_OFF', /Validate(?:Issuer|Audience|Lifetime|IssuerSigningKey)\s*=\s*false|RequireSignedTokens\s*=\s*false/, 'token check disabled', 'SX-11'],
  ['WEAK_RANDOM', /(?:token|otp|secret|password|nonce)\w*\s*[:=][^;\n]*(?:Math\.random|new Random\s*\(|Random\.Shared)/i, 'predictable value used as a secret', 'SX-20'],
  ['UNSAFE_PARSE', /\bBinaryFormatter\b|TypeNameHandling\.(?:All|Auto|Objects|Arrays)|pickle\.loads?\s*\(|yaml\.load\s*\((?![^)]*Safe)|\bunserialize\s*\(/, 'unsafe deserialisation', 'SX-17'],
  ['CSP_WEAK', /script-src[^;"\n]*'unsafe-(?:inline|eval)'/i, 'policy allows injected scripts', 'SX-27'],
  ['PROXY_ANY', /ASPNETCORE_FORWARDEDHEADERS_ENABLED\W+true|Known(?:Proxies|Networks|IPNetworks)\.Clear\s*\(|trust proxy['"]\s*,\s*true/i, 'forwarded address trusted from anyone', 'SX-26'],
  ['FILTER_OFF', /\.IgnoreQueryFilters\s*\(/, 'tenant or soft-delete filter bypassed: is the scope checked here?', 'SX-05'],
  ['PUBLIC_ENDPOINT', /\[AllowAnonymous\]|\.AllowAnonymous\s*\(/, 'public endpoint: intended?', 'SX-01'],
  ['FORK_WORKFLOW', /\bpull_request_target\b/, 'workflow with secrets may run on fork input', 'SX-32'],
  ['TENANT_FROM_REQUEST', new RegExp(`\\[From(?:Header|Query|Body|Form)[^\\]]*\\]\\s*(?:int|long|Guid|string)\\??\\s+${TENANT}_?id\\b|req(?:uest)?\\.(?:body|query|headers)(?:\\.|\\[["'])(?:x-)?${TENANT}[-_]?id\\b`, 'i'), 'customer scope chosen by the caller: compared with the membership?', 'SX-02'],
  ['ENTITY_BOUND', /Object\.assign\s*\(\s*\w+\s*,\s*req(?:uest)?\.body|\.\.\.req(?:uest)?\.body\b|\.(?:create|update|insert|save)\w*\s*\(\s*(?:\{\s*data\s*:\s*)?req(?:uest)?\.body\s*[),}]|\bTryUpdateModelAsync\b|\bJsonPatchDocument\s*</, 'the caller may set every field', 'SX-03'],
  ['FILTER_REPLACED', filterReplaced, 'second unnamed filter replaces the first: is the tenant filter lost?', 'SX-05'],
  ['ROW_POLICY_OPEN', /\b(?:USING|WITH\s+CHECK)\s*\(\s*true\s*\)|DISABLE\s+ROW\s+LEVEL\s+SECURITY|NO\s+FORCE\s+ROW\s+LEVEL|\bBYPASSRLS\b|auth\.jwt\(\)[^;\n]*user_metadata/i, 'row policy lets everyone through, or trusts what the user can edit', 'SX-06'],
  ['FAILS_OPEN', (l, _, all, i) => /\bcatch\b|\bexcept\b/.test(l) && /\bcatch\s*(?:\([^)]*\))?\s*\{\s*return\s+(?:true\b|next\s*\()|\bexcept\b[^:\n]*:\s*return\s+True\b/.test(near(all, i, 4)), 'an error counts as permission', 'SX-09'],
  ['FAST_HASH', l => /\bpass(?:word|wd)\b|password/i.test(l) && /\b(?:MD5|SHA1|SHA256|SHA384|SHA512)\b\s*(?:\.|\()|createHash\s*\(|hashlib\.(?:md5|sha\d+)/.test(l) && !/pbkdf2|hmac/i.test(l), 'fast hash used for a password', 'SX-10'],
  ['TOKEN_NOT_VERIFIED', l => /\bjwt_?decode\s*(?:<\w+>)?\s*\(|\bjwt\.decode\s*\(|\.ReadJwtToken\s*\(|["']?alg(?:orithms?)?["']?\s*[:=]\s*\[?\s*["']none["']|verify_signature["']?\s*:\s*False/i.test(l) && !/jwt\.decode\s*\([^)]*algorithms\s*=(?!\s*\[?\s*["']none)/.test(l), 'token read without checking its signature: never decide access on it', 'SX-11'],
  ['CSRF_OFF', /\.DisableAntiforgery\s*\(|\[IgnoreAntiforgeryToken\]|@csrf_exempt|\bcsrf\s*(?:\(\s*\))?\s*\.\s*disable\b|AbstractHttpConfigurer::disable|\bcheckOrigin\s*:\s*false/i, 'cross-site protection switched off: does a cookie sign the user in?', 'SX-13'],
  ['NAME_IN_PATH', /Path\.(?:Combine|Join)\s*\([^;\n]*\.FileName\b|path\.(?:join|resolve)\s*\([^;\n]*(?:originalname|req(?:uest)?\.(?:params|query|body))|os\.path\.join\s*\([^\n]*\.filename\b/, 'name from the request used in a path', 'SX-18'],
  ['FETCH_ANY', /(?:\bfetch|\baxios(?:\.\w+)?|\bgot|\brequests\.\w+|\.Get(?:String|ByteArray|Stream)?Async|\burlopen)\s*\(\s*(?:new Uri\(\s*)?(?:req(?:uest)?\.(?:query|body|params)\b|(?:dto|request|req|model|input|body)\.\w*(?:url|uri)\b)/i, 'the server fetches an address chosen by the caller', 'SX-19'],
  ['SECRET_COMPARE', /\b\w*(?:signature|hmac)\w*\s*(?:===?|!==?)\s*(?!null\b|undefined\b|None\b|["'`\d]|\s)\w|(?<![.\w])(?:expected|computed|calculated)\w*\s*(?:===?|!==?)\s*\w*(?:signature|hmac)\b/i, 'use a constant-time comparison', 'SX-20'],
  ['KEY_IN_BROWSER', /\bdangerouslyAllowBrowser\s*:\s*true/, 'the model provider key reaches every visitor', 'SX-23'],
  ['DEBUG_ON', /\bapp\.run\s*\([^)\n]*debug\s*=\s*True|^\s*DEBUG\s*=\s*True\b|\bUseDeveloperExceptionPage\s*\(|\bdisplay_errors\s*=\s*(?:On|1)\b|EnableSensitiveDataLogging\s*\(\s*(?:true\s*)?\)/, 'development setting: only when the environment is Development?', 'SX-28'],
  ['ERROR_TEXT', /\b(?:Problem|BadRequest|Json|Ok|StatusCode|Content|UnprocessableEntity|Conflict)\s*\([^;\n]*\b(?:ex|e|err|exception)\.(?:Message|StackTrace|ToString)\b|\bres(?:ponse)?\.(?:status\s*\([^)]*\)\s*\.\s*)?(?:send|json|end)\s*\([^;\n]*\b(?:e|err|error|ex)\.(?:message|stack)\b/, 'internal error text sent to the caller', 'SX-28'],
  ['SECRET_LOGGED', secretLogged, 'a secret or a whole request may reach the log', 'SX-29'],
  ['ACTION_UNPINNED', /\buses:\s*["']?(?!actions\/|github\/|\.|docker:)[\w.-]+\/[\w./-]+@(?![0-9a-f]{40}\b)/, 'third-party action by movable tag: pin the full commit', 'SX-32'],
  ['WORKFLOW_INPUT', l => /\$\{\{[^}]*github\.(?:head_ref|event\.[\w.]*\.(?:title|body|message|name|email|ref|label))\b[^}]*\}\}/.test(l) && !/^\s*(?:-\s+)?(?!run\b)[\w-]+:\s*["']?\$\{\{[^}]*\}\}["']?\s*$/.test(l), 'text from a stranger inside a script: pass it through env', 'SX-32'],
  ['WORKFLOW_RIGHTS', /^\s*permissions:\s*write-all\b/, 'workflow token can write everything', 'SX-32'],
  ['HIDDEN_TEXT', hidden, 'invisible or direction-changing characters: what do they hide?', 'SX-34'],
  ['PIPE_TO_SHELL', /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+(?:-\w+\s+)*)?(?:ba|z|da)?sh\b|\b(?:iwr|irm|Invoke-(?:WebRequest|RestMethod))\b[^\n|]*\|\s*(?:iex|Invoke-Expression)\b/i, 'downloaded text run unread', 'SX-36'],
  ['INSTALL_GUARD_OFF', /dangerously-?allow-?all-?(?:scripts|builds)\s*[:=]?\s*(?:true)?|^\s*(?:allow-git|allow-remote)\s*=\s*all\b|\bstrict-ssl\s*=\s*false|--trusted-host\b|signatureValidationMode"?\s*value="accept"/i, 'package installer protection switched off', 'SX-36'],
  ['AGENT_FREE', /"defaultMode"\s*:\s*"bypassPermissions"|--dangerously-skip-permissions\b|--dangerously-bypass-approvals|"allow"\s*:\s*\[[^\]\n]*"Bash(?:\(\*\))?"|"enableAllProjectMcpServers"\s*:\s*true/, 'coding agent runs without asking', 'SX-39'],
  ['MODEL_OUTPUT_RUN', new RegExp(`(?:\\beval|\\bexec(?:Sync)?|\\.query|\\.Execute\\w*|\\w+SqlRaw(?:Async)?|\\bos\\.system|subprocess\\.\\w+)\\s*\\(\\s*(?:await\\s+)?\\w*${MODEL_TEXT}\\w*\\b|(?:innerHTML\\s*=|__html\\s*:|Html\\.Raw\\s*\\(|\\bmarked(?:\\.parse)?\\s*\\()\\s*\\w*${MODEL_TEXT}`, 'i'), 'model output used as code, query or markup', 'SX-41'],
];
// These matter in comments, long lines and documents as well.
const EVERYWHERE = RULES.filter(r => ['SECRET', 'HIDDEN_TEXT'].includes(r[0]));

export function scan(text, { config = false, doc = false } = {}) {
  const hits = [], lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    const secretsOnly = doc || line.length > 2000 || /^\s*(?:\/\/|#(?!\w+\s*=)|--|\*(?:\s|\/|$)|<!--)/.test(line);
    for (const [id, re, msg, sx] of secretsOnly ? EVERYWHERE : RULES) if (typeof re === 'function' ? re(line, config, lines, i) : re.test(line)) hits.push({ line: i + 1, id, sx, msg });
  });
  return hits;
}

const isTest = f => /(?:^|[\\/])(?:tests?|__tests__|specs?|e2e)[\\/]|\.(?:spec|test|e2e)\.\w+$|Tests?\.cs$|(?:^|[\\/])test_[^\\/]+$/i.test(f);
const DOC = /\.mdc?$/i;
const skipped = new Set();
const walk = (p, top = true) => {
  const s = lstatSync(p);
  if (s.isSymbolicLink()) return [];
  if (s.isDirectory()) {
    if (!top && SKIP.has(basename(p))) { skipped.add(basename(p)); return []; }
    return readdirSync(p).flatMap(f => walk(join(p, f), false));
  }
  return /lock\.(?:json|yaml)$|-lock\./.test(p) ? [] : EXT.has(extname(p)) || CONFIG.test(p) ? [p] : [];
};

if (process.argv[1]?.endsWith('scan-security.mjs')) {
  const args = process.argv.slice(2), noTests = args.includes('--no-tests'), paths = args.filter(a => !a.startsWith('--'));
  if (args.includes('--help')) { console.log(HELP); process.exit(0); }
  if (!paths.length || args.some(a => a.startsWith('--') && a !== '--no-tests')) { console.error(HELP); process.exit(2); }
  let files, n = 0;
  try { files = paths.flatMap(p => walk(p).filter(f => !noTests || !isTest(f.slice(p.length)))); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  for (const f of files) for (const h of scan(readFileSync(f, 'utf8'), { config: CONFIG.test(f), doc: DOC.test(f) })) { n++; console.log(`${h.id} ${h.sx} ${f}:${h.line} ${h.msg}`); }
  if (skipped.size) console.log(`Not scanned: folders named ${[...skipped].sort().join(', ')}. Pass one directly if it holds your own code.`);
  if (noTests) console.log('Test files were left out.');
  console.log(`${files.length} files, ${n} leads. Confirm each by reading the code. Missing permission checks are not detectable this way; no leads does not mean safe.`);
  process.exitCode = n ? 1 : 0;
}
