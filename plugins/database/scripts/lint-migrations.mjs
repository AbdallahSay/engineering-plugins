#!/usr/bin/env node
// Finds risky steps in SQL and EF Core (C#) migration files. Produces leads, not verdicts. Reads files only.
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join, basename } from 'node:path';

export const SKIP = new Set(['node_modules', '.git', 'bin', 'obj', 'dist', 'build', 'vendor', '.next', '.angular', 'coverage', '.venv', 'venv']);
// Failure IDs are explained in skills/ai-pitfalls/references/.
export const CODES = { DROP_TABLE: 'DB-15', DROP_COLUMN: 'DB-15', RENAME: 'DB-15', DROP_AND_ADD: 'DB-15', NOT_NULL_NO_DEFAULT: 'DB-16', NOT_NULL_DEFAULT: 'DB-17', VOLATILE_DEFAULT: 'DB-17', INVENTED_VALUE: 'DB-16', SET_NOT_NULL: 'DB-16', UNIQUE_ON_DATA: 'DB-16', INDEX_BLOCKS: 'DB-17', FK_VALIDATES: 'DB-17', CHECK_VALIDATES: 'DB-17', CONCURRENTLY_IN_TX: 'DB-17', INVALID_INDEX_KEPT: 'DB-17', NO_LOCK_TIMEOUT: 'DB-17', NARROWS: 'DB-18', ALTER_TYPE: 'DB-18', WHOLE_TABLE: 'DB-19', MIXED: 'DB-19', ENUM_SAME_TX: 'DB-19', NOT_TRUSTED: 'DB-20', MANY_RISKS: 'DB-24', DATABASE_SETTING: 'DB-24', FK_NO_INDEX: 'DB-08', BULK_UNCHECKED: 'DB-43' };
const HELP = `usage: lint-migrations.mjs [--engine sqlserver|postgres|mysql] [--all] <file-or-folder>...
Checks .sql files and EF Core migrations (.cs) for data loss, long locks and unsafe ordering.
  --engine   when detection from the file is wrong or impossible
  --all      also check "down" scripts (*.down.sql, *rollback*.sql, folders named down)
Tables created in the same file are treated as empty, so their indexes and constraints are not reported.
Exit code: 0 no leads, 1 leads, 2 bad input.`;

// ---------- SQL text ----------
// Replaces comments, string literals and dollar-quoted bodies with blanks of equal length, so offsets and lines stay true.
export function blank(sql, { keepStrings = false } = {}) {
  let out = '', i = 0;
  const wipe = to => { out += sql.slice(i, to).replace(/[^\r\n]/g, ' '); i = to; };
  while (i < sql.length) {
    const two = sql.substr(i, 2), c = sql[i];
    if (two === '--') { const e = sql.indexOf('\n', i); wipe(e < 0 ? sql.length : e); }
    else if (two === '/*') { let d = 1, j = i + 2; while (j < sql.length && d) { const t = sql.substr(j, 2); if (t === '/*') { d++; j += 2; } else if (t === '*/') { d--; j += 2; } else j++; } wipe(j); }
    else if (c === "'") { let j = i + 1; while (j < sql.length) { if (sql[j] === "'") { if (sql[j + 1] === "'") j += 2; else break; } else j++; } if (keepStrings) { out += sql.slice(i, j + 1); i = j + 1; } else { out += "'"; i++; wipe(Math.min(j, sql.length)); if (i < sql.length) { out += "'"; i++; } } }
    else if (c === '$') { const m = /^\$\w*\$/.exec(sql.slice(i, i + 64)); if (m) { const e = sql.indexOf(m[0], i + m[0].length); wipe(e < 0 ? sql.length : e + m[0].length); } else { out += c; i++; } }
    else { out += c; i++; }
  }
  return out;
}
const START = /^(?:ALTER\s+(?!COLUMN\b)|CREATE\s|DROP\s+(?!COLUMN\b|CONSTRAINT\b|DEFAULT\b|NOT\b|IDENTITY\b|EXPRESSION\b|PRIMARY\b|FOREIGN\b|CHECK\b)|UPDATE\s+(?!STATISTICS\b)|DELETE\s|INSERT\s|MERGE\s|EXEC(?:UTE)?\b|TRUNCATE\s|BEGIN\b|COMMIT\b|ROLLBACK\b|SET\s|IF\b|DECLARE\b|GO\s*$|WITH\s|SELECT\s|UPDATE\s+STATISTICS)/i;
// Splits on ";", GO and, for T-SQL without semicolons, on lines that start a new statement.
export function statements(sql) {
  const b = blank(sql), out = [];
  let depth = 0, start = 0;
  const push = end => { const t = b.slice(start, end); if (t.trim()) { const lead = t.length - t.trimStart().length; out.push({ text: t.trim(), raw: sql.slice(start + lead, end), line: b.slice(0, start + lead).split('\n').length }); } start = end; };
  for (let i = 0; i < b.length; i++) {
    const c = b[i];
    if (c === '(') depth++; else if (c === ')') depth = Math.max(0, depth - 1);
    else if (c === ';' && !depth) { push(i); start = i + 1; }
    else if (c === '\n' && !depth) {
      const eol = b.indexOf('\n', i + 1), line = b.slice(i + 1, eol < 0 ? b.length : eol).trim();
      const cur = b.slice(start, i).trim();
      if (/^GO$/i.test(line)) { push(i); start = eol < 0 ? b.length : eol; if (out.length) out.at(-1).endBatch = true; i = start - 1; }
      else if (cur && START.test(line) && !/(?:\bON|\bDO|\bFOR|\bAFTER|\bOR|\bAS|,|\bTHEN)$/i.test(cur)
        && !(/^(?:SET|SELECT)\b/i.test(line) && /^(?:UPDATE|INSERT|WITH|CREATE|MERGE|IF|ALTER)\b/i.test(cur)) && !(/^WITH\b/i.test(line) && !/^WITH\s+\w+.*\bAS\b/i.test(line))
        && !(/^(?:UPDATE|DELETE|INSERT)\b/i.test(line) && /^(?:WITH|MERGE)\b/i.test(cur))) push(i);
    }
  }
  push(b.length);
  // The body of a routine or trigger is not part of the migration's own work.
  let inRoutine = false;
  return out.filter(s => { if (inRoutine) { if (s.endBatch) inRoutine = false; return false; } if (/^(?:CREATE|ALTER)\s+(?:OR\s+(?:ALTER|REPLACE)\s+)?(?:PROC|FUNCTION|TRIGGER)/i.test(s.text)) { inRoutine = !s.endBatch && !/\bLANGUAGE\b|\bEXECUTE\s+(?:FUNCTION|PROCEDURE)\b/i.test(s.text); return false; } return !/^GO$/i.test(s.text); });
}
const ID = String.raw`(?:\[[^\]]+\]|"[^"]+"|\`[^\`]+\`|[\w$#]+)`, NAME = String.raw`${ID}(?:\s*\.\s*${ID}){0,2}`;
export const clean = n => (n ?? '').replace(/["\[\]`\s]/g, '').split('.').pop().toLowerCase();
export const cols = s => splitTop(s).map(x => clean(x.replace(/\s+(?:ASC|DESC|NULLS\s+\w+|COLLATE\s+\S+)\b.*$/i, '')));
export function splitTop(s) {
  const out = []; let d = 0, last = 0, q = '';
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === q) q = ''; } else if (c === "'" || c === '"') q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) { out.push(s.slice(last, i)); last = i + 1; } }
  if (s.slice(last).trim()) out.push(s.slice(last));
  return out.map(x => x.trim());
}
export function group(s, at) { let d = 0; for (let i = at; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')' && !--d) return s.slice(at + 1, i); } return s.slice(at + 1); }

