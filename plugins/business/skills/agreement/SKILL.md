---
name: agreement
description: 'Load before drafting, comparing or explaining a contract, or before treating a chat "ok" as signed. Makes an outline and lawyer questions, not a contract. Triggers: "contract", "client agreement", "is this signed", "عقد", "اتفاق مع العميل", "أسأل المحامي إيه".'
argument-hint: '[the deal, or the path to a contract]'
---
# Agreement

Goal: the business decisions written plainly, and precise questions for a lawyer. Never a finished contract, and never legal advice. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. Read the accepted offer, sale notes and any earlier agreement. If two of them differ, stop at that point and show the difference.
2. Ask in which country each side is, whether the customer is a business or a private person, and who will review.
3. Go through `references/topics.md`. Write each decision as decided, proposed or unknown, in `assets/agreement-outline.en.md` or `.ar.md`.
4. Open the country file (`references/egypt.md`, `saudi-arabia.md`, `uae.md`). Reopen its official link before using a line. For another country, collect questions only.
5. Write the questions for the professional with `references/when-to-ask.md`.
6. For signing and two languages, read `references/signature-and-language.md`. Record the state exactly: discussed, chat yes, written acceptance, one signature, both.
7. For a contract that the customer sent: list differences from the offer, one-sided rights, renewal, ending, data, payment. Don't call anything standard or safe.

**Delivers** `terms` to `customer-success` and `outreach`: scope, exclusions, price and dates, ending, status of signature. Keep three lists apart: facts (with the document they come from), assumptions, not checked. If the `approach` plugin is installed, use its form; otherwise the same headings in a note.

## Where this goes wrong

- **BU-01 Another country's template**, with its laws and words.
- **BU-02 An invented article or law number.** It looks exact, so nobody checks.
- **BU-03 The user's wrong legal assumption is accepted.**
- **BU-08 A chat "ok" becomes "signed".**
- **BU-10 No way out:** ending, refund and data are missing.
- **BU-12 Two languages, none prevails.**

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-documents.mjs" <outline.md> --type agreement --country EG --pair <other.md>`
- Each law, threshold or deadline in the text has an official link that was opened today, its country and the date. Otherwise it is written as a question.
- Compare scope, amounts and dates with the offer, line by line. For a second look use the `paperwork-reviewer` agent.

If a link doesn't open, say so and turn the line into a question. Don't use memory instead.

Do not claim that anything is valid, enforceable, signed or safe. Report decisions, questions with the person who answers them, and what was not checked. The user signs and sends; signed papers and IDs stay outside the repository.
