# Environment, isolation, time

Control levels: 1 impossible, 2 automatic check, 3 test, 4 review question. "Tested" means tried while writing this plugin (December 2026); "Judgement" means professional experience without a source.

### TE-19 Database stand-in

- **Writes**: `UseInMemoryDatabase`, or SQLite for SQL Server. **Looks right**: Fast and popular in tutorials.
- **Breaks**: It saved duplicates under a unique index and texts that were too long.
- **Detect**: `scan-tests` TE-19.
- **Correct**: The production engine: Testcontainers, LocalDB, service container.
- **Control (1, impossible).** Don't reference the package; ban `UseInMemoryDatabase` with BannedApiAnalyzers (RS0030).
- **Basis**: Tested; [EF Core advice](https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy).

### TE-20 Test setting arrives too late

- **Writes**: `ConfigureAppConfiguration` in the test factory. **Looks right**: It is what most examples show.
- **Breaks**: Code in `Program` that reads settings before `Build()` doesn't see it; the real database may be used.
- **Detect**: `scan-tests` TE-20; print the setting inside the app.
- **Correct**: `UseSetting`.
- **Control (2, automatic check).** `scan-tests` TE-20.
- **Basis**: Tested.

### TE-21 Service only half replaced

- **Writes**: Removes `DbContextOptions<T>` and adds a new one. **Looks right**: Worked in older versions.
- **Breaks**: EF Core 9+ keeps the first configuration: two providers. Hosted services and other clients keep using the original.
- **Detect**: Start the host and list the registrations.
- **Correct**: Change the connection string; otherwise remove `IDbContextOptionsConfiguration<T>` too.
- **Control (3, test).** A test that reads the database name from inside the app.
- **Basis**: Tested.

### TE-22 Wrong environment

- **Writes**: Test host without `UseEnvironment`. **Looks right**: Everything works.
- **Breaks**: It runs as Development: detailed errors, user secrets, relaxed checks.
- **Detect**: `scan-tests` TE-22.
- **Correct**: `UseEnvironment("Testing")` and one start as Production.
- **Control (2, automatic check).** `scan-tests` TE-22.
- **Basis**: Tested.

### TE-23 Network rule on a server without network

- **Writes**: Tests size limit, client address or HTTPS on `TestServer`. **Looks right**: The host is "real".
- **Breaks**: A 1,000-byte body passed a 10-byte limit; the address was null.
- **Detect**: Look for `RemoteIpAddress`, body limits and rate limits per address in the code under test.
- **Correct**: Kestrel through `UseKestrel(0)`, or the proxy itself.
- **Control (3, test).** The Kestrel fixture shown in dotnet-host.md.
- **Basis**: Tested.

### TE-24 Fake sign-in hides the rule

- **Writes**: A handler that signs in anyone with any role. **Looks right**: Convenient.
- **Breaks**: Real cookie, lockout, CSRF and claim rules never run.
- **Detect**: Search the tests for `AuthenticationHandler`.
- **Correct**: Real sign-in endpoint; keep some tests with it at least.
- **Control (4, review question).** Review: "which test uses the real sign-in?" A fake is sometimes right, so no tool can decide.
- **Basis**: Judgement.

### TE-25 Shared state

- **Writes**: `static` fields, one database without reset, roll-back around code that commits. **Looks right**: Fast, and green alone.
- **Breaks**: Order-dependent failures; one test helps another pass.
- **Detect**: `scan-tests` TE-25; run twice and in another order.
- **Correct**: Own data per test; reset before, not after.
- **Control (2, automatic check).** `scan-tests` TE-25; second run in CI.
- **Basis**: Documented: [Fowler](https://martinfowler.com/articles/nonDeterminism.html).

### TE-26 Fixed sleep

- **Writes**: `Task.Delay(2000)`, `waitForTimeout`. **Looks right**: It fixed the failure.
- **Breaks**: Slow when fast enough, red when not.
- **Detect**: `scan-tests` TE-26; `no-wait-for-timeout`.
- **Correct**: Wait for the condition, with a limit.
- **Control (1, impossible).** Ban `Thread.Sleep` with RS0030; lint rule in Playwright; `scan-tests`.
- **Basis**: Documented: [study of flaky tests](https://mir.cs.illinois.edu/marinov/publications/LuoETAL14FlakyTestsAnalysis.pdf).

### TE-27 Real clock, zone or culture

- **Writes**: `DateTime.Now` in code or test. **Looks right**: Works today.
- **Breaks**: Fails at midnight, month end, on another machine.
- **Detect**: `scan-tests` TE-27; run with another `TZ` and culture.
- **Correct**: `TimeProvider`, fake timers, explicit offsets.
- **Control (1, impossible).** BannedApiAnalyzers with the list in time-and-randomness.md.
- **Basis**: Documented: [rule help](https://github.com/dotnet/roslyn/blob/main/src/RoslynAnalyzers/Microsoft.CodeAnalysis.BannedApiAnalyzers/BannedApiAnalyzers.Help.md).

### TE-28 Unseeded random data

- **Writes**: `new Random()`, `Math.random()`, faker without seed. **Looks right**: More variety.
- **Breaks**: A failure can't be repeated.
- **Detect**: `scan-tests` TE-28.
- **Correct**: Fixed seed, printed on failure; property tools that report it.
- **Control (2, automatic check).** `scan-tests` TE-28.
- **Basis**: Judgement.

### TE-29 Real network

- **Writes**: Calls the provider's sandbox or a public site. **Looks right**: More realistic.
- **Breaks**: Red when they are down; may send real mail.
- **Detect**: `scan-tests` TE-29.
- **Correct**: Fake at the network edge; separate scheduled check.
- **Control (1, impossible).** Block outside addresses in the test host and browser context, so that the call fails.
- **Basis**: Tested for the browser.

### TE-30 Retry as a fix

- **Writes**: `retries: 3`. **Looks right**: CI is green again.
- **Breaks**: Races that users meet are hidden. A passed retry gave exit code 0.
- **Detect**: `scan-tests` TE-30; `diff-tests` for raised numbers; `test-report` for flaky ones.
- **Correct**: Find the cause; fail on flaky.
- **Control (1, impossible).** `failOnFlakyTests` in Playwright.
- **Basis**: Tested.
