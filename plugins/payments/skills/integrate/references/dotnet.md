# .NET notes

Use only in .NET projects. Check the installed versions first.

- **Raw body**: read `Request.Body` into bytes before any model binding, verify, then parse those same bytes. Set a request size limit.
- **Compare** with `CryptographicOperations.FixedTimeEquals` on decoded bytes.
- **Money**: `long` minor units plus currency in a `readonly record struct Money`; `decimal` at the edges; never `double`. Configure the EF Core mapping explicitly.
- **Idempotency**: insert, `SaveChangesAsync`, and catch `DbUpdateException` for the unique violation (PostgreSQL `23505`, SQL Server `2601` and `2627`). Don't `AnyAsync` first.
- **State change**: `ExecuteUpdateAsync` with the allowed current statuses in the `Where`; zero rows means someone else got there. **It commits on its own** unless a transaction is open, so call `BeginTransactionAsync` first and put the status change, ledger, outbox and `processed_at` in it. Otherwise a crash after the update leaves a captured payment that is never posted or fulfilled, and the retry thinks the work is done.
- **Execution strategy**: with `EnableRetryOnFailure`, wrap the transaction in `CreateExecutionStrategy().ExecuteAsync(...)` and keep the provider call outside it.
- **HTTP**: a typed client with a timeout. The standard resilience handler retries all methods by default: turn that off for unsafe methods (`DisableForUnsafeHttpMethods`) unless you send an idempotency key. Hedging sends copies by design: never on charges.
- **Rounding**: `Math.Round` rounds halves to even by default. Pass `MidpointRounding` and write down the rule.
- **Stripe.net** checks that the event's API version matches the library's, and throws otherwise. Create the endpoint with the version of your library rather than switching the check off.
- **Cancellation**: don't pass `HttpContext.RequestAborted` to the step that saves the provider's answer.
- **Workers**: a `BackgroundService` claiming rows with `FOR UPDATE SKIP LOCKED` (PostgreSQL) or `READPAST, UPDLOCK` (SQL Server).
- **Culture**: format amounts with `CultureInfo.InvariantCulture`; an Arabic or German server culture will otherwise change separators inside a signature string.
- **Secrets**: user-secrets locally, a vault in production, validated at startup with `ValidateOnStart`.
- **Logging**: log IDs, never payloads. Check that HTTP client logging isn't printing headers or bodies.

```csharp
app.MapPost("/webhooks/paymob", async (HttpRequest req, PaymobWebhook hook, CancellationToken ct) =>
{
    using var ms = new MemoryStream();
    await req.Body.CopyToAsync(ms, ct);
    if (!hook.TryVerify(ms.ToArray(), req.Query["hmac"], out var evt)) return Results.Unauthorized();
    await hook.StoreOnceAsync(evt, ct);   // unique (provider, event_key); a duplicate is fine
    return Results.Ok();
});
```
