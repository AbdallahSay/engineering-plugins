---
name: learn-from-usage
description: 'Load this after a release or pilot, or when choosing product metrics: is it working, why do users leave, which feedback to act on, does the original decision still hold. Triggers: "north star", "retention", "nobody uses it", "users ask for", "what next after launch", "نقيس إيه", "المستخدمين بيمشوا", "نعمل إيه بعد الإطلاق".'
argument-hint: "[metric, feedback or release]"
---

# Learn from real use

Goal: compare what happened with what the decision page promised, and go back to that decision with facts. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. **Open the decision page and the ledger.** What was expected, by how many, by when? If nothing was written, say so and write it now for the next period. Do not invent a target that the result happens to meet.
2. **Choose one measure of repeated value**: the customer does the thing they came for, again, at the rhythm of the problem. → `references/metrics.md`
3. **Check the counting first.** Remove your team, tests and bots. Compare a few records by hand with the raw data. A sudden change is a tracking fault until shown otherwise.
4. **Read by starting week**, not in total: of those who began in week 1, how many still do it in week 4?
5. **Talk to three groups**: those who stayed, those who left, those who never started. → `references/feedback-and-return.md`
6. **Add rows to the ledger**: usage as `observed`, payment as `paid`, requests as `opinion`. Dates and counts, no names.
7. **Return to the decision**: continue, change or stop, with `decide`. Say which stage made the mistake, if there was one.
8. **Mark what depends on it**: requirements, design or screens that relied on a refuted assumption are "recheck".

## Handover

**Receives** `social-results` (from `social`): use only the questions people asked. Test first that they are from possible buyers and not from passers-by; views and likes say nothing about demand.

**Receives** `customer-signals` (from `customer-success`) and `customer-questions` (from `outreach`). **Test first**: "how many of how many". Recount it from the export or messages, as customers and not as messages, and check that the ledger row it cites still says the same. If the total, the example or the consent is missing, ask the sender; never fill it in, and publish no example without recorded consent. **Gives on** ledger rows and a changed or confirmed `demand-decision` through `decide`, with facts, assumptions and "not checked" apart.

Read-only by default: do not change tracking, send surveys or message users without the user's approval.

## Where this goes wrong

- **PR-38 Vanity**: sign-ups, downloads, page views and totals that can only rise.
- **PR-39 Only survivors asked.** People who left do not fill in the survey.
- **PR-40 Launch week and coincidence**: "sign-ups rose after the redesign".
- **PR-15 Percentages from a dozen users.**
- **PR-26 A new target** that fits the result.
- **The loudest request becomes the plan.** Requests describe a solution; find the event behind it.

## Prove it

- The number comes from a query or export that is saved with the answer, with its date range and exclusions. Someone else gets the same figure.
- Counts beside percentages; for a rate against a line use
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/read-result.mjs" 9/31 --kill 20%`
- `check-evidence.mjs <ledger> --against <copy from the decision>` explains every change since the decision.
- Causes are called causes only after a controlled comparison. Otherwise write "at the same time".

If data is missing, report "not measured" and what must be recorded from now on. Never estimate usage. A quiet product with no data is not a success.
