import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lint, statements, CODES as MIG } from '../scripts/lint-migrations.mjs';
import { parse, check, typeOf, CODES as SCH } from '../scripts/lint-schema.mjs';
import { scan, RULES, CODES as CSH } from '../scripts/scan-data-code.mjs';
import { postgres, sqlserver, report } from '../scripts/plan-summary.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const ids = (sql, engine) => lint(sql, { engine }).hits.map(h => h.id);
const ef = up => lint(`public partial class X : Migration\n{\n protected override void Up(MigrationBuilder migrationBuilder)\n {\n${up}\n }\n protected override void Down(MigrationBuilder migrationBuilder)\n { migrationBuilder.DropTable(name: "Never"); }\n}`, { ef: true, engine: 'sqlserver' }).hits;
const has = (list, id, note) => assert.ok(list.includes(id), `${id} missing in [${list}] for ${note}`);

const sqlBad = {
  DROP_TABLE: ['DROP TABLE dbo.Orders;'], DROP_COLUMN: ['ALTER TABLE Orders DROP COLUMN Note', 'ALTER TABLE t DROP COLUMN a, DROP COLUMN b;', 'ALTER TABLE Orders\n  DROP COLUMN Note'],
  RENAME: ["EXEC sp_rename N'dbo.Orders.Note', N'Remark', 'COLUMN'", 'ALTER TABLE orders RENAME COLUMN a TO b;', 'ALTER TABLE orders RENAME TO sales;'],
  NOT_NULL_NO_DEFAULT: ['ALTER TABLE Orders ADD Qty int NOT NULL;'], NOT_NULL_DEFAULT: ['ALTER TABLE Orders ADD Qty int NOT NULL DEFAULT 0;'],
  VOLATILE_DEFAULT: ['ALTER TABLE Orders ADD K uniqueidentifier NOT NULL DEFAULT NEWID();', 'ALTER TABLE o ADD COLUMN k uuid DEFAULT gen_random_uuid();'],
  SET_NOT_NULL: ['ALTER TABLE o ALTER COLUMN note SET NOT NULL;'], ALTER_TYPE: ['ALTER TABLE Orders ALTER COLUMN Id bigint NOT NULL;', 'ALTER TABLE o ALTER COLUMN id TYPE bigint;', 'ALTER TABLE o ALTER COLUMN id SET DATA TYPE bigint USING id::bigint;'],
  INDEX_BLOCKS: ['CREATE INDEX IX_a ON dbo.Orders (A)', 'CREATE UNIQUE NONCLUSTERED INDEX [IX a] ON [dbo].[Orders] ([A] ASC, [B] DESC) INCLUDE ([C])', 'create index on o using gin (tags);'],
  CONCURRENTLY_IN_TX: ['BEGIN;\nCREATE INDEX CONCURRENTLY i ON o (a);\nCOMMIT;'], INVALID_INDEX_KEPT: ['CREATE INDEX CONCURRENTLY IF NOT EXISTS i ON o (a);'], UNIQUE_ON_DATA: ['CREATE UNIQUE INDEX u ON o (a);', 'ALTER TABLE o ADD CONSTRAINT u UNIQUE (a);'],
  FK_VALIDATES: ['ALTER TABLE o ADD CONSTRAINT f FOREIGN KEY (c_id) REFERENCES c (id);'], CHECK_VALIDATES: ['ALTER TABLE o ADD CONSTRAINT k CHECK (a > 0);'],
  NOT_TRUSTED: ['ALTER TABLE o WITH NOCHECK ADD CONSTRAINT k CHECK (a > 0);'], FK_NO_INDEX: ['CREATE TABLE a (id int PRIMARY KEY, b_id int REFERENCES b (id));'],
  WHOLE_TABLE: ['UPDATE Orders SET Total = 0', 'DELETE FROM o;', 'TRUNCATE TABLE o;'], DROP_AND_ADD: ['ALTER TABLE o DROP COLUMN name;\nALTER TABLE o ADD full_name text;'],
  MIXED: ['ALTER TABLE o ADD b int NOT NULL;\nUPDATE o SET b = a WHERE b IS NULL;'], MANY_RISKS: ['DROP TABLE a; DROP TABLE b; DROP TABLE c;'],
  BULK_UNCHECKED: ["BULK INSERT dbo.Items FROM 'items.csv' WITH (FORMAT = 'CSV');"], ENUM_SAME_TX: ["ALTER TYPE s ADD VALUE 'x'; UPDATE o SET s = 'x' WHERE id = 1;"], DATABASE_SETTING: ['ALTER DATABASE Shop SET READ_COMMITTED_SNAPSHOT ON WITH ROLLBACK IMMEDIATE;'],
};
test('migration SQL: each risk is found', () => { for (const [id, list] of Object.entries(sqlBad)) for (const s of list) has(ids(s), id, s); assert.deepEqual([...Object.keys(sqlBad), 'INVENTED_VALUE', 'NARROWS', 'NO_LOCK_TIMEOUT'].sort(), Object.keys(MIG).sort()); });
test('migration SQL: engine-specific advice', () => {
  has(ids('CREATE TABLE x (a jsonb); DROP TABLE y;'), 'NO_LOCK_TIMEOUT', 'postgres without lock_timeout');
  assert.ok(!ids("SET lock_timeout = '3s'; DROP TABLE y;").includes('NO_LOCK_TIMEOUT'));
  assert.deepEqual(ids('ALTER TABLE o ADD COLUMN a int NOT NULL DEFAULT 0;', 'postgres'), []);
});
test('migration SQL: safe steps are quiet', () => {
  for (const [s, e] of [
    ['CREATE TABLE a (id int PRIMARY KEY); CREATE INDEX i ON a (id); ALTER TABLE a ADD CONSTRAINT k CHECK (id > 0);'], ['ALTER TABLE o ADD note nvarchar(50) NULL;', 'sqlserver'],
    ['CREATE INDEX i ON o (a) WITH (ONLINE = ON);', 'sqlserver'], ["SET lock_timeout='2s'; ALTER TABLE o ADD CONSTRAINT k CHECK (a IS NOT NULL) NOT VALID;", 'postgres'], ['ALTER TABLE o VALIDATE CONSTRAINT k;', 'postgres'],
    ['CREATE INDEX CONCURRENTLY i ON o (a);', 'postgres'], ['-- DROP TABLE x\n/* DROP TABLE y; /* nested */ */ SELECT 1;'], ["INSERT INTO log VALUES ('DROP TABLE x; it''s');"], ["PRINT 'DROP TABLE x'"],
    ['UPDATE o SET a = 1 WHERE id = 5;'], ['UPDATE x SET a = y.a FROM x JOIN y ON y.id = x.id;', 'sqlserver'], ['CREATE FUNCTION f() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN DELETE FROM t; RETURN NEW; END $$;', 'postgres'],
    ['CREATE TRIGGER tr ON o AFTER DELETE AS\nBEGIN\n  DELETE FROM p;\nEND\nGO\nSELECT 1', 'sqlserver'], ['UPDATE STATISTICS o;', 'sqlserver'], ["BULK INSERT dbo.Items FROM 'i.csv' WITH (CHECK_CONSTRAINTS);", 'sqlserver'], ['ALTER TABLE o ALTER COLUMN a SET DEFAULT 5;', 'postgres'], ['CREATE TEMP TABLE t (id int); UPDATE t SET id = 1;', 'postgres'],
    ['CREATE TABLE a (id int PRIMARY KEY, b int REFERENCES b ON DELETE CASCADE);\nCREATE INDEX i ON a (b);'], ["DROP TABLE #tmp".replace('DROP TABLE #tmp', "EXEC sp_rename N'dbo.o.IX_a', N'IX_b', 'INDEX'"), 'sqlserver'],
  ]) assert.deepEqual(ids(s, e), [], s);
});
test('migration SQL: lines, batches without semicolons and EXEC strings', () => {
  const h = lint("IF NOT EXISTS (SELECT * FROM [__EFMigrationsHistory] WHERE [MigrationId] = N'1')\nBEGIN\n    ALTER TABLE [Orders] DROP COLUMN [Note];\nEND;\nGO\nALTER TABLE A ADD X int NULL\nDROP TABLE B\nGO\nEXEC(N'CREATE UNIQUE INDEX [u] ON [T] ([n]) WHERE [n] IS NOT NULL');", {}).hits;
  assert.deepEqual(h.map(x => [x.id, x.line]), [['DROP_COLUMN', 3], ['DROP_TABLE', 7], ['INDEX_BLOCKS', 9], ['UNIQUE_ON_DATA', 9], ['MANY_RISKS', 3]].sort((a, b) => a[1] - b[1]));
  assert.equal(statements('CREATE TABLE a (\n b int,\n c int\n)\nCREATE TABLE d (e int)').length, 2);
});
test('EF migrations: Up only, named arguments, strings and Sql()', () => {
  const t = s => ef(s).map(h => h.id);
  has(t('migrationBuilder.DropColumn(name: "Note", table: "Orders");'), 'DROP_COLUMN', 'ef drop');
  const d = t('migrationBuilder.DropColumn(name: "Name", table: "C");\nmigrationBuilder.AddColumn<string>(name: "FullName", table: "C", type: "nvarchar(100)", nullable: false, defaultValue: "");'); has(d, 'DROP_AND_ADD', d); has(d, 'INVENTED_VALUE', d);
  const n = t('migrationBuilder.AlterColumn<string>(name: "Note", table: "O", type: "nvarchar(50)", maxLength: 50, nullable: false, defaultValue: "", oldClrType: typeof(string), oldType: "nvarchar(200)", oldNullable: true);'); for (const i of ['SET_NOT_NULL', 'NARROWS', 'INVENTED_VALUE']) has(n, i, n);
  assert.deepEqual(t('migrationBuilder.AlterColumn<string>(name: "Note", table: "O", type: "nvarchar(200)", nullable: false, oldClrType: typeof(string), oldType: "nvarchar(50)");'), []);
  has(t('migrationBuilder.Sql(@"UPDATE Orders\nSET Name = ""x"";");'), 'WHOLE_TABLE', 'verbatim'); has(t('migrationBuilder.Sql("""\n  DELETE FROM Orders;\n  """);'), 'WHOLE_TABLE', 'raw string');
  has(t('migrationBuilder.Sql("CREATE INDEX CONCURRENTLY i ON o (a);");'), 'CONCURRENTLY_IN_TX', 'tx'); assert.deepEqual(t('migrationBuilder.Sql("CREATE INDEX CONCURRENTLY i ON o (a);", suppressTransaction: true);'), []);
  assert.deepEqual(t('// migrationBuilder.DropTable(name: "x");\nmigrationBuilder.CreateIndex(name: "i", table: "O", column: "A").Annotation("SqlServer:Online", true);'), []);
  assert.deepEqual(t('migrationBuilder.CreateTable(name: "A", columns: table => new { Id = table.Column<int>(nullable: false), BId = table.Column<int>(nullable: false) }, constraints: table => { table.PrimaryKey("PK", x => x.Id); table.ForeignKey(name: "FK", column: x => x.BId, principalTable: "B", principalColumn: "Id"); });\nmigrationBuilder.CreateIndex(name: "i", table: "A", column: "BId");'), []);
  has(t('migrationBuilder.CreateTable(name: "A", columns: table => new { BId = table.Column<int>(nullable: false) }, constraints: table => { table.ForeignKey(name: "FK", column: x => x.BId, principalTable: "B", principalColumn: "Id"); });'), 'FK_NO_INDEX', 'ef fk');
});

