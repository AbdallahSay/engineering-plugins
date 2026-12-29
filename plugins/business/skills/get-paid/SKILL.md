---
name: get-paid
description: 'Load before making or correcting an invoice, writing a payment reminder, matching transfers to customers, or recording a refund. Triggers: "invoice", "late payment", "who paid", "changed bank details", "فاتورة", "العميل اتأخر في الدفع", "مين دفع", "رد فلوس".'
argument-hint: '[invoice data, register or statement path]'
---
# Get paid

Goal: correct invoices, money matched by evidence, polite and firm collection. Not tax or legal advice. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**From an earlier step.** Expects `money-design` (from `payments`): states, invariants, provider facts, failure cases. Test first whether its "paid" state means money seen in the account or only started. If a part is missing, ask; never guess. Manual transfer or wallet works without it. Online payment code belongs to `payments`.

## Procedure

1. Read the offer or agreement and the existing register. Continue its numbering.
2. Ask what the accountant has confirmed: registered or not, tax on this service, electronic invoice system. If nothing, write a payment request without tax and list the questions. Country background is in the `agreement` skill.
3. Follow `references/invoice.md`: fields, whole minor units, numbering, corrections by credit note.
4. Leave payment details as a placeholder. The user fills them outside the repository.
5. For collection, matching, refunds and fraud, read `references/collecting.md`. Look at a fresh statement before each reminder; drafts are in `assets/reminders.md`.
6. For a payment without reference, prepare one question to the payer. Don't assign it.
7. For new bank details by message: stop, call a number known before.

## Where this goes wrong

- **BU-32 Matched by amount.** The wrong customer is marked as paid.
- **BU-34 A screenshot counted as money.**
- **BU-33 Changed bank details believed.**
- **BU-30 Tax charged without a confirmed basis.**
- **BU-31 A PDF taken for the electronic tax invoice.**
- **BU-36 An issued invoice edited**, or a refund without a record.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-invoices.mjs" <register.csv> --rate <confirmed rate> --country EG`
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/money.mjs" match <register.csv> <statement.csv>`

Column names are in `assets/invoices.csv` and `assets/statement.csv` (invented data). Compare the total still due with the user's own figure and explain any difference.

If a check fails on an issued invoice, don't change the invoice: propose a credit note and ask the accountant. A gap in numbers needs a reason, not a new number.

Do not claim that a payment is final, a tax treatment right or an invoice officially accepted. Name what was matched by reference, what is only a guess and what is unknown. Claude never sends, files, pays or types bank details; the user does.
