# APIs and wiring

## Invented, outdated and mixed APIs

### BE-01 A package or API that does not exist
**Writes** a plausible method, option or package name. **Looks right** because it follows the library's naming. **Breaks** at restore or compile if lucky. If unlucky, someone has registered the invented package name and its install script runs on your machine. In 576,000 generated samples from 16 models of 2024, at least 5.2% of the packages named by commercial models and 21.7% of those by open ones did not exist ([study](https://arxiv.org/abs/2406.10279)); newer models may differ. JavaScript and Python fail only when the line runs.
**Detect** before installing, look at the registry page: publisher, repository, age, downloads. For an API: compile one line, or search the installed package. `check-diff` reports `NEW_PACKAGE`.
**Instead** use what the project already has; ask before adding a dependency.
**Control (1)** compiler and `tsc --strict`; for packages (2): lock file plus `dotnet restore --locked-mode` or `npm ci`, NuGet package source mapping. Judgement.

### BE-02 The old way of doing it
**Writes** `WithOpenApi()`, `KnownNetworks`, `Policy.Handle<>` with `AddPolicyHandler`, FluentValidation's automatic ASP.NET integration. **Looks right** because years of articles show it, and it still compiles. **Breaks** as warnings nobody reads, then as removal: `ConcurrencyLimiter` middleware is gone in .NET 11.
**Detect** build warnings `ASPDEPR*` and `SYSLIB*`; `scan-backend` rule `OUTDATED_API`.
**Instead** see the replacement table in `../build/references/dotnet-versions.md`.
**Control (2)** `<WarningsAsErrors>$(WarningsAsErrors);CS0618</WarningsAsErrors>` or `TreatWarningsAsErrors`. [Documented](https://learn.microsoft.com/en-us/aspnet/core/breaking-changes/10/overview).

### BE-03 Behaviour of another version
**Writes** code for the version it knows and states its behaviour as fact. **Looks right** because the API has the same name. **Breaks** quietly. Measured examples: after an unhandled exception in a `BackgroundService`, a .NET 10 process exits with code 0 and .NET 11 with an error; `AddValidation()` on .NET 10 ignores `internal` request types and .NET 11 checks them; malformed JSON gives an empty 400 on .NET 10 in Production and problem+json on .NET 11.
**Detect** read `TargetFramework` and the lock file first; compare with the version table.
**Instead** a test that states the behaviour you rely on, so an upgrade reports it.
**Control (3)** the tests "Bad input names the field" and "Refuses to start" in `references/control-tests.md`. Measured on 10.0.16 and 11.0.1.

### BE-04 Package chosen from memory
**Writes** AutoMapper, MediatR or MassTransit into a new project, or a library whose maintainers stopped. **Looks right** because it was the default for a decade. **Breaks** in the licence review: AutoMapper from 15, MediatR from 13 and MassTransit from 9 need a commercial licence in many cases. `Microsoft.Extensions.Http.Polly` is deprecated.
**Detect** read the licence of the exact version, and the date of the last release. `NEW_PACKAGE` in `check-diff`.
**Instead** a mapping method, a handler class and a direct call cost a few lines and no licence. The numbers were read in December 2026. Pinning an old version is a decision with an end date: no security fixes.
**Control (4)** by review: a tool can list licences, but whether you qualify for a free tier is a business fact. Documented: [AutoMapper](https://automapper.io), [MediatR](https://mediatr.io), [MassTransit](https://masstransit.io).

## Compiles, but never wired

The compiler cannot see that something is missing. These are the failures behind "I added it and nothing happens".

### BE-05 Registered, middleware missing
**Writes** `AddOutputCache()` and `.CacheOutput()`, or `AddExceptionHandler<T>()`, and forgets `UseOutputCache()` or `UseExceptionHandler()`. **Looks right** because half of the pair is there and nothing warns. **Breaks** silently: measured, the handler ran on every request with no caching, and a registered `IExceptionHandler` was never called. Order matters too: rate limiting with endpoint policies goes after routing; output caching after CORS and authorization.
**Detect** `check-wiring` rule `MIDDLEWARE_MISSING`. By hand: for each `Add…` ask which `Use…` or `Map…` activates it.
**Instead** add both in the same edit, then observe the effect: two requests and an `Age` header, a 429, a problem document.
**Control (2)** script, plus a test that observes the effect. Measured.

### BE-06 Class written, never registered or called
**Writes** a `BackgroundService`, an `IValidateOptions<T>`, a `DelegatingHandler`, or `MapOrders()` in a new file. **Looks right**: the file is complete and reviewed. **Breaks**: it never runs. For a cleanup job you learn that when the disk is full.
**Detect** `NEVER_REGISTERED`, `NEVER_CALLED`. In other stacks: search for the name; one hit is the definition.
**Instead** register it in the same edit and look for its first log line at start.
**Control (2)** script. Judgement, reproduced in tests.

### BE-07 Configuration that is not there
**Writes** `Configure<T>(config.GetSection("Shiping"))`, or a new setting that only exists on the developer's machine. **Looks right** because binding never fails. **Breaks**: a missing or misspelled section gives default values, so a timeout of 0 or an empty key, found by the first customer. Measured: no error, value 0.
**Detect** `OPTIONS_NOT_BOUND`, `OPTIONS_NOT_CHECKED`, `SETTING_UNKNOWN`.
**Instead**
```csharp
builder.Services.AddOptions<ShippingOptions>()
    .BindConfiguration("Shipping")
    .ValidateDataAnnotations()
    .ValidateOnStart();          // without this the check waits for the first use
```
**Control (1)** the process refuses to start. Name every key in the example settings file with a placeholder. Measured.

### BE-08 Validation that nobody runs
**Writes** `[Required]` on a Minimal API request type. **Looks right** because it works in MVC controllers with `[ApiController]`. **Breaks**: Minimal APIs ignore the attributes without `builder.Services.AddValidation()`; measured, an invalid body returned 200. On .NET 10 it also skips types that are not `public`, without a warning.
**Detect** `VALIDATION_OFF`, `VALIDATION_SKIPS_TYPE`; send one invalid request.
**Instead** `AddValidation()`, public request types on .NET 10, and a test that sends bad input.
**Control (2)** script, and (3) "Bad input names the field". [Documented](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/validation) and measured.

### BE-09 Dependency that cannot be resolved
**Writes** a constructor with a new interface and no registration, or resolves it through a factory lambda. **Looks right** because it compiles. **Breaks** on the first request to that endpoint, which may be the rare one.
**Detect** `NOT_IN_CONTAINER`. The host checks constructors at start only in Development.
**Instead** switch the checks on everywhere:
```csharp
builder.Host.UseDefaultServiceProvider(o => { o.ValidateScopes = true; o.ValidateOnBuild = true; });
```
Factory lambdas are not checked at build, so keep them few.
**Control (1)** the process refuses to start; the start-up test in `references/control-tests.md` finds it before deployment. Measured.
