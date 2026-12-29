# Payments library

Links checked on 2026-12-28. ★ = start here. † = found by search, not vetted for quality. No video here was watched for this plugin. What was studied: `sources.md`.

## How it works, end to end

- ★ [10 tips for building resilient payment systems](https://shopify.engineering/building-resilient-payment-systems), Shopify
- [Designing a payment system](https://newsletter.pragmaticengineer.com/p/designing-a-payment-system), The Pragmatic Engineer
- [Starbucks does not use two-phase commit](https://www.enterpriseintegrationpatterns.com/ramblings/18_starbucks.html): why payments are compensated, not atomic

## When it goes wrong

- ★ [Revenge of the double billing](https://github.blog/news-insights/revenge-of-the-double-billing/), GitHub: a batch that ran twice, and a clean-up that missed people
- [Why an idempotency key isn't an idempotency guarantee](https://www.infoworld.com/article/4191741/why-an-idempotency-key-isnt-an-idempotency-guarantee.html), InfoWorld
- [Can AI agents build real Stripe integrations?](https://stripe.com/blog/can-ai-agents-build-real-stripe-integrations), Stripe

## Idempotency

- ★ [Designing robust and predictable APIs with idempotency](https://stripe.com/blog/idempotency), Stripe
- ★ [Implementing Stripe-like idempotency keys in Postgres](https://brandur.org/idempotency-keys) and [Atomic transactions for an idempotent API](https://brandur.org/http-transactions), Brandur Leach
- [Stripe API: idempotent requests](https://docs.stripe.com/api/idempotent_requests) · [Advanced error handling](https://docs.stripe.com/error-low-level) · [Adyen: API idempotency](https://docs.adyen.com/development-resources/api-idempotency)
- [Idempotency-Key HTTP header, IETF draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/): a draft, not a standard

## Ledgers and accounting

- ★ [Accounting for developers, part I](https://www.moderntreasury.com/journal/accounting-for-developers-part-i), Modern Treasury
- [Enforcing immutability in a double-entry ledger](https://www.moderntreasury.com/journal/enforcing-immutability-in-your-double-entry-ledger)
- [Books, an immutable double-entry accounting database](https://developer.squareup.com/blog/books-an-immutable-double-entry-accounting-database-service/), Square
- [Ledger: tracking and validating money movement](https://stripe.com/blog/ledger-stripe-system-for-tracking-and-validating-money-movement), Stripe
- [Debit/credit as a schema](https://docs.tigerbeetle.com/concepts/debit-credit/) and [OLTP](https://docs.tigerbeetle.com/concepts/oltp/), TigerBeetle
- [Accounting patterns](https://martinfowler.com/eaaDev/AccountingNarrative.html) and [Money](https://martinfowler.com/eaaCatalog/money.html), Martin Fowler

## Webhooks

- [Stripe webhooks](https://docs.stripe.com/webhooks) · [Managing endpoints](https://docs.stripe.com/events/manage-webhook-endpoints)
- [Standard Webhooks](https://www.standardwebhooks.com/): a good model if you **send** webhooks
- [Adyen webhooks](https://docs.adyen.com/development-resources/webhooks/) · [PayPal webhooks](https://developer.paypal.com/api/rest/webhooks/)

## Payment lifecycle

- [PaymentIntents lifecycle](https://docs.stripe.com/payments/paymentintents/lifecycle) · [3-D Secure](https://docs.stripe.com/payments/3d-secure) · [EMVCo on 3-D Secure](https://www.emvco.com/emv-technologies/3-d-secure/)
- [Refunds](https://docs.stripe.com/refunds) · [Disputes](https://docs.stripe.com/disputes) · [Adyen disputes](https://docs.adyen.com/risk-management/disputes-api/)
- [Avoiding retry penalties](https://www.paypal.com/us/brc/article/avoid-excessive-retries-penalties), PayPal · [Customer- and merchant-initiated payments](https://docs.stripe.com/payments/cits-and-mits)
- [Subscriptions](https://docs.stripe.com/billing/subscriptions/overview) · [Smart retries](https://docs.stripe.com/billing/revenue-recovery/smart-retries) · [Marketplaces with Connect](https://docs.stripe.com/connect)
- [Payout reconciliation](https://docs.stripe.com/reports/payout-reconciliation) · [Adyen settlement reconciliation](https://docs.adyen.com/reporting/settlement-reconciliation)
- [Test cards](https://docs.stripe.com/testing) · [Currencies](https://docs.stripe.com/currencies) · [Adyen currency codes](https://docs.adyen.com/development-resources/currency-codes)

## Security and standards

- ★ [OWASP: third-party payment gateway integration](https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Payment_Gateway_Integration_Cheat_Sheet.html)
- [Stripe integration security guide](https://docs.stripe.com/security/guide)
- [PCI SSC: SAQ A script criteria explained](https://blog.pcisecuritystandards.org/faq-clarifies-new-saq-a-eligibility-criteria-for-e-commerce-merchants) · [PCI document library](https://www.pcisecuritystandards.org/document_library/)

## Middle East gateways

- [Paymob callbacks and HMAC](https://developers.paymob.com/paymob-docs/developers/webhook-callbacks-and-hmac) · [PayTabs](https://docs.paytabs.com/) · [MyFatoorah](https://docs.myfatoorah.com/docs/overview) · [Moyasar](https://docs.moyasar.com/) · [Tap webhooks](https://developers.tap.company/docs/webhook)
- Fawry: the developer site could not be reached when this was written. Ask Fawry for current documentation.

## Papers

- [How to Shop for Free Online](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/caas-oakland-final.pdf), on checkouts that trusted the wrong message
- [ACIDRain](http://www.bailis.org/papers/acidrain-sigmod2017.pdf), on races in shop software
- [Life beyond distributed transactions](https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf), Pat Helland
- [Sagas](https://www.cs.cornell.edu/andru/cs711/2002fa/reading/sagas.pdf), Garcia-Molina and Salem

## Videos

| Video | By |
| --- | --- |
| [Payments, part 1](https://www.youtube.com/watch?v=ojcOUtUwIe4), from [Blockchain and Money](https://ocw.mit.edu/courses/15-s12-blockchain-and-money-fall-2018/) | MIT OpenCourseWare |
| [Double-entry bookkeeping, batches, gateways](https://www.youtube.com/watch?v=itUzDJV3aUo) † | TigerBeetle |
| [The double-entry accounting database](https://www.youtube.com/watch?v=QwXddaB8tj0) † | Joran Dirk Greef |
| [What is new for the PCI DSS v4.0 SAQs](https://www.youtube.com/watch?v=oH5KE_y_Gb4), older than the 2025 SAQ A change | PCI SSC |
| [Payment pipeline design interview](https://www.youtube.com/watch?v=ezCr8wf7qTA) † | interviewing.io |
| [Design a payment system](https://www.youtube.com/watch?v=olfaBgJrUBI) † | Code with Lucian |
| [Amazon payment gateway](https://www.youtube.com/watch?v=rT4sS4l51PY) † | Jordan has no life |
| [Paymob مع ASP.NET](https://www.youtube.com/watch?v=3XayClwQ8_U) † | Walid Tawfik |
| [Paymob مع Flutter، بالعربي](https://www.youtube.com/watch?v=UYR8IFCWCH4) † | Basel Moustafa |
