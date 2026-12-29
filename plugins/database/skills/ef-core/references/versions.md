# What changed between versions

Read the version in the project before quoting any of this. Checked December 2026. Sources: [EF Core 11](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-11.0/whatsnew), [breaking 11](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-11.0/breaking-changes), [EF Core 10](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/whatsnew), [breaking 10](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/breaking-changes), [breaking 9](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-9.0/breaking-changes), [releases](https://learn.microsoft.com/en-us/ef/core/what-is-new/).

| Version | .NET needed | Support |
| --- | --- | --- |
| 8, 9 | 8 | ended 10 November 2026 |
| 10 | 10 | November 2028 |
| 11 | 11 | November 2028 |

EF Core and its provider move together: do not mix 10 of one with 11 of the other. Npgsql and Pomelo publish on their own dates, so check that the provider exists before planning the upgrade.

## Behaviour that is often quoted wrongly

| Topic | 8 | 9 | 10 | 11 |
| --- | --- | --- | --- | --- |
| `ids.Contains(x)` on SQL Server | OPENJSON | OPENJSON | padded parameters | padded parameters |
| Filters on one entity | one | one | several, named | several, named |
| Pending model changes at `Migrate()` | ignored | throws | throws | throws |
| Several pending migrations | a transaction each | one for all | a transaction each | a transaction each |
| Lock against two migrators | no | yes | yes | yes |
| `ExecuteUpdate` setters | expression | expression | ordinary lambda | ordinary lambda |
| Assumed SQL Server level (`UseSqlServer`) | not checked | not checked | 150 | **160** |
| JSON columns on SQL Server | `nvarchar(max)` | `nvarchar(max)` | `json` at level 170 or `UseAzureSql` | the same |

## Going to 9

- `Migrate()` throws when the model and the snapshot differ. The usual hidden cause is seed data that changes on each run (`DateTime.Now`, a new GUID, a password hash). Fix the seed; do not suppress the warning.
- `Migrate()` inside your own transaction throws.

## Going to 10

- Level 170 or `UseAzureSql`: existing JSON columns become `json` in the next migration. To postpone, set the compatibility level to 160, or the column type to `nvarchar(max)`.
- `UseNamedDefaultConstraints()` renames every default in the database. Its own migration, or not at all.
- Parameters replace OPENJSON for lists. Compare plans of queries with large lists.
- Split queries order all parts the same way now, which fixes wrong rows with Skip and Take.

## Going to 11

- SQL Server 2019 and older: set `UseCompatibilityLevel(150)` or lower, or some queries use functions that do not exist there.
- `Migrate()` throws when it finds no migrations at all, a frequent result of the wrong assembly.
- New migration class names include the timestamp. Analyzer CA1707 may complain: suppress it for that folder.
- `DbQueryConcurrencyException` appears when the parts of a split query disagree. Retry the read, or use a snapshot transaction.
- SqlClient 7: Microsoft Entra sign-in needs the separate `Microsoft.Data.SqlClient.Extensions.Azure` package. The failure shows at run time, only where Entra is used.
- With Npgsql 11, a serialization failure or deadlock during `SaveChanges` arrives as `DbUpdateConcurrencyException`. A handler that tells the user "someone else edited this" is then wrong: look at the inner exception.

## Older projects

- From 7, `Encrypt=True` is the default. "Certificate not trusted" after an upgrade is solved with a proper certificate, not with `TrustServerCertificate=True` in production.
- From 7, inserts use an OUTPUT clause that fails on tables with triggers: declare `HasTrigger`.
- From 8, `Contains` needs compatibility level 130. An old database raised to a new server may still be at 100.

## Upgrading, step by step

1. All tests green on the old version. Save the SQL of the ten most important queries and a schema script.
2. Read the breaking changes of **each** version in between.
3. Raise the packages, tools (`dotnet-ef`) and provider together. Nothing else in this change.
4. Build with warnings as errors. `dotnet ef migrations has-pending-model-changes`.
5. Compare the new schema script and the SQL with the saved ones, and explain each difference.
6. Run all migrations on an empty database, and `Migrate` on a copy that is at the old version.
7. Watch query times for a week, with Query Store or `pg_stat_statements`.
