# Performance work

## Before touching code

1. **Target:** "p95 of the order list under 300 ms with 50 requests/s and 100,000 orders". Without a target you never finish.
2. **Realistic data.** With 20 rows every query is fast. Generate volume including one very large tenant.
3. **Production build**, production settings, no debugger, logging as in production.
4. **Baseline**, three runs. If they differ by more than about 10%, first find out why.

## Load test

Tools: k6, NBomber, wrk, oha, bombardier. Only against systems you own, and tell whoever runs them. Never against production or a provider's sandbox without permission.

- Fixed **arrival rate** (requests per second), not only a fixed number of virtual users. With fixed users a slow server receives fewer requests and looks better than it is. This error, coordinated omission, is common in tools: check that yours measures from the *planned* start of each request ([explanation](https://www.scylladb.com/2021/04/22/on-coordinated-omission/)).
- Warm up for a minute, measure for several.
- The load generator must not share the machine with the server, or you measure both.
- Report p50, p95, p99, error rate, throughput, plus CPU, thread queue and database time. An average hides the pain, and percentiles of several machines cannot be averaged ([why](https://bravenewgeek.com/everything-you-know-about-latency-is-wrong/)). Fast errors improve the average.
- Raise the rate until something bends. Note *what* bends first: that is the bottleneck. Everything else is irrelevant today.

Micro-benchmarks (BenchmarkDotNet) answer "which of these two functions", never "is the endpoint fast".

## What usually pays off, in order

| Step | Typical finding |
|---|---|
| 1. fewer database round trips | N+1, a query per row, `Include` where a projection is enough |
| 2. better queries | index, only needed columns, paging (`database`) |
| 3. less data on the wire | smaller responses, compression at the proxy, images in the right size |
| 4. not doing it in the request | mail, PDF, image processing: `jobs` |
| 5. calls side by side | independent outgoing calls with `Task.WhenAll`, each with its own context |
| 6. cache | when 1 to 5 are done: `caching` |
| 7. allocations, serialiser, pooling | only when a profile shows it |
| 8. more machines | when the code scales; it does not help a blocked database |

## Often recommended, rarely useful

| Advice | Reality |
|---|---|
| `ValueTask` everywhere | only when results are mostly ready at once; awaiting one twice is a bug |
| `ConfigureAwait(false)` in ASP.NET Core code | no effect there; useful in libraries for others |
| `AsNoTracking` on projections | projections are not tracked anyway |
| compiled queries | microseconds; matter only at very high rates |
| `Task.Run` in a request handler | moves work from one pool thread to another and adds cost |
| `AddDbContextPool` | small gain; brings state-leak risk |
| source-generated JSON | faster start, less CPU; noticeable with large payloads |
| Native AOT | fast start and little memory; many libraries, EF Core parts among them, are limited |
| microservices for speed | adds network to each call |

## Response streaming

`IAsyncEnumerable<T>` returned from an endpoint is written while it is read: constant memory for exports. The connection to the database stays open as long as the client reads, and an error in the middle cannot change the status any more. For large exports: job plus file.

## Parallelism

Speed-up ends at the slowest part and at the pool. Ten parallel queries per request × 50 requests are 500 connections. Limit with `Parallel.ForEachAsync(…, new() { MaxDegreeOfParallelism = 4 })`, and try 2, 4 and 8 under load, not alone.

## Reporting

State: load, data volume, machine, build, number of runs, before and after as p50/p95/p99, and what changed in the code. One change per measurement. If the gain is within the noise, remove the change: it costs readability for nothing.

Keep it: a small load test in CI with a generous limit catches the disaster (N+1 returns), not the 5%. Counting queries per request in an integration test is more reliable than time.

Background: [best practices](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/best-practices).
