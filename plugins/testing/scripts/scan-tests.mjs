#!/usr/bin/env node
// Finds tests that may be green without proving anything. Leads, not verdicts. Reads files only.
import { basename, extname } from 'node:path';
import { closeOf, csMethods, csTests, jsTests, langOf, lineAt, mask, readText, walk } from './source.mjs';

const HELP = `usage: scan-tests.mjs [--rule TE-05,TE-12] [--summary] <file or folder>...
Reads C#, JavaScript and TypeScript tests, k6 scripts, test configuration, project files and CI workflows.
Prints: <catalogue ID> <file>:<line> <what to check>. Explanations: the ai-pitfalls skill of this plugin.
Exit code: 0 no leads, 1 leads, 2 wrong usage.`;

export const RULES = {
  'TE-02': 'commented-out test',
  'TE-04': 'skipped or focused test',
  'TE-05': 'no assertion found',
  'TE-06': 'only assertions that almost any result satisfies',
  'TE-11': 'broad or unexplained exception assertion',
  'TE-12': 'early return can hide a check that never ran',
  'TE-13': 'async assertion not awaited',
  'TE-14': 'assertions only inside a loop or condition',
  'TE-15': 'catch block can swallow the failure',
  'TE-16': 'only absence is asserted',
  'TE-19': 'database stand-in',
  'TE-20': 'setting added too late for code that runs in Program',
  'TE-22': 'test host without an explicit environment',
  'TE-25': 'mutable static state shared between tests',
  'TE-26': 'fixed sleep',
  'TE-27': 'real clock',
  'TE-28': 'unseeded random value',
  'TE-29': 'real network address',
  'TE-30': 'retry configured without failing on flaky tests',
  'TE-33': 'licence needs a decision for commercial use',
  'TE-34': 'outdated Angular test API',
  'TE-36': 'HttpTestingController never verified',
  'TE-37': 'selector tied to markup',
  'TE-38': 'forced action or networkidle',
  'TE-40': 'may test a server that was already running',
  'TE-41': 'load script without thresholds',
  'TE-44': 'empty test run allowed to pass',
  'TE-45': 'pipeline ignores a failure',
  'TE-46': 'looks like a test but has no test attribute',
};

