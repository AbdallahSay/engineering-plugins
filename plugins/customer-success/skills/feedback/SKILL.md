---
name: feedback
description: 'Load this to turn requests, complaints, support logs and reasons for leaving into patterns with counts: what comes up, for how many customers, and what the product or sales side should know. Triggers: "what do customers ask for most?", "summarise the support log", "feature requests", "العملاء بيطلبوا إيه", "لخّص الشكاوى".'
argument-hint: "[support log, notes or time span]"
---

# From messages to patterns

Goal: a few patterns with count, example and what is not known, so that others can decide. This skill doesn't decide what gets built. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## What goes out

Delivers `customer-signals` to `product`, `marketing`, `outreach` and `backend`: signal · how many of how many · example · consent to use publicly. Facts, assumptions and "not checked" stand apart. Consent is "no" unless a written yes is filed. It works from pasted notes too; if the log lacks customer or date, ask for them, don't estimate counts.

## Procedure

1. Agree on time span and sources: cases, conversations, reasons for leaving, notes from training. Note which customers appear in **none**.
2. Read a sample of 20 to 30 messages yourself before you name a theme. Themes come from the texts, not from expectation.
3. Give each row one theme named after the customer's job: "change prices quickly", not "UX". `references/patterns.md`.
4. Count:
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/support-themes.mjs" <log.csv> --as-of <date>
   ```
   `--words <themes.txt>` sorts rows without a theme by words; read a sample of its choices.
5. For each important pattern: customers, contacts, revenue touched, harm, how they manage today, one example with its case number.
6. Say what would contradict it, and what you don't know.
7. Hand it over. When something is decided, tell the customers who asked, also if it's "no".

## Likely failures in this job

- **CS-39** one loud customer becomes the plan.
- **CS-41** a theme or quote that nobody said.
- **CS-21** those who say nothing are forgotten.
- **CS-10** "we'll build it" while collecting wishes.
- **CS-15** names and phone numbers in the summary.

Explained in `ai-pitfalls`.

## Neighbours

`product` runs interviews and decides. `marketing` uses customers' words, with consent. `support` keeps the known answers. `testing` turns a returning fault into a test.

## Prove it

- Each pattern has case numbers that can be opened; open three of them at random and check that they say so.
- Totals match the log; rows left out are named.
- If two people sort 20 rows and disagree on more than a few, rename the themes and sort again.
- May not be claimed: "customers want" from one customer, percentages from a handful, or a quote that isn't word for word.
