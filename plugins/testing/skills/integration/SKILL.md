---
name: integration
description: Load before writing or changing tests that use a real database, start the API, call another service, or check an API contract or messages - WebApplicationFactory, Testcontainers, LocalDB, Respawn, OpenAPI, Pact. Triggers - "integration test", "test the endpoint", "tenant isolation test", "اختبر الـ API", "اختبار بقاعدة بيانات".
argument-hint: "[endpoint, query, integration or path]"
---

# Integration, API and contract tests

Goal: run the code as production runs it, up to the edge of what you own. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## First

Find the existing test host, database fixture and sign-in helper, and extend them (**TE-52**). Check: engine and version in production, how migrations are applied, test framework version, what CI offers (containers only on Linux runners, LocalDB only on Windows). Read current docs when a version is newer than you know.

**With an `api-contract` or `schema` handover**, expect operations, errors, limits and compatibility, or tables, constraints, migration order and isolation needs. First send one request, or read one constraint from the real database, and compare. On a difference, ask which side is right; don't bend the test to the code. Missing error codes or limits: ask.

Never point a test at a shared, staging or production database. A fixture that deletes data must refuse any server or database name that isn't clearly for tests. If the connection setting is missing, skip visibly locally and **fail** in CI.

## Procedure

1. **Host**: the real `Program`, real middleware, real sign-in. Replace only outside services and the clock → `references/dotnet-host.md`.
2. **Database**: the production engine, created by the real migrations → `references/databases.md`.
3. **Enter through HTTP** and check three things: status and body, what is stored (with a *new* context), and what must not have changed.
4. **Every refusal has a positive twin.** "Tenant B gets 404" proves nothing until tenant A gets 200 on the same address (**TE-18**).
5. **Shared rules get a parallel test** → `references/concurrency-and-tenants.md`.
6. **Other services**: fake at the network edge plus a contract check → `references/contracts.md`.

```csharp
[Fact]
public async Task An_owner_cannot_read_or_change_an_item_of_another_restaurant()
{
    var (a, b) = (await app.SignIn("owner-a"), await app.SignIn("owner-b"));
    var id = await a.CreateItem("Tea", 10m);

    Assert.Equal(HttpStatusCode.OK, (await a.GetAsync($"/api/items/{id}")).StatusCode);       // the address is right
    Assert.Equal(HttpStatusCode.NotFound, (await b.GetAsync($"/api/items/{id}")).StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, (await b.PutAsJsonAsync($"/api/items/{id}", new { name = "X", price = 1m })).StatusCode);
    Assert.Equal(("Tea", 10m), await app.StoredItem(id));                                     // and nothing changed
}
```

## Most likely mistakes here

- **TE-19** EF Core in-memory provider or SQLite in place of SQL Server or PostgreSQL.
- **TE-20** a test setting that `Program` reads before the test can set it.
- **TE-17** the client follows the redirect to the login page and sees 200.
- **TE-11** the application refuses to start, and the expected exception type happens to match.
- **TE-12** no database or wrong system: the test returns early and is green.
- **TE-23** size limits, client address or HTTPS "tested" on the in-memory server.

## Prove it

1. Remove the guard (tenant filter, `[Authorize]`, unique index, transaction) and see the matching test fail for that reason. Put it back.
2. Run the suite twice in a row and once in parallel with itself or in another order. A second run that fails means leftovers.
3. Read the log of one refused request: was it refused by the rule that you test, or earlier?
4. Check that CI really ran them: `node "${CLAUDE_PLUGIN_ROOT}/scripts/test-report.mjs" --min-tests <n> <results>`.

If the engine isn't available here, say **not run**, give the exact command, and don't swap in another engine to get a green result. Security abuse cases: `app-security:review`; query and schema design: the `database` plugin.
