---
name: verify-done
description: 'Load this before saying work is finished, and when a person or an AI claims it is done, fixed or tested. Turns the claim into checks and runs them. Triggers: "is it really done?", "did it work?", "definition of done", "خلصت فعلا؟", "اتأكد انه شغال", "بيقول خلص".'
argument-hint: "[claim, task or change]"
---

# Is it really done?

Goal: replace "should work" with something someone saw. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. This checks a claim against its request; to judge the code itself use `review`.

## Procedure

1. **Rebuild the request** from the user's words, not from the summary of the work. List every promise, including "and", "also" and "everywhere". Read the project's own definition of done and its installed versions.
2. **Split the claim** into statements that can be false: *the endpoint exists · it is reachable · it refuses the wrong tenant · old data still loads*.
3. **Choose the evidence** for each: `references/evidence.md`. Prefer watching the behaviour over reading the code.
4. **Look for half-finished work.**
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/change-map.mjs" <repository> --base <ref>
   node "${CLAUDE_PLUGIN_ROOT}/scripts/release-facts.mjs" <repository> --base <ref>
   ```
   Then start from the user's door: which menu, link, route or schedule leads here?
5. **Run it.** Clean build where it matters. One normal case, one failure, one repeat.
6. **Test the tests.** Break the new code on purpose in one place; a test must fail. Undo it and confirm with `git diff`. Weak patterns: `references/weak-tests.md`.
7. **Compare the diff with the request**: anything asked for and absent; anything present and not asked for.

## Handover

**Receives `build-evidence`** (version, what changed, commands and results, new settings, known gaps) and **`test-plan`** (requirement, level, data, not covered), from `.approach/handoffs/` or the conversation. Test first that the version named is the version in front of you, then run one of its commands again. If one is false, treat every row as a claim and send it back. A missing part is asked for, not guessed: an empty "known gaps" is itself a question. Keep facts, assumptions and not checked apart in what you pass on.

## Likely failures in this job

- **FR-01** "done" with no command behind it.
- **FR-02** written but never connected: nothing leads to it.
- **FR-08** the evidence is older than the last edit.
- **FR-09** a promise from the start of a long session was lost.
- **FR-16, FR-17** a test was removed or loosened to reach green.

Explained in `ai-pitfalls`.

## Rules

- A statement by a person or a model, a comment, a commit message and a green tick are claims, not evidence.
- "Done except…" is a useful answer. "Done" with a hidden exception is not.
- Checks must not touch production, send messages or charge anything. Ask first.

## Output

| Promise | Evidence: command or observation, and result | State |
| --- | --- | --- |

States: **Verified** · **Failed** · **Not verified** (reason, and the exact command for the user). Then one line: Done · Not done · Done except…

## Prove it

- Every **Verified** row names a command you ran in this session, or something you saw, with its result. Paste the line that matters.
- Count the tests that ran and compare with the number expected.
- If a check fails: show it and find the cause. Do not retry until it passes; passing on the second run is itself a finding.
- May not be claimed without evidence: "all tests pass", "no regressions", "works on mobile", "backwards compatible", "secure", "faster".
