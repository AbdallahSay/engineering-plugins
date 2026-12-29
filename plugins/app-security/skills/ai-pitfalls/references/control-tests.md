# Tests that hold the controls

C# with xUnit and `WebApplicationFactory`. They were run on ASP.NET Core 10.0.16 and EF Core 10.0.16 with SQLite: all pass on a correct application, and each one failed when its protection was removed on purpose. Adapt the names; in another stack keep the idea.

`app` is a `WebApplicationFactory<Program>` that starts the application in the **Production** environment. `SignIn(tenant, token)` is your helper: it returns an `HttpClient` signed in as a member of that tenant, by default with a valid anti-forgery token in its headers.

Use the same database engine as production for the tenant tests. An in-memory substitute does not check constraints or row policies.

```csharp
[Fact]
public void Only_reviewed_endpoints_are_public()
{
    var options = app.Services.GetRequiredService<IOptions<AuthorizationOptions>>().Value;
    Assert.NotNull(options.FallbackPolicy);
    var open = app.Services.GetServices<EndpointDataSource>().SelectMany(s => s.Endpoints).OfType<RouteEndpoint>()
        .Where(e => e.Metadata.GetMetadata<IAllowAnonymous>() is not null)
        .Select(e => e.RoutePattern.RawText).Distinct().Order();
    Assert.Equal(["/health", "/login/{tenant:int}"], open); // the reviewed list
}

[Fact]
public async Task Another_tenant_cannot_read_or_delete()
{
    var a = await app.SignIn(1); var b = await app.SignIn(2);
    var id = await (await b.PostAsJsonAsync("/items/", new { name = "theirs" })).Content.ReadFromJsonAsync<int>();
    Assert.Equal(HttpStatusCode.NotFound, (await a.GetAsync($"/items/{id}")).StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, (await a.DeleteAsync($"/items/{id}")).StatusCode);
    Assert.Equal(HttpStatusCode.OK, (await b.GetAsync($"/items/{id}")).StatusCode); // still there
}

[Fact]
public async Task Extra_fields_are_ignored()
{
    var a = await app.SignIn(1); var b = await app.SignIn(2);
    var id = await (await a.PostAsJsonAsync("/items/", new { name = "mine", tenantId = 2 })).Content.ReadFromJsonAsync<int>();
    Assert.Equal(HttpStatusCode.NotFound, (await b.GetAsync($"/items/{id}")).StatusCode);
}

[Theory, InlineData("POST"), InlineData("DELETE")]
public async Task Change_without_token_is_refused(string method)
{
    var a = await app.SignIn(1, token: false);
    var r = await a.SendAsync(new(new(method), method == "POST" ? "/items/" : "/items/1") { Content = JsonContent.Create(new { name = "x" }) });
    Assert.Equal(HttpStatusCode.BadRequest, r.StatusCode);
}

[Fact]
public async Task Errors_reveal_nothing()
{
    var r = await (await app.SignIn(1)).GetAsync("/boom");
    Assert.Equal(HttpStatusCode.InternalServerError, r.StatusCode);
    Assert.DoesNotContain("secret-detail", await r.Content.ReadAsStringAsync());
}
```

- **Only reviewed endpoints** (SX-01, SX-50): a new public route fails the build until someone adds it to the list. It also fails when the fallback policy is gone.
- **Another tenant** (SX-01, SX-02, SX-05): repeat for update, list, search, count and export, and with the foreign ID inside the body.
- **Extra fields** (SX-03): add every field that a customer must not set.
- **Change without token** (SX-13): needs the filter below, because the framework's middleware checks form posts only.
- **Errors reveal nothing** (SX-28): use a test route or a stubbed service that throws a recognisable text.

## The filter behind "Change without token"

```csharp
public class CsrfFilter(IAntiforgery antiforgery) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext c, EndpointFilterDelegate next)
    {
        var m = c.HttpContext.Request.Method;
        if (!HttpMethods.IsGet(m) && !HttpMethods.IsHead(m) && !await antiforgery.IsRequestValidAsync(c.HttpContext))
            return Results.Problem(title: "Reload the page and try again", statusCode: 400);
        return await next(c);
    }
}
```

Add it to the route group: `app.MapGroup("/api").AddEndpointFilter<CsrfFilter>()`. Endpoints that identify the caller by a header instead of a cookie, such as signed webhooks, do not need it.

## Prove that a test tests something

Remove the protection, run the test, see it fail, put the protection back. A security test that has never failed is a decoration.

## Where the other controls are

- Hostile addresses for links and redirects: the helpers in the `ui` skill, tested in `tests/scripts.test.mjs` of this plugin.
- The numbered abuse tests: `abuse-tests.md` in the `review` skill.
- Row policies: connect with the application's own database role, set customer A, count customer B's rows, expect zero. Repeat on a reused connection.
