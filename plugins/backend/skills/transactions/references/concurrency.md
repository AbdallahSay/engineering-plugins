# Concurrency in application code

## One statement instead of read and write

```csharp
var rows = await db.Products
    .Where(p => p.Id == productId && p.Stock >= quantity)
    .ExecuteUpdateAsync(s => s.SetProperty(p => p.Stock, p => p.Stock - quantity), ct);
return rows == 1;       // 0 means: not enough, or no such product
```

Measured on SQL Server: stock 10, 30 parallel buyers, exactly 10 succeed. No lock in the code, no retry. A `CHECK (Stock >= 0)` constraint stays as the last line of defence against other code paths.

The same shape handles states: `WHERE Id = @id AND Status = 'pending'`. The request that gets one row won; the others read the current state and answer accordingly.

SQL in other stacks: `UPDATE … WHERE … RETURNING` in PostgreSQL and SQLite; `rowcount` or `RowsAffected` in the driver. In MySQL some drivers report *changed* rows, not matched ones: check the driver's flag.

## Version token

**Between requests (a person edits):** the version travels to the client and back. Without that trip you only detect races of milliseconds, not the colleague who opened the form ten minutes ago.

```csharp
public sealed record UpdateMenu(string Name, byte[] Version);

var menu = await db.Menus.SingleOrDefaultAsync(m => m.Id == id, ct);
if (menu is null) return TypedResults.NotFound();
db.Entry(menu).Property(m => m.RowVersion).OriginalValue = cmd.Version;   // the version the user saw
menu.Name = cmd.Name;
await db.SaveChangesAsync(ct);          // DbUpdateConcurrencyException → 409 in the central handler
```

Forgetting the `OriginalValue` line is the usual bug: EF compares with the version it loaded a millisecond ago, and nothing ever conflicts.

`[Timestamp] byte[]` maps to `rowversion` on SQL Server; on PostgreSQL use a `uint` property mapped to `xmin`. `ETag`/`If-Match` is the same idea in HTTP; then answer 412.

On 409, show the user both versions. An automatic retry would silently do what the token was there to prevent.

**Within one request (a rule needs objects):** retry with a **fresh context** for each attempt.

```csharp
for (var attempt = 1; ; attempt++)
{
    await using var db = await factory.CreateDbContextAsync(ct);
    var product = await db.Products.SingleAsync(p => p.Id == productId, ct);
    if (product.Stock < quantity) return false;
    product.Stock -= quantity;
    try { await db.SaveChangesAsync(ct); return true; }
    catch (DbUpdateConcurrencyException) when (attempt < 5)
    {
        await Task.Delay(Random.Shared.Next(5, 25 * attempt), ct);
    }
}
```

Calling `SaveChanges` again on the same context fails every time (measured, 3 of 3): the old version is still in the tracker. If attempts run out regularly, the row is too hot for this approach; use the conditional update.

## Rules over several rows

"At least one administrator", "no overlapping bookings", "at most five active menus". Each transaction sees a valid state, changes a *different* row, and together they break the rule. Row versions do not notice.

| Option | When |
|---|---|
| a constraint: unique, filtered unique, exclusion constraint in PostgreSQL | whenever the rule can be written that way |
| lock the parent row first (`UPDATE Parent SET Version += 1 WHERE Id = @id`), then check and write | clear and portable; all writers must do it |
| serializable isolation with retry on deadlock or serialization failure | many different rules; needs retries everywhere |
| keep a counter on the parent and update it conditionally | limits and quotas |

For booking slots of fixed length, a unique key on `(ResourceId, SlotStart)` beats every overlap check.

## Unique violations

```csharp
public static bool IsUniqueViolation(this DbUpdateException e) => e.InnerException switch
{
    SqlException s => s.Number is 2601 or 2627,
    PostgresException p => p.SqlState == PostgresErrorCodes.UniqueViolation,
    _ => false,
};
```

Catch exactly this, not `DbUpdateException` in general. Know which constraint it was before telling the user "email already used". In PostgreSQL the transaction is unusable after an error unless you use a savepoint or `ON CONFLICT DO NOTHING`.

"Insert or update" as two steps has the same race. Use insert-then-catch, `ON CONFLICT DO UPDATE`, or on SQL Server `MERGE … WITH (HOLDLOCK)`.

## In-process synchronisation

Right for process-local things: refreshing one token, building one expensive object. Use `SemaphoreSlim` with `WaitAsync(ct)` and `Release()` in `finally`; `lock` cannot contain `await`. One semaphore per key in a dictionary grows for ever unless you remove entries, and removing them correctly is hard: `HybridCache` already does it.

## Distributed locks

A lock with an expiry (Redis, a lease row) can be lost while its holder is paused: garbage collection, a slow disk. Two holders then work at the same time. Ask what the lock is for ([Kleppmann](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)). For efficiency, when a second run only wastes effort, one simple Redis lock is enough. For correctness, the resource itself must refuse the old holder: a version, a fencing number, a unique key. If you have those, you often do not need the lock.
