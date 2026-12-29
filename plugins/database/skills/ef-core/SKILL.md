---
name: ef-core
description: Load this before writing or reviewing EF Core code that queries, saves, maps entities or configures the context, and before upgrading EF Core - N+1, tracking, filters, ExecuteUpdate, retries. Triggers - "DbContext", "LINQ query", "SaveChanges", "query filter", "upgrade EF", "كويري EF", "الداتا مش بتتحفظ", "مشكلة في الـ DbContext".
argument-hint: "[file, query or question]"
---

# EF Core

Goal: queries that ask for exactly what is needed, and writes that are whole, checked and inside the tenant. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply. Schema: `design`. Schema changes: `migrate`. Dapper or ADO.NET code follows the same rules on transactions, paging and tenants.

## First

Read the project file for the EF, provider and .NET versions, then the context: options, filters, interceptors, conventions, retry strategy, pooling, compatibility level. Behaviour differs a lot between versions: `references/versions.md`. Find an existing query of the same kind and follow it.

## Procedure

1. **Reading**: `references/queries.md`. Filter, order, page, project; then look at the SQL.
2. **Writing**: `references/saving.md`. One unit of work, one `SaveChanges`, a plan for conflicts.
3. **Mapping, filters, warnings**: `references/model-and-filters.md`.
4. **Upgrading**: `references/versions.md`, then a run of every migration and test before any other change.

Rules that decide most cases:

| Case | Choose |
| --- | --- |
| Data for a screen or API | projection to a DTO, no tracking involved |
| Change one aggregate with rules | tracked load, change, `SaveChanges` |
| Change many rows by one rule, or a counter | `ExecuteUpdateAsync` with the condition in `Where`, and check the count |
| Parent with two or more collections | projection, or `AsSplitQuery` with a unique order |
| SQL that LINQ cannot express | `FromSql` or `SqlQuery` with interpolated parameters, and the tenant written by hand for `SqlQuery` |
| Several saves that must succeed together | execution strategy around the transaction |

Do not add a repository or unit of work over `DbContext` unless the project already has one: it is both.

## Where AI goes wrong here

- `ToListAsync()` before `Where` (DB-25), a query in a loop (DB-26).
- Believing the filter protects `Update` and `Add` (DB-29).
- `ExecuteUpdate` next to tracked entities, or unaudited (DB-30).
- A transaction that throws under the retry strategy (DB-31).
- `Task.WhenAll` on one context (DB-32).
- APIs of another version (DB-01, DB-03).

## Prove it

- `node "${CLAUDE_PLUGIN_ROOT}/scripts/scan-data-code.mjs" <source folder>`; answer each lead.
- Show the SQL of each new or changed query (`ToQueryString()`, or the log), and count the commands for one request.
- Run the tests on the production engine. For writes: the parallel, failure and cross-tenant tests in `skills/review/references/checks.md`.
- After an upgrade: build, `has-pending-model-changes`, all migrations on an empty database, and a diff of the SQL of the most important queries.
- If a test fails only sometimes, treat it as a race (`concurrency`), not as noise.
- Do not claim "faster" without a time and a row count from before and after. Do not say that a query was tested if only the build ran.
