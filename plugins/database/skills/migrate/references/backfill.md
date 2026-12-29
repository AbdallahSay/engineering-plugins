# Backfills

A backfill is a job, not a migration. It can stop, continue and be watched.

## Requirements

1. **Restartable**: it finds its place from the data (`WHERE new_col IS NULL`) or a saved key.
2. **Small transactions**: each batch commits. Start at 1,000 rows; keep a batch well under a second.
3. **By key, not by OFFSET**. OFFSET reads everything it skips, again and again.
4. **Idempotent**: running it twice changes nothing.
5. **Safe with live writes**: the application already writes the new column, and the job touches only rows it has not.
6. **Pausable**, with progress on record.

SQL Server can escalate to a table lock [at 5,000 locks for one statement](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide) on a table. Stay well below; indexes on the changed column count too.

```sql
-- Bad: one transaction, all rows, no way to continue
UPDATE dbo.Orders SET RegionId = (SELECT RegionId FROM dbo.Customers c WHERE c.Id = Orders.CustomerId);
```

```sql
-- SQL Server
SET NOCOUNT ON; SET XACT_ABORT ON; SET LOCK_TIMEOUT 5000;
DECLARE @from bigint = 0, @to bigint, @max bigint = (SELECT MAX(Id) FROM dbo.Orders);
WHILE @from < @max
BEGIN
  SET @to = @from + 1000;
  UPDATE o SET RegionId = c.RegionId
  FROM dbo.Orders o JOIN dbo.Customers c ON c.Id = o.CustomerId
  WHERE o.Id > @from AND o.Id <= @to AND o.RegionId IS NULL AND c.RegionId IS NOT NULL;
  SET @from = @to;
  WAITFOR DELAY '00:00:00.100';
END;
```

This walks ranges of `Id`, so gaps make some batches empty, which is cheap. To continue after a stop, start again: finished rows are skipped by `RegionId IS NULL`. Do not wrap the loop in a transaction. With a composite key that starts with the tenant, loop over tenants outside and IDs inside.

```sql
-- PostgreSQL: repeat from a script until it reports UPDATE 0
WITH batch AS (
  SELECT o.id FROM orders o JOIN customers c ON c.id = o.customer_id
  WHERE o.region_id IS NULL AND c.region_id IS NOT NULL
  ORDER BY o.id LIMIT 1000 FOR UPDATE OF o SKIP LOCKED
)
UPDATE orders o SET region_id = c.region_id
FROM batch b, customers c
WHERE o.id = b.id AND c.id = o.customer_id;
```

- The join inside `batch` matters. Without it, rows whose customer has no region are chosen again each time, the statement updates 0 rows and the loop ends early or never.
- `SKIP LOCKED` leaves busy rows for the next round, so finish with one pass without it.
- As the work advances, finding the next NULL rows gets slower without help. Walk by key, or add a partial index `WHERE region_id IS NULL` for the duration.
- Every updated row leaves a dead one in PostgreSQL. Let autovacuum keep up: slow down, or vacuum between rounds. Updating 100% of a large table roughly doubles it until space is reused.

When a calculation belongs in the application (a search form of Arabic text, encryption), read a page by key, compute, and write with a condition that the source has not changed:

```sql
UPDATE products SET name_search = @value WHERE id = @id AND name = @name_as_read;
```

## Watch while it runs

| Signal | Stop when |
| --- | --- |
| Batch time | it doubles compared with the start |
| Replica delay | it passes what readers accept |
| Free log or WAL space | below the amount that one night of work needs |
| Blocked sessions, deadlocks | any user is waiting for the job |
| Application latency | above its usual peak |

In the full recovery model the log is freed only by log backups: run them often during the job.

## Finish

```sql
SELECT COUNT(*) FROM orders WHERE region_id IS NULL;   -- the known exceptions only
SELECT COUNT(*) FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.region_id <> c.region_id;
```

Explain each remaining row, then add the rule (NOT NULL, foreign key) so the gap cannot return. Remove the temporary index, the job and the dual write, or they will be there in five years.
