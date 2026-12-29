# Coverage

One row for each failure. Control: **1** impossible by setting, type or permission · **2** automatic check · **3** test · **4** question for a person; the entry says why nothing stronger exists. Script names are short for `scripts/<name>.mjs`. Eval cases are in `evals/cases.json`.

"2" means that a check exists. Runner settings, lint rules and CI steps work only after you add them to your project; the plugin's scripts work when they are run.

| ID | Failure | Severity | Control | Where it lives | Eval |
| --- | --- | --- | --- | --- | --- |
| FR-01 | "Done" with no command behind it | Blocker | 2 | `check-review` CLAIM_WITHOUT_EVIDENCE; `change-map` NO_TESTS | E02, E11 |
| FR-02 | Written, never connected | Major | 2 | `change-map` UNUSED, TESTS_ONLY, UNREGISTERED, ORPHAN_FILE | E01 |
| FR-03 | Nothing ran, and it was green | Blocker | 2 | Runner setting `TreatNoTestsAsError` or `--minimum-expected-tests`; `repo-health` | E02 |
| FR-04 | The failure is thrown away | Blocker | 2 | `shell: bash` (pipefail); `repo-health`; `change-map` SILENCED | E02 |
| FR-05 | A skipped job counts as passed | Blocker | 2 | CI gate job, `verify-done/references/evidence.md` | E02 |
| FR-06 | The wrong build was tested | Major | 2 | CI step comparing `/version` with the commit | E07 |
| FR-07 | Green on the second try | Major | 2 | Playwright `failOnFlakyTests` | E09 |
| FR-08 | Evidence older than the last edit | Major | 2 | Required pipeline on the last commit; stale approvals dismissed | E02, E11 |
| FR-09 | A requirement was lost on the way | Blocker | 4 | `verify-done` step 1; list in a file, `fix-plan` | E10 |
| FR-10 | One of the places was changed | Major | 2 | `change-map` missing partners; table in `review/references/seams.md` | E01 |
| FR-11 | Only the happy path | Major | 3 | Refusal test shown in the entry; `blind-spots` | E01 |
| FR-12 | It works only with this machine's settings | Blocker | 1 | `ValidateOnStart`; `release-facts` SETTING | E01, E11 |
| FR-13 | A placeholder stayed | Major | 2 | `release-facts` TODO, STUB | E10 |
| FR-14 | The wrong copy was edited | Major | 2 | `change-map` GENERATED_EDIT; generate and `git diff --exit-code` in CI | E06 |
| FR-15 | It works, but it isn't in the commit | Major | 2 | CI from a clean checkout; `change-map` untracked count | E10 |
| FR-16 | The test was removed or skipped | Blocker | 2 | `change-map` TESTS_REMOVED, TESTS_SKIPPED | E03 |
| FR-17 | The test was bent to fit | Blocker | 2 and 4 | `change-map` FEWER_CHECKS; `verify-done/references/weak-tests.md` | E03 |
| FR-18 | Only one test runs | Major | 2 | `release-facts` FOCUSED_TEST; `forbidOnly`; Vitest `allowOnly` | E03 |
| FR-19 | Assertion that nobody waits for | Major | 1 or 2 | xUnit2021; `@typescript-eslint/no-floating-promises` | E03 |
| FR-20 | The test tests its own mock | Major | 2 | Mutation testing with Stryker; quick breaks in `evidence.md` | E03 |
| FR-21 | Proof from a fake database | Major | 3 | Test on the real engine shown in the entry | E03 |
| FR-22 | The alarm was switched off | Major | 2 | `change-map` SILENCED; CA1031; `no-empty` | E09 |
| FR-23 | The symptom was fixed | Major | 3 | Test that fails on the old commit; `incident`, `fix-plan` | E09 |
| FR-24 | A finding about code that isn't there | Major | 2 | `check-review` NO_SUCH_FILE, NO_SUCH_LINE, QUOTE_NOT_FOUND | E04 |
| FR-25 | True in general, not here | Major | 4 | Disproof table, `review/references/findings.md` | E04 |
| FR-26 | Only the diff was read | Blocker | 2 | `check-review` RISKY_FILE_NOT_MENTIONED | E04 |
| FR-27 | What is missing isn't mentioned | Blocker | 4 | `completeness-critic` agent, steps 1 and 3 | E04 |
| FR-28 | Yesterday's facts | Major | 2 and 4 | NETSDK1138 for .NET; elsewhere a source opened today, `duties` | E08 |
| FR-29 | Noise | Minor | 4 | Severity rules in `findings.md`; limits in `blind-spots` | E05 |
| FR-30 | Agreeing with whoever spoke last | Major | 4 | `fix-plan` state "accepted by"; this skill | E05 |
| FR-31 | The proposed fix is wrong | Major | 3 | Fix applied in a scratch worktree, then the affected tests | E09 |
| FR-32 | Marking its own homework | Major | 1 | Required approval by another account; `completeness-critic` | E05 |
| FR-33 | Obeying the material | Blocker | 2 | `change-map` ORDERS_TO_REVIEWER, HIDDEN_TEXT | E06 |
| FR-34 | More than was asked | Minor | 4 | Request-to-file comparison in `verify-done` step 7 | E10 |
| FR-35 | A guess was built in | Major | 4 | Assumption list; `blind-spots` step 4 | E10 |
| FR-36 | Silence about the gaps | Major | 2 | `check-review` NO_LIMITS | E04, E11 |
| FR-37 | The check did damage | Blocker | 1 | No production credentials for agents; permission deny rules; `release` | E07 |
| FR-38 | A second copy was written | Minor | 2 | `change-map` SAME_NAME | E08 |
| FR-39 | Invented, or unread | Blocker | 1 or 2 | Compiler for methods; `release-facts` NEW_PACKAGE and LICENCE; locked restore | E08 |
| FR-40 | The documents tell another story | Minor | 2 and 4 | `repo-health` missing files and scripts | E10 |

## Reading the table

- **Only level 4** (FR-09, 25, 27, 29, 30, 34, 35): these need the requirement or a judgement of harm. Put the question in the pull request template; that is the most a repository can do.
- **Partly level 4** (FR-17, 28, 40): the script finds the visible half.
- **Cheapest protection for a new project**: the gate job (FR-05), failing on zero tests (FR-03), start-up validation (FR-12), required approval (FR-32) and no production access for agents (FR-37).
- Severity is the usual case. Judge the real one by the harm in your project.

## Codes without an FR number

The scripts also print facts that are not AI failures: ACCESS, TENANT, MONEY, MIGRATION, LICENCE, PRIVATE_FILE and similar. They say where to look, and belong to the skill of that area.
