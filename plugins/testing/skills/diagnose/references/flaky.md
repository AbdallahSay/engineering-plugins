# Families of unstable tests

| It fails when | Likely family | Look for |
| --- | --- | --- |
| Run with others, passes alone | Shared state | Static fields, one database, same names, port or temp file, environment variables, global culture |
| Run alone, passes with others | Hidden dependency on an earlier test | Data or warm-up that another test creates |
| Machine is slow or has few cores | Timing | Sleeps, short time-outs, work after `Advance()`, missing `await` |
| Only on Linux | Paths, letter case, line ends, culture data, file locks, permissions | Compare with a container |
| Only on Windows | Locked files, path length, `\r\n` | |
| At certain hours or dates | Clock and zones | Midnight, month end, clock changes, "today", expired certificate or token |
| Randomly, any time | Real race, unseeded random, missing `ORDER BY` | Repeat 100 times under load |
| Only on the first run | Cold start, compilation, image download, migration | |
| After many tests, a different one each time | Exhaustion | Connections, sockets, memory. Limit the pool to 1 and let it throw: the first test after the leak then fails |

What the evidence says about priorities:

- Waiting for asynchronous work, concurrency and test order were the [three most common causes](https://mir.cs.illinois.edu/marinov/publications/LuoETAL14FlakyTestsAnalysis.pdf), and 78% of the studied tests were unstable from the day they were written. **Repeat a new test 20 to 50 times before merging it.** That is the cheapest moment.
- Almost all could fail on any platform. So "it's the CI machine" is rarely the cause; the machine only changes the timing.
- The larger the test, the more often it is unstable: at Google [0.5% of small, 14% of large tests](https://testing.googleblog.com/2017/04/where-do-our-flaky-tests-come-from.html) in one week. Moving a check to a lower level is a real fix.

## Three reruns that name the family

GitHub's engineers [rerun a failed test under three conditions](https://github.blog/engineering/engineering-principles/reducing-flaky-builds-by-18x/). The idea works by hand too:

| Rerun | If it now passes, suspect |
| --- | --- |
| Same process, same data | Randomness or a race |
| Same, with the clock moved | A wrong idea about dates |
| Fresh process, machine and database, alone | Order or shared state |

## Making it happen on demand

- **.NET**: loop one test from the shell; set `maxParallelThreads` to 1, then above the core count; keep the CPU busy beside it. xUnit has no switch for a repeatable random order, so run classes in pairs.
- **Vitest**: `--sequence.shuffle --sequence.seed=<n>`; run the file many times.
- **Playwright**: `--repeat-each=50 --workers=8`, then `--workers=1`; delay one answer with `page.route`.
- **Zone and culture**: `TZ=Pacific/Kiritimati` and `TZ=America/Los_Angeles` on Linux and in Node; another `culture` in `xunit.runner.json`.
- **Force the suspected order**: put a gate (`TaskCompletionSource`, delayed answer) into the fake, so that B always finishes before A. A race that you can force is one that you can fix and keep as a test.

**Pairs that interfere**: run the failing test after the first half of the others, then after the guilty half, and so on. About ten steps find one culprit in a thousand. The fault is usually in the test that runs *before*. Prefer building the state at the start over cleaning up at the end: then the faulty test is the one that fails.

## Fixes

| Cause | Fix | Not a fix |
| --- | --- | --- |
| Fixed sleep | Wait for the condition, generous limit, clear message | Longer sleep |
| Shared database | Own database, or reset *before* each test | Clean-up at the end |
| Static or environment state | Pass it in; else one non-parallel collection for exactly those tests | Parallelism off everywhere |
| Same port | Port 0, read the chosen one | "Unlikely" port number |
| Real clock | `TimeProvider`, fake timers | Wider tolerance |
| Outside network | Fake at the edge, separate scheduled check | Retry |
| Unordered result | `ORDER BY` with a unique last key if users see it; compare as a set if not | Sorting in the test when the product must sort |
| Work after the response | Wait for its visible effect | Delay |

```csharp
static async Task Eventually(Func<Task<bool>> condition, string what, TimeSpan? limit = null)
{
    var watch = Stopwatch.StartNew();
    while (!await condition())
    {
        if (watch.Elapsed > (limit ?? TimeSpan.FromSeconds(10))) throw new TimeoutException($"Waited {watch.Elapsed} for: {what}");
        await Task.Delay(50);
    }
}
```

This short delay is polling, bounded by a limit, not the fixed sleep of TE-26. For "nothing happens" there is no condition to wait for: use a fake clock, or send a second marker message and check that only the marker arrived.

## Quarantine, retry or stop the line?

Good sources disagree. Fowler [separates unstable tests](https://martinfowler.com/articles/nonDeterminism.html), few and briefly. Slack and GitHub detect them automatically, keep builds green and assign the owner. Researchers warn that disabling them hides product bugs. What decides:

- **Small team, tens of unstable tests at most**: fail the build and fix the cause now.
- **Thousands of tests, many teams**: automatic detection, but only with a record, an owner and a limit on number and age. Without these, it is hiding.
- **Money, permissions, tenants**: never quarantined. Treat it as a product bug until shown otherwise.
