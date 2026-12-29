# Talking to the provider: PA-01 to PA-15

Each entry: what gets written and why it looks right · how it breaks · how to find it · the correct form. *Documented* has a source; *Judgement* is experience. `UPPER_CASE` names are rules of `scan-payments`; tests are in `skills/review/references/control-tests.md`.

### PA-01 Invented method, field or package
A plausible `client.payments.refundPartial()` or a gateway "SDK" from a registry search. · It fails on the first real call, or the package belongs to a stranger and sits beside your keys. · Compile against the pinned SDK; open the package page from the provider's own documentation. · The provider's official SDK, or plain HTTP to the documented endpoint. *Judgement.*

### PA-02 Yesterday's API
Code from a tutorial or from memory: `subscription.current_period_end`, `invoice.payment_intent`. It compiled last year. · Stripe removed both in version 2025-03-31; in untyped code the value is now empty and access never expires, or always does. · REMOVED_FIELD; pin the API version and read the changelog up to it. · Read the period from the subscription item, payments from the invoice's payment list. *Documented*: [periods](https://docs.stripe.com/changelog/basil/2025-03-31/deprecate-subscription-current-period-start-and-end), [invoices](https://docs.stripe.com/changelog/basil/2025-03-31/add-support-for-multiple-partial-payments-on-invoices).

### PA-03 One provider's habits applied to another
Minor units sent to an API that takes "10.50", Stripe's retry rules assumed for a regional gateway. · Charges a hundred times too large or small; keys that expire in 250 minutes treated as good for a day. · A test per adapter that compares the exact request with the documented sample. · Take units, key lifetime and status names from that provider's page (`integrate/references/providers.md`). *Documented*: [MyFatoorah's 250 minutes](https://docs.myfatoorah.com/docs/idempotency).

### PA-04 Signature checked on a rebuilt body
`JSON.stringify(req.body)` or a serialised DTO goes into the HMAC. The JSON looks the same. · Spaces, key order or number format differ: every real webhook is refused, and the next "fix" removes the check. · REPARSED_BODY; test with a body that has odd spacing. · Verify the raw bytes, then parse those bytes. *Documented*: [Stripe](https://docs.stripe.com/webhooks), [PayPal](https://developer.paypal.com/api/rest/webhooks/rest/).

### PA-05 Signature compared with `==`
It returns the right answer in every test. · The time taken can leak how much matched. Some provider samples do it too. · UNSAFE_COMPARE. · A constant-time comparison on equal lengths. *Documented*: [FixedTimeEquals](https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.cryptographicoperations.fixedtimeequals).

### PA-06 A check that opens when it is not configured
`secret || ''`, or `SkipSignatureCheck` for local work. Makes the demo run. · An empty secret is a secret everyone knows; the flag reaches production. · SECRET_FALLBACK, VERIFY_OFF; the test "no secret, valid-looking body, expect refusal". · Stop at startup when the secret is missing. No switch: sign the test bodies. *Judgement.*

### PA-07 A valid signature taken as "this order is paid"
The webhook verifies, so the order is fulfilled. · The message can be genuine and still be about a cheaper order, another currency, test mode or another merchant's account. Researchers bought goods this way in 2011. · Test: signed event with a lower amount, then with another account. · Match reference, amount, currency, live flag and merchant account. *Documented*: [How to Shop for Free Online](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/caas-oakland-final.pdf).

### PA-08 The return page marks the order paid
`?success=true` arrives after a real payment, so it works in the demo. · Anyone can type that URL. Customers who close the tab are never recorded. · REDIRECT_TRUST; open the URL by hand. · The page reads your own status; a webhook or a server query decides. *Documented*: [Stripe fulfilment](https://docs.stripe.com/checkout/fulfillment).

### PA-09 200 for an event that was lost
A `catch` that logs and returns OK, "so that the provider stops retrying". · The one copy of the news is thrown away: paid, never delivered. · SWALLOWED_WEBHOOK; the test with the database down. · 2xx only after the event is stored. Otherwise 500. *Documented*: [Adyen](https://docs.adyen.com/development-resources/webhooks/handle-webhook-events) says store, accept, then process.

### PA-10 Events deduplicated by the wrong key
Unique on transaction ID. Neat, and it stops duplicates. · The second event for the same transaction (pending, then paid, then refunded) is dropped as a duplicate. · Test: pending then success with one ID. · The provider's event ID; without one, a key that includes the state (`integrate/references/webhooks.md`). *Judgement.*

### PA-11 The HTTP layer retries a charge
`AddStandardResilienceHandler()`, or a retry wrapper around every call. Good practice elsewhere. · It repeats POST by default, and hedging sends copies on purpose: two charges where the provider has no key. · RETRIES_POST; count calls at the fake provider. · No automatic retry of unsafe methods; repeat only with the saved key. *Documented*: [.NET resilience](https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience).

### PA-12 A new idempotency key for each try
`idempotencyKey: uuid()` inside the function that is retried. The header is there, so the review passes. · Each try is a new charge to the provider. SDK-made keys have the same limit across restarts. · FRESH_KEY; the test "same intent twice, one charge". · Save the attempt first; its ID is the key. *Documented*: [Stripe low-level errors](https://docs.stripe.com/error-low-level).

### PA-13 A timeout nobody chose
No timeout, or one inherited from a shared client. · Too long and the pool fills; shorter than the provider's own time and good payments look failed. In one published case 2 s met a provider that needed 3. · Ask what the value is and why. · A stated timeout above the provider's normal worst case, and `UNKNOWN` after it. *Documented*: [the case](https://www.infoworld.com/article/4191741/why-an-idempotency-key-isnt-an-idempotency-guarantee.html), a composite.

### PA-14 Live and test keys mixed, or a key in the code
A live key in a sample file, a fallback to it, or one setting for both. · Tests charge real cards, or the shop accepts test cards. · SECRET; a startup check that key mode matches environment. · Keys in a secret store, separate for each environment; compare the event's live flag. *Judgement.*

### PA-15 Card data passing through our code
A form with `cardNumber` posted to our API, or the request body logged. Simple to write. · PCI scope grows to the whole system, and CVV may not be stored after authorisation at all. · CARD_DATA; search logs for 13 to 19 digits. · The provider's page or iframe; store token, brand and last four. *Documented*: [PCI document library](https://www.pcisecuritystandards.org/document_library/).
