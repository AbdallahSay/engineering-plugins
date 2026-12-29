# Parallel requests and several tenants

## Races

Sequential tests pass on read-then-write code. Send the requests together:

```csharp
[Fact]
public async Task Only_one_of_twenty_simultaneous_requests_gets_the_name()
{
    var answers = await Task.WhenAll(Enumerable.Range(0, 20)
        .Select(_ => client.PostAsJsonAsync("/api/menus", new { slug = "summer" })));

    Assert.Equal(1, answers.Count(a => a.StatusCode == HttpStatusCode.Created));
    Assert.Equal(19, answers.Count(a => a.StatusCode == HttpStatusCode.Conflict));   // not 500
    Assert.Equal(1, await StoredMenus("summer"));
}
```

- Needs the real engine. On an in-memory stand-in it proves nothing.
- Checks all three: one winner, clean refusal for the rest, one row.
- **Is it able to fail?** Remove the unique index or lock and run it. If it stays green, the requests didn't overlap: warm up the app with one request first, use separate connections, raise the count.
- A race that depends on luck needs a deterministic twin: two contexts read the same row, the first saves, the second must fail with a concurrency error.

```csharp
await using var first = NewContext(); await using var second = NewContext();
var a = await first.Items.SingleAsync(x => x.Id == id); var b = await second.Items.SingleAsync(x => x.Id == id);
a.Price = 11m; await first.SaveChangesAsync();
b.Price = 12m; await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => second.SaveChangesAsync());
```

Also worth one test each: double click on submit; retry with the same idempotency key; job started on two servers; delete while editing; two changes to a counter or stock.

Never "fix" such a test with a retry. An occasional failure is the race showing itself.

## Tenants

Seed at least two tenants whose data **looks alike**: same category names, same slugs where allowed, neighbouring IDs. Then every missing filter changes a result.

For each kind of access:

| Do as tenant A | Expect |
| --- | --- |
| Read, change, delete B's ID in the address | 404, B's row unchanged |
| Put B's ID in the **body** (`categoryId`, `imageId`) | 404 or 400, nothing linked |
| Lists, counts, search, export, reports | Only A's rows; totals too |
| Send A's own ID with B's tenant ID in a header, query or body | Ignored |
| Repeat with each role, and as a suspended user | Refused by the rule |

Always with the positive twin for the owner (**TE-18**).

### Cover new endpoints automatically

Lists written by hand forget the next endpoint. Read the endpoints from the running app and require a decision for each:

```csharp
[Fact]
public void Every_endpoint_is_protected_or_on_the_reviewed_public_list()
{
    var open = factory.Services.GetRequiredService<EndpointDataSource>().Endpoints.OfType<RouteEndpoint>()
        .Where(e => e.Metadata.GetMetadata<IAuthorizeData>() is null || e.Metadata.GetMetadata<IAllowAnonymous>() is not null)
        .Select(e => $"{string.Join(",", e.Metadata.GetMetadata<HttpMethodMetadata>()?.HttpMethods ?? [])} {e.RoutePattern.RawText}")
        .Order();
    Assert.Equal(["GET /api/health/live", "GET /api/public/menus/{slug}"], open);
}
```

A fallback policy protects endpoints without metadata, so this list may contain endpoints that are safe in practice; confirm with a real anonymous request for each. The test's value is that a new endpoint makes it fail until someone decides.

### Caches and jobs

- Ask for A's page, then B's, then A's again, and in parallel. Mixed answers point to a cache key without the tenant.
- Pooled contexts and singletons may keep the previous tenant: run A and B alternately through the same warm host.
- Background jobs have no signed-in user. Test that the job for A leaves B's rows alone.
