# Migrations: DB-15 to DB-24

Format as in `apis-and-schema.md`. Lock and rewrite rules for each engine are in the `migrate` skill.

### DB-15 Drop or rename together with the code
Rename the property, generate, deploy. One clean change. · The previous release is still running during the deploy and fails on every query. For a renamed property EF may also scaffold drop plus add, and every value is lost. · `lint-migrations`. · Add, write both, copy, switch reads, and drop one release later. `RenameColumn` only when the application is stopped. *Documented*: [managing migrations](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/managing).

### DB-16 A new rule meets old rows
NOT NULL, UNIQUE or CHECK added after a test on an empty database. · Fails in production on the first NULL or duplicate. Or it succeeds because EF filled in `""`, `0` or `0001-01-01`, and the invention is now data. · `lint-migrations`; count the violations on real data first; run the migration on a database with old rows. · Decide what old rows should hold, fill them, then add the rule. *Judgement.*

### DB-17 A lock that stops the table
`CREATE INDEX`, a validated foreign key, a volatile default. Instant on the developer's 200 rows. · Writes wait for minutes. On PostgreSQL even a fast ALTER queues behind one long query, and everyone else queues behind the ALTER. "ONLINE" on SQL Server is an Enterprise feature. · `lint-migrations`, then the table's row count. · CONCURRENTLY or ONLINE, NOT VALID then VALIDATE, a lock timeout with retry. *Documented*: [ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html).

### DB-18 Type change treated as an edit
`int` to `bigint`, `nvarchar(200)` to `nvarchar(50)`. One line in the diff. · A full rewrite under an exclusive lock, or failure on the first long value. · `lint-migrations`; `SELECT MAX(LEN(col))`. · A new column, copy in batches, switch; or a measured window. *Documented*: [ALTER TABLE](https://learn.microsoft.com/en-us/sql/t-sql/statements/alter-table-transact-sql).

### DB-19 Backfill in one statement
`UPDATE Orders SET Total = …` inside the migration. Correct on test data. · One long transaction: locks escalate, the log grows, replicas lag, the deploy times out and rolls back for just as long. · `lint-migrations`. · Batches by key, each committed, restartable, run outside the schema migration. *Judgement.*

### DB-20 Constraint added but not trusted
`WITH NOCHECK`, or NOT VALID with no VALIDATE after it. The migration passes. · Bad rows stay, SQL Server's optimiser ignores the constraint, and everybody believes the rule holds. · `lint-migrations`; `SELECT name FROM sys.foreign_keys WHERE is_not_trusted = 1`, or `pg_constraint` with `convalidated = false`. · Clean the rows, then `WITH CHECK CHECK CONSTRAINT` or VALIDATE. *Documented*: [ALTER TABLE](https://learn.microsoft.com/en-us/sql/t-sql/statements/alter-table-transact-sql).

### DB-21 Editing a migration that already ran
The fix goes into the existing file, or the snapshot is edited by hand. The local database, recreated each time, is fine. · Production never runs the edit. Environments drift apart, and the next generated migration contains surprises. · CI: `git diff --name-status origin/main...HEAD -- '*Migrations*'` shows an `M` or `D` on anything but the snapshot; `has-pending-model-changes`. · A new migration. Remove the last one only if no shared database has it. *Documented*: [managing migrations](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/managing).

### DB-22 `Down()` presented as the rollback plan
It exists, so rollback is "covered". · It recreates a dropped column empty, and drops the column that holds today's new data. It has usually never run. · Ask what `Down` does to rows written since the deploy. The test: up, insert, down, up, compare. · Changes that the previous release tolerates, so that code rolls back alone; roll the schema forward. *Judgement.*

### DB-23 Schema changed by the running application
`Database.Migrate()` at start-up, `EnsureCreated()`. Handy in a tutorial. · The web application needs owner rights, instances wait for each other, and a failed migration becomes a crash loop. `EnsureCreated` leaves no history, so migrations cannot follow. · `scan-data-code`. · Bundle or script in the release step; an application login without DDL rights makes it impossible. *Documented*: [applying migrations](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying).

### DB-24 Everything in one migration
Five features, a rename, a backfill and a database setting. · It stops halfway. In PostgreSQL and SQL Server most of it rolls back, but steps outside the transaction stay; in MySQL each statement has already committed. · `lint-migrations` counts the risky steps. · One risky step for each migration, named after it. *Documented* for [MySQL implicit commit](https://dev.mysql.com/doc/refman/8.4/en/implicit-commit.html).
