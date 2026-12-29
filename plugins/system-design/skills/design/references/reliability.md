# Reliability

## Failure walk

For every arrow in the diagram fill one row. This table finds more bugs than any other step.

| Call | Slow | Down | Duplicated | Done but reply lost | Detected by |
| --- | --- | --- | --- | --- | --- |
| Orders → Payment | 5 s timeout, stay `PENDING` | Queue and retry | Idempotency key | Query status before retry | Pending > 15 min alert |

"Reply lost" is the one people skip. **A timeout means unknown, not failed.**

## Tools

- **Timeout** on every remote call. Set it from the dependency's p99.9 and keep it shorter than the caller's own deadline. Many defaults are infinite or 100 s.
- **Retry** only transient errors, only idempotent operations, with exponential backoff, full jitter and a small cap. Retry at one layer only: three layers of three attempts is 27 calls.
- **Retry budget**: stop retrying when retries exceed about 10% of traffic, or a small outage becomes a big one.
- **Circuit breaker**: stop calling something that is clearly down. Decide what the user gets meanwhile.
- **Bulkhead**: separate pools per dependency, so one slow one can't take every thread.
- **Backpressure**: bounded queues. An unbounded queue turns overload into an outage later.
- **Load shedding**: reject early when saturated.
- **Graceful degradation**: list which features may disappear so that the core survives.
- **Static stability**: keep running on last known configuration when the control plane is gone.

## Idempotency

1. Client creates a key per *intent*, not per attempt.
2. Server inserts the key under a unique constraint, with a hash of the request, **before** the effect.
3. Same key, same request: return the stored result. Same key, different request: reject. Still running: 409, client retries. Running for longer than the request timeout: the owner died, so take over and resume the same work.
4. Store the result in the same transaction as the effect.

Check-then-insert is a race. Let the unique constraint decide.

## Metastable failure

Some outages continue after the trigger is gone, because retries or a cold cache keep the system overloaded. Ask of every design: after a two-minute outage, does it recover alone? Usual answers: retry budgets, load shedding, a cache that can be warmed, and a way to cut incoming traffic.

## Consistency vocabulary

- **CAP**: during a network partition choose consistency or availability. It says nothing about normal days.
- **PACELC**: and otherwise, choose latency or consistency. This is the daily trade-off.
- **Linearizable**: behaves like one copy. **Read your writes**: users see their own changes. **Eventual**: copies converge if writes stop.
- Choose per operation. Stock at checkout needs strong; the product page doesn't.

## Redundancy

- Remove single points of failure for the flows whose SLO needs it, not everywhere.
- N+1 means surviving the loss of one at peak, so size for that.
- Replication is not backup: it copies the mistake too. Keep backups in another account, and restore one on a schedule. An untested backup is a hope.
- Correlated failure beats redundancy: same deploy, same certificate, same configuration push. Roll out in stages.
