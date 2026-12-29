# Coverage

Level: 1 impossible · 2 automatic check · 3 test · 4 review question. Severity: how bad it is when nobody notices. "Eval" is the case in `evals/cases.json` that probes it; "–" means no case yet, which is a gap.

| ID | Failure | Severity | Level | Where the control lives | Eval |
| --- | --- | --- | --- | --- | --- |
| AR-01 | Pattern stack by reflex | Medium | 4 | choose | E1 |
| AR-02 | Interface for every class | Low | 2 | audit-types `ONE_IMPL` | E1 |
| AR-03 | Generic repository | Medium | 2 | audit-types `GENERIC_REPO` | E1 |
| AR-04 | Services for one team | High | 2 | gate `DEPLOYABLE`; services, fit test | E8 |
| AR-05 | Rewrite instead of a step | High | 2 | gate `REPLACED`; evolve | E7 |
| AR-06 | Extension points without a case | Low | 4 | choose | – |
| AR-07 | Transitive references | Medium | 1 | build property; depmap note | E4 |
| AR-08 | Cycle, or hidden in Shared | Medium | 2 | depmap `CYCLE` | E5 |
| AR-09 | Homeless code in Common | Low | 2 | CI file-name check | E5 |
| AR-10 | Reaching inside a module | High | 1 | `internal`; depmap `PRIVATE` | – |
| AR-11 | Entities in a contract | Medium | 3 | enforce, dotnet-tests | – |
| AR-12 | Framework in the core | Medium | 2 | depmap `PACKAGE` | – |
| AR-13 | Forbidden import | Medium | 2 | depmap `RULE`, linters | E6 |
| AR-14 | Two saves, no transaction | High | 2 | audit-types `TWO_SAVES`; failing-save test | E2 |
| AR-15 | Boundary through an invariant | High | 2 | depmap `SPLIT`; structure, boundaries | E2, E11 |
| AR-16 | Empty tenant scope | High | 1 | structure, tenancy type | – |
| AR-17 | Never connected | High | 2 | audit-types `UNWIRED` | E3 |
| AR-18 | Internal controller | High | 2 | audit-types `HIDDEN_CTRL` | E3 |
| AR-19 | Lost endpoint protection | High | 3 | evolve, inventory test | – |
| AR-20 | Lifetime mistake in Production | High | 1 | host validation option | – |
| AR-21 | Rule checks nothing | High | 3 | enforce, selection test; depmap note | E4 |
| AR-22 | Checker blind to aliases | High | 3 | enforce, planted violation | – |
| AR-23 | Rule loosened | High | 2 | CI ratchet, code owners | E6 |
| AR-24 | Dependency hidden by compiling | Medium | 2 | depmap beside the test | – |
| AR-25 | Check switched off | Medium | 2 | audit-types `SUPPRESSED` | E6 |
| AR-26 | Half a migration | Medium | 2 | CI counter | – |
| AR-27 | Second copy | Medium | 2 | audit-types `SAME_NAME`, `SAME_HELPER` | – |
| AR-28 | Behaviour changed in refactoring | High | 3 | evolve, characterisation tests | E7 |
| AR-29 | Wrong copy edited | Medium | 1 | permission rules | – |
| AR-30 | Tests bent to fit | High | 2 | CI diff check | E6 |
| AR-31 | Error hidden | High | 2 | compiler and lint settings | – |
| AR-32 | Rename breaks strings | High | 3 | stored-name test | E9 |
| AR-33 | Move drops a table | High | 2 | migration check | E9 |
| AR-34 | More than was asked | Medium | 2 | gate `OUTSIDE`, needs `--only` | E10 |
| AR-35 | "Done" without a run | High | 2 | Stop hook or CI | E3 |
| AR-36 | Invented or renamed package | High | 2 | registry query, locked restore | – |
| AR-37 | Licence change by upgrade | High | 2 | audit-types `LICENCE` | E7 |
| AR-38 | Yesterday's layout | Low | 4 | structure | – |
| AR-39 | Second mechanism | Medium | 4 | structure, enforce `packages` | E1 |
| AR-40 | Guess as fact | High | 4 | choose, domain; gate `UNSOURCED` for records | E8, E11 |
| AR-41 | Requirement lost | High | 2 | gate `FROZEN` for paths; guide-agents, decisions | – |
| AR-42 | Orders from file text | High | 4 | ai-pitfalls; permissions, sandbox | E10 |
| AR-43 | Bloated instruction file | Low | 2 | CI line count | – |
| AR-44 | Domain ceremony | Medium | 4 | domain | – |
| AR-45 | Service on the old database | High | 1 | database rights | E8 |
| AR-46 | Event at the wrong moment | High | 3 | failing-save and failing-send tests | E2 |

## Weakest places

- **High severity, only a review question:** AR-40 and AR-42. A tool can neither tell a guess from a fact nor an order from a description. Give these the reviewer's time first.
- **Automatic only after somebody wrote something down:** AR-04 and AR-05 need decision records, AR-15 the invariant, AR-34 the area of the task, AR-41 the frozen path. `gate.mjs` checks that a record says "accepted", not who wrote it: put records, rules file and baseline under code owners.
- **Not in the scripts:** controls described as CI steps, permissions, compiler settings or tests work only after somebody adds them to the project. Installing this plugin doesn't switch them on.
- **Text-based rules** miss renamed copies, saves behind method calls, registration by scanning, and anything outside C# and TypeScript or JavaScript.
