# Isolation levels, as the engines really behave

The names are shared, the behaviour is not, and the standard's wording is [too loose to settle it](https://www.cs.umb.edu/cs734/CritiqueANSI_Iso.pdf). Tests of each engine: [Hermitage](https://github.com/ept/hermitage). Documentation: [SQL Server](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-locking-and-row-versioning-guide), [PostgreSQL](https://www.postgresql.org/docs/current/transaction-iso.html).

| Level | SQL Server | PostgreSQL |
| --- | --- | --- |
| READ UNCOMMITTED | dirty reads, missed and doubled rows | behaves as READ COMMITTED |
| READ COMMITTED (default) | locks: readers and writers block each other. With RCSI: each **statement** sees a snapshot, readers do not block | each statement sees a snapshot |
| REPEATABLE READ | holds read locks; new rows can appear; deadlocks are likely | snapshot for the transaction; a conflicting update fails with 40001 |
| SNAPSHOT | snapshot for the transaction; a conflicting update fails with 3960 | (this is its REPEATABLE READ) |
| SERIALIZABLE | range locks: waits and deadlocks | detects dangerous patterns and fails with 40001 |

## What each problem needs

| Problem | Example | Prevented by |
| --- | --- | --- |
| Lost update | both read 5, both write 4 | conditional or relative UPDATE; token; snapshot levels, which fail the second |
| Inconsistent reading | total read before, lines after a change | one statement, or a snapshot transaction |
| Write skew | two doctors each see the other on duty, and both leave | SERIALIZABLE, or lock a common row. Snapshot levels do **not** prevent it |
| Phantom | "no booking overlaps", both insert | constraint, SERIALIZABLE, or lock on the room |

## READ_COMMITTED_SNAPSHOT on SQL Server

Off by default on SQL Server and Managed Instance, on in Azure SQL Database. For a web application it removes most blocking between readers and writers. Before turning it on:

- Switching needs a moment without other connections in the database: `ALTER DATABASE Shop SET READ_COMMITTED_SNAPSHOT ON WITH ROLLBACK IMMEDIATE;` cuts off everyone who is connected. It is a planned step.
- Row versions live in tempdb (or in the database, with accelerated database recovery). Watch its size, and long open transactions.
- Code that relied on a plain SELECT waiting for a writer now reads the older committed value. Look for "read, then decide", which needed fixing anyway, and use `READCOMMITTEDLOCK` or `UPDLOCK` where a lock is truly wanted.
- Writers still block writers.

`ALLOW_SNAPSHOT_ISOLATION` is a separate setting for transactions that ask for SNAPSHOT, and nobody is cut off to turn it on.

**Which one?** Advice differs. The common one is to turn RCSI on. [Kendra Little](https://kendralittle.com/2016/02/18/how-to-choose-rcsi-snapshot-isolation-levels/) prefers it for new applications, and for old ones starts with SNAPSHOT for the reports that are blocked. The condition: does existing code depend, perhaps unknowingly, on a SELECT waiting? If nobody has read that code, begin with SNAPSHOT. Neither RCSI nor locking READ COMMITTED prevents a lost update.

SQL Server 2025 adds [optimized locking](https://learn.microsoft.com/en-us/sql/relational-databases/performance/optimized-locking): fewer locks held, less escalation. Off by default on premises, needs accelerated database recovery, works best with RCSI. Not in Express. It reduces blocking and does not make read-then-write safe.

## SERIALIZABLE and REPEATABLE READ mean retries

Any statement, COMMIT included, can fail with 40001 on PostgreSQL. Retry the **whole** transaction, reads included, because the decision was based on them.

```csharp
for (var attempt = 1; ; attempt++)
{
    await using var db = await factory.CreateDbContextAsync(ct);      // fresh tracker for every attempt
    try
    {
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await work(db, ct);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return;
    }
    catch (Exception e) when (attempt < 4 && IsSerializationOrDeadlock(e))
    {
        await Task.Delay(Random.Shared.Next(20, 100 * attempt), ct);
    }
}
```

`IsSerializationOrDeadlock` looks through the inner exceptions for `SqlException.Number` 1205 or 3960, or SqlState 40001 or 40P01. With `EnableRetryOnFailure` configured, use the execution strategy instead of this loop: two retry layers multiply. Nothing inside `work` may have an effect outside the database.

## Traps

- On SQL Server an isolation level set in SQL text can stay with the pooled connection for the next user ([resetting the connection does not reset it](https://kendralittle.com/2016/02/18/how-to-choose-rcsi-snapshot-isolation-levels/); an article of 2016, so test yours). Set it through `BeginTransaction`, for every transaction that matters.
- `TransactionScope` defaults to **SERIALIZABLE**. State the level, and pass `TransactionScopeAsyncFlowOption.Enabled`.
- In PostgreSQL's READ COMMITTED, an UPDATE that waited re-reads the row and applies its `WHERE` again. That is why the conditional UPDATE works. A value read in an earlier SELECT is not re-read.
- MySQL's default is REPEATABLE READ, with gap locks; plain SELECT reads the snapshot while UPDATE sees the newest row. It does **not** stop a lost update, although PostgreSQL's level of the same name does.
- SERIALIZABLE is software too: [Jepsen](https://jepsen.io/analyses/postgresql-12.3) found a case in PostgreSQL 12.3 that it let through. Install minor releases, and keep the constraint as well.
- SQLite has one writer. Start with `BEGIN IMMEDIATE` for a transaction that will write, or the later upgrade fails with "database is locked".
- Reading from a replica straight after writing to the primary shows the old state. Send that read to the primary.
