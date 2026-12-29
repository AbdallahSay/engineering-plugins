# Validation, status codes, errors

## Strict JSON first

Defaults accept almost anything. Measured on .NET 10 and 11 with `record Order(string Name, int Quantity, Status Status)`:

| Body | Default result |
|---|---|
| `{}` | `Name = null`, `Quantity = 0`, first enum value |
| `{"name":null}` | null in a non-nullable property |
| `{"status":99}` | an undefined enum value |
| `{"nmae":"x"}` | ignored |

```csharp
builder.Services.ConfigureHttpJsonOptions(o =>          // MVC: AddControllers().AddJsonOptions(...)
{
    o.SerializerOptions.RespectNullableAnnotations = true;
    o.SerializerOptions.RespectRequiredConstructorParameters = true;
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false));
});
```

Refusing unknown fields (`UnmappedMemberHandling.Disallow`) is right for internal APIs. For public ones it breaks clients that send a field you removed. On an existing API all of this is a breaking change: log what would be refused before you refuse it.

## Validation

- **.NET 10+ Minimal APIs:** `builder.Services.AddValidation()`; request types `public` on .NET 10. It is driven by a source generator and covers types in the project that calls it. A type it did not see is not validated, without an error, so keep one test per endpoint.
- **Controllers:** `[ApiController]` answers 400 by itself. Without it, check `ModelState`.
- **FluentValidation:** call the validator explicitly or from an endpoint filter. The package that hooked it into ASP.NET automatically is no longer maintained.
- **Limits:** a maximum length for every string and a maximum count for every collection. Without them the only limit is the request size.
- **Text in Arabic and other scripts:** do not limit names to `[A-Za-z]`. Lengths in .NET count UTF-16 units; `StringInfo` counts what a reader calls a character. Decide whether Arabic-Indic digits (٠-٩) are accepted in numbers and convert them before validating. `char.IsDigit` returns true for them, `int.Parse` does not accept them.
- **Three layers:** shape at the edge (400), rules in the use case (409 or 422), invariants in the database.

## Which status

| Situation | Status |
|---|---|
| malformed body, wrong type, failed field check | 400 |
| not signed in / not allowed | 401 / 403 |
| does not exist, or exists for another tenant | 404 |
| conflicts with the current state, duplicate, stale version | 409 (412 when the client sent `If-Match`) |
| well-formed but breaks a rule | 422, or 400 if the project uses only that |
| too many requests | 429 with `Retry-After` |
| a dependency failed / did not answer in time | 502 / 504, or 503 with `Retry-After` when we are the ones unavailable |
| our bug | 500 |
| accepted for later | 202 with a status URL |
| created | 201 with `Location` |

Pick one of 400 and 422 per project and keep it. Never 200 with an error inside.

## One central handler

```csharp
public sealed class UnhandledExceptionHandler(IProblemDetailsService problems, ILogger<UnhandledExceptionHandler> log) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception exception, CancellationToken ct)
    {
        var (status, title) = exception switch
        {
            BadHttpRequestException e => (e.StatusCode, "The request could not be read."),
            DbUpdateConcurrencyException => (409, "The record changed since you loaded it."),
            _ => (500, "Something went wrong."),
        };
        if (status >= 500) log.LogError(exception, "Unhandled exception");
        http.Response.StatusCode = status;
        return await problems.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = http,
            ProblemDetails = new ProblemDetails { Status = status, Title = title },
        });
    }
}

builder.Services.AddProblemDetails();                                   // without it UseExceptionHandler() throws at start
builder.Services.AddExceptionHandler<UnhandledExceptionHandler>();
builder.Services.Configure<RouteHandlerOptions>(o => o.ThrowOnBadRequest = true);  // same answer in every environment
app.UseExceptionHandler();                                              // without it the handler is never called
app.UseStatusCodePages();
```

- Since .NET 10, an exception your handler reports as handled is **no longer logged** by the middleware. Log it yourself, or set `SuppressDiagnosticsCallback = _ => false`. [Documented](https://learn.microsoft.com/en-us/aspnet/core/breaking-changes/10/exception-handler-diagnostics-suppressed).
- `ThrowOnBadRequest` is on only in Development by default, so malformed JSON is answered differently in Production. Setting it removes the difference.
- Once the response has started, no handler can change it. Streaming endpoints must validate before the first byte.

## Exceptions or results

Expected outcomes the caller must handle (not found, out of stock) are return values. Exceptions are for what this code cannot handle. Follow the project: two styles in one codebase are worse than either.

## Messages

`type` is a stable URI per kind of error, `title` a fixed short text, `errors` lists fields, `traceId` lets support find the log. Clients decide on `type` or an error code, never on text. Translate in the client, or by `Accept-Language` if the server owns the texts. Standard: [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html).
