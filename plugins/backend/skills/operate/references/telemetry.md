# Logs, traces, metrics

## Which one

| Question | Signal |
|---|---|
| is something wrong, since when, how much? | metric |
| where does the time go in this request? | trace |
| what exactly happened? | log |

They meet through the trace ID: return it in error bodies, and every log line inside a request has it.

## OpenTelemetry in .NET

```csharp
builder.Services.AddOpenTelemetry()
    .ConfigureResource(r => r.AddService("orders-api", serviceVersion: version))
    .WithTracing(t => t
        .AddAspNetCoreInstrumentation(o => o.Filter = c => !c.Request.Path.StartsWithSegments("/health"))
        .AddHttpClientInstrumentation()
        .AddSource("Orders"))                     // without this line your own spans do not exist
    .WithMetrics(m => m
        .AddAspNetCoreInstrumentation().AddHttpClientInstrumentation()
        .AddMeter("System.Runtime").AddMeter("Orders"))
    .WithLogging()
    .UseOtlpExporter();                           // endpoint from OTEL_EXPORTER_OTLP_ENDPOINT
```

- Without an exporter everything is collected and thrown away. See one trace in the backend before you say it works.
- `StartActivity` returns null when nobody listens: `activity?.SetTag(…)`.
- On .NET 11, the framework sets the HTTP attributes itself. Update the instrumentation package with the framework, or attributes appear twice.
- Workers and queue consumers have no incoming request: start an activity per item and take the parent from the stored `traceparent`.
- Sampling: keep all errors and slow traces, a share of the rest. Deciding at the start of the trace cannot know that it will fail; a collector with tail sampling can.
- A down collector must not slow the application. The batch exporter drops data when its queue is full: so telemetry is not an audit log.

[.NET and OpenTelemetry](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel), [HTTP conventions](https://opentelemetry.io/docs/specs/semconv/http/http-metrics/).

## Logs

```csharp
log.LogInformation("Order {OrderId} placed for {TenantId} in {ElapsedMs} ms", id, tenantId, ms);
```

| Level | Means |
|---|---|
| Error | somebody must look; data or a user was affected |
| Warning | handled, but tells something if it becomes frequent |
| Information | a business fact, one or two lines per request |
| Debug | off in production |

- A 400 from a wrong input is not an error of the server. Error logs that are full of them hide the real one.
- Constant message text, values as named fields. Text built with `$"…"` cannot be grouped, and braces inside it can make the logger throw (measured).
- Exception as the first argument, once, where it is handled. "Log and rethrow" produces the same error four times.
- Scope for repeated fields: `using (log.BeginScope(new Dictionary<string, object> { ["TenantId"] = id }))`.
- `LoggerMessage` source generation in hot paths and for consistent texts.
- Local files need rotation and a size limit: a full disk stops the database too.

**Do not log:** passwords, tokens, cookies, `Authorization`, connection strings, whole bodies, card data, health data, exact addresses, full e-mail addresses and phone numbers unless there is a reason and a retention period. URLs can contain tokens: check query strings. EF Core's `EnableSensitiveDataLogging` stays off in production. User input may contain line breaks that forge lines in plain-text logs; structured output avoids this.

## Metrics

- Use the built-in ones first: request duration, active requests, runtime, HTTP client, connection pools. Add your own for business facts: orders placed, mails waiting, age of the oldest outbox row.
- **Labels only from small fixed sets:** route template, method, status class, provider. Never user, tenant (with thousands), address with IDs, or error text. Series multiply: 50 routes × 10 codes × 1,000 tenants are 500,000.
- Duration as a histogram. An average of percentiles over instances is meaningless; calculate from the buckets.
- Counter for "how many since", gauge for "how many now".

## Alerts

Start with four: share of failed requests, p95 latency of the important routes, age of the oldest waiting job, "no traffic at a time when there always is some". Add certificate expiry and disk space.

Each alert has a person, a first step, and has fired once in a test. An alert nobody acts on twice in a row is deleted or fixed. Check from outside too: a server cannot report that it is unreachable. Background: [monitoring distributed systems](https://sre.google/sre-book/monitoring-distributed-systems/), [RED method](https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/).