export function detectEngine(t) {
  if (/ENGINE\s*=\s*InnoDB|AUTO_INCREMENT|ALGORITHM\s*=/i.test(t)) return 'mysql';
  if (/Npgsql|\btimestamptz\b|\bjsonb\b|\bCONCURRENTLY\b|\bbigserial\b|\bserial\b|\$\w*\$|\btimestamp with(?:out)? time zone\b|\bcharacter varying\b|\bNOT VALID\b|\bpg_catalog\b|\bgen_random_uuid\b|\buuidv7\b|\block_timeout\b/i.test(t)) return 'postgres';
  if (/SqlServer:|^\s*GO\s*$|\[\w+\]\s*\.?\s*[\[(]|\bn(?:var)?char\b|\bdatetime2\b|\buniqueidentifier\b|\bsp_rename\b|\bIDENTITY\s*\(|\bdbo\./im.test(t)) return 'sqlserver';
  return 'unknown';
}

// ---------- rules on a neutral list of steps ----------
// op: {k, table, col, cols, type, nullable, def, unique, online, line, ...}
const VOLATILE = /newid|newsequentialid|gen_random_uuid|uuid_generate|uuidv[47]|random\s*\(|clock_timestamp|nextval/i;
const MSG = {
  INDEX_BLOCKS: { sqlserver: 'writes to the table wait while this index is built (all access waits for a clustered one). Enterprise and Azure SQL: WITH (ONLINE = ON). Other editions: run it in a quiet window', postgres: 'writes wait while this index is built: use CREATE INDEX CONCURRENTLY in its own migration, outside a transaction', mysql: 'usually allows writes, but state ALGORITHM=INPLACE, LOCK=NONE so that it fails instead of blocking', unknown: 'may block writes while the index is built' },
  NOT_NULL_DEFAULT: { sqlserver: 'instant only on Enterprise and Azure SQL with a constant default; other editions write every row under a lock that stops reads too', unknown: 'may rewrite the table: check the engine and version' },
  SET_NOT_NULL: { sqlserver: 'scans the table under a lock that stops all access, and fails on any NULL. Backfill and verify first', postgres: 'scans under ACCESS EXCLUSIVE. Add CHECK (col IS NOT NULL) NOT VALID, VALIDATE it, then SET NOT NULL', unknown: 'fails on any NULL and scans the table' },
  ALTER_TYPE: { sqlserver: 'may rewrite every row under a lock that stops all access. Making varchar/nvarchar longer (not to max) with the same nullability is instant', postgres: 'rewrites the table and its indexes under ACCESS EXCLUSIVE, except a longer varchar or varchar to text', unknown: 'may rewrite the table and lose precision or text' },
  FK_VALIDATES: { sqlserver: 'checks every existing row while the table is locked. Find orphans first', postgres: 'blocks writes on both tables while it checks every row: add it NOT VALID, then VALIDATE CONSTRAINT in a later transaction', unknown: 'checks every existing row' },
  CHECK_VALIDATES: { sqlserver: 'checks every existing row while the table is locked. Find offenders first', postgres: 'checks every row under ACCESS EXCLUSIVE: add it NOT VALID, then VALIDATE CONSTRAINT', unknown: 'checks every existing row' },
};
const msg = (id, e) => MSG[id][e] ?? MSG[id].unknown;

export function judge(ops, engine) {
  const hits = [], add = (id, level, o, m) => hits.push({ id, level, line: o.line, msg: `${o.table ? o.table + (o.col ? '.' + o.col : '') + ': ' : ''}${m}` });
  const made = new Set(), indexes = [], fks = [], dropped = [], added = [], risky = new Set();
  for (const o of ops) {
    if (o.k === 'createTable') made.add(o.table);
    if (o.k === 'index' || o.k === 'key') indexes.push(o);
    if (o.k === 'fk') fks.push(o);
    if (o.k === 'dropColumn') dropped.push(o);
    if (o.k === 'addColumn') added.push(o);
  }
  const old = o => !made.has(o.table);
  let schema = 0, data = 0;
  for (const o of ops) {
    if (['addColumn', 'alterColumn', 'dropColumn', 'index', 'key', 'fk', 'check', 'rename', 'dropTable', 'createTable'].includes(o.k)) schema++;
    if (!['createTable', 'transaction'].includes(o.k) && o.table && !old(o)) continue;
    switch (o.k) {
      case 'dropTable': add('DROP_TABLE', 'HIGH', o, 'data is gone for good. Is it unused by every running version, and is there a tested restore?'); risky.add(o); break;
      case 'dropColumn': add('DROP_COLUMN', 'HIGH', o, 'data is gone, and code still running from the previous release breaks. Drop it one release after the last reader'); risky.add(o); break;
      case 'rename': add('RENAME', 'HIGH', o, 'the previous release fails the moment this runs. Expand and contract instead, unless the application is stopped'); risky.add(o); break;
      case 'addColumn':
        if (o.nullable === false && !o.identity) {
          if (o.def === undefined && !o.rowversion && !o.computed) { add('NOT_NULL_NO_DEFAULT', 'HIGH', o, 'fails on a table that has rows, and old code that does not send the column fails too'); risky.add(o); }
          else if (o.def !== undefined && VOLATILE.test(o.def)) { add('VOLATILE_DEFAULT', 'HIGH', o, 'a different value per row means every row is written while the table is locked'); risky.add(o); }
          else if (o.def !== undefined && engine !== 'postgres' && engine !== 'mysql') { add('NOT_NULL_DEFAULT', 'MEDIUM', o, msg('NOT_NULL_DEFAULT', engine)); }
          if (o.def !== undefined && o.ef && /^(?:""|0m?|0L|false|new Guid\("0{8}-0{4}|new DateTime\(1, 1, 1|new DateTimeOffset\(new DateTime\(1, 1, 1)/.test(o.def)) add('INVENTED_VALUE', 'MEDIUM', o, `EF filled in ${o.def.slice(0, 40)} for existing rows. Is that a true fact about them?`);
        } else if (o.def !== undefined && VOLATILE.test(o.def) && engine === 'postgres') { add('VOLATILE_DEFAULT', 'HIGH', o, 'rewrites the table under ACCESS EXCLUSIVE'); risky.add(o); }
        break;
      case 'alterColumn': {
        const len = t => { const m = /^n?(?:var)?(?:char|binary|character varying)\w*\s*\(\s*(\d+|max)/i.exec(t ?? ''); return m ? (m[1].toLowerCase() === 'max' ? Infinity : +m[1]) : /^text$/i.test(t ?? '') ? Infinity : undefined; };
        const base = t => (t ?? '').replace(/\s*\(.*/, '').trim().toLowerCase();
        if (o.nullable === false && o.wasNullable !== false && !(o.wasNullable === undefined && o.type)) { add('SET_NOT_NULL', 'MEDIUM', o, msg('SET_NOT_NULL', engine)); risky.add(o);
          if (o.ef && o.def !== undefined) add('INVENTED_VALUE', 'MEDIUM', o, `EF also runs one UPDATE that turns every NULL into ${o.def.slice(0, 40)}. Is that true, and is the table small enough for one statement?`); }
        if (o.type && o.oldType && o.type !== o.oldType) {
          const a = len(o.oldType), b = len(o.type), same = base(o.type) === base(o.oldType);
          if (same && a !== undefined && b < a) { add('NARROWS', 'HIGH', o, `${o.oldType} to ${o.type}: fails or cuts text that is too long. Measure the longest value first`); risky.add(o); }
          else if (!(same && b > a && b !== Infinity) && !(engine === 'postgres' && b === Infinity)) { add('ALTER_TYPE', 'HIGH', o, `${o.oldType} to ${o.type}: ${msg('ALTER_TYPE', engine)}`); risky.add(o); }
        } else if (o.type && !o.oldType) { add('ALTER_TYPE', 'MEDIUM', o, `to ${o.type}: ${msg('ALTER_TYPE', engine)}`); risky.add(o); }
        break;
      }
      case 'index': case 'key':
        if (o.concurrent && o.inTx) add('CONCURRENTLY_IN_TX', 'HIGH', o, 'CONCURRENTLY fails inside a transaction. In EF use suppressTransaction: true, alone in its migration');
        if (o.concurrent && o.ifNotExists) add('INVALID_INDEX_KEPT', 'MEDIUM', o, 'if an earlier attempt failed, IF NOT EXISTS keeps the INVALID index and reports success. Check pg_index.indisvalid');
        if (!o.online && !o.concurrent && !o.usingIndex) { add('INDEX_BLOCKS', 'MEDIUM', o, msg('INDEX_BLOCKS', engine)); risky.add(o); }
        if (o.unique) add('UNIQUE_ON_DATA', 'MEDIUM', o, 'fails if duplicates exist. Count them first, using the column\'s own collation');
        break;
      case 'fk': case 'check':
        if (o.nocheck) add('NOT_TRUSTED', 'MEDIUM', o, 'WITH NOCHECK leaves bad rows in place and the optimiser ignores the constraint. Follow with WITH CHECK CHECK CONSTRAINT');
        else if (!o.notValid) { add(o.k === 'fk' ? 'FK_VALIDATES' : 'CHECK_VALIDATES', 'MEDIUM', o, msg(o.k === 'fk' ? 'FK_VALIDATES' : 'CHECK_VALIDATES', engine)); risky.add(o); }
        break;
      case 'data':
        data++;
        if (o.all) { add('WHOLE_TABLE', 'HIGH', o, `${o.verb} with no WHERE: one long transaction that locks and logs every row. Batch it outside the schema migration, and check it is intended`); risky.add(o); }
        break;
      case 'bulk': if (!o.checked) add('BULK_UNCHECKED', 'MEDIUM', o, 'CHECK and FOREIGN KEY constraints are skipped and end up not trusted. Add CHECK_CONSTRAINTS, or load a staging table first'); break;
      case 'enumValue': if (ops.some(x => x !== o && x.k === 'data')) add('ENUM_SAME_TX', 'MEDIUM', o, 'a new enum value cannot be used until its transaction commits. Put the data step in the next migration'); break;
      case 'database': add('DATABASE_SETTING', 'MEDIUM', o, 'changes the whole database and may need every other connection closed'); break;
    }
  }
  for (const f of fks) if (engine !== 'mysql' && !indexes.some(i => i.table === f.table && f.cols.every((c, n) => i.cols.slice(0, f.cols.length).includes(c)))) add('FK_NO_INDEX', 'MEDIUM', f, `no index starting with (${f.cols.join(', ')}) in these files: deletes in ${f.ref || 'the parent'} scan this table. It may exist in an earlier migration`);
  for (const d of dropped) { const a = added.find(x => x.table === d.table && old(x)); if (a) add('DROP_AND_ADD', 'HIGH', d, `${a.col} is added to the same table: if this is a rename, every value is lost`); }
  if (schema && data && risky.size) add('MIXED', 'MEDIUM', ops.find(o => o.k === 'data'), 'schema and data changes in one migration hold schema locks for as long as the data takes. Split them');
  if (risky.size > 2) add('MANY_RISKS', 'MEDIUM', [...risky][0], `${risky.size} risky steps in one migration: one failure leaves you unsure what was applied. One risky step each`);
  if (engine === 'postgres' && risky.size && !ops.some(o => o.k === 'lockTimeout')) add('NO_LOCK_TIMEOUT', 'LOW', [...risky][0], 'no lock_timeout seen: while the statement waits for a lock, every later query on the table queues behind it');
  return hits;
}

// ---------- SQL to steps ----------
export function sqlOps(sql, { line0 = 0, tx = false, inlineTx } = {}) {
  const ops = []; let inTx = tx;
  for (const st of statements(sql)) {
    const s = st.text.replace(/\s+/g, ' '), line = st.line + line0; let m;
    const push = o => ops.push({ line, inTx, ...o });
    if (/^BEGIN(?: (?:TRAN|TRANSACTION|WORK)\b.*)?$|^START TRANSACTION/i.test(s)) { inTx = true; continue; }
    if (/^COMMIT|^ROLLBACK/i.test(s)) { inTx = tx; continue; }
    if (/lock_timeout/i.test(s)) { push({ k: 'lockTimeout' }); continue; }
    // EXEC(N'...') and EXEC sp_executesql N'...' hold real statements: EF idempotent scripts use them.
    if ((m = /\bEXEC(?:UTE)?\s*(?:\(\s*|(?:sys\s*\.\s*)?sp_executesql\s+)N?'((?:[^']|'')*)'\s*(\+)?/i.exec(st.raw)) && !m[2]) { ops.push(...sqlOps(m[1].replace(/''/g, "'"), { line0: line - 1, tx: inTx })); continue; }
    if ((m = /\bsp_rename\s+(?:@objname\s*=\s*)?N?'([^']+)'/i.exec(st.raw))) { const p = m[1].replace(/[\[\]"]/g, '').split('.'); push(/'INDEX'/i.test(st.raw) ? { k: 'other' } : /'COLUMN'/i.test(st.raw) ? { k: 'rename', table: clean(p.at(-2)), col: clean(p.at(-1)) } : { k: 'rename', table: clean(p.at(-1)) }); continue; }
    const body = s.replace(/^IF\b.*?\b(?=(?:ALTER|CREATE|DROP|UPDATE|DELETE|TRUNCATE)\s)/i, '').replace(/^BEGIN\s+(?=\w)/i, '');
    if ((m = new RegExp(`^CREATE (?:(?:GLOBAL|LOCAL) )?(?:TEMP(?:ORARY)?|UNLOGGED)? ?TABLE (?:IF NOT EXISTS )?(${NAME})\\s*(\\()?`, 'i').exec(body))) {
      const table = clean(m[1]); push({ k: 'createTable', table });
      if (m[2]) for (const part of splitTop(group(body, m[0].length - 1))) {
        let f; const c = clean((new RegExp(`^${ID}`).exec(part) ?? [''])[0]);
        const pre = part.replace(new RegExp(`^CONSTRAINT ${ID} `, 'i'), '');
        if ((f = new RegExp(`^FOREIGN KEY\\s*\\(([^)]*)\\)\\s*REFERENCES (${NAME})`, 'i').exec(pre))) push({ k: 'fk', table, cols: cols(f[1]), ref: clean(f[2]) });
        else if ((f = /^(?:PRIMARY KEY|UNIQUE)(?: (?:NON)?CLUSTERED)?\s*\(([^)]*)\)/i.exec(pre))) push({ k: 'key', table, cols: cols(f[1]) });
        else if ((f = new RegExp(`\\bREFERENCES (${NAME})`, 'i').exec(part))) { push({ k: 'fk', table, cols: [c], ref: clean(f[1]) }); if (/\b(?:PRIMARY KEY|UNIQUE)\b/i.test(part)) push({ k: 'key', table, cols: [c] }); }
        else if (/\b(?:PRIMARY KEY|UNIQUE)\b/i.test(part)) push({ k: 'key', table, cols: [c] });
      }
    } else if ((m = new RegExp(`^CREATE (UNIQUE )?((?:NON)?CLUSTERED |FULLTEXT |SPATIAL |XML |VECTOR )?(?:COLUMNSTORE )?INDEX (CONCURRENTLY )?(IF NOT EXISTS )?(?:(?!ON )${NAME} )?ON (?:ONLY )?(${NAME})(?: USING \\w+)?\\s*\\(`, 'i').exec(body))) {
      push({ k: 'index', table: clean(m[5]), cols: cols(group(body, m[0].length - 1)), unique: !!m[1], concurrent: !!m[3], ifNotExists: !!m[4], online: /\bONLINE\s*=\s*ON\b|LOCK\s*=\s*NONE/i.test(body) });
    } else if ((m = new RegExp(`^DROP TABLE (?:IF EXISTS )?(${NAME})`, 'i').exec(body))) push({ k: 'dropTable', table: clean(m[1]) });
    else if ((m = new RegExp(`^TRUNCATE (?:TABLE )?(?:ONLY )?(${NAME})`, 'i').exec(body))) push({ k: 'data', table: clean(m[1]), verb: 'TRUNCATE', all: true });
    else if ((m = new RegExp(`^UPDATE (?!STATISTICS)(?:TOP\\s*\\([^)]*\\) )?(?:ONLY )?(${NAME})`, 'i').exec(body))) push({ k: 'data', table: clean(m[1]), verb: 'UPDATE', all: !/\bWHERE\b|\bJOIN\b|\bTOP\b/i.test(body) });
    else if ((m = new RegExp(`^DELETE (?:TOP\\s*\\([^)]*\\) )?(?:FROM )?(?:ONLY )?(${NAME})`, 'i').exec(body))) push({ k: 'data', table: clean(m[1]), verb: 'DELETE', all: !/\bWHERE\b|\bJOIN\b|\bTOP\b/i.test(body) });
    else if (/^(?:INSERT|MERGE)\b/i.test(body)) push({ k: 'data', verb: 'INSERT' });
    else if (/^BULK INSERT\b/i.test(body)) push({ k: 'bulk', checked: /\bCHECK_CONSTRAINTS\b/i.test(body) });
    else if (/^ALTER TYPE .* ADD VALUE/i.test(body)) push({ k: 'enumValue' });
    else if (/^ALTER DATABASE\b(?! SCOPED)/i.test(body)) push({ k: 'database' });
    else if ((m = new RegExp(`^ALTER TABLE (?:IF EXISTS )?(?:ONLY )?(${NAME})\\s+(.*)$`, 'i').exec(body))) alter(clean(m[1]), m[2], push);
  }
  return ops;
}
function alter(table, rest, push) {
  let nocheck = false, last = '';
  rest = rest.replace(/^WITH (NO)?CHECK\s+(?=ADD|CHECK)/i, (_, n) => { nocheck = !!n; return ''; });
  for (let a of splitTop(rest)) {
    let m;
    if (/^(?:ADD|ALTER|DROP|RENAME|VALIDATE|SET|ENABLE|DISABLE|MODIFY|CHANGE|CHECK|NOCHECK|SWITCH|REBUILD|ATTACH|DETACH|OWNER|REPLICA|FORCE|ALGORITHM|LOCK)\b/i.test(a)) last = /^ADD\b/i.test(a) ? 'ADD ' : /^DROP COLUMN\b/i.test(a) ? 'DROP COLUMN ' : ''; else a = last + a;
    const notValid = /\bNOT VALID\b/i.test(a);
    if ((m = new RegExp(`^RENAME (?:COLUMN )?(?!TO\\b|CONSTRAINT\\b|INDEX\\b)(${ID}) TO `, 'i').exec(a))) push({ k: 'rename', table, col: clean(m[1]) });
    else if (/^RENAME TO\b/i.test(a)) push({ k: 'rename', table });
    else if (/^DROP (?:CONSTRAINT|INDEX|KEY|PRIMARY|FOREIGN|CHECK|PERIOD|PARTITION)\b/i.test(a)) push({ k: 'other', table });
    else if ((m = new RegExp(`^DROP (?:COLUMN )?(?:IF EXISTS )?(${ID})`, 'i').exec(a))) push({ k: 'dropColumn', table, col: clean(m[1]) });
    else if ((m = new RegExp(`^ALTER (?:COLUMN )?(${ID}) (.*)$`, 'i').exec(a))) {
      const col = clean(m[1]), d = m[2]; let t;
      if (/^SET NOT NULL/i.test(d)) push({ k: 'alterColumn', table, col, nullable: false });
      else if ((t = /^(?:SET DATA )?TYPE (.+?)(?: USING .*| COLLATE .*)?$/i.exec(d))) push({ k: 'alterColumn', table, col, type: t[1] });
      else if (!/^(?:SET|DROP|ADD|RESTART)\b/i.test(d)) push({ k: 'alterColumn', table, col, type: d.replace(/\s+(?:NOT )?NULL\b.*|\s+COLLATE .*|\s+WITH\s*\(.*/i, ''), nullable: /\bNOT NULL\b/i.test(d) ? false : undefined });
    } else if ((m = new RegExp(`^(?:MODIFY|CHANGE) (?:COLUMN )?(${ID}) (.*)$`, 'i').exec(a))) push({ k: 'alterColumn', table, col: clean(m[1]), type: m[2] });
    else if (/^ADD\b/i.test(a)) {
      const b = a.replace(/^ADD\s+/i, '').replace(new RegExp(`^CONSTRAINT (?:IF NOT EXISTS )?${ID} `, 'i'), '');
      if ((m = new RegExp(`^FOREIGN KEY\\s*\\(([^)]*)\\)\\s*REFERENCES (${NAME})`, 'i').exec(b))) push({ k: 'fk', table, cols: cols(m[1]), ref: clean(m[2]), notValid, nocheck });
      else if (/^CHECK\b/i.test(b)) push({ k: 'check', table, notValid, nocheck });
      else if (/^(?:DEFAULT|PERIOD|PARTITION|NOT NULL)\b/i.test(b)) push({ k: 'other', table });
      else if ((m = /^(PRIMARY KEY|UNIQUE)(?: INDEX| KEY)?(?: (?:NON)?CLUSTERED)?(?: NULLS NOT DISTINCT)?\s*(\(|USING INDEX)/i.exec(b))) push({ k: 'key', table, unique: true, usingIndex: /USING/i.test(m[2]), cols: m[2] === '(' ? cols(group(b, m[0].length - 1)) : [], online: /\bONLINE\s*=\s*ON\b/i.test(b) });
      else if ((m = new RegExp(`^(?:COLUMN )?(?:IF NOT EXISTS )?(${ID}) (.*)$`, 'i').exec(b))) {
        const d = m[2], col = clean(m[1]), def = /\bDEFAULT\s+(.+?)(?=\s+(?:NOT NULL|NULL|CONSTRAINT|CHECK|REFERENCES|UNIQUE|WITH VALUES|COLLATE)\b|$)/i.exec(d);
        push({ k: 'addColumn', table, col, nullable: !/\bNOT NULL\b|\bPRIMARY KEY\b/i.test(d), def: def?.[1], identity: /\bIDENTITY\b|\b(?:big|small)?serial\b|AUTO_INCREMENT/i.test(d), rowversion: /\browversion\b|\btimestamp\b(?!\s*(?:with|\())/i.test(d) && !/time zone/i.test(d), computed: /\bAS\s*\(/i.test(d) });
        if ((m = new RegExp(`\\bREFERENCES (${NAME})`, 'i').exec(d))) push({ k: 'fk', table, cols: [col], ref: clean(m[1]) });
        if (/\bUNIQUE\b/i.test(d)) push({ k: 'key', table, cols: [col], unique: true });
      }
    }
  }
}

// ---------- EF Core C# to steps ----------
function csString(src, i) { // returns [value, end] of the string literal at i, or null
  const raw = /^\$*("{3,})/.exec(src.slice(i, i + 12));
  if (raw) { const s = i + raw[0].length, e = src.indexOf(raw[1], s); return [src.slice(s, e < 0 ? src.length : e), e < 0 ? src.length : e + raw[1].length]; }
  const m = /^(\$@|@\$|@|\$)?"/.exec(src.slice(i, i + 3)); if (!m) return null;
  const verb = m[1]?.includes('@'); let j = i + m[0].length, v = '';
  for (; j < src.length; j++) {
    if (src[j] === '"') { if (verb && src[j + 1] === '"') { v += '"'; j++; } else break; }
    else if (src[j] === '\\' && !verb) { j++; v += src[j] === 'n' ? '\n' : src[j] === 't' ? '\t' : src[j] === 'r' ? '' : src[j]; }
    else v += src[j];
  }
  return [v, j + 1];
}
export function stripCs(src) { // blanks comments, leaves strings
  let out = '';
  for (let i = 0; i < src.length;) {
    const s = /["$@]/.test(src[i]) ? csString(src, i) : null;
    if (s) { out += src.slice(i, s[1]); i = s[1]; }
    else if (src[i] === "'") { const m = /^'(?:\\.[^']*|[^'\\])'/.exec(src.slice(i, i + 12)); const n = m ? m[0].length : 1; out += src.slice(i, i + n); i += n; }
    else if (src.startsWith('//', i)) { const e = src.indexOf('\n', i); const n = e < 0 ? src.length : e; out += ' '.repeat(n - i); i = n; }
    else if (src.startsWith('/*', i)) { const e = src.indexOf('*/', i + 2); const n = e < 0 ? src.length : e + 2; out += src.slice(i, n).replace(/[^\r\n]/g, ' '); i = n; }
    else out += src[i++];
  }
  return out;
}
export function balanced(src, open) { // index just after the bracket matching the one at open
  let d = 0;
  for (let i = open; i < src.length;) {
    const s = /["$@]/.test(src[i]) ? csString(src, i) : null;
    if (s) { i = s[1]; continue; }
    const ch = src[i] === "'" && /^'(?:\\.|[^'\\])'/.exec(src.slice(i, i + 4));
    if (ch) { i += ch[0].length; continue; }
    if ('([{'.includes(src[i])) d++; else if (')]}'.includes(src[i]) && !--d) return i + 1;
    i++;
  }
  return src.length;
}
function args(src) { // top-level arguments: {name: text} plus positional as 0,1,2
  const out = {}; let last = 0, n = 0;
  const put = t => { t = t.trim(); if (!t) return; const m = /^(\w+)\s*:(?!:)\s*([\s\S]*)$/.exec(t); if (m) out[m[1]] = m[2]; else out[n] = t; n++; };
  for (let i = 0; i < src.length;) {
    const s = /["$@]/.test(src[i]) ? csString(src, i) : null;
    if (s) i = s[1]; else if ('([{'.includes(src[i])) i = balanced(src, i); else { if (src[i] === ',') { put(src.slice(last, i)); last = i + 1; } i++; }
  }
  put(src.slice(last)); return out;
}
const lit = t => { if (t === undefined) return undefined; const i = t.search(/["$@]/); return i < 0 ? t : csString(t, i)?.[0]; };
const lits = t => [...(t ?? '').matchAll(/"([^"]*)"|\b\w+\.(\w+)\b/g)].map(m => (m[1] ?? m[2]).toLowerCase());
export function efOps(source) {
  const src = stripCs(source), up = /\boverride\s+void\s+Up\s*\([^)]*\)\s*/.exec(src);
  if (!up) return null;
  const from = up.index + up[0].length, arrow = src.startsWith('=>', from), end = arrow ? src.indexOf(';', from) : balanced(src, from), ops = [];
  const lineAt = i => src.slice(0, i).split('\n').length, low = s => clean(lit(s));
  const re = /\b\w+\s*\.\s*(\w+)\s*(<[^(;]*?>)?\s*\(/g; re.lastIndex = from;
  for (let m; (m = re.exec(src)) && m.index < end;) {
    const open = m.index + m[0].length - 1, close = balanced(src, open), a = args(src.slice(open + 1, close - 1)), line = lineAt(m.index), name = m[1];
    const push = o => ops.push({ line, ef: true, inTx: true, ...o });
    const table = low(a.table ?? a[1]), tail = src.slice(close, src.indexOf(';', close));
    const col = (x, t, c) => ({ table: t, col: c, type: lit(x.type), nullable: x.nullable === 'true', def: x.defaultValue ?? x.defaultValueSql, computed: !!x.computedColumnSql, rowversion: x.rowVersion === 'true', identity: /Identity|ValueGenerationStrategy/.test(tail) });
    if (name === 'CreateTable') {
      const t = low(a.name ?? a[0]); push({ k: 'createTable', table: t });
      const block = src.slice(open, close);
      for (const f of block.matchAll(/\.\s*(ForeignKey|PrimaryKey|UniqueConstraint)\s*\(/g)) {
        const o = f.index + f[0].length - 1, x = args(block.slice(o + 1, balanced(block, o) - 1)), at = lineAt(open + f.index);
        if (f[1] === 'ForeignKey') ops.push({ k: 'fk', ef: true, line: at, table: t, cols: lits(x.column ?? x.columns ?? x[1]), ref: low(x.principalTable) });
        else ops.push({ k: 'key', ef: true, line: at, table: t, cols: lits(x.columns ?? x[1]) });
      }
      re.lastIndex = close;
    } else if (name === 'AddColumn') push({ k: 'addColumn', ...col(a, table, low(a.name ?? a[0])) });
    else if (name === 'AlterColumn') push({ k: 'alterColumn', ...col(a, table, low(a.name ?? a[0])), oldType: lit(a.oldType) ?? lit(a.type), wasNullable: a.oldNullable === 'true' });
    else if (name === 'DropColumn') push({ k: 'dropColumn', table, col: low(a.name ?? a[0]) });
    else if (name === 'DropTable') push({ k: 'dropTable', table: low(a.name ?? a[0]) });
    else if (name === 'RenameColumn') push({ k: 'rename', table, col: low(a.name ?? a[0]) });
    else if (name === 'RenameTable') push({ k: 'rename', table: low(a.name ?? a[0]) });
    else if (name === 'CreateIndex') push({ k: 'index', table, cols: lits(a.column ?? a.columns ?? a[2]), unique: a.unique === 'true', online: /SqlServer:Online"\s*,\s*true/.test(tail), concurrent: /CreatedConcurrently"\s*,\s*true/.test(tail), inTx: false });
    else if (name === 'AddPrimaryKey' || name === 'AddUniqueConstraint') push({ k: 'key', table, cols: lits(a.column ?? a.columns ?? a[2]), unique: true });
    else if (name === 'AddForeignKey') push({ k: 'fk', table, cols: lits(a.column ?? a.columns ?? a[2]), ref: low(a.principalTable) });
    else if (name === 'AddCheckConstraint') push({ k: 'check', table });
    else if (name === 'InsertData') push({ k: 'data', verb: 'INSERT' });
    else if (name === 'UpdateData' || name === 'DeleteData') push({ k: 'data', table, verb: name === 'UpdateData' ? 'UPDATE' : 'DELETE' });
    else if (name === 'Sql') {
      const t = a.sql ?? a[0] ?? '', q = t.search(/["$@]/), s = q < 0 ? null : csString(t, q);
      if (s) { const at = lineAt(src.indexOf(t, open)); ops.push(...sqlOps(s[0], { line0: at - 1, tx: !/true/.test(a.suppressTransaction ?? a[1] ?? '') })); }
      re.lastIndex = close;
    }
  }
  return ops;
}

export function lint(text, { ef = false, engine } = {}) {
  engine ??= detectEngine(text);
  const ops = ef ? efOps(text) : sqlOps(text);
  if (!ops) return null;
  const seen = new Set();
  return { engine, hits: judge(ops, engine).filter(h => { const k = h.id + h.line + h.msg; return !seen.has(k) && seen.add(k); }).sort((a, b) => a.line - b.line) };
}
export function walk(p, want, skipped, top = true) {
  const s = lstatSync(p);
  if (s.isSymbolicLink()) return [];
  if (s.isDirectory()) { if (!top && SKIP.has(basename(p))) { skipped.add(basename(p)); return []; } return readdirSync(p).sort().flatMap(f => walk(join(p, f), want, skipped, false)); }
  return top || want(p) ? [p] : [];
}
export function readText(f) { const b = readFileSync(f); return b[0] === 0xff && b[1] === 0xfe ? b.toString('utf16le').slice(1) : b.toString('utf8').replace(/^\uFEFF/, ''); }

if (process.argv[1]?.endsWith('lint-migrations.mjs')) {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); process.exit(0); }
  const at = argv.indexOf('--engine'), engine = at >= 0 ? argv.splice(at, 2)[1] : undefined, all = argv.includes('--all'), paths = argv.filter(a => a !== '--all');
  if (!paths.length || paths.some(p => p.startsWith('--')) || (at >= 0 && !['sqlserver', 'postgres', 'mysql'].includes(engine))) { console.error(HELP); process.exit(2); }
  const skipped = new Set(), downs = []; let files, n = 0, checked = 0, unknown = 0;
  try { files = paths.flatMap(p => walk(p, f => /\.sql$/i.test(f) || (/\.cs$/i.test(f) && !/\.Designer\.cs$|ModelSnapshot\.cs$/i.test(f)), skipped)); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  for (const f of files) {
    if (!all && /(?:\.down\.sql|rollback[^\\/]*\.sql)$|[\\/]down[\\/][^\\/]+\.sql$/i.test(f)) { downs.push(f); continue; }
    const text = readText(f), ef = /\.cs$/i.test(f);
    if (ef && !/:\s*Migration\b/.test(text)) continue;
    const r = lint(text, { ef, engine }); if (!r) continue;
    checked++; if (r.engine === 'unknown') unknown++;
    for (const h of r.hits) { n++; console.log(`${h.level} ${CODES[h.id]} ${h.id} ${f}:${h.line} ${h.msg}`); }
  }
  if (skipped.size) console.log(`Not checked: folders named ${[...skipped].sort().join(', ')}.`);
  if (downs.length) console.log(`Not checked: ${downs.length} down or rollback scripts (use --all).`);
  if (unknown) console.log(`Engine not recognised in ${unknown} files: pass --engine for exact advice.`);
  console.log(`${checked} migrations, ${n} leads. Table size decides which ones matter: a lock on 500 rows is nothing, on 50 million it is an outage. No leads does not mean safe.`);
  process.exitCode = n ? 1 : 0;
}
