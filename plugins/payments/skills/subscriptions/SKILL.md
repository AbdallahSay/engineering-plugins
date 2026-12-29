---
name: subscriptions
description: 'Load this before building or fixing recurring charges - plans, trials, renewals, proration, plan changes, failed-card retries, grace periods, cancellation, access after payment. Triggers: "monthly subscription", "renewal failed", "upgrade plan", "dunning", "اشتراك شهري", "تجديد الاشتراك", "الكارت اترفض في التجديد". One-off payments: design.'
argument-hint: "[plan, renewal flow or problem]"
---

# Subscriptions

Goal: each customer is charged once for each period, on the right day, with consent, and keeps or loses access by a rule that somebody decided. Reply in the user's language, identifiers in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

Read the project's rules, the existing billing code and the SDK and API versions first. If they are newer than `references/provider-billing.md`, open the provider's page. For the payment itself, use the `design` and `integrate` skills; this one adds time.

## Decide with the owner

Ask; never fill these in: trial length and whether a card is needed · what happens on upgrade, downgrade and cancellation, now or at period end · refunds for unused time · grace period and what still works during it · price changes for existing customers · tax. Terms shown to customers and invoices sent by hand belong to the `business` plugin (`policies`, `get-paid`).

## Who runs the clock

| Choice | When | You still build |
| --- | --- | --- |
| Provider's billing product | it exists in your country and covers your plans | events, access, reconciliation, a page to change the card |
| Your own schedule and saved card tokens | the provider has tokens but no billing, or plans are unusual | everything in `references/cycle-and-dunning.md` |
| Invoice paid by link or transfer | few customers, or cards are rare | period, due date, reminders, access |

Never two clocks for one customer: a provider subscription and your own job together charge twice.

## Procedure

1. **Model** the period, not "is subscribed": subscription (anchor, price version, status), invoice (one for each period, unique), payment attempts under the invoice, and `access_until` separately.
2. **Dates** from the anchor plus the period number, in one stated time zone.
3. **Renewal job**: insert the invoice under its unique key, commit, then charge with the invoice attempt as idempotency key. → `references/cycle-and-dunning.md`
4. **Failed payment**: by decline type, within the network's limit, telling the customer.
5. **Access**: extend it from a confirmed payment of the invoice. Reduce it by the grace rule, never by one failed event.
6. **Cancel** as easily as subscribing, with a confirmation, and make sure that nothing is charged after it.
7. **Consent**: keep what the customer agreed to, the text version and the time; mark renewals as merchant-initiated.

## Where AI goes wrong here

- PA-25: a job that charges and then records. Unique (subscription, period start) first.
- PA-26: `AddMonths(1)` on the last date.
- PA-27: the same declined card tried every hour.
- PA-02: period fields read from the subscription object, removed from Stripe's API in 2025.
- PA-33: a proration or grace rule nobody chose.
- PA-28: the old plan's payment succeeds after the upgrade and is ignored.

## Prove it

- Show a run for a customer who joined on 31 January, across February and March, with the dates printed.
- Run the renewal job twice, and in two instances at once: one charge for each period (`../review/references/control-tests.md`, T8).
- With provider billing, use its test clock or simulated time and show the events received: renewal, decline, recovery, cancellation.
- After a cancellation, advance time by one period and show no charge.
- If a check fails, stop the job before fixing it: a renewal fault grows every night. If customers were already charged, go to the `incident` skill.
- Don't claim that recovery "improves revenue", or that retry limits are respected, without the acquirer's numbers.

References: `references/cycle-and-dunning.md` · `references/provider-billing.md`
