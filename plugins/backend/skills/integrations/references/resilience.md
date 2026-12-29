# Resilience: numbers and decisions

## Timeouts

- **Attempt:** decide which share of good calls you accept to cut off, for example 0.1%, and take that percentile of the measured duration (p99.9) plus network reserve and the first connection ([Amazon's method](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)). Without measurements start at 3 to 5 s and correct it (judgement). If your users give up earlier, their patience is the limit ([Newman](https://www.infoq.com/presentations/distributed-systems-resiliency/)).
- **Total:** what your caller accepts. It must hold all attempts and pauses, and be shorter than the limit of whoever calls you. Limits shrink from outside to inside; otherwise you work for someone who has already left.
- When a user is waiting, plan for 2 to 3 s; anything longer needs a job and a status (judgement).

## Retries

| Retry | Do not |
|---|---|
| connection failed before sending | 400, 401, 403, 404, 422 |
| 408, 429, 502, 503, 504 | 500 on a write without idempotency key |
| timeout on a read | timeout on a write without a key |

- 1 or 2 retries inside a request; more only in a job.
- Exponential pause with jitter. Without jitter all clients return at the same second.
- Respect `Retry-After`. If it exceeds your total, give up now.
- **One layer.** Three attempts at each of three levels are 27 calls.
- Retries raise the load exactly when the other side is weak. Give them a budget, for example 10% of the calls.

## Defaults of `AddStandardResilienceHandler`

| Part | Default |
|---|---|
| total timeout | 30 s |
| retries | 3, exponential with jitter, 2 s base; every HTTP method; honours `Retry-After` |
| circuit breaker | opens at 10% failures, at least 100 calls in 30 s; open for 5 s |
| attempt timeout | 10 s |
| concurrency limit | 1,000 |

Consequences: with little traffic the breaker never opens, because 100 calls in 30 s are not reached. A `POST` is repeated unless you call `DisableForUnsafeHttpMethods()` (measured: 4 calls). `SamplingDuration` must be at least twice the attempt timeout, or the app fails at start. [Documented](https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience).

## Circuit breaker

Helps when many calls wait for a dead system and hold threads or connections. Useless with little traffic. While it is open, the caller needs an immediate, honest answer. Its state is per process, so instances disagree; that is acceptable. One breaker per provider host, not one for all.

Experts disagree here. Many libraries recommend a breaker by default; Amazon warns that it adds a second mode that is hard to test and slows recovery, and prefers a token bucket that limits only the retries. What decides: use a breaker when the *waiting* hurts you (threads, connections); use a retry budget when your *repeats* hurt them.

## Limit the damage

- **Bulkhead:** at most N calls at once to one provider (for example 20). When it is slow, only this feature suffers, not the whole server.
- **Their rate limit:** a local limiter slightly below it, divided by the number of instances, or one worker that sends.
- **Load shedding at home:** answer 503 early rather than queue without end.

## Fallbacks

A fallback runs rarely, so its bugs wait for the worst day. Amazon describes one that sent all servers to the database when the cache failed and turned a partial fault into a full outage ([article](https://aws.amazon.com/builders-library/avoiding-fallback-in-distributed-systems/)). Make the normal path sturdier first; if you need a fallback, use it regularly.

| Fallback | Acceptable when |
|---|---|
| older cached value | its age is shown or harmless |
| feature hidden | the screen says so |
| second provider | tested every week; an untested fallback is a second failure |
| default value | almost never: a default price or "in stock" is a lie |
| later by job | the user is told "we will send it" |

## Unknown outcome

A write timed out. Three honest ways on:

1. Repeat with the **same** idempotency key.
2. Ask for the state by your own reference, which you stored before the call.
3. Mark as "unclear" and let a job settle it by comparing lists.

For this, store your intention and reference before calling. That is why the order is always: save, call, save.

## Hedging, bulk, streaming

- Hedging (a second request when the first is slow) only for reads, only with capacity to spare.
- Bulk endpoints: read the result per item. A 200 can contain failures.
- For streams, limit the time between pieces, not only the total.

## See it in numbers

Per provider: calls, failures by kind, p95 duration, retries, breaker state. .NET emits `http.client.request.duration` and resilience metrics by itself; you only need to export them. Alert on what the user notices, not on single failures.

## When less is more

An admin tool that calls an API ten times a day needs a timeout, one retry for reads and a clear error message. No breaker, no hedging, no fallback provider.

Further reading: [Polly documentation](https://www.pollydocs.org/), [Release It!](https://pragprog.com/titles/mnee2/release-it-second-edition/) for the reasons behind the patterns.
