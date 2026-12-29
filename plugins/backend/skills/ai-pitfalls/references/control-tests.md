# Tests that carry the controls

All of these ran on .NET 10 with xUnit 2.9 and SQL Server LocalDB. For most, the protection was then removed on purpose and the test failed; that is the check that makes a test worth having. Two traps showed up while doing so, marked ⚠. Adapt names; the code under test is in the `transactions`, `jobs` and `integrations` references.

Concurrency tests need the real database engine. The EF Core in-memory provider and SQLite do not lock like your server.

## Factory

```csharp
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public StubHandler Shipping { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Production");       // Development hides differences
        builder.UseDefaultServiceProvider(o => { o.ValidateScopes = true; o.ValidateOnBuild = true; });
        builder.UseSetting("ConnectionStrings:Main", TestDatabase.ConnectionString);
        builder.UseSetting("Shipping:BaseAddress", "https://shipping.test/api/");
        builder.UseSetting("Shipping:ApiKey", "test-only-value");
        builder.ConfigureTestServices(s => s.AddHttpClient<ShippingClient>()
            .ConfigurePrimaryHttpMessageHandler(() => Shipping));   // keeps the real retry and timeout policy
    }
}

public sealed class StubHandler : HttpMessageHandler
{
    public Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> Reply { get; set; } =
        (_, _) => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK));
    public int Calls;
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    { Interlocked.Increment(ref Calls); return Reply(request, ct); }
}
```

## Starts in Production mode; Refuses to start (BE-07, 09, 30)

```csharp
[Fact] public void Starts_in_production_mode() => app.CreateClient();

[Fact]
public void Refuses_to_start_without_a_required_setting()
{
    using var broken = app.WithWebHostBuilder(b => b.UseSetting("Shipping:ApiKey", ""));
    Assert.Throws<OptionsValidationException>(() => broken.CreateClient());
}
```

## Bad input names the field (BE-08, 14)

```csharp
[Theory]
[InlineData("{bad", "could not be read")]
[InlineData("""{"quantity":1}""", "sku")]
[InlineData("""{"sku":"A","quantity":0}""", "quantity")]
public async Task Bad_input_names_the_field(string body, string mentions)
{
    using var request = new HttpRequestMessage(HttpMethod.Post, "/orders")
        { Content = new StringContent(body, Encoding.UTF8, "application/json") };
    request.Headers.Add("Idempotency-Key", Guid.NewGuid().ToString());  // valid, so only the body can be wrong
    using var response = await app.CreateClient().SendAsync(request);
    Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    Assert.Contains(mentions, await response.Content.ReadAsStringAsync(), StringComparison.OrdinalIgnoreCase);
}
```

⚠ The first version checked only for 400 and forgot the header. It stayed green with validation switched off, because the missing header also gave 400. Assert the reason, not only the code.

## Unexpected error reveals nothing (BE-12)

Make one test-only dependency throw an exception with a known text. Assert 500, problem+json, and that the text is not in the body.

## Twenty identical requests create one order (BE-18)

```csharp
var replies = await Task.WhenAll(Enumerable.Range(0, 20).Select(_ => Place(key, sku)));   // POST with the same key
Assert.All(replies, r => Assert.Equal(HttpStatusCode.Created, r.StatusCode));
Assert.Single(replies.Select(r => r.Body).Distinct());
Assert.Equal(1, await db.Orders.CountAsync(o => o.Sku == sku));
```

## Thirty buyers cannot take more than ten (BE-16)

```csharp
var results = await Task.WhenAll(Enumerable.Range(0, 30).Select(_ => stock.TryTake(id, 1, CancellationToken.None)));
Assert.Equal(10, results.Count(taken => taken));
Assert.Equal(0, (await db.Products.SingleAsync(p => p.Id == id)).Stock);
```

## Never answers; Retry count (BE-33, 34)

```csharp
app.Shipping.Reply = async (_, ct) => { await Task.Delay(Timeout.Infinite, ct); throw new UnreachableException(); };
var watch = Stopwatch.StartNew();
var (quote, failure) = await client.GetQuote("Cairo", CancellationToken.None);
Assert.Equal(QuoteFailure.Unavailable, failure);
Assert.True(watch.Elapsed < TimeSpan.FromSeconds(4));       // total limit of 3 s in this test
```
For the count: let the stub answer 500 to a `POST` and assert `Calls == 1`.

## Worker goes on (BE-23, 28, 29)

Put two messages in the outbox. Let the publisher throw `new TaskCanceledException()` for the first, because a timeout looks like a cancellation. After one batch: the first has no `ProcessedAt` and a later `NextAttemptAt`; the second is processed.

## Two dispatchers send nothing twice (BE-29)

Put 100 messages in, run two dispatchers with `Task.WhenAll`, assert 100 sent and 100 distinct IDs.

⚠ With a publisher that returned immediately, this test passed even without the lease, because the two never overlapped. A 10 ms delay in the stub made it fail as it should.

## Same event twice (BE-35)

Send the same event ID ten times in parallel: exactly one call reports "handled". Then send an older version: the state does not go back.

## Do not cross tenants (BE-36)

Same cached function, two tenants with different data, one after the other: each gets its own.

## Database down (BE-45)

Point the connection string at a closed port with `Connect Timeout=1`: `/health/live` is 200, `/health/ready` is 503.
