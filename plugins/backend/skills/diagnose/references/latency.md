# Slow, hanging, timing out

## Thread pool starvation (.NET)

**Picture:** all endpoints slow at once, CPU low, better after a restart, worse in peaks. The thread count jumps to 2 to 3 times the cores, then climbs slowly, one or two per second.

```bash
dotnet-counters monitor -n MyApi --counters System.Runtime,Microsoft.AspNetCore.Hosting
```

Watch `dotnet.thread_pool.thread.count` (climbing) and `dotnet.thread_pool.queue.length` (above 0 for long). Then:

```bash
dotnet-stack report -n MyApi        # many threads with the same waiting frame: there it is
```

Causes: `.Result`, `.Wait()`, `GetAwaiter().GetResult()`, synchronous database calls, `lock` around slow work, `Thread.Sleep`. Run `scan-backend.mjs --only BE-25`. `ThreadPool.SetMinThreads` buys time during an incident; it is not the repair. [Guide](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/debug-threadpool-starvation).

**Node and asyncio:** the counterpart is a blocked loop. Even `/health/live` is slow. Take a CPU profile during the pause.

## Connection pool empty

**Picture:** `Timeout expired … obtaining a connection from the pool`, after exactly 15 s in SqlClient. The database itself is bored.

Who holds connections?

1. Never returned: connection, reader or context without `using`; a Node client without `release()`.
2. Held too long: HTTP call or user wait inside a transaction, streaming results slowly, `open-in-view` in Spring.
3. Many different connection strings, each with its own pool, for example one per tenant or integrated login per user.
4. Slow queries: each connection is busy longer. Look at the database first (`database` plugin).
5. Thread starvation that looks like this one.

The needed size is about *requests per second × seconds each holds a connection*. 100 requests/s holding 20 ms need 2. If that number is far below the pool size, a leak or a long hold is the cause, and a larger pool only delays the next outage. Remember instances × pool against the server's limit. [SqlClient pooling](https://learn.microsoft.com/en-us/sql/connect/ado-net/sql-server-connection-pooling).

## Outgoing calls

One slow provider makes everything slow when its calls hold threads, connections or memory. Look at `http.client.request.duration` per host, and `http.client.active_requests`. The time in the queue before sending (`http.client.request.time_in_queue`) shows a connection limit. DNS and TLS cost appear when a new client is made for each call.

## Locks

Low CPU, few threads active, stacks show the same `Monitor.Enter`, `SemaphoreSlim.WaitAsync` or `LazyInitializer`. `dotnet.monitor.lock_contentions` rises. Typical: one global semaphore around a token refresh or file; an async semaphore that was not released on an exception, so everything waits for ever. In the database: blocking and deadlocks, see `database`.

## One endpoint only

In order of frequency (judgement): number of queries grows with the rows (N+1) → missing index → too much data loaded or serialised → calls one after the other that could be combined → no paging. Compare the time in the query with the total time of the request before blaming the database.

**Slow only sometimes:** first request after a pause (application pool, cold container, JIT), cache expiry, garbage collection, one large tenant, a different query plan for different parameters.

## 502, 503, 504, 499

| Code | Said by | Usually |
|---|---|---|
| 502 | proxy | the app closed or refused the connection: crashed, restarting, keep-alive shorter than the proxy's |
| 503 | proxy or app | no healthy instance; or our rate limiter with its default status |
| 504 | proxy | the app did not answer in time: the app's own work continues, so a repeat doubles it |
| 499 (nginx) | proxy | the client left first |

Read the log of the proxy and of the app for the same request ID. If the app has no line, the request never arrived.

## After a deployment

- Were both versions running against the new schema?
- Does the configuration exist on *that* machine? Compare key names, not values.
- Is the process really the new one? Compare the version it reports.
- Which clients still use the old contract?

## Overload that does not end

The trigger is over (a peak, a short network fault), but the system stays down. Something feeds it: retries that double the load, an empty cache, clients that gave up while the server still works for them, expensive error logging. The trigger is not the cause; the loop is ([metastable failures](https://sigops.org/s/conferences/hotos/2021/papers/hotos21-s11-bronson.pdf), [Google SRE](https://sre.google/sre-book/addressing-cascading-failures/)).

1. Cut the load hard: refuse part of the traffic, stop background jobs, switch retries off.
2. More instances help only if the bottleneck is not the shared database.
3. If health checks kill overloaded instances, pause that automation.
4. Let traffic back in steps.
5. Afterwards: limit retries, limit queue length, refuse early, drop work whose caller has gone.

## Deadlock in async code

ASP.NET Core has no synchronisation context, so the classic `.Result` deadlock ([Cleary](https://blog.stephencleary.com/2012/07/dont-block-on-async-code.html)) does not occur there; starvation does. In WPF, old ASP.NET and some test runners it does. In a hang: `dotnet-dump collect`, then `dumpasync` lists waiting async methods, and `syncblk` shows held locks.
