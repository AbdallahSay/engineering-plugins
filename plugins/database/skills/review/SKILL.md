---
name: review
description: Load this before approving or merging any change to a schema, migration, query or data access code, or judging an existing database - finds lost data, blocked tables, races, tenant leaks and slow paths. Triggers - "review the migration", "check my schema", "is this query ok", "راجع الـ migration", "راجع قاعدة البيانات", "الجداول دي صح؟".
argument-hint: "[diff, files, schema dump or folder]"
---

# Database review

Goal: the few problems that would lose data, stop the system or show wrong numbers, each with a proof and a fix. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## Procedure

1. **Scope.** A change: read the diff, and what reads and writes the same tables. A database: schema dump, list of main queries, how migrations and backups run. Note engine, version, edition, sizes. What is unknown goes into the report.
2. **Collect leads.**
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-migrations.mjs" <migrations>
   node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-schema.mjs" --tenant <Column> <schema.sql>
   node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-data-code.mjs" <source>
   ```
   Codes `DB-nn` are explained in the `ai-pitfalls` skill.
3. **Read by hand, in this order**, because scripts are blind here: `references/checks.md`, which also holds tests to copy.
   1. Can data be lost, overwritten or invented?
   2. Can two at once break a rule?
   3. Can one tenant read, link or change another's rows?
   4. Does the change lock a large table, or break the running release?
   5. Are the numbers right? Calculate one case by hand.
   6. Does it stay fast at ten times the size?
4. **Prove it**: a sequence of steps, an input, a plan, or a failing test. On a test database only.
5. **Try to disprove it.** Is there a constraint, a filter, a lock, a small table? Drop what does not survive.
6. **Report.** Fix only if asked: then the cause, a test, and a search for the same mistake elsewhere.

For a release or a large change, give the paths to the `database-reviewer` agent, without your conclusion. Security holes beyond the data layer: `app-security`. Money rules: `payments`.

## Handover

**Expects** `findings` to repair (finding, evidence, stage of the cause, fix check) or a `test-plan` (requirement, level, data, not covered). First reproduce the finding, or check that the plan tests on the production engine. One that cannot be reproduced goes back with what you ran. Missing evidence or data: ask, do not invent. A cause in an earlier stage returns there.

**Delivers** the report below. A repair goes on through `migrate`, which hands over `build-evidence`.

## Severity

- **Critical**: data lost or silently wrong, tenants mixed, no way to restore, production stopped for long.
- **High**: a race on a business rule, a lock on a large busy table, a release that fails while deploying, a rule missing for important data.
- **Medium**: slow at expected growth, a missing index on a used path, a check without a net.
- **Low**: naming, unused index, style. At most five; skip matters of taste.

Size decides. An offline index on 500 rows is no finding.

## Output

1. Verdict: **Merge**, **Merge after fixing**, or **Stop**.
2. Findings, worst first: severity · what happens, to which data, when · file and line · fix · how to verify.
3. What protects the data already and must stay.
4. What was not checked, and which facts were assumed.

## Prove it

- Each finding has its evidence beside it. "Might be slow" without a plan or size is a question, and belongs in part 4.
- State which commands ran, with counts. Migrations not applied anywhere are reported as "read, not run".
- If a proof fails, withdraw the finding. If a check could not run, do not replace it with confidence.
- Never write "no issues" or "safe": write what was covered. Do not mark a finding fixed before its verification has run.