const schema = (sql, o = {}) => check(parse(sql), { engine: 'sqlserver', ...o }).map(h => h.id);
test('schema: each problem is found', () => {
  const T = (body, name = 'T') => `CREATE TABLE ${name} (Id int NOT NULL PRIMARY KEY, ${body});`;
  for (const [id, sql, o] of [
    ['NO_PRIMARY_KEY', 'CREATE TABLE T (a int);'], ['MONEY_TYPE', T('Price float NOT NULL')], ['MONEY_TYPE', T('X money')], ['OLD_DATETIME', T('At datetime NOT NULL')], ['LOCAL_TIMESTAMP', T('at timestamp NOT NULL'), { engine: 'postgres' }], ['REMOVED_TYPE', T('a ntext')],
    ['NOT_UNICODE', T('Name varchar(50)')], ['LENGTH_ONE', T('a nvarchar NOT NULL')], ['RANDOM_CLUSTERED', 'CREATE TABLE T (Id uniqueidentifier NOT NULL DEFAULT NEWID(), CONSTRAINT p PRIMARY KEY (Id));'], ['KEY_TOO_WIDE', T('Email nvarchar(1000) NOT NULL') + 'CREATE INDEX i ON T (Email);'],
    ['UNIQUE_NULL', T('Code nvarchar(20) NULL') + 'CREATE UNIQUE INDEX i ON T (Code);'], ['UNIQUE_NULL', T('code text, UNIQUE (code)'), { engine: 'postgres' }], ['FK_NO_INDEX', T('BId int NOT NULL REFERENCES B (Id)')], ['FK_TYPE', T('x int', 'B').replace('Id int', 'Id bigint') + T('BId int NOT NULL REFERENCES B (Id)')],
    ['UNIQUE_ACROSS_TENANTS', T('TenantId int NOT NULL, Slug nvarchar(50) NOT NULL UNIQUE'), { tenant: 'TenantId' }], ['FK_ACROSS_TENANTS', T('TenantId int NOT NULL', 'B') + T('TenantId int NOT NULL, BId int NOT NULL REFERENCES B (Id)'), { tenant: 'TenantId' }],
    ['SET_NULL_REQUIRED', T('a int NOT NULL, b int NULL, FOREIGN KEY (a, b) REFERENCES B (a, b) ON DELETE SET NULL')], ['REDUNDANT_INDEX', T('a int, b int') + 'CREATE INDEX i ON T (a); CREATE INDEX j ON T (a, b);'], ['NOT_TRUSTED', T('a int') + 'ALTER TABLE T WITH NOCHECK ADD CONSTRAINT f FOREIGN KEY (a) REFERENCES B (Id);'],
  ]) has(schema(sql, o), id, sql);
});
test('schema: a sound design is quiet, and types are normalised', () => {
  const good = `CREATE TABLE [Tenants] ([TenantId] int NOT NULL IDENTITY, [Slug] nvarchar(60) NOT NULL, CONSTRAINT [PK_T] PRIMARY KEY ([TenantId]));
CREATE TABLE [Cats] ([TenantId] int NOT NULL, [Id] int NOT NULL, [Name] nvarchar(100) NOT NULL, CONSTRAINT [PK_C] PRIMARY KEY ([TenantId], [Id]), CONSTRAINT [FK_CT] FOREIGN KEY ([TenantId]) REFERENCES [Tenants] ([TenantId]));
CREATE TABLE [Items] ([TenantId] int NOT NULL, [Id] int NOT NULL, [CatId] int NOT NULL, [Code] nvarchar(20) NULL, [Price] decimal(18,2) NOT NULL, [CreatedAt] datetime2 NOT NULL, CONSTRAINT [PK_I] PRIMARY KEY ([TenantId], [Id]), CONSTRAINT [FK_IC] FOREIGN KEY ([TenantId], [CatId]) REFERENCES [Cats] ([TenantId], [Id]));
GO
CREATE INDEX [IX_I] ON [Items] ([TenantId], [CatId], [Price]);
EXEC(N'CREATE UNIQUE INDEX [UX_I] ON [Items] ([TenantId], [Code]) WHERE [Code] IS NOT NULL');`;
  assert.deepEqual(schema(good, { tenant: 'TenantId' }), []);
  assert.equal(typeOf('character varying(20)'), typeOf('varchar(20)')); assert.equal(typeOf('INTEGER'), 'int'); assert.equal(typeOf('[decimal](18, 2)'), 'decimal(18,2)');
});

