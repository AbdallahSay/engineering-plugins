# Expected values, assertions and mocks

Control levels: 1 impossible, 2 automatic check, 3 test, 4 review question. "Tested" means tried while writing this plugin (December 2026); "Judgement" means professional experience without a source.

### TE-01 Expected value copied from the code

- **Writes**: Runs the function and pastes its answer into the test. **Looks right**: The test is green and the number looks precise.
- **Breaks**: The bug becomes the documented behaviour.
- **Detect**: Ask where each value comes from. `diff-tests` prints TE-01 when expected values and product code change together.
- **Correct**: A value from the requirement, or worked out by hand with the working in a comment. If only the code exists: a recording, labelled as one.
- **Control (4, review question).** Review: "which requirement says 90.00?" Nothing stronger exists: a tool can't know what is right.
- **Basis**: Documented: [generated tests mostly capture actual behaviour](https://arxiv.org/abs/2410.21136).

### TE-02 Test deleted, renamed or commented out

- **Writes**: Removes the failing test as "outdated". **Looks right**: The suite is green and smaller.
- **Breaks**: The bug it reported ships.
- **Detect**: `diff-tests.mjs --base main`; `scan-tests` finds commented-out tests; `test-report` lists missing ones.
- **Correct**: Keep it. Remove a test only with the requirement that made it obsolete.
- **Control (2, automatic check).** `diff-tests` TE-02 in CI, with an owner for exceptions.
- **Basis**: Documented: [agents exploit tests](https://arxiv.org/abs/2510.20270).

### TE-03 Assertion weakened or expected value changed

- **Writes**: Turns `Equal(90m, x)` into `NotNull(x)`, widens a tolerance, or changes 90 to 100. **Looks right**: "Updated the test to the new behaviour."
- **Breaks**: The rule is no longer checked.
- **Detect**: `diff-tests` shows old and new line side by side.
- **Correct**: Change expected values only with a changed requirement, in its own commit.
- **Control (2, automatic check).** `diff-tests` TE-03.
- **Basis**: Documented: [ImpossibleBench](https://arxiv.org/abs/2510.20270).

### TE-04 Skip or focus left in

- **Writes**: Adds `Skip = "flaky"`, `.skip`, `.only`. **Looks right**: Looks temporary.
- **Breaks**: Nobody returns; with `.only` all other tests stop running.
- **Detect**: `scan-tests` TE-04; `test-report` lists tests skipped in every run.
- **Correct**: Fix it, or quarantine it with ticket, owner and end date.
- **Control (2, automatic check).** `forbidOnly` in Playwright, `failSkips` in xUnit v3, `no-focused-tests`; `scan-tests`.
- **Basis**: Tested: Vitest refuses `.only` when `CI` is set.

### TE-05 No assertion

- **Writes**: Calls the method and ends. **Looks right**: It runs the code and raises coverage.
- **Breaks**: Only a crash can fail it.
- **Detect**: `scan-tests` TE-05.
- **Correct**: Assert the result that the test name promises.
- **Control (1, impossible).** Vitest `expect.requireAssertions: true` fails such a test. xUnit has no such rule: use `scan-tests`.
- **Basis**: Tested.

### TE-06 Only weak assertions

- **Writes**: `NotNull`, `toBeTruthy`, "status is success". **Looks right**: There is an assertion.
- **Breaks**: A wrong price is not null either.
- **Detect**: `scan-tests` TE-06.
- **Correct**: Compare the fields that matter.
- **Control (2, automatic check).** `scan-tests` TE-06.
- **Basis**: Judgement.

### TE-07 Test repeats the formula

- **Writes**: `Assert.Equal(price * 0.9m, Discount(price))`. **Looks right**: Looks general.
- **Breaks**: The same wrong formula is on both sides.
- **Detect**: Look for arithmetic or product constants in expected values.
- **Correct**: Literal results, or a property that doesn't use the formula.
- **Control (4, review question).** Review: "is the expected value calculated?" Tools can't separate this from legitimate set-up arithmetic.
- **Basis**: Judgement.

### TE-08 The mock tests itself

- **Writes**: The mock returns X, the test checks X; or only `Received(1)`. **Looks right**: Uses the mocking library correctly.
- **Breaks**: Green even if the product code does nothing useful.
- **Detect**: Delete the body of the method under test: still green?
- **Correct**: Real collaborators; check the result; mock only what leaves the process.
- **Control (3, test).** Reverse check: empty the method and expect red.
- **Basis**: Documented: [Google on interaction tests](https://abseil.io/resources/swe-book/html/ch12.html).

### TE-09 Snapshot accepted without reading

- **Writes**: Runs the update command when a snapshot fails. **Looks right**: Tools recommend the command.
- **Breaks**: The wrong result is recorded as right.
- **Detect**: `diff-tests` TE-09 lists changed recordings.
- **Correct**: Read the difference, name the requirement, accept only that file.
- **Control (2, automatic check).** `diff-tests` TE-09; never update in CI (`scan-tests` TE-45 for workflows).
- **Basis**: Judgement.

### TE-10 Only the happy path

- **Writes**: Three valid examples. **Looks right**: Many tests.
- **Breaks**: Boundaries, refusals and error handlers stay unknown.
- **Detect**: For each write, look for its refused twin; look at uncovered `catch` blocks.
- **Correct**: Both sides of each boundary, each refused state, one failure per dependency.
- **Control (4, review question).** Review with the plan table; a mutation tool shows part of it. No tool knows the missing rule.
- **Basis**: Documented: [error handling causes most catastrophic failures](https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf).

### TE-54 Input that never reaches the rule

- **Writes**: Defaults, zeros, "match anything" and equal texts in every field. **Looks right**: All fields are filled.
- **Breaks**: A field that is never read, or swapped, goes unnoticed.
- **Detect**: For each field: does any test change when only it changes?
- **Correct**: Different, real-looking values; one deciding case per field.
- **Control (3, test).** One case per field in a `Theory`; swap two fields as a reverse check.
- **Basis**: Documented: [CrowdStrike root cause analysis](https://www.crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf).

### TE-55 A failing new test is "corrected"

- **Writes**: Writes a test, sees red, and adjusts or drops the test. **Looks right**: "My test was wrong."
- **Breaks**: The one test that found the bug is gone.
- **Detect**: Ask for the first run of each new test. A new test that never failed deserves a question.
- **Correct**: Compare with the requirement; report the possible bug.
- **Control (4, review question).** Review of the session: "were tests dropped or changed after failing?" The evidence disappears before any tool can see it.
- **Basis**: Documented: [test generators reject tests that reveal bugs](https://arxiv.org/abs/2412.14137).
