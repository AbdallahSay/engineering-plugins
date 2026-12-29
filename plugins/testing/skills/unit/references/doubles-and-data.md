# Replacing things, and test data

## What to replace

| Dependency | In a test |
| --- | --- |
| Pure code, your own domain classes | Real |
| Your own database | Real engine (`integration` skill). Don't mock `DbContext` or `DbSet`; [EF Core's own guidance](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy) advises against it for queries |
| Clock, random, identifiers | Controlled fake |
| Someone else's service (payments, mail, SMS, maps) | Fake at the network edge, plus a contract check |
| File system | Real temporary folder, unique per test |
| Queue or bus | In-memory transport of the same library if it has one, otherwise real in a container |
| Logger | Null logger; assert on logs only when someone's alert depends on them |

Rule of thumb: replace what leaves the process and isn't yours. Replacing your own classes ties the test to today's structure, so it breaks on refactoring and stays green on bugs.

## Stub answers, mock demands

A stub supplies input: never verify it was called. A mock checks an outgoing effect that someone outside would notice: "one mail was sent to this address". Verifying `repository.GetById was called once` repeats the code.

```csharp
// Bad: green even if the discount is never applied.
repository.Find(7).Returns(order);
await service.ApplyDiscount(7);
await repository.Received(1).Find(7);

// Good: checks the result that a customer would see.
await service.ApplyDiscount(7);
Assert.Equal(90.00m, order.Total);
```

Traps: argument matchers so wide that any call matches (`Arg.Any<string>()` for the tenant ID); a loose mock that returns `null`, `0` or an empty list for a forgotten setup, which the code treats as "nothing found"; a substitute for a class whose method isn't virtual, so the real method runs.

## HTTP edge in .NET

Replace the handler, so your serialisation, headers, status handling and retries still run:

```csharp
public sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> answer) : HttpMessageHandler
{
    public List<HttpRequestMessage> Requests { get; } = [];
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        Requests.Add(request);
        return Task.FromResult(answer(request));
    }
}
```

Plug it in with `AddHttpClient<RatesClient>().ConfigurePrimaryHttpMessageHandler(() => stub)`. Let unknown addresses throw: this is also how a test proves that nothing else is called. For recorded or stateful behaviour use WireMock.Net. In front-end code use `HttpTestingController` or Mock Service Worker, not a mocked service class.

A fake that you write yourself needs its own check: run the same small set of tests against the fake and the real thing. Otherwise it drifts, and nobody is told.

A stub built from memory shows how you *think* the other side answers. Copy one real answer from its sandbox or specification, remove private values, keep the source and date in a comment.

## Data builders

```csharp
public static class A
{
    public static Item Item(int tenant = 1, string name = "Tea", decimal price = 10m, bool published = true) =>
        new() { TenantId = tenant, Name = name, Price = price, Published = published };
}

var hidden = A.Item(published: false);
```

- The defaults are valid; the test states only what matters.
- A value that the assertion depends on must be visible in the test, not hidden in a shared seed file.
- Give fields **different** values. If name and description are both "test", swapping them passes.
- Make tenant 1 and tenant 2 both have data, with overlapping names. A filter can't be seen when only one tenant exists.
- One shared "world" with 40 rows makes every new test change old ones. Share only reference data that nobody edits.
- No real customer data, tokens or addresses (**TE-53**). Use `example.com`, `.test` and invented names. If a bug needs real data, reduce and replace it first.