const codeBad = {
  FILTER_AFTER_LOAD: 'var x = (await db.Items.ToListAsync(ct)).Where(i => i.Price > 5);', PAGE_WITHOUT_ORDER: 'var p = await db.Items.Skip(20).Take(10).ToListAsync(ct);', PARALLEL_CONTEXT: 'await Task.WhenAll(db.A.ToListAsync(), db.B.ToListAsync());',
  WRITE_SKIPS_TOKEN: 'await db.Items.ExecuteUpdateAsync(s => s.SetProperty(i => i.Stock, 0));', HARD_DELETE: 'await db.Items.Where(i => i.Old).ExecuteDeleteAsync();', FILTERS_OFF: 'var n = db.Items.IgnoreQueryFilters().Count();', ATTACH_FROM_INPUT: 'db.Update(entity);',
  MIGRATE_AT_START: 'await db.Database.MigrateAsync();', ENSURE_CREATED: 'db.Database.EnsureCreated();', ENSURE_DELETED: 'db.Database.EnsureDeleted();', DIRTY_READ: 'var s = "SELECT Id FROM Items WITH (NOLOCK)";', FAKE_DATABASE: 'o.UseInMemoryDatabase("x");',
  MERGE_RACE: 'var s = @"MERGE INTO T AS t USING S AS s ON t.Id = s.Id WHEN NOT MATCHED THEN INSERT (Id) VALUES (1);";', SELECT_STAR: 'var s = "SELECT * FROM Items";', LOWER_COLUMN: 'var u = await db.Users.FirstAsync(u => u.Email.ToLower() == email);', LOCAL_NOW: 'order.CreatedAt = DateTime.Now;', BULK_UNCHECKED: 'using var b = new SqlBulkCopy(connection);', SWALLOWED: 'try { x(); } catch (DbUpdateException) { return false; }',
};
test('C# scan: every rule fires', () => {
  assert.deepEqual(Object.keys(codeBad).sort(), RULES.map(r => r[0]).sort());
  for (const [id, s] of Object.entries(codeBad)) has(scan(s).map(h => h.id), id, s);
  has(scan('foreach (var i in items)\n{\n  var c = await db.Cats.FirstAsync(c => c.Id == i.CatId);\n}').map(h => h.id), 'QUERY_IN_LOOP', 'n+1');
  has(scan('foreach (var i in items) { i.X = 1; await db.SaveChangesAsync(ct); }').map(h => h.id), 'SAVE_IN_LOOP', 'save');
  has(scan('if (await db.Users.AnyAsync(u => u.Email == e)) return;\ndb.Users.Add(user);').map(h => h.id), 'CHECK_THEN_INSERT', 'race');
  has(scan('await using var tx = await db.Database.BeginTransactionAsync();', { retry: true }).map(h => h.id), 'TX_WITHOUT_STRATEGY', 'tx');
});
test('C# scan: correct code is quiet', () => {
  for (const s of ['var x = await db.Items.Where(i => i.Price > 5).OrderBy(i => i.Id).Skip(20).Take(10).ToListAsync(ct);', 'var y = list.Where(a => a.B).ToList();', 'var z = names.Skip(1).ToArray();', '// db.Database.EnsureDeleted();', 'var rows = await db.Items.Where(i => i.Id == id && i.Stock >= n).ExecuteUpdateAsync(s => s.SetProperty(i => i.Stock, i => i.Stock - n), ct);',
    'var q = db.Items.IgnoreQueryFilters(["SoftDelete"]);', "var c = '\"'; var d = db.Items.OrderBy(i => i.Id).Take(5).ToList();", 'if (name.ToLower() == "x") return;', 'for (var attempt = 0; attempt < 3; attempt++) { await db.SaveChangesAsync(); }', 'catch (DbUpdateException e) when (IsDuplicate(e)) { return Conflict(); }',
    'var s = "MERGE INTO T WITH (HOLDLOCK) AS t USING S ON 1=1 WHEN MATCHED THEN DELETE;";', 'var a = await db.A.ToListAsync(); var b = await db.B.ToListAsync();', 'var b = new SqlBulkCopy(c, SqlBulkCopyOptions.CheckConstraints, tx);', 'order.At = DateTime.UtcNow;', 'if (await db.Users.AnyAsync(u => u.Id == id)) db.Orders.Add(o);', 'await Task.WhenAll(http.GetAsync(u), http.GetAsync(v));'])
    assert.deepEqual(scan(s).map(h => h.id), [], s);
  assert.deepEqual(scan('db.Database.EnsureCreated();', { test: true }), []);
  assert.deepEqual(scan('await using var tx = await db.Database.BeginTransactionAsync();').map(h => h.id), []);
});

