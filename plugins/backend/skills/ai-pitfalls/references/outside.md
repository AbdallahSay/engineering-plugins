# Outgoing calls, caching, contracts, operations

### BE-33 Call without a timeout, client per call
**Writes** `new HttpClient()` per request, `fetch(url)`, `requests.get(url)`, `http.Get(url)`. **Looks right** because providers usually answer. **Breaks** when one hangs: `requests` and Go's default client wait for ever, .NET waits 100 seconds, and your threads or memory go with them. A client per call also exhausts sockets.
**Detect** `HTTPCLIENT_PER_CALL`, `FETCH_WITHOUT_TIMEOUT`, `REQUEST_WITHOUT_TIMEOUT`, `GO_DEFAULT_CLIENT`.
**Instead** one configured client per provider with an attempt and a total limit: `../integrations/references/http-clients.md`.
**Control (2)** script; and (3) "A provider that never answers". [Documented](https://learn.microsoft.com/en-us/dotnet/fundamentals/networking/http/httpclient-guidelines).

### BE-34 Retrying what must not be repeated
**Writes** `AddStandardResilienceHandler()` and is done. **Looks right** because it is the recommended line. **Breaks**: it retries every method. Measured, one `POST` answered with 500 was sent four times. Retries in client, service and gateway multiply.
**Detect** every retry in the path; for each, ask whether a second execution is harmless.
**Instead** `options.Retry.DisableForUnsafeHttpMethods()`, or an idempotency key the provider honours. Retry in one layer.
**Control (3)** count the calls a stub receives when it answers 500 to a `POST`. [Documented](https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience) and measured.

### BE-35 Message or webhook handled as if it came once, in order
**Writes** a handler that applies each event. **Looks right** with a test event. **Breaks**: senders repeat, and "paid" can arrive before "created".
**Detect** send the same event twice, then two events in the wrong order.
**Instead** store the event ID under a unique constraint in the transaction of the effect; compare versions or fetch the current state from the source.
**Control (1)** unique constraint; (3) both tests above. Judgement; senders document it.

### BE-36 Cache key that forgets who is asking
**Writes** `$"menu:{id}"` for data that differs by tenant, language, role or currency. **Looks right** with one tenant and one language. **Breaks** as a data leak or as English text for Arabic readers.
**Detect** list every input of the cached function, including ambient ones (current user, culture, feature flags). Each is in the key or proven irrelevant.
**Instead** build keys in one function that requires the tenant as a parameter.
**Control (1)** that signature; (3) "Cached values do not cross tenants". Measured.

### BE-37 Cached for ever, or cached wrong
**Writes** a cache with no answer to "what changes this?". **Looks right** because reads are fast. **Breaks** as edits that do not show, as a cached "not found" after the item is created, and on several servers as answers that alternate: `HybridCache` removal by key or tag does not reach the memory of other servers.
**Detect** for each cached value name the writers and the longest stale time the owner accepts.
**Instead** short local lifetime, invalidation after commit, no caching of failures: `../caching/references/design.md`.
**Control (3)** change, then read through the public endpoint. [Documented](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/hybrid).

### BE-38 Shared response that contains private data
**Writes** `Cache-Control: public` or `.CacheOutput()` on a response that varies by user or cookie. **Looks right** in one browser. **Breaks** as one customer's page shown to another, from a CDN you cannot recall.
**Detect** request with two accounts and compare; look at `Vary`, `Set-Cookie`, `Cache-Control`.
**Instead** `private, no-store` by default; mark public responses one by one.
**Control (3)** two accounts, one URL, different bodies. ASP.NET Core's default policy refuses authenticated requests; a custom policy removes that protection. [Documented](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/output).

### BE-39 State that only grows, in memory
**Writes** `static ConcurrentDictionary` as a cache or session store. **Looks right** on one machine for one day. **Breaks**: memory grows until the restart, and each instance knows different things.
**Detect** `STATIC_STATE`.
**Instead** a cache with size and age limits, or the database.
**Control (2)** script.

### BE-40 A list without an end
**Writes** `return await db.Orders.ToListAsync()`. **Looks right** with 20 test rows. **Breaks** when one tenant has 200,000. Adding paging later is a breaking change.
**Detect** `LIST_WITHOUT_LIMIT`.
**Instead** a server-side maximum and a stable order from the first version.
**Control (2)** script; (3) seed more rows than the limit and count the reply.

### BE-41 Contract broken by a refactoring
**Writes** a renamed property, `long` instead of `string`, a new required field. **Looks right** because server and own frontend change together. **Breaks** mobile apps, integrations and any browser tab opened before the deployment.
**Detect** `openapi-diff.mjs` between the released and the new document.
**Instead** add, deprecate, remove later: `../build/references/api-contract.md`.
**Control (2)** the script in CI with the released document stored in the repository.

### BE-42 Server time, server culture
**Writes** `DateTime.Now`, `datetime.utcnow()`, `decimal.Parse(text)`. **Looks right** on a machine in the same time zone. **Breaks** in a UTC container, around daylight saving, and when the culture swaps the decimal separator.
**Detect** `LOCAL_TIME`, `NAIVE_TIME`; analyzers `CA1305`, `DTZ005` (Ruff). Run tests with another `TZ`.
**Instead** instants in UTC with offset, `TimeProvider`, `InvariantCulture` for data. "Closes at 22:00" is a local time plus a zone name, not an instant.
**Control (2)** script and analyzers.

### BE-43 Logs that cannot be searched
**Writes** `log.LogInformation($"order {id}")`. **Looks right** when read by a person. **Breaks** the search by order; and measured, interpolated text that contains braces makes the logger throw when arguments follow.
**Detect** `LOG_TEMPLATE`; analyzer `CA2254`.
**Instead** `log.LogInformation("Order {OrderId} placed", id)`.
**Control (2)** `CA2254` as an error.

### BE-44 Private data in logs, endless labels in metrics
**Writes** the whole request body into a log, or the user ID as a metric label. **Looks right** as "more observability". **Breaks** privacy law and the bill: each label value is a new time series.
**Detect** read one hour of real logs as a stranger would; list distinct values per label.
**Instead** log identifiers, not contents; labels only from small fixed sets.
**Control (4)** by review: whether a field is personal is a fact about the business. `Microsoft.Extensions.Compliance` can redact fields once somebody has classified them.

### BE-45 Health check that causes the outage
**Writes** one `/health` that queries the database, used for liveness. **Looks right** as thorough. **Breaks** when the database is slow: every instance is restarted at once.
**Detect** stop the database locally: does the process get killed?
**Instead** liveness says "the process answers"; readiness checks what this instance needs.
**Control (3)** database unavailable: live is 200, ready is 503. [Documented](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/health-checks).

### BE-46 Raising the limit that complained
**Writes** `Max Pool Size=500`, a longer timeout, more memory. **Looks right** because the error stops. **Breaks** later and bigger: the leak or the slow query is still there, now with more victims. Longer waits and more retries can also keep an overload alive after its trigger has gone.
**Detect** the change has no measurement of who holds the resource.
**Instead** find the holder first: `../diagnose/references/latency.md`.
**Control (4)** by review: a limit that is truly too low looks the same in a diff.

### BE-47 Optimised without measuring
**Writes** pooling, caching or parallelism "for performance", and claims a percentage. **Looks right** because the technique is known. **Breaks** correctness for no gain, elsewhere than the bottleneck.
**Detect** no before-and-after numbers from the same load.
**Instead** `../diagnose/references/performance-work.md`.
**Control (4)** by review of the numbers. A load test in CI guards only the paths it runs.