const CS_ASSERT = /\bAssert\w*\s*(?:<[^>]*>)?\s*[.(]|\.Should\w*\s*[(<]|\bExpect\w*\s*\(|\.Verify\w*\s*\(|\bVerify\w*\s*\(|\.(?:Did)?Received\w*\s*\(|\bCheck\.That|\bRecord\.Exception|\bThrows\w*\s*[(<]/;
const JS_ASSERT = /\bexpect\w*\s*[(.<]|\bassert\w*\s*[(.]|\.should\b|\.(?:expectOne|expectNone|verify)\s*\(|\bverify\w*\s*\(/;
const WEAK_CS = /^Assert\.(?:NotNull|IsNotNull|NotEmpty|True|IsTrue|DoesNotThrow)\b|\.Should\(\)\.NotBeNull/;
const WEAK_JS = /\.(?:toBeTruthy|toBeDefined)\s*\(\s*\)|\.not\s*\.\s*(?:toBeNull|toBeUndefined|toThrow)\s*\(\s*\)/;
const COMMON_EX = /^(?:System\.)?(?:Exception|SystemException|InvalidOperationException|ArgumentException|HttpRequestException|AggregateException)$/;
const LOCAL = /^(?:localhost|127(?:\.\d+){3}|\[?::1\]?|0\.0\.0\.0|host\.docker\.internal|(?:[\w-]+\.)*(?:example|test|invalid|localhost|local)|(?:[\w-]+\.)*example\.(?:com|org|net)|(?:www\.)?w3\.org|schemas\.[\w.-]+|json-schema\.org|(?:www\.)?schema\.org|tempuri\.org)$/i;

const isTestPath = f => /(?:^|[\\/])[^\\/]*(?:\.(?:spec|test|e2e|cy)\.[cm]?[jt]sx?|Tests?\.cs|Specs?\.cs)$/i.test(f) || /(?:^|[\\/])(?:tests?|__tests__|e2e|specs?|[\w.]*\.?(?:Unit|Integration|Functional|E2E|Api)?Tests?)[\\/]/i.test(f);
const isConfig = f => /(?:^|[\\/])(?:playwright|vitest|jest|karma|wdio|cypress)[\w.-]*\.(?:config|conf)\.[cm]?[jt]s$|(?:^|[\\/])(?:package|angular|xunit\.runner|[\w.]+\.xunit\.runner)\.json$|(?:^|[\\/])vitest-base\.config\.\w+$/i.test(f);
const isWorkflow = f => /[\\/]\.github[\\/](?:workflows|actions)[\\/].*\.ya?ml$|(?:^|[\\/])(?:azure-pipelines|\.gitlab-ci)[\w.-]*\.ya?ml$/i.test(f);
const isProject = f => /\.(?:csproj|props|targets)$/i.test(f);
export const wanted = f => !/\.min\.js$|\.d\.ts$|\.g\.cs$|\.Designer\.cs$/i.test(f) && (Boolean(langOf(f)) || isConfig(f) || isWorkflow(f) || isProject(f));

const statements = bare => bare.split(/;|\n\s*\n/).map(s => s.trim()).filter(Boolean);
// Text that runs only inside a nested block following one of the given keywords.
function without(bare, re) {
  let out = bare;
  for (let m; (m = re.exec(out));) {
    let i = m.index + m[0].length;
    if (out[i - 1] === '(') { const c = closeOf(out, i - 1); if (c < 0) break; i = c + 1; }
    const b = /^\s*\{/.exec(out.slice(i));
    let end;
    if (b) end = closeOf(out, i + b[0].length - 1);
    else { const s = out.indexOf(';', i); end = s < 0 ? out.length - 1 : s; }
    if (end < 0) break;
    out = out.slice(0, m.index) + out.slice(m.index, end + 1).replace(/[^\r\n]/g, ' ') + out.slice(end + 1);
  }
  return out;
}

export function helperNames(files) {
  // Methods and functions that assert, directly or through another helper, are treated as assertions.
  const bodies = [];
  for (const { bare, lang } of files) {
    if (lang === 'cs') for (const m of csMethods(bare)) bodies.push([m.name, bare.slice(m.from, m.to), CS_ASSERT]);
    else if (lang === 'js') for (const m of bare.matchAll(/(?:\bfunction\s+(\w+)\s*(?:<[^>]*>)?\s*\(|\b(?:const|let|var)\s+(\w+)\s*(?::[^=\n]+)?=\s*(?:async\s*)?(?=\())/g)) {
      const open = bare.indexOf('(', m.index + m[0].length - 1), close = closeOf(bare, open);
      if (close < 0) continue;
      const brace = /^\s*(?::[^={]{0,120})?(?:=>\s*)?\{/.exec(bare.slice(close + 1, close + 200)), arrow = /^\s*(?::[^=]{0,120})?=>/.exec(bare.slice(close + 1, close + 200));
      if (brace) { const at = close + brace[0].length, end = closeOf(bare, at); if (end > 0) bodies.push([m[1] ?? m[2], bare.slice(at, end), JS_ASSERT]); }
      else if (arrow) { const at = close + 1 + arrow[0].length, stop = /;|\n\s*(?:const|let|function|test|it|describe|export)\b/.exec(bare.slice(at)); bodies.push([m[1] ?? m[2], bare.slice(at, stop ? at + stop.index : undefined), JS_ASSERT]); }
    }
  }
  const names = new Set();
  for (let grew = true; grew;) {
    grew = false;
    for (const [name, body, re] of bodies) {
      if (names.has(name) || /^(?:Main|Dispose\w*|InitializeAsync|setup|configure)$/i.test(name)) continue;
      if (re.test(body) || [...body.matchAll(/\b(\w+)\s*(?:<[^>()]*>)?\s*\(/g)].some(c => names.has(c[1]))) { names.add(name); grew = true; }
    }
  }
  return names;
}

export function scanSource(text, { file = 'a.spec.ts', lang = langOf(file), helpers } = {}) {
  const out = [], m = mask(text, lang), { bare, code } = m;
  const testFile = isTestPath(file);
  const tests = lang === 'cs' ? csTests(m) : jsTests(m);
  const known = helpers ?? helperNames([{ bare, lang }]);
  const add = (id, index, msg = RULES[id]) => { const line = lineAt(text, index); if (!out.some(o => o.id === id && o.line === line)) out.push({ id, line, msg }); };
  const all = (re, id, src = bare, msg) => { for (const x of src.matchAll(re)) add(id, x.index, msg); };

  const k6 = lang === 'js' && /from\s+['"]k6(?:\/|['"])/.test(code);
  if (k6) { if (/export\s+default|export\s+const\s+options/.test(bare) && !/\bthresholds\b/.test(bare)) add('TE-41', 0); return out; }
  if (!tests.length && !testFile) return out;

  const asserts = s => (lang === 'cs' ? CS_ASSERT : JS_ASSERT).test(s) || [...s.matchAll(/\b(\w+)\s*(?:<[^>()]*>)?\s*\(/g)].some(c => known.has(c[1]));
  for (const t of tests) {
    const body = bare.slice(t.from, t.to), source = code.slice(t.from, t.to);
    const skipped = t.kind === 'cs' ? /\b(?:Skip|Explicit)\s*=/.test(t.attributes) || /\[\s*Ignore/.test(t.attributes) : /skip(?!If)|todo|fixme/.test(t.mods) || t.prefix === 'x';
    if (skipped) { add('TE-04', t.start, `skipped: ${t.name}`); if (!/=>|\{/.test(body)) continue; }
    if (t.kind === 'js' && (/only/.test(t.mods) || t.prefix === 'f')) add('TE-04', t.start, `focused, the others don't run: ${t.name}`);
    if (skipped) continue;
    if (!asserts(body)) { add('TE-05', t.start, /EnsureSuccessStatusCode|SaveChanges/.test(body) ? `only "it didn't throw": ${t.name}` : `no assertion found: ${t.name}`); continue; }

    const calls = t.kind === 'cs' ? [...body.matchAll(/\bAssert\.\w+[^;]*|\.Should\(\)[^;]*/g)].map(x => x[0]) : [...body.matchAll(/\bexpect(?:\.\w+)?\s*\([\s\S]*?(?=;|\n\s*(?:await\s+)?(?:expect|const|let|\}))/g)].map(x => x[0]);
    const viaHelper = [...body.matchAll(/\b(\w+)\s*\(/g)].some(c => known.has(c[1]));
    if (calls.length && !viaHelper) {
      const weak = c => t.kind === 'cs' ? WEAK_CS.test(c) && (!/^Assert\.(?:True|IsTrue)/.test(c) || /^Assert\.(?:True|IsTrue)\s*\(\s*(?:true|[\w.!]*(?:HasValue|IsSuccessStatusCode))\s*[,)]/.test(c)) : WEAK_JS.test(c) || /expect\s*\(\s*(?:true|1)\s*\)/.test(c);
      if (calls.every(weak)) add('TE-06', t.start, `only not-null, truthy or "success" checks: ${t.name}`);
      if (t.kind === 'js' && /\bpage\b|\bscreen\b|locator/.test(body)) {
        const gone = c => /\.toHaveCount\s*\(\s*0\s*\)|\.toBeHidden\s*\(|\.not\s*\.\s*(?:toBeVisible|toBeAttached|toBeInTheDocument|toHaveText|toContainText)\b/.test(c);
        if (calls.every(gone)) add('TE-16', t.start, `passes on a blank page or a wrong selector: ${t.name}`);
      }
    }
    // Only assertions in a body can be reached conditionally; helpers are judged where they are defined.
    const flat = without(without(body, /\b(?:foreach|for|while)\s*\(/), /\bif\s*\(/).replace(/\.(?:forEach|ForEach)\s*\([\s\S]*/, ' ');
    if (!asserts(flat)) {
      const fixed = /\bfor(?:each)?\s*\([^)]*\b(?:in|of)\s+(?:new\b|\[)|\bfor\s*\(\s*(?:int|var|let)\s+\w+\s*=\s*\d+\s*;\s*\w+\s*<=?\s*\d+/.test(body);
      if (!fixed) add('TE-14', t.start, `every assertion is inside a loop or condition that may not run: ${t.name}`);
    }
    const early = /\bif\s*\((?:[^()]|\([^()]*\))*\)\s*(?:\{\s*)?return\s*;/g;
    for (const e of body.matchAll(early)) if (asserts(body.slice(e.index))) add('TE-12', t.from + e.index, `returns early, so the run says "passed": ${t.name}`);
    for (const o of body.matchAll(/\bif\s*\(\s*!?\s*(?:OperatingSystem\.Is\w+\s*\(\s*\)|RuntimeInformation\.IsOSPlatform\s*\([^()]*\)|process\.platform\s*[!=]==?\s*[^)]*)\s*\)\s*\{/g)) {
      const open = t.from + o.index + o[0].length - 1, end = closeOf(bare, open);
      if (end > 0 && asserts(bare.slice(open, end)) && !/^\s*else\b/.test(bare.slice(end + 1, end + 20))) add('TE-12', t.from + o.index, `these checks run on one system only; elsewhere the test still says "passed": ${t.name}`);
    }
    for (const c of body.matchAll(/\bcatch\b\s*(?:\([^)]*\)\s*)?(?:when\s*\([^{]*\)\s*)?\{/g)) {
      const open = t.from + c.index + c[0].length - 1, end = closeOf(bare, open), inner = bare.slice(open, end);
      const tryFails = /Assert\.(?:Fail|True\s*\(\s*false)|expect\.(?:unreachable|assertions|hasAssertions)|\bfail\s*\(/.test(body);
      const polling = /\bcatch\s*\(\s*[\w.]+/.test(c[0]) && !inner.slice(1).trim() && /\b(?:for|while|do)\b(?:(?!;\s*\}\s*\}).){0,400}$/s.test(body.slice(Math.max(0, c.index - 400), c.index));
      if (!polling && !/\b(?:throw|reject)\b/.test(inner) && !tryFails) add('TE-15', open, `failure can disappear in this catch: ${t.name}`);
    }
    if (t.kind === 'cs') {
      for (const x of source.matchAll(/\b(?:Assert\.)?(Throws(?:Any)?(?:Async)?|ThrowsException(?:Async)?|ThrowsExactly(?:Async)?)\s*<\s*([\w.]+)\s*>\s*\(/g)) {
        const at = t.from + x.index, open = at + x[0].length - 1, end = closeOf(bare, open);
        const any = /Any/.test(x[1]) && /(?:^|\.)Exception$/.test(x[2]);
        const before = bare.slice(Math.max(t.from, bare.lastIndexOf(';', at) + 1), at), after = bare.slice(end + 1, end + 60);
        const inspected = /[=(,]\s*(?:\(?\s*await\s*)?(?:Assert\.)?$/.test(before.replace(/Assert\.$/, '')) || /^\s*\)?\s*\.\w/.test(after);
        if (any || (COMMON_EX.test(x[2]) && !inspected)) add('TE-11', at, any ? 'any exception passes, including a failed setup' : `${x[2]} has many causes: check the message, code or parameter too`);
      }
    } else {
      for (const x of body.matchAll(/(?:^|[;{}\n])\s*(expect\s*\([^;\n]*(?:\.(?:resolves|rejects)\b|\.(?:toBeVisible|toBeHidden|toHaveCount|toHaveURL|toHaveTitle|toHaveScreenshot|toBeEnabled|toBeDisabled|toBeChecked|toHaveValue|toContainText)\s*\())/g)) {
        if (/toHaveCount|toBeVisible|toBeHidden|toHaveValue|toContainText|toBeEnabled|toBeDisabled|toBeChecked/.test(x[1]) && !/\bpage\b|locator|getBy/.test(body)) continue;
        add('TE-13', t.from + x.index + x[0].indexOf('expect'), 'await is missing');
      }
      for (const x of body.matchAll(/\bexpect\s*\(\s*(?!await\b)[^;\n]*\.(?:isVisible|isHidden|isEnabled|isDisabled|isChecked|count|textContent|innerText|inputValue)\s*\(\s*\)\s*\)/g)) if (/\bpage\b|locator|getBy/.test(body)) add('TE-13', t.from + x.index, 'a promise is compared, not its value');
    }
  }

  // Whole-file leads
  for (const x of text.matchAll(/^[ \t]*\/\/+[ \t]*(?:\[(?:Fact|Theory|Test|TestMethod)\b[^\n]*\]|(?:it|test)\s*(?:\.\w+)?\(\s*['"`])/gm)) add('TE-02', x.index);
  all(/\bdescribe\s*\.\s*(?:only|skip|fixme)\b|\b[fx]describe\s*\(/g, 'TE-04');
  if (lang === 'cs') {
    all(/\.UseInMemoryDatabase\s*\(/g, 'TE-19', bare, 'EF Core in-memory provider: no unique index, length, transaction or SQL behaviour');
    all(/\.UseSqlite\s*\(/g, 'TE-19', bare, 'SQLite: fine only if production uses it');
    if (/WebApplicationFactory\s*</.test(bare)) {
      all(/\.ConfigureAppConfiguration\s*\(/g, 'TE-20');
      if (!/UseEnvironment\s*\(/.test(bare) && !/ASPNETCORE_ENVIRONMENT/.test(code)) { const x = /WebApplicationFactory\s*</.exec(bare); add('TE-22', x.index); }
    }
    all(/^[ \t]*(?:(?:public|internal|private|protected)\s+)?static\s+(?!readonly|partial|class|async|extern|implicit|explicit|event|void|record|struct|interface)[\w<>?[\],. ]+?\s+\w+\s*(?:=(?!>)[^;]*;|;|\{\s*get;\s*(?:\w+\s+)?set;)/gm, 'TE-25');
    all(/\bstatic\s+readonly\s+(?:List|Dictionary|HashSet|Queue|Stack|Concurrent\w+)\s*</g, 'TE-25');
    all(/\bThread\.Sleep\s*\(|\bTask\.Delay\s*\((?!\s*(?:Timeout|-1))(?![^;)]*(?:[tT]ime|[cC]lock|provider))/g, 'TE-26');
    all(/\bDateTime(?:Offset)?\.(?:Now|UtcNow|Today)\b/g, 'TE-27');
    all(/\bnew\s+Random\s*\(\s*\)|\bRandom\.Shared\b/g, 'TE-28');
    const starts = new Set(tests.map(t => t.start));
    const hasTests = tests.length > 0;
    if (hasTests) for (const c of csMethods(bare)) {
      if (starts.has(c.start) || !/^public\b/.test(c.header) || /\b(?:static|override)\b/.test(c.header) || c.params.trim() || !/^(?:void|Task|ValueTask)$/.test(c.returns)) continue;
      if (/^(?:Dispose|DisposeAsync|InitializeAsync|Setup|TearDown|SetUp|Initialize|Cleanup|OneTime\w+)$/i.test(c.name)) continue;
      const attr = bare.slice(Math.max(bare.lastIndexOf(';', c.start), bare.lastIndexOf('}', c.start), bare.lastIndexOf('{', c.start)) + 1, c.start);
      const used = [...bare.matchAll(new RegExp(`\\b${c.name}\\b`, 'g'))].length > 1;
      if (!used && !/\[/.test(attr) && CS_ASSERT.test(bare.slice(c.from, c.to))) add('TE-46', c.start, `public, asserts, but no test attribute: ${c.name}`);
    }
  } else {
    all(/\.waitForTimeout\s*\(|\bawait\s+(?:sleep|delay|wait)\s*\(\s*\d|new\s+Promise\s*(?:<[^>]*>)?\s*\(\s*\(?\s*\w+\s*\)?\s*=>\s*setTimeout\s*\(/g, 'TE-26');
    if (!/useFakeTimers|setSystemTime|page\.clock|setFixedTime/.test(bare)) all(/\bDate\.now\s*\(\s*\)|\bnew\s+Date\s*\(\s*\)/g, 'TE-27');
    all(/\bMath\.random\s*\(/g, 'TE-28');
    all(/['"]networkidle\d?['"]|\.(?:click|dblclick|check|uncheck|setChecked|fill|hover|tap|selectOption|dragTo)\s*\([^;\n]*\bforce\s*:\s*true/g, 'TE-38', code);
    all(/\.locator\s*\(\s*['"`](?:xpath=|\/\/|[^'"`]*(?:nth-child|>\s*\w|\.[a-z][\w-]*\s+\.[a-z]))|\.(?:\$x|\$\$?)\s*\(\s*['"`]/g, 'TE-37', code);
    if (/@angular\//.test(code)) all(/\bfakeAsync\s*\(|\bwaitForAsync\s*\(|\bTestBed\.get\s*\(|\bHttpClientTestingModule\b|\bRouterTestingModule\b/g, 'TE-34');
    if (/\bHttpTestingController\b/.test(bare) && !/\.verify\s*\(/.test(bare)) add('TE-36', bare.indexOf('HttpTestingController'));
    if (/\bexpect\b/.test(bare) && /\btest\.describe\.configure\s*\(/.test(bare)) all(/\bretries\s*:\s*[1-9]/g, 'TE-30');
  }
  const net = lang === 'cs' ? /(?:GetAsync|PostAsync|PutAsync|SendAsync|DeleteAsync|GetStringAsync|PostAsJsonAsync|GetFromJsonAsync|HttpRequestMessage|BaseAddress)[^;\n]{0,80}?https?:\/\/([^/"'`\s:]+)/g : /(?:fetch|goto|request|axios(?:\.\w+)?|\.(?:get|post|put|delete))\s*(?:<[^>]*>)?\s*\(\s*['"`]https?:\/\/([^/"'`\s:]+)/g;
  for (const x of code.matchAll(net)) if (!LOCAL.test(x[1]) && !/[${]/.test(x[1])) add('TE-29', x.index, `calls ${x[1]}: replace it at the network edge`);
  return out.sort((a, b) => a.line - b.line || a.id.localeCompare(b.id));
}

export function scanConfig(text, file) {
  const out = [], name = basename(file);
  const add = (id, index, msg = RULES[id]) => { const line = lineAt(text, index); if (!out.some(o => o.id === id && o.line === line)) out.push({ id, line, msg }); };
  if (isProject(file)) {
    for (const x of text.matchAll(/(?:Include|Update)="(FluentAssertions|NBomber)(?:\.[\w.]+)?"(?:[^>]*?Version="\[?(\d+))?/g)) if (x[1] === 'NBomber' || !x[2] || Number(x[2]) >= 8) add('TE-33', x.index, `${x[1]}${x[2] ? ' ' + x[2] : ''}: paid licence for commercial use, confirm it is wanted`);
    for (const x of text.matchAll(/EntityFrameworkCore\.InMemory"/g)) add('TE-19', x.index, 'EF Core in-memory provider referenced');
    for (const x of text.matchAll(/ignore-exit-code[^<\n]*\b8\b/g)) add('TE-44', x.index);
    return out;
  }
  if (isWorkflow(file)) {
    text.split(/\r?\n/).forEach((l, i, lines) => {
      if (/^\s*#/.test(l)) return;
      const put = (id, msg) => out.push({ id, line: i + 1, msg: msg ?? RULES[id] });
      const near = lines.slice(Math.max(0, i - 8), i + 9).join('\n');
      const tests = /\b(?:test|e2e|playwright|vitest|stryker|k6)\b/i;
      if (/continue-on-error:\s*(?:true|'true'|"true")/.test(l) && tests.test(near)) put('TE-45', 'continue-on-error near a test step');
      if (/\|\|\s*(?:true|exit 0|:)\s*(?:$|["'])/.test(l) && tests.test(l)) put('TE-45', 'a failing command is turned into success');
      if (/ignore-exit-code[ =]["']?[\d;]*\b2\b/.test(l)) put('TE-45', 'exit code 2 (failed tests) is ignored');
      if (/ignore-exit-code[ =]["']?[\d;]*\b8\b|pass-?with-?no-?tests/i.test(l)) put('TE-44');
      if (/--update-snapshots|\bvitest\b[^\n]*\s(?:-u|--update)\b/.test(l)) put('TE-45', 'CI rewrites the snapshots it should compare');
    });
    return out;
  }
  const lang = extname(file) === '.json' ? null : 'js', bare = lang ? mask(text, lang).bare : text, code = lang ? mask(text, lang).code : text;
  for (const x of code.matchAll(/passWithNoTests["']?\s*:\s*true|--pass-?[wW]ith-?[nN]o-?[tT]ests/g)) add('TE-44', x.index);
  if (name.startsWith('playwright')) {
    const r = /\bretries\s*:\s*(?!0\b)(?!undefined\b)[^,\n}]+/.exec(bare);
    if (r && !/failOnFlakyTests/.test(bare)) add('TE-30', r.index);
    for (const x of bare.matchAll(/reuseExistingServer\s*:\s*true\b/g)) add('TE-40', x.index);
    if (!/forbidOnly/.test(bare)) add('TE-04', 0, 'forbidOnly is not set: a forgotten test.only makes CI green');
  } else if (lang) { const r = /\bretry\s*:\s*(?:[1-9]|\{)/.exec(bare); if (r) add('TE-30', r.index, 'global retry hides unstable tests'); }
  return out;
}

if (process.argv[1]?.endsWith('scan-tests.mjs')) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) { console.log(HELP); process.exit(0); }
  let only, summary = false; const paths = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--rule') only = new Set((args[++i] ?? '').split(',').map(s => s.trim().toUpperCase()));
    else if (args[i] === '--summary') summary = true;
    else if (args[i].startsWith('--')) { console.error(`unknown option ${args[i]}\n${HELP}`); process.exit(2); }
    else paths.push(args[i]);
  }
  const unknown = [...(only ?? [])].filter(r => !(r in RULES));
  if (!paths.length || unknown.length || (only && !only.size)) { console.error(unknown.length ? `no such rule: ${unknown.join(', ')}` : HELP); process.exit(2); }
  const skipped = new Set(); let files;
  try { files = [...new Set(paths.flatMap(p => walk(p, wanted, skipped)))]; } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  const sources = [], leads = []; let unread = 0, testCount = 0;
  for (const file of files) {
    let text; try { text = readText(file); } catch { unread++; continue; }
    if (text.length > 2_000_000) { unread++; continue; }
    const s = { file, text, lang: langOf(file) };
    if (s.lang && !isConfig(file)) { const m = mask(text, s.lang); s.bare = m.bare; s.tests = (s.lang === 'cs' ? csTests(m) : jsTests(m)).length; testCount += s.tests; }
    sources.push(s);
  }
  const helpers = helperNames(sources.filter(s => s.bare && (s.tests || isTestPath(s.file))));
  for (const s of sources) for (const l of (isConfig(s.file) || isWorkflow(s.file) || isProject(s.file)) ? scanConfig(s.text, s.file) : scanSource(s.text, { file: s.file, lang: s.lang, helpers })) if (!only || only.has(l.id)) leads.push({ file: s.file, ...l });
  if (summary) { const by = {}; for (const l of leads) by[l.id] = (by[l.id] ?? 0) + 1; for (const id of Object.keys(by).sort()) console.log(`${id} ${String(by[id]).padStart(4)}  ${RULES[id]}`); }
  else for (const l of leads) console.log(`${l.id} ${l.file}:${l.line} ${l.msg}`);
  if (skipped.size) console.log(`Not scanned: folders named ${[...skipped].sort().join(', ')}.`);
  if (unread) console.log(`Not read: ${unread} files (too large or unreadable).`);
  console.log(`${files.length} files, ${testCount} tests, ${leads.length} leads. Read each test before judging it. Whether the expected value is right can't be seen this way.`);
  if (!testCount) console.log('No C#, JavaScript or TypeScript tests were recognised here. That is not the same as a clean result.');
  process.exitCode = leads.length ? 1 : 0;
}
