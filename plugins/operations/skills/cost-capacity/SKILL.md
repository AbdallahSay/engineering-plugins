---
name: cost-capacity
description: Load this before choosing a server size, answering "how many users can it take" or "what will it cost", adding servers or a cluster, or when the hosting bill surprises. Measured limits, cost per customer. Triggers - "server size", "load test", "hosting cost", "too slow under load", "السيرفر يستحمل كام", "التكلفة كام", "نكبّر السيرفر".
---

# Cost and capacity

Numbers with an origin: measured here, read today on the provider's page, or marked as assumption. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**Rules.** Buying, resizing, or a load test needs the user's yes to that action, target and price. Never load-test production, or any address the user does not own, without agreement, a limit and a stop. Provider rules may forbid it: read them. Never print secrets or customers' data in reports.

## What arrives
`requirements` from `system-design`: scope, requirements with IDs, rules, numbers and their origin. **Test first:** one number that decides the size, for example requests at the busiest hour. Does its origin exist, and does today's log agree? If numbers are missing, ask: how many customers now and in a year, what is the busiest hour, what does an hour away cost? Without `system-design`, ask the same questions. Never fill in a plausible figure.

## First
1. Collect what the running system shows: requests per hour, busiest hour, processor, memory, disk growth, slowest routes.
2. Read the current price and limit pages; note date, region, currency, tax.
3. The bill of the last months, if the user shares it: which three lines make most of it?

## Steps
1. [Numbers](references/numbers.md): from customers to requests, storage and traffic; cost per customer.
2. Find the first limit by measuring in a test environment of known size.
3. [Growth](references/growth.md): remove the limit, then a larger machine, then a second one. Each step names the measured limit that it removes.
4. Spending alerts and a hard limit where the provider has one; who receives them (`operations:monitor`).
5. Give prices to `business`, design changes to `system-design`.

## Answer in this form
| | Now | At the next size | Origin |
|---|---|---|---|
| Customers, requests at the busiest hour | | | log, date |
| First limit and where it lies | | | test, date |
| Monthly cost, total and per customer | | | price page, date |

Then: what was assumed, what was not checked, and at which sign to look again.

## Likely failures
OP-47 invented numbers. OP-48 growing before measuring. OP-24 memory without a budget. OP-49 old prices and limits. OP-59 percentages on small numbers.

## Prove it
- Each number has an origin in the table.
- The test: tool, address, duration, requests per second, slowest 5%, errors, and what was full first. Repeated once with a similar result.
- The size of the test machine and its data compared with production.
- Cost calculated again from the parts by another way, or against the last bill.

If the test cannot be run, say "not measured", give a range with its assumptions, and name the test that would settle it. Do not write "handles N users" from a specification, or a price from memory.
