# What to look at, and what it means

Choose by stakes. Each row: a quick test, and the reading of its result.

## Can we change it?

| Question | Quick test | Bad sign |
| --- | --- | --- |
| Does it build from nothing? | Fresh clone, README only | A step known only to one person |
| How long from edit to answer? | Time build and tests | Over ten minutes: people stop running them |
| Do tests protect? | Break one important rule on purpose | All stay green |
| Are tests trusted? | Last 20 pipeline runs | Red is normal, or re-run until green |
| Where is a rule kept? | Search one business rule | Three copies that differ |
| Can a part be replaced? | Who imports it? | Everything imports everything |
| Is it still understood? | Ask why the largest hotspot is as it is | Nobody knows |

Hotspots, files that are both complex and often changed, are where bugs and time collect ([Tornhill](https://adamtornhill.com/articles/crimescene/codeascrimescene.htm)). Large and untouched for two years: leave it.

## Can it hurt someone?

| Area | Look at | Bad sign |
| --- | --- | --- |
| Access | Pick five endpoints: who may call, whose record? | The check is only in the interface |
| Tenants | Search queries that switch the filter off | No test with two tenants |
| Data | Constraints in the schema | "The code makes sure" |
| Money | Rounding, repeat, reconciliation | No way to compare with the provider |
| Secrets | A secret scanner on history | Found: rotate first, then clean |
| Personal data | Logs, exports, test data | Production copy on laptops |
| Dependencies | The project's own audit command | Many reachable old ones, no routine |

## Can it be kept running?

| Question | Bad sign |
| --- | --- |
| Which version is live? | Nobody can say in a minute |
| When was a backup last restored? | "The job is green" |
| How would you know it is broken? | "A customer calls" |
| How long to go back one version? | Unknown, or a new build |
| Which versions are out of support? | Compare with the vendor's page, not with memory |
| Who has access to domain, hosting, store? | One person |
| What does it cost per month, and what makes it grow? | Unknown |

## Is the team's picture true?

Read the documents as claims. Pick five and test them: a command, a diagram arrow, a setting, an "always", a "never". Two false of five means the rest can't be used as evidence. Look at decision records whose reason no longer exists.

## Signs of machine-written code that nobody read

Judgement, not proof. Several together deserve a slower look:

- Two or three helpers that do the same thing with different names; new files where the rest was extended.
- Three layers and an interface around one call.
- Comments that explain the edit ("now uses the new method") rather than the reason.
- `catch` blocks that return a default everywhere.
- Tests that repeat the implementation; large numbers of tests and few real assertions.
- README sections for features that don't exist.
- Many commits in an hour, each "fix" undoing part of the last.

GitClear's analysis of its own data set reports that cloned lines rose from 8.3% to 12.3% of changed lines between 2021 and 2024 ([report](https://www.gitclear.com/ai_assistant_code_quality_2025_research)). It is a vendor's report and shows a trend in time, not a cause.

## Order of repair

1. **Stop loss**: backup that restores, leaked secret, open access, unsupported runtime on the internet.
2. **Make change safe**: one-command build, tests around the main action and the hotspots, a way back.
3. **Make change cheap**: remove copies and dead code, split the worst hotspot when you next work there.
4. **Then** structure, versions and style.

A rewrite is justified when the platform is dead or the rules have changed so much that little survives. "Hard to read" is not enough: the odd lines often hold years of repaired cases.

## Limits of a check like this

A few hours show structure, routine and obvious holes. They don't show wrong business rules, behaviour under real load, or a hole that needs an attacker's patience. Say so, and name what would.
