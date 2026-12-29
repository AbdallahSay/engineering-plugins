# Access control

The most common serious hole, and scanners rarely find it.

## Four checks on every operation

1. **Signed in?** Global default, not per endpoint.
2. **Allowed to do this?** Role or permission, on the server.
3. **To this object?** Ownership or membership, inside the query.
4. **To these fields?** A separate request type per audience.

Hiding a button is not a check. A route guard in the browser is for comfort only.

## Tenant isolation, in layers

| Layer | Purpose |
| --- | --- |
| Scope from the signed-in membership | The only source of truth |
| Query requires scope as an argument | Forgetting it doesn't compile |
| Global query filter | Net under mistakes; SQL sent outside the entity set and explicit bypasses skip it |
| Row-level security in the database | Holds when the application forgets. Only if the application's role neither owns the table (or `FORCE` is set) nor bypasses policies, and the tenant is set per transaction, because connections are reused |
| Composite foreign keys `(tenant_id, id)` | The database refuses a link across tenants |
| Tests with two tenants | Proof |

Places people forget: exports, search, counts, background jobs, caches, file paths, notifications, "recent items", and IDs **inside** the body (`categoryId` of another tenant).

Cache keys include the tenant and everything that changes the answer. Never put a signed-in response in a shared cache.

## IDs and links

Random IDs reduce guessing; they never replace the check. A share link is a credential: long, random, limited in scope, revocable, with an expiry if the content is sensitive.

## Admin and support

Separate role, multi-factor sign-in, short sessions, every action recorded. "Sign in as customer" needs a reason, a visible banner and a record, and cannot change credentials.

## Tests

For each endpoint: anonymous → 401; wrong role → 403; other tenant's ID in path, query **and body** → 404 with no change; list and export contain nothing foreign; suspended account → denied on the next request.
