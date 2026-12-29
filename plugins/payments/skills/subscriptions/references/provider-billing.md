# When the provider runs the billing

Read on 2026-12-28 on official pages. Open the live page before coding.

## Stripe Billing

| Fact | Consequence |
| --- | --- |
| The period moved from the subscription to its items in API version [2025-03-31](https://docs.stripe.com/changelog/basil/2025-03-31/deprecate-subscription-current-period-start-and-end) | Read `items.data[].current_period_end`; items may differ |
| In the same version an invoice can have [several payments](https://docs.stripe.com/changelog/basil/2025-03-31/add-support-for-multiple-partial-payments-on-invoices); `invoice.payment_intent` is gone | Read the invoice's payments |
| Extend access on `invoice.paid` **and** subscription status `active` ([webhooks](https://docs.stripe.com/billing/subscriptions/webhooks)) | A paid invoice alone may not make it active |
| `past_due` keeps making invoices; `unpaid` and `canceled` mean stop access | Map each status; no default to "active" |
| `incomplete` lasts 23 hours for the first payment | No access before that payment |
| No good answer to `invoice.created` delays finalising by up to 72 hours | A broken webhook endpoint delays revenue |
| About an hour passes between a created invoice and its payment | Add usage lines before that |
| The anchor of 31 January gives the last day of shorter months, then returns to 31 ([billing cycle](https://docs.stripe.com/billing/subscriptions/billing-cycle)) | Don't compute dates beside it |
| Smart Retries default to up to 8 tries in 2 weeks, and skip hard declines until a new method exists ([retries](https://docs.stripe.com/billing/revenue-recovery/smart-retries)) | Switch off your own retry job |
| A new card must be set where the failed one was: subscription or customer | Otherwise the retry uses the old card |
| Test clocks move at most two intervals at a time ([test clocks](https://docs.stripe.com/billing/testing/test-clocks)) | Step month by month in tests |

The dashboard decides what follows the last failed retry: cancel, `unpaid`, or leave `past_due`. Ask the owner, then check that the setting is the same in test and live mode.

## Regional gateways

| Provider | Known | Not confirmed |
| --- | --- | --- |
| Paymob | A subscription module exists, and its [test tool](https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/webhook-testing-tool) receives subscription callbacks | How that callback is signed: ask Paymob, and until then query the API before acting |
| MyFatoorah, PayTabs, Tap, Moyasar | Saved cards or tokens are offered in some form | Merchant-initiated renewals usually need approval for your account. Ask in writing |

With token billing you run the clock: `cycle-and-dunning.md`.

## Consent for later charges

A renewal is a merchant-initiated transaction. Stripe's [page on it](https://docs.stripe.com/payments/cits-and-mits) asks for the customer's agreement to the series of payments, the cancellation policy, and a record of that agreement. The first payment, or a zero-amount setup, happens while the customer is present and can authenticate. Store the network transaction reference when the provider returns one.

## Reconcile the two sides

Daily: provider subscriptions active and not in ours; ours active and not there; period end that differs; paid there and no access here. Missed events are normal. The comparison is what finds them.
