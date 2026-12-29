#!/usr/bin/env node
// Finds patterns in server code that often break in production. Leads, not verdicts. Reads files only.
import { extname } from 'node:path';
import { collect, read, stripComments, closing, lineOf, footer } from './files.mjs';

const LANG = { '.cs': 'cs', '.ts': 'js', '.js': 'js', '.mjs': 'js', '.cjs': 'js', '.mts': 'js', '.py': 'py', '.go': 'go' };
const BROWSER = /\bfrom\s+['"](?:@angular\/|react(?:-dom)?['"]|vue['"]|svelte)/;
const DESKTOP = /\b(?:Microsoft\.Maui|System\.Windows|Microsoft\.UI\.Xaml|CommunityToolkit\.Mvvm|Xamarin)\b/;
const HELP = `usage: scan-backend.mjs [--tests] [--only ID,ID] <path>...
Scans C#, JavaScript/TypeScript, Python and Go server code. Browser and desktop files (Angular, React, Vue, MAUI, WPF) are skipped,
test and tool files too unless --tests is given. BE-nn is the entry in the ai-pitfalls skill.
Exit code: 0 no leads, 1 leads, 2 bad input.`;

const all = (text, re) => [...text.matchAll(re)];
const at = re => t => all(t, re).map(m => m.index);
// Text of the statement around an index: from the previous ; { or } to the next ;
const statement = (t, i) => {
  let a = i; while (a > 0 && !';{}'.includes(t[a - 1])) a--;
  let b = t.indexOf(';', i); if (b < 0) b = t.length;
  return t.slice(a, b);
};
const handlesError = s => /\b(?:log\w*|_log\w*|logger|console|capture\w*|record\w*|report\w*|track\w*|throw|raise|Problem\w*|next)\b\s*[.(;]|\bthrow\b/i.test(s);
// Catch blocks: [index, header, body]
const catches = t => all(t, /\bcatch\b\s*(\([^)]*\))?\s*(when\s*\()?/g).flatMap(m => {
  let i = m.index + m[0].length;
  if (m[2]) i = closing(t, i - 1) + 1;
  while (/\s/.test(t[i] ?? '')) i++;
  return t[i] === '{' ? [[m.index, t.slice(m.index, i), t.slice(i + 1, closing(t, i))]] : [];
});
const EF_ASYNC = '(?:ToListAsync|ToArrayAsync|SaveChangesAsync|FirstAsync|FirstOrDefaultAsync|SingleAsync|SingleOrDefaultAsync|AnyAsync|CountAsync|ExecuteDeleteAsync|CommitAsync|ReadAsStringAsync)';

// [catalogue id, rule, languages, finder(text) -> indexes, message]
export const RULES = [
  ['BE-25', 'SYNC_OVER_ASYNC', 'cs', at(/\.GetAwaiter\(\)\s*\.GetResult\(\)|Async(?:<[^>;]*>)?\([^;\n]*\)\s*\.(?:Result\b|Wait\(\))|\b\w*[tT]ask\w*\.(?:Result\b(?!\s*=)|Wait\(\))|Task\.WaitAll\(/g), 'blocks a pool thread: starvation under load'],
  ['BE-26', 'ASYNC_VOID', 'cs', at(/\basync\s+void\s+\w+\s*\((?!\s*object\??\s+\w+\s*,)/g), 'an exception here ends the process'],
  ['BE-26', 'ASYNC_LAMBDA_LOST', 'cs', at(/\bParallel\.For(?:Each)?\s*(?:<[^>]*>)?\([^;]*?\basync\b|\.ForEach\s*\(\s*async\b/g), 'async lambda becomes async void: nobody waits for it'],
  ['BE-33', 'HTTPCLIENT_PER_CALL', 'cs', t => all(t, /new HttpClient\s*\(/g).map(m => m.index).filter(i => !/\bstatic\b/.test(statement(t, i))), 'new connection pool each time: factory, or one long-lived client?'],
  ['BE-11', 'CATCH_EMPTY', 'cs,js', t => catches(t).filter(([, h, b]) => !b.trim() && !/OperationCanceled|TaskCanceled|FormatException/.test(h)).map(c => c[0]), 'error disappears'],
  ['BE-11', 'CATCH_TODO', 'cs,js', (t, raw) => catches(t).filter(([i, h]) => { const a = i + h.length; return /\b(?:TODO|FIXME|HACK)\b/.test(raw.slice(a, closing(t, a) + 1)); }).map(c => c[0]), 'unfinished error handling'],
  ['BE-10', 'CATCH_FALLBACK', 'cs,js', t => catches(t).filter(([, h, b]) => /^\s*return\b(?:\s+(?:null|false|default|0|\[\]|""|''|undefined|new\s+List<[^;]*|Array\.Empty[^;]*|Enumerable\.Empty[^;]*|string\.Empty))?\s*;?\s*$/.test(b) && !handlesError(b) && !/OperationCanceled|Format|Parse/.test(h)).map(c => c[0]), 'failure turned into a normal-looking value without a log'],
  ['BE-11', 'THROW_EX', 'cs', t => catches(t).flatMap(([i, h, b]) => { const n = h.match(/\(\s*[\w.]+\s+(\w+)\s*\)/)?.[1]; return n && new RegExp(`\\bthrow\\s+${n}\\s*;`).test(b) ? [i] : []; }), '"throw ex" loses the stack trace: use "throw"'],
  ['BE-28', 'LOOP_ENDS_ON_TIMEOUT', 'cs', t => (/:\s*BackgroundService\b|\bIHostedService\b/.test(t) ? catches(t).filter(([, h]) => /OperationCanceledException|TaskCanceledException/.test(h) && !/\bwhen\b/.test(h)).map(c => c[0]) : []), 'an HTTP timeout is also this exception: add "when (stoppingToken.IsCancellationRequested)"'],
  ['BE-42', 'LOCAL_TIME', 'cs', at(/\bDateTime(?:Offset)?\.(?:Now|Today)\b/g), 'server local time: UTC or TimeProvider?'],
  ['BE-27', 'FIRE_AND_FORGET', 'cs', at(/(?:^|[;{}])\s*(?:_\s*=\s*)?(?:Task\.Run\s*\(|Task\.Factory\.StartNew\s*\()|_\s*=\s*[\w.]+Async\s*\(/gm), 'lost on restart, errors unseen, request services already disposed'],
  ['BE-31', 'NO_TOKEN', 'cs', at(new RegExp(`\\.${EF_ASYNC}\\(\\s*\\)`, 'g')), 'no CancellationToken: intended?'],
  ['BE-40', 'LIST_WITHOUT_LIMIT', 'cs', t => all(t, /\.To(?:List|Array)Async\s*\(/g).map(m => m.index).filter(i => { const s = statement(t, i); return !/\.Take\s*\(|\.Contains\s*\(|\.GroupBy\s*\(|FromSql|SqlQuery/.test(s); }), 'is the number of rows bounded?'],
  ['BE-43', 'LOG_TEMPLATE', 'cs', at(/\.Log(?:Trace|Debug|Information|Warning|Error|Critical)\s*\(\s*(?:\w+\s*,\s*)?(?:\$@?"|@\$"|"[^"\n]*"\s*\+)/g), 'text built before logging: fields are lost and braces can throw'],
  ['BE-11', 'LOG_MESSAGE_ONLY', 'cs', at(/\.Log(?:Warning|Error|Critical)\s*\(\s*\$?"[^\n;]*\b(?:ex|e|exception)\.Message\b/g), 'pass the exception as the first argument, or the stack is lost'],
  ['BE-12', 'ERROR_TEXT_TO_CLIENT', 'cs', at(/\b(?:Problem|BadRequest|Conflict|NotFound|StatusCode|Json|Content|WriteAsync|InternalServerError|UnprocessableEntity)\s*\([^;\n]*\b(?:ex|e|exception)\.(?:Message|StackTrace|ToString\(\))/g), 'internal error text in a response'],
  ['BE-21', 'TRANSACTION_SCOPE', 'cs', t => all(t, /new TransactionScope\s*\(/g).map(m => m.index).filter(i => !/AsyncFlowOption\.Enabled/.test(statement(t, i))), 'fails at random once the block awaits: TransactionScopeAsyncFlowOption.Enabled'],
  ['BE-22', 'REMOTE_CALL_IN_TRANSACTION', 'cs', t => all(t, /BeginTransaction(?:Async)?\s*\(/g).flatMap(m => { const end = t.slice(m.index).search(/\.Commit(?:Async)?\s*\(/); if (end < 0) return []; const s = t.slice(m.index, m.index + end), c = s.search(/\.(?:GetAsync|PostAsync|PutAsync|SendAsync|PostAsJsonAsync|PutAsJsonAsync|GetFromJsonAsync|PublishAsync|SendMailAsync)\s*\(/); return c < 0 ? [] : [m.index + c]; }), 'locks held while waiting for another system, and no rollback there'],
  ['BE-32', 'UNBOUNDED_QUEUE', 'cs', at(/Channel\.CreateUnbounded\b/g), 'grows until memory ends: bounded channel?'],
  ['BE-32', 'DROPPING_QUEUE', 'cs', at(/BoundedChannelFullMode\.Drop\w+/g), 'TryWrite returns true for items that are thrown away'],
  ['BE-39', 'STATIC_STATE', 'cs', at(/\bstatic\s+(?:readonly\s+)?(?:Concurrent)?(?:Dictionary|List|HashSet|Queue|Bag)<[^;=()]*>\s+\w+\s*=\s*new\b[^;{]*(?=;|\{\s*\}\s*;)/g), 'per-process, never evicted, wrong with two instances'],
  ['BE-30', 'SECOND_CONTAINER', 'cs', at(/\bservices?\.BuildServiceProvider\s*\(/gi), 'second set of singletons'],
  ['BE-25', 'THREAD_SLEEP', 'cs', at(/\bThread\.Sleep\s*\(/g), 'blocks a pool thread: Task.Delay'],
  ['BE-20', 'TRANSACTION_WITH_RETRY', 'cs', t => (/EnableRetryOnFailure/.test(t) && !/CreateExecutionStrategy/.test(t) ? at(/\.BeginTransaction(?:Async)?\s*\(/g)(t) : []), 'with EnableRetryOnFailure this throws unless it runs inside CreateExecutionStrategy().ExecuteAsync'],
  ['BE-19', 'PARALLEL_CONTEXT', 'cs', t => all(t, /Task\.WhenAll\s*\(/g).filter(m => { const s = t.slice(m.index, closing(t, m.index + m[0].length - 1)); return (s.match(/\b_?(?:db|context|dbContext|ctx)\.\w+/g) ?? []).length > 1 || /\.Select\s*\([^)]*=>[\s\S]*\b_?(?:db|context|dbContext|ctx)\./.test(s); }).map(m => m.index), 'one DbContext cannot run two operations at once'],
  ['BE-24', 'LOCAL_LOCK', 'cs', at(/\bstatic\s+(?:readonly\s+)?(?:SemaphoreSlim|Lock|object)\s+\w+\s*=\s*new\b/g), 'protects one process only: what happens with two instances?'],
  ['BE-02', 'OUTDATED_API', 'cs', at(/\.WithOpenApi\s*\(|\.KnownNetworks\b|\bPolicy\s*\.\s*Handle<|\bHttpPolicyExtensions\b|\.AddPolicyHandler\s*\(|\.AddFluentValidationAutoValidation\s*\(/g), 'deprecated or replaced API: check the current one'],
  ['BE-11', 'PROMISE_CATCH_EMPTY', 'js', at(/\.catch\s*\(\s*(?:\(\s*\w*\s*\)|\w+)\s*=>\s*(?:\{\s*\}|undefined|null)\s*\)/g), 'error disappears'],
  ['BE-26', 'FOREACH_ASYNC', 'js', at(/\.forEach\s*\(\s*async\b/g), 'forEach does not wait: for...of, or Promise.all with a limit'],
  ['BE-26', 'PROMISE_ASYNC_EXECUTOR', 'js', at(/new Promise\s*\(\s*async\b/g), 'a throw inside is lost'],
  ['BE-33', 'FETCH_WITHOUT_TIMEOUT', 'js', t => all(t, /(?<![.\w])fetch\s*\(/g).filter(m => { const s = t.slice(m.index, closing(t, m.index + m[0].length - 1)); return !/\bsignal\b|\.\.\./.test(s) && !/\bfunction\s+$|\basync\s+$/.test(t.slice(Math.max(0, m.index - 12), m.index)); }).map(m => m.index), 'default limits are minutes: signal: AbortSignal.timeout(ms)'],
  ['BE-11', 'CONTINUE_AFTER_CRASH', 'js', t => all(t, /process\.on\s*\(\s*['"](?:uncaughtException|unhandledRejection)['"]/g).filter(m => !/process\.exit|shutdown|abort\s*\(/i.test(t.slice(m.index, closing(t, t.indexOf('(', m.index))))).map(m => m.index), 'process keeps running in an unknown state'],
  ['BE-25', 'BLOCKING_CRYPTO', 'js', at(/\b(?:pbkdf2|scrypt|execFile|spawn|gzip|gunzip|brotliCompress)Sync\s*\(/g), 'stops the event loop for everyone'],
  ['BE-33', 'REQUEST_WITHOUT_TIMEOUT', 'py', t => all(t, /\brequests\.(?:get|post|put|patch|delete|head|request)\s*\(/g).filter(m => !/\btimeout\s*=/.test(t.slice(m.index, closing(t, m.index + m[0].length - 1)))).map(m => m.index), 'waits for ever by default'],
  ['BE-11', 'EXCEPT_PASS', 'py', at(/^[ \t]*except\b[^\n:]*:\s*(?:pass\b|\.\.\.)/gm), 'error disappears'],
  ['BE-27', 'TASK_NOT_KEPT', 'py', at(/^[ \t]*asyncio\.(?:create_task|ensure_future)\s*\(/gm), 'may be garbage-collected before it ends: keep a reference or use TaskGroup'],
  ['BE-25', 'SLEEP_IN_ASYNC', 'py', t => all(t, /^([ \t]*)async def [^\n]*\n((?:\1[ \t]+[^\n]*\n?|[ \t]*\n)*)/gm).flatMap(m => all(m[2], /\btime\.sleep\s*\(|\brequests\.(?:get|post|put|patch|delete)\s*\(/g).map(x => m.index + m[0].length - m[2].length + x.index)), 'blocks the event loop'],
  ['BE-42', 'NAIVE_TIME', 'py', at(/\bdatetime\.(?:utcnow\s*\(\s*\)|now\s*\(\s*\))/g), 'no time zone: datetime.now(timezone.utc)'],
  ['BE-33', 'GO_DEFAULT_CLIENT', 'go', at(/\bhttp\.(?:Get|Post|PostForm|Head|DefaultClient)\b|&?http\.Client\{\s*\}/g), 'no timeout'],
];

export function scan(text, lang) {
  const code = stripComments(text, lang), hits = [];
  for (const [be, id, langs, find, msg] of RULES) {
    if (!langs.split(',').includes(lang)) continue;
    for (const i of find(code, text)) hits.push({ be, id, line: lineOf(code, i + (code.slice(i).match(/^[\s;{}]*/)?.[0].length ?? 0)), msg });
  }
  return hits.filter((h, i) => hits.findIndex(x => x.id === h.id && x.line === h.line) === i).sort((a, b) => a.line - b.line);
}

if (process.argv[1]?.endsWith('scan-backend.mjs')) {
  const args = process.argv.slice(2);
  if (args.includes('--help')) { console.log(HELP); process.exit(0); }
  const tests = args.includes('--tests'), oi = args.indexOf('--only');
  const only = oi >= 0 ? new Set((args[oi + 1] ?? '').split(',')) : null;
  const unknown = only && [...only].filter(x => !RULES.some(r => r[0] === x || r[1] === x));
  const paths = args.filter((a, i) => !a.startsWith('--') && !(oi >= 0 && i === oi + 1));
  const flag = args.find(a => a.startsWith('--') && !['--tests', '--only'].includes(a));
  if (!paths.length || flag || unknown?.length) { console.error(flag ? `unknown option ${flag}` : unknown?.length ? `unknown rule ${unknown.join(', ')}` : HELP); process.exit(2); }
  let found;
  try { found = collect(paths, new Set(Object.keys(LANG)), { tests }); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  let n = 0, client = 0;
  const counts = {};
  for (const f of found.files) {
    const lang = LANG[extname(f).toLowerCase()], text = read(f);
    if (lang === 'js' ? BROWSER.test(text) : lang === 'cs' && DESKTOP.test(text)) { client++; continue; }
    const byRule = new Map();
    for (const h of scan(text, lang)) if (!only || only.has(h.id) || only.has(h.be)) { n++; counts[h.id] = (counts[h.id] ?? 0) + 1; byRule.set(h.id, [...(byRule.get(h.id) ?? []), h]); }
    for (const [, hs] of byRule) console.log(`${hs[0].be} ${hs[0].id} ${f}:${hs.map(h => h.line).join(',')} ${hs[0].msg}`);
  }
  if (n) console.log('\n' + Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${v} ${k}`).join(', '));
  const foot = footer(found, ' (add --tests)');
  if (foot) console.log(foot);
  if (client) console.log(`Skipped ${client} browser or desktop files.`);
  console.log(`${found.files.length - client} files, ${n} leads. Read the code before reporting any of them; no leads does not mean correct.`);
  process.exitCode = n ? 1 : 0;
}
