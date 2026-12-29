# States, races and time: PA-16 to PA-28

Format as in `provider-and-api.md`. Tests named here are in `skills/review/references/control-tests.md`.

### PA-16 Timeout saved as failed
`catch (TimeoutException) { status = Failed; }`, then "please try again". · The provider had charged. The customer pays twice while the database shows one payment. · The test "provider charges, reply is lost". · `UNKNOWN`, query by your reference, same key if you repeat. *Documented*: [Stripe](https://docs.stripe.com/error-low-level) calls such results indeterminate.

### PA-17 Look first, insert second
`if (await AnyAsync(key)) return;` and then the insert. Correct alone. · Two requests both see nothing. · CHECK_THEN_INSERT; the parallel test. · Unique constraint, insert first, treat the violation as "already here". *Judgement*, and the same race as in [ACIDRain](http://www.bailis.org/papers/acidrain-sigmod2017.pdf).

### PA-18 The provider called with nothing saved, or inside a transaction
Call first, save the result after; or one transaction around both, "to keep it atomic". · A crash leaves a charge that you know nothing about; a rollback deletes the record but not the charge. Locks are held for the length of a network call. · The test "die after the call". Read where the commit is. · Commit the attempt, call, then save the answer. *Documented*: [Brandur](https://brandur.org/idempotency-keys), atomic phases.

### PA-19 Status set without a condition
`payment.Status = Captured; Save()`. · A late "pending" overwrites "captured", or a cancelled order comes back to life. · The out-of-order test. · `UPDATE … WHERE status IN (allowed)`, with the row count checked. *Judgement.*

### PA-20 Effects outside the change that caused them
Mark paid, commit, then send the goods and the email. · A crash between them loses the delivery; a repeat sends it twice. · Kill the process between the two; send the event twice at once. · An outbox row in the same transaction; a consumer that can run twice. *Documented*: [fulfilment may be called several times, at once](https://docs.stripe.com/checkout/fulfillment).

### PA-21 Only the happy states
`if (success) paid else failed`. · Authorised but not captured is treated as paid; waiting is treated as failed; success after expiry is ignored and the money stays with you. · List every provider status and its mapping; send an unknown one. · The table in `design/references/state-machine.md`; an unknown status stays pending and raises an alert. *Judgement.*

### PA-22 Webhook only
The webhook works in the sandbox, so nothing else is built. · Deliveries stop: after five tries at MyFatoorah and Moyasar, for example. Nobody notices until a customer calls. · The test "webhook never arrives". · A poller for old pending attempts, and daily reconciliation. *Documented*: [Moyasar](https://docs.moyasar.com/api/other/webhooks/webhook-reference).

### PA-23 Refund checked by reading
Load the payment, compare, call the provider. · Two agents refund at once; or the money is already in a dispute and goes back twice. · The parallel refund test; refund with an open dispute. · Reserve with one conditional update that also counts pending refunds and disputes. *Documented* for disputes: [Stripe refunds](https://docs.stripe.com/refunds).

### PA-24 "Refunded" at the moment of asking
The API answered 200, so the customer is told that the money is on its way. · Refunds can stay pending and can fail weeks later. The customer has neither goods nor money. · Handle the refund-failed event; list refunds pending for more than a few days. · States for refunds, confirmed by event; a task for staff on failure. *Documented*: [failed refunds](https://docs.stripe.com/refunds#failed-refunds).

### PA-25 A renewal that can run twice
A nightly job selects due subscriptions and charges them. · Two instances, or a rerun after a crash, charge again. GitHub [billed customers twice this way](https://github.blog/news-insights/revenge-of-the-double-billing/). · Run the job twice in the test, and twice at once. · Unique (subscription, period start), inserted before the charge. *Documented* above.

### PA-26 Next month counted from last month
`next = next.AddMonths(1)`. · 31 January, 28 February, 28 March: the date slides and stays there. JavaScript's `setMonth` jumps to 3 March instead. · MONTH_CHAIN; the 31 January test. · Anchor date plus the number of periods. *Documented*: [Stripe's anchor](https://docs.stripe.com/billing/subscriptions/billing-cycle).

### PA-27 Declines retried until something works
A loop with a fixed delay. · Networks limit retries and charge fees; a stolen card will never work. · Read the retry rule: which codes, how many, over how many days. · Retry only soft declines, on a schedule, under your acquirer's limit; otherwise ask for a new method. *Documented*: [Stripe declines](https://docs.stripe.com/declines/codes), [PayPal on penalties](https://www.paypal.com/us/brc/article/avoid-excessive-retries-penalties).

### PA-28 The second success is ignored
"Already paid, nothing to do" when another attempt succeeds. It looks like good idempotency. · That was a second charge, now invisible. · The test "two attempts both succeed". · Same attempt: no effect. Another attempt: record, flag, refund. Close the first session before opening the next. *Judgement.*
