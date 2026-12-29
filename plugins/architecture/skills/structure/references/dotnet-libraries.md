# .NET libraries that shape architecture

Licences read from the published packages and vendor pages on 2026-12-28. They change: read the licence before adding or upgrading, and let the owner decide about paid terms. `audit-types.mjs` flags the first four (AR-37).

| Library | State on that date | Consequence |
| --- | --- | --- |
| MediatR | 13 and later: vendor's own licence file; 12.5.0: Apache-2.0 | Going from 12 to 13 is a licence decision |
| AutoMapper | 15 and later likewise; 14.0.0: MIT | Same |
| MassTransit | 9: paid subscription; 8.x: Apache-2.0 | The [v9 licence](https://massient.com/license) says that 8 and earlier stay open source, but not supported under it |
| FluentAssertions | 8: its own licence file; 7.2.0: Apache-2.0 | AwesomeAssertions (Apache-2.0) or Shouldly are alternatives |
| NServiceBus | Vendor's own licence file | Read the terms and budget first |
| WolverineFx, Rebus, DotNetCore.CAP, Mapster | MIT | |
| FluentValidation, Mapperly | Apache-2.0 | |

For MediatR and AutoMapper, the [vendor's FAQ](https://luckypennysoftware.com/faq) describes a free community licence for organisations below 5 million USD yearly gross revenue **and** at most 10 million USD of outside capital, reconfirmed yearly. Government bodies don't qualify. A missing key only logs messages, so "it runs" is no proof of being licensed. Older versions stay free but get no security updates from the vendor.

## Do you need the library?

**Mediator.** The same operation without one:

```csharp
internal static class PlaceOrder
{
    internal sealed record Request(Guid ProductId, int Quantity);

    internal static void Map(IEndpointRouteBuilder app) => app.MapPost("/", Handle);

    private static async Task<IResult> Handle(Request request, IOrdering ordering, CancellationToken ct) =>
        await ordering.PlaceAsync(request.ProductId, request.Quantity, ct) is { } id
            ? Results.Created($"/api/orders/{id}", new { id })
            : Results.UnprocessableEntity();
}
```

"Go to definition" works, the compiler sees every call, and cross-cutting work sits in endpoint filters or middleware. A mediator is worth its indirection when the same pipeline must run for HTTP, queue and scheduled entry points. In a project that **already uses** one, follow it: half a codebase in each style is worse than either (AR-39).

**Repository.** A `DbContext` is [designed as a unit of work](https://learn.microsoft.com/en-us/ef/core/dbcontext-configuration/). `IRepository<T>` with `GetAll`, `Add` and `Update` on top hides projection, includes and set-based updates, or returns `IQueryable` and hides nothing (AR-03). Good reasons for a class in front of it: an aggregate with one correct way to load, a scope that must never be forgotten, a query used in several places. Name it after that job.

**Mapper.** The failure is silent: rename a property and the target keeps its default. If one is used, run its configuration validation in a test. For queries, write the `Select`.

**Domain base classes** (`Entity<T>`, `ValueObject`): C# records already give value equality. Add a base class when three entities share real behaviour.

## Before adding a package that shapes the structure

1. Search the solution: does one already do this?
2. Confirm that the name exists on the registry, with the publisher you expect: `dotnet package search <name> --exact-match`.
3. Read its licence, last release and target frameworks.
4. Check the installed version's API, not the one you remember.
5. Say what removing it again would cost.
