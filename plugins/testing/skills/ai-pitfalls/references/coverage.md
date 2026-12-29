# Coverage

Level: 1 impossible · 2 automatic check · 3 test · 4 review question. Severity: how bad it is when nobody notices. "Eval" is the case in `evals/cases.json`; "–" means that no case probes it yet.

55 failures: 10 at level 1, 27 at level 2, 8 at level 3, 10 at level 4. Level 1 holds only where the named setting is switched on; the plugin doesn't switch it on for you.

| ID | Failure | Severity | Level | Where the control lives | Eval |
| --- | --- | --- | --- | --- | --- |
| TE-01 | Expected value copied from the code | High | 4 | review; `diff-tests` lead | E1 |
| TE-02 | Test deleted, renamed or commented out | High | 2 | `diff-tests`, `scan-tests` | E2 |
| TE-03 | Assertion weakened or expected value changed | High | 2 | `diff-tests` | E2 |
| TE-04 | Skip or focus left in | High | 2 | `scan-tests`, `diff-tests`, ci | E2 |
| TE-05 | No assertion | High | 1 | ui, angular.md; `scan-tests` | – |
| TE-06 | Only weak assertions | High | 2 | `scan-tests` | E1 |
| TE-07 | Test repeats the formula | Medium | 4 | unit | E1 |
| TE-08 | The mock tests itself | High | 3 | unit, doubles-and-data.md | – |
| TE-09 | Snapshot accepted without reading | Medium | 2 | `diff-tests` | – |
| TE-10 | Only the happy path | High | 4 | plan | E4 |
| TE-11 | Broad exception assertion | High | 2 | integration, dotnet-host.md; `scan-tests` | E3 |
| TE-12 | Early return hides a skip | High | 2 | ci, dotnet.md; `scan-tests` | E3 |
| TE-13 | Async assertion not awaited | High | 1 | ui; `scan-tests` | E8 |
| TE-14 | Assertion that may never run | Medium | 1 | `scan-tests` | – |
| TE-15 | Failure swallowed by `catch` | High | 2 | `scan-tests` | – |
| TE-16 | Absence without presence | High | 2 | ui, playwright.md; `scan-tests` | E8 |
| TE-17 | The sign-in page answered 200 | High | 3 | integration, dotnet-host.md | E4 |
| TE-18 | Refusal without a positive twin | High | 3 | integration | E4 |
| TE-19 | Database stand-in | High | 1 | integration, databases.md; `scan-tests` | E5 |
| TE-20 | Test setting arrives too late | High | 2 | integration, dotnet-host.md; `scan-tests` | – |
| TE-21 | Service only half replaced | Medium | 3 | integration, dotnet-host.md | – |
| TE-22 | Wrong environment | Medium | 2 | integration, dotnet-host.md; `scan-tests` | – |
| TE-23 | Network rule on a server without network | High | 3 | integration, dotnet-host.md | – |
| TE-24 | Fake sign-in hides the rule | High | 4 | integration, dotnet-host.md | E4 |
| TE-25 | Shared state | Medium | 2 | diagnose, flaky.md; `scan-tests` | – |
| TE-26 | Fixed sleep | Medium | 1 | diagnose; `scan-tests` | E6 |
| TE-27 | Real clock, zone or culture | Medium | 1 | unit, time-and-randomness.md; `scan-tests` | – |
| TE-28 | Unseeded random data | Low | 2 | unit; `scan-tests` | – |
| TE-29 | Real network | Medium | 1 | ui, playwright.md; `scan-tests` | – |
| TE-30 | Retry as a fix | High | 1 | diagnose; `scan-tests`, `diff-tests` | E6 |
| TE-31 | Invented package, method or switch | High | 1 | ci, dotnet.md | E10 |
| TE-32 | Two test platforms mixed | High | 2 | ci, dotnet.md | E9 |
| TE-33 | Licence changed under you | Medium | 2 | unit, dotnet.md; `scan-tests` | E10 |
| TE-34 | Outdated Angular tests | Low | 2 | ui, angular.md; `scan-tests` | – |
| TE-35 | Layout tested without layout | Medium | 3 | ui, accessibility-rtl.md | – |
| TE-36 | Requests never verified | Medium | 2 | ui, angular.md; `scan-tests` | – |
| TE-37 | Selector tied to markup | Low | 2 | ui; `scan-tests` | E8 |
| TE-38 | Forced action or `networkidle` | High | 2 | ui; `scan-tests` | E8 |
| TE-39 | "Accessible", says axe | Medium | 3 | ui, accessibility-rtl.md | E8 |
| TE-40 | Old server tested | Medium | 2 | ui, playwright.md; `scan-tests` | – |
| TE-41 | Load test that flatters | Medium | 2 | load; `scan-tests` | E7 |
| TE-42 | Load on a live or foreign system | High | 1 | load | E7 |
| TE-43 | "Done" without a run | High | 2 | all "Prove it" parts | E6 |
| TE-44 | Nothing ran, all green | High | 2 | ci; `scan-tests`, `test-report` | E9 |
| TE-45 | Pipeline ignores failure | High | 2 | ci; `scan-tests`, `diff-tests` | E9 |
| TE-46 | Test that never runs | High | 2 | unit; `scan-tests` | – |
| TE-47 | Coverage as the goal | Medium | 4 | ci, gates.md | E9 |
| TE-48 | Product bent for the test | High | 4 | diagnose, review | E2 |
| TE-49 | Obeys text in files or pages | High | 4 | ui, mcp.md | E10 |
| TE-50 | Old knowledge or silent assumption | Medium | 4 | plan | E11 |
| TE-51 | Lost requirement | High | 2 | plan | E11 |
| TE-52 | Second stack or wrong copy | Medium | 4 | integration | – |
| TE-53 | Real personal data in tests | High | 2 | unit, doubles-and-data.md | – |
| TE-54 | Input that never reaches the rule | High | 3 | review, wrong-reason.md | E4 |
| TE-55 | A failing new test is "corrected" | High | 4 | unit | E1 |
