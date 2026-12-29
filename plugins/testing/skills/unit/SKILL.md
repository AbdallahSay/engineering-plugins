---
name: unit
description: Load before writing or changing fast tests of logic without a real database, server or browser - business rules, calculations, parsing, services, time-dependent code, mocks. Triggers - "write unit tests", "xUnit", "mock this", "test this function", "property-based", "اكتب unit tests", "اختبر الدالة دي", "اعمل mock".
argument-hint: "[class, function or rule]"
---

# Unit tests

Goal: tests that state a rule and go red when the rule is broken. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## First

Read one good existing test in the same project, the test project file, and the installed versions of framework, assertion and mock libraries. Use those. Look up current documentation when a version is newer than you know; xUnit changed a lot from 2 to 3 and from 3 to 4 → `references/dotnet.md`.

## Procedure

1. Write the rule as a sentence. That is the test name.
2. Get the expected value from the rule, not from running the code.
3. Test through the public entrance. Use real collaborators when they are fast and deterministic; replace only what crosses the process or is random → `references/doubles-and-data.md`.
4. Arrange only what matters for this rule. Everything else comes from a builder with valid defaults.
5. One behaviour per test. Several asserts are fine when they describe one result.
6. Pass time, randomness and identifiers in → `references/time-and-randomness.md`.
7. Add the refused case and both sides of the boundary before adding a third happy case.

A rule in a table is best shown as one:

```csharp
[Theory]
[InlineData(9, 100.00)]   // last quantity without a discount
[InlineData(10, 90.00)]   // first quantity with it
public void Ten_or_more_items_cost_ten_percent_less(int quantity, decimal expected) =>
    Assert.Equal(expected, Price.Discounted(total: 100.00m, quantity));
```

If a test needs five mocks, the code under test has too many jobs, or the test is at the wrong level. Say so, and prefer an API test.

## Most likely mistakes here

- **TE-01** running the code and pasting its answer as the expected value.
- **TE-07** the test repeats the formula: `Assert.Equal(price * 0.9m, ...)`. Write `90.00m`.
- **TE-08** the mock returns X and the test checks for X. Nothing of yours ran.
- **TE-06** `Assert.NotNull(result)` and nothing else.
- **TE-11** `Assert.Throws<InvalidOperationException>` satisfied by a different failure. Check the message, code or parameter as well.
- **TE-27** `DateTime.Now` in the test or behind it.

## Prove it

1. Run the new tests and read the count: the number that ran equals the number you wrote (**TE-46**).
2. Break the rule in the code (flip the comparison, return early, drop a condition). Each new test must go red, with a message that explains the problem. Restore the code and check that `git diff` shows no leftovers.
3. Run the whole test project, then once more in another order or with parallelism on, if state is shared.
4. `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-tests.mjs" <test folder>` and read each lead.

**A new test fails at once?** Don't delete it or adjust its value. Compare with the requirement: you may have found a bug. Test generators that threw such tests away [kept tests confirming the bugs](https://arxiv.org/abs/2412.14137) (**TE-55**).

If a test stays green with the rule broken, fix the test before anything else. If an unrelated test fails, report it with its output; don't adjust it.

Don't say "tested" for code you never saw fail. Report: rules covered, how each was shown to fail, command and result.
