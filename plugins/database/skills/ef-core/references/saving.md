# Saving

## One unit

`SaveChanges` is a transaction already. Collect the changes and save once.

```csharp
// Bad: 500 transactions, and a crash leaves some lines
foreach (var line in input.Lines) { db.OrderLines.Add(new OrderLine(order.Id, line)); await db.SaveChangesAsync(ct); }
```

```csharp
var order = new Order(shopId, input.CustomerId);
foreach (var line in input.Lines) order.AddLine(line);
db.Orders.Add(order);
await db.SaveChangesAsync(ct);
```

No outgoing email, payment or HTTP call belongs between the first change and the commit: it cannot be rolled back. Write an outbox row in the same transaction (`system-design`).

## Conflicts between users

Add a token: `rowversion` on SQL Server, `xmin` on PostgreSQL.

```csharp
public sealed class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> b) => b.Property(p => p.RowVersion).IsRowVersion();
}
```

```csharp
var product = await db.Products.SingleOrDefaultAsync(p => p.Id == id, ct);
if (product is null) return SaveResult.NotFound;
db.Entry(product).Property(p => p.RowVersion).OriginalValue = input.RowVersion;   // what the user saw
product.Rename(input.Name);
try { await db.SaveChangesAsync(ct); }
catch (DbUpdateConcurrencyException) { return SaveResult.ChangedByOthers; }
return SaveResult.Saved;
```

- Without the `OriginalValue` line, the token protects only the milliseconds between load and save, and not the ten minutes the form was open.
- Return 409 or 412 and show the newer values. Reloading and saving again by force is "last writer wins" with extra steps.
- A disconnected entity with `Update()` writes **all** columns and skips the tenant filter. Load, then copy the allowed fields.

## Counters and conditions

```csharp
var rows = await db.Items
    .Where(i => i.Id == id && i.Stock >= qty)
    .ExecuteUpdateAsync(s => s.SetProperty(i => i.Stock, i => i.Stock - qty), ct);
if (rows == 0) return StockResult.NotEnough;
return StockResult.Taken;
```

`ExecuteUpdate` and `ExecuteDelete`:
- run at once, outside `SaveChanges`; without a surrounding transaction each commits alone;
- respect query filters, and ignore concurrency tokens, interceptors and cascade rules configured only in EF;
- leave tracked entities old. In our run a tracked save afterwards wrote the old stock back. Do not mix them in one context, or clear it with `ChangeTracker.Clear()`;
- from version 10 accept an ordinary lambda, so setters can be conditional.

## Transactions with retries

`EnableRetryOnFailure` retries a single `SaveChanges`. Your own transaction must be handed over as a whole, or EF throws:

```csharp
var strategy = db.Database.CreateExecutionStrategy();
await strategy.ExecuteAsync(async () =>
{
    db.ChangeTracker.Clear();
    await using var tx = await db.Database.BeginTransactionAsync(ct);
    var rows = await db.Items.Where(i => i.Id == id && i.Stock >= qty)
        .ExecuteUpdateAsync(s => s.SetProperty(i => i.Stock, i => i.Stock - qty), ct);
    if (rows == 0) throw new OutOfStockException();
    db.Orders.Add(new Order(shopId, customerId));
    await db.SaveChangesAsync(ct);
    await tx.CommitAsync(ct);
});
```

- The block can run again, so create the entities inside it and clear the tracker first.
- If the connection dies **during commit**, nobody knows whether it succeeded. A retry may insert the order twice. Give the order a client-made unique ID, or use [`ExecuteInTransactionAsync` with `verifySucceeded`](https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency).
- Retries buffer results in memory. Turn the strategy off for large streams.
- An expected business failure is not a transient error. Return it; do not have it retried.

## Unique violations

```csharp
try { await db.SaveChangesAsync(ct); }
catch (DbUpdateException e) when (e.InnerException is SqlException { Number: 2601 or 2627 } sql
                                  && sql.Message.Contains("UX_Users_Email", StringComparison.Ordinal))
{
    return RegisterResult.EmailTaken;
}
```

PostgreSQL: `PostgresException { SqlState: "23505", ConstraintName: "ux_users_email" }`. Name the constraint, so that another unique index is not reported as "email taken". On PostgreSQL an error aborts the surrounding transaction; EF's savepoint restores it, for `SaveChanges` only.

## Context lifetime

- One context for each request or job item, never static, never shared by threads. Background work: `IDbContextFactory<T>` or a new scope.
- After a failed `SaveChanges` the wrong entities are still tracked, and the next save fails again. Dispose of the context.
- Large inserts: batches of about 1,000 with a new context each, or the provider's bulk copy (`data-work`).
- Interceptors fit audit and timestamps. Business rules hidden in an interceptor surprise the next person.
- Pass the `CancellationToken`, but not to steps that must finish once a payment has been taken.
