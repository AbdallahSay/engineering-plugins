# Payment requirements catalogue

Walk this list with the owner. Everything marked **Ask** is a business rule: never fill it in yourself.

## Functional

| Area | Requirement to settle | Ask |
| --- | --- | --- |
| Checkout | Methods: cards, wallets, instalments, cash at kiosk, bank transfer, cash on delivery | Which, per country |
| Checkout | Price computed and frozen on the server; how long a quote stays valid | Validity |
| Payment | Exactly one successful charge per order, whatever is retried or double-clicked | |
| Payment | Change method after a failure without a new order | |
| Payment | Late success: customer pays after the order expired | Fulfil, or refund automatically |
| Payment | Capture now, or authorise and capture on shipment | When; partial capture |
| Payment | Under- or overpayment, for transfer and cash methods | Policy |
| Refund | Full, partial, several; never more than captured | Window, approver, who absorbs fees |
| Refund | Refund to another channel when the original can't take it | Policy |
| Dispute | Deadline alert, evidence, fund movement, account action | Who responds |
| Saved cards | Provider token only, consent recorded, deletion | |
| Subscriptions | Trial, proration, renewal, failed-payment retries, grace, cancellation | All of it |
| Marketplace | Split, commission, seller onboarding, payouts, negative seller balance | All of it |
| Documents | Receipt, tax invoice, credit note | Tax rules, from an accountant |
| Back office | Search, timeline, resend, refund with permission, manual adjustment with two people | Limits, roles |
| Finance | Settlement report, fees, reconciliation exceptions, export to accounting | Format, frequency |

## Non-functional

Example targets to react to, not recommendations.

| ID | Quality | Testable target |
| --- | --- | --- |
| NFR-REL | No double charge | 0 orders with two captured payments; daily query |
| NFR-REL | No lost payment | Every provider success appears in our records within 15 min, by webhook or polling |
| NFR-REL | Ledger balance | Debits equal credits per currency for every transaction; enforced at commit |
| NFR-REC | Reconciliation | 100% of settled lines matched or in an exception queue by next business day |
| NFR-AVAIL | Availability | Payment creation 99.9% per 30 days, provider failures reported separately |
| NFR-PERF | Latency | Create payment p95 ≤ 500 ms, excluding provider time |
| NFR-PERF | Webhook acknowledgement | p99 ≤ 1 s; work done afterwards |
| NFR-DR | Recovery | RPO near 0 for payment data; gaps refilled from the provider |
| NFR-SEC | Card data | No card number or CVV in our servers, logs, analytics or support tools; automated scan |
| NFR-SEC | Access | Refund and adjustment need a specific permission; above a limit, a second person |
| NFR-AUD | Audit | Every money action has actor, time, reason and before/after; kept as long as law requires |
| NFR-OBS | Detection | Alert within 5 min when success rate drops, or webhooks stop arriving |
| NFR-MAINT | Provider change | New provider added without editing order code |

## Definition of paid

Get one sentence agreed by engineering, finance and support. A common one: *an order is paid when the provider has confirmed capture of the full amount in the order currency, through a verified webhook or a server-side query.* Settlement to your bank is a separate, later fact.
