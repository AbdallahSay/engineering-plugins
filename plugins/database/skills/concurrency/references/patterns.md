# Patterns that hold

## Decrease a limited quantity

```sql
UPDATE dbo.Items SET Stock = Stock - @qty WHERE Id = @id AND Stock >= @qty;   -- 1 row: yours. 0: sold out
```

Check and change are one step, so no isolation level matters. Add `CHECK (Stock >= 0)` for code that forgets. Several items in one order: update them in order of ID to avoid deadlocks, and roll back all if one returns 0.

## Edit with a token

See the EF example in `ef-core/references/saving.md`. In plain SQL: `UPDATE … SET …, Version = Version + 1 WHERE Id = @id AND Version = @seen`. The token must travel to the browser and back.

## Insert once

```sql
-- PostgreSQL
INSERT INTO favourites (user_id, product_id) VALUES ($1, $2) ON CONFLICT (user_id, product_id) DO NOTHING;
```

```sql
-- SQL Server: insert or update
SET XACT_ABORT ON;
BEGIN TRANSACTION;
UPDATE dbo.Settings WITH (UPDLOCK, HOLDLOCK) SET Value = @value WHERE ShopId = @shop AND Name = @name;
IF @@ROWCOUNT = 0 INSERT dbo.Settings (ShopId, Name, Value) VALUES (@shop, @name, @value);
COMMIT;
```

The hints hold the range until the insert. A unique index on `(ShopId, Name)` is still required: it is the rule, and it keeps the locked range small. `MERGE` needs `WITH (HOLDLOCK)` for the same reason.

`ON CONFLICT DO NOTHING` returns no row when it exists already. Read it afterwards, or use `DO UPDATE`; from PostgreSQL 19 there is `DO SELECT`.

A repeated request, such as a double click or a client retry, needs a key from the client stored under a UNIQUE constraint in the same transaction as the effect. For money see `payments`.

## Decide over several rows: lock the parent

Rule: at most 10 active products on the free plan.

```sql
-- PostgreSQL. SQL Server: SELECT Id FROM dbo.Shops WITH (UPDLOCK, ROWLOCK) WHERE Id = @shop
BEGIN;
SELECT id FROM shops WHERE id = $1 FOR UPDATE;
SELECT count(*) FROM products WHERE shop_id = $1 AND active;
-- fewer than 10: insert
COMMIT;
```

Every path that adds a product must take the same lock first. One that forgets breaks the rule for all: put it into one function.

## Bookings without overlap

PostgreSQL: an exclusion constraint. SQL Server: lock the room row as above, test `StartsUtc < @end AND EndsUtc > @start`, insert, commit. Half-open intervals let one booking end exactly when the next one starts. If times are fixed slots, a UNIQUE key on `(RoomId, SlotUtc)` is simpler than both.

## A queue in a table

```sql
-- SQL Server: claim ten jobs
WITH next AS (
  SELECT TOP (10) * FROM dbo.Jobs WITH (ROWLOCK, UPDLOCK, READPAST)
  WHERE Status = 'Ready' AND RunAfterUtc <= SYSUTCDATETIME() ORDER BY RunAfterUtc, Id
)
UPDATE next SET Status = 'Taken', TakenUtc = SYSUTCDATETIME(), Attempts = Attempts + 1
OUTPUT inserted.Id, inserted.Payload;
```

```sql
-- PostgreSQL
UPDATE jobs SET status = 'taken', taken_at = now(), attempts = attempts + 1
WHERE id IN (SELECT id FROM jobs WHERE status = 'ready' AND run_after <= now()
             ORDER BY run_after, id LIMIT 10 FOR UPDATE SKIP LOCKED)
RETURNING id, payload;
```

- A worker can die after claiming. A second query returns jobs whose `taken_at` is too old, so each job may run **twice**: make its effect repeatable.
- Limit attempts, then move to `failed` where somebody sees it.
- Filtered index on ready jobs. Delete or archive finished ones, or the table becomes the problem.
- Order is not guaranteed with several workers. If order matters for one customer, claim by customer.

## One run at a time, on any server

```sql
-- SQL Server
BEGIN TRANSACTION;
DECLARE @r int;
EXEC @r = sp_getapplock @Resource = N'nightly-invoices', @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 0;
IF @r < 0 BEGIN ROLLBACK; RETURN; END;   -- somebody else is running
-- work
COMMIT;
```

PostgreSQL: `SELECT pg_try_advisory_xact_lock(hashtext('nightly-invoices'))`. The transaction form is released on its own and works through a pooler. A session lock on a pooled connection can outlive your code.

The return value must be checked: a failed `sp_getapplock` raises no error. A lock also does not say that the job has already run today. Record the run with a UNIQUE date.

For long work, do not hold a transaction for an hour: use a lease row with an owner and an expiry, renewed by the worker, and check the ownership in each write.

## Sequential numbers without gaps

```sql
UPDATE dbo.InvoiceCounters SET NextNo = NextNo + 1 OUTPUT deleted.NextNo WHERE ShopId = @shop;
```

In the same transaction as the invoice, as late as possible: other invoices of this shop wait until the commit. `MAX(No) + 1` gives duplicates. Identity and sequences leave gaps, which is fine for everything except legal numbering.
