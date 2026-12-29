# Webhooks

## Receiving

```csharp
app.MapPost("/webhooks/shipping", async (HttpRequest request, ShippingSignature signature, AppDb db, TimeProvider time, CancellationToken ct) =>
{
    using var buffer = new MemoryStream();
    await request.Body.CopyToAsync(buffer, ct);                  // body limit set on the endpoint
    var raw = buffer.ToArray();
    if (!signature.IsValid(raw, request.Headers)) return Results.Unauthorized();

    // store first, work later
    db.Add(new WebhookDelivery { Source = "shipping", EventId = signature.EventId(raw), Body = raw, ReceivedAt = time.GetUtcNow() });
    try { await db.SaveChangesAsync(ct); }
    catch (DbUpdateException e) when (e.IsUniqueViolation()) { }  // sent before: still a success
    return Results.Ok();
}).AllowAnonymous().DisableAntiforgery().WithMetadata(new RequestSizeLimitAttribute(256 * 1024));
```

1. **Check the signature over the raw bytes**, before any parsing. Reading the JSON and writing it again changes the bytes. Compare with `CryptographicOperations.FixedTimeEquals`. If a timestamp is signed, refuse old ones (about 5 minutes). Take the algorithm and the fields from the provider's documentation; do not guess them.
2. **Store, answer 2xx, then process** in a worker. Providers wait only a few seconds, and then send again.
3. **Repeats are normal:** unique `(Source, EventId)`. If there is no event ID, hash the body.
4. **Order is not guaranteed:** use a version or fetch the current state from the provider. Fetching also protects from forged content.
5. **2xx only when stored.** Database down: 500, so that they try again. For an event type you do not know: 200 and a log line, or they will disable your endpoint.
6. **Find lost ones:** a daily comparison with the provider's list. Webhooks do get lost, on their side or during your outage.
7. **Tenant:** from the account in the verified message or a per-tenant secret, not from a parameter in the address alone.

Framework traps: body parsers that consume the stream (Express: `express.raw()` on this route before `express.json()`), CSRF filters, login redirects, proxies that change the body, and a CDN bot check in front of the route.

**Testing:** the provider's CLI or sandbox to a tunnel, plus recorded deliveries as test files with a test secret. Test: valid, wrong signature, changed body, repeated, older after newer, unknown type.

## Sending

If you offer webhooks to customers:

| Topic | Decision |
|---|---|
| source | outbox row per event, delivery row per receiver, so one dead receiver does not hold up the others |
| retries | growing pauses over 1 to 3 days, then disable the receiver and tell its owner |
| timeout | 5 to 10 s; read no more than a few kilobytes of the answer |
| signature | HMAC over timestamp and body; two secrets valid at once for rotation |
| identity | stable event ID in header and body; the same for each retry |
| content | small: type, ID, time, version. Let the receiver fetch details with its own permission |
| target address | HTTPS only; refuse private networks at connection time, not only when saving: `app-security` |
| help for them | a log of deliveries with status, and a button to send again |

Describe in the documentation that events repeat and arrive out of order. Your customers' developers will assume the opposite.

## Polling instead

When the provider has no webhooks or you cannot be reached: ask for changes since a cursor from **their** reply, not since your clock. Overlap by some minutes and rely on idempotent handling. Store the cursor in the transaction of the processed page. Give the poller a lease, so that two instances do not both run it.
