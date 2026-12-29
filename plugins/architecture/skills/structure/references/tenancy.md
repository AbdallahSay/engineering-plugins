# Tenancy in the structure

Threats and tests for tenant isolation belong to `app-security`; keys, indexes and filters to `database`. Here: where tenancy lives in the code, so that forgetting it is difficult.

## Decide first

| Level | Structure consequence |
| --- | --- |
| Shared tables with a tenant key | Every module's data access takes the scope; one mechanism for all |
| Schema per tenant | Migrations loop over tenants; the model or connection depends on the tenant |
| Database per tenant | Connection chosen at the edge; screens across tenants need another path |

Changing the level later touches everything. Changing where the scope is resolved is cheap if there is one place.

## One mechanism

1. The **edge** (middleware, endpoint filter, job runner, message consumer) resolves the tenant from the signed-in membership, the address or the message envelope, and verifies it.
2. It creates one immutable value that lives as long as the operation.
3. Data access **requires** it. A constructor that can't be called without a scope beats a convention.
4. Modules receive the scope; they never read claims or headers themselves.

```csharp
public readonly record struct TenantId(Guid Value);

// There is no way to hold a scope without a tenant.
public sealed class TenantScope
{
    private TenantScope(TenantId id) => Id = id;
    public TenantId Id { get; }
    public static TenantScope For(TenantId id) =>
        id.Value == Guid.Empty ? throw new ArgumentException("Tenant is required.", nameof(id)) : new(id);
}
```

Refusing an empty tenant matters. A nullable tenant that means "no filter" turns every missing registration into a leak (AR-16). `default(TenantId)` holds an empty Guid, which is why the check sits in `For`.

## Three kinds of code

Name them in the structure, because mixing them is how leaks start:

- **Tenant code**: the default. Scope required.
- **Platform code**: provisioning, support, billing across tenants. Its own module or folder, permission and data access class. A reviewer can find every cross-tenant query by listing one folder.
- **Public code**: anonymous visitors. The tenant comes from the address; only published fields leave. Separate response types, never the owner's type with fields removed.

Rule for the check: tenant and public modules must not reference the platform module.

## Places that lose the scope

- Background jobs: the request ended, and the scope with it. Put the tenant in the job's arguments and rebuild the scope in the runner.
- Events and outbox rows: tenant in the envelope, set by the publisher.
- Caches: the tenant is part of the key, added by one helper.
- Singletons that capture a scoped tenant service: the first tenant stays for everyone.
- New service scopes and parallel work: a new scope has a new, empty holder.
- Raw SQL, reports, exports, file paths, search indexes.

## Per-tenant differences

Settings and switches are data: read them once per operation into a typed object. `if (tenantId == …)` in a module is a fork; replace it by a named setting. A tenant that needs its own code path in many modules is a product decision for the owner, not an `if`.
