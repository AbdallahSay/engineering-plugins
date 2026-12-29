# .NET notes

Apply only when the project is .NET. Check the project's own version and packages first.

- **Modular monolith**: a project or folder per module, `internal` by default, public contracts only, one `DbContext` and schema per module, architecture tests for the boundaries.
- **HTTP clients**: `IHttpClientFactory` with `Microsoft.Extensions.Http.Resilience`. The standard handler retries every method by default, so disable retries for unsafe methods unless the call carries an idempotency key.
- **EF Core**: `AsNoTracking` and projection for reads; `rowversion` or `xmin` concurrency tokens; catch unique violations for idempotency; `ExecuteUpdateAsync` with a condition for stock and counters. `EnableRetryOnFailure` requires wrapping manual transactions in the execution strategy, and the block must be safe to run twice.
- **Outbox**: MassTransit, Wolverine and NServiceBus provide one, or a table plus `BackgroundService` with row claiming (`FOR UPDATE SKIP LOCKED` in PostgreSQL, `WITH (UPDLOCK, READPAST)` in SQL Server). Check current licence terms before adopting a messaging library.
- **Background work**: `BackgroundService` for loops, Hangfire or Quartz for schedules. With several instances, make sure a job runs once. No fire-and-forget `Task.Run`.
- **Caching**: `HybridCache` gives stampede protection per instance.
- **Overload**: `AddRateLimiter`, bounded `Channel<T>`.
- **Errors**: `AddProblemDetails` and one exception handler.
- **Cancellation**: pass `CancellationToken` down, but not into the step after an external side effect. Recording a completed charge must not be cancelled because the browser closed.
- **Observability**: OpenTelemetry for ASP.NET Core, HttpClient and the database driver; separate liveness and readiness checks.
- **Money**: `decimal` or `long` minor units, never `double`; explicit precision in EF mappings.