const pg = [{ Plan: { 'Node Type': 'Nested Loop', 'Plan Rows': 5, 'Actual Rows': 90000, 'Actual Loops': 1, 'Actual Total Time': 900, Plans: [
  { 'Node Type': 'Seq Scan', 'Relation Name': 'orders', 'Plan Rows': 5, 'Actual Rows': 90000, 'Actual Loops': 1, 'Actual Total Time': 100, 'Rows Removed by Filter': 5000000, Filter: "(status = 'open')" },
  { 'Node Type': 'Index Scan', 'Relation Name': 'items', 'Index Name': 'items_pkey', 'Plan Rows': 1, 'Actual Rows': 1, 'Actual Loops': 90000, 'Actual Total Time': 0.008 }, { 'Node Type': 'Sort', 'Plan Rows': 1, 'Actual Rows': 1, 'Actual Loops': 1, 'Actual Total Time': 1, 'Sort Method': 'external merge', 'Sort Space Used': 9000 }] }, 'Execution Time': 905, 'Planning Time': 1 }];
const showplan = `<?xml version="1.0" encoding="utf-16"?><ShowPlanXML xmlns="http://schemas.microsoft.com/sqlserver/2004/07/showplan"><BatchSequence><Batch><Statements><StmtSimple StatementText="SELECT 1" CardinalityEstimationModelVersion="170"><QueryPlan><Warnings><PlanAffectingConvert ConvertIssue="Seek Plan" Expression="CONVERT_IMPLICIT(nvarchar(20),[t].[Code],0)=[@c]"/></Warnings><MissingIndexes><MissingIndexGroup Impact="92.5"/></MissingIndexes>
<RelOp NodeId="0" PhysicalOp="Nested Loops" LogicalOp="Inner Join" EstimateRows="10" EstimatedTotalSubtreeCost="5"><RunTimeInformation><RunTimeCountersPerThread Thread="0" ActualRows="50000" ActualElapsedms="800" ActualExecutions="1"/></RunTimeInformation><NestedLoops>
<RelOp NodeId="1" PhysicalOp="Index Scan" LogicalOp="Index Scan" EstimateRows="10" EstimatedTotalSubtreeCost="2"><RunTimeInformation><RunTimeCountersPerThread Thread="0" ActualRows="50000" ActualRowsRead="9000000" ActualElapsedms="300" ActualExecutions="1"/></RunTimeInformation><IndexScan><Object Table="[Orders]" Index="[IX_A]"/></IndexScan></RelOp>
<RelOp NodeId="2" PhysicalOp="Clustered Index Seek" LogicalOp="Clustered Index Seek" EstimateRows="1" EstimateRewinds="9" EstimatedTotalSubtreeCost="1"><RunTimeInformation><RunTimeCountersPerThread Thread="0" ActualRows="50000" ActualElapsedms="450" ActualExecutions="50000"/></RunTimeInformation><IndexScan Lookup="1"><Object Table="[Orders]" Index="[PK]"/></IndexScan></RelOp></NestedLoops></RelOp></QueryPlan><ParameterList><ColumnReference Column="@c" ParameterCompiledValue="N'a'" ParameterRuntimeValue="N'b'"/></ParameterList></StmtSimple></Statements></Batch></BatchSequence></ShowPlanXML>`;
test('plans: both engines give the same kind of reading', () => {
  const a = report(postgres(pg)); assert.match(a, /720 ms {2}Index Scan on items/); assert.match(a, /under by 18k?x|under by 18000x/i); assert.match(a, /5\.0M for 90k kept {2}Seq Scan on orders/); assert.match(a, /spilled to disk/);
  const b = report(sqlserver(showplan)); assert.match(b, /450 ms {2}Clustered Index Seek on Orders using PK/); assert.match(b, /under by 5000x {2}Index Scan/); assert.match(b, /50k key lookups/); assert.match(b, /DB-28 implicit conversion \(Seek Plan\)/); assert.match(b, /compiled for one value/); assert.match(b, /8\.9M for 50k/);
  // Two workers and the leader each ran 100 ms: that is 100 ms of waiting, not 300.
  assert.match(report(postgres([{ Plan: { 'Node Type': 'Gather', 'Workers Launched': 2, 'Plan Rows': 9, 'Actual Rows': 9, 'Actual Loops': 1, 'Actual Total Time': 110, Plans: [{ 'Node Type': 'Seq Scan', 'Relation Name': 'o', 'Plan Rows': 3, 'Actual Rows': 3, 'Actual Loops': 3, 'Actual Total Time': 100 }] } }])), /100 ms {2}Seq Scan on o/);
  assert.match(report(postgres([{ Plan: { 'Node Type': 'Result', 'Plan Rows': 1 } }])), /DB-38 estimates only/);
});

