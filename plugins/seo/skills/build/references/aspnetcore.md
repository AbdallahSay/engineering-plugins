# ASP.NET Core (checked with 10)

## Order that works

```csharp
app.UseForwardedHeaders();          // before anything that reads scheme or host
app.UseExceptionHandler("/error");
app.UseStatusCodePagesWithReExecute("/not-found");
app.UseRewriter(rules);             // one-hop canonical redirects
app.UseStaticFiles();
app.UseRouting();
app.UseOutputCache();
```

Configure `ForwardedHeadersOptions` with the known proxy. Trusting every sender lets a client choose the host. → `app-security`

## Status pages

| Call | Visitor gets | Search engine gets |
|---|---|---|
| `UseStatusCodePagesWithRedirects("/not-found")` | friendly page | 302, then 200: a soft 404 |
| `UseStatusCodePagesWithReExecute("/not-found")` | friendly page | 404 |

[Documentation](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/error-handling). The error endpoint must not set its own 200 result; a Razor page keeps the code, but `return Results.Ok(...)` overwrites it.

In an API plus SPA, `app.MapFallbackToFile("index.html")` gives **200 for every unknown address** whose last part has no dot. A missing `/sitemap.xml` is still 404, but `/old-page` is not. Limit the fallback to the private area and let public routes be rendered with a status:

```csharp
app.MapFallbackToFile("/admin/{**path}", "admin/index.html");
app.MapFallback(() => Results.NotFound());
```

## Redirects

| Method | Code |
|---|---|
| `Results.Redirect(url)` | 302 |
| `Results.Redirect(url, permanent: true)` | 301 |
| `RedirectPermanent(url)` in MVC | 301 |
| `UseHttpsRedirection()` | 307 unless configured |
| Rewriter `AddRedirect(regex, target)` | 302 |
| Rewriter `AddRedirectToHttpsPermanent()` | 301 |
| Rewriter `AddRedirectToWwwPermanent()` | 308 |

[URL rewriting](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/url-rewriting). Rules in sequence make chains. One rule that computes the final address:

```csharp
public sealed class CanonicalAddressRule(string scheme, string host) : IRule
{
    public void ApplyRule(RewriteContext context)
    {
        var request = context.HttpContext.Request;
        if (!HttpMethods.IsGet(request.Method) && !HttpMethods.IsHead(request.Method)) return;

        var path = request.Path.Value ?? "/";
        var wanted = path.StartsWith("/api/", StringComparison.OrdinalIgnoreCase) ? path : path.ToLowerInvariant();
        if (wanted.Length > 1) wanted = wanted.TrimEnd('/');
        if (wanted.Length == 0) wanted = "/";

        if (request.Scheme == scheme && request.Host.Value == host && path == wanted) return;

        var response = context.HttpContext.Response;
        response.StatusCode = StatusCodes.Status301MovedPermanently;
        response.Headers.Location = $"{scheme}://{host}{new PathString(wanted).ToUriComponent()}{request.QueryString}";
        context.Result = RuleResult.EndResponse;
    }
}
```

- Lower-casing is only safe when no address needs capitals (tokens, uploaded file names). Check first.
- `ToUriComponent()` encodes Arabic; a raw non-ASCII `Location` header throws.
- The host is fixed here. With tenants, compare with the tenant's verified main domain.
- Routing itself [ignores case](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/routing): `/Menu` and `/menu` both answer 200 without this rule. `LowercaseUrls = true` affects only the links that you generate.

## Output cache

`UseOutputCache` stores 200 responses to anonymous GET and HEAD without `Set-Cookie`, by full address including host and all query values. Consequences:

- `?utm_source=…` creates a new entry each time. Use `SetVaryByQuery("page")`.
- Language by cookie or header is **not** in the key. Put language in the path, or vary explicitly.
- Setting a cookie on a public page silently turns caching off.
- `Response.Cache` headers and a CDN in front follow other rules. [Output caching](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/output)

```csharp
builder.Services.AddOutputCache(o => o.AddPolicy("public-page", p => p
    .Expire(TimeSpan.FromMinutes(5))
    .SetVaryByHost(true)
    .SetVaryByQuery("page")
    .Tag("public")));
```

## robots.txt by environment

```csharp
app.MapGet("/robots.txt", (IOptions<SiteOptions> site) => Results.Text(
    site.Value.AllowIndexing
        ? $"User-agent: *\nDisallow: /admin/\n\nSitemap: {site.Value.PublicOrigin}/sitemap.xml\n"
        : "User-agent: *\nDisallow: /\n"));
```

Make `AllowIndexing` a required setting and test the production value, so that neither a staging block nor an open staging site ships by accident. If `wwwroot/robots.txt` also exists, middleware order decides which one is served: keep one. Staging still needs a login.

## JSON-LD in Razor

```cshtml
<script type="application/ld+json">@Html.Raw(JsonSerializer.Serialize(Model.Schema))</script>
```

The default `JsonSerializer` encoder escapes `<`, so this is safe. With `UnsafeRelaxedJsonEscaping` it is not: a name containing `</script>` runs code. Never write JSON by hand around `@Model.Name`.

## Integration test

```csharp
[Theory]
[InlineData("/menu/grills", HttpStatusCode.OK, null)]
[InlineData("/menu/no-such", HttpStatusCode.NotFound, null)]
[InlineData("/Menu/Grills/", HttpStatusCode.MovedPermanently, "https://www.example.com/menu/grills")]
public async Task Public_addresses_answer_correctly(string path, HttpStatusCode code, string? location)
{
    using var client = factory.CreateClient(new() { AllowAutoRedirect = false, BaseAddress = new("https://www.example.com") });
    using var response = await client.GetAsync(path);
    Assert.Equal(code, response.StatusCode);
    Assert.Equal(location, response.Headers.Location?.AbsoluteUri);
}
```

`AllowAutoRedirect = false` matters: otherwise a chain or a 302 looks like a 200.
