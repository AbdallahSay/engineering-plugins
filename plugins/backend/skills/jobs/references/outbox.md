# Outbox

**Problem:** saving to the database and telling somebody else cannot be one atomic step. **Solution:** write the message as a row in the same transaction; a worker sends it afterwards, as often as needed.

Use it when a lost message matters. For "nice to have" events it is unnecessary work.

## Table

```csharp
public sealed class OutboxMessage
{
    public long Id { get; init; }                       // rough order
    public Guid MessageId { get; init; } = Guid.NewGuid();   // receivers use it to recognise repeats
    public required string Type { get; init; }          // stable name, not the class name
    public required string Payload { get; init; }
    public DateTime CreatedAt { get; init; }
    public DateTime NextAttemptAt { get; set; }
    public int Attempts { get; set; }
    public DateTime? ProcessedAt { get; set; }
    public string? LastError { get; set; }
}
// index for the worker: only open rows
builder.HasIndex(x => x.NextAttemptAt).HasFilter("[ProcessedAt] IS NULL");
```

Add tenant and `traceparent` columns if you need them. The payload is a contract like an API: version it, and keep secrets and needless personal data out.

## Dispatcher (SQL Server)

```csharp
public async Task<int> DispatchBatch(CancellationToken ct)
{
    await using var scope = scopes.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    var publisher = scope.ServiceProvider.GetRequiredService<IMessagePublisher>();
    var now = time.GetUtcNow().UtcDateTime;
    var leaseEnd = now + Lease;                         // 2 minutes, longer than a batch may take

    var batch = await db.Outbox.FromSql($"""
        WITH due AS (
            SELECT TOP (20) * FROM Outbox WITH (UPDLOCK, READPAST, ROWLOCK)
            WHERE ProcessedAt IS NULL AND NextAttemptAt <= {now} AND Attempts < {MaxAttempts}
            ORDER BY Id)
        UPDATE due SET NextAttemptAt = {leaseEnd}, Attempts = Attempts + 1
        OUTPUT inserted.*
        """).AsNoTracking().ToListAsync(ct);

    foreach (var message in batch.OrderBy(m => m.Id))
    {
        try
        {
            await publisher.Publish(message.Type, message.Payload, message.MessageId, ct);
            await db.Outbox.Where(m => m.Id == message.Id).ExecuteUpdateAsync(s => s
                .SetProperty(m => m.ProcessedAt, time.GetUtcNow().UtcDateTime), CancellationToken.None);
        }
        catch (Exception e) when (!ct.IsCancellationRequested)
        {
            var retryAt = time.GetUtcNow().UtcDateTime.AddSeconds(Math.Min(3600, 5 * Math.Pow(2, message.Attempts)));
            var error = e.GetType().Name;
            await db.Outbox.Where(m => m.Id == message.Id).ExecuteUpdateAsync(s => s
                .SetProperty(m => m.NextAttemptAt, retryAt)
                .SetProperty(m => m.LastError, error), CancellationToken.None);
            log.LogWarning(e, "Outbox message {MessageId} failed on attempt {Attempt}", message.MessageId, message.Attempts);
        }
    }
    return batch.Count;
}
```

The loop around it: call `DispatchBatch` until it returns 0, then wait about 2 seconds; catch as in `references/workers.md`.

**What protects against double sending is the lease**, the `NextAttemptAt` pushed into the future in the same statement that reads the rows. Measured: 5 dispatchers, 200 messages, none twice. In a test with two dispatchers, removing the lease gave duplicates and removing the lock hints did not. `READPAST` mainly keeps dispatchers from waiting for each other.

PostgreSQL: `UPDATE outbox SET … WHERE id IN (SELECT id FROM outbox WHERE … ORDER BY id LIMIT 20 FOR UPDATE SKIP LOCKED) RETURNING *`.

## What it does not give you

- **Not exactly once.** A crash after `Publish` and before `ProcessedAt` sends again. Receivers must recognise `MessageId`.
- **Not strict order.** Failed messages come later, several dispatchers interleave, and IDs become visible in commit order, not in number order. Never remember "the last ID I sent" as a cursor: a transaction with a smaller ID can commit later and be skipped for ever. One known design does delete by `id <= last` ([staged jobs](https://brandur.org/job-drain)); it is safe only because a single worker reads and deletes in one repeatable-read snapshot. If order per customer matters, put a version into the message and let the receiver ignore older ones.
- **Not free.** One more write per change and a table to clean.

## Operating it

| Watch | Because |
|---|---|
| age of the oldest open row | the only number that reveals a dead worker |
| rows with `Attempts >= MaxAttempts` | they are never tried again; somebody must see them, fix and reset |
| table size | delete processed rows after some days, a few thousand at a time |

- Alert on age (for example over 5 minutes), not on count.
- Rows are never "too old to send"? Decide: a password mail from yesterday should expire.
- Send speed needs a limit if the receiver has one.

## Mail

The outbox row holds template name, language, recipient ID and data, not rendered HTML with secrets. Mail providers accept an idempotency key or a custom message ID more often than people think: pass `MessageId`. "Accepted" by the provider is not "delivered"; bounces arrive as webhooks.

## When a library already does it

Several messaging libraries include an outbox. Check three things: does it join *your* transaction, does it claim with a lease, and where do failed messages go? Background: [transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html).
