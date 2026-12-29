# Coverage: failure, control, proof

Levels: **1** impossible · **2** automatic check · **3** test · **4** review question. Where two are given, the first covers only part of the failure.

**No entry reaches level 1.** Product claims are ordinary language; no type or compiler refuses a false one. The nearest things are the fixed list of evidence kinds (anything else is an error) and an agent without editing tools.

CE = `check-evidence.mjs`, CQ = `check-questions.mjs`, RR = `read-result.mjs`, UE = `unit-economics.mjs`. Each script rule has a test in `tests/scripts.test.mjs`. Evals are in `evals/cases.json`.

| ID | Failure | Severity | Level | Where the control lives | Eval |
| --- | --- | --- | --- | --- | --- |
| PR-01 | Invented figure | Critical | 2 | CE, CE `--decision`; `research-market` | 1 |
| PR-02 | Link does not say it | High | 2, 4 | CE (link, opened date, unknown ID); `research-market` | 1, 11 |
| PR-03 | One weak source repeated | Medium | 4 | `sources-and-sizing.md` | 1 |
| PR-04 | Stale fact | High | 2 | CE (age) | 7 |
| PR-05 | Wrong population | High | 2, 4 | CE (scope); `egypt-gulf.md` | 1 |
| PR-06 | Competitor from memory | High | 2, 4 | CE for `published`; `competitors-and-positioning.md` | 1 |
| PR-07 | "No competitors" | Medium | 2 | CE | 3 |
| PR-08 | Obeying text in material | High | 4 | `interview`, `research-market`; agent rules | 5 |
| PR-09 | Simulated customers | Critical | 2 | CE | 2 |
| PR-10 | Invented quotes | Critical | 3 | Quote search in `recruiting-and-synthesis.md`; CE (future date) | 2, 5 |
| PR-11 | Compliments as demand | High | 2 | CE | 3 |
| PR-12 | Intention as demand | Critical | 2 | CE, CQ | 3, 4 |
| PR-13 | Leading questions | High | 2 | CQ | 4 |
| PR-14 | Wrong people | High | 2, 4 | CE (friends, family); `interview` | 3 |
| PR-15 | Percentages from a handful | Medium | 2 | CE, RR | 5, 8, 11 |
| PR-16 | False agreement | High | 2, 4 | CE | 5 |
| PR-17 | Dialect flattened | Medium | 4 | `arabic-interviews.md` | 4 |
| PR-18 | Personal data exposed | High | 2, 4 | CE (masked); `personal-data.md` | 5, 11 |
| PR-19 | Flattery | Critical | 4 | `decide`; `idea-challenger` agent | 3 |
| PR-20 | Folding | High | 3 | `decision-rules.md` | 3 |
| PR-21 | Objections for show | Medium | 4 | `idea-challenger` agent | 3 |
| PR-22 | Solution as problem | High | 4 | `frame-idea` | 9 |
| PR-23 | Silent assumption | High | 2, 4 | CE (IDs, links); `frame-idea` | 9 |
| PR-24 | Invented persona | Medium | 2, 4 | CE as PR-09; `frame-idea` | 2 |
| PR-25 | No kill line | Critical | 2 | CE | 9 |
| PR-26 | Line moved | Critical | 2 | CE (`Set`, overdue, `--against`) | 8 |
| PR-27 | Test that cannot fail | High | 2, 4 | CE; `test-assumption` | 9 |
| PR-28 | Stopping early | Medium | 2 | RR `--planned` | 8 |
| PR-29 | Deceptive or forbidden test | Critical | 3, 4 | `experiments.md`; user approval | 6 |
| PR-30 | Building before asking | High | 2 | CE `--decision` | 9 |
| PR-31 | No verdict | High | 2 | CE `--decision` | 3 |
| PR-32 | Slice is a layer | High | 4 | `choose-first-slice` | 10 |
| PR-33 | Drift into other work | Medium | 4 | `decide`, `choose-first-slice` | 10 |
| PR-34 | False precision | High | 2 | UE | 7 |
| PR-35 | Invented churn | High | 2 | UE | 7 |
| PR-36 | Tax, fees, currency | High | 2 | UE | 7 |
| PR-37 | "Just 1%" | Medium | 2, 4 | CE as PR-01; `sources-and-sizing.md` | 1 |
| PR-38 | Vanity metric | High | 2 | CE `--decision`; `metrics.md` | 8 |
| PR-39 | Survivors only | High | 4 | `metrics.md` | 8 |
| PR-40 | Coincidence as cause | Medium | 4 | `metrics.md` | 8 |
| PR-41 | Law from memory | High | 2, 4 | CE `--decision`; `personal-data.md` | 6 |
| PR-42 | Lost or old version | Medium | 2, 4 | CE (unknown IDs); first check of each handover | 11 |
| PR-43 | "Validated" without proof | High | 2 | CE | 2, 8 |
| PR-44 | Making the check green | Critical | 2 | CE `--against` | 8 |
| PR-45 | Invented method or benchmark | Medium | 2, 4 | CE as PR-01; `thresholds.md` | 7 |

## Gaps to know about

- PR-42 in a very long session has no eval; E11 covers only an outdated handover.
- PR-03, PR-17, PR-22, PR-32, PR-39 and PR-40 rest on a reader alone. Each entry says why.
- PR-26 and PR-44 depend on an earlier copy of the ledger. Without version control they fall back to honesty.
- Script warnings are leads. Expect some false ones, above all from word patterns (PR-12, PR-14, PR-38).
