# Access and data

Control numbers: 1 impossible, 2 automatic check, 3 test, 4 review question. "Judgement" marks experience rather than documentation.

### SX-01 Signed in, so allowed
**Writes** `[Authorize]` and then `Find(id)`. **Looks right** because the endpoint is protected. **Breaks** when a customer changes the number in the address and reads someone else's record.
**Detect** for each ID in a path, query or body, find the line that ties it to the caller. `scan-security` lists public endpoints (`PUBLIC_ENDPOINT`); a missing owner check is invisible to it.
**Instead** load by ID and owner in one query; answer 404 for both "not yours" and "not there".
**Control (3)** "Another tenant" and "Only reviewed endpoints" in `references/control-tests.md`. [Broken access control is first in the OWASP Top 10](https://top10.owasp.org/2025/0x00_2025-Introduction/).

### SX-02 Customer scope taken from the request
**Writes** `X-Tenant-Id` or `req.body.tenantId` into the query. **Looks right** because the filter is there and the demo separates customers. **Breaks** when the caller sends another number.
**Detect** `TENANT_FROM_REQUEST`; follow the scope value back to its origin.
**Instead** read it from the server-side membership. If a user belongs to several customers, the value in the request only *selects* one, and membership is checked.
**Control (1)** a scope type that only the membership service can create, required by every query method. [Documented](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html).

### SX-03 The caller can set every field
**Writes** the entity as the request type, `Object.assign(user, req.body)`, or JSON Patch on the entity. **Looks right**: short, and new fields work at once. **Breaks** when someone adds `"role": "admin"` or `"price": 0`.
**Detect** `ENTITY_BOUND`; compare the bound type with the fields on the form.
**Instead** one request type per operation with only the allowed fields; copy them by name.
**Control (1)** the request type has no such property; "Extra fields" proves it. Documented for [JSON Patch](https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-10.0).

### SX-04 The check lives in the wrong place
**Writes** a hidden button, a route guard, or one check in middleware. **Looks right** because clicking around proves it. **Breaks** with one direct request. In 2025 a header let requests skip Next.js middleware entirely ([post-mortem](https://vercel.com/blog/postmortem-on-next-js-middleware-bypass)).
**Detect** call the API without the interface.
**Instead** check where the data is read or changed; earlier checks are for comfort and speed.
**Control (3)** anonymous and wrong-role request per endpoint.

### SX-05 The tenant filter silently disappears
**Writes** a second `HasQueryFilter` for soft delete, plain `IgnoreQueryFilters()` to show deleted rows, or raw SQL. **Looks right**: it compiles, and one customer's test data looks fine. **Breaks** by showing everyone's rows. Measured on EF Core 10: with two unnamed filters only the last one applied, and both tenants' rows came back.
**Detect** `FILTER_REPLACED`, `FILTER_OFF`.
**Instead** named filters, `HasQueryFilter("tenant", …)`, and `IgnoreQueryFilters(["soft"])` naming only what you mean. Before EF Core 10, one combined expression.
**Control (2, 3)** the script plus "Another tenant". [Documented](https://learn.microsoft.com/en-us/ef/core/querying/filters).

### SX-06 A database policy that lets everyone in
**Writes** `USING (true)`, a policy on `user_metadata`, or a service key in the browser because "permission denied" went away. **Looks right** because row security is on and a checker sees a policy. **Breaks** as open tables: one 2025 scan of 1,645 generated applications found 170 with inadequate policies ([statement](https://mattpalmer.io/posts/2025/05/statement-on-CVE-2025-48757/)).
**Detect** `ROW_POLICY_OPEN`; query with the real role, once as each customer and once with no session.
**Instead** a policy that names the owner. In PostgreSQL the table owner skips policies unless `FORCE` is set, and superusers and `BYPASSRLS` roles always do.
**Control (3)** a test that connects with the application's own role. [Documented](https://www.postgresql.org/docs/current/ddl-rowsecurity.html).

### SX-07 The answer tells too much
**Writes** "No account with this e-mail", 403 for someone else's record, or the whole entity as JSON. **Looks right** because it is helpful. **Breaks** when a script lists your customers, or reads the fields the screen never shows.
**Detect** compare the replies for an existing and an invented value; read the raw JSON.
**Instead** the same reply and similar time; a response type per audience.
**Control (3)** abuse tests 2, 9 and 18 in the `review` skill. Judgement; honest sign-up forms may choose otherwise, with a limit.

### SX-08 One person's answer cached for another
**Writes** a cache key without the tenant or user, a module-level variable in server rendering, or public caching on a signed-in page. **Looks right** with one tester. **Breaks** with two people at the same time.
**Detect** list everything that changes the answer and compare it with the key.
**Instead** tenant, user or role, and language in the key; `no-store` for private pages; request-scoped state.
**Control (3)** two customers, parallel requests (abuse test 8). Judgement.

### SX-09 An error counts as permission
**Writes** `catch { return true; }`, or a limiter that allows everything when its store is down. **Looks right** because "a failure must not block customers". **Breaks** when the attacker can cause the failure.
**Detect** `FAILS_OPEN`; make the dependency fail and call again.
**Instead** a failed check means no. If the business prefers availability for a limiter, write that down as an accepted risk.
**Control (2, 3)** the script, plus a test in which the check throws. [Failing open is part of A10 in the OWASP Top 10](https://owasp.org/Top10/2025/A10_2025-Mishandling_of_Exceptional_Conditions/).
