# EF Core migrations

Versions checked: 8 to 11, December 2026. For other changes between versions see the `ef-core` skill.

## Routine

```bash
dotnet ef migrations add AddOrderRegion --project src/Data --startup-project src/Api
dotnet ef migrations script <PreviousMigration> AddOrderRegion --idempotent -o change.sql
dotnet ef migrations has-pending-model-changes
```

Read `Up`, then read the SQL. Look for these:

| EF generated | Because | Do |
| --- | --- | --- |
| DropColumn + AddColumn | it did not recognise a rename | `RenameColumn`, or expand and contract |
| `defaultValue: ""`, `0`, `new DateTime(1, 1, 1…)` | the column became required | decide what is true for old rows |
| `AlterColumn` to NOT NULL with a default | the same | in our run it issued `UPDATE … WHERE col IS NULL` for the whole table, then the ALTER: split it |
| `onDelete: ReferentialAction.Cascade` | default for required relationships | `OnDelete(DeleteBehavior.Restrict)` where the child has its own value |
| `AlterColumn` on columns you did not touch | a package or compatibility change | a migration of its own |
| Change every time you add a migration | seed data with `DateTime.Now` or `Guid.NewGuid()` in `HasData` | constant values |

## Applying

| Way | For |
| --- | --- |
| [Bundle](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying) (`dotnet ef migrations bundle --self-contained -r linux-x64`) | automated release step; needs no SDK on the server |
| Idempotent script, reviewed | a DBA or an approval stands between build and production |
| `Database.Migrate()` | tests, local tools, desktop applications. Not web start-up |

Two logins: one that owns the schema, for the release step only, and one for the application with rights on data only. Then a forgotten `Migrate()` fails instead of surprising you.

EF Core 9 and later take a lock so that two runners do not collide, and `Migrate` throws when the model has changes without a migration. From 10 each migration has its own transaction again (9 used one for all), so a failure at the third leaves two applied. Plan for that state.

## Statements that cannot run in a transaction

```csharp
public partial class AddOrderRegionIndex : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
        => migrationBuilder.Sql(
            "CREATE INDEX CONCURRENTLY ix_orders_region ON orders (region_id);",
            suppressTransaction: true);

    protected override void Down(MigrationBuilder migrationBuilder)
        => migrationBuilder.Sql("DROP INDEX CONCURRENTLY IF EXISTS ix_orders_region;", suppressTransaction: true);
}
```

Alone in its migration: if it fails, nothing else is half applied. Keep the index in the model too, so the snapshot knows it. Npgsql offers `IsCreatedConcurrently()` and SQL Server `IsCreatedOnline()` in the model. The second needs Enterprise.

## Data inside migrations

- A few constant rows: `InsertData`, or SQL.
- Never use entity classes or the application's `DbContext` in a migration. They have today's shape, and the migration runs again next year on an empty database.
- Large tables: a separate job (`backfill.md`).
- For seed data that the application needs, `UseSeeding` with `UseAsyncSeeding` from version 9. Implement both: the command-line tools call the synchronous one.

## Working in a team

- Two branches each add a migration: the snapshot conflicts. Do not merge the snapshot by hand. Take the main branch, remove your migration with `dotnet ef migrations remove`, merge, add it again.
- Never edit or delete a migration that left your machine. Production will not run it again.
- Squash only when every environment is past the same point: keep a script of the old state, start a new initial migration, and insert its row in `__EFMigrationsHistory` instead of running it.
- Several contexts in one database: give each its own history table (`MigrationsHistoryTable`), and exclude shared tables with `ExcludeFromMigrations()`.

## In CI

1. `has-pending-model-changes` fails the build when somebody forgot the migration.
2. Apply all migrations to an empty database of the production engine and version.
3. Apply the new ones to the previous release's schema with old rows in it.
4. `lint-migrations.mjs` on the new files; a person answers each HIGH.
5. Fail if an existing migration file was modified or deleted.
6. Keep the generated script as a build artefact. Review that file, and run that file.
