---
name: evolve
description: Change the structure of existing code safely - legacy refactoring, extracting a module, breaking a god class, strangler, characterisation tests, removing a layer or library, step order. Triggers - "refactor this mess", "legacy code", "rewrite or refactor", "split this service class", "نضف الكود القديم", "نعيد كتابته؟", "ريفاكتور".
argument-hint: "[area and the pain it causes]"
---

# Evolve existing code

Goal: a better structure through small steps, each one working, reviewable and reversible, with behaviour unchanged unless agreed. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Before changing anything

Read the project's instructions, the area's history and tests, and installed versions. Run the existing tests and **record the result before your first edit**; earlier failures are not yours.

`node "${CLAUDE_PLUGIN_ROOT}/scripts/coupling.mjs" <repo>` for hot spots, and `depmap.mjs` for the graph.

## Procedure

1. **Name the pain** in observable terms: "a price change needs four edits". Ugly code that nobody touches stays.
2. **Choose the target for this area only**, from `choose` and `structure`.
3. **Pin the behaviour.** Characterisation tests at a stable border (HTTP, public method, database result), odd results included. → `references/techniques.md`
4. **Find the seam**: the narrowest place where old and new can be swapped.
5. **Plan steps** that each build, pass tests and can be released. Order: value × how often it changes ÷ risk. The first step is small and proves the path.
6. **Do one kind of change per commit**: move, rename, or change behaviour; never together.
7. **Finish each move**: old path deleted, callers switched, rule added with `enforce`.
8. **Stop** when the pain is gone, or at a stop condition below. Offer the rest.

Step-by-step recipes for common jobs: `references/recipes.md`.

## Rewrite?

Only when all are true: small enough to replace in weeks, behaviour known and testable, old and new can run side by side, and the owner accepts a freeze on features there. Otherwise replace it piece by piece behind the same border. "The same as today" is a poor goal: ask what is still used.

## Stop conditions

- A characterisation test shows behaviour that looks like a bug: ask; don't fix it silently.
- The step needs a data migration, a contract change for others, or a production switch: separate decision.
- Two attempts at the same step failed: go back to the last green commit and take a smaller step.
- The change has spread beyond the area named at the start.

## Likely failures in this job

AR-28 behaviour changed inside a refactoring · AR-26 old and new both left alive · AR-19 moved endpoints lose authorisation or filters · AR-30 tests weakened to fit · AR-32 a rename breaks strings, messages or stored types · AR-33 a moved entity makes a migration that drops a table · AR-05 a rewrite instead of a step.

## Prove it

- Same tests, same count or more, before and after, with both outputs shown.
- The endpoint list is equal before and after, including authorisation (see `techniques.md`).
- `has-pending-model-changes` or an empty migration when no schema change was intended.
- A search for the old name returns nothing, or a list with reasons. `gate.mjs` shows no unagreed replacement.
- A failing check means the step is wrong: undo the step, don't adjust the check. "Pure refactoring" may only be claimed with these results.
