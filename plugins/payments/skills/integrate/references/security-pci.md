# Security and PCI scope

Not a compliance ruling. The acquirer decides which questionnaire applies; ask them.

## Choose the smallest scope

| Integration | Card data touches | Typical self-assessment |
| --- | --- | --- |
| Redirect to a hosted page, or payment link | Provider only | SAQ A |
| Provider's iframe in your page | Provider only, but your page can be attacked | SAQ A, plus the script condition below |
| Your page's form posts straight to the provider | Your page | SAQ A-EP |
| Card number passes through your server | You | SAQ D: avoid |

PCI DSS v4.0.1 SAQ A has an eligibility condition for pages that **embed** a provider's form: confirm the site isn't susceptible to script attacks. PCI's [FAQ 1588](https://www.pcisecuritystandards.org/faqs/1588/) gives two ways: use techniques such as requirements 6.4.3 and 11.6.1, or get confirmation from the provider that its solution, installed as instructed, protects against them. It doesn't apply to redirect-only merchants. Source: [PCI SSC](https://blog.pcisecuritystandards.org/faq-clarifies-new-saq-a-eligibility-criteria-for-e-commerce-merchants).

## Never

- Store CVV, even encrypted, after authorisation.
- Let a card number reach logs, error trackers, analytics, session replay, email, chat or support tickets.
- Put secret keys in a frontend, mobile app or repository.

Keep at most the provider token, brand, last four digits and expiry.

## Threats specific to payments

| Attack | Defence |
| --- | --- |
| Changed price or currency in the request | Server-side price; compare on webhook |
| Forged or replayed webhook | Signature, unique event key, timestamp where offered |
| Opening the success URL directly | Redirect proves nothing |
| Paying a cheap order, presenting it for an expensive one | Match reference **and** amount **and** order |
| Test-mode payment accepted in production | Check the live/test flag and account ID |
| Coupon or wallet race | Atomic conditional update, unique constraint |
| Negative or huge quantity, overflow | Validate ranges; check the total on the server |
| Card testing (many small attempts) | Rate limits, CAPTCHA, provider risk rules, failure-rate alert |
| Refund fraud by staff | Permission, limit, second approver, audit, report |
| Payout account swapped | Verify again, notify, delay |
| Script skimming | Few scripts, content security policy, integrity checks |

3-D Secure authenticates the cardholder and can move liability for some fraud disputes to the issuer. It doesn't cover "goods not received". Whether it is mandatory depends on region and issuer.

## Operations

Separate keys per environment, restricted to what each service needs, rotated on a schedule and when people leave. Rehearse a rotation. Two-factor sign-in on the provider dashboard, since it can refund and pay out without touching your code.
