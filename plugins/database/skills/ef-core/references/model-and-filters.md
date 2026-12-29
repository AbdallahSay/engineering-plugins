# Model, filters and warnings

## Set the defaults once

```csharp
protected override void ConfigureConventions(ModelConfigurationBuilder c)
{
    c.Properties<decimal>().HavePrecision(19, 4);
    c.Properties<string>().HaveMaxLength(200);          // longer columns say so
    c.Properties<DateTime>().HaveConversion<UtcConverter>();
}

public sealed class UtcConverter() : ValueConverter<DateTime, DateTime>(
    v => v.Kind == DateTimeKind.Unspecified ? DateTime.SpecifyKind(v, DateTimeKind.Utc) : v.ToUniversalTime(),
    v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
```

SQL Server returns `DateTime` with Kind `Unspecified`, and JSON then omits the `Z`; browsers read it as local time. `DateTimeOffset` avoids the whole question. Npgsql is strict: it writes only UTC values to [`timestamptz`](https://www.npgsql.org/doc/types/datetime.html) and throws otherwise. Do not silence that with the legacy switch.

Adding such a convention to an existing model changes columns. Generate the migration and read it.

## Turn warnings into errors

```csharp
options.ConfigureWarnings(w => w.Throw(
    CoreEventId.RowLimitingOperationWithoutOrderByWarning,
    CoreEventId.FirstWithoutOrderByAndFilterWarning,
    CoreEventId.PossibleIncorrectRequiredNavigationWithQueryFilterInteractionWarning,
    RelationalEventId.MultipleCollectionIncludeWarning));
```

In development and tests, so that DB-27 and the multiplying Include fail on the first run. Production logs them.

## Query filters

```csharp
// Named filters, from version 10
builder.Entity<Product>()
    .HasQueryFilter("Tenant", p => p.ShopId == _shopId)
    .HasQueryFilter("NotDeleted", p => p.DeletedUtc == null);
```

```csharp
var withDeleted = await db.Products.IgnoreQueryFilters(["NotDeleted"]).ToListAsync(ct);   // tenant still applies
```

Before version 10 an entity has **one** filter. A second `HasQueryFilter` call replaces the first without a warning, and `IgnoreQueryFilters()` removes everything, the tenant included. Combine the conditions with `&&`, and to see deleted rows write the tenant again by hand.

- The filter must read a field or property of the **context** (`_shopId`), so that each instance has its own value. A captured local value is frozen into the cached model, and every user gets the first tenant.
- Missing tenant: use a value that matches nothing. Never "null means all".
- With `AddDbContextPool` the instance is reused: set the tenant on every rent, never only in the constructor.
- A filter goes on the root of an inheritance tree only.
- A **required** navigation to a filtered entity becomes an INNER JOIN: orders disappear when their customer is soft-deleted. Make the navigation optional, or put a matching filter on both sides.

| Path | Filter applied? |
| --- | --- |
| LINQ, `Find` from the database, `Include`, `FromSql` on a DbSet, `ExecuteUpdate`, `ExecuteDelete` | yes |
| `Find` when the entity is already tracked | no, it comes from memory |
| `Database.SqlQuery`, `ExecuteSql`, stored procedures, Dapper | **no** |
| `Add`, `Update`, `Attach`, `Remove` with an entity made from input | **no** |

A guard for the last row:

```csharp
public override Task<int> SaveChangesAsync(bool acceptAll, CancellationToken ct = default)
{
    foreach (var e in ChangeTracker.Entries<ITenantOwned>())
    {
        if (e.State is EntityState.Unchanged or EntityState.Detached) continue;
        if (e.Entity.ShopId != _shopId || (int)e.Property(nameof(ITenantOwned.ShopId)).OriginalValue! != _shopId)
            throw new InvalidOperationException("Row of another tenant.");
    }
    return base.SaveChangesAsync(acceptAll, ct);
}
```

It stops honest mistakes: wrong tenant in an insert, a loaded row moved to another tenant. It does **not** stop `Update(dto)` with a foreign ID and your own `ShopId`, because EF believes the values it is given. Only loading the row first does, or a composite key, or making `ShopId` a concurrency token so that it joins the `WHERE`. Override the synchronous `SaveChanges(bool)` as well.

## Mapping traps

- Required or optional follows nullable reference types. Turning them on in an old project changes columns to NOT NULL: look at the migration.
- `HasDefaultValue(true)` on a `bool`: before version 8, saving `false` stored `true`, because `false` meant "not set". Prefer a default in the class.
- Enums are stored as numbers. Reordering members changes the meaning of old rows: give explicit values, or store strings.
- Owned and complex types with only nullable properties cannot always tell "absent" from "empty".
- Indexes, checks and filters belong in the model: `HasIndex(…).IsUnique().HasFilter("[DeletedUtc] IS NULL")`, `ToTable(t => t.HasCheckConstraint(…))`. If they live only in SQL, the next squash loses them.
- A table with a trigger: `ToTable(t => t.HasTrigger("trg_x"))`, or saves fail on SQL Server from version 7.
- Keep entities out of API contracts. Binding a request to an entity lets the client set `ShopId`, `Price` or `IsAdmin`.
- Mapping changes and the database can disagree silently (length, precision, collation). `has-pending-model-changes` compares the model with the snapshot, not with the real database.
