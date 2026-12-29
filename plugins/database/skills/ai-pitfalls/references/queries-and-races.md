# Queries, saving and races: DB-25 to DB-37

Format as in `apis-and-schema.md`. Tests named here are in `skills/review/references/checks.md`.

### DB-25 More rows or columns than the answer needs
`ToListAsync()` and then `Where`, whole entities for a list of names, `SELECT *`. Correct result, fast on seed data. · Memory and time grow with the table; a new large column slows every screen. · `scan-data-code`; read the SQL with `ToQueryString()`. · Filter, page and project in the query. *Documented*: [efficient querying](https://learn.microsoft.com/en-us/ef/core/performance/efficient-querying).

### DB-26 One query for each item
A query or a lazy navigation inside a loop. Reads naturally. · 200 rows make 201 round trips. Invisible on localhost, seconds across a network. · `scan-data-code` sees loops, not lazy loading or a mapper; the query-count test sees all. · One query with a projection or join, or load the related rows once by their keys. *Documented*: same page as DB-25.

### DB-27 Pages without a stable order
`Skip/Take` with no `OrderBy`, or ordered by a date that many rows share. · Rows repeat on one page and vanish from another, now and then. · `scan-data-code`; make EF's warning an error (`ef-core/references/model-and-filters.md`). · Order by something unique, last: `CreatedAt, Id`. *Documented*: [pagination](https://learn.microsoft.com/en-us/ef/core/querying/pagination).

### DB-28 A predicate that cannot use the index
`Email.ToLower() == x`, a function around the column, a leading `%`, an `nvarchar` parameter against a `varchar` column. The index exists, so it "should" be used. · A full scan for each call. · `scan-data-code`; `plan-summary` names implicit conversions. · The right collation, a range instead of a function, a normalised column, matching types. *Documented*: [collations](https://learn.microsoft.com/en-us/ef/core/miscellaneous/collations-and-case-sensitivity).

### DB-29 Trusting query filters to protect writes
A tenant filter is configured, so data is "isolated". · Filters act on reads and on ExecuteUpdate and ExecuteDelete. `Add` with another tenant's ID, or `Update(dto)` with a guessed key, goes straight through. `Database.SqlQuery` has no filter at all. We saw all three in EF Core 10. · `scan-data-code`; the cross-tenant write test. · Load inside the scope, set the tenant on the server, composite keys (DB-11), row-level security where the risk is high. *Documented* limits: [query filters](https://learn.microsoft.com/en-us/ef/core/querying/filters).

### DB-30 Bulk statements that skip the model's rules
`ExecuteUpdateAsync` because it is faster. · It commits by itself, runs no interceptor, so no audit row and no soft delete, ignores the concurrency token, and tracked entities stay old. A later `SaveChanges` can write the old value back. · `scan-data-code`. · Use it on purpose: condition in the `Where`, row count checked, audit written, no tracked copies. *Documented*: [ExecuteUpdate](https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete).

### DB-31 Work saved in halves
`SaveChanges` in a loop, or two saves with no transaction. Or a transaction that throws as soon as `EnableRetryOnFailure` is on. · An order without lines after a crash; or a failure on the first real use. · `scan-data-code`; the failure test: throw between the two saves and count rows. · One `SaveChanges`, which is already a transaction. Otherwise the whole unit inside the execution strategy. *Documented*: [resiliency](https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency).

### DB-32 One context used in parallel
`Task.WhenAll` over two queries on the same `DbContext`. Looks like a speed-up. · "A second operation was started on this context", often only under load; undefined behaviour otherwise. · `scan-data-code`. · Await in turn, or `IDbContextFactory` with one context each. *Documented*: [DbContext configuration](https://learn.microsoft.com/en-us/ef/core/dbcontext-configuration/).

### DB-33 Tests on a pretend database
`UseInMemoryDatabase`, or SQLite standing in for SQL Server. Fast and green. · No constraints, no transactions, other collation and other SQL: duplicates, races and untranslatable queries all pass. · `scan-data-code`. · The production engine and version in a container; keep fakes for code that never reaches the database. *Documented*: [choosing a testing strategy](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy).

### DB-34 Read, decide, write
Load stock, check it is enough, subtract, save. Correct for one user. · Two requests read 1 and both sell it; or one screen overwrites another's edit. A plain transaction at READ COMMITTED does not prevent it. Researchers [found 22 such holes in 12 shop systems](http://www.bailis.org/papers/acidrain-sigmod2017.pdf), gift cards spent twice among them; for 17, raising the isolation level alone would not have helped, since the steps were not in one transaction. · The parallel test. · One conditional UPDATE with the row count checked, a concurrency token, or a lock taken before reading. *Documented*: [concurrency](https://learn.microsoft.com/en-us/ef/core/saving/concurrency).

### DB-35 `NOLOCK` as a cure for blocking
It does make the report fast. · Rows read twice, missed, or later rolled back. Totals differ from run to run and nobody can say why. · `scan-data-code`. · Row versioning (READ_COMMITTED_SNAPSHOT), a shorter write transaction, the missing index. *Documented*: [table hints](https://learn.microsoft.com/en-us/sql/t-sql/queries/hints-transact-sql-table).

### DB-36 An upsert that races
`IF EXISTS … UPDATE ELSE INSERT`, or `MERGE`, taken to be atomic. · Two sessions both see "not there": a key violation, or a duplicate if no unique index exists. · `scan-data-code` (MERGE); the parallel test. · Unique index first. Then `INSERT … ON CONFLICT`, or UPDATE and INSERT in one transaction with `UPDLOCK, HOLDLOCK`. *Documented*: [MERGE](https://learn.microsoft.com/en-us/sql/t-sql/statements/merge-transact-sql).

### DB-37 The database error is hidden
`catch (DbUpdateException) { return false; }`, or a retry around everything. The red log line disappears. · Lost writes look like success; a retried non-repeatable step runs twice. · `scan-data-code`. · Handle the one expected error by number (2601 and 2627, or 23505), retry only deadlocks and serialization failures from the start of the unit, rethrow the rest. *Judgement.*
