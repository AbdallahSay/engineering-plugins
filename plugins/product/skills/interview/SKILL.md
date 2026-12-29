---
name: interview
description: 'Load this before planning, writing questions for, running or summarising customer interviews or surveys, in English or Arabic. Triggers: "talk to customers", "interview questions", "survey", "summarise these transcripts", "أسئلة للعملاء", "مقابلات", "استبيان", "أكلم العملاء إزاي".'
argument-hint: "[who you will talk to and what you must learn]"
---

# Interview customers

Goal: specific past events from the right people, written down as they were said. Reply in the user's language; write questions in the dialect of the people asked. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

**You cannot do the interviews.** You can prepare them, rehearse them and sort what came back. Never write answers on behalf of a customer.

## Procedure

1. **Name the decision** the interviews must inform, and the ledger rows (A1, A2) they can move. Interviews show whether a problem is real and how it is handled. They do not show whether people will buy; that needs `test-assumption`.
2. **Choose people** by what they did recently, not by age or title. → `references/recruiting-and-synthesis.md`
3. **Write 6 to 8 questions**, starting from the last time it happened. → `references/question-guide.md`. In Arabic, use `references/arabic-interviews.md`.
4. **Lint them**: `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-questions.mjs" <guide.md>`
5. **Settle personal data first**: what you collect, consent, where it is kept, when it is deleted. → `references/personal-data.md`
6. **Rehearse** once with a colleague. A simulated customer may be used to find clumsy questions; label every line `SIMULATED` and delete it afterwards.
7. **After each interview, within the day**: three facts, one surprise, exact words for the important ones, and what would change the guide. Add rows to the ledger with a code.
8. **After five, stop and read them all.** Change the group or the questions if nothing specific is coming back.

## Handover

**Receives** `interview-list` (usually from `outreach`): who, why they fit, source. **Test first**: open the source of two entries and check that the recent behaviour is really there. If a reason or source is missing, ask whoever sent the list; do not guess, and do not contact anyone yourself. **Gives on** ledger rows for `decide`: facts with a code and date, your assumptions, and what was not asked, kept apart. Without a list, start at step 2.

## Where this goes wrong

- **PR-13 Leading or imagined.** "Would you use...?" gets a kind yes. Ask what they did.
- **PR-10 Invented interviews.** Asked to "summarise the interviews" without transcripts, say that none were given. Quotes are copied, never improved.
- **PR-09 Simulated customers.** They agree too easily and cannot have done anything. Rehearsal only.
- **PR-14 Wrong people.** Friends, other founders, and users who do not pay.
- **PR-16 False agreement.** Report who disagreed and how many were asked, not "customers want".
- **PR-18 Personal data** in notes, prompts and ledgers.

## Prove it

- The question checker reports nothing left to rewrite, or you can say why a flag is wrong.
- Every finding points to a code and a sentence in the notes: search the transcript for the quote. If the search fails, remove the quote.
- Counts are written as "7 of 11".
- `check-evidence.mjs` shows no PR-09, PR-10 or PR-18 error.

If a check fails, go back to the notes, not to the wording. Never claim "validated", "customers want" or a percentage from a handful of talks. If no interview has happened, the correct report is "0 interviews; here is the guide".
