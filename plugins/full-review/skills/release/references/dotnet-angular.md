# ASP.NET Core, EF Core and Angular: release traps

Checked on 2026-12-28 for .NET 10 and Angular 22. Read the project's own versions first.

## Settings

| Trap | Check |
| --- | --- |
| Value exists only in `appsettings.Development.json` or user secrets | `release-facts.mjs`, FR-12 |
| `A:B` is written `A__B` in environment variables; on Linux names are case-sensitive for the shell and for file names | Start the published build with the real variables |
| A missing section binds to an object with defaults and nobody notices | `AddOptions<T>().BindConfiguration("Section").ValidateDataAnnotations().ValidateOnStart()` |
| `ASPNETCORE_ENVIRONMENT` not set | It is then Production: fine for the site, surprising for tools |
| EF tools without it use **Development** | Set the environment explicitly when making a bundle or script ([documentation](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying)) |

```csharp
public sealed class MailOptions
{
    [Required, EmailAddress] public string From { get; init; } = "";
    [Required, Url] public string PublicBaseUrl { get; init; } = "";
}

builder.Services.AddOptions<MailOptions>()
    .BindConfiguration("Mail").ValidateDataAnnotations().ValidateOnStart();
```

The process now refuses to start with a missing value, before traffic arrives. Your deployment must notice a process that refuses to start.

## Sessions

Data Protection keys sign cookies, reset links and antiforgery tokens. In a container without a volume they vanish with it, and everyone is signed out; Azure slots each have their own keys. Persist them outside the release folder, and note that choosing your own location [turns off encryption at rest](https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/configuration/default-settings) unless you configure it. Test: sign in, deploy, still signed in.

## Migrations

- Prefer a bundle or a reviewed script as **one** deployment step, with its own database login. The application's login should not be able to change the schema.
- `Migrate()` at start-up: since EF Core 9 a lock stops two copies from colliding, but nobody reads the SQL first, and a slow migration looks like a dead site to the health check.
- Since EF Core 9 `Migrate()` throws when the model has changes without a migration. Find it in CI: `dotnet ef migrations has-pending-model-changes`.
- SQL scripts are not covered by the migration lock. Use `--idempotent` when the state of the target is uncertain.

## Proxy and process

- Client address, scheme and host behind the proxy: a wrong setting shows up as redirect loops, `http://` links in emails, or everyone sharing one rate limit.
- Request size and timeout limits in the proxy, Kestrel and the application: the smallest wins.
- Shutdown time: application, service manager and container agree.
- Health: "alive" must not depend on the database, or a short database pause restarts every copy. "Ready" may.
- A folder writable in development is read-only for the service account: uploads, keys, logs.

## Angular

- Test the output of `ng build`, not `ng serve`: budgets, optimisation, environment files and server rendering differ.
- Serve hashed files with a year's cache and `index.html` with `no-cache`. A missing asset answers 404.
- Server rendering: the public address, allowed hosts and API address come from settings, not from `localhost`. View the **source** of one page per route type, with the right status code for a missing record.
- Prerendered pages hold the data and settings of build time. Which need a new build when content changes?
- One slow API call holds every rendered page: set a timeout and decide what is shown.

## After the switch

```
curl -sS -o /dev/null -w "%{http_code} %{time_total}s\n" https://example.com/
curl -sS https://example.com/version
curl -sSI https://example.com/does-not-exist | head -1
```

The version address is something you add: commit and build time, nothing else.
