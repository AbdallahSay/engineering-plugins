# SQL Server: what blocks, what rewrites

Source unless noted: [ALTER TABLE](https://learn.microsoft.com/en-us/sql/t-sql/statements/alter-table-transact-sql), [index guidelines](https://learn.microsoft.com/en-us/sql/relational-databases/indexes/guidelines-for-online-index-operations), [editions of 2025](https://learn.microsoft.com/en-us/sql/sql-server/editions-and-components-of-sql-server-2025). Checked December 2026.

Every ALTER TABLE takes a **Sch-M** lock: nothing else touches the table, not even NOLOCK readers. For a metadata change it lasts milliseconds *after it is granted*. While it waits behind a long query, new queries wait behind it.

Find the edition first: `SELECT SERVERPROPERTY('EngineEdition'), SERVERPROPERTY('Edition'), SERVERPROPERTY('ProductVersion');`. Online index work, online ALTER COLUMN and resumable operations need Enterprise (Developer behaves the same, which hides the problem) or Azure SQL. Standard, Web and Express do not have them.

| Operation | What happens |
| --- | --- |
| ADD column NULL | metadata only |
| ADD column NOT NULL with a constant default | metadata only on Enterprise from 2012; **writes every row** on other editions. A runtime constant such as `GETUTCDATE()` counts; `NEWID()` does not and writes every row everywhere. `varchar(max)`, `nvarchar(max)`, `xml` and similar types are excluded |
| ADD NULL column with a default | old rows stay NULL unless `WITH VALUES` |
| ALTER COLUMN, longer `nvarchar(n)` | metadata only, but not when changing to `(max)` |
| ALTER COLUMN, NOT NULL to NULL | metadata only |
| ALTER COLUMN, NULL to NOT NULL | reads every row under Sch-M; fails on the first NULL |
| ALTER COLUMN, `int` to `bigint` | writes every row. From 2016 it can be metadata only, if every index and partition uses ROW or PAGE compression ([White](https://sqlperformance.com/2020/04/database-design/new-metadata-column-changes-sql-server-2016)). Indexes and keys on the column must be dropped first |
| DROP COLUMN | metadata only; space returns after a rebuild. Refused while an index, constraint or default uses the column |
| `sp_rename` | metadata only, but views, procedures and triggers keep the old name and fail when used |
| ADD CHECK or FOREIGN KEY | reads the table under lock (Sch-M; the foreign key also locks the parent table) |
| ADD PRIMARY KEY or UNIQUE | builds an index: same rules as below |
| CREATE nonclustered index, offline | shared lock: reads continue, **writes wait** until the end |
| CREATE clustered index, or any rebuild, offline | Sch-M: everything waits |
| The same with `ONLINE = ON` | short lock at the start and the end; both wait for open transactions. More time, more tempdb and log |
| `REORGANIZE` | always online, can be interrupted |

State NULL or NOT NULL in every ALTER COLUMN: leaving it out normally makes the column nullable. State the collation if it is not the database default.

## Safe forms

```sql
-- Stop waiting instead of blocking everyone; the pipeline retries
SET LOCK_TIMEOUT 5000;   -- error 1222 after 5 s
ALTER TABLE dbo.Orders ADD RegionId int NULL;
```

```sql
-- Enterprise or Azure SQL
CREATE INDEX IX_Orders_Region ON dbo.Orders (ShopId, RegionId)
WITH (ONLINE = ON (WAIT_AT_LOW_PRIORITY (MAX_DURATION = 5 MINUTES, ABORT_AFTER_WAIT = SELF)),
      RESUMABLE = ON, MAX_DURATION = 60 MINUTES);
```

`WAIT_AT_LOW_PRIORITY` works for rebuilds from 2014 and for CREATE INDEX from 2022. Resumable CREATE INDEX needs 2019, and cannot run inside an explicit transaction. A paused resumable build keeps its space and slows writes: finish it or abort it (`sys.index_resumable_operations`).

```sql
-- Constraint in two steps: new rows first, old rows later
ALTER TABLE dbo.Orders WITH NOCHECK
  ADD CONSTRAINT FK_Orders_Regions FOREIGN KEY (RegionId) REFERENCES dbo.Regions (Id);
-- clean the old rows, then:
ALTER TABLE dbo.Orders WITH CHECK CHECK CONSTRAINT FK_Orders_Regions;
SELECT name FROM sys.foreign_keys WHERE is_not_trusted = 1;   -- expect none
```

The second step still reads the whole table under Sch-M. It moves the wait to a chosen hour, and does not remove it. `CHECK CONSTRAINT` without `WITH CHECK` enables the rule and leaves it **untrusted**.

```sql
-- Dropping a column whose default got a generated name
DECLARE @sql nvarchar(max) = N'';
SELECT @sql = N'ALTER TABLE dbo.Orders DROP CONSTRAINT ' + QUOTENAME(d.name)
FROM sys.default_constraints d
JOIN sys.columns c ON c.object_id = d.parent_object_id AND c.column_id = d.parent_column_id
WHERE d.parent_object_id = OBJECT_ID(N'dbo.Orders') AND c.name = N'Note';
EXEC sys.sp_executesql @sql;
ALTER TABLE dbo.Orders DROP COLUMN Note;
```

## On Standard edition

- Large index: at a quiet hour, measured on a copy. Or build a new table with the index, copy in batches with a trigger or dual writes, and swap names in one short transaction.
- NOT NULL column with a default: add it as NULL, set a default for new rows, fill in batches, then a trusted `CHECK (RegionId IS NOT NULL)`. The later ALTER to NOT NULL still scans.

## Script traps

- `GO` is a client separator: variables end there, and not every tool understands it. `sqlcmd` continues after an error unless started with [`-b`](https://learn.microsoft.com/en-us/sql/tools/sqlcmd/sqlcmd-utility).
- A script that adds a column and uses it in the same batch fails to compile. Separate with `GO` or `EXEC(N'…')`.
- `SET XACT_ABORT ON` before a manual transaction; otherwise some errors leave half of it done and the transaction open.
- DDL is transactional, with exceptions such as `ALTER DATABASE` and full-text statements. Those go in their own step.
- Index builds are fully logged in the full recovery model. Check space in the log, tempdb and every replica.
- Change tracking, CDC, replication and temporal tables restrict changes. Check before planning: `SELECT name, temporal_type_desc, is_replicated, is_tracked_by_cdc FROM sys.tables`.
