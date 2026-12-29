---
name: diagnose
description: Load when tests fail sometimes, fail only in CI, on one machine or in one order, are slow or hang, or when a bug escaped although tests were green. Finds the cause before changing anything. Triggers - "flaky test", "passes locally fails in CI", "tests are slow", "التيست بيفشل أحيانا", "شغال عندي بس", "الاختبارات بطيئة".
argument-hint: "[test name, log, report or finding]"
---

# Unstable, slow or misleading tests

Goal: name the cause with evidence, then fix that. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

A failing test has three possible owners: the product, the test, or the environment. Until you know which, change none of them. An unstable test is often a real defect: in a study of 201 fixes in open-source projects, 24% changed the product code, and [nearly all of those fixed a bug in it](https://mir.cs.illinois.edu/marinov/publications/LuoETAL14FlakyTestsAnalysis.pdf).

## Procedure

1. **Read the whole failure**: first error, not the last; expected and actual values; time; machine; parallel tests; whether it was a retry.
2. **Measure.** Collect reports of several runs of the *same* commit:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/test-report.mjs" run1 run2 run3 ...`
3. **Reproduce** with one changed condition at a time: alone, whole class, other order, repeated 50 times, fewer cores, other time, zone, culture or system. What makes it fail tells you the family → `references/flaky.md`.
4. **State a cause that explains all the evidence**, including why it usually passes. Predict: "if I do X, it fails every time". Do X. If the prediction fails, the cause is wrong.
5. **Fix at the cause.** Product race: fix the product, keep the test. Shared state: isolate it. Unknown moment: wait for a condition.
6. **Slow or hanging** → `references/slow-suites.md`.
7. **Escaped bug** → `plan` skill, `legacy-and-regression.md`.

Can't reproduce it? Add evidence for next time (trace, log, dump, seed) and say that the cause is unknown.

**With a `findings` handover** (from a review), expect finding, evidence, stage of the cause and fix check. Reproduce one finding first; a review can be wrong. If evidence is missing, ask its author. Answer each finding with: test that failed, cause, fix, or "not reproduced" and what you tried.

## Most likely mistakes here

- **TE-30** a retry, called a fix. It lowers the rate of red, not of races.
- **TE-26** a longer sleep or time-out.
- **TE-04** skipping the test. If the team must quarantine it: ticket, owner, end date, and it still runs outside the gate.
- **TE-03** relaxing the assertion until it accepts both outcomes.
- **TE-48** changing product code to satisfy the test without knowing that the product was wrong.
- **TE-43** "fixed", after one green run.

## Prove it

- Before the fix: the failing command and its rate (for example 7 of 50). After it: the same command, the same number of runs, no failure.
- A failure rate *p* survives *n* clean runs by luck with probability (1 − p)^n. At 5% you need about 60 clean runs.
- The forced reproduction from step 4 now passes.
- `node "${CLAUDE_PLUGIN_ROOT}/scripts/diff-tests.mjs"` shows no weakened assertion, skip, retry or longer time-out that you didn't explain.

Report cause, evidence, fix, runs before and after, and other tests with the same pattern. Don't say "should be stable now".
