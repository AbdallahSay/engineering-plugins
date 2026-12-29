# PostgreSQL: what blocks, what rewrites

Source unless noted: [ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html), [CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html), [locks](https://www.postgresql.org/docs/current/explicit-locking.html). Checked December 2026 against version 19.

ALTER TABLE takes **ACCESS EXCLUSIVE** unless the table below says otherwise: it blocks SELECT too. Most forms finish at once, but waiting for the lock is the danger. One open transaction that read the table makes the ALTER wait, and every later query queues behind it.

| Operation | What happens |
| --- | --- |
| ADD COLUMN, nullable or with a constant or `now()` default | metadata only (from 11) |
| ADD COLUMN with a volatile default (`gen_random_uuid()`, `clock_timestamp()`), stored generated column, identity, or a domain with constraints | **rewrites** table and indexes |
| The same, split: ADD COLUMN without the default, then ALTER COLUMN SET DEFAULT, then backfill | no rewrite. Adding the column *with* the volatile default as the first step still rewrites |
| ADD COLUMN, virtual generated (the default kind from 18) | metadata only |
| ALTER TYPE `varchar(50)` to `varchar(100)` or to `text` | metadata only |
| ALTER TYPE `int` to `bigint`, and most others | **rewrites** under ACCESS EXCLUSIVE |
| SET NOT NULL | scans the table, unless a valid CHECK already proves it |
| ADD CHECK, or from 18 ADD NOT NULL, with `NOT VALID` | instant; new rows are checked |
| ADD FOREIGN KEY ... `NOT VALID` | instant, but takes SHARE ROW EXCLUSIVE on **both** tables, which blocks writes for that moment |
| VALIDATE CONSTRAINT | scans under SHARE UPDATE EXCLUSIVE: reads and writes continue |
| ADD UNIQUE or PRIMARY KEY | builds the index under ACCESS EXCLUSIVE; use `USING INDEX` instead |
| ADD EXCLUDE | checks every row under ACCESS EXCLUSIVE; there is [no NOT VALID form](https://github.com/ankane/strong_migrations). Needs a window |
| CREATE INDEX | blocks **writes**, not reads |
| CREATE INDEX CONCURRENTLY | blocks neither; two scans, waits for old transactions |
| DROP COLUMN | metadata only; space returns slowly through updates |
| ALTER TYPE ... ADD VALUE (enum) | instant; the value cannot be used until that transaction commits |
| VACUUM FULL, CLUSTER | rewrite under ACCESS EXCLUSIVE. From 19, [`REPACK CONCURRENTLY`](https://www.postgresql.org/docs/current/sql-repack.html) avoids most of the blocking; before that, the `pg_repack` extension |

A rewriting ALTER is not safe for old snapshots: a transaction that began earlier can see the table as empty.

## Always set a lock timeout

```sql
SET lock_timeout = '1s';
SET statement_timeout = '15min';
ALTER TABLE orders ADD COLUMN region_id integer;
```

**How short?** Good sources differ: [50 ms with many retries](https://postgres.ai/blog/20210923-zero-downtime-postgres-schema-migrations-lock-timeout-and-retries), or [10 s](https://github.com/ankane/strong_migrations). What decides: while the ALTER waits, everyone else waits too, so the timeout must be shorter than the pause your users accept. Busy table: well under a second, and many tries. Quiet table: a few seconds.

When the work after the lock is longer than the wait you allow, lock first, then lift the limit:

```sql
BEGIN;
SET LOCAL lock_timeout = '200ms';
LOCK TABLE orders, regions IN SHARE ROW EXCLUSIVE MODE;   -- all tables, the mode the change needs
SET LOCAL lock_timeout = 0;
-- the change
COMMIT;
```

**Empty is not safe.** GoCardless had [about 15 seconds of API downtime](https://gocardless.com/blog/zero-downtime-postgres-migrations-the-hard-parts/) from a foreign key on an *empty* table: the busy table it referred to was locked too, behind one long read. Name every table a statement touches, not only the one after ALTER TABLE.

On failure (error 55P03) wait and try again, up to an agreed number of times. Behind PgBouncer in transaction mode, set the timeouts on the role. Set it in the migration session; the documentation advises [against setting it for the whole server](https://www.postgresql.org/docs/current/runtime-config-client.html).

Before starting, look for the transaction that will hold you up:

```sql
SELECT pid, state, now() - xact_start AS age, left(query, 80)
FROM pg_stat_activity WHERE xact_start < now() - interval '1 minute' ORDER BY xact_start;
```

## Safe forms

```sql
-- NOT NULL without a long lock (all supported versions)
ALTER TABLE orders ADD CONSTRAINT orders_region_nn CHECK (region_id IS NOT NULL) NOT VALID;
ALTER TABLE orders VALIDATE CONSTRAINT orders_region_nn;   -- separate transaction
ALTER TABLE orders ALTER COLUMN region_id SET NOT NULL;    -- uses the proof, no scan
ALTER TABLE orders DROP CONSTRAINT orders_region_nn;
```

```sql
-- Unique constraint without blocking writes
CREATE UNIQUE INDEX CONCURRENTLY orders_code_key ON orders (shop_id, code);
ALTER TABLE orders ADD CONSTRAINT orders_code_key UNIQUE USING INDEX orders_code_key;
```

```sql
-- Foreign key: index first, then two steps
CREATE INDEX CONCURRENTLY orders_region_idx ON orders (region_id);
ALTER TABLE orders ADD CONSTRAINT orders_region_fk
  FOREIGN KEY (region_id) REFERENCES regions (id) NOT VALID;
ALTER TABLE orders VALIDATE CONSTRAINT orders_region_fk;
```

Run NOT VALID and VALIDATE in different transactions. In one transaction the strong lock of the first step is held through the scan of the second.

## CONCURRENTLY has rules

- Not inside a transaction block. Migration tools wrap by default: turn it off for that file (EF: `suppressTransaction: true`; others have their own switch).
- If it fails or is cancelled, it leaves an **INVALID** index that costs every write and, if unique, still rejects duplicates. Find it, drop it with `DROP INDEX CONCURRENTLY`, then try again:

```sql
SELECT c.relname FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid WHERE NOT i.indisvalid;
```

- `IF NOT EXISTS` sees that broken index and reports success. Do not combine them without this check.
- One build for each table at a time. Not on a partitioned parent: build on each partition, create the parent index with `ON ONLY`, then attach.
- `DROP INDEX CONCURRENTLY` cannot remove an index that backs a primary key or unique constraint.

## Partitions

Attach a table that already has a CHECK matching the partition bounds, and the scan is skipped. `DETACH PARTITION ... CONCURRENTLY` (from 14) avoids blocking readers. Deleting a month is DROP of a detached partition, not DELETE.

## Views, functions, replicas

- A column used by a view cannot change type or be dropped. `CASCADE` would drop the view in silence: read the notice, and recreate the view in the same transaction.
- `SELECT *` views keep the old column list.
- Prepared statements in a pool can fail with "cached plan must not change result type" after a change. Restart, or let the driver retry.
- A strong lock is replayed on standbys and cancels long queries there. Logical replication does not carry DDL: change the subscriber first when adding columns.
- After a rewrite or a large load, run `ANALYZE`.
