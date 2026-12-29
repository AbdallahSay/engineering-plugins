# Deadlocks and blocking

Blocking: one waits for another, and it ends when the first commits. Deadlock: each waits for the other, and the server cancels one. Both come from the same causes, and the first is far more common.

## Who is blocking, now

```sql
-- SQL Server
SELECT r.session_id, r.blocking_session_id, r.wait_type, r.wait_time, r.wait_resource, t.text
FROM sys.dm_exec_requests r CROSS APPLY sys.dm_exec_sql_text(r.sql_handle) t
WHERE r.blocking_session_id <> 0;

-- The one at the head may be idle with an open transaction
SELECT s.session_id, s.status, s.program_name, s.host_name, s.last_request_end_time, s.open_transaction_count
FROM sys.dm_exec_sessions s WHERE s.open_transaction_count > 0 AND s.is_user_process = 1;
```

```sql
-- PostgreSQL
SELECT a.pid, pg_blocking_pids(a.pid) AS blocked_by, a.state, a.wait_event_type,
       now() - a.xact_start AS tx_age, left(a.query, 100) AS query
FROM pg_stat_activity a WHERE cardinality(pg_blocking_pids(a.pid)) > 0
   OR a.state = 'idle in transaction';
```

Follow the chain to its head. Typical heads: a transaction left open by an exception or a debugger, an HTTP call inside a transaction, a report under locking READ COMMITTED, a migration, a large UPDATE.

Ending the head session (`KILL`, `pg_terminate_backend`) rolls back its work, and a long transaction can take as long to roll back. It is a decision for the person on duty. Save the query output first: it is the evidence.

## Read a deadlock

SQL Server keeps recent reports in the `system_health` session:

```sql
SELECT CAST(event_data AS xml) AS report
FROM sys.fn_xe_file_target_read_file('system_health*.xel', NULL, NULL, NULL)
WHERE object_name = 'xml_deadlock_report';
```

PostgreSQL writes both statements to the server log; `log_lock_waits` (on by default from 19) adds long waits.

From the report take four things: both statements, the resource each **owns**, the resource each **wants**, and the lock mode. The statement shown is the last one; the lock may come from an earlier one in the same transaction, so read the code of the whole transaction.

| Pattern | Cause | Fix |
| --- | --- | --- |
| A holds row 1 and wants 2, B the reverse | different order | always the same order: tables in a fixed sequence, rows by ID |
| Two readers with S locks, both want X | read then update under locking levels | conditional UPDATE, or `UPDLOCK` on the read |
| UPDATE through one index, SELECT through another with a lookup | two access paths | covering index, or RCSI |
| DELETE of a parent, insert of a child | foreign key with no index | index on the foreign key |
| Many rows, then a table lock | escalation | smaller batches, better index |
| Range locks (`RangeS-U`) | SERIALIZABLE, HOLDLOCK, cascades | narrower range through an index; lock the parent |
| Same statement against itself, parallel or multi-row | different row order | sort the input; one row at a time by key |

Raising the isolation level usually makes deadlocks more frequent.

## Retry, properly

The victim's transaction was rolled back. Run it all again from the first read, up to three times, with a short random wait. Then report the error. Error 1205 on SQL Server, 40P01 on PostgreSQL.

`EnableRetryOnFailure` handles this for a single save. If deadlocks are daily, retrying is a bandage: count them and fix the pattern.

## Lower the pressure

1. Move work out of the transaction: HTTP, files, email, slow reading.
2. Update the most contested row **last**.
3. Index what UPDATE and DELETE use to find their rows. Without it they lock what they read.
4. Row versioning for readers (`isolation.md`).
5. Limits, so that one mistake does not stop everyone: command timeout in the application; on PostgreSQL `idle_in_transaction_session_timeout` and `lock_timeout` for the application's role.
6. Batches for bulk work, below the escalation threshold of 5,000 locks.

After a client timeout on SQL Server, the transaction can stay **open** on the connection unless `XACT_ABORT` is on or the client rolls back. A `using` on the transaction does that; handwritten procedures need `SET XACT_ABORT ON`.

## Not the database

`await` missing on a query, a pool that ran empty because connections are not disposed ("timeout … obtaining a connection from the pool"), or a sync call blocking threads look like a slow database. The server shows few active queries at that time. Fix the leak; do not raise the pool size.
