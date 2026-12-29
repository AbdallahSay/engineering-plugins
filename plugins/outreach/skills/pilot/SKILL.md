---
name: pilot
description: Load before offering or agreeing to any trial, pilot or first sale, when a pilot drifts, and when a customer says yes. Sets price, measure, end date and decision, then hands the customer over. Triggers - "free trial", "pilot", "first customer said yes", "تجربة مجانية", "أول عميل وافق", "نبدأ معاه إزاي".
argument-hint: "[lead id] [offer | check | close]"
---

# Pilot: a decision with a date

Answer in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Read the project's prices and terms first. `business` owns contracts, invoices and tax; `payments` owns taking money in the product; `customer-success` owns the customer after the start.

## Incoming: `terms` from `business`

Expect scope, exclusions, price and dates, ending, status of signature. **Test first:** the status of signature, and whether the price equals what was said to the customer. If a part is missing, ask the user. Never invent a clause, a discount or a tax rate. Without `business`, use the outline below and mark it "not reviewed by a lawyer".

## Steps

1. Check the need: did they describe the problem, and will the person who decides be present?
2. Design it with [pilot-design.md](references/pilot-design.md): one job, released features only, a number counted before the start, an end date, a decision day, a price after.
3. Fill [pilot-agreement.md](assets/pilot-agreement.md). It is an outline for legal review, not a contract. The user approves every promise (OR-39).
4. Plan at least two setup visits and one trained person. An account alone is not a start.
5. Halfway: is it used, by whom, how often? Fix or stop early.
6. Decision day: show the measure, good or bad. Three choices: continue at the price, change with a new end date once, or stop and give their data back.

## Outgoing: `won-customer` for `business` and `customer-success`

Customer; what was promised, word for word; price said; contact and channel, with the consent recorded; success measure with the starting number; dates. Facts, assumptions and "not checked" kept apart, and every promise that is **not** in the product listed separately. Only "yes" to a price and a date counts as won.

## Likely failures here

OR-37 no price, measure or end · OR-38 free pilot that never ends · OR-39 terms nobody approved · OR-22 promise of a missing feature · OR-35 a maybe treated as a sale · OR-48 building for one.

## Prove it

- Read the outline back to the customer; they confirm price, end date and measure in writing or in front of a witness. Say which.
- The starting number was counted before the start: show when and how.
- If the measure was missed, say it first, before any explanation.
- Do not claim "signed", "paid" or "reviewed" without seeing it. One pilot proves one pilot.
