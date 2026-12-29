# APIs, versions and schema: DB-01 to DB-14

Each entry: what gets written and why it looks right · how it breaks · how to detect · correct form. *Documented* has a source; *judgement* is professional experience.

### DB-01 Invented API, option or package
A plausible method (`HasTenantFilter()`), a T-SQL option, a package name close to a real one. It reads like the real API. · A build error at best; at worst a stranger's package runs in your build. · Build. For SQL, run it on the same engine version. For a package, open its page and owner before adding it. · Search the installed version (`grep` the project's existing use, or the package's XML docs) before using a name you cannot place. *Judgement.*

### DB-02 SQL for another engine or version
`uuidv7()` on PostgreSQL 17, `CREATE INDEX CONCURRENTLY` or `LIMIT` on SQL Server, `ON CONFLICT` anywhere but PostgreSQL and SQLite. · Fails at deploy, or only in the branch nobody ran. · CI applies every migration to the production engine and version, not to a cousin. · Read the version first: `SELECT @@VERSION` or `SELECT version()`. [uuidv7 arrived in 18](https://www.postgresql.org/docs/current/functions-uuid.html). *Documented.*

### DB-03 Old framework behaviour stated as current
"`Contains` always uses OPENJSON", "all pending migrations share one transaction". Both were true in EF Core 9 and changed in 10. · Advice that causes the problem it describes. · Compare the package version with `ef-core/references/versions.md`, then with the official what's-new page. · Quote the version with the claim. *Documented* in [EF Core 10](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/whatsnew).

### DB-04 A version upgrade that quietly changes the schema
Package bumped, build green. · EF Core 10 at compatibility level 170 maps JSON columns to `json`, so the next unrelated migration also alters them. EF Core 11 assumes level 160, so SQL Server 2019 receives SQL it cannot run. · After the bump: `dotnet ef migrations has-pending-model-changes`, then read the whole next migration. · Set `UseCompatibilityLevel` to the server's level; put the type change in its own migration. *Documented*: [breaking changes](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/breaking-changes).

### DB-05 Money in a float, or in `money`
`double Price`, `float`. Tests with 10.50 pass. · Sums drift by a cent; `money` loses digits when dividing. · `lint-schema`. · `decimal(p,s)` set once for the model in `ConfigureConventions`, plus a currency column. *Documented*: [money](https://learn.microsoft.com/en-us/sql/t-sql/data-types/money-and-smallmoney-transact-sql).

### DB-06 Time without a zone
`DateTime.Now`, `datetime`, `timestamp`. Correct on the developer's machine. · Shifts by hours on a UTC server, repeats an hour when clocks change, and `datetime` rounds to about 3 ms so equality fails. · `scan-data-code`, `lint-schema`. · Instants in UTC (`datetime2`, `timestamptz`); a future local appointment as local time plus zone name. *Documented*: [don't use timestamp](https://wiki.postgresql.org/wiki/Don%27t_Do_This).

### DB-07 Text type that cannot hold the text
`varchar(50)` for names on SQL Server, `nvarchar` without a length, a literal without `N`. English test data passes. · Arabic is stored as `?`, for good; the length-less column keeps one character. · `lint-schema`; insert and read back `أحمد`. · `nvarchar(n)`, `N'…'` literals, and a normalised search column for Arabic. *Documented*: [nchar and nvarchar](https://learn.microsoft.com/en-us/sql/t-sql/data-types/nchar-and-nvarchar-transact-sql).

### DB-08 Foreign key with no index
The key exists, so an index is assumed. · Neither SQL Server nor PostgreSQL creates one. Deleting a parent scans the child table and holds locks. · Both linters. · An index that starts with the key's columns. EF adds one by convention, hand-written SQL does not. *Documented*: [constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).

### DB-09 A rule that only the application enforces
`if (await db.Users.AnyAsync(...)) return Conflict();` then `Add`. Works in every manual test. · Two requests pass the check together: duplicate accounts, double bookings. Imports and scripts bypass it as well. A [study of 67 Rails applications](http://www.bailis.org/papers/feral-sigmod2015.pdf) found such rules used 37 times as often as transactions, and uniqueness checks among those that break. · `scan-data-code` (check then insert); the parallel test in `skills/review/references/checks.md`. · A UNIQUE, CHECK or foreign key, and handling of that one violation. Keep the check only for a friendly message. *Documented*: [unique indexes](https://learn.microsoft.com/en-us/ef/core/modeling/indexes).

### DB-10 UNIQUE that misreads NULL
A unique index on a nullable column. · SQL Server allows a single NULL row, so the second customer without a tax number fails. PostgreSQL allows any number, so `(tenant, code, deleted_at)` never blocks live duplicates. · `lint-schema`. · A filtered index, `NULLS NOT DISTINCT`, or NOT NULL. *Documented* in the same [constraints page](https://www.postgresql.org/docs/current/ddl-constraints.html).

### DB-11 Tenant missing from keys and links
`TenantId` is a column with a query filter; `UNIQUE (Slug)` and `FOREIGN KEY (CategoryId)` ignore it. · One tenant's value blocks another's; a guessed ID links rows across tenants, and the database accepts it. · `lint-schema --tenant`. · `UNIQUE (TenantId, Slug)`, `FOREIGN KEY (TenantId, CategoryId)`. *Judgement.*

### DB-12 Keys chosen by habit
No primary key on a join table, `NEWID()` as the clustered key, `int` pointing to `bigint`, a 2,000-byte key. · Duplicates, page splits, implicit conversion, inserts that fail only for long values. · `lint-schema`. · Decide key, type and clustering for each table on purpose. *Documented*: [index limits](https://learn.microsoft.com/en-us/sql/sql-server/maximum-capacity-specifications-for-sql-server).

### DB-13 An index for every column
Separate indexes on `Status`, `IsDeleted`, `CreatedAt`. More seems safer. · Every write pays, and the query that needed `(TenantId, Status, CreatedAt)` still scans. · `lint-schema` finds prefixes; usage views show the unread ones. · One index per real query shape. *Judgement.*

### DB-14 Delete behaviour left to defaults
A required EF relationship cascades by default. · Deleting a customer removes the invoices, or SQL Server refuses the schema with "multiple cascade paths". · Read `onDelete` in the migration; the test: deleting a parent with children is refused. `lint-schema` finds SET NULL on required columns. · `Restrict` for business records; cascade only for parts that mean nothing alone. *Documented*: [cascade delete](https://learn.microsoft.com/en-us/ef/core/saving/cascade-delete).
