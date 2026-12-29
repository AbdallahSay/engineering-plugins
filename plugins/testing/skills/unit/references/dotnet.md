# .NET test libraries and versions

Checked on 2026-12-28. Look at the project file first; the installed version decides, not this page.

## xUnit

| | v2 (`xunit` 2.9.3) | v3 (`xunit.v3` 4.0.4) |
| --- | --- | --- |
| Test project | Library | Executable: `<OutputType>Exe</OutputType>` |
| Skip while running | Not built in; an early `return` counts as passed | `Assert.Skip`, `Assert.SkipUnless(condition, reason)`, `SkipWhen` |
| Cancellation | - | `TestContext.Current.CancellationToken`; analyzer xUnit1051 asks for it |
| Fixture for the whole assembly | - | `[assembly: AssemblyFixture(typeof(X))]` |
| `IAsyncLifetime` | Returns `Task` | Returns `ValueTask`, extends `IAsyncDisposable` |
| Async void test | Runs | Not supported, analyzer error xUnit1049 |
| Skips count as failure | - | `"failSkips": true` in `xunit.runner.json` |

The package name `xunit.v3` stayed when its version became 4. "xUnit 3" and "`xunit.v3` 4.x" are the same line. What 4.0 changed ([release notes](https://xunit.net/releases/v3/4.0.0)):

- Uses Microsoft Testing Platform 2 by default. With the .NET 10 SDK or later, plain `dotnet test` then stops with an error until `global.json` selects the new runner → `ci` skill, `dotnet.md`. Packages without that platform exist for projects that must stay on VSTest.
- `parallelMode: all` runs even the tests of one class in parallel. Leave the default `collections` unless every test owns its data. Early 4.0 versions ran some tests marked non-parallel in parallel; that was [fixed in 4.0.2](https://xunit.net/releases/v3/4.0.2).
- Assembly settings moved from `CollectionBehavior` to `Parallelization`.
- `Assert.All(items, check, strict)` can fail on an empty list. The old overload passes on an empty list (tested).
- Report switches were renamed (`-report-xunit-…`), so old CI arguments may be rejected.

Parallel rules: one class is one collection, tests inside a collection run one after another, different classes run at the same time ([docs](https://xunit.net/docs/running-tests-in-parallel)). Adding a class to a shared collection makes it slower; forgetting to add it makes it flaky.

`Assert.Throws<T>` needs exactly `T`; `ThrowsAny<T>` accepts subclasses. `Assert.ThrowsAsync` without `await` is stopped by analyzer xUnit2021, an error by default. Keep `xunit.analyzers` on. No xUnit analyzer reports a test without an assertion; `scan-tests.mjs` does.

## Assertions and mocks

| Library | Licence in late 2026 | Note |
| --- | --- | --- |
| xUnit `Assert` | Apache-2.0 | Enough for most projects |
| Shouldly 4 | BSD-3-Clause | |
| AwesomeAssertions 9 | Apache-2.0 | Community continuation of FluentAssertions; namespaces differ between versions, so read its migration notes |
| **FluentAssertions 8+** | [Xceed licence](https://github.com/fluentassertions/fluentassertions/blob/main/LICENSE): paid for commercial use | An automatic update from 7 to 8 changes the licence, not the tests. Pin 7 or decide |
| NSubstitute 6 | BSD-3-Clause | Add `NSubstitute.Analyzers.CSharp`: it reports members that can't be substituted |
| Moq 4 | BSD-3-Clause | `MockBehavior.Loose` answers unknown calls with defaults, which hides missing setup |
| Verify | MIT | Snapshots; review every accepted file |
| Bogus | See its licence file | Seed it, always |
| Respawn 7 | Apache-2.0 | Database reset |
| Testcontainers 4 | MIT | Needs a container engine |
| NBomber 6 | [Paid for organisations](https://nbomber.com/docs/getting-started/license/) | k6 is AGPL-3.0; running it as a tool is common, but let the owner decide |

Don't add a second assertion or mock library to a project that has one.

## Assertions that say what broke

| Weak | Better |
| --- | --- |
| `Assert.True(a == b)` | `Assert.Equal(expected, actual)` |
| `Assert.True(list.Count == 1)` | `var item = Assert.Single(list);` then check the item |
| `Assert.True(list.Any(x => ...))` | `Assert.Contains(list, x => ...)` |
| `Assert.NotNull(result)` | Check the fields that matter |
| `Assert.Throws<ArgumentException>(...)` | `Assert.Throws<ArgumentException>("quantity", ...)` |
| `Assert.Equal(a, b)` on objects without equality | Records, `Assert.Equivalent(expected, actual, strict: true)`, or compare fields |
| Comparing `decimal` as `double` | `100.10m` or strings in `InlineData`, since attributes can't hold decimals |

`Assert.Equivalent` without `strict: true` ignores extra members on the actual value. In a public response, an extra member may be the leak that you were looking for.
