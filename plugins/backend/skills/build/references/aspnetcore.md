# ASP.NET Core: what the compiler does not tell you

## Pipeline order

```csharp
app.UseForwardedHeaders();     // only behind a known proxy; before anything that reads scheme, host or IP
app.UseExceptionHandler();     // needs AddProblemDetails()
app.UseStatusCodePages();      // gives bodyless 4xx answers a body
app.UseHsts();                 // not in Development
app.UseHttpsRedirection();
app.UseRouting();              // explicit only when something must run right after it
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();          // after routing, or endpoint policies are not seen
app.UseRequestTimeouts();
app.UseOutputCache();          // after CORS and authorization
app.MapGroup("/api")…
```

- Place the rate limiter before authentication if anonymous floods must not reach the user store, and after it if limits are per user. Two limiters are possible.
- `WebApplication` adds routing, authentication and authorization by itself when you do not call them, at fixed places. Print or test the behaviour if order matters to security.
- The limiter rejects with 503 by default. Set `RejectionStatusCode = 429` and send `Retry-After`.
- Request timeouts only cancel `HttpContext.RequestAborted`. Code that ignores the token runs on. They are off while a debugger is attached.
- Never trust `X-Forwarded-*` from everyone. List the proxies in `KnownProxies` or `KnownIPNetworks`.

[Middleware](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/), [rate limiting](https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit), [timeouts](https://learn.microsoft.com/en-us/aspnet/core/performance/timeouts).

## Lifetimes

| Service | Rule |
|---|---|
| `DbContext`, unit of work, current user | scoped |
| Client from `AddHttpClient<T>` | transient; captured by a singleton it never sees DNS changes |
| `IOptionsSnapshot<T>` | scoped; in a singleton use `IOptionsMonitor<T>` |
| Cache, `TimeProvider`, clients that document thread safety | singleton |
| Hosted service | singleton; `CreateAsyncScope()` per unit of work |

- Switch on `ValidateScopes` and `ValidateOnBuild` in every environment. By default only Development checks. Registrations through a factory lambda are not checked at build.
- `CreateScope()` with a service that is only `IAsyncDisposable` throws on dispose. Use `CreateAsyncScope()`.
- Handlers of `IHttpClientFactory` live in their own scope, not the request's. Pass per-request values through the request message or `IHttpContextAccessor`.
- `HttpContext` is not thread-safe and is gone when the request ends. Copy the values you need.

## Endpoints

```csharp
var orders = app.MapGroup("/orders").RequireAuthorization("Orders");

orders.MapGet("/{id:guid}", async Task<Results<Ok<OrderDto>, NotFound>> (Guid id, AppDb db, CancellationToken ct) =>
    await db.Orders.Where(o => o.Id == id)
        .Select(o => new OrderDto(o.Id, o.Sku, o.Quantity))
        .FirstOrDefaultAsync(ct) is { } order ? TypedResults.Ok(order) : TypedResults.NotFound());
```

- Typed results document themselves in OpenAPI and are checked by the compiler. `Results.Ok(x)` returns `IResult` and documents nothing.
- Set `RequireAuthorization` as the fallback policy and open single endpoints with `AllowAnonymous`; a new endpoint is then closed by default.
- `[AsParameters]` for more than three query values.
- Uploads: the default body limit is about 28.6 MB (30,000,000 bytes) in Kestrel, and proxies have their own. Raise it per endpoint. Stream large files; `IFormFile` buffers to memory and then disk.
- A disconnected client cancels the token. That is not an error; do not log it as one.

## JSON

| Default | Consequence |
|---|---|
| Names camelCase, reading ignores case | fine |
| Enums as numbers | inserting a member changes the meaning for clients; use `JsonStringEnumConverter` |
| Unknown fields ignored | typing errors go unnoticed |
| `DateTime` with kind `Unspecified` has no offset | browsers read it as local time; use `DateTimeOffset` or UTC |
| `long` as a number | JavaScript loses digits above 2^53 - 1; send IDs as strings |
| `decimal` as a number | fine in .NET, a double in JavaScript; send money as a string or minor units |

## Hosting

- Kestrel answers slowly by design when a client sends slowly (`MinRequestBodyDataRate`); a `BadHttpRequestException` in the log is often that, not a bug.
- Response compression belongs to the proxy if there is one. Over HTTPS, do not compress pages that mix secrets with user input (BREACH).
- A long request (over about 30 s) will be cut by some proxy. Answer 202 with a status URL and do the work in a job.
