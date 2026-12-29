# Time, randomness and order

## Time in .NET

Inject `TimeProvider`. Register `TimeProvider.System` in production; tests use `FakeTimeProvider` from `Microsoft.Extensions.TimeProvider.Testing`.

```csharp
var clock = new FakeTimeProvider(new DateTimeOffset(2026, 3, 1, 9, 0, 0, TimeSpan.Zero));
var invitation = Invitation.Create(clock, validFor: TimeSpan.FromHours(24));

clock.Advance(TimeSpan.FromHours(24) - TimeSpan.FromTicks(1));
Assert.True(invitation.CanBeUsed(clock));
clock.Advance(TimeSpan.FromTicks(1));
Assert.False(invitation.CanBeUsed(clock));
```

Traps:

- It starts at 1 January 2000 unless you set it. Real tokens, cookies and certificates are then "not valid yet". Start near the present for tests that sign in.
- Only code that received the provider follows it. `Task.Delay(x)` needs `Task.Delay(x, clock)`, `CancellationTokenSource` needs its `TimeProvider` constructor, `PeriodicTimer` too. The database's `SYSUTCDATETIME()` and the cookie of a browser keep real time.
- `Advance` fires timers, but the code after an `await` may still be running when it returns. Wait for the visible effect, not for a number of milliseconds.
- Mixing `DateTime.UtcNow` in the test with a fake clock in the code gives a test that expires one day.

Forbid the real clock at compile time instead of trusting reviews: add `Microsoft.CodeAnalysis.BannedApiAnalyzers`, a `BannedSymbols.txt` as `AdditionalFiles`, and treat RS0030 as an error.

```text
P:System.DateTime.Now;Use TimeProvider
P:System.DateTime.UtcNow;Use TimeProvider
P:System.DateTime.Today;Use TimeProvider
P:System.DateTimeOffset.UtcNow;Use TimeProvider
M:System.Threading.Thread.Sleep(System.Int32);Wait for a condition
```

([format and rules](https://github.com/dotnet/roslyn/blob/main/src/RoslynAnalyzers/Microsoft.CodeAnalysis.BannedApiAnalyzers/BannedApiAnalyzers.Help.md))

## Time in JavaScript

`vi.useFakeTimers()` before the code schedules anything, `await vi.advanceTimersByTimeAsync(ms)` so that promises run too, and `vi.useRealTimers()` in `afterEach`, or the next test hangs. Since Vitest 5, `Temporal` is faked together with `Date` where it exists. In Playwright call `page.clock.install()` or `setFixedTime()` before the page loads.

## Zones and calendars

- Test the customer's zone, not the server's: Cairo and Riyadh differ by an hour for part of the year, and Egypt changes its clocks. "Today" for a customer is a UTC range that depends on the date.
- Create instants with an explicit offset. `new DateTime(2026, 3, 1)` means something else on a CI machine in UTC.
- Zone names: use IANA names (`Africa/Cairo`). Test on the operating system that you deploy to; container images without zone or culture data behave differently.
- The two interesting days per year are the ones with 23 and 25 hours.

## Culture

`1,5`, `1.5` and `١٫٥` are the same number in different cultures. Run the suite under a second culture once: `"culture": "ar-EG"` in `xunit.runner.json` (v3), or `LANG`/`LC_ALL` in Node. What breaks is usually production code that formats machine-readable text without `CultureInfo.InvariantCulture`.

## Randomness

- Test data: fixed seed, printed on failure. `new Random(12345)`, `new Faker().UseSeed(12345)`.
- Unique names for isolation (`$"menu-{Guid.NewGuid():N}"`) are fine: the value doesn't influence the result.
- Never pick the *case* at random without a seed. A test that fails once a month and can't be repeated will be ignored.
- Property-based tools print a seed. Put it into the report and into a permanent example.

## Order

Never rely on the order of tests, of `GROUP BY`, of a query without `ORDER BY`, of a dictionary, or of `Task.WhenAll` completions. Compare as sets when order isn't part of the rule; assert the order when it is, with data that would be wrong in insertion order.
