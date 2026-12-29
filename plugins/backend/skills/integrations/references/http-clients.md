# HTTP clients

## .NET: one typed client

```csharp
public sealed class ShippingOptions
{
    public const string Section = "Shipping";
    [Required] public Uri BaseAddress { get; init; } = null!;
    [Required, MinLength(10)] public string ApiKey { get; init; } = "";
}

builder.Services.AddOptions<ShippingOptions>().BindConfiguration(ShippingOptions.Section)
    .ValidateDataAnnotations().ValidateOnStart();

builder.Services.AddHttpClient<ShippingClient>((sp, http) =>
{
    var o = sp.GetRequiredService<IOptions<ShippingOptions>>().Value;
    http.BaseAddress = o.BaseAddress;                    // must end with "/"
    http.DefaultRequestHeaders.Add("X-Api-Key", o.ApiKey);
})
.AddStandardResilienceHandler(o =>
{
    o.AttemptTimeout.Timeout = TimeSpan.FromSeconds(5);
    o.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(12);
    o.Retry.MaxRetryAttempts = 2;
    o.Retry.DisableForUnsafeHttpMethods();
});
```

```csharp
public enum QuoteFailure { Rejected, Unavailable }

public async Task<(Quote? Quote, QuoteFailure? Failure)> GetQuote(string city, CancellationToken ct)
{
    try
    {
        using var response = await http.GetAsync($"v1/quotes?city={Uri.EscapeDataString(city)}", ct);
        if (response.IsSuccessStatusCode)
        {
            var quote = await response.Content.ReadFromJsonAsync<Quote>(ct);
            return quote is null ? (null, QuoteFailure.Unavailable) : (quote, null);
        }
        log.LogWarning("Shipping quote failed with {StatusCode}", (int)response.StatusCode);
        var ours = response.StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.UnprocessableEntity;
        return (null, ours ? QuoteFailure.Rejected : QuoteFailure.Unavailable);
    }
    catch (Exception e) when (!ct.IsCancellationRequested
        && e is HttpRequestException or OperationCanceledException or JsonException or Polly.ExecutionRejectedException)
    {
        log.LogWarning(e, "Shipping quote unavailable");
        return (null, QuoteFailure.Unavailable);
    }
}
```

## Which exception means what

| Event | You catch |
|---|---|
| name not found, refused, TLS | `HttpRequestException` (see `HttpRequestError`) |
| `HttpClient.Timeout` | `TaskCanceledException` with an inner `TimeoutException` |
| resilience handler's timeout or open breaker | `Polly.ExecutionRejectedException`: **neither** of the two above (measured) |
| our caller went away | `OperationCanceledException`, and our token is cancelled |
| 4xx, 5xx | nothing, unless you call `EnsureSuccessStatusCode` |
| 200 with an HTML error page | `JsonException` |
| 204 with `ReadFromJsonAsync` | `JsonException` (measured) |

## Traps

- **Base address:** `https://h/api` with `v1/x` becomes `https://h/v1/x`. It needs the final slash, and the relative path must not start with one (measured).
- **`HttpClient.Timeout` together with the standard handler:** the handler sets it to infinite. Set the limits in the handler's options.
- **Two handlers:** calling `AddStandardResilienceHandler` twice, or in `ConfigureHttpClientDefaults` and again on the client, multiplies the retries.
- **Singleton holds a typed client:** its handler is never renewed and DNS changes go unseen. Inject the factory, or use one long-lived `HttpClient` with `SocketsHttpHandler { PooledConnectionLifetime = TimeSpan.FromMinutes(5) }`.
- **Cookies:** clients of the factory share handlers and so the cookie container. Set `UseCookies = false`, or users share sessions.
- **`DefaultRequestHeaders`** are for values that never change. A user's token belongs to the request message; the headers are not thread-safe while requests run.
- **Query strings:** `Uri.EscapeDataString` for each value, or `QueryHelpers`. `decimal` and dates with `InvariantCulture`.
- **Large replies:** `HttpCompletionOption.ResponseHeadersRead` and a stream; dispose the response. Set `MaxResponseContentBufferSize` for untrusted senders.
- **Redirects** are followed automatically. Switch them off when the address comes from a user.

[Guidelines](https://learn.microsoft.com/en-us/dotnet/fundamentals/networking/http/httpclient-guidelines), [factory](https://learn.microsoft.com/en-us/dotnet/core/extensions/httpclient-factory).

## Tokens for the provider

Cache the access token until shortly before it expires (a minute early), and let one caller refresh it: a `SemaphoreSlim` or `HybridCache`. On 401 refresh once and repeat once. A loop here locks the account.

## Generated clients

Good for large, stable, documented APIs. Generate from a stored copy of the document, not from the live address. Wrap the client all the same: their types should not spread through your code.

## In other stacks

Same shape: one configured client, an attempt limit and a total limit, one place that translates errors. Specific defaults: `../build/references/node.md` and `../build/references/python-go-java.md`.
