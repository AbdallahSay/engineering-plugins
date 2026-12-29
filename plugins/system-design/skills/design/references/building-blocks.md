# Building blocks

Add one of these only when a requirement fails without it. Each row carries its bill.

| Block | Add it when | You now also own |
| --- | --- | --- |
| Load balancer, 2+ instances | Availability above one machine | Stateless app, health checks, draining |
| Cache | Measured read load or latency problem | Staleness, invalidation, stampedes, cold start |
| CDN | Static or public content, distant users | Purging, cache keys, private-content leaks |
| Queue | Slow, spiky or external work | Duplicates, ordering, dead letters, lag |
| Event log | Several consumers, replay needed | Partitions, schema versions, consumer offsets |
| Read replica | Reads exceed one node | Replication lag |
| Search index | Text or faceted search | Sync, rebuilds, eventual results |
| API gateway or BFF | Many clients or services | Another hop, another failure point |
| Microservices | Teams blocked by each other, different scaling or isolation | Network failures, sagas, versioned contracts, tracing, platform team |
| Second region | Region loss is unacceptable, or legal | Conflicts or failover, double cost, drills |

## Cache

- Cache-aside with a TTL is the default. Delete the key on write; don't update it.
- **Stampede**: single-flight per key, add random jitter to TTLs, refresh early for hot keys.
- **Penetration**: cache "not found" briefly.
- Include tenant and permissions in the key, or you will serve one customer's data to another.
- Ask: if the cache is empty, does the database survive? If not, the cache is a hard dependency; treat it as one.

## Queues and events

- Delivery is at least once in practice. Consumers must be idempotent: record the message ID in the same transaction as the effect.
- Publish with a transactional outbox. "Save, then publish" loses messages on a crash between the two.
- Order holds only within a partition or key. Choose the key to match what must be ordered.
- Retry with backoff, then dead-letter. A dead-letter queue nobody watches is a deletion queue; alert on it and have a replay tool.
- Alert on the age of the oldest message, not just depth.
- **Command** (do this, one owner) vs **event** (this happened, any number of listeners). Don't disguise one as the other.

## Real-time to clients

Polling is fine at low frequency. Server-sent events for one-way updates. WebSockets for two-way. All of them need reconnection, resume and a plan for losing an instance holding thousands of connections.

## Work across services

| | Use when | Watch |
| --- | --- | --- |
| One local transaction | Data can live together | Best option; redraw the boundary to get it |
| Orchestrated saga | Several steps, visible state, compensation | Orchestrator is a state machine; persist it |
| Choreographed saga | Two or three simple reactions | Flow becomes invisible as it grows |
| Two-phase commit | Rarely | Blocks when the coordinator fails |

Order saga steps: compensatable first, then the one that can't be undone, then retryable ones. Other users see intermediate states, so name them (`PENDING`).

## CQRS and event sourcing

CQRS (separate read model) pays when read and write shapes differ a lot. Event sourcing pays when history is the product: ledgers, audit. Both are per-module choices, never a whole-system style.

## Locks

Prefer a database constraint or a conditional update. A distributed lock can expire while its holder is paused, so if correctness depends on it, the protected resource must check a fencing token.

## Rate limiting

Token bucket per user, key or tenant, returning 429 with `Retry-After`. Separately, shed load when overloaded: reject cheap and early, and keep critical traffic.
