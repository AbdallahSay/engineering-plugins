---
name: onboard
description: 'Load this when a customer has just said yes, or an account is empty, half filled or unused: handover from the sale, collecting content, importing prices and data, go-live, first real benefit. Triggers: "set up a new customer", "import this price list", "عميل جديد", "ارفع المنيو", "العميل مش بيستخدمه".'
argument-hint: "[customer, handover note or price list]"
---

# From yes to the first real benefit

Goal: the customer gets, soon, the thing they bought, and says so. A created account is a step, not the goal. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## What comes in, what goes out

Expects `won-customer` (customer, what was promised, price said, contact and channel, success measure, dates), usually from `outreach`. First test **what was promised**: compare it with what the product does today. A missing part is asked from the person who sold it or from the user, never filled in. Goes out: a plan with dates, a confirmed list, the first benefit with its evidence; facts, assumptions and "not checked" apart. A handover is information, not permission to write to the customer.

## Procedure

1. Read the project's own notes, product version and existing templates first.
2. Write the handover in `assets/handover-note.md`. Restate it in three lines and have the user confirm it. `references/handover-and-plan.md`.
3. Name the **first benefit** as an event somebody can see: "a guest opened the menu from the table code", not "account ready". `references/first-benefit.md`.
4. Plan backwards from that event. Take from the owner only what is needed for it, in the form they already have: photo, PDF, voice note, old list.
5. Import on a copy or as a draft, then check:
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/check-import.mjs" <prepared.csv> --against <customer-original.csv> --currency EGP
   ```
   `references/import-and-check.md`.
6. The customer confirms prices and names **in writing**, on a phone-sized preview. Until then nothing is public.
7. Go live, then open it as a stranger: another phone, mobile data, not signed in, both languages.
8. Watch for the first benefit. If it has not come by the agreed day, find out what is in the way; don't send "just checking in".
9. Train the person who will do the work (`train`), then agree on support (`support`).

`assets/onboarding-checklist.md` holds the steps with owner and proof.

## Likely failures in this job

- **CS-01** "set up" while nobody uses it.
- **CS-02**, **CS-03** a wrong price goes public because nobody at the customer read the list.
- **CS-04** invented descriptions, ingredients, allergens or translations.
- **CS-05** a promise from the sale gets lost.
- **CS-06** go-live checked only in the owner's own signed-in browser.
- **CS-40** the list was made from last year's file.

Explained in `ai-pitfalls`.

## Neighbours

`outreach` finds and wins customers. `business` handles the contract and invoice. `product` decides what is built and defines the metrics. `database` or `backend` handles bulk imports by code.

## Prove it

- Script output with its counts, the customer's written confirmation, and the first-benefit event with its date.
- A script error or a count that doesn't match stops the import. Correct the list and compare again.
- May not be claimed: "onboarded" without the event, "prices checked" when only the script checked them, or "sent" when it is a draft.
