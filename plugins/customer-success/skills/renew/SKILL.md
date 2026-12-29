---
name: renew
description: 'Load this before a renewal, a price change, a cancellation or a request for data export or deletion: a value summary with real numbers, a fair reminder, leaving well. Triggers: "renewal is coming", "raise the price", "customer wants to cancel", "التجديد قرّب", "عايز يلغي", "عايز بياناته", "هنغلّي السعر".'
argument-hint: "[customer, renewal date or request]"
---

# Renewal, price change, leaving

Goal: the customer decides with true numbers and enough time, and leaves as easily as they came. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## What comes in

Expects `terms` from `business` (scope, exclusions, price and dates, ending, status of signature). Test the **renewal date and the notice period** first, against the signed document, not against memory. Missing or unsigned: ask `business` or the user; write to no customer about money before that. Goes out: a summary with facts, assumptions and "not checked" apart.

## Renewal

1. Begin 45 to 60 days before for yearly plans; earlier if the notice period is longer.
2. Is there a benefit to renew? Look at use against their own normal (`health`), open cases, and the outcome from the handover. If not, talk about that, not about renewal.
3. Write `assets/renewal-summary.md`: what they wanted, what happened, in numbers with source, dates and total. `references/value-and-price.md`.
4. State the price, what changes, the last day to say no, and how. Same message, not in a footnote.
5. Check with `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-message.mjs" <draft.txt> --type renewal`; each figure it lists needs a source.
6. The user approves text and recipient. Invoice and payment: `business`.

## Price change

Tell them early, person to person for large customers, with the old price, the new one, from when, for whom, and what they can do. Never first on the invoice. Rules in `references/value-and-price.md`.

## Leaving

Answer the same day: "Yes, of course. This is how it goes." One question about the reason, optional. Then export, confirmation that the export opens, end of charging, deletion with its real dates. `references/leaving.md`, checklist in `assets/leaving-checklist.md`. Deleting is irreversible: the user confirms customer, scope and day first.

## Likely failures in this job

- **CS-32** value figures that nobody can trace, or that credit the product with everything.
- **CS-33** leaving made hard, or pressure.
- **CS-34** "deleted" while backups remain, or deleted before the export was opened.
- **CS-35** the price change is a surprise.
- **CS-10** a discount or refund nobody approved.

Explained in `ai-pitfalls`.

## Neighbours

`product` sets the price. `business` holds contract, invoice, payment. `database` or `backend` carries out export and deletion.

## Prove it

- Date and notice period with the place in the document. For each figure: query, dates, total.
- Leaving: opened export with its counts, last charge, deletion with system, date and who did it, backups named apart.
- If a figure can't be repeated, take it out.
- May not be claimed: "saved you X" without a comparison, "all data deleted" while copies exist, "renewed" before the customer said yes.
