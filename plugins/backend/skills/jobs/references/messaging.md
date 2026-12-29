# Consuming messages

For any source: broker, outbox of another service, webhook.

## Recognising repeats

```csharp
public sealed class InboxMessage     // primary key: Source, EventId
{
    public required string Source { get; init; }
    public required string EventId { get; init; }
    public DateTimeOffset ReceivedAt { get; init; }
}

public Task<bool> Handle(ShipmentEvent e, CancellationToken ct) =>
    db.Database.CreateExecutionStrategy().ExecuteAsync(async token =>
    {
        db.ChangeTracker.Clear();
        await using var tx = await db.Database.BeginTransactionAsync(token);
        db.Add(new InboxMessage { Source = "shipping", EventId = e.EventId, ReceivedAt = time.GetUtcNow() });
        try { await db.SaveChangesAsync(token); }
        catch (DbUpdateException x) when (x.IsUniqueViolation()) { return false; }   // seen before: success

        await db.Set<Shipment>()                                      // an older event changes nothing
            .Where(s => s.Id == e.ShipmentId && s.Version < e.Version)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.Status, e.Status)
                .SetProperty(x => x.Version, e.Version), token);
        await tx.CommitAsync(token);
        return true;
    }, ct);
```

Measured: the same event ten times in parallel was applied once, and a late older event did not turn the status back.

- Inbox row and effect in **one** transaction. Inbox first in its own transaction loses the event on a crash.
- If the effect is a remote call, the inbox cannot protect it. Pass the event ID on as an idempotency key.
- Zero rows updated has two meanings: older event, or shipment not there yet. Distinguish them: for an unknown shipment, fail and let the retry come, or store a stub.
- Keep inbox rows longer than the sender may repeat; then delete in batches.

## Order

Do not rely on it, even when the broker offers it. A retry breaks it, so do two consumers. Options, cheapest first:

1. Carry the full state and a version; ignore older versions.
2. Treat the event as "something changed" and fetch the current state from the source.
3. Partition or session key per entity, with one consumer per partition. A poison message then blocks its whole partition: decide what happens to it.

## Acknowledge

Acknowledge after the commit, never before. Lock or visibility time must be longer than the slowest handling, or a second consumer gets the message while the first still works. Extend it for long work, or split the work.

## Failures

| Kind | Example | Reaction |
|---|---|---|
| temporary | timeout, deadlock, 503 | retry with growing delay and jitter |
| permanent | unknown type, invalid content | dead letter at once; ten retries change nothing |
| not yet | parent not arrived | delayed retry with a limit |
| our bug | `NullReferenceException` | dead letter, fix, replay |

A dead-letter queue nobody reads is a slow form of deletion. It needs an alert, the reason next to the message, and a tested way to replay. Replaying works only if handlers are idempotent.

Retrying at once inside the handler while holding the message blocks the others. Two quick attempts, then put it back with a delay.

## Speed

- **Prefetch and concurrency:** more consumers move the bottleneck to the database. Raise step by step and watch it.
- **Backlog:** after an outage the newest messages may matter more than the old ones. Move old messages to a side queue and work on fresh ones first, or expire what is useless by now. One noisy customer must not hold up the rest: limit the share per tenant ([queue backlogs](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/)).
- A queue smooths peaks. It does not help when the average input is higher than the average output; it only delays the moment you notice and makes the fall deeper. Decide what gives way: refuse input or drop work ([Hebert](https://ferd.ca/queues-don-t-fix-overload.html)).

## Message contracts

- Name the fact in the past tense (`order.placed`), not the command to the receiver.
- Envelope: message ID, type, version, time, tenant, `traceparent`. Content: IDs plus what receivers need so that they do not all call back.
- Same rules as for APIs: add optional fields only; receivers ignore unknown ones. A breaking change is a new type, sent beside the old one for a while.
- Do not serialise the entity or a .NET type name into the message. Renaming a class must not break a receiver. Deserialising into a type named by the message is also a security hole.
- Time is the time of the event, not of the sending.

## Broker choices that surprise

| Assumption | Reality |
|---|---|
| "The broker guarantees exactly once" | between broker and your database it does not |
| "Published means stored" | RabbitMQ needs publisher confirms, durable queues and persistent messages |
| "Kafka is a queue" | it is a log: offsets commit per partition, and one slow message holds back those behind it |
| "Redis pub/sub is a queue" | a disconnected subscriber misses messages; Streams keep them |
| "Service Bus deletes after delivery" | only in receive-and-delete mode, which loses messages on a crash |

These follow from each product's design; check the details in its documentation for your version. The pattern: [Idempotent Receiver](https://www.enterpriseintegrationpatterns.com/patterns/messaging/IdempotentReceiver.html).
