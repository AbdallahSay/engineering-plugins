---
name: health
description: 'Load this to find customers who may leave: usage exports, customers who never started, stopped or use it less, revenue at risk, who to contact first, health scores, churn numbers. Triggers: "who is about to churn?", "health score", "usage report", "مين هيمشي", "العملاء اللي بطّلوا يستخدموا", "مين أكلمه الأول".'
argument-hint: "[usage export, customer list or question]"
---

# Who is about to leave?

Goal: a short list of customers with a visible reason and one next step each. Not a score. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. Read how the project counts use, and what a row in the export means. Choose the action that is worth money to the customer, not sign-ins; leave out staff, tests and robots. `references/usage-export.md`.
2. Run:
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/usage-health.mjs" --usage <usage.csv> --customers <customers.csv> --as-of <last complete day>
   ```
   Files stay on this computer and outside the repository.
3. Clear the data first: gaps, unknown customers, `MOST_DECLINED`. A broken export looks like a mass departure.
4. Read each flag as a question. `references/signals-and-rules.md` says what else could explain it.
5. Add what no export shows: open cases, a new owner, a closed branch, a late payment, a tone that changed.
6. Order by what is at stake: revenue at risk, date of renewal, chance to repair it. Show customers **and** revenue, never one average.
7. Propose one step per customer: `references/actions.md`. The user approves each text and recipient.
8. Note what happened after it. After a few months compare the flags with who really left, and change the limits from that.

## A score is wanted

Offer the list instead: "stopped 20 days ago" can be acted on, "62 points" can't. Large companies publish weighted scores; GitLab's handbook does, together with the aim of testing it against real departures. Weights without that test are invented. With fewer than some dozens of departures there is nothing to test on.

## Likely failures in this job

- **CS-21** silence read as satisfaction.
- **CS-22** weights out of the air.
- **CS-23** a good average hides the one big customer.
- **CS-24** a season or holiday read as leaving.
- **CS-25** missing rows counted as zero use.
- **CS-27** own tests and robots counted as use.
- **CS-44** a limit moved until the list looks good.

Explained in `ai-pitfalls`.

## Neighbours

`product` defines metrics. `backend` or `database` builds the export. `business` handles unpaid invoices. `renew` prepares the talk before a renewal.

## Prove it

- Show the command, the limits used, the date, and the number of customers left out.
- Check two flagged and two unflagged customers by hand in the product.
- If the numbers don't match, stop and repair the export; contact nobody on that basis.
- May not be claimed: "satisfied" or "safe" for customers without a flag, a probability of leaving, or that a message saved someone.
