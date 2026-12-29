#!/usr/bin/env node
// Finds data-access mistakes in C# (EF Core, ADO.NET, Dapper) and in raw SQL strings. Leads, not verdicts. Reads files only.
import { readFileSync } from 'node:fs';
import { walk, stripCs, balanced } from './lint-migrations.mjs';

// Failure IDs are explained in skills/ai-pitfalls/references/.
export const CODES = { FILTER_AFTER_LOAD: 'DB-25', SELECT_STAR: 'DB-25', QUERY_IN_LOOP: 'DB-26', PAGE_WITHOUT_ORDER: 'DB-27', LOWER_COLUMN: 'DB-28', FILTERS_OFF: 'DB-29', ATTACH_FROM_INPUT: 'DB-29', WRITE_SKIPS_TOKEN: 'DB-30', HARD_DELETE: 'DB-30', SAVE_IN_LOOP: 'DB-31', TX_WITHOUT_STRATEGY: 'DB-31', PARALLEL_CONTEXT: 'DB-32', FAKE_DATABASE: 'DB-33', DIRTY_READ: 'DB-35', MERGE_RACE: 'DB-36', SWALLOWED: 'DB-37', ENSURE_DELETED: 'DB-41', MIGRATE_AT_START: 'DB-23', ENSURE_CREATED: 'DB-23', LOCAL_NOW: 'DB-06', CHECK_THEN_INSERT: 'DB-09', BULK_UNCHECKED: 'DB-43' };
const HELP = `usage: scan-data-code.mjs [--tests] <file-or-folder>...
Looks in .cs files for: filtering after loading, queries and saves inside loops, unbounded lists, unstable paging,
one context used in parallel, manual transactions under a retry strategy, writes that skip tenant filters or concurrency
checks, check-then-insert races, start-up migrations, dirty reads, and in-memory test databases.
  --tests    also scan test projects for the rules that are about production code
Exit code: 0 no leads, 1 leads, 2 bad input.`;
const END = String.raw`(?:ToList|ToArray|First|FirstOrDefault|Single|SingleOrDefault|Any|Count|Find|Load|ExecuteUpdate|ExecuteDelete)Async\s*(?:<[^>]*>)?\(`;
// [id, pattern on one statement, message, where: 'prod' | 'test' | 'any', optional second test]
export const RULES = [
  ['FILTER_AFTER_LOAD', /\.(?:ToList|ToArray|AsEnumerable)(?:Async)?\s*\([^()]*\)\s*\)?\s*\.\s*(?:Where|OrderBy(?:Descending)?|Skip|Take|Count|Any|First(?:OrDefault)?|Single(?:OrDefault)?|Sum|GroupBy)\s*\(/, 'every row is loaded and then filtered in memory. Filter before materialising', 'prod', s => /\b(?:db|_db|ctx|_ctx|\w*[cC]ontext)\b\s*\.|\.Set<|AsNoTracking/.test(s)],
  ['PAGE_WITHOUT_ORDER', /\.(?:Skip|Take)\s*\(/, 'paging without OrderBy: rows repeat or go missing between pages', 'prod', s => /\.Skip\s*\(/.test(s) && !/OrderBy|\borderby\b/i.test(s) && /Async\s*\(|\b(?:db|_db|ctx|_ctx|\w*[cC]ontext)\b\s*\./.test(s)],
  ['PARALLEL_CONTEXT', new RegExp(String.raw`Task\.WhenAll\s*\([\s\S]*?\b(?:db|_db|ctx|_ctx|\w*[cC]ontext)\b\s*\.[\s\S]*?${END}|Parallel\.ForEach(?:Async)?\s*\([\s\S]*?\b(?:db|_db|ctx|_ctx|\w*[cC]ontext)\b\s*\.`), 'one DbContext used by several operations at once. Await in turn, or create a context for each', 'prod'],
  ['WRITE_SKIPS_TOKEN', /\.ExecuteUpdate(?:Async)?\s*\(/, 'no concurrency check, no SaveChanges interceptor (audit, soft delete), and it commits on its own. Is the row count checked?', 'prod', s => !/=\s*await|return|\brows?\b|affected|updated/i.test(s)],
  ['HARD_DELETE', /\.ExecuteDelete(?:Async)?\s*\(/, 'deletes now, outside soft delete, audit interceptors and SaveChanges. Is that intended, and is the filter complete?', 'prod'],
  ['FILTERS_OFF', /\.IgnoreQueryFilters\s*\(\s*\)/, 'turns off every filter, the tenant one included. From EF Core 10, name the one to skip', 'any'],
  ['ATTACH_FROM_INPUT', /\.(?:Attach|Update)\s*\(\s*(?!r\b|row\b)\w+\s*\)|\.State\s*=\s*EntityState\.(?:Modified|Deleted)/, 'writes by key without reading the row, so query filters do not protect it. Load it inside the tenant scope first', 'prod', s => /\b(?:db|_db|ctx|_ctx|\w*[cC]ontext)\b|EntityState/.test(s)],
  ['MIGRATE_AT_START', /\.Database\s*\.\s*Migrate(?:Async)?\s*\(/, 'schema changes at start-up need owner rights for the running app and tie every deploy to the lock. Use a bundle or script in the release step', 'prod'],
  ['ENSURE_CREATED', /\.EnsureCreated(?:Async)?\s*\(/, 'creates a schema without migration history, so later migrations fail', 'prod'],
  ['ENSURE_DELETED', /\.EnsureDeleted(?:Async)?\s*\(/, 'drops the whole database. Which connection string can reach this?', 'prod'],
  ['DIRTY_READ', /\bNOLOCK\b|READ\s+UNCOMMITTED|IsolationLevel\.ReadUncommitted/i, 'may return rows twice, not at all, or never committed. Use READ COMMITTED SNAPSHOT', 'any'],
  ['FAKE_DATABASE', /\.UseInMemoryDatabase\s*\(/, 'no constraints, transactions, collation or SQL. A green test here says nothing about the real engine', 'any'],
  ['MERGE_RACE', /\bMERGE\s+(?:INTO\s+)?[\[\w.]+(?![\s\S]*\b(?:HOLDLOCK|SERIALIZABLE)\b)[\s\S]*\bWHEN\s+(?:NOT\s+)?MATCHED/i, 'MERGE without HOLDLOCK can still insert duplicates under load', 'any'],
  ['SELECT_STAR', /["\s(]SELECT\s+\*\s+FROM\b(?![^"]*sys\.)/i, 'breaks or slows down when a column is added', 'prod', s => !/FromSql/.test(s)],
  ['LOWER_COLUMN', /\.To(?:Lower|Upper)(?:Invariant)?\s*\(\s*\)\s*(?:==|\.(?:Contains|StartsWith|Equals)\s*\()/, 'becomes LOWER(column), which cannot seek an ordinary index. Use the column\'s collation, or a normalised column', 'prod', s => /=>\s*!?\w+\.[\w.]+\.To(?:Lower|Upper)/.test(s) && /Async\s*\(|\b(?:db|_db|ctx|_ctx|\w*[cC]ontext)\b/.test(s)],
  ['LOCAL_NOW', /\bDateTime\.(?:Now|Today)\b/, 'the server\'s own time zone, which changes with the host. Store UTC (DateTime.UtcNow, DateTimeOffset or TimeProvider)', 'prod'],
  ['BULK_UNCHECKED', /new\s+SqlBulkCopy\s*\((?![\s\S]*CheckConstraints)/, 'CHECK and FOREIGN KEY constraints are skipped by default and end up not trusted. Pass SqlBulkCopyOptions.CheckConstraints, or load a staging table', 'prod'],
  ['SWALLOWED', /catch\s*\(\s*(?:DbUpdateException|DbUpdateConcurrencyException|SqlException|PostgresException|NpgsqlException)\b[^)]*\)\s*(?:when\s*\([^{]*\))?\s*\{\s*(?:return\s*(?:true|false|null)?\s*;)?\s*\}/, 'a failed write is hidden. Handle the one expected error by its number, and rethrow the rest', 'prod'],
];
const LOOP = /\b(?:foreach|for|while)\s*\(/g, DBCALL = new RegExp(String.raw`\b(?:db|_db|ctx|_ctx|\w*[cC]ontext)\b\s*\.[^;{}]*?${END}`), SAVE = /\.SaveChanges(?:Async)?\s*\(/;
export const isTest = f => /(?:^|[\\/])[^\\/]*Tests?(?:[\\/]|\.cs$)|[\\/]tests?[\\/]/i.test(f);

export function scan(source, { test = false, retry = false } = {}) {
  const src = stripCs(source), hits = [], lineAt = i => src.slice(0, i).split('\n').length, add = (id, i, msg) => { const line = lineAt(i); if (!hits.some(h => h.id === id && h.line === line)) hits.push({ id, line, msg }); };
  // Statements: split on ";" and on braces that open or close a block, so that multi-line LINQ stays together.
  const parts = []; let last = 0, paren = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i], ch = c === "'" && /^'(?:\\.|[^'\\])'/.exec(src.slice(i, i + 4));
    if (ch) { i += ch[0].length - 1; continue; }
    if (c === '"' || ((c === '$' || c === '@') && /^[$@]{1,3}"/.test(src.slice(i, i + 4)))) { const e = strEnd(src, i); if (e > i) { i = e - 1; continue; } }
    if (c === '(') paren++; else if (c === ')') paren = Math.max(0, paren - 1);
    else if (!paren && (c === ';' || c === '{' || c === '}')) { parts.push([last, src.slice(last, i + 1)]); last = i + 1; }
  }
  parts.push([last, src.slice(last)]);
  for (const [at, s] of parts) for (const [id, re, msg, where, extra] of RULES) {
    if (id === 'SWALLOWED' || (where === 'prod' && test)) continue;
    const m = re.exec(s); if (m && (!extra || extra(s))) add(id, at + m.index + (m[0].length - m[0].trimStart().length), msg);
  }
  if (!test) {
    const sw = RULES.find(r => r[0] === 'SWALLOWED'); for (const m of src.matchAll(new RegExp(sw[1], 'g'))) add('SWALLOWED', m.index, sw[2]);
    for (const m of src.matchAll(LOOP)) {
      const open = m.index + m[0].length - 1, head = balanced(src, open); let b = head; while (/\s/.test(src[b])) b++;
      const end = src[b] === '{' ? balanced(src, b) : src.indexOf(';', b) + 1, body = src.slice(b, end); let x;
      if (/^(?:for|while)\b/.test(m[0]) && /attempt|retr|tries|IsCancellationRequested|Batch|batch|true\s*\)/.test(src.slice(m.index, head) + body.slice(0, 200))) continue;
      if (/\bTake\s*\(|\bTOP\b|batch|chunk/i.test(src.slice(m.index, head))) continue;
      if ((x = DBCALL.exec(body))) add('QUERY_IN_LOOP', b + x.index, 'one round trip for each item. Load what you need first with one Contains or join');
      else if ((x = SAVE.exec(body))) add('SAVE_IN_LOOP', b + x.index, 'one transaction for each item, and a failure half-way leaves half the work. Save once after the loop, or in batches on purpose');
    }
    // The same set is asked "does it exist?" and then added to, a few lines later.
    for (const m of src.matchAll(/\bif\s*\(\s*!?\s*(?:await\s+)?\w+\.(\w+)\.Any(?:Async)?\s*\(/g)) if (new RegExp(`\\.${m[1]}\\.Add(?:Async)?\\s*\\(`).test(src.slice(m.index, m.index + 1200))) add('CHECK_THEN_INSERT', m.index, 'two requests can both pass this check. Is there a unique constraint, and is its violation handled?');
    if (retry) for (const m of src.matchAll(/\.BeginTransaction(?:Async)?\s*\(/g)) if (!/CreateExecutionStrategy|ExecuteInTransaction/.test(src)) add('TX_WITHOUT_STRATEGY', m.index, 'EnableRetryOnFailure is on in this code base: this throws unless the whole unit runs inside CreateExecutionStrategy().ExecuteAsync');
  }
  return hits.sort((a, b) => a.line - b.line);
}
function strEnd(src, i) {
  const raw = /^\$*("{3,})/.exec(src.slice(i, i + 12)); if (raw) { const e = src.indexOf(raw[1], i + raw[0].length); return e < 0 ? src.length : e + raw[1].length; }
  const m = /^([$@]*)"/.exec(src.slice(i, i + 4)); if (!m) return i; const verb = m[1].includes('@');
  for (let j = i + m[0].length; j < src.length; j++) { if (src[j] === '\\' && !verb) j++; else if (src[j] === '"') { if (verb && src[j + 1] === '"') j++; else return j + 1; } }
  return src.length;
}

if (process.argv[1]?.endsWith('scan-data-code.mjs')) {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); process.exit(0); }
  const tests = argv.includes('--tests'), paths = argv.filter(a => a !== '--tests');
  if (!paths.length || paths.some(p => p.startsWith('--'))) { console.error(HELP); process.exit(2); }
  const skipped = new Set(); let files, n = 0;
  try { files = paths.flatMap(p => walk(p, f => /\.cs$/i.test(f) && !/\.Designer\.cs$|ModelSnapshot\.cs$|\.g\.cs$|[\\/]Migrations[\\/]/i.test(f), skipped)); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  const texts = files.map(f => [f, readFileSync(f, 'utf8').replace(/^\uFEFF/, '')]), retry = texts.some(([, t]) => /EnableRetryOnFailure\s*\(/.test(stripCs(t)));
  for (const [f, t] of texts) for (const h of scan(t, { test: !tests && isTest(f), retry })) { n++; console.log(`${CODES[h.id]} ${h.id} ${f}:${h.line} ${h.msg}`); }
  if (skipped.size) console.log(`Not scanned: folders named ${[...skipped].sort().join(', ')}.`);
  console.log(`${files.length} files, ${n} leads. Confirm each by reading the code and the SQL it produces (ToQueryString or the log). Missing indexes, missing tenant checks and wrong results are not visible here.`);
  process.exitCode = n ? 1 : 0;
}
