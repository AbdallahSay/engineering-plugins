---
name: design
description: 'Load this before designing any feature that takes, holds, refunds or pays out money, however briefly - payment requirements, states, schema, idempotency, ledger, refunds, disputes, marketplaces, reconciliation. Renewals: subscriptions. Triggers: "payment system", "checkout", "wallet", "ledger", "refund", "نظام دفع", "محفظة", "مدفوعات".'
argument-hint: "[what the payment feature must do]"
---

# Payment design

Goal: a design in which money is never lost, created or charged twice, and in which you can prove it every day. Reply in the user's language; identifiers and code in English. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Seven laws

1. **A timeout is unknown, not failed.** Ask the provider before charging again.
2. **One intent, one charge.** Idempotency key at every hop, backed by a unique constraint.
3. **The server decides the amount.** Never the browser or the app.
4. **The browser redirect proves nothing.** Only a verified webhook, or a server-side status query, marks a payment paid.
5. **Money is integer minor units plus a currency.** Never floating point. The number of decimals depends on the currency.
6. **Financial history is append-only.** Correct a mistake with a new, reversing entry.
7. **Reconcile daily.** Your database is a belief; the provider's settlement report and the bank statement are evidence.

## Handover

**Expects** `requirements`, when they exist. Test first the fact that changes most: whose money it is, or sale against authorise-then-capture. If a part is missing or two parts disagree, ask and name it; never guess.

**Delivers** `money-design`: states, invariants, provider facts with date and link, failure cases. Keep three lists apart: facts with their source, assumptions, not checked.

## Procedure

Read the project's rules, payment tables and installed versions first; if newer than these files, open the current documentation.

1. **Requirements.** → `references/requirements.md`. Business rules (fees, tax, refund windows, who bears chargebacks) come from the owner, never from you.
2. **Decide what you are.** A merchant taking payment for its own goods is the simple case. Holding money for others usually brings licensing: say so early, and have a lawyer or the provider confirm.
3. **Pick the integration style.** Hosted page or provider iframe by default: card data stays off your servers. → `../integrate/references/security-pci.md`
4. **State machine.** → `references/state-machine.md`
5. **Schema.** Adapt `assets/schema.postgres.sql`; port its constraints too.
6. **Flows, including failures.** → `references/flows.md`
7. **Recurring charges** → the `subscriptions` skill.
8. **Ledger**, if you have balances, fees, several parties or partial refunds. → `references/ledger.md`
9. **Reconciliation and operations.** → `references/reconciliation.md`
10. **Test plan.** → `../review/references/test-matrix.md`
11. **ADR and approval.** Payment designs need the owner's explicit yes before implementation.

## Size it honestly

| Situation | Enough |
| --- | --- |
| One shop, one provider, full refunds | Payments, attempts, webhook events, refunds, daily reconciliation |
| Fees, partial refunds, several providers | Add the double-entry ledger and a provider interface |
| Wallets, marketplace, payouts | Ledger is mandatory, with holds, payouts, approvals and licensing advice |

No multi-provider router for one provider, but keep provider names and statuses out of the order code from the first day.

## Where AI goes wrong here

- PA-41, PA-33: a sale assumed, a fee or a refund window made up.
- PA-21: only the happy states drawn.
- PA-16, PA-18: no state for "we don't know".
- PA-35: a ledger with the sale and nothing else.
- PA-50: "no licence needed".

Details: `../ai-pitfalls/references/coverage.md`.

## Output

The `money-design`: requirements · integration style and PCI consequence · states · schema · failures · postings · reconciliation · test plan · open business and legal questions.

## Prove it

- Walk one payment through each failure in `references/flows.md` and name the row, constraint or job that saves it. A failure with no answer is a gap: say so.
- Each invariant has a constraint, a test or a daily query beside it. If it has none, it is a wish.
- If the schema was changed, apply it to an empty database and try the forbidden cases. If that wasn't possible, write "schema not run".
- Don't claim that a design is compliant, or that it can't charge twice. Say which cases it covers.
