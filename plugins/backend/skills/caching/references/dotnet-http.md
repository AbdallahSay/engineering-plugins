# HybridCache, output caching, HTTP

## HybridCache

```csharp
builder.Services.AddHybridCache();            // add AddStackExchangeRedisCache(...) for a shared second level

public sealed class MenuCache(HybridCache cache, AppDb db)
{
    private static readonly HybridCacheEntryOptions Entry = new()
    { Expiration = TimeSpan.FromMinutes(10), LocalCacheExpiration = TimeSpan.FromSeconds(30) };

    public ValueTask<MenuDto?> Get(Guid tenantId, string language, CancellationToken ct) =>
        cache.GetOrCreateAsync(
            $"menu:v2:{tenantId:N}:{language}",
            async token => await Load(tenantId, language, token),
            Entry, tags: [$"tenant:{tenantId:N}"], cancellationToken: ct);

    public ValueTask Changed(Guid tenantId, CancellationToken ct) =>
        cache.RemoveByTagAsync($"tenant:{tenantId:N}", ct);      // after the commit
}
```

| Behaviour | Consequence |
|---|---|
| parallel calls for one key run the factory once, **per process** | N instances, up to N runs |
| `RemoveAsync` and tags affect this process and the shared level, **not the memory of other instances** | `LocalCacheExpiration` is your real staleness; keep it short |
| `null` is stored (measured) | "not found" stays for the full time; use a short entry or do not store it |
| an exception from the factory is not stored (measured) | good; so throw on failure instead of returning empty |
| limits: 1 MB per value, 1,024 characters per key | larger ones are silently not cached |
| values come back as copies | mark types `sealed` and `[ImmutableObject(true)]` to share one instance, only if nobody changes it |
| `AddDistributedMemoryCache` is ignored as second level | fine in development; no error |
| removal by tag is logical | the memory is freed later |

The factory runs with a token that is cancelled when **all** waiting callers have gone. Do not capture `HttpContext` in it: it may serve somebody else. A scoped `DbContext` of the first caller is used by the factory; if that request ends early while others wait, you can get `ObjectDisposedException`. For popular keys create the context from a factory inside the callback.

[Documentation](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/hybrid).

## `IMemoryCache`

Needs `SizeLimit` plus a size per entry, or it grows without end. `GetOrCreateAsync` has no protection against parallel fills. Objects are shared: changing one changes it for everyone.

## Output caching (server side)

```csharp
builder.Services.AddOutputCache(o => o.AddPolicy("PublicMenu", p => p
    .Expire(TimeSpan.FromSeconds(60))
    .SetVaryByHeader("Accept-Language")
    .Tag("menus")));
app.UseOutputCache();                          // after CORS, authentication and authorization
menu.MapGet("/{slug}", GetMenu).CacheOutput("PublicMenu");
```

- The default policy stores only 200, `GET`/`HEAD`, no `Set-Cookie`, no authenticated user, for 60 s. A policy you write can give up these protections: check it with two accounts.
- The host name is part of the key by default, which matters when tenants have their own domains. Check it if a proxy rewrites `Host`.
- All query parameters vary the entry by default. `?utm_source=…` then creates new entries: list the parameters that count with `SetVaryByQuery`.
- The store is the memory of one process: 100 MB in total, 64 MB per body. Redis is possible.
- It has a lock against stampedes. Evict with `IOutputCacheStore.EvictByTagAsync`.

[Documentation](https://learn.microsoft.com/en-us/aspnet/core/performance/caching/output).

## HTTP headers

| Response | Header |
|---|---|
| private or after sign-in | `Cache-Control: private, no-store` |
| public page that changes | `public, max-age=0, s-maxage=60, stale-while-revalidate=300` plus `ETag` |
| file with a hash in its name | `public, max-age=31536000, immutable` |
| error | `no-store`, or a few seconds |

- `no-cache` means "ask before use", not "do not store".
- `Vary` lists every request header that changes the body: `Accept-Language`, `Accept-Encoding`. `Vary: Cookie` makes a CDN cache useless. Language in the address is better than in a header, also for search engines.
- `ETag` saves transfer, not computation, unless you compute it from a version number.
- What a browser or CDN has stored you cannot delete from the server; CDNs have a purge API, browsers do not. Never give a long `max-age` to an address that keeps its name.
- Some CDNs cache by file ending or by their own rules and ignore your headers. Look at the real response from outside: `curl -sI`, fields `Age`, `Cache-Control`, `CF-Cache-Status` or `X-Cache`.

## Redis

One `ConnectionMultiplexer` for the process, not per request. Set `maxmemory` and an eviction policy. `KEYS` blocks the server: use `SCAN` or do not search at all. Set value and expiry in one command (`SET key value EX 60`): two commands leave immortal keys when the process stops between them.
