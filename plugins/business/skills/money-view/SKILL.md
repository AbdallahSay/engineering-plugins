---
name: money-view
description: 'Load before answering how much money is left, how long it lasts, or how much depends on one customer. A simple cash view in ranges, not accounting or advice. Triggers: "runway", "cash flow", "can we afford", "الفلوس تكفي كام شهر", "الدخل والمصاريف", "كاش فلو".'
argument-hint: '[path to entries, and today''s balance]'
---
# Money view

Goal: the owner sees free cash, how long it lasts in ranges and what depends on one customer. Not accounts, a forecast or financial advice. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**In from `paid-media`:** `ad-results` (account and period, spent and results, what was tested). Test first: count the orders in the books for the same days; advertising platforms claim sales that would have come anyway. Use the books, and show the difference.

## Procedure

1. Ask for the export, today's balance, and money held for others: tax collected, deposits, months paid in advance. Ask for customer codes, not names or account numbers.
2. Read `references/cash-view.md`. Prepare a copy like `assets/entries.csv`, outside the repository. Never change the original.
3. Separate owner's money and personal spending. If the two are mixed, say that every figure is uncertain.
4. One currency at a time. Ask for a rate and its date; never invent one.
5. Run the script. Ask about yearly costs outside the months used.
6. Report ranges, then the most important sentence first. If free cash is near zero, begin with that.
7. Show the effect of options that the owner names. The decision stays with the owner; loans, debt or closing need the accountant and maybe a lawyer.

`product` owns price. `get-paid` owns overdue invoices; an unpaid invoice is not cash.

## Where this goes wrong

- **BU-38 Owed money counted as free:** tax, deposits, yearly payments, loans.
- **BU-39 A precise number from three months.**
- **BU-40 One customer carries the business**, and an average hides it.
- **BU-37 Personal and company money mixed.**
- **BU-41 Advice that isn't ours to give:** invest, borrow, dismiss, buy currency.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/money.mjs" cash <entries.csv> --balance <amount> --held <amount>`
- Check by hand: opening balance plus everything in, minus everything out, equals the balance in the bank. If not, entries are missing, and the view waits.
- Say which months were used and that the current month was left out.

If the script refuses the file, repair the copy or ask; don't fill gaps with estimates.

Do not claim a forecast, profit, tax due or that the business is healthy. Allowed: "at the average of these months, between X and Y months, without the yearly costs listed here".
