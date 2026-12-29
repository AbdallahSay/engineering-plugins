# What was read, and what it changed

Read in December 2026, by an AI, as text. **Full**: the article to its end. **Part**: the sections that matter here. No paid book was read. **No video was watched**: videos in `library.md` are suggestions, not foundations of this plugin.

## Money that went wrong

| Source | How | What it changed |
| --- | --- | --- |
| [Revenge of the double billing](https://github.blog/news-insights/revenge-of-the-double-billing/), GitHub | full | PA-25, PA-40; `incident`: count by customer, because the clean-up missed another path |
| [Why an idempotency key isn't a guarantee](https://www.infoworld.com/article/4191741/why-an-idempotency-key-isnt-an-idempotency-guarantee.html), InfoWorld | full; its case is a composite | PA-13; the lost-reply test is T1; keys compare the meaning of a request |
| [Stripe outage, 10 July 2019](https://stripe.com/rcas/2019-07-10) | part (2019) | `incident`: the second failure had another cause, so don't close on the first explanation |

## Papers

| Source | How | What it changed |
| --- | --- | --- |
| [How to Shop for Free Online](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/caas-oakland-final.pdf) (2011) | part | PA-07: check the merchant account; PayPal's certificate address |
| [ACIDRain](http://www.bailis.org/papers/acidrain-sigmod2017.pdf) (2017) | part | PA-17, PA-36: 22 holes in 12 shop applications, 17 not cured by isolation level alone |
| [Life beyond distributed transactions](https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf) (2007) | part | The receiver must remember what it processed: PA-10 |

## Measured use of AI

| Source | How | What it changed |
| --- | --- | --- |
| [Can AI agents build real Stripe integrations?](https://stripe.com/blog/can-ai-agents-build-real-stripe-integrations) | full | PA-47, and "an error reply isn't a success" in every *Prove it* |

## Engineers on payment systems

| Source | How | What it changed |
| --- | --- | --- |
| [10 tips](https://shopify.engineering/building-resilient-payment-systems), Shopify | full | explicit timeouts: PA-13; anomalies recorded, not only fixed |
| [Idempotency](https://stripe.com/blog/idempotency), Stripe | full | three places where a call can break; backoff with jitter |
| [Idempotency keys in Postgres](https://brandur.org/idempotency-keys), Brandur | part | PA-18: phases between external calls; taking over a dead key |
| [Designing a payment system](https://newsletter.pragmaticengineer.com/p/designing-a-payment-system) | part | PA-29; tools for support staff |
| [Starbucks does not use two-phase commit](https://www.enterpriseintegrationpatterns.com/ramblings/18_starbucks.html) | part | correction as a normal path, not an exception |
| [Uber's payments platform](https://www.uber.com/blog/payments-platform/) | page only | nothing new; its talks were not watched |

## Ledgers

| Source | How | What it changed |
| --- | --- | --- |
| [Ledger](https://stripe.com/blog/ledger-stripe-system-for-tracking-and-validating-money-movement), Stripe | full | PA-35: clearing accounts return to zero; a second reader for repairs |
| [Books](https://developer.squareup.com/blog/books-an-immutable-double-entry-accounting-database-service/), Square | full | PA-34 |
| Accounting for developers, [I](https://www.moderntreasury.com/journal/accounting-for-developers-part-i), [II](https://www.moderntreasury.com/journal/accounting-for-developers-part-ii), [III](https://www.moderntreasury.com/journal/accounting-for-developers-part-iii) | part | normal sides of accounts in `ledger.md` |
| [Enforcing immutability](https://www.moderntreasury.com/journal/enforcing-immutability-in-your-double-entry-ledger) | most | orders may change, ledger lines may not |
| [Accounting narrative](https://martinfowler.com/eaaDev/AccountingNarrative.html), [Reversal](https://martinfowler.com/eaaDev/ReversalAdjustment.html), [Money](https://martinfowler.com/eaaCatalog/money.html), Fowler | part | `incident/references/repair.md`: reverse and post again; PA-37 |
| TigerBeetle: [reliable submission](https://docs.tigerbeetle.com/coding/reliable-transaction-submission/), [two-phase](https://docs.tigerbeetle.com/coding/two-phase-transfers/), [corrections](https://docs.tigerbeetle.com/coding/recipes/correcting-transfers/) | full | save the ID before sending: PA-12 |

## Security

| Source | How | What it changed |
| --- | --- | --- |
| [Third-party payment gateway](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Payment_Gateway_Integration_Cheat_Sheet.html), OWASP | full | `webhooks.md`: a late payment is not discarded |
| PCI SSC: [FAQ 1588](https://www.pcisecuritystandards.org/faqs/1588/) and [its explanation](https://blog.pcisecuritystandards.org/faq-clarifies-new-saq-a-eligibility-criteria-for-e-commerce-merchants) | full | `security-pci.md`: embedded forms only, not redirects |

## Official documentation

Opened for facts and linked beside each: Stripe (webhooks, errors, refunds, disputes, fulfilment, billing, currencies), Paymob, PayTabs, MyFatoorah, Moyasar, Tap, Adyen, PayPal, ISO 4217's list, the IETF idempotency draft, .NET resilience and rounding. All in part, on 2026-12-28.

**Tried and not studied**: Airbnb's article on double payments (refused), a Monzo post (gone), Fawry's developer site (unreachable), GoCardless on idempotency (the text didn't load).

**Arabic**: three searches found translations of English basics, sellers' pages and accounting glossaries such as [Qoyod's](https://www.qoyod.com/glossary/double-entry-principle) (not studied), but no Arabic engineering source that we could stand behind. The Arabic videos in the library are unvetted.

## Where good sources disagree

| Question | Positions | What decides |
| --- | --- | --- |
| Card retries | 20 in 30 days (PayPal on Visa); others print 15 | your acquirer's contract |
| Who makes the key | the browser (Stripe's blog); the server's saved attempt (TigerBeetle, for the ID) | both: the browser's key guards your API, the attempt ID guards the provider |
| Replay a stored failure | Stripe v1 replays a 500; v2 runs again | the version you call |
| Correct a ledger line | reverse and repost, or post the difference | reverse when people read the books; difference when volume matters |
| Pending ledger rows | mutable until posted (Modern Treasury); separate linked transfers (TigerBeetle) | the tool; both keep posted rows fixed |
| Answer a webhook | verify first, or store first | verify, unless verification is slow; never process first |
| Isolation level | serialisable solves races; ACIDRain says mostly not alone | whether the steps share one transaction |
