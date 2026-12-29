# Coverage: every failure and its control

Control levels, strongest first: **1** made impossible by a type, constraint, permission or setting; **2** caught by an automatic check; **3** caught by a test or drill; **4** a review question. Two levels mean that each covers a part. Script names are files in `scripts/`; skills are in backticks. The last column names the cases in `evals/cases.json`; "-" means none yet, which is a gap.

A design is text, so more entries end at level 4 here than in a plugin for code. Each of those says in its entry why nothing stronger exists.

| ID | Failure | Severity | Control | Where the control lives | Eval |
| --- | --- | --- | --- | --- | --- |
| SD-01 | Silent choice in an open request | High | 4 | `requirements` step 7; pass point of the eval | E1 |
| SD-02 | Invented number | High | 2 | lint-requirements, lint-design, estimate | E1, E6 |
| SD-03 | Happy path only | High | 2 | lint-requirements | - |
| SD-04 | Invented business rule or law | Critical | 4 | `requirements` rules; named source | E1 |
| SD-05 | Solution as a requirement | Medium | 2 | lint-requirements | - |
| SD-06 | Untestable words | Medium | 2 | lint-requirements | E7 |
| SD-07 | Everything is Must | Low | 2 | lint-requirements | - |
| SD-08 | Average or no percentile | Medium | 2 | lint-requirements | E7 |
| SD-09 | Promise no system keeps | High | 2 | lint-requirements, lint-design | E7 |
| SD-10 | Quality never mentioned | High | 2 | lint-requirements | E1 |
| SD-11 | Requirement lost | High | 2 | lint-requirements `--design` | E10 |
| SD-12 | Requirement from nowhere | Medium | 2 | lint-requirements `--design` | - |
| SD-13 | Part nobody needed | Medium | 2 | lint-design | E2 |
| SD-14 | Distributed by reflex | High | 4 | `design` principles; estimate informs | E2 |
| SD-15 | Scaling the wrong part | High | 3 | `capacity`, load until it breaks | E5 |
| SD-16 | Straw options | Medium | 2, 4 | lint-design for a single option; `design` step 9 | E10 |
| SD-17 | Availability by wishing | High | 2 | estimate `--slo --deps` | E8 |
| SD-18 | Arithmetic in the head | High | 2 | estimate | E5 |
| SD-19 | Limits that multiply | High | 1, 2 | instance cap in the platform; estimate `--pool` | E5 |
| SD-20 | Save, then publish | Critical | 2 | lint-design; crash test | E3 |
| SD-21 | Belief in exactly once | Critical | 1 | unique message ID; lint-design; repeat test | E3 |
| SD-22 | Two owners of one fact | High | 1, 4 | rights of the database user; `design` step 3 | E9 |
| SD-23 | Lock carries correctness | Critical | 1 | constraint; lint-design | - |
| SD-24 | "It is in a transaction" | Critical | 1 | constraint; parallel test | E3 |
| SD-25 | Stale read not mentioned | Medium | 3 | write-then-read test | E9 |
| SD-26 | Tenant only in the tables | Critical | 1, 3 | key type that needs a tenant; two-tenant test | E9 |
| SD-27 | Undo that cannot fail | High | 3 | fail each step once | - |
| SD-28 | Call without an answer | High | 2 | lint-design; `reliability` failure walk | E4 |
| SD-29 | Retry everywhere | High | 2 | lint-design, estimate `--attempts` | E4 |
| SD-30 | Timeout read as failure | Critical | 1 | `Unknown` state; dropped-reply test | E4 |
| SD-31 | Fallback that overloads | High | 3 | test with the cache off; lint-design for the wording | E8 |
| SD-32 | No way back from overload | High | 2, 3 | estimate `--backlog`; recovery test | E8 |
| SD-33 | Data pushed everywhere at once | High | 1 | schema check at the reader; bad-file test | - |
| SD-34 | Backup never restored | Critical | 2, 3 | lint-design for the word; restore drill | E8 |
| SD-35 | Failover loses or splits writes | Critical | 1, 3 | failover limits; drill with writes | E8 |
| SD-36 | Nobody would notice | High | 3 | break it in staging, time the alarm | E8 |
| SD-37 | Vendor fact from memory | High | 4 | link and date beside the fact | E5 |
| SD-38 | Invented product or source | Medium | 2, 4 | check-links for sources | - |
| SD-39 | Copied from a big company | Medium | 4 | `design` principles | E2 |
| SD-40 | System not read | High | 4 | file and line for each current part | E10 |
| SD-41 | Decision changed silently | High | 2 | CI step on accepted ADRs | E10 |
| SD-42 | Wrong copy edited | Medium | 2 | one home; link check | - |
| SD-43 | Check made easier | High | 2 | lint-requirements `--before` | E7 |
| SD-44 | More than was asked | Low | 4 | request beside the result | E6 |
| SD-45 | Claim without measurement | High | 4, 3 | "Prove it" in every skill | E5 |
| SD-46 | Text obeyed or over-trusted | High | 1, 4 | read-only agent; one tested fact | E6 |
| SD-47 | Target with no way there | High | 3 | old and new run together | E10 |
| SD-48 | Agreement, not judgement | Medium | 4 | design-reviewer without your conclusion | E2 |

## What the table shows

- **Wording is not truth.** The level 2 rules see that a requirement has a source, a call has a row and a backup has the word "restore". They cannot see whether the content is right.
- **Levels 1 and 3 happen later**, in code, configuration and drills. The design must name them, and the handover passes them to `backend`, `database`, `testing` and `operations`.
- A failure that happened twice in your project deserves a stronger control than it has here.