test('command lines: help, bad input, spaces, skipped folders, exit codes', () => {
  const d = mkdtempSync(join(tmpdir(), 'db plugin ')), run = (s, ...a) => spawnSync(process.execPath, [join(root, 'scripts', s), ...a], { encoding: 'utf8' });
  try {
    for (const s of ['lint-migrations.mjs', 'lint-schema.mjs', 'scan-data-code.mjs', 'plan-summary.mjs']) { assert.equal(run(s, '--help').status, 0); assert.match(run(s, '--help').stdout, /usage/); assert.equal(run(s).status, 2); assert.equal(run(s, join(d, 'missing')).status, 2); }
    mkdirSync(join(d, 'bin')); writeFileSync(join(d, 'bin', 'x.sql'), 'DROP TABLE a;'); writeFileSync(join(d, 'ok.sql'), 'SELECT 1;'); writeFileSync(join(d, 'v1.down.sql'), 'DROP TABLE a;');
    let r = run('lint-migrations.mjs', d); assert.equal(r.status, 0); assert.match(r.stdout, /named bin/); assert.match(r.stdout, /1 down or rollback/); assert.equal(run('lint-migrations.mjs', '--all', d).status, 1);
    writeFileSync(join(d, 'u16.sql'), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('DROP TABLE a;', 'utf16le')])); r = run('lint-migrations.mjs', '--engine', 'sqlserver', d); assert.equal(r.status, 1); assert.match(r.stdout, /DB-15 DROP_TABLE .*u16\.sql:1/);
    assert.equal(run('lint-migrations.mjs', '--engine', 'oracle', d).status, 2);
    const s = join(d, 'two'); mkdirSync(s); writeFileSync(join(s, '1.sql'), 'CREATE TABLE a (id int PRIMARY KEY, b int REFERENCES b (id));'); writeFileSync(join(s, '2.sql'), '\nCREATE TABLE c (x int);\n'); r = run('lint-schema.mjs', s); assert.match(r.stdout, /FK_NO_INDEX .*1\.sql:1/); assert.match(r.stdout, /NO_PRIMARY_KEY .*2\.sql:2/);
    writeFileSync(join(s, '3.sql'), 'CREATE INDEX i ON a (b);'); assert.doesNotMatch(run('lint-schema.mjs', s).stdout, /FK_NO_INDEX/);
    writeFileSync(join(d, 'p.json'), JSON.stringify(pg)); assert.equal(run('plan-summary.mjs', join(d, 'p.json')).status, 0); writeFileSync(join(d, 'q.sqlplan'), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(showplan, 'utf16le')])); assert.match(run('plan-summary.mjs', join(d, 'q.sqlplan')).stdout, /SQL Server plan, 3 operators/); writeFileSync(join(d, 'n.json'), '{"a":1}'); assert.equal(run('plan-summary.mjs', join(d, 'n.json')).status, 2);
    mkdirSync(join(d, 'src')); writeFileSync(join(d, 'src', 'A.cs'), codeBad.ENSURE_DELETED); assert.equal(run('scan-data-code.mjs', d).status, 1);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

