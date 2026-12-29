# Async, background work, lifetimes

### BE-25 Blocking a thread that serves requests
**Writes** `.Result`, `.Wait()`, `Thread.Sleep`, `scryptSync`, `time.sleep` in `async def`. **Looks right** because a single request is fast. **Breaks** under load: the thread pool starves and every endpoint becomes slow while the CPU idles. In Node and asyncio one call stops everybody.
**Detect** `SYNC_OVER_ASYNC`, `THREAD_SLEEP`, `BLOCKING_CRYPTO`, `SLEEP_IN_ASYNC`; at runtime a thread count that keeps climbing.
**Instead** async to the top; move real CPU work to a queue or worker thread.
**Control (2)** script; analyzers `VSTHRD002` and `MA0042`. [Documented](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/debug-threadpool-starvation).

### BE-26 Async code nobody awaits
**Writes** `async void`, `Parallel.ForEach(items, async …)`, `items.forEach(async …)`. **Looks right** because there is an `await` inside. **Breaks**: measured, `Parallel.ForEach` returned with 0 of 5 items done; an exception in `async void` ends the process.
**Detect** `ASYNC_VOID`, `ASYNC_LAMBDA_LOST`, `FOREACH_ASYNC`; compiler warning `CS4014`; ESLint `no-floating-promises` and `no-misused-promises`.
**Instead** `Parallel.ForEachAsync` with a limit, or a `for` loop with `await`.
**Control (2)** make `CS4014` an error. Measured.

### BE-27 Fire and forget
**Writes** `_ = Task.Run(() => SendEmail(…))` to answer faster. **Looks right** because the reply is quick. **Breaks**: the request's `DbContext` is already disposed, errors go nowhere, and every deployment loses what was running.
**Detect** `FIRE_AND_FORGET`, `TASK_NOT_KEPT`.
**Instead** if losing it is acceptable: a bounded channel and a worker. If not: a stored job or outbox row.
**Control (2)** script. Measured: `ObjectDisposedException`.

### BE-28 A timeout ends the worker for ever
**Writes** `catch (OperationCanceledException) { }` or `break` around a worker loop. **Looks right** as clean shutdown. **Breaks** on the first HTTP timeout, which is also a cancellation: measured, the loop stopped after one round although nobody asked it to.
**Detect** `LOOP_ENDS_ON_TIMEOUT`.
**Instead** `catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)`, and a second catch inside the loop that logs and goes on.
**Control (2)** script. Measured.

### BE-29 A worker that dies or doubles
**Writes** a timer loop without error handling, tested with one instance. **Looks right** for as long as nothing throws. **Breaks**: one exception stops the whole host, and on .NET 10 the process then exits with code 0, so "restart on failure" does nothing. With two instances each job runs twice.
**Detect** ask of every worker: what if it throws, if two run, if it dies halfway, and who notices when it stops?
**Instead** `../jobs/references/workers.md`: catch per round, claim work in the database, report the age of the oldest waiting item.
**Control (3)** throw in one round and assert that the next one works; run two dispatchers and count. Measured: 5 dispatchers, 200 messages, none twice.

### BE-30 Singleton that holds a request service
**Writes** a hosted service or singleton with `AppDbContext` in its constructor. **Looks right** because Development throws, someone adds a factory lambda, and the error goes away. **Breaks**: one context for the life of the process, with stale data, growing memory and concurrent use. Production does not check by default.
**Detect** `CAPTIVE_DEPENDENCY`, `SECOND_CONTAINER`.
**Instead** `IServiceScopeFactory.CreateAsyncScope()` per unit of work, or `IDbContextFactory`.
**Control (1)** `ValidateScopes` and `ValidateOnBuild` in all environments. Measured.

### BE-31 Cancellation ignored or misplaced
**Writes** queries without the token, or passes the token to the step after an irreversible effect. **Looks right** because it works. **Breaks** both ways: abandoned requests keep the database busy, or a user who leaves cancels the write that records a completed payment.
**Detect** `NO_TOKEN`; analyzer `CA2016` when a token is available.
**Instead** pass the token to reads and waits. After the point of no return use `CancellationToken.None`.
**Control (2)** `CA2016` as an error. Placement after an effect needs review: the code cannot say what is irreversible.

### BE-32 Queue without a limit, or that drops silently
**Writes** `Channel.CreateUnbounded`, or a bounded one with `DropOldest`. **Looks right** until the consumer is slower than the producer. **Breaks** as memory exhaustion, or as work that vanishes: measured, `TryWrite` returned true five times and two items arrived.
**Detect** `UNBOUNDED_QUEUE`, `DROPPING_QUEUE`.
**Instead** bounded with `Wait`, and an answer to "full": 503 with `Retry-After`, or store it. If dropping is right, count the drops with the `itemDropped` callback.
**Control (2)** script. Measured.
