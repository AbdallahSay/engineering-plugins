# Techniques

## Characterisation tests

They record what the code does, not what it should do. (The term is Michael Feathers'.)

1. Choose a border that will survive the change: HTTP endpoint, command, public method of the area. Not the class that you will split.
2. Feed real shapes: typical, empty, largest, odd characters, second language, past and future dates, another tenant.
3. Record the output, and the effects too: rows written, messages sent, files. For large outputs use snapshot files, such as [Verify](https://github.com/VerifyTests/Verify).
4. Freeze time, identifiers and order; otherwise the snapshot changes by itself.
5. Prove the net: change a line of the old code on purpose. If no test fails, the net has a hole there.
6. Mark strange results as *strange, kept*, and list them for the owner.

An assistant that generates the "expected" values from the **new** code has tested nothing. Record them on the untouched version, commit, then start.

## Seams

A [seam](https://martinfowler.com/bliki/LegacySeam.html) is a place where behaviour can be changed without editing there. By increasing effort: a function parameter, a constructor argument, an extracted interface at the slow edge, a route in the proxy, a database view with the old table's name.

A seam also shows progress: once it exists, tests can hold the old side while you build the new one.

## Three ways to switch

| Technique | Use it when | Mind |
| --- | --- | --- |
| [Parallel change](https://martinfowler.com/bliki/ParallelChange.html): add new, move callers, remove old | A signature, column or contract has several callers | The third step is the one that gets forgotten (AR-26) |
| [Branch by abstraction](https://martinfowler.com/bliki/BranchByAbstraction.html): one interface, two implementations, a switch | A library or component is replaced inside one deployable | Delete the interface afterwards, if it has no other reason |
| [Strangler fig](https://martinfowler.com/bliki/StranglerFigApplication.html): route piece by piece to the new part | A whole application or large area | Shared session, sign-in and data in the meantime. [Azure's pattern page](https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig) covers the routing layer |

**Parallel run** for calculations: call both, return the old result, log differences in result **and duration**, without personal data. Never let both cause side effects. Deploying the new part and releasing it are two events; [Newman's talk](https://www.infoq.com/presentations/microservices-principles-patterns/) shows both techniques.

## The endpoint inventory

Moving endpoints between files, groups or controllers can silently drop authorisation, rate limits or filters (AR-19). Pin the list before the change:

```csharp
public static class EndpointInventory
{
    public static string[] Describe(IEnumerable<EndpointDataSource> sources) =>
        [.. sources.SelectMany(s => s.Endpoints).OfType<RouteEndpoint>()
            .Select(e =>
            {
                var methods = string.Join(",", e.Metadata.GetMetadata<IHttpMethodMetadata>()?.HttpMethods ?? []);
                var access = e.Metadata.GetMetadata<IAllowAnonymous>() is not null ? "anonymous"
                    : string.Join("+", e.Metadata.GetOrderedMetadata<IAuthorizeData>()
                        .Select(a => a.Policy ?? a.Roles ?? "signed-in").DefaultIfEmpty("UNMARKED"));
                return $"{methods} {e.RoutePattern.RawText} {access}";
            })
            .Order(StringComparer.Ordinal)];
}
```

In a test: start the application with `WebApplicationFactory<Program>`, resolve `IEnumerable<EndpointDataSource>` from its services, and compare the lines with a committed text file. The test then fails for a lost policy, a changed route and a forgotten `Map…` call. It also shows each later change of public surface in review. Filters added in code leave no metadata: check those by calling the endpoint.

## Order of work

Score each candidate from 1 to 3:

- **Value**: how much of the named pain goes away.
- **Heat**: commits in the last year.
- **Risk**: money, permissions, data migration, no tests, unknown callers.

Work on high value and heat with low risk first. High risk and low heat: leave alone, wrap, document. High on all three: tests first, as a separate delivery.

## Size of a step

A step fits when a reviewer can read it in one sitting and it can be undone by reverting one commit. Mechanical moves may be large if they are **only** moves: use `git mv`, no reformatting, so that history follows. Check with `git diff -M --stat`: renames should show close to 100 %.
