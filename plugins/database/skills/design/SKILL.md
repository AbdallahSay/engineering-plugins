---
name: design
description: Load this before adding or changing a table, column, key, constraint or index design, even one column - types for money, dates and Arabic text, tenant keys, soft delete, history, JSON. Triggers - "design the schema", "add a table", "which type", "multi-tenant database", "صمم الجداول", "أضيف عمود", "نوع العمود", "كل عميل بياناته لوحده".
argument-hint: "[feature, table or schema file]"
---

# Database design

Goal: a schema in which wrong data cannot be stored and the real queries are cheap. Reply in the user's language. Lead with the answer and keep it short: this page is a checklist for you, not an outline for the reply.

## First

Read the engine, version and collation, two existing tables and their configuration. Follow the naming, key type and time type already there. Ask only what changes the design: who owns a row, what must never happen, how many rows in two years, what is searched and sorted, what the law or the accountant wants kept.

## Procedure

1. **Sentences before tables.** Write the rules as facts: "a barcode is unique inside a shop", "a paid order never changes". Each becomes a constraint, or is marked *application only* with the reason.
2. **Access list.** The five to ten queries that matter, with filter, order, page size and frequency. Indexes come from this list and nowhere else.
3. **Keys and types**: `references/types-and-keys.md`. Arabic or any searched text: `references/arabic-text.md`.
4. **Constraints and indexes**: `references/constraints-and-indexes.md`.
5. **Several customers in one system**: `references/multi-tenant.md`, before the first table and not after.
6. **Soft delete, history, status, translations, JSON, trees**: `references/patterns.md`.
7. **Walk one real case** through the tables, with rows: create, change, cancel, delete, and the report at the end of the month.

Default to normalised tables. Copy a value only when it must stay as it was (the price on an invoice line) or when a measured query needs it, and then say who keeps the copy right.

## Handover

**Expects**, when they exist: `requirements`, `system-design` (who owns which data), and `money-design` (states and invariants). Test first the fact that changes the tables most: the tenant rule, a row count, or a money invariant, against the code or the owner. If a part is missing or contradicts what you find, ask and name it; never fill it in.

**Delivers** `schema`: tables and constraints, migration order, rollback, isolation needs. Keep three lists apart: facts with their source, assumptions, not checked.

## Where AI goes wrong here

- Tenant is a column but not part of keys and links (DB-11).
- The rule lives in a service, not in a constraint (DB-09).
- `varchar`, `float`, local time (DB-05 to DB-07).
- UNIQUE on a nullable or soft-deleted row (DB-10).
- Cascade delete nobody chose (DB-14).

## Prove it

- Produce the DDL (`dotnet ef dbcontext script -o schema.sql`, or `pg_dump --schema-only`) and run
  `node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-schema.mjs" --tenant <TenantColumn> schema.sql`. Explain each lead or fix it.
- For each rule, try to break it on a test database: an INSERT that must fail, with the error shown. A rule nobody tried to break is not proven.
- Store and read back `أحمد`, an amount with the maximum decimals, and a time near midnight.
- If a check fails, change the schema and not the check. If no database was available, say that constraints were reviewed but not executed.
- Do not claim "scales to N" without a plan at that size.
- Services, queues and data that crosses systems: `system-design`. Ledgers and payment state: `payments`.
