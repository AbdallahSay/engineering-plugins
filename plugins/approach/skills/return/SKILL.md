---
name: return
description: Load this when a gate, test, review or release fails, or when a decision changes, before fixing anything. Finds the stage where the cause was created, returns there and rechecks only what depended on it. Triggers - "the gate failed", "requirements changed", "same bug again", "نرجع لأنهي مرحلة", "المرحلة فشلت", "غيّرنا القرار", "المشكلة بترجع تاني".
---

# Go back to the cause

Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

A problem usually shows later than it was made. Fixing it where it shows leaves the cause in place.

## Find the stage

Ask in this order, and stop at the first yes:

1. Is the need itself wrong or unproven? → 0
2. Was a rule or limit missing, vague or contradictory? → 1
3. Was it built as decided, and the decision is wrong? → 2, or 3 for screens
4. Was the task, its order or its check missing? → 4
5. Was the decision right and the code wrong? → 5. Most failures end here; do not reopen the design for a bug.

Prove the cause before returning: reproduce the failure, then show that the suspected cause produces it. If two causes fit, find the check that separates them.

## Do it

1. `approach.mjs fail N --cause M --key short-name --reason "..." --evidence "..."`. Use the same key when it is the same cause, even if the symptom looks different. A new name for an old cause hides the loop.
2. Correct the decision with `change D1 --text "..."`. If the user approved it, they approve the change. If no recorded decision was wrong, one was missing: record it.
3. Reopen finished tasks that the change makes wrong: `reopen T1 --reason "..."`.
4. Move forward again. Gates marked **recheck** are checked, not rebuilt: often they still hold. Gates that did not rely on the change stay passed.
5. Add the check that would have caught this at the stage where it was made. If it belongs to a concern (speed, search, security...), its early look was too weak: name what the next look must measure. Then `learn ... --pays P1`: the gate asks what this failure taught, and later projects are asked too.

## When it stops

The third failure of one gate for one cause stops the work. Do not try a fourth variation. Show the user what was tried, the evidence, and four choices with their cost: smaller scope, another decision, accept the risk, or stop. Record their choice with `resolve`.

Also stop early when the attempts teach nothing new, or when the cause is outside your reach (an account, a supplier, missing information).

A result that is correct but weak is not a failure and has no cause to return to: use `raise`. If its weakness comes from an earlier decision (the idea itself bores the customer), it is one: return there.

## Do not

- Weaken the gate, the test or the requirement so that it passes.
- Restart everything because one decision changed.
- Carry on "for now" with a known wrong decision. If time forces it, the user accepts the risk in writing.

In these skills, `approach.mjs` and its bare commands mean `node "${CLAUDE_PLUGIN_ROOT}/scripts/approach.mjs"`; run it with `--help` for the options.
