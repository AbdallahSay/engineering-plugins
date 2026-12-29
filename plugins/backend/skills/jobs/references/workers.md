# Workers in process

## A loop that survives

```csharp
public sealed class CleanupWorker(IServiceScopeFactory scopes, TimeProvider time, ILogger<CleanupWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(5), time);
        do
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                await scope.ServiceProvider.GetRequiredService<Cleanup>().Run(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception e) { log.LogError(e, "Clean-up failed; next round in 5 minutes"); }
        }
        while (await WaitNext(timer, stoppingToken));
    }

    private static async Task<bool> WaitNext(PeriodicTimer timer, CancellationToken ct)
    {
        try { return await timer.WaitForNextTickAsync(ct); }
        catch (OperationCanceledException) { return false; }
    }
}
```

- The `when` matters. An HTTP timeout is a `TaskCanceledException`; without the filter it ends the loop for ever (measured).
- `PeriodicTimer` never overlaps with itself. Ticks missed during a long round are merged into one, not caught up (measured: 5 of 20 handled).
- Spread the start when many instances would begin in the same second. A fixed offset computed from the instance name is easier to investigate than a random one.
- If a worker must not die unnoticed, record the time of its **last success** and alert when it is too old. Do not rely on a message about failure: GitLab's backups failed unnoticed because the failure mails were rejected ([post-mortem](https://about.gitlab.com/blog/postmortem-of-database-outage-of-january-31/)).

## What the host does

| Situation | Effect |
|---|---|
| exception leaves `ExecuteAsync` | the host stops (since .NET 6). On .NET 10 the exit code is 0; on .NET 11 it is an error |
| `ExecuteAsync` returns | nothing: the worker is finished and the app goes on without it |
| `BackgroundServiceExceptionBehavior.Ignore` | the app runs on without its worker and looks healthy: almost never what you want |
| shutdown | `StopAsync` in reverse order of registration; 30 s in total by default |
| crash or `kill -9` | `StopAsync` is not called; nothing may depend on it |

`IHostedService.StartAsync` blocks the start of the application. Do not run migrations or long loading there without a time limit.

[Hosted services](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/host/hosted-services), [exception behaviour](https://learn.microsoft.com/en-us/dotnet/core/compatibility/core-libraries/6.0/hosting-exception-handling).

## In-memory queue

Only for work that may be lost.

```csharp
Channel.CreateBounded<Work>(new BoundedChannelOptions(500)
{
    FullMode = BoundedChannelFullMode.Wait,
    SingleReader = true,
});
```

- In a request use `TryWrite` and answer 503 when it returns false; `WriteAsync` lets requests pile up at the door.
- With `Wait`, `TryWrite` returns false when full. With the `Drop…` modes it always returns true, and items vanish (measured: 2 of 5 arrived). Use the `itemDropped` callback to count.
- Put IDs into the queue, not entities and not the request's services.

## Schedules

- Store the next due time in a row and claim it: `UPDATE Schedule SET NextRun = @next, LockedUntil = @lease WHERE Id = @id AND NextRun <= @now`. One row affected means this instance runs it.
- "Every day at 02:30" is local time with a zone. On the day clocks change, 02:30 happens twice or not at all. Choose UTC, or a time outside the change, or define what happens.
- Decide what a missed run means after downtime: skip, run once, or run all.
- Pass the period as data ("report for 2026-12-27"), not "yesterday" computed at run time. A repeated run must produce the same report.

## Libraries, briefly

| Need | Consider |
|---|---|
| a few loops | `BackgroundService` and a table |
| dashboard, retries, delayed jobs | Hangfire: small arguments (IDs), jobs that can run twice ([practices](https://docs.hangfire.io/en/latest/best-practices.html)) |
| cron with clustering | Quartz.NET: every node needs synchronised clocks ([site](https://www.quartz-scheduler.net/)) |
| Node | BullMQ on Redis, pg-boss on PostgreSQL |
| Python | Celery, or Django's and other lighter queues; with Celery use `acks_late` only with idempotent tasks |

Read licence and maintenance of the exact version first. Enqueuing into a library's own store after your transaction is still a dual write, unless it shares the transaction.

## Large jobs

- Work through keyset pages of a few hundred rows, one transaction each, and store the last key. Restart continues there.
- Limit parallelism by what the database tolerates, not by the CPU.
- Leave the server air: a short pause between batches, or a lower concurrency in office hours.
- Report progress in a row: total, done, failed, updated at. The user interface reads that.
- Import: validate everything first and show the errors by line; then apply. Make "apply" repeatable by a key from the file.

## Deployment

Old and new workers run at the same time. A new message format must be readable by the old worker, or the old worker must stop first. Kubernetes and systemd send TERM and later KILL: set the host's `ShutdownTimeout` below the platform's grace period.
