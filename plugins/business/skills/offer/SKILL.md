---
name: offer
description: 'Load before writing or changing a quote, proposal or price offer: countable scope, exclusions, validity, tax status, acceptance and renewal. Triggers: "write a quote", "proposal for a client", "عرض سعر", "اعمل عرض للعميل", "العميل عايز سعر مكتوب".'
argument-hint: '[what is offered, or the path to a draft]'
---
# Offer

Goal: a short offer that a stranger would read exactly as both sides mean it. It is a draft, not legal, tax or financial advice. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**From an earlier step.** Expects `won-customer` (from `outreach`): customer, what was promised, price said, contact, success measure, dates. Test first whether the price said and each promise appear in a message or note, or only in memory. If a part is missing, ask; never guess. Works from the user's own words too.

## Procedure

1. Look for existing offers and the project's own rules. Continue their numbering and style.
2. Ask only for what changes the offer: who buys and in which country, what exactly, limits, price and currency, dates, who may accept. Invent none of them: write `[placeholder]`.
3. Read `references/scope-and-acceptance.md`. Make each item countable and list what is not included.
4. Compare with the released product. An item that doesn't work today is marked as to be built, with a date the owner confirmed.
5. Write from `assets/offer.en.md` or `assets/offer.ar.md`. State tax as excluded, included or not charged. The rate and the right to charge it come from the accountant. Country background: the `agreement` skill's `egypt.md`, `saudi-arabia.md`, `uae.md`.
6. Keep the draft note and the table of open questions until they are answered.
7. After a yes, record who, when, which version and by which channel. Then use `agreement` or `get-paid`.

`product` owns the price decision and `outreach` the conversation. This skill changes neither silently.

## Where this goes wrong

- **BU-05 Scope without edges.** "Menu and support" with no number.
- **BU-06 It never ends.** No validity date or period.
- **BU-07 Nobody knows how to say yes**, or who may.
- **BU-13 Tax not mentioned.** Both sides assume the opposite.
- **BU-04 Absolute promises**, such as "unlimited" or "always".
- **BU-17 An invented detail** that looks like a decision.

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-documents.mjs" <offer.md> --type offer`; with two languages add `--pair <other.md>`; add `--final` before the user sends it.
- Read the totals again from the lines. If the offer is in the register, run `check-invoices.mjs` too.
- Read the three questions a customer would ask: what, how much in total, how do I leave?

If a check fails, repair the text, or explain why the line is right. Don't delete the draft note or a question to get a clean result.

Do not claim that the offer is binding, lawful, tax-correct or accepted. Say what was checked, what is still a placeholder, and who must answer which question. The user sends it.
