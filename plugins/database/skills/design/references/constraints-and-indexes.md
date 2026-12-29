# Constraints and indexes

## Turn rules into constraints

| Rule | Constraint |
| --- | --- |
| One slug in a shop | `UNIQUE (ShopId, Slug)` |
| One default address for each customer | filtered unique index: `(CustomerId) WHERE IsDefault = 1` |
| Unique among rows that are not deleted | filtered: `(ShopId, Code) WHERE IsDeleted = 0` |
| Paid orders have a payment time | `CHECK (Status <> 'Paid' OR PaidUtc IS NOT NULL)` |
| End after start | `CHECK (EndsUtc > StartsUtc)`; it passes when either is NULL |
| No overlapping bookings of a room | PostgreSQL: `EXCLUDE USING gist (room_id WITH =, during WITH &&)` with `btree_gist`, or from 18 [`WITHOUT OVERLAPS`](https://www.postgresql.org/docs/current/sql-createtable.html). SQL Server: none; use a lock (`concurrency`) or fixed slots with a UNIQUE key |
| Total equals the sum of lines | not a constraint. Compute it, or write both in one transaction and check it with a scheduled query |
| Row belongs to the same tenant as its parent | composite foreign key (`multi-tenant.md`) |

- Put constraints on the database even when the form validates. Imports, scripts, a second service and a race do not use the form.
- SQL Server's UNIQUE accepts one NULL, PostgreSQL's any number unless [`NULLS NOT DISTINCT`](https://www.postgresql.org/docs/current/ddl-constraints.html). Say which you want.
- PostgreSQL composite foreign key with one nullable part: with the default MATCH SIMPLE a single NULL switches the whole check off.
- Filtered indexes on SQL Server need the usual SET options, `QUOTED_IDENTIFIER ON` among them. An old job or tool that sets it OFF fails when it writes to the table.

## Delete behaviour

Decide for each relationship. Cascade: parts that mean nothing alone (order and its lines while a draft). Restrict: business records, anything counted or audited. Set null: the link is optional and the row stands alone.

SQL Server refuses cascades that reach a table by two paths. That error is a design question, not something to silence with `NO ACTION` everywhere.

PostgreSQL can clear one column of a composite key: `ON DELETE SET NULL (category_id)`. SQL Server clears them all, and fails when the tenant column is NOT NULL: clear the link in code, in the same transaction.

## Choosing indexes

1. Take the access list. For each query: **equality** columns first, then the **sort or range** column, then included columns if the lookup costs too much.
2. Merge: `(A)` is not needed beside `(A, B)`. `(A, B)` does not serve a query on `B` alone, except through PostgreSQL 18's skip scan when `A` has few values. Do not design for that.
3. Every foreign key gets an index that starts with its columns. Neither SQL Server nor PostgreSQL makes one.
4. Filter the index when queries always carry the same condition: `WHERE IsDeleted = 0`. SQL Server does not use it for a query that passes the condition as a parameter.
5. Stop. Each index costs every insert, blocks a cheap update of its columns and grows backups.

Order matters more than count:

```sql
-- Query: WHERE ShopId = @s AND Status = @st ORDER BY CreatedUtc DESC, Id DESC, first 20
CREATE INDEX IX_Orders_Shop_Status_Created
  ON dbo.Orders (ShopId, Status, CreatedUtc DESC, Id DESC) INCLUDE (CustomerId, Total);
-- Three single-column indexes would read every paid order of every shop, then sort.
```

- "Most selective column first" is [a myth](https://use-the-index-luke.com/sql/where-clause/searching-for-ranges/greater-less-between-tuning-sql-access-filter-predicates). Equality columns first, then the range; among equality columns, the one that other queries use alone.
- "Low selectivity, so no index" is wrong for a rare value: 200 open orders among ten million paid ones are a good filtered index.
- Limits on SQL Server: key of 900 bytes clustered, 1,700 nonclustered. `nvarchar(500)` is 1,000 bytes. Creation gives a warning only; the long value fails later.
- SQL Server's missing-index suggestions ignore key order, overlap and write cost. They are a hint about a query, not a design.
- Before dropping an "unused" index, look at uptime, replicas and month-end jobs: usage counters reset at a restart. Never drop a unique index for being unread; it is a rule.

## Triggers and computed columns

Use a computed or generated column for a value derived from the same row. Use a trigger only for what must hold whoever writes, such as history, and write it for sets: one `UPDATE` of 500 rows fires a SQL Server trigger once, with 500 rows in `inserted`. Tell EF about it with `HasTrigger`, or its inserts fail on the OUTPUT clause.
