---
name: tune
description: Load this before explaining a slow query or report, adding an index for speed, or changing settings for performance - plans, statistics, blocking, Query Store, pg_stat_statements. Triggers - "slow query", "timeout", "add an index", "execution plan", "الكويري بطيئة", "الصفحة بتاخد وقت", "قاعدة البيانات بطيئة", "محتاج index".
argument-hint: "[query, plan file or symptom]"
---

# Making a database fast

Goal: one proven cause, one change, two measurements. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## First: is it the database, and is it work or waiting?

| Symptom | Look at |
| --- | --- |
| Slow page, short database times | number of queries (N+1), application, network: `ef-core` |
| Long duration, little CPU | waiting: locks (`concurrency`), disk, a slow client |
| Long duration, much CPU or many reads | the plan |
| Slow only sometimes, or for some customers | parameters, statistics, blocking |
| Slow since a date | deploy, upgrade, data growth, a changed plan |
| Everything slow | server pressure or one runaway query, not twenty indexes |

## Procedure

1. **Find the real query.** By total time (calls × average) in Query Store or `pg_stat_statements`, not by what looks ugly. Use the text and parameters that the application sends.
2. **Capture the actual plan** with row counts, reads and time. An estimate alone proves nothing. Writes run for real when analysed: use a copy or a rolled-back transaction.
3. **Condense it**: `node "${CLAUDE_PLUGIN_ROOT}/scripts/plan-summary.mjs" <plan.json or plan.sqlplan>`.
4. **Find the first wrong estimate**, nearest the data, or the step that reads many rows and keeps few.
5. **Choose the smallest change**, in this order: ask for less, make the predicate usable, fix statistics or types, change or add one index, rewrite, hint, hardware.
6. **Measure again** with the same parameters and a warm cache; then check what the change costs the writes.

References: `references/sql-server.md`, `references/postgresql.md`, `references/query-patterns.md`.

## Where AI goes wrong here

- An index from the query's text alone (DB-38), one for each column (DB-13).
- NOLOCK as an accelerator (DB-35).
- Timing on 100 rows (DB-39).
- A function on the indexed column left in place (DB-28).
- Restarting or clearing caches on production "to test". Do not.

## Prove it

- A table with before and after: time, reads, rows, table size, server. Three runs each.
- The new plan really uses the index, for a small and for a very large customer.
- The result is the same: compare row count and a checksum or sum. A faster wrong answer is a bug.
- Write cost: index size, and the time of the main insert or update.
- If the change does not help, **remove it** and go back to step 4.
- Without access to a plan or real volume, give the hypothesis, the capture commands and the expected sign. Call it a hypothesis. Never state a percentage that was not measured.
