# Control tests to copy

These catch what a scanner can't. The C# below compiled and passed on .NET 10 with a small in-memory service; replace `service` and `store` with yours, and use the real database engine for T1, T2, T3 and T6, because constraints and locks are what is being tested. `Equal` and `Throws` stand for your test framework's assertions. In another language keep the shape.

A new test must be seen failing: remove the control once and watch it.

## A provider that misbehaves

Every test below needs a fake that can charge and then lose the reply.

```csharp
public sealed class FakeProvider
{
    private readonly ConcurrentDictionary<string, (long Minor, string Currency)> _charges = new();
    private int _calls;
    public bool LoseReply;                       // charges, then times out
    public int Calls => _calls;
    public IReadOnlyDictionary<string, (long Minor, string Currency)> Charges => _charges;

    public async Task<string> ChargeAsync(string key, long minor, string currency)
    {
        Interlocked.Increment(ref _calls);
        await Task.Yield();
        var kept = _charges.GetOrAdd(key, (minor, currency));
        if (kept != (minor, currency)) throw new InvalidOperationException("same key, different request");
        if (LoseReply) throw new TimeoutException();
        return "ch_" + key;
    }
    public bool Has(string key) => _charges.ContainsKey(key);
}
```

If your provider has **no** idempotency key, make the fake create a new charge for each call. That is the world your code lives in.

## T1 One intent, one charge (PA-12, PA-16)

```csharp
provider.LoseReply = true;
var first = await service.PayAsync(orderId: 42, intentKey: "k1");
Equal("UNKNOWN", first.Status);                  // not FAILED

provider.LoseReply = false;
await Task.WhenAll(Enumerable.Range(0, 20).Select(_ => service.PayAsync(42, "k1")));
Equal(1, provider.Charges.Count);
```

## T2 The process dies (PA-18, PA-20)

Throw from the fake **after** it has charged, and again from the code between "saved" and "fulfilled". Build a new service over the same database and run the poller and the outbox worker.

Expect: one charge, payment captured, one fulfilment.

## T3 Events in a bad order (PA-10, PA-19, PA-20, PA-21)

| Send | Expect |
| --- | --- |
| pending, then success, one transaction ID | captured |
| success, then the late pending | still captured |
| the same success, 10 times in parallel | one ledger transaction, one outbox row, every reply 2xx |
| refund before capture | right final state |
| a status your map doesn't know | stays pending, alert raised |

## T4 Genuine signature, wrong payment (PA-07)

Sign with the test secret, so that the signature is valid. Change one thing at a time: amount one unit lower, another currency, another merchant account, test flag in a live setting, reference of another order. Expect each: stored, held for review, **not** fulfilled. Then no secret configured: the service refuses to start.

## T5 Lost news (PA-09, PA-22)

- Database down while a webhook arrives: 500, and the next delivery works.
- No webhook at all: the poller captures the payment within the time you promised.

## T6 Two at once (PA-23, PA-36)

```csharp
// captured 1000; two refunds of 700 at the same moment
var results = await Task.WhenAll(service.RefundAsync(paymentId, 700), service.RefundAsync(paymentId, 700));
Equal(1, results.Count(ok => ok));
Equal(700L, store.ReservedRefunds(paymentId));
```

The same shape serves a wallet with funds for one purchase, a coupon with one use left and the last item in stock. Run it many times: a race can pass by luck.

## T7 Units and splitting (PA-30, PA-32)

```csharp
public static long ToMinor(decimal major, int decimals)
{
    var scaled = major * (decimal)Math.Pow(10, decimals);
    if (scaled != decimal.Truncate(scaled)) throw new ArgumentException("more decimals than the currency has");
    return checked((long)scaled);
}
public static long[] Split(long total, int parts)
{
    var each = total / parts;
    var left = total % parts;
    return [.. Enumerable.Range(0, parts).Select(i => each + (i < left ? 1 : 0))];
}

Equal(1050L, ToMinor(10.50m, 2));                // EGP
Equal(1500L, ToMinor(1.5m, 3));                  // KWD
Equal(500L, ToMinor(500m, 0));                   // JPY
Throws<ArgumentException>(() => ToMinor(1.005m, 2));
Equal([34L, 33L, 33L], Split(100, 3));
```

`Split` is for totals of zero or more. Take the decimals from the provider's table, not only from ISO.

## T8 Renewal dates (PA-26)

```csharp
var anchor = new DateOnly(2026, 1, 31);
Equal(new DateOnly(2026, 2, 28), anchor.AddMonths(1));
Equal(new DateOnly(2026, 3, 31), anchor.AddMonths(2));   // from the anchor, not from February
```

Then run the renewal job twice, and in two instances at once: one invoice and one charge for each period.

## T9 The adapter speaks the documented language (PA-03)

For each provider keep one sample request and one sample webhook from its documentation, with the page's date. The test compares the exact text you send, and the string you sign, with the sample. `tests/` in this plugin does so for Paymob, Adyen and PayTabs.
