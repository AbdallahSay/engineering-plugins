# .NET 10 and 11: differences that matter in server code

Checked in December 2026. .NET 8 and 9 have been out of support since 2026-11-10. .NET 10 is LTS and .NET 11 is STS; both are supported until 2028-11-14 ([policy](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core)). For anything newer than this page, read the [breaking changes](https://learn.microsoft.com/en-us/dotnet/core/compatibility/breaking-changes) first.

## Replaced

| Old | Now |
|---|---|
| `WithOpenApi()` | metadata methods, or operation transformers of `AddOpenApi()` |
| Swashbuckle in the template | built-in `AddOpenApi()` + `MapOpenApi()` |
| `KnownNetworks`, `HttpOverrides.IPNetwork` | `KnownIPNetworks`, `System.Net.IPNetwork` |
| `WebHostBuilder`, `IWebHost` | `WebApplication.CreateBuilder` |
| `IActionContextAccessor` | `IHttpContextAccessor` and endpoint metadata |
| `UseConcurrencyLimiter` (removed in 11) | rate limiter with `AddConcurrencyLimiter` |
| `Microsoft.Extensions.Http.Polly`, `AddPolicyHandler` | `Microsoft.Extensions.Http.Resilience` |
| Polly 7 `Policy.Handle<>()` | Polly 8 `ResiliencePipelineBuilder` |
| FluentValidation.AspNetCore | validators called explicitly |
| `DateTime.UtcNow` in logic | `TimeProvider` (testable) |
| `IDistributedCache` with hand-made locking | `HybridCache` |
| `lock (object)` | `System.Threading.Lock` (C# 13) |

## Behaviour that changed

| Topic | .NET 9 and earlier | .NET 10 | .NET 11 |
|---|---|---|---|
| Malformed JSON, Minimal API, Production | not measured | 400, empty body | 400 problem+json |
| The same in Development with `UseExceptionHandler` | not measured | 500 | 400 problem+json |
| `AddValidation()` and `internal` types | not available | skipped silently | validated |
| `BackgroundService.ExecuteAsync` before its first `await` | blocks start-up | runs in the background | same |
| Unhandled exception in a `BackgroundService` | host stops, exit code 0 | host stops, exit code 0 | `RunAsync` throws, non-zero exit |
| Exceptions handled by `IExceptionHandler` | logged by the middleware | not logged | not logged |
| Cookie authentication on API endpoints | redirect to login | 401/403 | 401/403 |
| Trace context `baggage` header | `Correlation-Context` | W3C `baggage` | same |
| OpenAPI document | 3.0 | 3.1 | 3.2 |
| HTTP server spans | by the instrumentation package | same | built-in attributes; update the package or see duplicates |
| Empty string in configuration | - | null values are kept | an empty value in a later source overrides an earlier one |

The rows on JSON, validation and exit codes were measured on 10.0.16 and 11.0.1 (the "9 and earlier" column comes from the documentation). The rest: [ASP.NET Core 10](https://learn.microsoft.com/en-us/aspnet/core/breaking-changes/10/overview), [.NET 10](https://learn.microsoft.com/en-us/dotnet/core/compatibility/10), [.NET 11](https://learn.microsoft.com/en-us/dotnet/core/compatibility/11).

**Consequence on .NET 10:** systemd `Restart=on-failure` and Docker `on-failure` do not restart a service whose worker crashed. Use `Restart=always`, or set `Environment.ExitCode = 1` when a worker ends unexpectedly.

## EF Core 11

- SQL Server compatibility level assumed is 160 unless configured. If your database runs at a lower level, set `UseCompatibilityLevel`, or some queries fail at run time.
- Microsoft.Data.SqlClient 7: check authentication packages after the upgrade.
- `Migrate()` throws when it finds no migrations, which exposes a wrong migrations assembly.

## Upgrade procedure

1. Update the SDK in `global.json`, target framework and all `Microsoft.*` packages together. Mixed majors give `NU1510`, `NU1605` or a missing method at run time.
2. Build and read every new warning. They list next year's breakage.
3. Run the tests in Production mode, the wiring script and the OpenAPI comparison.
4. Compare one real log line, one trace and one error body from before and after.
5. Deploy to one instance first; know how to go back. A database migration that the old version cannot read removes that option.
