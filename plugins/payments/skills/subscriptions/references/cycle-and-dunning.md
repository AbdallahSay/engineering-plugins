# Billing cycle and failed payments

## Tables

| Table | Holds | Rule |
| --- | --- | --- |
| subscription | customer, plan, price version, anchor date, status, cancel_at | one active for each customer and product, by unique index |
| invoice | subscription, period_start, period_end, amount, currency, status | **unique (subscription, period_start)** |
| invoice line | plan, proration, credit, tax | the sum equals the invoice |
| attempt | as in the `design` schema, pointing to the invoice | its ID is the key at the provider |
| access | customer, product, `access_until`, reason | changed by rules, read by the application |

Old prices stay: a subscription points to a price version, so that a new price never rewrites an old invoice.

## Dates

- Save the anchor (31 January) and count periods from it: 28 February, 31 March, 30 April. Adding a month to the last date slides to the 28th for good.
- Choose one time zone for billing days, usually the business's, and store instants in UTC. State it to the customer.
- Half-open periods: start included, end excluded. The end of one is the start of the next.
- Test 29 February, the day clocks change, and a customer who joins one minute before midnight.

## Renewal job

```text
select subscriptions due, not cancelled, with a limit
for each:
  tx: insert invoice (unique period)        -> exists: load it and continue from its state
      insert attempt PENDING                 commit
  charge saved method (merchant-initiated, key = attempt ID, timeout)
  success   -> tx: invoice PAID, access_until = period_end + grace, ledger, outbox
  declined  -> tx: attempt FAILED + reason, next step from the table below
  no answer -> UNKNOWN; the poller asks. Do not start another attempt
```

- Stopping halfway and starting again must be safe. So must two instances.
- Put a ceiling on one run: number of charges and total amount against yesterday's. Above it, stop and ask a person. It is the cheapest protection against charging everybody twice.
- After an outage, don't charge several missed periods at once without a decision by the owner.

## When the payment fails

| Reason | Do |
| --- | --- |
| No funds, temporary refusal, issuer unavailable | Try again on a schedule over days, not hours |
| Lost, stolen, closed, revoked authorisation, wrong number | No retry. Ask for another method |
| Customer must authenticate | Send a link; the customer pays while present |
| No answer | Not a decline: find out first |

- **Limits.** Card networks charge for too many retries. [PayPal's summary](https://www.paypal.com/us/brc/article/avoid-excessive-retries-penalties) gives 20 in 30 days for Visa's temporary declines, and a Mastercard fee when certain advice codes are retried within 30 days. Other processors print lower numbers, such as 15. Use your acquirer's. Some responses carry an advice code that says when to try or never to: obey it.
- A new card means a new attempt for the same invoice, never a new invoice.
- Tell the customer at the first failure, before access changes, and after recovery. One link to pay; no card details by message.
- End the series with a decision: pause, downgrade or cancel, and what happens to the unpaid invoice.

## Changing plan

- Proration rule comes from the owner. Show the customer the exact amount before confirming, and charge that amount.
- Unused time is a credit line on an invoice, not an edit of the old one.
- Integer arithmetic: split the period's amount by seconds or days, give the leftover unit to one line, and check that the parts add up.
- A payment for the old plan that arrives late is recorded and credited, not ignored.

## Cancelling

Two different acts: stop renewing at period end (usual), or end now. Set `cancel_at`, let the job respect it, and also stop retries of open invoices. A cancellation that arrives while the renewal is being charged: the charge is recorded, then refunded or honoured by the owner's rule.

Many countries have rules on renewal notices and easy cancellation. Name the question; a professional answers it.

## Numbers to watch

Due and not invoiced · invoices with two successful payments · renewals by result code · access without a paid period · paid periods without access. The last two should be empty every day.
