# Which gates are worth having

## Order of value

1. **Tests ran and passed**, with a minimum number.
2. **No new weak test**: `scan-tests.mjs` on the changed test files; `diff-tests.mjs --base origin/main` as input for the reviewer.
3. **Contract unchanged or approved**: OpenAPI difference, public package surface.
4. **Migration check**: no pending model changes, upgrade from the previous release with data.
5. **Changed lines covered**, as a question, not a score.
6. **Mutation score on changed code** for the few modules where a mistake costs money.

A gate earns its place if it has stopped a real mistake or if you have seen it stop a planted one. Remove gates that everyone clicks away.

## Coverage

Useful in one direction only: uncovered code is untested; covered code may be untested too. In a study of 31,000 generated suites for five large Java systems, the link between coverage and finding faults was [only low to moderate](https://www.cs.ubc.ca/~rtholmes/papers/icse_2014_inozemtseva.pdf) once suite size was taken into account. The authors advise against using it as a target.

So:

- Look at uncovered **changed** lines in review, and ask what would happen if each were wrong.
- Accept a reasoned drop: deleting code can lower the total.
- Never write a test *to* raise the number. Tests without assertions raise it perfectly (**TE-05**, **TE-47**).
- Look at uncovered error handling first. In a study of serious failures in five data systems, [92% of the catastrophic ones](https://www.usenix.org/system/files/conference/osdi14/osdi14-paper-yuan.pdf) came from wrong handling of errors that the software had already noticed.

## Retries

Default: none. If allowed: one, only for browser tests, visible in the report, failing the build or opening a ticket with an owner. Watch the number of tests that needed one, per week.

## Ratchets for old projects

Don't demand perfection on day one. Save today's leads as a baseline, fail only on new ones, and lower the baseline when you touch a file. The baseline file is reviewed like code: a raised number needs a reason.

## Who may change a gate

Put workflow files, test settings, thresholds and baselines under code owners. An AI or a developer in a hurry repairs a red pipeline most easily by changing the pipeline. `diff-tests.mjs` reports lowered thresholds, raised retries and time-outs, new skips and ignored failures.

## After merging

Tests can't cover everything: unknown data, real traffic, configuration. Plan the rest outside the suite: staged release, health checks that read the database, error alerts, a tried way back. In both the [CrowdStrike](https://www.crowdstrike.com/wp-content/uploads/2024/08/Channel-File-291-Incident-Root-Cause-Analysis-08.06.2024.pdf) and the [Cloudflare](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/) reports, checks passed and a change went out without staging. Configuration and content need the same path as code.
