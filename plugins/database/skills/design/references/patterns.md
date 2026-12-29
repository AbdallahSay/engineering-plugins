# Recurring patterns

## Soft delete

Ask first why. "Undo" needs a retention period; "audit" needs history; "old orders refer to it" needs an *archived* status. A flag gives each of these badly.

If you use it:
- `DeletedUtc` (and by whom) says more than a bit.
- Unique rules need the filter `WHERE DeletedUtc IS NULL`. Decide what restore does when the code has been reused.
- Every query needs the condition: one named filter in the ORM, and a view for people who write SQL.
- Children: a deleted category with visible products is a bug. Decide whether the flag spreads.
- Personal data requests need a real delete or anonymisation. A flag does not satisfy them.
- Old rows still fill indexes. Purge in batches after the period, or filter the indexes.

## History and audit

| Need | Use |
| --- | --- |
| Who changed what, in business words | an audit table written in the same transaction: actor, action, entity, before, after, UTC time |
| What the row was on a date | SQL Server [temporal tables](https://learn.microsoft.com/en-us/sql/relational-databases/tables/temporal-tables) (all editions); a history table and trigger in PostgreSQL |
| Price at the time of sale | copy it onto the order line. This is not history, it is part of the sale |
| Evidence against administrators | append-only store outside their control (`app-security`) |

- An interceptor on `SaveChanges` misses `ExecuteUpdate`, raw SQL and imports. A trigger sees all, but not the user, unless the application sets it in the session.
- The application's login gets INSERT and SELECT on the audit table, not UPDATE or DELETE.
- Leave secrets and full personal records out of before and after. Set retention at the start; this becomes the largest table.
- Temporal tables need a `HISTORY_RETENTION_PERIOD`, and limit some later changes: [read them](https://learn.microsoft.com/en-us/sql/relational-databases/tables/temporal-table-considerations-and-limitations) before choosing.

## Status and workflow

One status column with a CHECK, not `IsPaid`, `IsShipped`, `IsCancelled`. Allowed moves are enforced in the write itself, with the row count checked:

```sql
UPDATE dbo.Orders SET Status = 'Shipped', ShippedUtc = SYSUTCDATETIME()
WHERE ShopId = @shop AND Id = @id AND Status = 'Paid';   -- 0 rows: someone moved it first
```

Keep the moments (`PaidUtc`, `ShippedUtc`) or a status history; `UpdatedUtc` alone answers no question later.

## Names in two languages

| | Columns `NameAr`, `NameEn` | Translation table `(ProductId, Lang, Name)` |
| --- | --- | --- |
| Fits | two fixed languages | languages added by customers |
| Required language | a constraint | application rule |
| Query | direct | join, with a fallback to the default language |

Two columns are right for most Arabic and English products. Do not build the table for a third language nobody has asked for. Decide the fallback: an empty English name shows the Arabic one, marked with its language and direction.

## JSON columns

Good for settings, a provider's raw payload, attributes that differ from product to product and are only displayed. Poor for anything filtered, joined, summed or constrained: make that a column.

- SQL Server 2025 has a `json` type; earlier versions store text with an `ISJSON` check. PostgreSQL: `jsonb`.
- One hot JSON document changed by many users loses updates: whole-document writes overwrite each other.
- Index a path only for a real query: a computed column on SQL Server, an expression or GIN index on PostgreSQL.
- Old documents keep the old shape. Reading code must accept every version ever written, or a backfill must convert them.

## Trees

Parent column plus recursive query for a small tree, such as categories. Add a path column (`/3/17/`) when subtrees are read often; moves then rewrite the paths below. Prevent cycles in the write: walk up from the new parent inside the transaction. Limit the depth.

## One table that points at many kinds

`(EntityType, EntityId)` for comments or files cannot have a foreign key, so orphans are certain.

```sql
-- One nullable link for each parent, exactly one filled
CREATE TABLE dbo.Attachments (
  Id bigint IDENTITY PRIMARY KEY, FileKey nvarchar(200) NOT NULL,
  OrderId bigint NULL REFERENCES dbo.Orders (Id), TicketId bigint NULL REFERENCES dbo.Tickets (Id),
  CONSTRAINT CK_Attachments_OneParent CHECK (
    (CASE WHEN OrderId IS NULL THEN 0 ELSE 1 END + CASE WHEN TicketId IS NULL THEN 0 ELSE 1 END) = 1)
);
```

With many kinds of parent, use one link table for each. An audit table may keep type and ID without a key, because its rows must outlive the target.

## Custom fields, and settings as rows

`(EntityId, Name, Value)` gives up types, constraints and simple queries. Use a JSON column for free attributes and real columns for those the system understands. Settings that code reads by name are columns in a one-row table for each tenant.

## Counters and totals

Compute first. When measurement shows that is too slow, store the number and name its owner: the same transaction with `SET Count = Count + 1`, or a job that rebuilds it. Always keep a query that compares it with the truth. One counter row updated by every request is a lock that everybody waits for; split it or append rows and add them up.

## Large, append-only tables

Partition when old data must leave in one step (drop a month), or when maintenance no longer fits the window. It is not a cure for a slow query. On PostgreSQL the primary key and every UNIQUE must [include the partition key](https://www.postgresql.org/docs/current/ddl-partitioning.html), and parents need a manual or scheduled ANALYZE. Decide retention on the first day.
