---
name: migrate
description: Load this before writing, reviewing or running any schema change on a database that has data, even adding one column - EF migrations, SQL scripts, renames, new constraints, indexes, backfills, rollback. Triggers - "add a migration", "rename the column", "ALTER TABLE", "zero downtime", "اعمل migration", "أغير الجدول", "أحدث قاعدة البيانات".
argument-hint: "[migration file or intended change]"
---

# Changing a live schema

Goal: the change arrives without lost data, without a blocked table, and with a way out. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## First

Find out, and write down with the source: engine, version and **edition**; rows and size of each table touched; whether old and new application code run at the same time; how migrations are applied (bundle, script, by hand); time of the last tested restore. If size or edition is missing and a step locks, ask or give the script for the worse case.

## Procedure

1. **Classify each step.**

| Step | Treat as |
| --- | --- |
| New table, nullable column, new non-unique index on a small table | simple |
| New rule on old rows; index on a large table | check the data, then use the online or two-step form |
| Type change, NOT NULL on a large table | copy to a new column, or a measured window |
| Rename, drop, split, merge | expand and contract over several releases |
| Data correction or backfill | outside the schema migration, in batches |

2. **Read the lock rules** for the engine: `references/sql-server-ddl.md`, `references/postgresql-ddl.md`, `references/other-engines.md`. "Online" and "instant" depend on version and edition.
3. **Write it** with the patterns in `references/recipes.md`; backfills with `references/backfill.md`; EF specifics in `references/ef-migrations.md`.
4. **Lint, then read** every generated line:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-migrations.mjs" [--engine sqlserver|postgres|mysql] <files or folder>`
5. **Rehearse** on a restored copy with real volume, or on generated volume. Record the time and the locks.
6. **Write the run sheet**: order, who runs it, expected duration, how to stop it, the check after each step, and what to do if it fails halfway.

Compatibility rule: the schema after the migration must work with the release before it *and* the release after it. Then the code can roll back without the database.

## Handover

Starts from the `schema` made by `design`, or from the migration itself; test first that it matches the live schema. **Delivers** `build-evidence`: version or commit, what changed, commands with their results, new settings, known gaps. Assumptions and "not checked" are separate lists. If a size, edition or owner is missing, ask.

## Where AI goes wrong here

- Rename or drop in the same release as the code (DB-15).
- `defaultValue: ""` or `0` invented for old rows (DB-16).
- "It is online" without the edition; no lock timeout (DB-17).
- Backfill inside the migration (DB-19).
- An applied migration edited (DB-21), or `Down` offered as the way back (DB-22).

## Prove it

- Apply to an empty database **and** to one with old, ugly rows: NULL, empty, duplicate, longest, Arabic. Show both outputs.
- `dotnet ef migrations has-pending-model-changes` reports none, or the equivalent of your tool.
- Old release against the new schema: run its tests, or at least its main writes.
- After production: the check query for each step, trusted constraints, valid indexes, row counts before and after.
- If a check fails, stop, and do not go on to the next step. A failed step is reported with its error text.
- Never run a migration on production yourself. Never claim a duration that was not measured at a comparable size. Without a rehearsal, write "not rehearsed" at the top of the run sheet.
