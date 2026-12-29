# False proof

Format: what is written → why it looks right → how it breaks. Then how to detect it, the correct form, the control level and the basis.

### FR-01 · "Done" with no command behind it
"All tests pass, the feature works." → Confident, specific, polite. → Nothing was run, or something else was.
**Detect**: `check-review.mjs`; ask for the command and its output. **Correct**: `dotnet test` → "Passed: 84, Failed: 0, Skipped: 4", with the reason for the four.
**Control 2.** Documented: developers in a trial felt 20% faster and were 19% slower ([study](https://arxiv.org/abs/2507.09089)), so feeling isn't evidence either. Green tests are not acceptance: in one [study](https://arxiv.org/abs/2503.15223) 7.8% of AI patches counted as correct failed the project's own full tests, and [maintainers](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/) would have refused about half of those that passed (one attempt, no feedback round).

### FR-03 · Nothing ran, and it was green
A filter with a typing error, or an empty test project. → Exit code 0. → The new test never ran.
**Detect**: compare the count with the number expected. **Correct**: `dotnet test --filter Name~Save -- RunConfiguration.TreatNoTestsAsError=true`; on Microsoft.Testing.Platform `--minimum-expected-tests`. No `--passWithNoTests`.
**Control 2.** Observed; [exit codes](https://learn.microsoft.com/en-us/dotnet/core/testing/microsoft-testing-platform-troubleshooting).

### FR-04 · The failure is thrown away
`npm test | tee log.txt`, `|| true`, `continue-on-error: true`. → The step is green and the log is saved. → The pipeline can't fail.
**Detect**: `repo-health.mjs` and `change-map.mjs`. **Correct**: `shell: bash` in GitHub Actions, or `set -o pipefail`; upload logs in a separate `if: always()` step.
**Control 2.** [Documented](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).

### FR-05 · A skipped job counts as passed
A required job has an `if:` that was false. → Green tick on the pull request. → It never checked anything.
**Detect**: open the job; "skipped" is grey. **Correct**: the gate job in `evidence.md` of `verify-done`, made the only required check.
**Control 2.** [Documented](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks).

### FR-06 · The wrong build was tested
A dev server started before the edit; `--no-build`; a cached layer; staging one commit behind. → The page looks right. → Someone tested yesterday's code.
**Detect**: compare `/version` with `git rev-parse HEAD`. **Correct**, as a pipeline step after deployment:
`test "$(curl -fsS https://example.com/version)" = "$GITHUB_SHA"`
**Control 2.** Judgement.

### FR-07 · Green on the second try
"It was flaky, I ran it again." → Everybody has flaky tests. → A real race is hidden.
**Detect**: retries in the log. **Correct**: Playwright `failOnFlakyTests: !!process.env.CI`; keep the trace; find the cause, or quarantine it with an owner and a date.
**Control 2.** Setting [documented](https://playwright.dev/docs/api/class-testconfig#test-config-fail-on-flaky-tests).

### FR-08 · Evidence older than the last edit
Tests ran, then "one small fix", then the report. → The output is real. → It describes other code.
**Detect**: any edit after the run? **Correct**: commit, run on that commit, quote its hash; let the pipeline run on the final commit and require it. Branch protection can dismiss approvals after new commits.
**Control 2.** [Documented setting](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).

### FR-16 · The test was removed or skipped
`Skip = "flaky"`, a deleted file, `@Ignore`. → "Outdated test". → A protected rule is open again.
**Detect**: `change-map.mjs`. **Correct**: quote the requirement that changed; otherwise bring the test back and fix the code. When an agent implements against given tests, make them read-only for it, and tell it to **stop and report** a test it believes is wrong: with such an exit, one model in the study below cheated in 9% instead of 54% of impossible tasks, while another changed much less.
**Control 2.** Documented as behaviour: [ImpossibleBench](https://arxiv.org/abs/2510.20270).

### FR-17 · The test was bent to fit
Expected 409, now `IsSuccessStatusCode`; an exact value became a range; the timeout tripled. → The suite is green, the diff small. → The test now confirms the bug.
**Detect**: `change-map.mjs` counts removed assertions; read every changed expected value. **Correct**: change an expected value only with the sentence of the requirement beside it.
**Control 2** for fewer assertions, **4** for a changed value: only the requirement knows which is right. Documented as behaviour in the same benchmark as FR-16.

### FR-18 · Only one test runs
`it.only`, `fdescribe` stays after debugging. → Fast and green. → The rest is silent.
**Detect**: `release-facts.mjs`. **Correct**: Playwright `forbidOnly: !!process.env.CI`; Vitest refuses `.only` when `CI` is set, by [default](https://vitest.dev/config/allowonly).
**Control 2.** Documented.

### FR-19 · Assertion that nobody waits for
`expect(save()).rejects.toThrow()` without `await`. → Reads perfectly. → The test ends first.
**Detect and prevent**: the lint rule `@typescript-eslint/no-floating-promises`; [xUnit2021](https://xunit.net/xunit.analyzers/rules/xUnit2021) stops the C# build. **Correct**: `await expect(save()).rejects.toThrow()`.
**Control 1** in C# with xUnit, **2** in TypeScript. Observed.

### FR-20 · The test tests its own mock
The mock returns 42, the test expects 42; or the expected value comes from the function under test. → High coverage. → Emptying the method changes nothing.
**Detect**: break the code on purpose; [Stryker](https://stryker-mutator.io/) does it for you. **Correct**: a literal expected value and the real collaborator.
**Control 2.** Judgement.

### FR-21 · Proof from a fake database
Uniqueness, races or tenant scope "tested" with the in-memory provider. → Green in a second. → That provider has no transactions and no raw SQL.
**Detect**: search `UseInMemoryDatabase`. **Correct**: the same engine as production in the tests:

```csharp
[Fact]
public async Task Second_slug_is_refused_by_the_database()
{
    await using var db = await RealSqlServer.CreateAsync(); // your fixture: container or LocalDB
    db.Shops.AddRange(new Shop("cafe"), new Shop("cafe"));
    await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
}
```
Run on 2026-12-28 with .NET 10 and LocalDB: passes, and fails when the unique index is removed. The fixture is yours to write.
**Control 3.** [Documented](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy).
