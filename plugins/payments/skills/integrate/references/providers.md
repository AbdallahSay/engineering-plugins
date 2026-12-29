# Providers

Last checked on **2026-12-28**. **Official** means taken from the provider's own documentation, **second-hand** means from a third party: confirm it in the sandbox. Always open the live page before coding. Retry counts, key lifetimes and refunds: `provider-behaviour.md`. `verify-webhook.mjs` implements the schemes marked ✓.

| Provider | Signature | Compared with | Source |
| --- | --- | --- | --- |
| Stripe ✓ | HMAC-SHA256 over `timestamp.rawBody`, hex | `v1` in `Stripe-Signature` | [Official](https://docs.stripe.com/webhooks) |
| Paymob ✓ | HMAC-SHA512 over 20 ordered field values, hex | `hmac` query parameter | [Official](https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/hmac/hmac-transaction-callback) |
| MyFatoorah ✓ | HMAC-SHA256 over `key=value,key2=value2`, base64 | `MyFatoorah-Signature` header | [Official](https://docs.myfatoorah.com/docs/webhook-signature) |
| Tap ✓ | HMAC-SHA256 over concatenated `x_…` labels and values | `hashstring` header | [Official](https://developers.tap.company/docs/webhook) |
| Moyasar | No HMAC described; a shared `secret_token` in the body | Your configured token | [Official](https://docs.moyasar.com/api/other/webhooks/webhook-reference) |
| Adyen ✓ | Standard webhooks: HMAC-SHA256, base64, over eight values joined by `:` | `additionalData.hmacSignature`; some other webhooks sign the body in a header | [Official](https://docs.adyen.com/development-resources/webhooks/secure-webhooks/verify-hmac-signatures) |
| PayPal | Certificate signature over `transmissionId\|time\|webhookId\|crc32(rawBody)`, or their verification API | `paypal-transmission-sig` header | [Official](https://developer.paypal.com/api/rest/webhooks/rest/) |
| PayTabs ✓ | HMAC-SHA256 over the raw body with the profile's server key, hex | `Signature` header | [Official](https://support.paytabs.com/en/support/solutions/articles/60000718961), dated 2022 |
| Fawry | SHA-256 over fields plus the secure key, in `messageSignature` | In the body | **Unconfirmed**: the official site could not be reached. Get the field list from Fawry |

## Stripe

- New integrations: Stripe now recommends [thin events](https://docs.stripe.com/webhooks), which carry an ID to fetch. Snapshot events still work; use a separate endpoint for each kind.
- Needs the raw body. Libraries allow five minutes of clock difference by default.
- Delivery may repeat, isn't ordered, and is retried for up to three days in live mode. Don't use `created` to order events.
- Two different event objects can describe the same thing: also deduplicate on `data.object` ID plus `type`.
- API v1 idempotency keys can be removed once they're at least 24 hours old, and v1 replays even a stored 500. So for a later retry, query first.
- Use Checkout or the Payment Element with PaymentIntents. Fulfil from the webhook.

## Paymob

- Two callbacks. **Processed** is a server POST: build on this. **Response** is the customer's browser GET: display only.
- Signed values, in this order, joined with nothing between them: `amount_cents, created_at, currency, error_occured, has_parent_transaction, id, integration_id, is_3d_secure, is_auth, is_capture, is_refunded, is_standalone_payment, is_voided, order.id, owner, pending, source_data.pan, source_data.sub_type, source_data.type, success`.
- `error_occured` really is spelled that way. Booleans are lowercase `true` and `false`. In the GET callback the names are `id` and `order_id`.
- `success: false` with `pending: true` means waiting, not failed.
- **`success: true` alone doesn't mean paid.** Second-hand, from [Hookdeck's notes](https://hookdeck.com/webhooks/skills/paymob-webhooks.md); confirm each in the sandbox:

  | Fields | Treat as |
  | --- | --- |
  | `success: true`, `is_auth: true`, `is_capture: false` | Funds held only: don't fulfil as paid |
  | `is_voided: true` or `is_refunded: true` | Void or refund, never a new payment |
  | `success: true`, none of the above | Paid |
  | `success: false`, `pending: true` | Waiting |
  | `success: false`, `pending: false` | Declined |

  The provider also calls back after refunds, voids and captures. If `has_parent_transaction` is true, handle it as an action on an earlier transaction.
- `merchant_order_id` is **not** among the signed fields. Find the attempt by the signed `order.id` you stored when creating the payment.
- `obj` also has refunded and captured amounts, for partial actions. They aren't signed: query before relying on them.
- The callback comes when a transaction succeeds or is declined. A customer who leaves the page may produce none, so the poller is part of the integration.
- Saved-card (`TOKEN`) callback, [official](https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac/hmac/hmac-card-token-callback): `card_subtype, created_at, email, id, masked_pan, merchant_id, order_id, token`, joined the same way. Signing of subscription callbacks: not found in the documentation; ask Paymob.

## Tap

The charge string is `x_id{id}x_amount{amount}x_currency{currency}x_gateway_reference{…}x_payment_reference{…}x_status{status}x_created{created}`, keyed with the secret API key. Invoices use a different set. The amount must carry the currency's standard decimals (`1.00` SAR, `1.000` KWD), which is the usual cause of a mismatch. Their PHP sample compares with `==`; use a constant-time comparison.

## MyFatoorah

Field order differs per event type. Null becomes an empty string. [Webhook V2](https://docs.myfatoorah.com/docs/webhook-v2) is the recommended version and requires the secret key; in V1 the signature is optional, so switch it on.

V2 `PAYMENT_STATUS_CHANGED` signs `Invoice.Id, Invoice.Status, Transaction.Status, Transaction.PaymentId, Invoice.ExternalIdentifier`. **The amount isn't signed**: query it. `REFUND_STATUS_CHANGED` signs `Refund.Id, Refund.Status, Amount.ValueInBaseCurrency, ReferencedInvoice.Id`. `Event.Reference` is unique for each webhook: use it as the event key.

## Moyasar

Compare `secret_token` in constant time, then fetch the payment from the API before fulfilling, because a token in the body doesn't protect the other fields. The body has an event `id` and a `live` flag: check both.

## PayTabs

- Two server messages: the *callback* URL sent with each request (once), and the *IPN* configured in the dashboard (each event, retried). [IPN](https://support.paytabs.com/en/support/solutions/articles/60000710069) needs HTTPS and a 200.
- Only response status `A` is a success. Second-hand: it is in `payment_result.response_status`, and `tran_type` varies in case.
- The browser's return is a form POST with its own `signature`: remove that field and the empty ones, sort by name, URL-encode, HMAC-SHA256 with the server key. Their printed example passes in our tests. Display only.

## Adyen

Join `pspReference:originalReference:merchantAccountCode:merchantReference:value:currency:eventCode:success`, empty for missing. The key is hexadecimal text and must be **decoded** first: the usual cause of a mismatch. `live` is the text `"false"`, which is truthy in JavaScript. New keys differ between test and live; accept the old one for a while after a change.

## PayPal

The CRC32 is over the raw bytes, in decimal. The certificate comes from the `paypal-cert-url` header: accept only a PayPal host over HTTPS, or a forger will supply their own. A [2011 study](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/caas-oakland-final.pdf) broke a payment SDK that way. The webhook ID comes from your configuration, never from the message.

## Currency decimals

| Decimals | Examples |
| --- | --- |
| 0 | JPY, KRW, VND, XOF, XAF, CLP, ISK, UGX |
| 2 | EGP, SAR, AED, QAR, USD, EUR |
| 3 | KWD, BHD, OMR, JOD, TND, IQD, LYD |

From the [ISO 4217 list](https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml) of September 2026. Providers differ from it in places, for example Stripe takes ISK and UGX with two decimals and Adyen treats IDR as having none: see [Stripe's special cases](https://docs.stripe.com/currencies) and [Adyen's table](https://docs.adyen.com/development-resources/currency-codes). Some APIs take major units ("10.50"), some minor (1050). Convert in one tested function per provider.
