# Test matrix

Use a fake provider you control, able to delay, fail, repeat and reorder. Then repeat the main cases in the real sandbox.

| # | Case | Expect |
| --- | --- | --- |
| 1 | Pay successfully | One capture, one fulfilment, balanced ledger |
| 2 | Double click; same key sent 20 times at once | One attempt at the provider |
| 3 | Same key, different amount | Rejected |
| 4 | Provider charges, then the reply times out | `UNKNOWN`, later captured, no second charge |
| 5 | Process killed after the provider call, before saving | Poller recovers it |
| 6 | Webhook never arrives | Poller completes the order |
| 7 | Same webhook 10 times, in parallel | One effect, every reply 200 |
| 8 | Refund webhook before the capture one | Right final state |
| 9 | Webhook arrives before the create call returns | Right final state |
| 10 | Wrong signature, missing signature, changed amount, empty secret | Rejected, nothing written |
| 11 | Valid signature, amount or currency differs | Held for review, not fulfilled |
| 12 | Test-mode event in production | Rejected |
| 13 | Return URL opened by hand with `success=true` | Order stays unpaid |
| 14 | Declined, then success with another card | Paid once |
| 15 | 3-D Secure abandoned | Expires, stock released |
| 16 | Success after expiry, with and without a newer payment | Recorded and flagged; policy applied |
| 17 | Two partial refunds at once, together above captured | One rejected |
| 18 | Refund call times out | Stays pending, still counted |
| 19 | 0, 2 and 3-decimal currencies | Exact amounts at the provider |
| 20 | Split 100 three ways | 34 + 33 + 33 |
| 21 | Two wallet purchases at once, funds for one | One succeeds; balance never negative |
| 22 | Unbalanced ledger entry; updating an old entry | Database refuses |
| 23 | Renewal job runs twice | One charge |
| 24 | Renewal for someone who joined on 31 January | Right dates in February and March |
| 25 | User A reads or refunds user B's payment | Refused |
| 26 | Reconciliation file with missing, extra, changed and repeated lines | Each one reported |
| 27 | Two attempts of one payment both succeed | Both recorded, payment flagged, duplicate refunded, genuine refund still possible |
| 28 | Refund while a dispute is open or lost | Refused |
| 29 | Authorisation arrives after expiry | Recorded, flagged, voided |
| 30 | Authorise-only callback with `success: true` | Not fulfilled as paid |
| 31 | Process dies holding an idempotency key; client retries | Same attempt resumed, no second charge |
| 32 | Decline, then success in the same hosted session | Paid once |
| 33 | Database down during a webhook | 500, and the retry succeeds |
| 34 | Logs after all of the above | No card number, CVV or secret |
| 35 | Refund accepted, then fails days later | Reserved amount released, staff task, customer not told "returned" |
| 36 | Card declined for theft at renewal | No automatic retry; new method requested |
| 37 | Two instances run the renewal job | One invoice and one charge for each period |

Code to copy: `control-tests.md`.

**Property test** worth having: random sequences of pay, fail, repeat, refund and expire, always ending with debits equal to credits, refunds not above captures, and at most one unflagged captured payment per order.