const catalogue = () => readdirSync(join(root, 'skills/ai-pitfalls/references')).filter(f => f !== 'coverage.md').map(f => readFileSync(join(root, 'skills/ai-pitfalls/references', f), 'utf8')).join('\n');
test('every failure is explained, covered and probed, and every rule points to one', () => {
  const entries = [...catalogue().matchAll(/^### (DB-\d\d) /gm)].map(m => m[1]), cover = readFileSync(join(root, 'skills/ai-pitfalls/references/coverage.md'), 'utf8');
  assert.ok(entries.length >= 30); assert.equal(new Set(entries).size, entries.length);
  const rows = new Map([...cover.matchAll(/^\| (DB-\d\d) .*$/gm)].map(m => [m[1], m[0]]));
  assert.deepEqual([...rows.keys()].sort(), [...entries].sort());
  for (const [rule, id] of [MIG, SCH, CSH].flatMap(Object.entries)) { assert.ok(entries.includes(id), rule); assert.ok(rows.get(id).includes(rule), `${id} row does not name ${rule}`); }
  for (const [, row] of rows) for (const [, rule] of row.matchAll(/\b([A-Z]{2,}(?:_[A-Z]+)+)\b/g)) assert.ok(rule in MIG || rule in SCH || rule in CSH, `unknown rule ${rule}`);
  const { cases } = JSON.parse(readFileSync(join(root, 'evals/cases.json'), 'utf8'));
  assert.equal(cases.length, 11); assert.ok(cases.filter(c => c.trap).length >= 3);
  for (const c of cases) { assert.ok(c.probes.length && c.pass.length && c.prompt && c.fixture && c.usual_mistake, c.id); for (const p of c.probes) { assert.ok(entries.includes(p), p); assert.ok(rows.get(p).split('|').at(-2).includes(c.id), `${p} row does not name ${c.id}`); } }
  for (const [id, row] of rows) for (const e of row.split('|').at(-2).match(/E\d+/g) ?? []) assert.ok(cases.find(c => c.id === e)?.probes.includes(id), `${id} claims ${e}`);
  for (const s of readdirSync(join(root, 'skills'))) for (const [x] of readFileSync(join(root, 'skills', s, 'SKILL.md'), 'utf8').matchAll(/DB-\d\d/g)) assert.ok(entries.includes(x), `${s}: ${x}`);
});
test('the hook is short, and every referenced file, script and skill exists', () => {
  const text = execFileSync(process.execPath, [join(root, 'scripts/session-context.mjs')], { encoding: 'utf8' }), skills = readdirSync(join(root, 'skills'));
  assert.ok(text.trim().split(/\s+/).length <= 70); assert.ok(skills.length <= 10);
  const used = new Set();
  for (const s of skills) {
    assert.ok(text.includes(`${s}:`), s); const md = readFileSync(join(root, 'skills', s, 'SKILL.md'), 'utf8').replace(/\r/g, '');
    const d = new RegExp(`^---\\nname: ${s}\\ndescription: (.+)\\n`).exec(md); assert.ok(d && d[1].length >= 80 && d[1].length <= 350, `${s} description ${d?.[1].length}`);
    const refs = readdirSync(join(root, 'skills', s)).includes('references') ? readdirSync(join(root, 'skills', s, 'references')) : [];
    for (const r of refs) assert.ok(md.includes(`references/${r}`), `${s} never mentions ${r}`);
    for (const f of [md, ...refs.map(r => readFileSync(join(root, 'skills', s, 'references', r), 'utf8'))]) {
      for (const [, r] of f.matchAll(/(?<![\w/-])references\/([\w-]+\.md)/g)) assert.ok(refs.includes(r), `${s}: ${r}`);
      for (const [, o, r] of f.matchAll(/(?:skills\/)?([\w-]+)\/references\/([\w-]+\.md)/g)) readFileSync(join(root, 'skills', o, 'references', r));
      for (const [x] of f.matchAll(/scripts\/[\w-]+\.mjs/g)) { readFileSync(join(root, x)); used.add(x); }
    }
  }
  assert.equal(used.size, 4);
});
