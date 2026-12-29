# Memory, CPU, vanished processes

## Is it a leak?

Memory that rises after start and then stays level is normal: the runtime keeps what it got. A leak rises **after each full collection**. Watch `dotnet.gc.last_collection.heap.size` over hours, not the process size over minutes.

| Heap size | Process size | Suspect |
|---|---|---|
| rises | rises | managed objects held |
| level | rises | native memory: images, compression, database drivers, too many threads, fragmentation |
| level, high | level | server garbage collector on a machine with many cores; not a leak |

## Find who holds it

```bash
dotnet-gcdump collect -n MyApi -o before.gcdump     # pauses the process for a full collection
# load, some minutes
dotnet-gcdump collect -n MyApi -o after.gcdump
dotnet-gcdump report after.gcdump | head -40
```

Compare which types grew. For one object: `dotnet-dump analyze` with `dumpheap -stat`, `dumpheap -type Order`, `gcroot <address>`. The path to the root names the culprit.

The usual ones: static dictionary or cache without a limit · event handler never removed · singleton holding request objects · `DbContext` that lives for ever and tracks everything · timers and `CancellationTokenRegistration` not disposed · linked token sources · an unlimited channel · one metric label per user · scope objects captured by a background task.

**Node:** `--heapsnapshot-signal=SIGUSR2`, three snapshots, compare "allocated between 1 and 2, still there in 3". Usual: listeners, closures in long-lived maps, promises that never settle.

## Garbage collection

- `dotnet.gc.pause.time` per second above about 10% (judgement) means allocation is the problem, not the collector's settings.
- Objects from 85,000 bytes go to the large object heap: large lists, `byte[]`, long strings, whole files in memory. Stream instead, or rent from `ArrayPool`.
- ASP.NET Core uses the server collector by default. In small containers `DOTNET_gcServer=0` or `GCConserveMemory` saves memory at the price of throughput: measure both.
- `GC.Collect()` in the code is a symptom.

## High CPU

```bash
dotnet-trace collect -n MyApi --duration 00:00:30 --format speedscope
```

Open the file locally in PerfView, Visual Studio or a local copy of speedscope. Look at the widest frames *including* what they call. The usual: JSON of large objects, regular expressions with backtracking, string concatenation in loops, `Contains` on a list inside a loop, exceptions used for normal flow (`dotnet.exceptions` counter), logging at debug level, password hashing under attack, busy loop without a wait.

Two `.*` in a row before a literal are enough for explosive backtracking. A regular expression that receives user input needs a `matchTimeout` or `RegexOptions.NonBacktracking`.

Container: compare with the CPU *limit*. Throttling (`nr_throttled` in `cpu.stat`) shows as slowness at 40% average use.

## The process disappears

| Trace | Meaning |
|---|---|
| exit code 137, `OOMKilled`, `dmesg` "Out of memory" | killed for memory |
| exit code 143 | somebody sent TERM: orchestrator, deployment, failed liveness probe |
| exit code 134 or `SIGABRT`, .NET message on stderr | unhandled exception, also from `async void` or a thread |
| exit code 0 and "Application is shutting down…" | orderly stop; on .NET 10 also after a crashed `BackgroundService` |
| `StackOverflowException` | endless recursion; cannot be caught |
| nothing at all | look at the host's log, not the app's |

Check stderr: the last words of a crashing runtime go there and often not to the structured log.

Automatic dump at a crash: `DOTNET_DbgEnableMiniDump=1`, `DOTNET_DbgMiniDumpType=2`, `DOTNET_DbgMiniDumpName=/dumps/%e_%p.dmp`. The folder needs space, access limits and a deletion date.

## Limits in containers

- A full dump needs about as much space as the process has memory, and creating it can push a limited container over the edge. Prefer `gcdump`, or remove one instance from traffic first.
- .NET limits its heap to 75% of the container's memory by default. Native memory, threads and buffers must fit in the rest.
- Set the memory request close to the real use and the limit with some reserve; an endless restart cycle looks like a leak and is only a limit that is too small.

Documentation: [memory leak](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/debug-memory-leak), [runtime metrics](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/built-in-metrics-runtime), [ASP.NET Core memory](https://learn.microsoft.com/en-us/aspnet/core/performance/memory).
