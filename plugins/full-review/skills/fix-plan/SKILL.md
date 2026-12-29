---
name: fix-plan
description: 'Load this when there are more findings than can be fixed now, from any review, audit or incident: remove duplicates, rank, choose what to do first, track until proven closed. Triggers: "prioritise these issues", "what do I fix first?", "plan the fixes", "رتب المشاكل", "ابدأ بإيه؟", "خطة الإصلاح".'
argument-hint: "[findings, report or issue list]"
---

# From findings to fixes

Goal: a short ordered list that gets finished, instead of a long one that gets ignored. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. This skill plans and tracks; the work itself follows the project's own process and the skill of each area.

## Procedure

1. **Collect** from every source. Keep where each came from, the date and the commit.
2. **Check they are still true** on the current code. Old findings lie.
3. **Merge by cause.** Eleven missing checks may be one missing default. One fix in the shared place beats eleven edits.
4. **Rank**: `references/tracking.md`. Harm first, then how soon, then effort. Things that can't be undone and things that get dearer go early.
5. **Choose a batch** that fits the time there really is, usually five or fewer. Everything else gets one of: later, with the event that reopens it · accepted, by a named person · dropped, with the reason.
6. **Cut into changes** that can be reviewed and released alone. Order: stop the harm → add the test → fix the cause → look for the same mistake elsewhere → prevent its return.
7. **Agree before changing** anything that alters behaviour, data or a public contract.

## Handover

**Delivers `findings`** to the people or plugins that fix them. Each has: finding, evidence (file and line, or run, with the commit), stage of the cause (idea, requirements, design, build or release) and the check that closes it. Test one finding on the current commit before sending. Mark *reproduced*, *assumed* and *not checked* separately; an unknown cause stays "unknown", and a missing owner is asked for. Save it as `.approach/handoffs/findings.md` only if the project uses that folder or the user agrees.

## Likely failures in this job

- **FR-34** fixes grow into a clean-up of everything nearby.
- **FR-23** the symptom is fixed in one place, the cause stays.
- **FR-10** one layer is fixed: the server but not the import, the English text but not the Arabic.
- **FR-16** a finding is closed by removing the test or silencing the rule.
- **FR-01** "closed" without the check that found it being run again.

Explained in `ai-pitfalls`.

## Output

1. The batch: number · problem in one line · harm · fix · size (hours, day, days) · check that closes it.
2. Order and dependencies: what must come first, what can run side by side.
3. Later, accepted, dropped: one line each.
4. Decisions needed from the user, at most three, each with a recommendation.

If the project already tracks work somewhere, use that place and its format. Create issues or tickets only when asked.

## Prove it

- An item closes when the original check, run again, no longer finds it, **and** the new test failed before the fix.
- After each fix run the tests around it, not only the new one. Then look at the diff: does it contain only this fix?
- If a fix fails twice, stop. Write what was learned and look at the cause again, rather than trying a third variation.
- At the end count: found, fixed, accepted, open. The numbers must add up.
- May not be claimed: "all issues fixed" while anything is accepted, later or unverified.
