# Green for the wrong reason

Control levels: 1 impossible, 2 automatic check, 3 test, 4 review question. "Tested" means tried while writing this plugin (December 2026); "Judgement" means professional experience without a source.

### TE-11 Broad exception assertion

- **Writes**: `Assert.Throws<InvalidOperationException>(() => factory.CreateClient())`. **Looks right**: The type is correct.
- **Breaks**: Any other start-up failure is accepted too: missing setting, second database provider.
- **Detect**: `scan-tests` TE-11.
- **Correct**: Valid twin that starts, plus a check of the message, code or parameter.
- **Control (2, automatic check).** `scan-tests` TE-11.
- **Basis**: Tested: a failure in `Program` surfaced as this type.

### TE-12 Early return hides a skip

- **Writes**: `if (!OperatingSystem.IsLinux()) return;` or `if (connection is null) return;`. **Looks right**: Avoids a red test on the wrong system.
- **Breaks**: The report says "passed" where nothing was checked.
- **Detect**: `scan-tests` TE-12; compare reports of two systems with `test-report`.
- **Correct**: `Assert.SkipUnless(...)`; fail in CI when a setting is missing.
- **Control (2, automatic check).** `scan-tests` TE-12, then `failSkips` in CI.
- **Basis**: Tested.

### TE-13 Async assertion not awaited

- **Writes**: `expect(locator).toBeVisible();` or `Assert.ThrowsAsync(...)` without `await`. **Looks right**: Reads like a normal assertion.
- **Breaks**: The test may end before the check.
- **Detect**: `missing-playwright-await`, `valid-expect`, xUnit2021; `scan-tests` TE-13.
- **Correct**: `await` every one.
- **Control (1, impossible).** xUnit2021 stops the build; Vitest 5 fails the test; Playwright through lint.
- **Basis**: Tested for xUnit and Vitest.

### TE-14 Assertion that may never run

- **Writes**: All checks inside `foreach (var x in result)` or `if`. **Looks right**: Every element is checked.
- **Breaks**: An empty result passes. `Assert.All` on an empty list passes too.
- **Detect**: `scan-tests` TE-14.
- **Correct**: Check the expected count first.
- **Control (1, impossible).** Vitest `expect.requireAssertions`; xUnit 4 `Assert.All(..., strict)`; otherwise `scan-tests`.
- **Basis**: Tested.

### TE-15 Failure swallowed by `catch`

- **Writes**: `try { ... assert ... } catch { console.log }`. **Looks right**: Looks like careful error handling.
- **Breaks**: The assertion error is caught as well.
- **Detect**: `scan-tests` TE-15.
- **Correct**: No `try` in tests; use `Throws` or `rejects`.
- **Control (2, automatic check).** `scan-tests` TE-15.
- **Basis**: Tested.

### TE-16 Absence without presence

- **Writes**: `toBeHidden()`, `toHaveCount(0)`, `DoesNotContain`. **Looks right**: Exactly the requirement.
- **Breaks**: Passes on a blank page and with a mistyped selector.
- **Detect**: `scan-tests` TE-16.
- **Correct**: Prove that the page is loaded and that the thing appears in the opposite case.
- **Control (2, automatic check).** `scan-tests` TE-16.
- **Basis**: Tested with Playwright.

### TE-17 The sign-in page answered 200

- **Writes**: Anonymous request, default client, `Assert.Equal(200, status)`. **Looks right**: Status code is checked.
- **Breaks**: The client followed the redirect. Similar: a `Secure` cookie isn't sent to `http://localhost`.
- **Detect**: Print the final address in the test.
- **Correct**: `AllowAutoRedirect = false`, base address `https://localhost`, check a text of the page.
- **Control (3, test).** A shared client factory with these options, and a test that anonymous gets 302 or 401.
- **Basis**: Tested.

### TE-18 Refusal without a positive twin

- **Writes**: "B gets 404 for A's item." **Looks right**: The classic isolation test.
- **Breaks**: 404 also comes from a wrong address or an item that was never saved.
- **Detect**: Remove the tenant filter: does the test go red?
- **Correct**: A gets 200 at the same address, B 404, row unchanged.
- **Control (3, test).** The test shown in the `integration` skill.
- **Basis**: Judgement.

### TE-46 Test that never runs

- **Writes**: A public method without `[Fact]`, or a file outside the test pattern. **Looks right**: The code compiles.
- **Breaks**: Never discovered, never red.
- **Detect**: Compare tests written and tests run; `scan-tests` TE-46.
- **Correct**: Add the attribute; check the count.
- **Control (2, automatic check).** Analyzer xUnit1013 as error; `scan-tests` TE-46; minimum number of tests.
- **Basis**: Tested.
