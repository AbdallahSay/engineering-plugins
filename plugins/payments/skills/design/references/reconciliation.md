# Reconciliation and operations

## Three-way match

| Compare | Finds |
| --- | --- |
| Our payments ↔ provider transactions | Lost webhooks, charges we don't know about, wrong amounts |
| Provider transactions ↔ settlement report | Fees, holds, missing settlements |
| Settlement ↔ bank statement | Money that didn't arrive |

Match on the provider's reference and check yours too, then amount, currency and type. Never match on amount and date alone.

`node "${CLAUDE_PLUGIN_ROOT}/scripts/reconcile.mjs" ours.csv provider.csv` does the first comparison on CSV files with the columns `reference,type,amount_minor,currency`.

## Exceptions

| Exception | Likely cause | Action |
| --- | --- | --- |
| Theirs, not ours | Lost webhook, or attempt created and not saved | Query, then record; refund if the order is dead |
| Ours, not theirs | Trusted a redirect, test/live mix-up, or cut-off time | Wait one cycle, then investigate as serious |
| Amount differs | Partial capture, currency exponent, price changed | Stop automatic handling, find the cause |
| Duplicate | Retry with a new key | Refund one, fix the key |

Each exception gets an owner, an age and a reason when closed. Watch the total value of open exceptions; it should not drift upwards.

Mind the cut-off: provider days may be in another time zone, so items near midnight match a day later.

## Monitoring

- Success rate by provider, method and issuing bank, against the same hour last week
- Attempts pending or unknown, by age
- Webhooks received per minute, signature failures, processing lag. **Zero webhooks is an alert.**
- Orders with two captures; captured but not fulfilled; fulfilled but not captured
- Refund volume by staff member; payouts awaiting approval
- Unbalanced or stale ledger balances; open reconciliation value

## Runbooks to have before launch

1. Provider is down: what customers see, whether to switch, how to catch up
2. Webhooks stopped: poll, replay, backfill
3. Double charge found: stop the cause, list who is affected, refund, tell them
4. Secret leaked: rotate with both secrets valid during the change, review access
5. Fulfilled without payment: contain, measure, decide

Support staff need tools for these. If the fix is "run SQL on production", it isn't a runbook.
