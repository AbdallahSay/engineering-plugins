# Real databases in tests

## Why not a stand-in

Results of one model run on three engines (EF Core 10, .NET 10, SQL Server LocalDB) while writing this page:

| Situation | SQL Server | EF in-memory | SQLite |
| --- | --- | --- | --- |
| Two rows that break a unique index | Refused | **Both saved** | Refused |
| 500 characters in an 80-character column | Refused | **Saved** | **Saved** |
| `Slug == "A"` when the row holds `"a"` | Found (default collation) | Not found | Not found |
| `"a"` and `"a "` under a unique index | Duplicate | Different | Different |
| `BeginTransaction()` | Works | **Throws** by default | Works |
| `ExecuteUpdate` | Works | **Throws** | Works |

Microsoft [discourages](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy) the in-memory provider for tests and recommends the real database system. SQLite is right only when production uses SQLite.

## Where the engine comes from

| Source | Good for | Watch |
| --- | --- | --- |
| Testcontainers (`Testcontainers.MsSql`, `.PostgreSql`) | Same engine everywhere, CI on Linux | Needs a container engine. Pin the image tag to the production version; pass it to the builder: `new MsSqlBuilder("mcr.microsoft.com/mssql/server:2022-CU14-ubuntu-22.04")` |
| SQL Server LocalDB | Windows developers without containers | Windows only, not every feature, first start is slow |
| CI service container | One database per job | GitHub: [Linux runners only](https://docs.github.com/en/actions/tutorials/use-containerized-services/use-docker-service-containers); wait for readiness, not for a fixed time |
| Installed server | Full features | Needs a guard so that tests can't touch other databases |

Server version matters: a compatibility level or edition difference changes plans, features and errors.

## Isolation

| Way | Speed | Fails when |
| --- | --- | --- |
| Own database per test class (unique name) | Slow to create, then fully parallel | Hundreds of classes: create from a template, backup or snapshot |
| Transaction rolled back at the end | Fastest | The code opens its own connection or transaction, or the test goes through HTTP; commit-time errors never appear |
| Reset between tests (Respawn) | Fast | Tests that share the database run in parallel |
| Unique tenant or key per test | Fast, parallel | Global counts, reports and unique rules across tenants |

A default for APIs: one database per class or collection, reset before each test, classes in parallel.

```csharp
public sealed class SqlFixture : IAsyncLifetime      // xunit.v3: ValueTask
{
    readonly string name = $"app_test_{Guid.NewGuid():N}";
    Respawner? respawner;
    public string ConnectionString => new SqlConnectionStringBuilder(TestServer.ConnectionString) { InitialCatalog = name }.ConnectionString;

    public AppDb NewContext() => new(new DbContextOptionsBuilder<AppDb>().UseSqlServer(ConnectionString).Options);

    public async ValueTask InitializeAsync()
    {
        await using var db = NewContext();
        await db.Database.MigrateAsync();             // the real migrations
        await using var connection = new SqlConnection(ConnectionString);
        await connection.OpenAsync();
        respawner = await Respawner.CreateAsync(connection, new RespawnerOptions { TablesToIgnore = ["__EFMigrationsHistory"], WithReseed = true });
    }

    public async Task ResetAsync()
    {
        await using var connection = new SqlConnection(ConnectionString);
        await connection.OpenAsync();
        await respawner!.ResetAsync(connection);
    }

    public async ValueTask DisposeAsync() { await using var db = NewContext(); await db.Database.EnsureDeletedAsync(); }
}
```

Reset **before** each test, not after: a crashed run otherwise poisons the next one. Respawn also deletes reference data that migrations inserted; ignore those tables or insert them again. `Respawner.CreateAsync` needs at least one table.

## `MigrateAsync`, not `EnsureCreatedAsync`

`EnsureCreated` builds tables from the model and never runs a migration, so triggers, data changes and hand-written SQL in migrations are missing, and a broken migration stays green. Add two cheap checks:

- No forgotten migration: `dotnet ef migrations has-pending-model-changes`.
- **Upgrade with data**: migrate an empty database to the previous release, insert awkward rows (nulls, duplicates, longest values), migrate to the newest, check the rows. This catches the migration that works only on an empty table.

## Traps

- **Reading with the context that wrote.** Tracked entities come from memory; triggers, defaults, rounding and truncation are invisible.
- **Rounding.** `decimal(9,2)` stores 10.005 as 10.01 or refuses, depending on engine and settings. Check a third decimal once.
- **Snapshot isolation or read-committed snapshot** on in production, off in the test database: blocking and lost-update behaviour differ. Set the same options in the fixture.
- **Case and accents.** Create the test database with the production collation, or search tests lie. Include Arabic text.
- **Leftover databases** after crashed runs: use one name prefix and delete old ones at the start, never by a pattern that could match a real name.
- **Connection string from the environment** that points to a shared server: compare server and name against an allow-list and stop.
