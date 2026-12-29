# State machine

Separate three things that are often squeezed into one `status` column.

## Payment: what the customer owes for this order

```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> PENDING: first attempt starts
  CREATED --> EXPIRED
  PENDING --> AUTHORIZED: funds held
  PENDING --> CAPTURED: direct sale
  PENDING --> EXPIRED: nobody paid in time
  AUTHORIZED --> CAPTURED
  AUTHORIZED --> VOIDED
  AUTHORIZED --> EXPIRED: hold lapsed
  EXPIRED --> AUTHORIZED: late hold, needs review, void it
  EXPIRED --> CAPTURED: late success, needs review
  VOIDED --> CAPTURED: provider contradicts us, needs review
  CAPTURED --> [*]
```

A failed card try does **not** end the payment. It ends the attempt, and the customer tries again.

The "needs review" arrows exist because the provider holds the money and is right about it. Record the capture, then apply the policy: fulfil or refund. Never drop the event because the state machine disliked it.

## Attempt: one try with one provider

`PENDING → SUCCEEDED | AUTHORIZED | FAILED`, plus `UNKNOWN` for a timeout. `UNKNOWN` is resolved by webhook or status query, never by guessing.

- **A declined card doesn't always end the attempt.** On a hosted page the customer can try another card in the same session. Record the decline, and mark the attempt `FAILED` only when the provider's session is closed, cancelled or expired.
- **Before a second attempt, close the first at the provider**, then mark it `FAILED`. Two open sessions are two chances to charge.
- **`FAILED → SUCCEEDED` is legal**, because the provider may still surprise you.
- **Captured money is stored on the attempt**, and a refund names the attempt it returns. If two attempts succeed, both are recorded, the payment is flagged, and the duplicate is refunded without touching the refund allowance of the genuine one.

## Refund and dispute: their own records

"Partially refunded" is arithmetic: `sum(succeeded refunds)` compared with captured. Don't store it as a payment status, or two refunds in flight will fight over it.

## Rules

- Change state with a condition: `UPDATE … SET status = 'CAPTURED' WHERE id = ? AND status IN (…)`, and check the row count.
- Effects (fulfil, email, ledger) happen in the same transaction or through an outbox, once per transition.
- Repeated or stale events for the **same** attempt are recorded and have no effect. A success on a **different** attempt of a captured payment is a duplicate charge: never ignore it.
- Log each transition with cause: webhook ID, job, or user.
- Map provider statuses to yours in one place. An unknown provider status raises an alert and stays pending; it is never treated as success or failure.
