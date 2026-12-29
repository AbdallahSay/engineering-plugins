# Flows

## Pay

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Our API
  participant D as Database
  participant P as Provider
  C->>S: POST /orders/42/payments (Idempotency-Key)
  S->>D: tx: key + payment PENDING + attempt PENDING
  S->>P: create session (key = attempt ID, amount from D)
  P-->>S: session URL
  S-->>C: redirect or embed
  C->>P: pays, 3-D Secure
  P->>S: webhook (signed)
  S->>D: tx: store event (unique), then 200
  S->>D: worker: check amount, attempt SUCCEEDED, payment CAPTURED, ledger, outbox
  C->>S: returns; page polls our status
```

Points that matter:
- Commit the attempt **before** calling the provider. If the process dies, you know something may exist there.
- The key row stores the payment ID. If a retry finds a key that is still in progress and older than your request timeout, the first process died: take over and resume the **same** attempt with the same provider key. Without this the customer gets 409 for ever.
- Never hold a database transaction open during the provider call.
- On timeout: attempt becomes `UNKNOWN`; a job queries the provider by your reference.
- The return page says "confirming your payment" and reads your API. It doesn't trust its query string.

## Webhook

1. Read the raw body. 2. Verify the signature in constant time. 3. Insert the event under a unique key. 4. Return 2xx fast. 5. Process from a queue or worker. Details in the `integrate` skill.

When processing: find the attempt by **your** reference, compare amount and currency with your record, and if they differ, hold the payment for review instead of fulfilling.

Webhooks get lost. Run a poller for attempts pending longer than expected, for example after 5 min, 15 min, 1 h and 24 h.

## Refund

1. Check permission and policy. 2. In one transaction, reserve the amount on the attempt with a conditional update, `captured − refunds (succeeded and pending) − disputes (open and lost) ≥ amount`, and insert the refund `PENDING`. Summing refunds after a row lock isn't safe under repeatable read. 3. Call the provider with the refund ID as key. 4. Confirm by webhook. A timeout leaves it `PENDING`, still counted against the refundable amount.

A refund that was accepted can still fail days or weeks later. Handle that event, return the reserved amount, and give staff a task to pay the customer another way.

Refunding money that is already in a dispute pays the customer twice, so check for a dispute first.

After a full refund, decide whether the order may be paid again. If so, mark the old payment released; otherwise require a new order.

If the money isn't captured yet, void instead. A void usually costs less and releases the hold sooner.

## Cancel racing with pay

The customer pays as the order expires. Order of defence: ask the provider to expire the session first, then expire locally; if a success still arrives, take the late-success path.

## Subscriptions

The full procedure is in the `subscriptions` skill. In short:

- One invoice per period with a unique constraint on (subscription, period start). The charge job may run twice; the constraint stops the second charge.
- Renewal charges are merchant-initiated: they need stored consent and the provider's flag for them.
- Failed renewal: retry soft declines (insufficient funds) over several days. Don't retry hard declines (stolen, closed); ask for a new card. Card networks limit retries.
- Access follows an explicit entitlement date with a grace period, not the last charge result.
- Work out "monthly" from the original anchor day: 31 January, 28 February, 31 March.

## Marketplace and payouts

- Post the split to the ledger at capture. Pay out from the ledger's available balance, never from a sum over orders.
- Hold funds until the refund window or delivery allows release.
- A payout needs its own idempotency key, state machine and a second approver above a limit. A payout sent twice may never come back.
- A refund after a payout creates a negative seller balance. Decide in advance who carries it.
- Changing a payout bank account is a fraud favourite: verify it again, notify the old contact, delay the next payout.

## Cash and kiosk methods

Success may come hours or days later. Give a reference and an expiry, keep the order pending, reserve stock accordingly, and expect late payment.
