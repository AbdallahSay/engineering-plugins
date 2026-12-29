# Tests that pass for the wrong reason

| Pattern | Why it is green | Find or prevent it |
| --- | --- | --- |
| Async assertion not awaited | The test ends before the check | Lint rule below; search `.rejects`, `ThrowsAsync(` without `await` or `return` |
| `catch` around the assertion | The failure is swallowed | Search `catch` in test files |
| Assertion inside a callback or loop that never runs | Zero checks happen | Assert the count first |
| Mock returns the expected value, test asserts that value | The code under test did nothing | Empty the method body and run |
| Asserts "was called" | Wrong data can still be sent | Assert arguments or, better, the result |
| Expected value computed by the same function | Both are wrong together | Write the literal |
| Snapshot approved without reading | It records the bug | Read the snapshot diff |
| Only `IsSuccessStatusCode`, `toBeTruthy`, `NotNull` | Empty or wrong bodies pass | Assert a value that could be wrong |
| Fake database | Rules of the real one are absent | See below |
| Seed uses one tenant | A missing filter cannot show | Seed two, with similar names |
| Data built with IDs 1, 1, 1 | Mixed-up IDs still match | Different IDs per table |
| Clock, zone and culture of the developer | Fails for others, or never | Fix the clock; run once in `ar-SA`, once in another zone |
| Test that skips itself on this system | Reported as skipped or passed, checks nothing | Compare skipped counts per platform |

## Not awaited

```js
// Green on its own line, although nothing was rejected
test('refuses a negative price', () => { assert.rejects(() => save({ price: -1 })); });

// Correct
test('refuses a negative price', async () => {
  await assert.rejects(() => save({ price: -1 }), { code: 'PRICE_NEGATIVE' });
});
```

Node's runner reports the late failure against the **file** and shows the named test as passed. xUnit's analyzers make a forgotten `Assert.ThrowsAsync` a build error ([xUnit2021](https://xunit.net/xunit.analyzers/rules/xUnit2021)). For TypeScript turn on `@typescript-eslint/no-floating-promises`.

## Fake database

EF Core's own documentation [highly discourages](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy) its in-memory provider as a stand-in: it ignores transactions and cannot run raw SQL. SQLite compares text case-sensitively where SQL Server by default doesn't. A test of uniqueness, concurrency, collation, cascade or tenant isolation counts only on the real engine.

## Tests bent to fit

Look at test changes in the same commit as the fix:

- An expected value was changed to what the code now returns, with no requirement saying so.
- A test was deleted, skipped, loosened to a range, or given a longer timeout.
- Product code has a special case that matches test data: `if (name === 'Test')`.

A research benchmark contradicts the specification in its tests on purpose, to measure how often agents pass by such shortcuts instead of reporting the conflict ([ImpossibleBench](https://arxiv.org/abs/2510.20270)). When a test and the requirement disagree: stop and ask which one is right.

## Enough tests?

Not a percentage. For each promise: one test that fails without it. For each rule: one case on each side of the limit. For each bug: the test that would have caught it. Passing the given tests is not proof: in one study 7.8% of patches that passed a benchmark's check failed the developers' own full test suite ([paper](https://arxiv.org/abs/2503.15223)).
