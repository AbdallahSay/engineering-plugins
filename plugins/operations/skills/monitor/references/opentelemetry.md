# Logs, metrics and traces with OpenTelemetry

OpenTelemetry is a common way to *produce and send* this data. It stores nothing and alerts nobody; you still need a place that does. It is worth it when you have to follow one request through proxy, server rendering, API and database, or want to change the storing service without touching the program.

## Order for a small team
1. Structured logs to standard output, collected by journald or Docker.
2. Metrics that the runtime already offers.
3. Traces, once a slow request cannot be explained.

Stop where your questions are answered.

## Logs
One line per event, as JSON, with time in UTC, level, message template, version, environment, trace ID, and customer *ID* rather than name. Not: passwords, tokens, cookies, full request bodies, card data. Decide how long to keep them: long enough for the oldest fault you want to explain, short enough for the promise you made about personal data.

Levels: error means that somebody should look. If nobody ever does, it is a warning.

Logs in the container or on a dead server are lost. Send them away, or accept in writing that they may be.

## .NET
```csharp
builder.Services.AddOpenTelemetry()
    .WithTracing(t => t.AddAspNetCoreInstrumentation().AddHttpClientInstrumentation())
    .WithMetrics(m => m.AddAspNetCoreInstrumentation().AddRuntimeInstrumentation())
    .UseOtlpExporter();
```
Packages: `OpenTelemetry.Extensions.Hosting`, the instrumentation packages named by those methods, and `OpenTelemetry.Exporter.OpenTelemetryProtocol`. Check the names and versions against [Microsoft's guide](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel) for your runtime; some instrumentation packages stay in preview for years.

Settings come from standard variables, so the same package fits each environment ([list](https://opentelemetry.io/docs/languages/sdk-configuration/general/)):
```
OTEL_SERVICE_NAME=shop-api
OTEL_RESOURCE_ATTRIBUTES=service.version=1a2b3c4,deployment.environment.name=production
OTEL_EXPORTER_OTLP_ENDPOINT=http://127.0.0.1:4317
OTEL_TRACES_SAMPLER=parentbased_traceidratio
OTEL_TRACES_SAMPLER_ARG=0.1
```
The default sampler keeps everything. With little traffic that is right: keep all, you need each one. Lower it when volume costs money. The project's own advice is that sampling helps from high volumes and hardly at tens of small traces a second ([sampling](https://opentelemetry.io/docs/concepts/sampling/)).

Without a service name the data lands under "unknown_service", where nobody finds it.

## Node
The SDK must load before the program (`node --import ./telemetry.mjs server.mjs`), or libraries loaded earlier are not covered. Browser telemetry sends visitors' data and needs its own decision with `app-security`.

## With or without a collector
Sending directly is fine for a start and small systems; the project says so itself, and recommends a collector beside the service in general, for retries, batching and removal of sensitive fields ([collector](https://opentelemetry.io/docs/collector/)). On a small server: give it a memory limit and bind it to loopback. Its receivers have no sign-in by default.

## The program must not suffer
If the receiver is away, data is dropped and the program goes on. Test it: point to a closed port in test and send requests. Also look at start and stop: an exporter that flushes at the end needs time inside the stop limit.

## Cost
Charged by volume, number of series, or both. The usual accident is a metric label with unlimited values (user ID, full address). Labels: route *template*, method, status. IDs belong in traces and logs. Set a daily limit in the storing service, and an alert before it.

## Questions it should answer
- Which version, which route, since when, for how many?
- Is it slow in the program, in the database, or in an outside call?
- What did this one user see at 14:05?

If a dashboard answers none, delete it. A good first page has requests, errors and slow answers per route with release marks, disk and memory beneath.

Finding the fault inside the program is the work of `backend`; this page makes the clues available.
