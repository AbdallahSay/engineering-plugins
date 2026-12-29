# Races, transactions, dual writes

Schema, isolation levels and indexes belong to the `database` plugin; these are the mistakes in application code.

### BE-16 Check, then act
**Writes** `if (!await db.Users.AnyAsync(u => u.Email == email)) db.Add(…)`, or reads stock and then subtracts. **Looks right** and passes every sequential test. **Breaks** when two requests pass the check together: duplicate users, stock below zero. In a [measured study](http://www.bailis.org/papers/feral-sigmod2015.pdf) of application-level uniqueness checks, going from one server process to two was enough to produce duplicates.
**Detect** a read whose result decides a write in the next lines. Ask: what if this line runs twice at once?
**Instead** let the database decide: a unique constraint plus handling the violation, or one conditional `UPDATE` and its row count. See `../transactions/references/concurrency.md`.
**Control (1)** unique or check constraint; and (3) "Thirty buyers cannot take more than ten". Measured: 30 buyers, 10 sold.

### BE-17 Last write wins
**Writes** load, change, save, with no version. **Looks right** because each user sees their own change saved. **Breaks**: a second editor silently erases the first one's work.
**Detect** an update endpoint without a version, `ETag` or `rowversion` in its request.
**Instead** a concurrency token that goes to the client and comes back; answer 409 or 412. `ExecuteUpdate` ignores tokens, so put the version in its `Where`.
**Control (1)** `[Timestamp]` or `IsConcurrencyToken` makes EF Core refuse. [Documented](https://learn.microsoft.com/en-us/ef/core/saving/concurrency).

### BE-18 A repeated request does the work twice
**Writes** a `POST` that creates, charges or sends, with no protection. **Looks right** because users click once. **Breaks** on double clicks, client retries and proxies that repeat after a timeout.
**Detect** for each unsafe endpoint: the reply is lost and the client sends again. What happens?
**Instead** an idempotency key stored in the same transaction as the effect: `../transactions/references/idempotency.md`. A disabled button is not a control.
**Control (1)** unique key; and (3) "Twenty identical requests create one order". Measured.

### BE-19 One DbContext, two operations at once
**Writes** `Task.WhenAll(db.A.ToListAsync(), db.B.ToListAsync())`. **Looks right** as a speed-up. **Breaks** with "A second operation was started on this context instance", sometimes only under load.
**Detect** `PARALLEL_CONTEXT`.
**Instead** await one after the other; if measured time demands it, one context per branch from `IDbContextFactory`.
**Control (2)** script; EF Core throws when it notices. [Documented](https://learn.microsoft.com/en-us/ef/core/dbcontext-configuration/).

### BE-20 Transaction and retries that do not fit
**Writes** `EnableRetryOnFailure()` and elsewhere `BeginTransactionAsync()`. **Looks right** because each is recommended. **Breaks** with an exception on the first transaction, or, when wrapped badly, runs the block twice with stale tracked entities.
**Detect** `TRANSACTION_WITH_RETRY`.
**Instead** `CreateExecutionStrategy().ExecuteAsync(…)` around the whole block, `ChangeTracker.Clear()` as its first line, nothing external inside.
**Control (2)** script; EF Core throws. [Documented](https://learn.microsoft.com/en-us/ef/core/miscellaneous/connection-resiliency).

### BE-21 TransactionScope across await
**Writes** `new TransactionScope()` with `await` inside. **Looks right** in every test on a quiet machine. **Breaks** when the continuation lands on another thread: measured, 13 of 50 runs threw in one series and 6 of 50 in another; with async flow, none.
**Detect** `TRANSACTION_SCOPE`.
**Instead** `BeginTransactionAsync`, or `TransactionScopeAsyncFlowOption.Enabled`.
**Control (2)** script. Measured.

### BE-22 Remote call inside a transaction
**Writes** begin, save, call the provider, commit. **Looks right** as "all or nothing". **Breaks** twice: locks are held as long as the provider takes, and a rollback cannot undo the remote effect.
**Detect** `REMOTE_CALL_IN_TRANSACTION`; `SaveChanges` interceptors and domain-event handlers can hide one.
**Instead** commit the intent, then call from an outbox worker; store the result in a second transaction.
**Control (2)** script for direct calls; hidden ones need review. Judgement.

### BE-23 Save, then publish
**Writes** `await db.SaveChangesAsync(); await bus.Publish(…)`. **Looks right** because both lines succeed. **Breaks** when the process stops between them: order stored, nobody informed. The other order announces orders that do not exist.
**Detect** a message, mail or webhook sent right after a save. Ask what repairs it after a crash; "a log" is not an answer.
**Instead** an outbox row in the same transaction: `../jobs/references/outbox.md`.
**Control (3)** make the publisher fail and assert that the row remains and is retried. No static rule is reliable, because publishing has no common name. Measured.

### BE-24 Lock inside one process
**Writes** `static SemaphoreSlim` or `lock` to protect a business rule. **Looks right** in every local test. **Breaks** with the second instance, and during each rolling deployment there are two.
**Detect** `LOCAL_LOCK`, `STATIC_STATE`.
**Instead** a constraint, a conditional update, or a lock that lives in the database with a timeout. In-process locks are fine for in-process things, such as a token refresh.
**Control (2)** script, then judgement on what the lock protects.
