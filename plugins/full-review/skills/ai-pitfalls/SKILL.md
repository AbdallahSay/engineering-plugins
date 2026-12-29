---
name: ai-pitfalls
description: 'Load this to catch failures of reviewing and of claiming done: false proof, invented citations, skipped tests, silent gaps, or when a script prints an FR code. Mistakes inside one field belong to that field. Triggers: "can I trust this review?", "it says all tests pass", "FR-07", "أثق في المراجعة دي؟", "بيقول خلص وهو مخلصش".'
argument-hint: "[change, review text, FR code or project]"
---

# Failures of reviewing and of saying "done"

Goal: catch the mistakes that look like good work, and put a control in the project so that nobody has to remember them. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Mistakes in one field (queries, components, security) belong to that field's own skill.

## The catalogue

| Group | IDs | File |
| --- | --- | --- |
| False proof | FR-01, 03 to 08, 16 to 21 | `references/proof-mistakes.md` |
| Unfinished work | FR-02, 09 to 15 | `references/unfinished-work.md` |
| Wrong direction | FR-22, 23, 34, 35, 38, 39, 40 | `references/wrong-direction.md` |
| Weak review | FR-24 to 33, 36, 37 | `references/reviewer-mistakes.md` |

`references/coverage.md` lists every ID with its severity, control and test. Control levels: **1** made impossible by a setting, type or permission · **2** caught by an automatic check · **3** caught by a test · **4** a question for a person.

## Procedure

**An FR code was printed.** Read that entry, open the place, decide: real, or noise with a reason.

**Work by an AI must be judged.**
1. Rebuild the request from the user's own words.
2. Run the scripts:
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/change-map.mjs" <repository> --base <ref>
   node "${CLAUDE_PLUGIN_ROOT}/scripts/release-facts.mjs" <repository> --base <ref>
   ```
   and, for a written report or review, `node "${CLAUDE_PLUGIN_ROOT}/scripts/check-review.mjs" <repository> --base <ref> --review <file>`.
3. Read the group that fits the risk, not all four.
4. Go on with `verify-done` for a claim, or `review` for code.

**Guards for a project.** Read its pipeline and settings and the installed versions first. Take the blocker rows of the coverage table, find what is missing, and propose the strongest level that is cheap here. Usually three: a gate job that cannot be skipped, a runner that fails on zero tests, and permissions that keep an agent away from production. Change settings only after a yes.

## Likely failures in this job

- **FR-29** calling something wrong because it "looks like AI". Style proves nothing.
- **FR-30** giving up a correct finding because the author is confident.
- **FR-32** the same session judging its own work.
- **FR-17** adding a guard, then loosening it when it is red.

## Known limits

- This does not prevent all mistakes. It covers failures that are known and repeated.
- The scripts compare text. They miss reflection, unusual names, other languages, and a wrong rule written cleanly. No leads doesn't mean correct.
- `check-review.mjs` tests that a citation exists, not that the finding is true. A liar with real line numbers passes.
- Level 4 entries depend on someone asking the question.
- Whether a requirement was understood can only be settled by the person who gave it.
- Research figures here describe particular models and data sets. They show that a failure is real, not how often it happens to you.

## Output

ID · where · what it breaks here · evidence · correction · guard so that it does not return. Then what was not checked.

## Prove it

- A guard counts when it was seen to fail: make the mistake on a scratch branch, watch the check turn red, undo it.
- A finding counts with a reproduced run or a traced line, as in `review`.
- If a check cannot run here, give the exact command and mark it "not run".
- Never claim that a project is "protected against AI mistakes". Name the IDs that have a control.
