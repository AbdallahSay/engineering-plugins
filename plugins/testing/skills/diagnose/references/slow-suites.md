# Slow and hanging suites

## Measure before changing

`test-report.mjs --slow 20 <run>` lists the slowest tests. Then ask where the rest goes: total wall time minus the sum of test times divided by workers is build, start-up and waiting. Often the tests aren't the problem.

| Finding | Usual cause | Do |
| --- | --- | --- |
| First test of each class is slow | Host, container or migration started again | One fixture per collection or assembly |
| All database tests cost the same | Schema created or reset each time | Create once, copy from a template, or reset only touched tables |
| Many tests of about 1, 2 or 5 seconds | Sleeps, or a time-out that always expires | Fake clock, wait for conditions, find the swallowed time-out |
| One worker busy, others idle | One huge class: xUnit runs a class in sequence | Split the class |
| More workers make it slower | Database, CPU or memory limit reached | Lower the number; measure 2, 4, 8 |
| Browser tests dominate | Checks at the wrong level; sign-in through the screen each time | Move checks down, reuse saved sign-in, create data through the API |
| CI much slower than local | No cache, few cores, image downloads | Cache packages and browsers, pin images, split into shards |
| Slower every month | Data never deleted, one shared big seed | Small own data per test |

Order of work: remove waiting, share expensive starts, run in parallel, move tests to a lower level, split over machines. Splitting first only buys machines for waiting.

After each step compare the number of tests that ran. A fast suite that lost 200 tests isn't fast: `test-report.mjs before after` lists the missing ones (**TE-44**).

## Hanging

1. Get a dump or stack instead of guessing. .NET: `--hangdump` with the package `Microsoft.Testing.Extensions.HangDump` on Microsoft Testing Platform, `--blame-hang` in VSTest mode. Node: look at what is still open (server, timer, child process).
2. Usual causes: `.Result` or `.Wait()` on async code; fake timers still on while something waits for real time; a child process whose output pipe is full because nobody reads it; a container waiting for a port; a server that isn't stopped.
3. Give each test a time limit, so that the report names it: `[Fact(Timeout = 30_000)]` works for async tests in xUnit; Playwright and Vitest have default limits. The limit is for diagnosis, not the fix.
4. Set a job time limit in CI, or a hang costs hours.

## Selecting tests

Running only affected tests on each push is fine if the full suite still runs before merging. Selection by file names or cache misses effects through configuration, database schema and reflection.

## Don't trade away

Not the real database for an in-memory one, isolation for a shared user, or checks for speed. If the suite must be split, split by time: fast ones on every push, everything before merge, long ones at night, with a named person who reads the night result.
