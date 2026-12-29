# Correcting money

Lesson from a published case: GitHub's billing batch ran twice; the clean-up voided that batch, and [missed customers whose declined cards were being retried by another path](https://github.blog/news-insights/revenge-of-the-double-billing/). The cause was known, the list was wrong.

## Rules

1. **The list first, agreed by a second person.** Money returned to the wrong person rarely comes back.
2. **One unique key for each correction**, such as `incident-12:refund:<provider transaction>`, stored with a unique constraint and sent as the idempotency key. A rerun is then harmless.
3. **Dry run**: same code, prints count and totals, calls nobody. The totals equal the list.
4. **Small batch, then look.** A few, then compare the provider, the database and the ledger; then the rest in batches with a stop between them.
5. **New entries only.** A reversing or correcting transaction with the incident number in its description. Never an update of an old amount.
6. **Same code path as normal refunds**, so that limits, disputes and ledger rules still apply. No SQL that changes status by hand.

## Which correction

| Case | Correct with | Check before |
| --- | --- | --- |
| Hold not captured | Void | that it wasn't captured meanwhile |
| Captured twice | Refund the duplicate transaction | which of the two is tied to the order; no dispute open |
| Dispute already open on it | Answer the dispute, don't refund | [a refund on top pays twice](https://docs.stripe.com/refunds) |
| Paid, order dead | Refund or fulfil, by the owner's rule | stock, and what the customer wants |
| Paid, event lost | Fetch the state from the provider, apply it as an event | amount, currency, mode |
| Served, never paid | Owner decides: ask, or accept the loss | don't charge a saved card without consent |
| Wrong amount charged | Refund the difference; a shortfall needs the customer's agreement | tax document |
| Ledger wrong, cash right | Reversing entry and a correct one | an accountant, if the period is closed |

## Refunds take time and can fail

A request accepted by the provider is not money received. At Stripe a refund can stay pending when the balance is short, and can [fail later](https://docs.stripe.com/refunds#failed-refunds), for example when the card account is closed. Fees may not come back. So keep a status for each line, check again after a week and after a month, and have another way to return the money.

## Telling customers

What happened, the exact amount, what you did, when they'll see it according to their bank, and whom to contact. No blame, no "a small number of users" unless you give the number. Don't ask for card details. Tell them before they find out, if you can.

## Leaked key

1. Create the new key, deploy it, check that payments work. 2. Expire the old one at once if it is being used by others; otherwise a short overlap. 3. The webhook secret too, if it was in the same place. 4. Read the provider's log for unknown calls: refunds, payouts, new endpoints, changed bank account. 5. Remove the key from the repository's history and assume that it was copied.

## Closing

- [ ] Affected count is zero in both systems, by the same queries
- [ ] Refund statuses checked, with a date for the next check
- [ ] The cause has a constraint or a test, and that test was seen failing
- [ ] An alert would have found it sooner
- [ ] Timeline written: started, noticed, stopped, corrected. What went well, too
