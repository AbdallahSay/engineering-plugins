# .NET solutions

Checked in December 2026. "Tested" means that the behaviour was run with SDK 11.0.101, not only read.

## How many projects

Start with one web project and one test project. Add a project for a reason from this list:

- A module whose internals the compiler must hide (`internal` works per assembly).
- A core that must not see ASP.NET Core or EF Core.
- A second host: worker, command line, functions.

`Domain`, `Application`, `Infrastructure`, `Api` is a split by technology. With several business areas it spreads one feature over four projects; prefer one project per module with folders inside. In a repository that already has these four, follow them.

```text
src/
  Shop.Host/          composition root: Program.cs, middleware, module registration
  Shop.Catalogue/     Contracts/ (public)  Features/  Data/  CatalogueModule.cs
  Shop.Ordering/      Contracts/ (public)  Features/  Domain/  Data/  OrderingModule.cs
  Shop.Shared/        no business words
tests/
  Shop.Ordering.Tests/  Shop.Host.Tests/  Shop.Architecture.Tests/
```

Put contracts into their own `Shop.Catalogue.Contracts` project only when two modules need each other's contracts. Otherwise `internal` is enough.

## The hole: transitive references (AR-07)

`Api → Infrastructure → Domain` gives `Api` full access to `Domain`, although its project file never says so. Layer rules drawn only in project files are weaker than they look. Two closures, both tested to give CS0246 on use:

```xml
<!-- Directory.Build.props: a project sees only what it lists -->
<PropertyGroup><DisableTransitiveProjectReferences>true</DisableTransitiveProjectReferences></PropertyGroup>
```

```xml
<!-- or on one reference: consumers of this project don't get Domain -->
<ProjectReference Include="..\Shop.Domain\Shop.Domain.csproj" PrivateAssets="all" />
```

The property is described in the [SDK reference](https://learn.microsoft.com/en-us/dotnet/core/project-sdk/msbuild-props#disabletransitiveprojectreferences). In an existing solution, switch it on, add the references the build asks for, and read that list: it is your real dependency graph. Packages flow upwards in the same way.

## `internal`, and what stops working

Make everything in a module `internal` except the contract and one registration class. Then check:

- **Controllers must be public.** An internal one compiles and its route answers 404 (tested; AR-18). Minimal API handlers may be internal.
- **Validator scanning** leaves out internal types: `AddValidatorsFromAssemblyContaining<T>()` registered nothing for an internal validator until `includeInternalTypes: true` was passed (tested, FluentValidation 12).
- Tests need `<InternalsVisibleTo Include="Shop.Ordering.Tests" />` as a project item. Never grant it to another module (AR-25).
- `public` on a class in a folder called `Internal` hides nothing.

## A module's entry point

```csharp
public static class OrderingModule
{
    public static IServiceCollection AddOrdering(this IServiceCollection services, IConfiguration config)
    {
        services.AddDbContext<OrderingDb>(o => o.UseSqlServer(
            config.GetConnectionString("Shop"),
            sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", "ordering")));
        services.AddScoped<IOrdering, OrderingService>();
        return services;
    }

    public static IEndpointRouteBuilder MapOrdering(this IEndpointRouteBuilder app)
    {
        PlaceOrder.Map(app.MapGroup("/api/orders").RequireAuthorization());
        return app;
    }
}
```

Both methods must be **called** in the host. `audit-types.mjs` reports extensions that nobody calls (AR-17).

Registration mistakes show up late: by default, ASP.NET Core validates scopes and constructors only in Development (tested: a singleton holding a scoped service starts silently in Production). Switch both on everywhere, then a broken module stops the start (AR-20):

```csharp
builder.Host.UseDefaultServiceProvider(o => { o.ValidateScopes = true; o.ValidateOnBuild = true; });
```

## One `DbContext` per module

- `modelBuilder.HasDefaultSchema("ordering")` and a history table in the same schema. Changing that table after migrations have run means [moving it yourself](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/history-table).
- With several contexts, every `dotnet ef` command needs `--context`.
- To read a table that another module owns: `ToTable("Products", "catalogue", t => t.ExcludeFromMigrations())`, recorded as an exception in the rules file.
- Split contexts when modules have separate owners or may leave. For one small team, one context with a configuration folder per module is a fair start.

## Solution hygiene

- `dotnet new sln` creates `.slnx` [since .NET 10](https://learn.microsoft.com/en-us/dotnet/core/compatibility/sdk/10.0/dotnet-new-sln-slnx-default). Look for the file that exists before naming one in a script.
- With [central package management](https://learn.microsoft.com/en-us/nuget/consume-packages/central-package-management), versions live in `Directory.Packages.props`; a `Version` in a project file stops the restore with NU1008 (tested).
- `Directory.Build.props`: only the nearest file is used, and it doesn't import its parent by itself.
- Read `global.json` before using a new SDK feature.
