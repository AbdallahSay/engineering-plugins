---
name: review
description: 'Load this before reviewing code or a design that charges, refunds or records money, even one small file - double charges, lost payments, forged webhooks, wrong amounts, races, secret leaks, PCI scope. Money already wrong: incident. Triggers: "review payment code", "is my checkout safe", "راجع كود الدفع", "الدفع آمن؟".'
argument-hint: "[path, diff or design]"
---

# Payment review

Goal: find the ways this system loses, duplicates or leaks money, with proof for each. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. **Map the money paths.** Read the project's rules and installed versions, then, from the code: create payment, webhook, return page, poller, refund, payout, admin actions, scheduled jobs. For each: who calls it, what it writes, which transaction.
2. **Run the scanner** for quick leads. It is pattern-based: it misses things and raises false alarms, so confirm each hit by reading.
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-payments.mjs" <path>` Each lead carries a `PA-nn` explained in `../ai-pitfalls/references/`.
3. **Check the seven laws** below on each path.
4. **Play the failures**: for each external call and each commit, ask what is true if the process dies just before, and just after. Then run each path twice at the same moment.
5. **Compare tests** with `references/test-matrix.md`; examples to copy are in `references/control-tests.md`.
6. **Disprove before reporting.** Look for the constraint, job or check elsewhere that already covers it.

For independence, or when you wrote the code, use the `payment-auditor` agent.

## Checks

1. **Unknown outcome**: is a timeout or 5xx treated as failure, letting the customer pay again? Is there a status query or poller?
2. **Idempotency**: unique constraint, or a check followed by an insert? Is the key per intent, or generated afresh for each retry?
3. **Amount**: does any price, currency, discount or quantity come from the client unchecked? Is the paid amount compared on the webhook?
4. **Proof of payment**: can the return URL, a client call or an unsigned webhook mark an order paid? Raw body? Constant time? Does a missing secret fail closed?
5. **Money type**: float or double anywhere, including the frontend and SQL column types? Currency decimals? Rounding leftovers?
6. **History**: are ledger rows, amounts or payment records updated or deleted?
7. **Reconciliation**: would anyone notice a lost webhook, and how soon?

Also: refunds above captured and concurrent refunds; stock, coupon and wallet races; authorisation on refunds and on reading other people's payments; test/live confusion; secrets and card data in code or logs; provider call inside a database transaction; fulfilment run twice; swallowed exceptions returning 200.

## Severity

- **Critical**: money can be lost, taken twice or stolen, or card data exposed.
- **High**: the same, but needing an uncommon failure or timing.
- **Medium**: money is right, but staff can't see or fix the problem.
- **Low**: hardening.

## Output

1. Verdict: safe to take real money, or not, and what blocks it.
2. Findings: severity · file and line · step-by-step scenario with amounts · fix.
3. If money may already be wrong, say so first and use the `incident` skill. Don't run anything on production or issue refunds.
4. Missing tests.
5. What you couldn't verify.

## Where AI goes wrong here

- PA-47, PA-44: trusting green tests whose fake provider never fails.
- PA-43: reviewing a handler that no route reaches.
- PA-28: praising "already paid, skip" where it hides a second charge.
- PA-46: a rewrite proposed where one constraint is enough.

## Prove it

- Each Critical or High finding has a failing test, a query result, or exact steps with amounts. Otherwise label it "suspected".
- A scanner with no leads is not a verdict. Say what you read and what you didn't.
- If a finding can't be reproduced, say so; don't soften the severity or drop it in silence.
