# ASP.NET Core and EF Core

Check behaviour against the project's version; defaults change.

| Trap | Do this |
| --- | --- |
| Endpoint without `[Authorize]` is public | `FallbackPolicy` requiring an authenticated user; review every `AllowAnonymous` |
| `UseAuthorization` before `UseAuthentication`, or custom middleware in front of both | Fix the order, and test an anonymous call per route group |
| Suspended or signed-out user keeps working | The cookie is self-contained, and Identity rechecks the security stamp only every 30 minutes by default. Call `UpdateSecurityStampAsync` on password, role, suspension and sign-out; then shorten `ValidationInterval` or check the account on each request (`OnValidatePrincipal`) |
| Role check only | Resource-based authorisation, or owner in the `Where` |
| `Find(id)` then forget the owner | `SingleOrDefaultAsync(x => x.Id == id && x.TenantId == scope.TenantId)` |
| `IgnoreQueryFilters()`, ADO.NET, `ExecuteSql` or `SqlQuery` in shared code: global filters don't protect them | Allow in named privileged services only |
| Second `HasQueryFilter` on the same entity | It replaces the first, so the tenant filter is gone. EF Core 10: name both and ignore by name, `IgnoreQueryFilters(["soft"])`. Earlier: one combined expression |
| Tenant filter captured from a singleton | Scope per request; `DbContext` pooling needs the tenant reset |
| Binding the entity | Request record per operation |
| `FromSqlRaw($"…{x}")` | `FromSql($"…{x}")` or parameters |
| Antiforgery assumed for JSON and `DELETE` | Even with `UseAntiforgery()` and the metadata, only form posts were refused (measured on 10.0.16 and 11.0.1). Call `IAntiforgery` in a filter for every unsafe method that uses a cookie; the code is in `control-tests.md` of `ai-pitfalls` |
| `X-Forwarded-*` trusted from anyone | `ForwardedHeadersOptions` with `KnownProxies` and `ForwardLimit`, first in the pipeline. `ASPNETCORE_FORWARDEDHEADERS_ENABLED` trusts every sender. Since 8.0.17 and 9.0.6 headers from unknown proxies are ignored: name the proxy, do not clear the lists. .NET 10 renamed `KnownNetworks` to `KnownIPNetworks` |
| API answers a missing session with a redirect | From .NET 10 recognised API endpoints answer 401; others still redirect (302). Test yours |
| Data Protection keys not persisted | Persist outside the release folder and set `SetApplicationName`, or a deploy signs everyone out |
| `AllowAnyOrigin`, `SetIsOriginAllowed(_ => true)` | Named origins; same origin needs no CORS |
| `Redirect(returnUrl)` | `LocalRedirect(returnUrl)` |
| `Path.Combine(root, name)` | A rooted `name` replaces `root`. Generate the name; check the full path stays inside |
| Exception text in the response | `UseExceptionHandler` with ProblemDetails; developer page only in Development |
| `Random` or a GUID as a secret | `RandomNumberGenerator` |
| `==` on a signature | `CryptographicOperations.FixedTimeEquals` |
| `TrustServerCertificate=True`, certificate callback returning true | Install the right certificate |
| `TypeNameHandling` other than `None`, `BinaryFormatter` | System.Text.Json with known types |

Patch level matters: in 2026 .NET fixed forged sign-in cookies in the Data Protection **package** 10.0.0 to 10.0.6 on some setups ([advisory](https://github.com/dotnet/announcements/issues/395); keys must be replaced too), and Identity mails sent to an unchecked address ([CVE-2026-70175](https://osv.dev/vulnerability/GHSA-x3vp-85cm-q97r), fixed in 8.0.32, 9.0.21 and 10.0.13). Look up the current list; this one ages.

Tooling: `dotnet list package --vulnerable --include-transitive`, analyzers with security rules as errors, `WebApplicationFactory` tests with two tenants against the real database engine.
