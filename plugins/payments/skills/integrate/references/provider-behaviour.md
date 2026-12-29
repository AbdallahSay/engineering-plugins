# Provider behaviour: retries, keys, refunds

Checked on 2026-12-28 on the linked official pages. These numbers change: open the page before writing one into code.

## Webhook delivery

| Provider | Retries | Note |
| --- | --- | --- |
| [Stripe](https://docs.stripe.com/webhooks) | up to 3 days live; 3 times over a few hours in a sandbox | no order; may repeat |
| [PayPal](https://developer.paypal.com/api/rest/webhooks/rest/) | up to 25 times over 3 days | port 443 only |
| [Adyen](https://docs.adyen.com/development-resources/webhooks/handle-webhook-events) | queued when there is no good reply within 10 seconds | duplicates share `eventCode` and `pspReference`; use the latest details |
| [MyFatoorah](https://docs.myfatoorah.com/docs/webhook-v2) | at most 5, up to 180 seconds apart | a longer outage loses events: poll |
| [Moyasar](https://docs.moyasar.com/api/other/webhooks/webhook-reference) | 5 more, after 1, 10 and 30 minutes, 1 and 2 hours | then dropped |
| [PayTabs IPN](https://support.paytabs.com/en/support/solutions/articles/60000710069) | up to 5 | the per-request callback is sent once |
| Paymob, Tap, Fawry | not found | assume one delivery |

With most regional gateways a few hours of downtime loses events for good. The poller is not optional.

## Idempotency

| Provider | How | Kept for |
| --- | --- | --- |
| [Stripe v1](https://docs.stripe.com/api/idempotent_requests) | `Idempotency-Key`, up to 255 characters | at least 24 hours; a stored 500 is replayed |
| [Stripe v2](https://docs.stripe.com/api-v2-overview) | same header | 30 days; failed requests run again |
| [Adyen](https://docs.adyen.com/development-resources/api-idempotency) | `idempotency-key`, up to 64 characters | 7 to 14 days; not shared between regional endpoints |
| [PayPal](https://developer.paypal.com/api/rest/reference/idempotency/) | `PayPal-Request-Id`, up to 38 characters | differs for each API; not every API has it |
| [MyFatoorah](https://docs.myfatoorah.com/docs/idempotency) | `Idempotency-Key` | **250 minutes** |
| [Tap](https://developers.tap.company/docs/idempotency) | `reference.idempotent` | 24 hours |
| [Moyasar](https://docs.moyasar.com/api/idempotency) | `given_id`, a UUID that becomes the payment ID | reuse for another payment is refused |
| Paymob, PayTabs, Fawry | not found | treat as none |

What follows:

- **Save your own key with the attempt.** SDK-made keys don't survive a restart.
- **After the key's lifetime, don't repeat with the old key or a new one.** Query, then decide. A key past its time is a new charge.
- **"In progress" (409 at Stripe) means wait and repeat with the same key.** A new key at that moment is a second charge.
- **A 5xx is unknown, not failed.** Stripe calls it indeterminate.
- **No key at all**: save the attempt, send your reference, and on a lost answer search the provider by that reference. Only a clear "not found", some minutes later, allows another try.

## Refunds and holds at Stripe

- A [refund](https://docs.stripe.com/refunds) comes from your available balance, may wait when that is short, and can fail after it was accepted. Fees aren't returned. It goes only to the original method.
- With a dispute open the money is already claimed: answer the dispute.
- Online holds usually last 7 days, less for merchant-initiated Visa. Read `capture_before` on the charge instead of counting days.

Other providers: read their page for the same four questions. Where from, how long, can it fail, what about fees?

## Questions for a provider with thin documentation

Ask in writing and keep the answer with its date:

1. Which fields are signed, in which order, for each callback type?
2. How often is a callback repeated, and for how long?
3. What happens when the same reference is sent twice?
4. How do I look a payment up by **my** reference?
5. Which states can follow "success", and how will I hear of them?
6. Which file has fees and settlement, and in what time zone?
