---
name: plan
description: Load before deciding what to test, how much, or at which level - a new feature, a bug fix, legacy code or a release. Turns requirements and risks into a short list of tests. Triggers - "what should I test", "test plan", "test strategy", "do we need tests here", "اختبر إيه", "خطة الاختبار", "محتاج tests قد إيه".
argument-hint: "[feature, requirement, change or path]"
---

# Plan the tests

Goal: the smallest set of tests that would fail if something important broke. Reply in the user's language; code and test names in the project's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## First

Read the project's test rules, one good existing test of each kind, the CI file, and the installed versions. Reuse its fixtures and helpers. If a requirement is unclear, list the assumption or ask; a test written on a guess makes the guess permanent.

## Handovers

- **In**: `requirements` (IDs, rules, numbers), `system-design` (failure behaviour), `threats` (abuse tests), `module-map` (rules to check), `money-design` (states, invariants). First test one fact: pick a number or rule and find its origin. "Assumed" stays assumed in your plan. If a rule or expected value is missing, ask the sender or the user; never fill it from the code.
- **Out**: `test-plan`: requirement to test, level, data, not covered; then facts, assumptions, not checked and open questions, kept apart. Every requirement ID appears once, covered or not.

Without a handover, take the same things from the conversation and the repository.

## Procedure

1. **List behaviours, not methods.** One line each: who does what, in which state, and what must be true after. Take them from the requirement, ticket or contract, not from the code.
2. **Ask what a failure costs**: money, data of another customer, lost data, locked-out users, or an ugly label. Cost decides depth.
3. **Name the likely defect** for each line: wrong boundary, missing filter, lost update, wrong time zone, swallowed error, stale screen.
4. **Choose the cheapest level at which that defect can actually happen** → `references/levels.md`. A missing `WHERE` can't fail in a test whose database is a list.
5. **Pick the cases** → `references/test-design.md`: both sides of each boundary, each refused state change, each error branch, one failure of each dependency, two actions at once where data is shared.
6. **Write down what you won't test and why.** Framework behaviour, generated code, getters, exact wording and one-line mappings covered elsewhere don't earn a test.
7. **Old code without tests**, or a bug that reached users → `references/legacy-and-regression.md`.

## Output

| # | Behaviour (source) | Defect it catches | Level | Data and state | How it is proved able to fail |
| --- | --- | --- | --- | --- | --- |

Then: not tested and why · assumptions to confirm · new tools needed, if any, with licence. A small change needs three lines, not a table.

## Most likely mistakes here

- **TE-10** only the happy path: every row that writes needs a refused twin.
- **TE-01** expected values read from the current code: the "source" column must name something else.
- **TE-51** a requirement lost on the way: count requirements and rows that cover them, and show both numbers.
- **TE-47** planning for a coverage number: coverage shows what was never run, not what was checked.
- **TE-52** a second test stack beside the existing one.

## Prove it

- Every requirement has a row or a stated reason for having none.
- For each row, one concrete code change that would turn the test red. If you can't name one, drop the row.
- Hand rows to `unit`, `integration`, `ui` or `load`. Abuse cases belong to `app-security:review` when installed.
- Don't claim "fully covered". Say what is covered and what isn't.
