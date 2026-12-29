#!/usr/bin/env node
// Checks the tables, keys and indexes in SQL files (a dump, or the output of `dotnet ef dbcontext script`). Leads, not verdicts.
import { statements, splitTop, group, clean, cols, blank, detectEngine, walk, readText } from './lint-migrations.mjs';

// Failure IDs are explained in skills/ai-pitfalls/references/.
export const CODES = { NO_PRIMARY_KEY: 'DB-12', MONEY_TYPE: 'DB-05', OLD_DATETIME: 'DB-06', LOCAL_TIMESTAMP: 'DB-06', REMOVED_TYPE: 'DB-07', NOT_UNICODE: 'DB-07', LENGTH_ONE: 'DB-07', RANDOM_CLUSTERED: 'DB-12', KEY_TOO_WIDE: 'DB-12', UNIQUE_NULL: 'DB-10', UNIQUE_ACROSS_TENANTS: 'DB-11', FK_ACROSS_TENANTS: 'DB-11', FK_NO_INDEX: 'DB-08', NOT_TRUSTED: 'DB-20', FK_TYPE: 'DB-12', SET_NULL_REQUIRED: 'DB-14', REDUNDANT_INDEX: 'DB-13' };
const HELP = `usage: lint-schema.mjs [--engine sqlserver|postgres] [--tenant <column>] <file.sql or folder>...
Reads CREATE TABLE, CREATE INDEX and ALTER TABLE ... ADD, and reports missing keys, unindexed or mismatched
foreign keys, risky types, duplicate indexes and, with --tenant, keys and links that ignore the tenant.
Get the input with:  dotnet ef dbcontext script -o schema.sql   |   pg_dump --schema-only   |   SSMS > Generate Scripts
Exit code: 0 no leads, 1 leads, 2 bad input.`;
const ID = String.raw`(?:\[[^\]]+\]|"[^"]+"|[\w$#]+)`, NAME = String.raw`${ID}(?:\s*\.\s*${ID}){0,2}`;
const WORDS = /\s+(?:NOT NULL|NULL|DEFAULT|CONSTRAINT|PRIMARY|UNIQUE|REFERENCES|CHECK|COLLATE|IDENTITY|GENERATED|ROWGUIDCOL|SPARSE|AS|MASKED)\b.*$/i;
const ALIAS = { int4: 'int', integer: 'int', serial: 'int', int8: 'bigint', bigserial: 'bigint', int2: 'smallint', 'character varying': 'varchar', character: 'char', numeric: 'decimal' };
export const typeOf = t => { const m = /^([a-z_][\w ]*?)\s*(\(.*\))?$/i.exec(t.replace(/[\[\]"]/g, '').replace(/^\w+\.(?=\w)/, '').trim()); if (!m) return t.toLowerCase(); const b = m[1].toLowerCase(); return (ALIAS[b] ?? b) + (m[2] ?? '').replace(/\s/g, ''); };

export function parse(sql) {
  const T = new Map(), get = n => T.get(n) ?? T.set(n, { name: n, cols: new Map(), keys: [], idx: [], fks: [], line: 0 }).get(n);
  const constraint = (t, part, line) => {
    const p = part.replace(new RegExp(`^CONSTRAINT ${ID} `, 'i'), ''); let m;
    if ((m = new RegExp(`^FOREIGN KEY\\s*\\(([^)]*)\\)\\s*REFERENCES (${NAME})\\s*(?:\\(([^)]*)\\))?(.*)$`, 'i').exec(p))) { t.fks.push({ cols: cols(m[1]), ref: clean(m[2]), refCols: m[3] ? cols(m[3]) : null, setNull: /ON DELETE SET NULL(?!\s*\()/i.test(m[4]), line }); return true; }
    if ((m = /^(PRIMARY KEY|UNIQUE)(?: NULLS NOT DISTINCT)?(?: (?:NON)?CLUSTERED)?\s*\(/i.exec(p))) { t.keys.push({ cols: cols(group(p, m[0].length - 1)), pk: /^P/i.test(m[1]), heap: /NONCLUSTERED/i.test(m[0]), unique: true, distinctNulls: !/NOT DISTINCT/i.test(m[0]), line }); return true; }
    return /^(?:CHECK|EXCLUDE|PERIOD|INDEX|KEY|LIKE)\b/i.test(p);
  };
  // EF idempotent scripts wrap some statements in EXEC(N'...').
  const flat = statements(sql).flatMap(st => { const m = /\bEXEC(?:UTE)?\s*\(\s*N?'((?:[^']|'')*)'\s*\)/i.exec(st.raw); return m ? statements(m[1].replace(/''/g, "'")).map(x => ({ ...x, line: x.line + st.line - 1 })) : [st]; });
  for (const st of flat) {
    const s = st.text.replace(/\s+/g, ' '), line = st.line; let m;
    if ((m = new RegExp(`^CREATE (?:UNLOGGED )?TABLE (?:IF NOT EXISTS )?(${NAME})\\s*\\(`, 'i').exec(s))) {
      const t = get(clean(m[1])); t.line = line; t.made = true; t.partition = /\)\s*PARTITION BY/i.test(s);
      const open = st.text.indexOf('('); let from = open;
      for (const part of splitTop(group(st.text, open))) {
        const at = line + st.text.slice(0, st.text.indexOf(part, from)).split('\n').length - 1; from = st.text.indexOf(part, from) + part.length;
        const p = part.replace(/\s+/g, ' '); if (constraint(t, p, at)) continue;
        if (!(m = new RegExp(`^(${ID}) (.+)$`).exec(p))) continue;
        const c = clean(m[1]), d = m[2];
        t.cols.set(c, { type: typeOf(d.replace(WORDS, '')), nullable: !/\bNOT NULL\b|\bPRIMARY KEY\b/i.test(d), def: /\bDEFAULT\s+(.+)$/i.exec(d)?.[1], computed: /^AS\b/i.test(d), line: at });
        if (/\bPRIMARY KEY\b/i.test(d)) t.keys.push({ cols: [c], pk: true, unique: true, heap: /NONCLUSTERED/i.test(d), line: at });
        else if (/\bUNIQUE\b/i.test(d)) t.keys.push({ cols: [c], unique: true, distinctNulls: true, line: at });
        if ((m = new RegExp(`\\bREFERENCES (${NAME})\\s*(?:\\(([^)]*)\\))?`, 'i').exec(d))) t.fks.push({ cols: [c], ref: clean(m[1]), refCols: m[2] ? cols(m[2]) : null, line: at });
      }
    } else if ((m = new RegExp(`^CREATE (UNIQUE )?((?:NON)?CLUSTERED )?(COLUMNSTORE )?INDEX (?:CONCURRENTLY )?(?:IF NOT EXISTS )?(?:(?!ON )(${NAME}) )?ON (?:ONLY )?(${NAME})(?: USING (\\w+))?\\s*\\(`, 'i').exec(s))) {
      if (m[3]) continue;
      const inside = group(s, m[0].length - 1), rest = s.slice(m[0].length + inside.length + 1);
      get(clean(m[5])).idx.push({ name: clean(m[4]), cols: cols(inside), raw: inside.toLowerCase().replace(/["\[\] ]/g, ''), unique: !!m[1], where: /\bWHERE (.*?)(?: WITH\b.*)?$/i.exec(rest)?.[1], include: /INCLUDE\s*\(([^)]*)\)/i.exec(rest)?.[1], method: m[6]?.toLowerCase(), distinctNulls: !/NOT DISTINCT/i.test(rest), line });
    } else if ((m = new RegExp(`^ALTER TABLE (?:IF EXISTS )?(?:ONLY )?(${NAME}) (?:WITH (NO)?CHECK )?ADD (CONSTRAINT .*|PRIMARY KEY.*|UNIQUE.*|FOREIGN KEY.*)$`, 'i').exec(s))) {
      const t = get(clean(m[1])), n = t.fks.length; constraint(t, m[3], line); if (m[2] && t.fks.length > n) t.fks.at(-1).nocheck = true;
    }
  }
  return T;
}

const MONEY = /price|amount|total|cost|balance|salary|fee$|tax|discount/, WIDE = /^n?(?:var)?(?:char|binary)\((\d+|max)\)$/;
export function check(T, { engine = 'unknown', tenant } = {}) {
  const hits = [], add = (id, t, line, msg) => hits.push({ id, line: line || t.line, msg: `${t.name}${msg}` }), ten = tenant && clean(tenant), ms = engine === 'sqlserver';
  for (const t of T.values()) {
    if (!t.made) continue;
    const all = [...t.keys, ...t.idx], pk = t.keys.find(k => k.pk);
    if (!pk) add('NO_PRIMARY_KEY', t, t.line, ': no primary key. Duplicates cannot be told apart, and replication and EF updates need one');
    for (const [c, d] of t.cols) {
      if (/^(?:float|real|double precision|double|money|smallmoney)\b/.test(d.type) && (MONEY.test(c) || /money/.test(d.type))) add('MONEY_TYPE', t, d.line, `.${c}: ${d.type} loses or truncates value in arithmetic. Use decimal(p,s) with a currency column`);
      if (/^(?:datetime|smalldatetime)$/.test(d.type) && ms) add('OLD_DATETIME', t, d.line, `.${c}: datetime rounds to about 3 ms. Use datetime2 in UTC, or datetimeoffset`);
      if (/^timestamp(?:\(\d\))?(?: without time zone)?$/.test(d.type) && engine === 'postgres') add('LOCAL_TIMESTAMP', t, d.line, `.${c}: timestamp without time zone does not name an instant. Use timestamptz for events; keep this only for local wall-clock times`);
      if (/^(?:text|ntext|image)$/.test(d.type) && ms) add('REMOVED_TYPE', t, d.line, `.${c}: ${d.type} is deprecated and blocks online operations. Use nvarchar(max) or varbinary(max)`);
      if (/^(?:var)?char\(/.test(d.type) && ms && /name|title|description|address|note|comment|text/.test(c)) add('NOT_UNICODE', t, d.line, `.${c}: ${d.type} turns Arabic and other scripts into ? unless the collation is UTF-8 or Arabic. Use nvarchar`);
      if (/^n?varchar$/.test(d.type) && ms) add('LENGTH_ONE', t, d.line, `.${c}: ${d.type} without a length means one character here`);
    }
    if (pk && ms && !pk.heap) { const d = t.cols.get(pk.cols[0]); if (d && /newid\s*\(/i.test(d.def ?? '')) add('RANDOM_CLUSTERED', t, d.line, `.${pk.cols[0]}: newid() as the clustered key splits pages on every insert. Use a sequential value, or cluster on something else`); }
    for (const k of all) {
      const bytes = k.cols.reduce((n, c) => { const m = WIDE.exec(t.cols.get(c)?.type ?? ''); return n + (m ? (m[1] === 'max' ? Infinity : +m[1] * (/^n/.test(m[0]) ? 2 : 1)) : 0); }, 0), limit = k.pk && !k.heap ? 900 : 1700;
      if (ms && bytes > limit) add('KEY_TOO_WIDE', t, k.line, `(${k.cols.join(', ')}): up to ${bytes} bytes, over the ${limit}-byte limit, so a long value fails at run time`);
      if (k.unique && !k.pk && !k.where) {
        const nul = k.cols.filter(c => t.cols.get(c)?.nullable);
        if (nul.length && (ms || k.distinctNulls)) add('UNIQUE_NULL', t, k.line, `(${k.cols.join(', ')}): ${ms ? 'only one row may hold NULL. Use a filtered index if many may' : 'NULLs never collide, so duplicates get in. Use NULLS NOT DISTINCT or NOT NULL if that is wrong'}`);
      }
      if (ten && k.unique && !k.pk && t.cols.has(ten) && !k.cols.includes(ten)) add('UNIQUE_ACROSS_TENANTS', t, k.line, `(${k.cols.join(', ')}): unique for everybody, so one tenant can block, and discover, another's value. Intended only for global names`);
    }
    for (const f of t.fks) {
      const name = `(${f.cols.join(', ')}) to ${f.ref}`, r = T.get(f.ref);
      if (!all.some(i => !i.where && f.cols.every(c => i.cols.slice(0, f.cols.length).includes(c)))) add('FK_NO_INDEX', t, f.line, `${name}: no index starts with these columns, so a delete in ${f.ref} scans and locks this table`);
      if (f.nocheck) add('NOT_TRUSTED', t, f.line, `${name}: created WITH NOCHECK`);
      const refs = f.refCols ?? r?.keys.find(k => k.pk)?.cols ?? [];
      refs.forEach((c, i) => { const a = t.cols.get(f.cols[i])?.type, b = r?.cols.get(c)?.type; if (a && b && a !== b) add('FK_TYPE', t, f.line, `${name}: ${f.cols[i]} is ${a}, ${c} is ${b}`); });
      if (ten && t.cols.has(ten) && r?.cols.has(ten) && !f.cols.includes(ten) && f.ref !== ten) add('FK_ACROSS_TENANTS', t, f.line, `${name}: a row of one tenant can point to a row of another. Use (${ten}, ${f.cols[0]})`);
      if (f.setNull && f.cols.length > 1 && f.cols.some(c => t.cols.get(c) && !t.cols.get(c).nullable)) add('SET_NULL_REQUIRED', t, f.line, `${name}: ON DELETE SET NULL also hits a NOT NULL column, so the delete fails${engine === 'postgres' ? '. Name the column: SET NULL (col)' : ''}`);
    }
    const plain = all.filter(i => i.cols.length && (!i.method || i.method === 'btree'));
    for (const a of plain) for (const b of plain) {
      if (a === b || a.unique || a.where !== b.where) continue;
      const covers = a.cols.length <= b.cols.length && a.cols.every((c, i) => c === b.cols[i]) && (!a.raw || !b.raw || b.raw.startsWith(a.raw)) && !(a.include && !b.include);
      const same = a.cols.length === b.cols.length;
      if (covers && !(same && !b.unique && plain.indexOf(a) < plain.indexOf(b))) { add('REDUNDANT_INDEX', t, a.line, `(${a.cols.join(', ')}): covered by (${b.cols.join(', ')}). Check use on every replica before dropping it`); break; }
    }
  }
  return hits.sort((a, b) => a.line - b.line);
}

if (process.argv[1]?.endsWith('lint-schema.mjs')) {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) { console.log(HELP); process.exit(0); }
  const opt = n => { const i = argv.indexOf(n); return i < 0 ? undefined : argv.splice(i, 2)[1] ?? ''; };
  const engine = opt('--engine'), tenant = opt('--tenant');
  if (!argv.length || argv.some(a => a.startsWith('--')) || tenant === '' || (engine !== undefined && !['sqlserver', 'postgres'].includes(engine))) { console.error(HELP); process.exit(2); }
  const skipped = new Set(); let files, n = 0;
  try { files = argv.flatMap(p => walk(p, f => /\.sql$/i.test(f), skipped)); } catch (e) { console.error(`error: ${e.message}`); process.exit(2); }
  // Files are read together, because an index is often in a later file than its table.
  const parts = files.map(f => ({ f, text: readText(f) })), all = parts.map(p => p.text.replace(/\s*$/, '\nGO\n')).join(''), T = parse(all), e = engine ?? detectEngine(blank(parts.map(p => p.text).join('\n')));
  const where = l => { for (const p of parts) { const len = p.text.replace(/\s*$/, '\nGO\n').split('\n').length - 1; if (l <= len) return `${p.f}:${l}`; l -= len; } return '?'; };
  for (const h of check(T, { engine: e, tenant })) { n++; console.log(`${CODES[h.id]} ${h.id} ${where(h.line)} ${h.msg}`); }
  if (skipped.size) console.log(`Not checked: folders named ${[...skipped].sort().join(', ')}.`);
  const made = [...T.values()].filter(t => t.made).length;
  if (!made) { console.error('No CREATE TABLE found in the input.'); process.exit(2); }
  console.log(`${made} tables, engine ${e}, ${n} leads.${tenant ? '' : ' Pass --tenant <column> to check tenant keys.'} Columns dropped or altered later are not followed. Missing CHECK constraints and wrong meaning are for you to find.`);
  process.exitCode = n ? 1 : 0;
}
