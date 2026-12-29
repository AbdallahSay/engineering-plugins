# EF Core in transactions

Mapping, query shape, indexes and migrations: `database` plugin.

## What `SaveChanges` does

One call is one transaction. Several calls that belong together need `BeginTransactionAsync`, or better: change everything, then save once. A second `SaveChanges` "to get the ID" is unnecessary with client-made keys (`Guid.CreateVersion7()`); on SQL Server, version 7 GUIDs are not sequential in the index order of `uniqueidentifier`.

## After a failure

The entity that failed stays in the tracker as `Added` or `Modified`. The next save on the same context, for something unrelated, fails again (measured). In a loop over items this turns one bad item into a hundred. One context per item, or `ChangeTracker.Clear()` in the catch.

## `ExecuteUpdate` and `ExecuteDelete`

- Run immediately, not at `SaveChanges`, and each in its own transaction unless one is open.
- Do not touch the tracker. An entity loaded before keeps its old values, even if you query it again: identity resolution returns the tracked instance (measured). A later save can write the old value back.
- Ignore concurrency tokens. Put the version in the `Where`, and set the new one if it is not a `rowversion`.
- Skip `SaveChanges` interceptors: audit columns, outbox rows and domain events do not happen. Set `UpdatedAt` yourself.
- Global query filters do apply. Do not mix with tracked changes to the same rows.

## Connection retries

```csharp
options.UseSqlServer(cs, sql => sql.EnableRetryOnFailure());

var strategy = db.Database.CreateExecutionStrategy();
await strategy.ExecuteAsync(async token =>
{
    db.ChangeTracker.Clear();
    await using var tx = await db.Database.BeginTransactionAsync(token);
    // everything, from the first read to the commit
    await tx.CommitAsync(token);
}, ct);
```

- The block can run more than once. No mail, no HTTP, no counter outside it, no variable that accumulates.
- The error can arrive **during the commit**: it may have succeeded. The retry then inserts again. A key with a unique constraint resolves it; an auto-increment ID does not. [Documented](https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency).
- Result sets are buffered when retries are on; `AsAsyncEnumerable` over a million rows no longer streams.
- Command timeouts are not retried by default, for good reason: a slow query run four times is four times the load.

## Context lifetime

| Where | How |
|---|---|
| request | injected, scoped |
| background worker | `CreateAsyncScope()` per batch or item |
| parallel branches | `IDbContextFactory<T>`, one context each |
| singleton | factory only |
| pooled context (`AddDbContextPool`) | no per-request state in fields; it leaks to the next request |

Never return `IQueryable` or a lazy entity out of the scope that owns the context.

## Isolation in one paragraph

Read Committed, the usual default, does not stop another transaction from changing what you just read. Raising the level is rarely the first tool: constraints and conditional updates are cheaper and visible. If you use Serializable or Snapshot, you must also retry deadlocks (SQL Server 1205), update conflicts (3960) or PostgreSQL `40001`. A level set on a pooled SQL Server connection stays set for the next user of that connection in some versions, so always set it explicitly in transactions that depend on it.

## Quick checks

- `Entry(x).State` and `ChangeTracker.DebugView.LongView` show what will be saved.
- Log level `Information` for `Microsoft.EntityFrameworkCore.Database.Command` shows the SQL. Sensitive data logging only on your machine.
- Count the queries of one request: more than about ten for one screen is suspicious (judgement).
