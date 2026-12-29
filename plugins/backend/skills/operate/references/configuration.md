# Configuration

## Order in ASP.NET Core

Later wins: `appsettings.json` → `appsettings.{Environment}.json` → user secrets (only in Development) → environment variables → command line. Nested keys use `__` in environment variables: `Shipping__ApiKey`.

Traps:

- The environment defaults to **Production** when nothing is set. `ASPNETCORE_ENVIRONMENT` and `DOTNET_ENVIRONMENT` both exist; with `WebApplication.CreateBuilder` a conflict between them is resolved in favour of the `DOTNET_` one. Set only one of them.
- On Linux file names and environment variables are case-sensitive: `appsettings.production.json` is not loaded. Keys themselves ignore case.
- Arrays merge by index. Overriding a list of three with a list of one leaves items 1 and 2 of the old list. Use an object with names, or one string you split.
- An empty environment variable is a value. In .NET 11 it overrides an earlier one in cases where it did not before.
- `GetValue<int>("X")` returns 0 for a missing key. `GetRequiredSection` checks only that the section exists.
- The order of files in the container matters: a `COPY . .` can bring a developer's local settings into the image.

## Options with a check

```csharp
public sealed class MailOptions
{
    public const string Section = "Mail";
    [Required, Url] public string BaseAddress { get; init; } = "";
    [Required, MinLength(16)] public string ApiKey { get; init; } = "";
    [Range(1, 60)] public int TimeoutSeconds { get; init; } = 10;
}

builder.Services.AddOptions<MailOptions>()
    .BindConfiguration(MailOptions.Section)
    .ValidateDataAnnotations()
    .Validate(o => !builder.Environment.IsProduction() || !o.ApiKey.StartsWith("test"),
        "Mail:ApiKey is a test key in production.")
    .ValidateOnStart();
```

- `ValidateDataAnnotations` alone checks at first use. Only `ValidateOnStart` stops the start (measured).
- Nested objects are not checked unless marked with `[ValidateObjectMembers]`, lists with `[ValidateEnumeratedItems]`.
- `BindConfiguration(…, o => o.ErrorOnUnknownConfiguration = true)` finds misspelled keys in the section.
- Never print the value in the message. The name is enough.

| Type | Reads | Use in |
|---|---|---|
| `IOptions<T>` | once | singletons, values that need a restart |
| `IOptionsSnapshot<T>` | per request | scoped services only |
| `IOptionsMonitor<T>` | current value, change event | singletons that must react |

Reload watches files. In containers with mounted files that is unreliable; `DOTNET_USE_POLLING_FILE_WATCHER=1` helps. Environment variables never reload. If a value may change while running, say what happens to work in progress. [Options](https://learn.microsoft.com/en-us/dotnet/core/extensions/options).

## What belongs where

| Kind | Place |
|---|---|
| secret | secret store or environment of the service, never the repository, the image or the command line (visible in the process list) |
| differs per environment | environment variable or environment file |
| the same everywhere | code or `appsettings.json` |
| business value an owner changes | database, with history |
| switch for a release | feature flag, with an owner and an end date |

If changing a value needs a test, it is code.

A new setting is complete when it has: the options class, a check, the example file, the deployment configuration of every environment, and a line in the documentation. Deployment first, code second, or the new version refuses to start. That is still better than starting with a wrong value.

## Feature flags

- The default when the flag service is unreachable is written down.
- Evaluate once per request; two readings in one request can differ.
- Both paths are tested as long as the flag exists.
- Remove it when the decision is made. Old flags are untested branches.

## Other stacks

Same rule: read and check everything in one module at start, export a typed object, and forbid `process.env` or `os.environ` elsewhere with a lint rule. In Node `process.env.X` is always a string: `"false"` is true.

Background: [12factor on configuration](https://12factor.net/config). One caution: environment variables are readable by child processes and end up in crash reports; files with restricted rights are often better for secrets.
