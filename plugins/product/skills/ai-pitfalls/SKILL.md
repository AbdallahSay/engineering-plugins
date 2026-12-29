---
name: ai-pitfalls
description: 'Load this to check product work written by an AI, or when a finding carries a PR- number: invented statistics, fake or simulated customers, flattery, vanity numbers, "validated" without proof. Triggers: "check this market report", "is this AI analysis reliable", "what does PR-09 mean", "الأرقام دي حقيقية؟", "راجع دراسة الـ AI".'
argument-hint: "[document, or PR-number]"
---

# AI failures in product work

Goal: find where confident text has replaced evidence, and put a control there. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

In code, a wrong line can fail a build. Here nothing fails: an invented market size reads exactly like a real one, and the bill arrives months later. So the controls are a ledger that a script can check, sources that someone opens, and dates that cannot be moved quietly.

## Checking a document

1. **Mark each claim**: figure, statement about customers, statement about competitors, legal statement, prediction.
2. **Ask of each: how does the author know?** No answer means remove it or label it as an assumption. Do not look for a source that would fit an invented figure; search for the true figure.
3. **Run the scripts** in "${CLAUDE_PLUGIN_ROOT}/scripts/":
   - `check-evidence.mjs <ledger> --decision <page> --against <old copy>`
   - `check-questions.mjs <guide>` · `read-result.mjs 7/40 --kill 10%` · `unit-economics.mjs --help`
4. **Open the three sources that carry the conclusion.** Scripts cannot do this for you.
5. **Look up the entries** below, and report with ID, line, why it matters and the correction.

## Catalogue

| IDs | Subject | File |
| --- | --- | --- |
| PR-01 to PR-08 | Figures, sources, competitors | `references/evidence.md` |
| PR-09 to PR-18 | Customers and interviews | `references/customers.md` |
| PR-19 to PR-24 | Judgement and framing | `references/judgement.md` |
| PR-25 to PR-33 | Experiments, decisions, first slice | `references/experiments-and-decisions.md` |
| PR-34 to PR-45 | Numbers, usage, process | `references/numbers-and-process.md` |
| All | Severity, control, script rule, eval | `references/coverage.md` |

## The five that do most damage

- **PR-01** a figure with no source. **PR-09** simulated people counted as customers. **PR-12** words counted as demand. **PR-19** flattery. **PR-26** a line moved after the result.

## Prove it

- Each finding quotes the line and names the control that would have caught it.
- After corrections, run the script again and show its last line.
- Try to disprove your own findings: a figure may have its source in a footnote.

If a check fails, repair the evidence, not the wording. Rows are not deleted or renamed to get a clean run (PR-44).

## Known limits

This plugin **does not prevent all errors**. The scripts see structure, dates and some English and Arabic wording. A false row with a tidy link and a plausible date passes. They do not open links, judge samples, or know the law. Arabic patterns cover common Egyptian, Gulf and standard forms, not every spelling. Rates of failure in the cited studies belong to the systems tested then. What remains is a person who opens the sources and talks to real customers.
