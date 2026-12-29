# Idempotency

A client that got no answer must repeat the request; it cannot know whether the first one worked. Needed for every write that creates, charges, sends or adds. `PUT` of a full state and `DELETE` are repeatable by nature, if the code is.

## Pick the lightest form

1. **Natural key:** one invoice per order → unique `(OrderId)`. No header needed.
2. **Client-made ID:** the client generates the order's ID and sends it. Unique key does the rest.
3. **Idempotency key:** `Idempotency-Key: <uuid>` plus a stored reply. For public APIs and for operations without a natural key.

## Handler

```csharp
public sealed class IdempotencyRecord              // primary key: TenantId, Operation, Key
{
    public required Guid TenantId { get; init; }
    public required string Operation { get; init; }
    public required string Key { get; init; }       // max 200
    public required byte[] RequestHash { get; init; }
    public int StatusCode { get; set; }
    public string? Body { get; set; }
    public DateTimeOffset CreatedAt { get; init; }
}

public async Task<IResult> Handle(Guid tenantId, string key, PlaceOrder cmd, CancellationToken ct)
{
    const string operation = "orders.place";
    var hash = SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(cmd));

    return await db.Database.CreateExecutionStrategy().ExecuteAsync(async token =>
    {
        db.ChangeTracker.Clear();                       // the block may run again
        await using var tx = await db.Database.BeginTransactionAsync(token);

        var record = new IdempotencyRecord
        {
            TenantId = tenantId, Operation = operation, Key = key,
            RequestHash = hash, CreatedAt = time.GetUtcNow(),
        };
        db.Add(record);
        try { await db.SaveChangesAsync(token); }       // a concurrent twin waits here
        catch (DbUpdateException e) when (e.IsUniqueViolation())
        {
            await tx.RollbackAsync(token);
            return await Replay(tenantId, operation, key, hash, token);
        }

        var order = new Order { Id = Guid.CreateVersion7(), TenantId = tenantId, Sku = cmd.Sku, Quantity = cmd.Quantity };
        db.Add(order);
        var response = new OrderPlaced(order.Id, order.Sku, order.Quantity);
        db.Add(ToOutbox(response));                     // same transaction; see the jobs skill
        record.StatusCode = StatusCodes.Status201Created;
        record.Body = JsonSerializer.Serialize(response, JsonSerializerOptions.Web);
        await db.SaveChangesAsync(token);
        await tx.CommitAsync(token);
        return Results.Text(record.Body, "application/json", statusCode: record.StatusCode);
    }, ct);
}

private async Task<IResult> Replay(Guid tenantId, string operation, string key, byte[] hash, CancellationToken ct)
{
    db.ChangeTracker.Clear();
    var seen = await db.IdempotencyRecords.AsNoTracking()
        .SingleAsync(x => x.TenantId == tenantId && x.Operation == operation && x.Key == key, ct);
    return seen.RequestHash.AsSpan().SequenceEqual(hash)
        ? Results.Text(seen.Body!, "application/json", statusCode: seen.StatusCode)
        : Results.Problem(statusCode: 422, title: "This key was used with a different request.");
}
```

Measured on SQL Server: 20 parallel requests with one key gave 20 identical 201 replies, one order and one outbox row; a different body with the same key gave 422.

**Why it holds:** key, effect and reply commit together. If the process dies, all are gone and the repeat starts clean. If the commit succeeded but the connection broke, the retry finds the key and replays.

## Common wrong versions

| Version | Failure |
|---|---|
| look the key up, then insert | both twins find nothing |
| key saved in its own transaction before the work | crash in between: every repeat answers "in progress" for ever |
| key saved after the work | crash in between: the work is done twice |
| key in Redis, work in SQL | the two can disagree, in either order |
| key without tenant and operation | one customer gets another's reply |
| no hash of the body | a client bug reuses a key and silently loses an order |
| a new key for each attempt | nothing is protected; the client must create the key once per user intention |

## When the work includes a remote call

Do not hold the transaction open for it. Commit "started" with the key, make the call **with an idempotency key of its own, stored beforehand**, then commit the result. Repeats find "started" and answer 409 or 202; a job finishes attempts that stopped halfway by asking the provider what happened. For charges use the `payments` plugin.

With several remote steps, store a named checkpoint after each one; a repeat continues at the last ([Leach](https://brandur.org/idempotency-keys)).

## Decisions to write down

- **Which replies are stored?** Successful ones and final refusals. Not 500 or 503: the client should be able to try again with the same key. Rolling back removes the key by itself.
- **How long?** Longer than any client retries; 24 hours to 7 days is common. Delete old rows in small batches in a job.
- **Same bytes, or the current state?** The handler above replays the stored reply. AWS returns a reply that *means* the same but shows the present state of the resource. Replay is simpler; choose the other when a stale state would mislead. Answering "already exists" is wrong in both: the client cannot tell whether it was its own request.
- **No key possible (old clients)?** A hash of the body within a time window is a weak substitute: two intended equal payments look like one, and a timestamp in the body makes every repeat look new.
- **Header missing?** 400 for public unsafe operations.
- **Replay after permissions changed?** Authorize first, replay second.
- **Personal data in stored replies?** Same retention rules as elsewhere. Storing only the ID and rebuilding the reply is an option if it may differ.

The [IETF draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) uses 400 for a missing key, 422 for a different payload and 409 for one still in progress. It is a draft, not a standard. Further reading: [Stripe](https://docs.stripe.com/api/idempotent_requests), [AWS](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
